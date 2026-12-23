"""録音を束ねて audio/*.mp3 と src/audio-index.js を作る。

使い方: python pack.py phon.json wav/ [--kbps 48]
wav/ には、say.py が作った <key>.npy（24kHz・float32）が入っている。
"""
import argparse, concurrent.futures as cf, hashlib, json, pathlib, re, subprocess

import numpy as np

ROOT = pathlib.Path(__file__).resolve().parent.parent
SR, FRAME = 24000, 576  # MPEG-2 Layer III は1コマ576サンプル＝24ミリ秒


def key(ln):
    """声・速さ・発音が同じなら、同じ録音を使い回す"""
    take = f"|{ln['take']}" if ln.get('take') else ''
    return hashlib.sha1(f"{ln['v']}|{ln['s']}|{ln['ph']}{take}".encode()).hexdigest()[:20]


def text_hash(t):
    """src/app.js の hashOf と同じ計算"""
    x, b = 5381, t.encode('utf-16-le')
    for i in range(0, len(b), 2):
        x = ((x * 33) ^ (b[i] | b[i + 1] << 8)) & 0xFFFFFFFF
    return b36(x)


def b36(n):
    s = ''
    while True:
        n, r = divmod(n, 36)
        s = '0123456789abcdefghijklmnopqrstuvwxyz'[r] + s
        if not n:
            return s


def level(x):
    """声が出ている所だけの音量（dBFS）"""
    n = 480
    e = np.sqrt(np.mean(x[:len(x) // n * n].reshape(-1, n) ** 2, axis=1) + 1e-12)
    return 20 * np.log10(np.sqrt(np.mean(e[e > e.max() * 0.1] ** 2)))


def tidy(x, lead=0.04, tail=0.09, target=-17.0):
    """前後の無音を切りそろえ、音量をそろえる"""
    x = x - np.mean(x)
    n = 120
    e = np.sqrt(np.mean(np.pad(x, (0, -len(x) % n)).reshape(-1, n) ** 2, axis=1))
    on = np.flatnonzero(e > max(e.max() * 0.006, 1e-4))
    a, b = on[0] * n - int(lead * SR), (on[-1] + 1) * n + int(tail * SR)
    x = np.pad(x, (max(0, -a), max(0, b - len(x))))[max(a, 0):b + max(0, -a)].astype(np.float64)
    f = int(0.008 * SR)
    x[:f] *= np.linspace(0, 1, f)
    x[-f:] *= np.linspace(1, 0, f)
    g = 10 ** ((target - level(x)) / 20)
    return x * min(g, 0.89 / np.abs(x).max())


def extra(x, ph):
    """文の終わりに付いた余計な音の長さ（ミリ秒）。この声の癖で、paper が papers、box が boxa のようになることがある。

    n や母音で終わるのに「ス」のような高い音で終わる、または s や t で終わるのにそのあと短い声がある、を探す。
    """
    last = [c for c in ph if c.isalpha()][-1]
    n = min(len(x) // 300 - 2, 40)  # 終わりの0.5秒を、12.5ミリ秒きざみで見る
    fr = np.stack([x[len(x) - i * 300 - 600:len(x) - i * 300] for i in range(n)][::-1]) * np.hanning(600)
    s, f = np.abs(np.fft.rfft(fr, axis=1)) ** 2, np.fft.rfftfreq(600, 1 / 24000)
    db = lambda lo, hi: 10 * np.log10(s[:, (f >= lo) & (f < hi)].sum(1) / s.sum(1).max() + 1e-9)
    low, mid, high, full = db(80, 1000), db(1000, 4000), db(4000, 10000), db(0, 12001)
    hiss, voice = high > np.maximum(low, mid) + 3, low > high + 6
    j = np.flatnonzero(full > -24)[-1] + 1
    want = voice if last in 'szʃʒʧʤfvθðptkTɾbdɡ' else hiss
    k = 0
    while j > k and want[j - k - 1]:
        k += 1
    if want is hiss:
        return k * 12.5 if k >= 4 else 0
    return k * 12.5 if 5 <= k <= 12 and hiss[max(0, j - k - 6):j - k].any() else 0


def encode(pcm, kbps):
    raw = (np.clip(pcm, -1, 1) * 32767).astype('<i2').tobytes()
    cmd = ['ffmpeg', '-v', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', f'{kbps}k', '-cutoff', '11000',
           '-reservoir', '0', '-write_xing', '0', '-id3v2_version', '0', '-compression_level', '0', '-f', 'mp3', '-']
    return subprocess.run(cmd, input=raw, capture_output=True, check=True).stdout


def build(p, wav, kbps):
    """束を1回で圧縮し、文の境目がコマの境目に来るように並べる。

    圧縮と再生で合わせて1105サンプル（約1.9コマ）遅れるので、p コマ目に置いた文は p+1 コマ目から鳴る。
    文と文のあいだを1コマあけておくと、切り出す範囲がすき間なく並ぶ。
    """
    fb, xs, ns = 72 * kbps * 1000 // SR, [], []
    for ln in p['lines']:
        x = tidy(np.load(wav / f'{key(ln)}.npy'))
        n = -(-len(x) // FRAME)
        xs += [x, np.zeros(n * FRAME - len(x) + FRAME)]
        ns.append(n + 1)
    mp3 = encode(np.concatenate(xs + [np.zeros(4 * FRAME)]), kbps)
    head = mp3[:4]
    assert len(mp3) % fb == 0 and all(mp3[i:i + 4] == head for i in range(0, len(mp3), fb)), p['id'] + '：コマの長さがそろっていない'
    body = mp3[fb:fb * (sum(ns) + 1)]
    assert len(body) == fb * sum(ns), p['id'] + '：コマが足りない'
    return p['id'], hashlib.sha1(body).hexdigest()[:8], body, ' '.join(f"{text_hash(ln['t'])} {b36(n)}" for ln, n in zip(p['lines'], ns)), list(head)


if __name__ == '__main__':
    a = argparse.ArgumentParser()
    a.add_argument('phon'); a.add_argument('wav', type=pathlib.Path); a.add_argument('--kbps', type=int, default=48)
    a.add_argument('--out', type=pathlib.Path, default=ROOT)
    a = a.parse_args()
    packs = json.load(open(a.phon, encoding='utf8'))
    texts = {ln['t'] for p in packs for ln in p['lines']}
    assert len({text_hash(t) for t in texts}) == len(texts), 'ちがう文の印がぶつかった'
    out, index = a.out / 'audio', a.out / 'src/audio-index.js'
    out.mkdir(exist_ok=True)
    old = {m[0]: m for m in re.findall(r"\['([\w.]+)', '(\w{8})', '([^']*)'\]", index.read_text(encoding='utf8') if index.exists() else '')}

    def one(p):
        if not p.get('keep'):
            return build(p, a.wav, a.kbps)
        _, ver, idx = old[p['id']]  # 中身の変わっていない束は、いまあるものをそのまま使う
        body = (out / f"{p['id']}-{ver}.mp3").read_bytes()
        return p['id'], ver, body, idx, list(body[:4])

    with cf.ThreadPoolExecutor(4) as ex:
        done = list(ex.map(one, packs))
    keep = {f'{i}-{v}.mp3' for i, v, *_ in done}
    for f in out.glob('*.mp3'):
        if f.name not in keep:
            f.unlink()
    for i, v, body, *_ in done:
        (out / f'{i}-{v}.mp3').write_bytes(body)
    head = done[0][4]
    assert all(d[4] == head for d in done)
    rows = ',\n'.join(json.dumps([i, v, idx]).replace('"', "'") for i, v, _, idx, _ in done)
    index.write_text(
        f"// voice/pack.py が作る録音の目次。手で直さない。[束の名前, 中身の印, '文の印 コマ数 文の印 コマ数 …']（36進数）\nconst AUDIO = {{ fb: {72 * a.kbps * 1000 // SR}, ms: 24, head: {json.dumps(head)}, packs: [\n{rows}\n] }};\n", encoding='utf8')
    (a.out / 'voice/made.json').write_text(json.dumps({p['id']: p['sig'] for p in packs}, indent=0) + '\n', encoding='utf8')
    total = sum(len(d[2]) for d in done)
    print(f'{len(done)}束 {len(texts)}文 {total / 1e6:.1f}MB {total / (a.kbps * 125) / 60:.0f}分')
