"""phon.json の全部の文を Kokoro-82M（Apache-2.0）で声にして、wav/<key>.npy に書く。

使い方: python say.py phon.json wav/ --kokoro <フォルダ> [--part 0/4]
フォルダには、onnx-community/Kokoro-82M-v1.0-ONNX-timestamped（記号ごとの長さも返す版）の
model.onnx・tokenizer.json・voices/*.bin を入れておく。
"""
import argparse, json, pathlib

import numpy as np
import onnxruntime as ort

from pack import extra, key, tidy

HOP = 600  # 長さ1つぶんのサンプル数（24kHz で 25 ミリ秒）
LEAD = ['hˈɪɹ ɪz ðə nˈɛkst wˈʌn. ', 'plˈiz lˈɪsᵊn tə ðɪs. ', 'hˈɪɹ ɪz ðə nˈɛkst wˈʌn: “']  # 前置き：Here is the next one. / Please listen to this.

TAKES = [(None, 1), (1, 1), (0, 0.94), (2, 1.05), (1, 0.9), (0, 1.06)]  # 録り直しのときの（前置き, 速さの倍率）


class Voice:
    def __init__(self, kokoro, threads=1):
        o = ort.SessionOptions()
        o.intra_op_num_threads = threads
        k = pathlib.Path(kokoro)
        self.run = ort.InferenceSession(str(k / 'model.onnx'), o, providers=['CPUExecutionProvider'])
        self.vocab = json.load(open(k / 'tokenizer.json', encoding='utf8'))['model']['vocab']
        self.dir, self.style = k / 'voices', {}

    def __call__(self, ph, voice, speed):
        """音と、記号ごとの始まりの位置（サンプル）を返す"""
        ids = [self.vocab[c] for c in ph]
        if voice not in self.style:
            self.style[voice] = np.fromfile(self.dir / f'{voice}.bin', np.float32).reshape(-1, 1, 256)
        out = self.run.run(None, {'input_ids': np.array([[0, *ids, 0]], np.int64), 'style': self.style[voice][len(ids)], 'speed': np.array([speed], np.float32)})
        x = out[0].reshape(-1)
        at = np.concatenate([[0], np.cumsum(np.rint(out[1].reshape(-1)).astype(int))]) * HOP if len(out) > 1 else None
        return x, None if at is None else at[1:]  # 頭の余白のぶんをずらす

    def line(self, ph, voice, speed, take=0):
        """1文を読む。短い語や、イギリス英語の声の短い文は、それだけで作ると、頭に「ア」、終わりに「ス」のような余計な音が混じる。
        そういうときは前置きの文をつけて作り、無音の所で前置きを切り落とす"""
        lead, rate = TAKES[take]
        speed *= rate
        if lead is None and (len(ph) >= 45 or voice[0] == 'a' and len(ph) >= 16 and ' ' in ph):
            x = self(ph, voice, speed)[0]
            if not extra(tidy(x), ph):
                return x
        best = None
        for h in [LEAD[lead]] if lead is not None else LEAD:
            h = h.replace('ɪɹ', 'ɪə') if voice[0] == 'b' else h
            x, at = self(h + ph, voice, speed)
            a = at[len(h) - 2]
            y = x[a:at[len(h)]]  # 声は推定より50ミリ秒ほど早く始まる。これより先を探すと、a bank の b の手前のような、語の中の無音で切ってしまう
            q = np.sqrt(np.mean(y[:len(y) // 120 * 120].reshape(-1, 120) ** 2, axis=1)) < np.abs(x).max() * 0.012
            i = n = run = 0
            for j, z in enumerate(q):  # いちばん長い無音
                run = run + 1 if z else 0
                if run > n:
                    i, n = j - run + 1, run
            z = x[a + int(i + n * 0.7) * 120:]
            good = min(n, 10) - (20 if extra(tidy(z), ph) else 0)  # 切れ目に50ミリ秒あれば、前置きの響きは残らない
            if best is None or good > best[0]:
                best = good, z
            if good == 10:
                break
        return best[1]


def main():
    a = argparse.ArgumentParser()
    a.add_argument('phon'); a.add_argument('wav', type=pathlib.Path); a.add_argument('--kokoro', required=True)
    a.add_argument('--part', default='0/1', help='同じ作業を何本かに分けて並べて動かすとき（0/4、1/4、…）')
    a.add_argument('--only', default='', help='束の名前の頭（w や p2. など。カンマ区切り）')
    a = a.parse_args()
    k, n = map(int, a.part.split('/'))
    a.wav.mkdir(exist_ok=True)
    todo = {}
    for p in json.load(open(a.phon, encoding='utf8')):
        if not p.get('keep') and p['id'].startswith(tuple(a.only.split(','))):
            for ln in p['lines']:
                todo[key(ln)] = ln
    todo = [x for x in sorted(todo.items(), key=lambda x: len(x[1]['ph'])) if not (a.wav / f'{x[0]}.npy').exists()][k::n]
    v = Voice(a.kokoro)
    for i, (name, ln) in enumerate(todo):
        x = v.line(ln['ph'], ln['v'], ln['s'], ln.get('take', 0))
        tmp = a.wav / f'{name}.{k}.tmp'
        with open(tmp, 'wb') as f:
            np.save(f, x.astype(np.float32))
        tmp.rename(a.wav / f'{name}.npy')
        if i % 100 == 99:
            print(a.part, i + 1, '/', len(todo), flush=True)
    print(a.part, 'おわり', len(todo), flush=True)


if __name__ == '__main__':
    main()
