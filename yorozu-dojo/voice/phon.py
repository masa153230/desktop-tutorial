"""英文を発音記号にする。lines.json を読み、行ごとに ph を足して書き出す。

使い方: python phon.py lines.json out.json --spacy <en_core_web_sm の config.cfg があるフォルダ>
"""
import argparse, json, pathlib, re, sys

import spacy, spacy.util


def g2p_pair(model_dir):
    load = spacy.load
    spacy.util.is_package = lambda name: True  # 辞書は手元のフォルダから読む（自動ダウンロードさせない）
    spacy.load = lambda name, **k: load(pathlib.Path(model_dir), **k)
    from misaki import en, espeak
    return {c: en.G2P(trf=False, british=c == 'b', fallback=espeak.EspeakFallback(british=c == 'b')) for c in 'ab'}


# 単語だけを読むとき、品詞が伝わる短い文に入れてから、その単語の発音だけを取り出す（名詞の record と動詞の record など）
CARRY = {'動': 'They want to {}.', '名': 'This is the {}.', '形': 'It is very {}.', '副': 'They did it {}.'}
LETTER = {'A': ('ˈA', 'ˈA'), 'B': ('bˈi', 'bˈiː'), 'C': ('sˈi', 'sˈiː')}  # 選択肢の記号（アメリカ、イギリス）
# 辞書の読みがまちがっていた語と、辞書になくて推測がはずれた名前（アメリカ、イギリス）
NAMES = {'tours': ('tˈʊɹz', 'tˈʊəz'), 'Cucina': ('kuʧˈinə', 'kuːʧˈiːnə'), 'Reyes': ('ɹˈAəs', 'ɹˈAəs'), 'Diaz': ('dˈiæz', 'dˈiːaz'), 'Monroe': ('mənɹˈO', 'mənɹˈQ'), 'natto': ('nˈɑTO', 'nˈatQ')}


def strong(ph):
    """1語だけで読むときは、強く読む所が必ず1つある"""
    if 'ˈ' in ph:
        return ph
    return ph.replace('ˌ', 'ˈ', 1) if 'ˌ' in ph else re.sub(r'([AIOQWYaeiouæɑɐɒɔəɚɛɜɪʊʌᵻ])', r'ˈ\1', ph, count=1)


def phon(g, ln):
    t, c = ln.get('say') or ln['t'], ln['v'][0]
    if t in LETTER:
        return LETTER[t][c == 'b'] + '.', []
    for name, two in NAMES.items():
        t = re.sub(rf'\b{name}\b', f'[{name}](/{two[c == "b"]}/)', t)
    if ln.get('pos') in CARRY and ' ' not in t:
        _, toks = g[c](CARRY[ln['pos']].format(t))
        toks = toks[CARRY[ln['pos']].split().index(next(w for w in CARRY[ln['pos']].split() if '{}' in w)):-1]
        ph = ''.join((k.phonemes or '') + k.whitespace for k in toks).strip()
    elif ln.get('to'):  # delegate tasks のような短い例文は、頭に to をつけて動詞だと伝え、あとで to を外す
        _, toks = g[c]('to ' + t)
        toks = toks[1:]
        ph = ''.join((k.phonemes or '') + k.whitespace for k in toks)
    else:
        ph, toks = g[c](t)
    sure = lambda k: getattr(k, 'rating', None) or k._.rating or 0  # 4＝よく確かめられた辞書、3＝自動で作った辞書、2＝辞書になく綴りから推測
    weak = [(k.text, k.phonemes, sure(k)) for k in toks if k.phonemes is None or sure(k) < 3]
    if ' ' not in t:
        ph = strong(ph)
    ph = ph.strip()
    if ph[-1] not in '.?!,;:':  # 文の終わりの調子で読ませる（A.M. で終わる文は、点が略語に取られて消えている）
        ph += '?' if t.endswith('?') else '.'
    return ph, [w for w in weak if re.search(r'[A-Za-z]', w[0])]


if __name__ == '__main__':
    a = argparse.ArgumentParser(); a.add_argument('src'); a.add_argument('out'); a.add_argument('--spacy', required=True); a = a.parse_args()
    packs, g, odd = json.load(open(a.src, encoding='utf8')), None, {}
    g = g2p_pair(a.spacy)
    for p in packs:
        for ln in [] if p.get('keep') else p['lines']:
            ln['ph'], weak = phon(g, ln)
            for w, ph, r in weak:
                odd.setdefault((w, ph, r), ln['t'])
    json.dump(packs, open(a.out, 'w', encoding='utf8'), ensure_ascii=False)
    for (w, ph, r), t in odd.items():
        print('辞書にない語', w, ph, r, '|', t[:70])
