// 録音の検査：読む文の一覧（voice/lines.js）・目次（src/audio-index.js）・ファイル（audio/）が食い違っていないか
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { clipBook, textHash, ROOT } = require('./clipbook.js'); const { packs: want } = require('../voice/lines.js');
let bad = 0; const ng = (m) => { bad++; if (bad <= 20) console.log('NG', m); };
const { AUDIO, packs: got, read } = clipBook(); const byId = new Map(got.map((p) => [p.id, p]));

const texts = new Map(); for (const l of want.flatMap((p) => p.lines)) { const k = textHash(l.t); if (texts.has(k) && texts.get(k) !== l.t) ng(`ちがう文の印がぶつかった：${texts.get(k)} / ${l.t}`); texts.set(k, l.t); }
if (got.length !== want.length) ng(`束の数がちがう：目次 ${got.length} / 一覧 ${want.length}`);
const made = JSON.parse(fs.readFileSync(path.join(ROOT, 'voice/made.json'), 'utf8')); // 作ったときの声・速さ・読み方の印
let bytes = 0, clips = 0;
for (const p of want) {
  if (made[p.id] !== p.sig) ng(`${p.id}：声・速さ・読み方を変えたあと、録音を作り直していない`);
  const g = byId.get(p.id); if (!g) { ng(`${p.id} の録音がない`); continue; }
  const a = p.lines.map((l) => textHash(l.t)), b = g.clips.map((c) => c[0]); // 文を直したら、録音も作り直す
  a.forEach((h, i) => { if (h !== b[i]) ng(`${p.id}：「${p.lines[i].t.slice(0, 60)}」の録音がないか、順番がちがう`); });
  if (!fs.existsSync(g.file)) { ng(`${path.basename(g.file)} がない`); continue; }
  const f = fs.readFileSync(g.file); bytes += f.length;
  if (f.length !== g.clips.reduce((s, c) => s + c[1], 0) * AUDIO.fb) ng(`${p.id}：ファイルの長さと目次が合わない`);
  if (crypto.createHash('sha1').update(f).digest('hex').slice(0, 8) !== g.ver) ng(`${p.id}：中身と名前の印が合わない`);
  for (let i = 0; i < f.length; i += AUDIO.fb) if (AUDIO.head.some((x, k) => f[i + k] !== x)) { ng(`${p.id}：${i / AUDIO.fb}コマ目の頭がおかしい`); break; }
  g.clips.forEach(([h, n], i) => {
    const t = texts.get(h); if (!t) return; clips++; const sec = (n * AUDIO.ms) / 1000, v = p.lines[i].v;
    if (sec < 0.25 || sec > 1.6 + t.length / 7) ng(`${p.id}：「${t.slice(0, 50)}」が ${sec.toFixed(2)}秒（${v}）`);
  });
}
const files = fs.readdirSync(path.join(ROOT, 'audio')), names = new Set(got.map((g) => path.basename(g.file))); for (const f of files) if (!names.has(f)) ng(`audio/${f} は目次にない`);
// 鳴った音から文の名前を引く部品（e2e の検査が使う）。同じ声の「C」と「see」のように音が同じ文があっても、その束での名前に戻ること
for (const p of got.filter((x) => x.clips.some(([h]) => h === textHash('C')))) {
  const b = fs.readFileSync(p.file), gap = Buffer.alloc(AUDIO.fb), parts = []; b.copy(gap, 0, 0, 4); let off = 0; for (const [, n] of p.clips) { parts.push(b.subarray(off, off + n * AUDIO.fb), gap); off += n * AUDIO.fb; }
  const r = read(Buffer.concat(parts)).map((c) => c.text).join(' | '), w = p.clips.map(([h]) => texts.get(h)).join(' | '); if (r !== w) ng(`${p.id}：鳴った音の名前を取り違える\n   ${r}\n   ${w}`);
}
// アーティファクトに一度に送れるのは 256 ファイル・64MB まで（超えたら何回かに分ける）。むやみに増えたら気づけるように、上限を決めておく
if (files.length > 400) ng(`ファイルが多すぎる：${files.length}`); if (bytes > 60e6) ng(`大きすぎる：${(bytes / 1e6).toFixed(1)}MB`);
if (want.length !== new Set(want.map((p) => p.id)).size) ng('束の名前が重なっている');
console.log(bad ? `録音：${bad} 件の問題` : `録音 OK：${files.length}ファイル・${clips}本・${(bytes / 1e6).toFixed(1)}MB・${Math.round(bytes / AUDIO.fb * AUDIO.ms / 60000)}分`); process.exit(bad ? 1 : 0);
