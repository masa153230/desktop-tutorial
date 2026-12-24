// TOEIC 教材の形式チェック：単語の重複・例文の対象語、Part 1 の絵、Part 1/2/5 の選択肢数、Part 3/4/6/7 の設問
const T = require('../src/toeic-data.js');
let bad = 0; const fail = (m) => { bad++; console.log('NG', m); };
const ids = new Set();
for (const w of T.words) {
  if (ids.has(w.id.toLowerCase())) fail('単語の重複 ' + w.id); ids.add(w.id.toLowerCase());
  if (!w.pos || !w.ja || (!w.src && (!w.ex || !w.exJa))) fail('欠け ' + w.id);
  if (w.form && !w.ex.includes(w.form)) fail('例文に対象語がない ' + w.id);
  if (!w.src && !w.form) fail('対象語の印がない ' + w.id);
  if (![300, 450, 600, 730, 860, 990].includes(w.band)) fail('帯 ' + w.id);
  if (!['名', '動', '形', '副', '前', '接', '句'].includes(w.pos)) fail('品詞 ' + w.id + ' ' + w.pos);
}
const bands = {}; for (const w of T.words) bands[w.band] = (bands[w.band] || 0) + 1;
for (const q of T.p5) {
  if ((q.q.match(/-------/g) || []).length !== 1) fail('Part5 空欄 ' + q.id + ' ' + q.q);
  if (q.choices.length !== 4 || new Set(q.choices).size !== 4) fail('Part5 選択肢 ' + q.id);
  if (!['pos', 'verb', 'prep', 'pron', 'rel', 'vocab', 'comp'].includes(q.cat)) fail('Part5 分類 ' + q.id);
  if (![1, 2, 3].includes(q.lv) || !q.ex) fail('Part5 lv/解説 ' + q.id);
  if (!/訳：.+[。？！]$/.test(q.ex)) fail('Part5 解説の最後に文の訳がない ' + q.id);
}
for (const q of T.p2) if (q.choices.length !== 3 || new Set(q.choices).size !== 3 || !q.ex || ![1, 2, 3].includes(q.lv)) fail('Part2 ' + q.id);
for (const s of [...T.p34, ...T.p7]) {
  if ((!s.ja && !/\.x/.test(s.id)) || !s.ex || ![1, 2, 3].includes(s.lv)) fail('セット ' + s.id);
  for (const q of s.qs) if (q.choices.length !== 4 || new Set(q.choices).size !== 4) fail('設問の選択肢 ' + s.id + ' ' + q.q);
}
for (const s of T.p34) for (const [sp, t] of s.lines) if (!['M', 'W', 'W2', 'N'].includes(sp) || !t) fail('話者 ' + s.id);
for (const s of T.p7) for (const d of s.docs) if (!(d.body || d.lines)) fail('文書が空 ' + s.id);
// Part 6：空所は {1}〜{4} が1つずつ順に並び、設問は4つ（1つは文を入れる問題）。解説は設問ごと
const isSent = (c) => /[.!?]$/.test(c);
for (const s of T.p6) {
  const d = s.docs[0]; if (s.docs.length !== 1 || (d.body.match(/\{\d\}/g) || []).join('') !== '{1}{2}{3}{4}') fail('Part6 空所 ' + s.id);
  if (![1, 2, 3].includes(s.lv) || !s.ja || s.qs.length !== 4) fail('Part6 lv/訳/設問数 ' + s.id);
  if (!['email', 'memo', 'letter', 'notice', 'ad', 'article'].includes(d.kind) || (['email', 'memo'].includes(d.kind) ? !(d.head && d.head.length) : d.kind !== 'letter' && !d.title)) fail('Part6 文書の種類・見出し ' + s.id);
  if (s.qs.filter((q) => isSent(q.choices[0])).length !== 1) fail('Part6 文を入れる問題が1つでない ' + s.id);
  s.qs.forEach((q, i) => { if (q.choices.length !== 4 || new Set(q.choices).size !== 4 || q.choices.some((c) => !c || c !== c.trim() || isSent(c) !== isSent(q.choices[0]))) fail(`Part6 選択肢 ${s.id} (${i + 1})`); if (!q.ex) fail(`Part6 解説 ${s.id} (${i + 1})`); });
}
// Part 1：絵があり、文は4つ、訳は選択肢の順に4つ。絵の読み上げ用の名前に答えを書かない。同じ絵は2問まで
const ART = require('../src/toeic-extra/load.js').P1_ART, isMock = new Set(T.mock.flatMap((f) => f.p1));
for (const q of T.p1) {
  if (!ART.names.includes(q.art)) fail(`Part1 絵がない ${q.id} ${q.art}`);
  if (q.choices.length !== 4 || new Set(q.choices).size !== 4 || q.choices.some((c) => !/^[A-Z][^|]*[^\s]\.$/.test(c))) fail('Part1 選択肢 ' + q.id);
  if (![1, 2, 3].includes(q.lv) || !q.ex || q.ja.length !== 4 || q.ja.some((x) => !/。$/.test(x)) || new Set(q.ja).size !== 4) fail('Part1 lv/訳/解説 ' + q.id);
}
for (const n of ART.names) {
  const svg = ART(n), qs = T.p1.filter((q) => q.art === n), label = (svg.match(/aria-label="([^"]*)"/) || [])[1];
  if (!qs.length || qs.length > 2 || new Set(qs.map((q) => isMock.has(q.id))).size !== 1) fail(`Part1 絵の使い方（1〜2問、練習と模試で共用しない） ${n}`);
  if (/NaN|undefined|null|\[object/.test(svg) || !/^<svg [^>]*viewBox="0 0 360 240"[^>]*>.*<\/svg>$/s.test(svg) || svg.length > 20000) fail(`Part1 絵がおかしい ${n}`);
  if (label !== '問題の絵') fail(`Part1 絵の名前で答えがわかる ${n}`);
}
if (new Set(T.p1.flatMap((q) => q.choices)).size !== T.p1.length * 4) fail('Part1 同じ文が2回出てくる');
const qids = [...T.p5, ...T.p1, ...T.p2, ...T.p34, ...T.p6, ...T.p7].map((q) => q.id); if (new Set(qids).size !== qids.length) fail('問題 id の重複');
// 並び順がそのまま id になっている問題に、途中の足し引きがないか。ずれると、復習・間違いノート・模試の割り当てが別の問題を指す（文を直しただけなら、ここの正解も書き換える）
const PINS = { 'p5.0': 'carefully', 'p5.55': 'whose', 'p5.110': 'can', 'x5.0': 'kind', 'x5.60': 'checking', 'x5.116': 'have we seen', 'y5.0': 'close', 'y5.33': 'lives', 'y5.55': 'more', 'p2.0': "It's on the second floor.", 'p2.48': 'My phone was off all day.', 'x2.0': "It's next to the bank.", 'x2.22': 'Only in the afternoon.', 'x2.44': 'That depends on the contractor.', 'y2.0': 'In about ten minutes.', 'y2.22': "Good idea. It's raining.", 'y2.44': 'She asked for a few changes.', 'p1.0': "She's watering some plants.", 'p1.20': 'Some plants are on a table.', 'p1.45': "There's a bridge over a river." };
for (const [id, first] of Object.entries(PINS)) { const q = [...T.p5, ...T.p2, ...T.p1].find((x) => x.id === id); if (!q || q.choices[0] !== first) fail(`id がずれている ${id}：「${first}」のはずが「${q ? q.choices[0] : 'なし'}」`); }
for (const g of T.grammar) if (!g.title || !g.body || !g.body.length || !g.tag) fail('文法レッスン ' + g.title);
const tags = new Set(T.p5.map((q) => q.tag).filter(Boolean)); for (const g of T.grammar) if (!tags.has(g.tag)) fail('文法レッスンに対応する Part 5 がない ' + g.tag);
// 同じ単語が綴り違いで2回出ていないか（名詞の résumé と動詞の resume のように、品詞が違うものは別の語）
const flat = (x) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]/g, ''); const seen = new Map();
for (const w of T.words) { const k = flat(w.id) + w.pos; if (seen.has(k)) fail(`単語の重複 ${seen.get(k)} と ${w.id}`); seen.set(k, w.id); }
// ミニ模試：3回分とも同じ構成で、問題は練習とも他の回とも重ならない
const used = new Set(); if (T.mock.length !== 3) fail('模試の回数 ' + T.mock.length);
for (const [i, f] of T.mock.entries()) {
  const get = (part) => f[part].map((id) => { const q = T[part].find((x) => x.id === id); if (!q) fail(`模試${i}: 無い問題 ${id}`); if (used.has(id)) fail(`模試${i}: 重複 ${id}`); used.add(id); return q; }).filter(Boolean);
  const p1 = get('p1'), p2 = get('p2'), p34 = get('p34'), p5 = get('p5'), p6 = get('p6'), p7 = get('p7'), n = (l) => l.reduce((a, x) => a + x.qs.length, 0);
  if (p1.length !== 2 || p2.length !== 10 || p34.length !== 2 || p5.length !== 15 || p6.length !== 1 || p7.length !== 2 || p1.length + p2.length + n(p34) !== 18 || p5.length + n(p6) + n(p7) !== 26) fail(`模試${i}: 問題数`);
  if (new Set(p34.map((x) => x.kind)).size !== 2) fail(`模試${i}: 会話と説明文が1つずつでない`);
  if (p6.some((x) => x.lv !== 2)) fail(`模試${i}: Part 6 のレベル`);
}
for (const q of T.p2) if (used.has(q.id) && q.pack) fail(`模試の問題が、練習の問題と録音の束を共用している ${q.id}`);
// 模試の問題とそっくりな問題が練習に残っていないか（練習で答えを覚えてしまう）
const bag = (x) => new Set(x.toLowerCase().replace(/[^a-z' ]/g, ' ').split(/\s+/).filter((w) => w.length > 2)), like = (a, b) => { const n = [...a].filter((x) => b.has(x)).length; return n / (a.size + b.size - n); };
for (const [part, th] of [['p5', 0.55], ['p2', 0.6]]) { const l = T[part].map((q) => [q, bag(q.q)]); for (const [a, x] of l) if (used.has(a.id)) for (const [b, y] of l) if (a !== b && like(x, y) >= th) fail(`模試の ${a.id} とそっくり：${b.id}`); }
{ const l = T.p1.map((q) => [q, bag(q.choices[0])]); for (const [a, x] of l) if (used.has(a.id)) for (const [b, y] of l) if (a !== b && like(x, y) >= 0.5) fail(`模試の ${a.id} とそっくり：${b.id}`); }
const reading = [...T.p6, ...T.p7].map((s) => [s, new Set([...bag([...s.docs.map((d) => `${d.title || ''} ${d.body || d.lines.map((l) => l[2]).join(' ')}`), ...s.qs.map((q) => q.choices[0])].join(' '))].filter((w) => w.length > 3))]);
for (const [a, x] of reading) if (used.has(a.id)) for (const [b, y] of reading) if (a !== b && like(x, y) >= 0.25) fail(`模試の文書 ${a.id} とそっくり：${b.id}`);
// 中身を読まなくても当たる「選択肢の癖」がないか：いちばん長い（短い）選択肢だけを選び続けたときの正解率が、当てずっぽうより12ポイント以上高ければ失敗（同じ長さが並んだら山分け）
const one = (l) => l.flatMap((s) => s.qs || [s]), chars = (c) => c.length, wordsIn = (c) => c.trim().split(/\s+/).length;
const hitRate = (qs, score) => qs.reduce((a, q) => { const v = q.choices.map(score), m = Math.max(...v); return a + (v[0] === m ? 1 / v.filter((x) => x === m).length : 0); }, 0) / qs.length;
const TRICKS = { '長い（文字数）': chars, '長い（語数）': wordsIn, '短い（文字数）': (c) => -chars(c), '短い（語数）': (c) => -wordsIn(c) };
const drill = (part, f = () => true) => one(T[part].filter((q) => !used.has(q.id) && f(q))), inMock = (f, parts) => one(parts.flatMap((p) => f[p].map((id) => T[p].find((x) => x.id === id)).filter(Boolean)));
const groups = [...[1, 2, 3].map((lv) => [`Part 1 レベル${lv}`, drill('p1', (q) => q.lv === lv)]), ...[1, 2, 3].map((lv) => [`Part 2 レベル${lv}`, drill('p2', (q) => q.lv === lv)]), ['Part 3・4', drill('p34')], ['Part 5', drill('p5')], ['Part 5 語彙', drill('p5', (q) => q.cat === 'vocab')], ['Part 6 語句', drill('p6').filter((q) => !isSent(q.choices[0]))], ['Part 6 文を入れる', drill('p6').filter((q) => isSent(q.choices[0]))], ['Part 7', drill('p7')],
  ...T.mock.flatMap((f, i) => [[`模試${i + 1} リスニング`, inMock(f, ['p1', 'p2', 'p34'])], [`模試${i + 1} リーディング`, inMock(f, ['p5', 'p6', 'p7'])]])];
let worst = [0, ''];
for (const [name, qs] of groups) for (const [trick, score] of Object.entries(TRICKS)) {
  const luck = qs.reduce((a, q) => a + 1 / q.choices.length, 0) / qs.length, over = hitRate(qs, score) - luck; if (over > worst[0]) worst = [over, `${name}・いちばん${trick}`];
  if (over >= 0.12) fail(`${name}：いちばん${trick}選択肢を選ぶだけで ${Math.round((luck + over) * 100)}% 当たる（当てずっぽうは ${Math.round(luck * 100)}%）`);
}
console.log(`選択肢の長さの癖：当てずっぽうとの差は最大 ${Math.round(worst[0] * 100)} ポイント（${worst[1]}）`);
// Part 1 で「being のない文」「There で始まる文」のように、絵を見なくても選べる形に正解が寄っていないか
for (const [name, re] of [['being がない', /^(?!.*\bbeing\b)/], ['There で始まる', /^There/], ['has/have been がある', /\b(has|have) been\b/]]) { const qs = drill('p1'), hit = hitRate(qs, (c) => (re.test(c) ? 1 : 0)); if (hit >= 0.37) fail(`Part 1：「${name}」文を選ぶだけで ${Math.round(hit * 100)}% 当たる`); }
const cats = {}; for (const q of T.p5) cats[q.cat] = (cats[q.cat] || 0) + 1;
console.log('単語', T.words.length, bands, '/ Part5', T.p5.length, cats, '/ Part1', T.p1.length, '問', ART.names.length, '枚 / Part2', T.p2.length, '/ Part3・4', T.p34.length, 'セット', T.p34.reduce((a, s) => a + s.qs.length, 0), '問 / Part6', T.p6.length, '文書', T.p6.reduce((a, s) => a + s.qs.length, 0), '問 / Part7', T.p7.length, '文書', T.p7.reduce((a, s) => a + s.qs.length, 0), '問 / 文法レッスン', T.grammar.length);
console.log(bad ? `NG ${bad}件` : 'toeic data OK');
process.exit(bad ? 1 : 0);
