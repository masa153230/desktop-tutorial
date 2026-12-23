// 録音の目次とファイルを読む部品（audio.js と browser.js が使う。ブラウザは要らない）
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..');
// src/app.js の hashOf と同じ計算
const textHash = (t) => { let x = 5381; for (let i = 0; i < t.length; i++) x = ((x * 33) ^ t.charCodeAt(i)) >>> 0; return x.toString(36); };

// 録音の目次。鳴らした音のバイト列から、どの束のどの文だったかを逆に引く
function clipBook() {
  const AUDIO = new Function(fs.readFileSync(path.join(ROOT, 'src/audio-index.js'), 'utf8') + ';return AUDIO;')(); const sha = (b) => crypto.createHash('sha1').update(b).digest('hex');
  const packs = AUDIO.packs.map(([id, ver, list]) => { const xs = list.split(' '), clips = []; for (let i = 0; i + 1 < xs.length; i += 2) clips.push([xs[i], parseInt(xs[i + 1], 36)]); return { id, ver, file: path.join(ROOT, 'audio', `${id}-${ver}.mp3`), clips }; });
  const by = new Map();
  const load = () => { if (by.size) return; const names = new Map(require('../voice/lines.js').packs.flatMap((p) => p.lines.map((l) => [textHash(l.t), l.t]))); for (const p of packs) { const b = fs.readFileSync(p.file); let off = 0; for (const [hs, n] of p.clips) { const k = sha(b.subarray(off, off + n * AUDIO.fb)); by.set(k, { text: names.get(hs), packs: [...(by.get(k) || { packs: [] }).packs, p.id] }); off += n * AUDIO.fb; } } };
  const read = (buf) => { load(); const out = []; let cur = []; const quiet = (f) => f.subarray(4).every((x) => x === 0); const cut = () => { if (cur.length) out.push(by.get(sha(Buffer.concat(cur))) || { text: '？', packs: [] }); cur = []; }; for (let i = 0; i < buf.length; i += AUDIO.fb) { const f = buf.subarray(i, i + AUDIO.fb); if (quiet(f)) cut(); else cur.push(f); } cut(); return out; };
  return { AUDIO, packs, read };
}
module.exports = { clipBook, textHash, ROOT };
