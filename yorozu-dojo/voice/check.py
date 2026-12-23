"""できた声を聞き取りの機械（Parakeet）に書き起こさせ、もとの文と、発音の記号どうしで比べる。
機械は文の終わりの余計な音を聞き流しがちなので、それは音の成分から別に探す。

使い方: python check.py phon.json wav/ out.json --asr asr/ --spacy <フォルダ> [--part 0/4] [--only w,e]
        python check.py --list out.json …   ずれのあった文と、終わりに余計な音がありそうな文を並べる
out.json には {key: [文, 書き起こし, ずれ（0 が一致）, 声, 終わりの余計な音（ミリ秒）]} が入る。
"""
import argparse, json, pathlib, re, sys

import numpy as np

from pack import extra, key, tidy
from phon import g2p_pair

SAME = [('ᵻ', 'ɪ'), ('ə', 'ɪ'), ('ᵊ', ''), ('ɐ', 'ɪ'), ('ː', ''), ('ˈ', ''), ('ˌ', ''), ('T', 't'), ('ɾ', 't'), ('ɜɹ', 'ɹ'), ('ɚ', 'ɹ'), ('—', ' '), ('ʊ', 'u'), ('ɔ', 'ɑ'), ('ɒ', 'ɑ'), ('i', 'ɪ')]


def flat(ph):
    """強弱や、聞いてもほとんど区別できない母音のちがいをならす"""
    for a, b in SAME:
        ph = ph.replace(a, b)
    return re.sub(r'[^\w]', '', ph)


def plain(t):
    return re.sub(r"[^a-z0-9']", '', t.lower())


def dist(a, b):
    d = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        p, d[0] = d[0], i
        for j, y in enumerate(b, 1):
            p, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, p + (x != y))
    return d[-1]


def hear(asr, x):
    return asr.recognize(np.interp(np.arange(0, len(x), 1.5), np.arange(len(x)), x).astype(np.float32), sample_rate=16000)


if __name__ == '__main__':
    if sys.argv[1] == '--list':
        rows = [r for f in sys.argv[2:] for r in json.load(open(f, encoding='utf8')).values()]
        odd = sorted((r for r in rows if r[2] or r[4]), key=lambda r: (-r[2], -r[4]))
        print(f'{len(rows)}本のうち、ずれ {sum(r[2] > 0 for r in rows)}本、終わりに余計な音がありそう {sum(r[4] > 0 for r in rows)}本')
        for t, said, d, v, e in odd:
            print(f'{d:.2f}  {t}  →  {said}  ({v})' + (f'  終わり {e:.0f}ミリ秒' if e else ''))
        # 辞書の読みそのものがまちがっていると、ずれは 0 になる（tours を tour と読んでいた）。つづりのちがいも目で見る
        words = lambda t: set(re.findall(r"[a-z']+", t.lower()))
        print('音は同じでつづりが違う：', '、'.join(sorted({f'{" ".join(sorted(words(t) - words(s)))} → {" ".join(sorted(words(s) - words(t)))}' for t, s, d, *_ in rows if not d and words(s) - words(t)})))
        sys.exit()
    a = argparse.ArgumentParser()
    a.add_argument('phon'); a.add_argument('wav', type=pathlib.Path); a.add_argument('out')
    a.add_argument('--asr', required=True); a.add_argument('--spacy', required=True)
    a.add_argument('--part', default='0/1'); a.add_argument('--only', default='')
    a = a.parse_args()
    k, n = map(int, a.part.split('/'))
    import onnx_asr, onnxruntime as ort
    o = ort.SessionOptions(); o.intra_op_num_threads = 1
    asr = onnx_asr.load_model('nemo-parakeet-tdt-0.6b-v2', a.asr, quantization='int8', sess_options=o)
    g = g2p_pair(a.spacy)
    todo = {key(ln): ln for p in json.load(open(a.phon, encoding='utf8')) if not p.get('keep') and p['id'].startswith(tuple(a.only.split(','))) for ln in p['lines']}
    res = {}
    for name, ln in list(todo.items())[k::n]:
        f = a.wav / f'{name}.npy'
        if not f.exists():
            continue
        z = tidy(np.load(f))
        x = np.concatenate([np.zeros(6000), z, np.zeros(9600)])  # アプリで鳴る形（前後を切ったあと）で聞かせる
        said = hear(asr, x)
        if not said:  # B や see のような一瞬の音は拾えないことがある。3回続けて聞かせる
            said = hear(asr, np.tile(x, 3))
            said = ln['t'] if plain(said) == plain(ln['t']) * 3 else said
        want, got = flat(ln['ph']), flat(g[ln['v'][0]](said)[0]) if said else ''
        d = 0 if plain(said) == plain(ln['t']) else round(dist(want, got) / max(1, len(want)), 3)
        res[name] = [ln['t'], said, d, ln['v'], extra(z, ln['ph'])]
    json.dump(res, open(a.out, 'w', encoding='utf8'), ensure_ascii=False)
