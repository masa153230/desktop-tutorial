// アプリが読み上げる英語を全部集めて、束（audio/ の1ファイル）ごとに並べる。node voice/lines.js [--all] > lines.json
// 前に録音したときと中身が同じ束には keep: 1 をつけ、あとの道具はそれを飛ばす（--all なら全部作り直す）
// 1行は { t: 画面の文, v: 声, s: 速さ, say: 読み方が文字どおりでないとき, pos: 単語の品詞（record などの読み分け）, to: 動詞で始まる短い例文 }
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const T = require('../src/toeic-data.js'), C = require('../src/content.js');
const en = C.courses.find((c) => c.id === 'en');

// 声の名前は 1文字目が国（a=アメリカ、b=イギリス）、2文字目が性別。本番と同じように、国と男女を混ぜる
const PAIRS = [['am_michael', 'af_heart'], ['af_bella', 'am_fenrir'], ['bm_george', 'af_heart'], ['af_heart', 'am_puck'], ['bf_emma', 'am_michael'], ['am_fenrir', 'bf_emma'], ['af_sarah', 'bm_george'], ['am_puck', 'af_bella']];
const MEN = ['am_michael', 'bm_george', 'am_fenrir', 'am_puck'], WOMEN = ['af_heart', 'bf_emma', 'af_bella', 'af_sarah'];
const EASY = ['af_heart', 'am_michael'], MIXED = ['af_heart', 'am_michael', 'bf_emma', 'am_fenrir', 'af_bella', 'bm_george'];
const paceOf = (lv) => [0.9, 0.9, 0.95, 1][lv] || 1;

// 数字・日付・電話番号は、アメリカ英語でふつうに読むときの言い方で書いておく
const SAY = {
  'between 3 and 5 p.m.': 'between three and five P.M.',
  'since 2020': 'since twenty twenty',
  'Your membership expires on March 31.': 'Your membership expires on March thirty-first.',
  'The bus fare went up to 250 yen.': 'The bus fare went up to two hundred fifty yen.',
  'The train departs at 8:15.': 'The train departs at eight fifteen.',
  'proceed to Gate 5': 'proceed to Gate Five',
  'Tom and Ann are 30 and 25, respectively.': 'Tom and Ann are thirty and twenty-five, respectively.',
  'The meeting is tentatively scheduled for May 3.': 'The meeting is tentatively scheduled for May third.',
  'The contract stipulates that payment is due in 30 days.': 'The contract stipulates that payment is due in thirty days.',
  'In Room 5.': 'In Room Five.', 'At platform 4.': 'At platform four.', 'The number 15.': 'The number fifteen.',
  'Attention, passengers on Flight 207 to Seattle. Because of bad weather in Seattle, this flight has been delayed by about one hour.': 'Attention, passengers on Flight two oh seven to Seattle. Because of bad weather in Seattle, this flight has been delayed by about one hour.',
  'The new departure time is 3:45. The departure gate has also changed from Gate 12 to Gate 18. We apologize for the inconvenience.': 'The new departure time is three forty-five. The departure gate has also changed from Gate twelve to Gate eighteen. We apologize for the inconvenience.',
  "Hi, this is Maria from Green Valley Dental Clinic, calling for Mr. Thomas Reed. I'm calling to remind you of your appointment tomorrow, October 14, at 11 A.M.": "Hi, this is Maria from Green Valley Dental Clinic, calling for Mr. Thomas Reed. I'm calling to remind you of your appointment tomorrow, October fourteenth, at eleven A.M.",
  'Please note that our clinic has moved to a new location at 250 Pine Street, right next to the city library.': 'Please note that our clinic has moved to a new location at two fifty Pine Street, right next to the city library.',
  'If you need to change your appointment, please call us at 555-0148 before 5 P.M. today. Thank you.': 'If you need to change your appointment, please call us at five five five, oh one four eight, before five P.M. today. Thank you.',
  'My number is 555-0182.': 'My number is five five five, oh one eight two.',
  'The store is open until 9 P.M.': 'The store is open until nine P.M.',
  'I have worked here since 2019.': 'I have worked here since twenty nineteen.',
  'Water boils at 100 degrees.': 'Water boils at one hundred degrees.',
  'The train leaves at 7:15.': 'The train leaves at seven fifteen.',
  'Drinks and sandwiches are sold in Car 4. The restaurant car is closed today.': 'Drinks and sandwiches are sold in Car Four. The restaurant car is closed today.',
  'Thank you for calling Bright Home Electronics. Our office is closed now. We are open from 9 A.M. to 6 P.M., Monday through Saturday.': 'Thank you for calling Bright Home Electronics. Our office is closed now. We are open from nine A.M. to six P.M., Monday through Saturday.',
};
// 聞き取りの検査で引っかかった文の録り直し。'声 文' に何回目かを書くと、前置きと速さを少し変えて作り直す（say.py の TAKES）
const RETAKE = {
  'bf_emma C': 3,
  'am_fenrir Our return policy allows thirty days.': 1,
  "am_michael You've finished the report, haven't you?": 1,
  "am_michael Here's your change.": 1,
};
const line = (t, v, s, pos) => Object.assign({ t, v, s }, SAY[t] ? { say: SAY[t] } : {}, pos ? { pos } : {}, RETAKE[`${v} ${t}`] ? { take: RETAKE[`${v} ${t}`] } : {});
const cut = (l, n) => Array.from({ length: Math.ceil(l.length / n) }, (_, i) => l.slice(i * n, i * n + n));

const packs = [];
cut(T.words, 60).forEach((ws, i) => packs.push({ id: `w${i}`, lines: ws.map((w) => line(w.w, 'af_heart', 0.9, w.pos)) }));
cut(T.words.filter((w) => w.ex), 20).forEach((ws, i) => packs.push({ id: `e${i}`, lines: ws.map((w, k) => { const l = w.band <= 450 ? EASY : MIXED; return Object.assign(line(w.ex, l[(i + k) % l.length], w.band <= 450 ? 0.9 : w.band <= 730 ? 0.95 : 1), w.pos === '動' && !/[.?!]$/.test(w.ex) ? { to: 1 } : {}); }) }));
// Part 2 は問いと答えが別の声。A・B・C は答えと同じ声で録り、画面で並べかえた順に組み立てる。1問で1束、あとから足した問題（pack つき）は8問で1束
const p2Lines = (qs, [a, b]) => [...qs.flatMap((q) => [line(q.q, a, paceOf(q.lv)), ...q.choices.map((c) => line(c, b, paceOf(q.lv)))]), ...['A', 'B', 'C'].map((x) => line(x, b, 0.9))];
T.p2.filter((q) => !q.pack).forEach((q, i) => packs.push({ id: q.id, lines: p2Lines([q], PAIRS[i % PAIRS.length]) }));
[...new Set(T.p2.map((q) => q.pack).filter(Boolean))].forEach((id, i) => packs.push({ id, lines: p2Lines(T.p2.filter((q) => q.pack === id), PAIRS[i % PAIRS.length]) }));
// Part 1 は絵1枚で1束。同じ絵の問題は、A〜D も答えも1人の声で通す
const READERS = ['af_heart', 'bm_george', 'af_bella', 'am_michael', 'bf_emma', 'am_puck', 'af_sarah', 'am_fenrir'];
[...new Set(T.p1.map((q) => q.art))].forEach((art, i) => { const v = READERS[i % READERS.length]; packs.push({ id: 'p1.' + art, lines: [...T.p1.filter((q) => q.art === art).flatMap((q) => q.choices.map((c) => line(c, v, paceOf(q.lv)))), ...['A', 'B', 'C', 'D'].map((x) => line(x, v, 0.9))] }); });
// Part 3・4 は1セットで1束。男女の声はセットごとに変える
T.p34.forEach((s, i) => {
  const v = { M: MEN[i % 4], W: WOMEN[(i + 1) % 4], W2: WOMEN[(i + 3) % 4], N: i % 2 ? MEN[(i >> 1) % 4] : WOMEN[(i >> 1) % 4] };
  packs.push({ id: s.id, lines: s.lines.map(([sp, t]) => line(t, v[sp] || v.N, paceOf(s.lv))) });
});
cut(T.grammar, 4).forEach((gs, i) => packs.push({ id: `g${i}`, lines: gs.flatMap((g) => (g.ex || []).map(([t]) => t)).map((t, k) => line(t, EASY[k % 2], 0.95)) }));
en.units.forEach((u) => {
  const l = u.items ? u.items.map((o) => o[0]) : [...new Set(u.curated.map((x) => x.listen).filter(Boolean))]; if (!l.length) return;
  packs.push({ id: `c.${u.id}`, lines: l.map((t, k) => line(t, /\s/.test(t) ? EASY[k % 2] : 'af_heart', 0.9)) });
});
for (const p of packs) { const seen = new Set(); p.lines = p.lines.filter((l) => !seen.has(l.t) && seen.add(l.t)); p.sig = crypto.createHash('sha1').update(JSON.stringify(p.lines)).digest('hex').slice(0, 12); }
module.exports = { packs };
if (require.main === module) {
  let old = {}; try { if (!process.argv.includes('--all')) old = JSON.parse(fs.readFileSync(path.join(__dirname, 'made.json'), 'utf8')); } catch { /* はじめて作るとき */ }
  for (const p of packs) if (old[p.id] === p.sig) p.keep = 1;
  process.stdout.write(JSON.stringify(packs));
}
