// ブラウザで通しの動作を確かめる：node e2e.js [名前の一部]
// 途中保存・今日の5分・実力チェック・正答率・復習の量・模試・2台の端末・音声の停止・書き取りの採点・チェスの盤・麻雀の鳴き
const { chromium, device, cloud, answer, finish, reload, heard } = require('./browser.js'); const { wall } = require('./mjstack.js');
const only = process.argv[2] || ''; let bad = 0, count = 0;
const ok = (cond, name, more = '') => { count++; if (!cond) bad++; console.log(cond ? '  ok ' : '  NG ', name, cond ? '' : more); };
const T = (page, f, arg) => page.evaluate(f, arg);
const CHECKED = { band: 300, at: 1, skip: 1, r: [], miss: [] };
const saved = (toeic = {}, rest = {}) => Object.assign({ v: 1, updatedAt: 1, toeic: Object.assign({ check: CHECKED }, toeic) }, rest);
const day = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5);
const tests = [];
const test = (name, f) => tests.push([name, f]);

test('実力チェック：帯を飛ばして始める', async (b) => {
  const d = await device(b), p = d.page;
  ok(/実力チェック/.test(await p.textContent('.five h2')), '初めて開くと実力チェックが出る');
  await p.click('.five .cta'); ok(await p.locator('.lesson .choice').count() === 4, '1回押すと、すぐ1問目');
  await finish(p, (i) => i < 10 || i === 11); // 300 と 450 は全問正解、600 は2問目だけ正解
  const c = await T(p, () => window.__T.TS().check); ok(c.band === 600 && c.miss.length === 2, '2問わからなかった帯から始まる', JSON.stringify(c));
  const w = await T(p, () => { const t = window.__T, f = t.freshWords(); return { first: f.slice(0, 2).map((x) => x.id).sort(), third: f[2].band, last: f[f.length - 1].band, known: t.wordCounts().known, learned: t.wordCounts().learned }; });
  ok(JSON.stringify(w.first) === JSON.stringify([...c.miss].sort()) && w.third === 600 && w.last === 450, '間違えた語 → 600点の語 → 飛ばした帯、の順に出る', JSON.stringify(w));
  ok(w.known === 11 && w.learned === 0, '正解した語は「もう知ってる」に入り、「覚えた」には数えない', JSON.stringify(w));
  await p.click('.result .cta'); ok(await p.locator('.wcard').count() === 1, '続けて今日の5分に入れる');
  ok(await T(p, () => window.__T.getL().queue.filter((e) => e._probe).length) === 2, '飛ばした帯から2語、抜き打ちが入る');
  ok(!d.errs.length, 'エラーなし', d.errs.join(' / ')); await d.close();
});

test('実力チェック：途中で閉じる', async (b) => {
  const d = await device(b), p = d.page;
  await p.click('.five .cta'); await finish(p, (i) => i !== 16, 17); await reload(p); await T(p, () => window.__T.go({ name: 'home' })); // 730点レベルの2問目だけ外して、閉じる
  const s = await p.textContent('.five p'); ok(/残りは多くても13問/.test(s), '残りは、次のレベルに進んだときの分まで数える', s);
  await p.click('.five .cta'); ok(await T(p, () => window.__T.getL().cleared) === 17, '18問目から始まる');
  const n = await finish(p); ok(n === 13, '書いてあったとおり、多くても13問で終わる', String(n));
  const c = await T(p, () => window.__T.TS().check); ok(c.all && c.miss.length === 1, '前に答えた分も合わせて判定する', JSON.stringify(c.r));
  ok(!d.errs.length, 'エラーなし', d.errs.join(' / ')); await d.close();
});

test('実力チェック：全部わかる人・何もわからない人', async (b) => {
  let d = await device(b); await d.page.click('.five .cta'); ok(await finish(d.page) === 30, '全問正解なら30問'); ok((await T(d.page, () => window.__T.TS().check)).all === true && /全部の帯を通過/.test(await d.page.textContent('.result h2')), '全部通過と出る'); await d.close();
  d = await device(b); await d.page.click('.five .cta'); ok(await finish(d.page, () => false) === 2, '2問で終わる'); ok((await T(d.page, () => window.__T.TS().check.band)) === 300, 'いちばん下から'); await d.close();
});

test('今日の5分：流れと結果', async (b) => {
  const due = Object.fromEntries(['meeting', 'office', 'price', 'open', 'help', 'buy', 'pay'].map((w) => ['tw.' + w, [2, day() - 1, 5]]));
  const d = await device(b, { saved: saved({}, { srs: due }), tts: true }), p = d.page;
  const plan = await T(p, () => { const x = window.__T.dailyPlan(); return { rev: x.rev.length, fresh: x.fresh.length, p5: x.p5 }; });
  ok(plan.rev === 7 && plan.fresh === 5 && plan.p5 >= 4, '復習が先に入り、新しい単語は5つまで', JSON.stringify(plan));
  await p.click('.five .cta'); const q = await T(p, () => window.__T.getL().queue.map((e) => (e.t === 'card' ? 'c' : e._p5 ? '5' : e._new ? 'n' : 'r')).join(''));
  ok(/^r{4}c{5}5+n{5}5+r{3}$/.test(q), '復習 → カード → Part 5 → 新しい語の問題 → Part 5 → 復習', q);
  ok(!(await T(p, () => window.__T.getL().queue.some((e) => e.listen || ['p2', 'dict', 'speak', 'type'].includes(e.t)))), '音や長い入力がいる問題は入らない');
  await finish(p); ok(/今日の5分、おわり/.test(await p.textContent('.result h2')), '結果が出る');
  await p.locator('.result .cta', { hasText: '今日はここまで' }).click(); ok(/終わった/.test(await p.textContent('.five h2')), 'ホームに「終わった」と出る');
  const s = await T(p, () => { const t = window.__T; return { due: t.srsDue('tw').length, box: t.getP().srs['tw.meeting'][0], n: t.TS().newDay.n, daily: !!t.TS().days[t.today()].daily }; });
  ok(s.due === 0 && s.box === 3 && s.n === 5 && s.daily, '復習が片付き、新しい語が数えられる', JSON.stringify(s));
  ok(!d.errs.length, 'エラーなし', d.errs.join(' / ')); await d.close();
});

test('もう知ってる', async (b) => {
  const d = await device(b, { saved: saved() }), p = d.page; await p.click('.five .cta');
  const before = await T(p, () => { const L = window.__T.getL(); return { w: L.queue[0].w.id, total: L.total, n: L.queue.filter((e) => e._new).length }; });
  await p.locator('.lfoot button', { hasText: 'もう知ってる' }).click();
  const a = await T(p, (w) => { const t = window.__T, L = t.getL(); return { rec: t.getP().srs['tw.' + w], gap: t.getP().srs['tw.' + w][1] - t.dayNo(), now: L.queue[0].w && L.queue[0].w.id, total: L.total, n: L.queue.filter((e) => e._new).length, still: L.queue.some((e) => e._item === 'tw.' + w), dup: L.queue.filter((e) => e._new).map((e) => e._item).length === new Set(L.queue.filter((e) => e._new).map((e) => e._item)).size }; }, before.w);
  ok(a.rec[3] === 'k' && a.gap === 35, '35日後に確かめる予定になる', JSON.stringify(a)); ok(!a.still && a.now !== before.w && a.total === before.total && a.n === before.n && a.dup, 'その語の問題は消え、次の新しい語で埋まる', JSON.stringify(a));
  for (let i = 0; i < 12; i++) await p.locator('.lfoot button', { hasText: 'もう知ってる' }).click(); ok(await p.locator('.wcard').count() === 1, '続けて押しても崩れない');
  await reload(p); ok(await p.locator('.wcard').count() === 1, '開き直しても、同じカードから続く');
  await finish(p); ok(await T(p, () => window.__T.TS().newDay.n) === 8, '「知ってる」は1日の新しい単語に数えない'); ok(!d.errs.length, 'エラーなし', d.errs.join(' / ')); await d.close();
});

test('途中で閉じても続きから', async (b) => {
  const d = await device(b, { saved: saved(), hash: '#toeic' }), p = d.page;
  await p.locator('.mrow').first().click(); for (let i = 0; i < 8; i++) await answer(p, i !== 6);
  const s0 = await T(p, () => { const t = window.__T, L = t.getL(); return { left: L.queue.length, first: L.queue[0]._item, cleared: L.cleared, wrong: L.wrong.size, srs: Object.keys(t.getP().srs).length }; });
  ok(s0.srs === 3, '答えた分はその場で保存される', JSON.stringify(s0));
  await reload(p); const s1 = await T(p, () => { const L = window.__T.getL(); return L && { left: L.queue.length, first: L.queue[0]._item, cleared: L.cleared, wrong: L.wrong.size, srs: Object.keys(window.__T.getP().srs).length }; });
  ok(JSON.stringify(s0) === JSON.stringify(s1), '開き直すと同じ問題から続く', JSON.stringify([s0, s1]));
  await p.click('.lbar .icon-btn'); await p.goto(d.url.split('#')[0] + '#home'); await reload(p);
  ok(/続きから/.test(await p.textContent('.five h2')) && /残り/.test(await p.textContent('.five p')), 'ホームにも続きのボタンが出る');
  await p.click('.five .cta'); ok(await T(p, () => window.__T.getL().queue.length) === s0.left, 'ホームから再開できる'); await finish(p);
  ok(await T(p, () => !window.__T.pausedOf('toeic') && window.__T.TS().days[window.__T.today()].words === 1), '終わると途中の記録は消え、メニューに印がつく');
  // 科目ごとに別々に残る
  await p.evaluate(() => window.__T.go({ name: 'course', cid: 'mn' })); await T(p, () => { const t = window.__T, c = t.BY_ID.mn, u = c.units.find((x) => x.items && !t.lessonsOf(c, x)[0].story); t.startLesson(c, u, t.lessonsOf(c, u)[0]); }); await answer(p); await answer(p); await p.click('.lbar .icon-btn');
  await T(p, () => { window.__T.startDaily({ name: 'home' }); }); await answer(p); await p.click('.lbar .icon-btn');
  ok(await T(p, () => !!window.__T.pausedOf('mn') && !!window.__T.pausedOf('toeic')), 'モンゴル語の途中と今日の5分の途中は、両方残る');
  ok(/途中：/.test(await p.locator('.ccard', { hasText: 'モンゴル語' }).textContent()), 'ホームのモンゴル語にも途中と出る');
  await T(p, () => window.__shiftDays(4)); await T(p, () => window.__T.render()); ok(await T(p, () => !window.__T.pausedOf('mn')), '3日たった途中の記録は出さない');
  ok(!d.errs.length, 'エラーなし', d.errs.join(' / ')); await d.close();
});

test('最後の1問のあとで閉じても記録が残る', async (b) => {
  const d = await device(b, { saved: saved(), hash: '#toeic' }), p = d.page; await T(p, () => window.__T.startPart('p5', { n: 3 }));
  for (let i = 0; i < 2; i++) await answer(p); const a = await T(p, () => window.__T.getL().queue[0].a); await p.locator('.choices > .choice').nth(a).click(); await p.locator('.lfoot .cta').click(); // 答えただけで「つづける」は押さない
  const x = await T(p, () => window.__T.getP().xp); await p.goto(d.url.split('#')[0] + '#home'); await reload(p);
  ok(x > 0 && await T(p, () => window.__T.getP().xp) === x && !(await T(p, () => window.__T.pausedOf('toeic'))), 'XP が入り、途中扱いにならない'); await d.close();
});

test('正答率は最初の答えだけ', async (b) => {
  const d = await device(b, { saved: saved(), hash: '#toeic' }), p = d.page; await T(p, () => window.__T.startPart('p5', { n: 10 }));
  let i = 0; const seen = new Set(); while (await p.locator('.lesson').count()) { const u = await T(p, () => window.__T.getL().queue[0]._uid); const first = !seen.has(u); seen.add(u); await answer(p, !(first && i % 2)); if (first) i++; }
  const s = await T(p, () => { const t = window.__T.TS(); return { h: Object.entries(t.hist).filter(([k]) => k.startsWith('p5')).map(([, v]) => v).join(''), miss: (window.__T.getP().mistakes.toeic || []).length, r: window.__T.getL().result.acc }; });
  ok(s.h.length === 10 && [...s.h].filter((x) => x === '1').length === 5, '10問中5問正解なら50%（やり直しの正解は数えない）', JSON.stringify(s));
  ok(s.miss === 5, 'やり直しで正解しても、苦手リストには残る', String(s.miss)); ok(s.r === 50, '結果の一発正解も50%', String(s.r)); await d.close();
});

test('新しい単語は本当に1日の上限まで・復習がたまると減る', async (b) => {
  let d = await device(b, { saved: saved(), hash: '#toeic' }), p = d.page;
  for (let i = 0; i < 3; i++) if (await T(p, () => window.__T.startWords(false))) await finish(p);
  ok(await T(p, () => window.__T.TS().newDay.n) === 10, '3回続けてやっても合計10語', String(await T(p, () => window.__T.TS().newDay.n)));
  await T(p, () => window.__shiftDays(1)); ok(await T(p, () => window.__T.newLeft()) === 10, '次の日はまた10語'); await d.close();
  const pile = async (n) => { d = await device(b, { saved: saved() }); const r = await T(d.page, (k) => { const t = window.__T; for (const w of t.TD.words.slice(0, k)) t.getP().srs['tw.' + w.id] = [1, t.dayNo() - 1, 5]; t.render(); return { left: t.newLeft(), text: document.querySelector('.five p').textContent }; }, n); await d.close(); return r; };
  const a = await pile(28), c = await pile(70); ok(a.left === 5 && /全部で28/.test(a.text) && /新しい単語 2 /.test(a.text), '1回で片づかない復習が8残るなら半分。待ち数もそのまま出す', JSON.stringify(a)); ok(c.left === 0 && /全部で70/.test(c.text) && !/新しい単語 \d/.test(c.text), '50残るなら新しい語は止める', JSON.stringify(c));
});

test('復習の間隔', async (b) => {
  const d = await device(b, { saved: saved() }), p = d.page;
  const r = await T(p, () => { const t = window.__T, k = 'tw.meeting', out = []; const at = (n) => window.__shiftDays(n); let n = 0; t.srsTouch(k, true); out.push(t.getP().srs[k][1] - t.dayNo()); t.srsTouch(k, true); out.push(t.getP().srs[k][0]); for (let i = 0; i < 4; i++) { n += t.getP().srs[k][1] - t.dayNo(); at(n); t.srsTouch(k, true); out.push(t.getP().srs[k][1] - t.dayNo()); } t.srsTouch(k, false); out.push(t.getP().srs[k][1] - t.dayNo()); return out; });
  ok(JSON.stringify(r) === '[1,1,4,12,35,90,1]', '1日 → 4日 → 12日 → 35日 → 90日。同じ日に2回正解しても延びず、間違えたら翌日', JSON.stringify(r)); await d.close();
});

test('ミニ模試：専用の問題・途中保存・点数', async (b) => {
  const d = await device(b, { saved: saved(), hash: '#toeic', tts: 30 }), p = d.page;
  const mix = await T(p, () => { const t = window.__T, out = []; for (const part of ['p1', 'p2', 'p34', 'p5', 'p6', 'p7']) for (let i = 0; i < 40; i++) for (const q of t.pickQs(part, 400)) if (t.RESERVED.has(q.id)) out.push(q.id); return { leak: new Set(out).size, n: t.RESERVED.size }; });
  ok(mix.leak === 0 && mix.n === 96, '模試の問題は練習に出ない', JSON.stringify(mix));
  const cheat = await T(p, () => { const t = window.__T, qs = (part, id) => { const x = t.TD[part].find((q) => q.id === id); return x.qs || [x]; };
    const hits = (f, parts, dir) => { let a = 0, n = 0; for (const part of parts) for (const id of f[part]) for (const q of qs(part, id)) { const v = q.choices.map((c) => c.length * dir), m = Math.max(...v); n++; if (v[0] === m) a += 1 / v.filter((x) => x === m).length; } return [a, n]; };
    return t.TD.mock.flatMap((f) => [1, -1].map((dir) => t.mockScore({ L: hits(f, ['p1', 'p2', 'p34'], dir), R: hits(f, ['p5', 'p6', 'p7'], dir) }).mid)); });
  ok(cheat.length === 6 && Math.max(...cheat) <= 230, '中身を読まずに長い（短い）選択肢だけを選んでも、推定スコアは当てずっぽう並み', cheat.join());
  await T(p, () => window.__T.startMock()); for (let i = 0; i < 18; i++) await answer(p, i % 3 !== 0);
  const left = await T(p, () => window.__T.qLeft(window.__T.getL())); await p.goto(d.url.split('#')[0] + '#home'); await reload(p);
  ok(new RegExp(`残り${left}問`).test(await p.textContent('.five')), 'ホームに途中の模試が出る', await p.textContent('.five'));
  await p.locator('.five .linkbtn', { hasText: 'ミニ模試' }).click(); await finish(p, (i) => i % 3 !== 0);
  const s = await T(p, () => { const t = window.__T.TS(), x = t.scores[t.scores.length - 1]; return { n: t.scores.length, L: x.l, R: x.r, form: x.form, lo: x.lo, mid: x.mid, hi: x.hi, rev: t.rev.ids.length }; });
  ok(s.n === 1 && s.L[1] === 18 && s.R[1] === 26 && s.lo < s.mid && s.mid < s.hi, '44問ぶんの点が1件だけ残る', JSON.stringify(s));
  await reload(p); ok(await T(p, () => window.__T.TS().scores.length) === 1, '結果の画面で開き直しても、点は二重に入らない');
  await T(p, () => window.__T.startMockRev()); const m = await finish(p); ok(m >= s.rev && await T(p, () => window.__T.TS().rev.ids.length) === 0, '見直しで正解すると一覧から消える');
  const forms = []; for (let i = 0; i < 3; i++) { await T(p, () => window.__T.startMock()); forms.push(await T(p, () => window.__T.getL().mock.form)); await finish(p); await T(p, (k) => window.__shiftDays(k), i + 1); }
  ok(forms.join() === '1,2,0', '3回分を順番に使う', forms.join()); const avg = await T(p, () => window.__T.mockAvg()); ok(avg.n === 3 && avg.hi - avg.lo < s.hi - s.lo, '3回の平均は、幅が狭くなる', JSON.stringify([avg, s]));
  ok(!d.errs.length, 'エラーなし', d.errs.join(' / ')); await d.close();
});

test('Part 1：絵・答え合わせ・記録', async (b) => {
  const d = await device(b, { saved: saved(), hash: '#toeic', noVoice: true, viewport: { width: 390, height: 660 } }), p = d.page;
  await p.click('[data-k="f.part"] summary'); await p.locator('.ptile', { hasText: 'Part 1' }).click();
  const q = await T(p, () => window.__T.getL().queue.map((e) => ({ t: e.t, id: e._q, art: e.art, a: e.a, c: e.choices, ja: e.ja, lv: window.__T.TD.p1.find((x) => x.id === e._q).lv, size: JSON.stringify(e).length })));
  ok(q.length === 6 && q.every((x) => x.t === 'p1' && x.lv === 1) && new Set(q.map((x) => x.art)).size === 6, '300点なら、レベル1の絵がちがう6枚で出る', JSON.stringify(q.map((x) => [x.id, x.art, x.lv])));
  ok(q.every((x) => x.size < 1500), '保存する問題に、絵そのものは入れない', q.map((x) => x.size).join());
  ok(await p.locator('.p1art svg').count() === 1 && await p.getAttribute('.p1art svg', 'aria-label') === '問題の絵' && await p.locator('.abc .choice').count() === 4 && !(await p.locator('.lesson').textContent()).includes(q[0].ja[0]), '絵が1枚と A〜D が出て、訳は見せない');
  const wrong = (q[0].a + 1) % 4; await p.locator('.abc .choice').nth(wrong).click(); await p.locator('.lfoot .cta').click();
  const rows = await p.locator('.lesson .script').last().locator('.sc-a').evaluateAll((l) => l.map((x) => [x.className.replace('sc-a en', '').trim(), x.textContent]));
  ok(rows.length === 4 && rows.every(([c, t], i) => t === `(${'ABCD'[i]}) ${q[0].c[i]}${q[0].ja[i]}` && c === (i === q[0].a ? 'right' : i === wrong ? 'wrong' : '')) && (await p.textContent('.lfoot')).includes(q[0].c[q[0].a]), '答えたあとに、4つの文と訳、正解と間違いの印が出る', JSON.stringify(rows));
  await p.locator('.lfoot .cta').click(); await answer(p); const r = await T(p, () => { const t = window.__T; return { h: t.TS().hist.p1, bank: JSON.stringify(t.getP().mistakes.toeic) }; });
  ok(r.h === '01' && r.bank.includes(q[0].id) && !r.bank.includes('<svg'), '正答率と、間違えた問題に残る（絵は番号だけ）', JSON.stringify(r).slice(0, 200));
  await T(p, () => window.__T.go({ name: 'toeic' })); ok(/Part 1\s*50%/.test(await T(p, () => document.querySelector('[data-k="f.acc"]').textContent)), 'TOEIC のページの正答率に出る');
  const many = (cur) => T(p, (c) => { const t = window.__T, seen = new Map(); let twice = 0; t.TS().cur = c; t.TS().last = {}; for (let i = 0; i < 300; i++) { const l = t.pickQs('p1', 6); if (l.length !== 6 || new Set(l.map((x) => x.art)).size !== 6) twice++; for (const x of l) { seen.set(x.id, x.lv); t.TS().last[x.id] = (Math.random() < .3 ? -1 : 1) * (1000 + i); } } return { twice, lv: [1, 2, 3].map((v) => [...seen.values()].filter((x) => x === v).length).join() }; }, cur);
  const low = await many(300), mid = await many(500); ok(low.twice + mid.twice === 0 && low.lv === '13,15,0' && mid.lv === '13,15,12', '1回に同じ絵は2度出ない。くり返せば全部出る（レベル3は450点を超えてから）', JSON.stringify([low, mid]));
  const menu = await T(p, () => { const t = window.__T, out = []; for (const cur of [300, 500, 700, 850]) { t.TS().cur = cur; t.render(); out.push([...document.querySelectorAll('.mrow b')].filter((x) => /Part 1/.test(x.textContent)).length); } return out; }); ok(menu.join() === '1,0,0,0', '「もっとやる日」に入るのは、450点になるまで', menu.join());
  ok(!d.errs.length, 'エラーなし', d.errs.join(' / ')); await d.close();
});

test('Part 6：空所・答え合わせ・記録', async (b) => {
  const d = await device(b, { saved: saved(), hash: '#toeic', noVoice: true, viewport: { width: 390, height: 700 } }), p = d.page;
  await p.click('[data-k="f.part"] summary'); await p.locator('.ptile', { hasText: 'Part 6' }).click();
  const q = await T(p, () => { const l = window.__T.getL(), s = l.queue[0].set; return { n: l.queue.length, id: s.id, lv: s.lv, a: s.qs.map((x) => x.a), c: s.qs.map((x) => x.choices), kids: s.qs.map((x) => (x.ex || '').length) }; });
  ok(q.n === 1 && /^p6\./.test(q.id) && q.lv === 1, '300点なら、レベル1の文書が1つ出る', JSON.stringify(q));
  const gaps = () => p.locator('.doc .gap').allTextContents(), wrong = (q.a[3] + 1) % 4, pick1 = (i, c) => p.locator('.mq').nth(i).locator('.choice').nth(c).click();
  ok((await gaps()).every((x, i) => x.startsWith(`(${i + 1}) ____`)) && (await gaps()).length === 4 && !/[{}]/.test(await p.textContent('.doc')), '本文に空所が4つ、番号順に並ぶ', (await gaps()).join(' / '));
  await pick1(0, wrong); await pick1(0, q.a[0]); await pick1(1, q.a[1]); await pick1(2, q.a[2]); ok((await gaps())[0] === `(1) ${q.c[0][q.a[0]]}` && /___/.test((await gaps())[3]), '選んだ語句が本文に入り、選び直すと入れかわる', (await gaps()).join(' / '));
  ok(await p.locator('.lfoot .cta').isDisabled(), '4つ選ぶまでは答え合わせできない');
  const inView = (sel, i) => p.waitForFunction(([s, k]) => { const r = document.querySelectorAll(s)[k].getBoundingClientRect(); return r.top >= -2 && r.top < innerHeight - 100; }, [sel, i], { timeout: 4000 }).then(() => true, () => false);
  await T(p, () => window.scrollTo(0, 0)); await p.locator('.doc .gap').first().click(); const down = await inView('.mq', 0); await p.locator('.gq').first().click(); ok(down && await inView('.gap', 0), '空所を押すと設問へ、設問の番号を押すと本文へ動く');
  await pick1(3, wrong); await p.locator('.lfoot .cta').click();
  ok((await gaps()).every((x, i) => x.endsWith(q.c[i][q.a[i]])) && await p.locator('.gap.done').count() === 4 && await p.locator('.gap.miss').count() === 1, '答え合わせのあとは、正しい文章になり、間違えた空所に印がつく', (await gaps()).join(' / '));
  ok(await p.locator('.mq .sx').count() === 4 && /4問中 3問正解.*目安30秒/.test(await p.textContent('.lfoot')) && await p.locator('.review-box .tip').count() === 1, '設問ごとの解説と、全文の訳が出る', await p.textContent('.lfoot'));
  ok(await inView('.mq', 3), '間違えた設問の解説まで動く');
  const r = await T(p, (id) => { const t = window.__T.TS(); return { h: t.hist.p6, set: t.last[id], q: [0, 1, 2, 3].map((i) => Math.sign(t.last[`${id}#${i}`])), bank: (window.__T.getP().mistakes.toeic || []).length }; }, q.id);
  ok(r.h === '1110' && r.set < 0 && r.q.join() === '1,1,1,-1' && r.bank === 0, '正答率と、問題ごとの正誤が残る', JSON.stringify(r));
  await p.locator('.lfoot .cta').click(); await T(p, () => window.__T.go({ name: 'toeic' })); ok(/Part 6\s*75%/.test(await T(p, () => document.querySelector('[data-k="f.acc"]').textContent)), 'TOEIC のページの正答率に出る');
  const menu = await T(p, () => { const t = window.__T, out = []; for (const cur of [300, 500, 700, 850]) { t.TS().cur = cur; t.render(); out.push([...document.querySelectorAll('.mrow b')].filter((x) => /Part 6/.test(x.textContent)).length); } return out; }); ok(menu.join() === '0,1,1,1', '「もっとやる日」には、450点を超えてから入る', menu.join());
  const seen = await T(p, () => { const t = window.__T; t.TS().cur = 300; return t.pickQs('p6', 8).map((x) => x.lv); }); ok(seen.filter((x) => x === 1).length === 7 && seen.includes(2), '出ていないレベル1を先に出し、なくなったらレベル2', seen.join());
  await T(p, () => window.__T.startPart('p6', { n: 2 })); await answer(p); const next = () => T(p, () => { const l = window.__T.getL(); return l && l.queue.length === 1 ? l.queue[0].set.id : null; }), nx = await next(); await reload(p); ok(nx && await next() === nx && await p.locator('.gap').count() === 4, '1つ目を終えて閉じても、2つ目の文書から再開できる', nx);
  ok(!d.errs.length, 'エラーなし', d.errs.join(' / ')); await d.close();
});

test('音の出ない環境', async (b) => {
  const d = await device(b, { saved: saved(), hash: '#toeic', noVoice: true }), p = d.page; ok(!(await T(p, () => window.__T.canSpeak())), '音声なしを再現');
  await T(p, () => window.__T.startMock()); await finish(p); ok(/音なし/.test(await p.textContent('.result h2')) && await T(p, () => window.__T.mockAvg()) === null, '模試は「音なし」と出て、平均には入らない');
  await T(p, () => window.__T.startDaily({ name: 'home' })); await finish(p); ok(!(await p.locator('.result .cta', { hasText: '聞き取り' }).count()), '聞き取りは勧めない'); ok(!d.errs.length, 'エラーなし', d.errs.join(' / ')); await d.close();
});

test('2台の端末を交互に使う', async (b) => {
  const c = cloud(); const A = await device(b, { cloud: c, saved: saved() }), B = await device(b, { cloud: c });
  await A.page.waitForTimeout(200); await T(B.page, () => location.reload()); await B.page.waitForTimeout(400);
  const add = (p, ids) => T(p, (x) => { const t = window.__T; for (const id of x) t.addMistake('toeic', t.exById(id)); t.save(); }, ids); const list = (p) => T(p, () => window.__T.getP().mistakes.toeic.map((m) => m.e._q).sort());
  await add(A.page, ['p5.11', 'p5.15']); await A.page.waitForTimeout(80); await T(B.page, () => { window.__T.Sync.seenAt = 0; }); await add(B.page, ['p5.18']); // B は A の記録をまだ見ていない（前に読んでから30秒以上たっている）
  await B.page.waitForTimeout(200); ok((await list(B.page)).join() === 'p5.11,p5.15,p5.18', '後から書いた端末でも、先の端末の苦手が残る', (await list(B.page)).join());
  await add(A.page, ['p5.20']); await add(B.page, ['p5.27']); await A.page.waitForTimeout(150); await reload(A.page, 300); await reload(B.page, 300); // ほぼ同時に書いて、片方が上書きした場合
  ok((await list(A.page)).length === 5 && (await list(B.page)).length === 5, 'ほぼ同時に使っても、開き直せばそろう', JSON.stringify([await list(A.page), await list(B.page)]));
  // 復習で消したものは復活しない
  await reload(A.page, 300); await T(A.page, () => { window.__T.startToeicReview(); }); await finish(A.page); await A.page.waitForTimeout(100); ok(!(await list(A.page)).length, 'A で全部克服'); await T(B.page, () => { window.__T.Sync.seenAt = 0; window.__T.save(); }); await B.page.waitForTimeout(200); ok(!(await list(B.page)).length, 'B の古い記録で復活しない', (await list(B.page)).join());
  // 設定・途中のレッスン・正答率も両方で合う
  await T(A.page, () => { const t = window.__T; t.TS().exam = '2027-06-20'; t.TS().setAt = Date.now(); t.histPush('p2', true); t.save(); }); await A.page.waitForTimeout(80); await T(B.page, () => { const t = window.__T; t.histPush('p7', true); t.startDaily({ name: 'home' }); }); await answer(B.page); await T(B.page, () => { window.__T.Sync.seenAt = 0; window.__T.save(); }); await B.page.waitForTimeout(200); await A.page.goto(A.url.split('#')[0] + '#home'); await reload(A.page, 300);
  const x = await T(A.page, () => { const t = window.__T, s = t.TS(); return { exam: s.exam, p2: (s.hist.p2 || '').length, p7: (s.hist.p7 || '').length, card: document.querySelector('.five h2').textContent }; }); ok(x.exam === '2027-06-20' && x.p2 === 1 && x.p7 === 1 && x.card === '続きから', '受験日・正答率・途中のレッスンが両方の端末にそろう', JSON.stringify(x));
  const w = c.writes; await A.page.waitForTimeout(400); ok(c.writes === w, '何もしていない間は書きこまない', String(c.writes - w)); ok(![...A.errs, ...B.errs].length, 'エラーなし', [...A.errs, ...B.errs].join(' / ')); await A.close(); await B.close();
});

test('新しい端末で、クラウドを読み終える前に始める', async (b) => {
  const c = cloud(); const A = await device(b, { cloud: c, saved: saved({ check: { at: 9, band: 600, r: [[5, 5]], miss: [] } }) }); await A.page.waitForTimeout(200); await A.close(); c.delay = 900;
  const d = await device(b, { cloud: c, wait: 50 }); await d.page.click('.five .cta'); await d.page.waitForTimeout(1500); ok((await T(d.page, () => window.__T.getL().title)) === '今日の5分' && await T(d.page, () => window.__T.TS().check.band) === 600, '読み終えてから、前の続きで始まる', await T(d.page, () => window.__T.getL() && window.__T.getL().title)); await d.close();
});

test('クラウドが使えないとき', async (b) => {
  const c = cloud(); c.fail = 'unavailable'; const d = await device(b, { cloud: c, saved: saved() }), p = d.page; await p.click('.five .cta'); await answer(p); await answer(p); await p.waitForTimeout(100); ok(await T(p, () => JSON.parse(localStorage.getItem('yorozu-dojo-v1')).paused.toeic.s.cleared) === 2, '端末には残る'); ok(!d.errs.length, 'エラーなし', d.errs.join(' / ')); await d.close();
});

test('音声：抜けたら止まる・勝手に鳴らない', async (b) => {
  const d = await device(b, { saved: saved(), hash: '#toeic', tts: 4000 }), p = d.page; const playing = () => T(p, () => window.__playing());
  await T(p, () => window.__T.startPart('p34', { n: 1 })); await p.click('.tplay'); await p.waitForTimeout(60); ok(await playing() && /止める/.test(await p.textContent('.tplay')), '再生中は「止める」になる'); await p.click('.tplay'); await p.waitForTimeout(60); ok(!(await playing()) && /もう一度/.test(await p.textContent('.tplay')), '押すと止まる');
  await p.click('.tplay'); await p.waitForTimeout(60); await p.click('.lbar .icon-btn'); await p.waitForTimeout(60); ok(!(await playing()), '× で抜けると止まる');
  await T(p, () => window.__T.startPart('p2', { n: 3 })); await p.waitForTimeout(400); ok(await playing(), 'Part 2 は自動で流れる'); await answer(p); await p.waitForTimeout(60); const n0 = await T(p, () => window.__spoken.length); ok(!(await playing()), '次の問題に進むと、前の音は止まる'); await p.click('.lbar .icon-btn'); await p.waitForTimeout(500); ok(await T(p, () => window.__spoken.length) === n0 && !(await playing()), '画面を出たあとで鳴り出さない');
  await T(p, () => window.__T.startMock()); await until(p, () => window.__playing()); ok(/再生中/.test(await p.textContent('.tplay')), '模試は1回だけ流れる'); await d.close();
});

// ここから録音。noVoice は、録音のほかに声がないスマホの代わり
const until = async (page, f, arg, ms = 8000) => { await page.waitForFunction(f, arg, { timeout: ms }).catch(() => {}); };
const texts = (l) => l.flatMap((x) => x.clips.map((c) => c.text));
const sounded = (p) => until(p, () => window.__plays.some((x) => !x.blob || x.blob.size > 1000)); // はじめのひと押しで鳴らす無音は数えない
const idle = (p) => sounded(p).then(() => until(p, () => !document.querySelector('.tplay.on')));
test('録音：ひと押しで始めて、そのまま自動で鳴る', async (b) => {
  const d = await device(b, { saved: saved(), clips: true, noVoice: true }), p = d.page; ok(await T(p, () => window.__T.canSpeak()), '端末に声がなくても、音声ありの画面になる');
  await p.click('.five .cta'); const w = await p.textContent('.wcard .ww'); await sounded(p); let h = await heard(p);
  ok(h.length === 1 && texts(h).join() === w && !(await T(p, () => window.__blocked)), '「今日の5分」を押しただけで、最初の単語が鳴る', JSON.stringify([w, h]));
  await p.click('.wcard .mini-say'); await sounded(p); h = await heard(p); ok(texts(h).join() === (await p.textContent('.wcard .wex')).trim(), '例文のボタンで、その例文が鳴る', JSON.stringify(h)); await d.close();
  const e = await device(b, { saved: saved(), clips: true, tts: 60 }), q = e.page; await q.click('.five .cta'); await sounded(q); ok(texts(await heard(q)).length === 1 && await T(q, () => window.__spoken.length) === 0, 'Claude の声がある環境でも、録音を先に使う');
  await q.click('.lbar .icon-btn'); await T(q, () => window.__T.openSettings()); ok(/いまの音：録音/.test(await q.textContent('.sheet')), '設定に、いまの音の種類が出る'); ok(!d.errs.length && !e.errs.length, 'エラーなし', d.errs.concat(e.errs).join(' / ')); await e.close();
});

test('録音：Part 2・会話・書き取り・模試', async (b) => {
  const d = await device(b, { saved: saved({ rate: 0.9 }), hash: '#toeic', clips: true, noVoice: true }), p = d.page; const tile = p.locator('.ptile', { hasText: 'Part 2' }); if (!(await tile.isVisible())) await p.locator('.fold', { has: tile }).locator('summary').first().click(); await tile.click(); await idle(p); let q = await T(p, () => window.__T.getL().queue[0]), h = (await heard(p)).pop();
  ok(q.t === 'p2' && !(await T(p, () => window.__blocked)), 'TOEIC のページから始めても、押したのは1回だけで流れる');
  ok(h && texts([h]).join('|') === [q.qtext, 'A', q.choices[0], 'B', q.choices[1], 'C', q.choices[2]].join('|'), '問い → A → B → C が、画面の順番どおりに流れる', JSON.stringify([q.qtext, q.choices, h]));
  ok(h && h.clips.every((c) => c.packs.includes(q.pack || q._q)) && Math.abs(h.rate - 0.9) < 0.001, 'その問題の録音だけを、設定した速さで使う', JSON.stringify(h)); ok(/もう一度/.test(await p.textContent('.tplay')), '終わると「もう一度」になる');
  await answer(p); await sounded(p); ok((await heard(p)).length === 1, '2問目からは、押さなくても流れる');
  await p.click('.lbar .icon-btn'); await p.waitForTimeout(100); ok(await T(p, () => window.__audio.paused), '× で抜けると止まる'); await T(p, () => { window.__plays.length = 0; });
  await T(p, () => window.__T.startPart('p34', { n: 1 })); await p.click('.tplay'); await idle(p); q = await T(p, () => window.__T.getL().queue[0].set); h = (await heard(p)).pop(); ok(h && texts([h]).join('|') === q.lines.map((l) => l[1]).join('|') && h.clips.every((c) => c.packs.includes(q.id)), 'Part 3・4 は、せりふの順に流れる', JSON.stringify([q.id, h]));
  await p.click('.lbar .icon-btn'); await T(p, () => window.__T.startDict(false)); await sounded(p); const t = await T(p, () => window.__T.getL().queue[0].text); h = await heard(p); await p.click('.listen-big .slow'); await sounded(p); const s = await heard(p); ok(texts(h).join() === t && texts(s).join() === t && s[0].rate === 0.75, '書き取りは自動で流れ、「ゆっくり」は遅くなる', JSON.stringify([t, h, s]));
  await p.click('.lbar .icon-btn'); await T(p, () => window.__T.startMock()); await idle(p); ok(await p.locator('.tplay[disabled]').count() === 1 && /1回だけ/.test(await p.textContent('.tplay')) && (await heard(p)).length === 1, '模試は1回だけ流れて、押せなくなる'); ok(await T(p, () => window.__T.getL().mock.mute) === 0, '模試は音ありの点として扱う'); ok(!d.errs.length, 'エラーなし', d.errs.join(' / ')); await d.close();
});

test('録音：Part 1', async (b) => {
  const d = await device(b, { saved: saved(), hash: '#toeic', clips: true, noVoice: true, viewport: { width: 390, height: 660 } }), p = d.page; await p.click('[data-k="f.part"] summary'); await p.locator('.ptile', { hasText: 'Part 1' }).click(); await idle(p);
  const q = await T(p, () => window.__T.getL().queue[0]), h = (await heard(p)).pop(); ok(h && texts([h]).join('|') === q.choices.flatMap((c, i) => ['ABCD'[i], c]).join('|') && h.clips.every((c) => c.packs.includes('p1.' + q.art)), '押したのは1回だけで、A〜D が画面の順番どおりに流れる', JSON.stringify([q.choices, h]));
  ok(!(await p.locator('.lesson .script').count()), '答えるまで文は見せない'); const low = await p.locator('.abc .choice').last().boundingBox(), foot = await p.locator('.lfoot').boundingBox(); ok(await T(p, () => window.scrollY) === 0 && low.y + low.height <= foot.y, '小さいスマホでも、絵・再生・A〜D がスクロールなしで見える', JSON.stringify([low, foot]));
  await answer(p, false); await sounded(p); ok((await heard(p)).length === 1, '2問目からは、押さなくても流れる'); ok(!d.errs.length, 'エラーなし', d.errs.join(' / ')); await d.close();
});

test('録音：読めないとき・鳴らせないとき', async (b) => {
  let d = await device(b, { saved: saved(), hash: '#toeic', clips: /./, noVoice: true }), p = d.page; await until(p, () => !window.__T.canSpeak()); await T(p, () => window.__T.startPart('p2', { n: 1 })); ok(!(await p.locator('.tplay').count()) && /音声が出ない/.test(await p.textContent('.lesson')), 'どのファイルも読めなければ、鳴らないボタンを出さず、文字で出す'); await d.close();
  d = await device(b, { saved: saved(), hash: '#toeic', clips: /audio\/[pxy]/, noVoice: true }); p = d.page; await T(p, () => window.__T.startPart('p2', { n: 1 })); ok(!(await p.locator('.lesson .script').count()), 'はじめは文字を見せない'); await until(p, () => /再生|もう一度/.test(document.querySelector('.tplay').textContent)); await p.click('.tplay'); await p.locator('.lesson .subtle', { hasText: '文字で読む' }).click(); ok(await p.locator('.lesson .script').count() === 1 && await p.locator('.abc .choice').count() === 3, '1つだけ読めないときは、「文字で読む」が出て先へ進める');
  await p.click('.lbar .icon-btn'); await T(p, () => window.__T.startMock()); await p.click('.tplay'); await p.waitForTimeout(150); ok(!(await p.locator('.tplay[disabled]').count()), '模試で鳴らなかったら、再生ずみにしない'); await p.locator('.lesson .subtle', { hasText: '文字で読む' }).click(); ok(await T(p, () => window.__T.getL().mock.mute) === 1, '模試で文字を読んだら、音なしの点として扱う'); await d.close();
  d = await device(b, { saved: saved(), hash: '#toeic', clips: true, noVoice: true }); p = d.page; await T(p, () => window.__T.startPart('p2', { n: 1 })); await until(p, () => window.__blocked > 1); await p.waitForTimeout(100); ok(!(await p.locator('.lesson .subtle', { hasText: '文字で読む' }).count()) && (await p.textContent('.tplay')) === '再生', '自動再生を端末に止められただけなら、故障あつかいにせず「再生」を待つ'); await p.click('.tplay'); await sounded(p); ok((await heard(p)).length === 1, '押せば鳴る'); await d.close();
  d = await device(b, { saved: saved(), hash: '#toeic', clips: true, noVoice: true, noBlob: true }); p = d.page; await T(p, () => window.__T.startPart('p2', { n: 1 })); await p.click('.tplay'); await idle(p); const h = await heard(p); ok(h.length === 1 && h[0].data && h[0].clips.length === 7, 'blob: を鳴らせない環境では、別の渡し方でもう一度ためす', JSON.stringify(h)); await d.close();
  let down = true; d = await device(b, { saved: saved(), clips: { test: () => down }, noVoice: true }); p = d.page; await until(p, () => !window.__T.canSpeak()); const off = await T(p, () => window.__T.canSpeak()); down = false; await until(p, () => window.__T.canSpeak()); ok(!off && await T(p, () => window.__T.canSpeak()), '電波が戻れば、音ありに戻る'); await d.close();
});

test('録音：待たせるとき・だめなときは、黙っていない', async (b) => {
  let down = true; const d = await device(b, { saved: saved(), clips: { test: (f) => down && /audio\/[we]\d/.test(f) }, noVoice: true }), p = d.page; const toast = p.locator('.toast'); await p.click('.five .cta');
  await until(p, () => document.querySelector('.toast')); ok(await toast.count() === 1 && /電波/.test(await toast.textContent()), '単語の録音を読めないと、理由を短く出す'); await until(p, () => !document.querySelector('.toast')); ok(!(await toast.count()), '数秒で消える');
  await p.click('.wcard .say'); await until(p, () => document.querySelector('.toast')); ok(await toast.count() === 1, '押すたびに知らせる'); down = false; await T(p, () => { window.__plays.length = 0; }); await p.click('.wcard .say'); await sounded(p); ok(texts(await heard(p)).join() === await p.textContent('.wcard .ww'), '電波が戻れば、押し直すだけで鳴る');
  await p.route(/audio\/e\d/, async (r) => { await new Promise((f) => { setTimeout(f, 900); }); await r.fallback(); }); await p.click('.wcard .mini-say'); await until(p, () => document.body.classList.contains('sound-wait')); ok(await T(p, () => getComputedStyle(document.querySelector('.wcard .mini-say')).opacity) === '0.45', '読み込みを待つあいだは、ボタンを薄くする'); await sounded(p); ok(!(await T(p, () => document.body.classList.contains('sound-wait'))) && (await heard(p)).length === 1, '読み込めたら、そのまま鳴る'); await d.close();
});

test('録音：録音のない問題', async (b) => {
  let d, p; const ai = { id: 'ai34.x', lv: 1, kind: 'conv', title: 'AI作成の会話', lines: [['M', 'This line has no recording.'], ['W', 'Neither does this one.']], ja: '訳', qs: [{ q: 'Who?', choices: ['a', 'b', 'c', 'd'] }], ex: '', ai: true };
  const play = (p2) => T(p2, (s) => { const t = window.__T; t.openLesson([t.setEx(s, 'p34')], { title: 'AI' }); }, ai);
  d = await device(b, { saved: saved(), hash: '#toeic', clips: true, noVoice: true }); await play(d.page); ok(!(await d.page.locator('.tplay').count()) && await d.page.locator('.lesson .script').count() === 1, 'Claude が作った問題は録音がないので、声がなければ文字で出す'); await d.close();
  d = await device(b, { saved: saved(), hash: '#toeic', clips: true, tts: 30 }); await play(d.page); await d.page.click('.tplay'); await d.page.waitForTimeout(200); ok(await T(d.page, () => window.__spoken.length) === 1 && !(await heard(d.page)).length, '声があれば、Claude の声で読む'); await d.close();
  d = await device(b, { saved: saved(), hash: '#toeic', clips: true, deadVoice: true }); p = d.page; await play(p); await p.click('.tplay'); await until(p, () => !document.querySelector('.tplay.on')); ok(await T(p, () => window.__asked) === 2 && await p.locator('.lesson .subtle', { hasText: '文字で読む' }).count() === 1, '端末の声が黙ったままなら、4秒で見切って「文字で読む」を出す'); await p.click('.lbar .icon-btn'); await play(p); ok(!(await p.locator('.tplay').count()) && await p.locator('.lesson .script').count() === 1 && await T(p, () => window.__T.canSpeak()), '次からは、はじめから文字で出す（録音のある問題は音のまま）'); await d.close();
});

test('録音：アプリが読む文に抜けがない', async (b) => {
  const d = await device(b, { saved: saved(), hash: '#toeic', clips: true, noVoice: true }), p = d.page;
  const r = await T(p, () => {
    const t = window.__T, miss = new Set(); let n = 0; t.Speech.dict = {}; // 発話の問題も作らせる
    const see = (e) => { if (!e) return; for (const l of t.soundsOf(e)) { n++; if (!t.clipHas([l])) miss.add(l.text); } };
    const en = t.COURSES.find((c) => c.id === 'en');
    for (let k = 0; k < 6; k++) {
      for (const u of en.units) for (const l of t.lessonsOf(en, u)) if (!l.story) (t.buildLesson(en, u, l) || []).forEach(see);
      t.srsLesson(en, en.units.flatMap((u) => (u.items || []).map((_, i) => `en.${u.id}.${i}`))).forEach(see);
    }
    for (const w of t.TD.words) ['card', 'listen', 'm2w', 'cloze', 'w2m'].forEach((k) => see(t.wordEx(w, k)));
    t.TD.p2.forEach((q) => see(t.p2Ex(q))); t.TD.p34.forEach((s) => see(t.setEx(s, 'p34'))); const dp = t.dictPool(); [...dp.words, ...dp.talk].forEach((x) => see({ t: 'dict', text: x.text }));
    for (const g of t.TD.grammar) for (const [x] of g.ex || []) { n++; if (!t.clipHas([{ text: x }])) miss.add(x); }
    return { n, miss: [...miss] };
  });
  ok(r.n > 5000 && !r.miss.length, `単語・コース・TOEIC の全部（のべ${r.n}文）に録音がある`, JSON.stringify(r.miss.slice(0, 8))); await d.close();
});

test('やさしい問題の追加ぶん', async (b) => {
  const d = await device(b, { saved: saved({ hist: {}, last: { 'p5.1': -1, 'p34.c1': 1 } }), hash: '#toeic', clips: true, noVoice: true }), p = d.page;
  const r = await T(p, () => { const t = window.__T, isNew = (q) => /^(y\d|p\d+\.y)/.test(q.id), got = {}; for (const [part, n] of [['p2', 60], ['p34', 12], ['p5', 120], ['p7', 10]]) got[part] = t.pickQs(part, n).filter((q) => isNew(q) && q.lv === 1).length;
    const mock = new Set(t.TD.p2.filter((q) => t.RESERVED.has(q.id)).map((q) => q.q)); return { got, all: t.TD.p2.concat(t.TD.p34, t.TD.p5, t.TD.p7).filter((q) => isNew(q) && q.lv === 1).length, dict: t.dictPool().talk.length, leak: t.dictPool().talk.filter((x) => mock.has(x.text)).length }; });
  ok(r.got.p2 + r.got.p34 + r.got.p5 + r.got.p7 === r.all && r.all > 80, 'いまの300点の設定で、レベル1の追加ぶんが全部まわってくる。古い記録のままでも開ける', JSON.stringify(r)); ok(r.dict > 40 && r.leak === 0, '書き取りにも、模試専用の問題は出ない', JSON.stringify(r));
  const mixed = await T(p, () => { const t = window.__T; return t.TD.p2.map((q) => t.p2Ex(q)).filter((e) => new Set(t.soundsOf(e).flatMap((l) => t.clipParts(l)).map((c) => t.AUDIO.packs[c[0]][0])).size !== 1).map((e) => e._q); });
  ok(!mixed.length, 'Part 2 は、A・B・C の声と答えの声が、どの問題でも同じ束から出る', mixed.slice(0, 8).join());
  await T(p, () => { const t = window.__T; t.openLesson(['y2.0', 'y2.9'].map((id) => t.p2Ex(t.TD.p2.find((q) => q.id === id))), { title: 'Part 2' }); }); await p.click('.tplay');
  for (const pack of ['y2p0', 'y2p1']) { await idle(p); const h = (await heard(p)).pop(), q = await T(p, () => window.__T.getL().queue[0]); ok(h && texts([h]).join('|') === [q.qtext, ...q.choices.flatMap((c, i) => ['ABC'[i], c])].join('|') && h.clips.every((c) => c.packs.includes(pack)), `8問で1つの束でも、問い → A → B → C が画面の順に流れる（${pack}）`, JSON.stringify(h)); await answer(p); }
  await d.close();
});

test('文法レッスンが勝手に閉じない・START が読める', async (b) => {
  const d = await device(b, { saved: saved(), hash: '#toeic' }), p = d.page; await p.locator('.fold > summary', { hasText: '文法レッスン' }).click(); await p.locator('.gles summary').nth(2).click(); await p.evaluate(() => window.scrollTo(0, 900)); const y = await T(p, () => window.scrollY); await T(p, () => window.__T.render());
  ok(await p.locator('.gles[open]').count() === 1 && await p.locator('.fold[open]').count() === 1 && await T(p, () => window.scrollY) === y, '描き直しても開いたまま、位置もそのまま');
  await T(p, () => window.__T.go({ name: 'course', cid: 'en' })); const col = await T(p, () => { const s = getComputedStyle(document.querySelector('.start-tag')); return [s.color, s.backgroundColor]; }); ok(col[0] === 'rgb(255, 255, 255)', '明るいテーマでも START は白い字', col.join(' on ')); await d.close();
});

test('科目を隠す', async (b) => {
  const d = await device(b, { saved: saved() }), p = d.page; await p.locator('.linkbtn', { hasText: '出す科目' }).click(); for (const n of ['チェス', '麻雀']) await p.locator('.subj .chip', { hasText: n }).click(); await p.locator('.sheet .icon-btn').click();
  ok(await p.locator('.ccard').count() === 2 && !(await p.locator('.playcards').count()), '隠した科目とフリープレイがホームから消える'); await reload(p); ok(await p.locator('.ccard').count() === 2, '開き直しても隠れたまま'); await d.close();
});

test('書き取り・英作文の採点', async (b) => {
  const d = await device(b, { saved: saved() }), p = d.page; const diff = (a, r) => T(p, ([x, y]) => { const z = window.__T.dictDiff(x, y); return z.right === z.n; }, [a, r]); const same = (a, r) => T(p, ([x, y]) => window.__T.plain(x) === window.__T.plain(y), [a, r]);
  for (const [a, r, w] of [['The contract expires on March 31', 'The contract expires on March 31.', true], ['the contract expires on march thirty first', 'The contract expires on March 31.', true], ['please send your resume by email', 'Please send your résumé by e-mail.', true], ['please send your résumé by e-mail', 'Please send your résumé by e-mail.', true], ['mr chen is available on friday', 'Mr. Chen is available on Friday.', true], ['mister chan is available on friday', 'Mr. Chen is available on Friday.', true], ['it starts at 9 am', "It starts at nine a.m.", true], ['the meeting starts at ten', 'The meeting starts at two.', false], ['she work here', 'She works here every day.', false], ["i cannot come", "I can't come.", true], ['fulltime employees get a discount', 'Full-time employees get a discount.', true], ['he has 15 years of experience', 'He has 50 years of experience.', false]]) ok(await diff(a, r) === w, `書き取り「${a}」→ ${w ? '○' : '×'}`);
  for (const [a, r, w] of [["I'm a student", 'I am a student.', true], ['two hundred and fifty dollars', '250 dollars', true], ['he go to school', 'He goes to school.', false]]) ok(await same(a, r) === w, `英作文「${a}」→ ${w ? '○' : '×'}`); await d.close();
});

test('進捗のリセット', async (b) => {
  const c = cloud(); const d = await device(b, { cloud: c, saved: saved({}, { xp: 500 }) }), p = d.page; await p.waitForTimeout(150); await T(p, () => window.__T.openSettings()); await p.click('.danger'); await p.click('.danger'); await p.waitForTimeout(200); await reload(p, 300); ok(await T(p, () => window.__T.getP().xp) === 0, 'クラウドの古い記録で復活しない'); await d.close();
});

// 指（本物のタッチのイベント）で盤を触る。tap の dx, dy は、押したまま指が滑った分
async function finger(p) {
  const cdp = await p.context().newCDPSession(p), send = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x == null ? [] : [{ x, y }] });
  const at = async (sq) => (Array.isArray(sq) ? sq : T(p, (s) => { const q = document.querySelector(`.sq[data-sq="${s}"]`).getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; }, sq));
  const path = async (x, y, x2, y2, n) => { await send('touchStart', x, y); for (let i = 1; i <= n; i++) await send('touchMove', x + (x2 - x) * i / n, y + (y2 - y) * i / n); };
  return {
    tap: async (sq, dx = 0, dy = 0) => { const [x, y] = await at(sq); await path(x, y, x + dx, y + dy, dx || dy ? 2 : 0); await send('touchEnd'); await p.waitForTimeout(50); },
    drag: async (a, z, mid) => { const [x, y] = await at(a), [x2, y2] = await at(z); await path(x, y, x2, y2, 5); if (mid) await mid(); await send('touchEnd'); await p.waitForTimeout(50); },
    swipe: async (sq, dy) => { const [x, y] = await at(sq); await path(x, y, x, y + dy, 10); await send('touchEnd'); await p.waitForTimeout(350); },
  };
}
const board = (p) => T(p, () => ({ moves: window.__T.CP.game.history().join(' '), sel: [...document.querySelectorAll('.sq.sel')].map((x) => x.dataset.sq).join(), dots: document.querySelectorAll('.sq .dot').length }));
const chessAt = async (p, moves, color = 'w') => { await T(p, ([m, c]) => { const t = window.__T; t.go({ name: 'home' }); t.CP.game = null; t.getP().play = { chess: { moves: m, color: c, level: 1, clock: null } }; t.getP().playAt = { chess: Date.now() }; t.go({ name: 'chess' }); }, [moves.split(' ').filter(Boolean), color]); await p.waitForFunction(() => document.querySelector('.sq, .board3d')); };

test('チェス：盤の見やすさ', async (b) => {
  for (const [w, min] of [[390, 46], [320, 37]]) {
    const d = await device(b, { saved: saved(), noVoice: true, viewport: { width: w, height: 780 } }), p = d.page; await chessAt(p, 'e4 e5 Nf3');
    const s = await T(p, () => { const q = [...document.querySelectorAll('.sq')], pc = [...document.querySelectorAll('.sq .pc')], c = document.querySelector('.sq .co'); return { size: q[0].getBoundingClientRect().width, n: q.length, pieces: pc.length, svg: pc.filter((x) => x.querySelector('svg path')).length, fill: pc[0].querySelector('svg').getBoundingClientRect().height / q[0].getBoundingClientRect().height, co: parseFloat(getComputedStyle(c).fontSize), over: document.documentElement.scrollWidth - innerWidth, label: document.querySelector('[data-sq="f3"]').getAttribute('aria-label'), d3: !!document.querySelector('.board3d') }; });
    ok(!s.d3 && s.n === 64 && s.pieces === 32 && s.svg === 32, `${w}px：何も選ばなければ平らな盤で、駒は32枚とも自前の絵`, JSON.stringify(s));
    ok(s.size >= min && s.fill > 0.9 && s.co >= 9 && s.over === 0, `${w}px：1マス${min}px以上で、横にはみ出さない`, JSON.stringify(s)); ok(s.label === 'f3 白ナイト', '読み上げ用に、マスと駒の名前がつく', s.label);
    ok(!d.errs.length, 'エラーなし', d.errs.join(' / ')); await d.close();
  }
});

test('チェス：タップでも、つまんでも動く', async (b) => {
  const d = await device(b, { saved: saved(), noVoice: true, viewport: { width: 390, height: 640 } }), p = d.page, f = await finger(p); let s;
  await chessAt(p, 'e4 e5'); await f.tap('g1'); s = await board(p); ok(s.sel === 'g1' && s.dots === 3, 'タップした駒が選ばれ、行けるマスに印が出る', JSON.stringify(s));
  await f.tap('g1'); ok((await board(p)).sel === '', 'もう1回タップすると、選ぶのをやめる'); await f.tap('g1', 14, 6); ok((await board(p)).sel === 'g1', '指が15pxずれても、タップとして拾う');
  await f.tap('f3', 4, 17); ok((await board(p)).moves === 'e4 e5 Nf3', '行き先で指が滑っても動く');
  await chessAt(p, 'e4 e5'); let mid; await f.drag('g1', 'f3', async () => { mid = await T(p, () => ({ lift: document.querySelector('.sq.lift').dataset.sq, over: document.querySelector('.sq.over').dataset.sq, dots: document.querySelectorAll('.sq .dot').length })); });
  ok(mid.lift === 'g1' && mid.over === 'f3' && mid.dots === 3, 'つまんでいる間も、行けるマスと置く先が見える', JSON.stringify(mid)); ok((await board(p)).moves === 'e4 e5 Nf3', '離した所に置ける');
  await chessAt(p, 'e4 e5'); await f.drag('g1', 'g4'); s = await board(p); ok(s.moves === 'e4 e5' && s.sel === 'g1', '置けない所で離すと、動かさず、選んだだけになる', JSON.stringify(s)); await f.drag('e5', 'e4'); ok((await board(p)).moves === 'e4 e5', '相手の駒はつまめない');
  await chessAt(p, 'e4 e5'); await f.swipe('d5', -200); s = await T(p, () => window.scrollY); ok(s > 40 && (await board(p)).moves === 'e4 e5', '空いたマスからは、画面をスクロールできる', String(s));
  await T(p, () => window.scrollTo(0, 0)); await chessAt(p, 'e4 e5'); for (const q of ['g1', 'f3']) { await p.locator(`.sq[data-sq="${q}"]`).focus(); await p.keyboard.press('Enter'); } ok((await board(p)).moves === 'e4 e5 Nf3', 'キーボードでも動く');
  await chessAt(p, 'a4 b5 axb5 a6 bxa6 Bb7 axb7 h6'); await f.drag('b7', 'a8'); await p.locator('.pc-btn[aria-label="ナイト"]').click(); ok(/ bxa8=N$/.test((await board(p)).moves), 'つまんで昇格しても、駒を選べる', (await board(p)).moves);
  ok(!d.errs.length, 'エラーなし', d.errs.join(' / ')); await d.close();
});

test('チェス：相手の手が目で追える', async (b) => {
  // 自分の手から2.4秒、いちばん新しい手の駒が、着いたマスからどれだけ離れて見えているかを追う
  const watch = (p) => T(p, () => new Promise((done) => {
    const t0 = performance.now(), log = []; const step = () => {
      const g = window.__T.CP.game, l = g.history({ verbose: true }).pop(), sq = document.querySelector(`.sq[data-sq="${l.to}"]`), pc = sq.querySelector('.pc:not(.gone)').getBoundingClientRect(), q = sq.getBoundingClientRect(), t = performance.now() - t0;
      log.push({ t, mine: l.color === window.__T.CP.color, off: Math.hypot(pc.left - q.left, pc.top - q.top), gone: !!sq.querySelector('.gone') }); if (t < 2400) requestAnimationFrame(step); else done(log); }; step(); }));
  let d = await device(b, { saved: saved(), noVoice: true }), p = d.page, f = await finger(p); await chessAt(p, 'e4 e5'); await f.tap('d2'); await f.tap('d4');
  let log = await watch(p), cpu = log.filter((x) => !x.mine); ok(cpu.length && cpu[0].t > 450, '自分の駒が着くのを見てから、相手が動く', cpu[0] && String(cpu[0].t)); ok(cpu.some((x) => x.off > 30) && cpu[cpu.length - 1].off < 1, '相手の駒は、滑って動いて見える', String(Math.max(...cpu.map((x) => x.off))));
  await chessAt(p, 'e4 d5'); await f.tap('e4'); await f.tap('d5'); log = await watch(p); const mine = log.filter((x) => x.mine); ok(mine.some((x) => x.gone && x.off > 3), '取られる駒は、着くまで残る'); ok(await T(p, () => !document.querySelector('.gone')), '着いたら消える');
  await chessAt(p, 'e4 d5'); await f.drag('e4', 'd5'); ok(await T(p, () => !document.querySelector('.gone') && !document.getAnimations().some((a) => a.effect.target.classList.contains('pc'))), 'つまんで置いた手は、もう一度動いて見せない');
  await T(p, () => { window.__T.CP.game = null; window.__T.go({ name: 'home' }); }); await chessAt(p, 'e4 e5 Nf3 Nc6'); ok(await T(p, () => !document.getAnimations().some((a) => a.effect.target.classList.contains('pc'))), '開き直しただけなら、駒は動かない'); ok(!d.errs.length, 'エラーなし', d.errs.join(' / ')); await d.close();
});

test('チェス：3Dは自分で選んだときだけ', async (b) => {
  const d = await device(b, { saved: saved(), noVoice: true }), p = d.page; await chessAt(p, 'e4 e5'); const btn = (t) => p.locator('.cbtns button', { hasText: t });
  await btn('3D表示').click(); await until(p, () => document.querySelector('.board3d')); ok(await T(p, () => window.__T.getP().board3d) === true, '押すと3Dになり、設定に残る'); await reload(p); await chessAt(p, 'e4 e5'); await until(p, () => document.querySelector('.board3d')); ok(true, '開き直しても3Dのまま');
  // 3Dでも、指が滑ったタップを拾う（g1 のナイトがいる場所は、横に探して見つける）
  await p.waitForTimeout(500); const f = await finger(p), box = await p.locator('.board3d canvas').boundingBox(), sel = () => T(p, () => window.__T.CP.sel), clear = () => T(p, () => { window.__T.CP.sel = null; window.__T.render(); }); let at = null;
  for (let x = box.x + box.width * 0.6; !at && x < box.x + box.width; x += 12) { const q = [x, box.y + box.height * 0.85]; await f.tap(q); if (await sel() === 'g1') at = q; await clear(); }
  let hit = 0; for (const [dx, dy] of [[12, 0], [-9, 5], [3, -10]]) { await f.tap(at, dx, dy); if (await sel() === 'g1') hit++; await clear(); } ok(hit === 3, '3Dの盤でも、指が10px滑ったタップで駒を選べる', String(hit));
  await btn('2D表示').click(); ok(await p.locator('.sq').count() === 64 && await T(p, () => window.__T.getP().board3d) === false, '2Dに戻せて、それも残る'); ok(!d.errs.length, 'エラーなし', d.errs.join(' / ')); await d.close();
});

test('チェス：レッスンの盤', async (b) => {
  const d = await device(b, { saved: saved(), noVoice: true }), p = d.page, f = await finger(p); const open = async (ex) => { await T(p, (e) => window.__T.openLesson([e], { title: 'テスト', cid: 'ch' }), Object.assign({ t: 'chess', ex: 'テスト' }, ex)); await p.waitForFunction(() => document.querySelector('.sq')); };
  await open({ mode: 'squares', q: 'ポーンが動けるマス', fen: '8/7k/8/8/8/8/5P2/K7 w - - 0 1', from: 'f2' }); await f.tap('f3'); await f.tap('f4'); ok(await p.locator('.sq.pick').count() === 2, '動けるマスを選べる'); await p.locator('.lfoot .cta').click(); ok(await p.locator('.lfoot.good').count() === 1, '全部選ぶと正解');
  await open({ mode: 'move', q: '1手で詰ます', fen: '6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', goal: 'mate' }); await f.drag('a1', 'a8'); await until(p, () => document.querySelector('.lfoot.good')); ok(true, 'つまんで詰ませても正解になる');
  const line = await T(p, () => { const t = window.__T, all = t.BY_ID.ch.units.flatMap((u) => u.lessons.flatMap((l) => l.items || l.ex || [])); return all.find((e) => e.mode === 'line') || null; });
  if (line) {
    await open(line); const [g] = line.goal; await f.tap(g.slice(0, 2)); await f.tap(g.slice(2, 4)); await p.locator('.lfoot button', { hasText: 'わからない' }).click(); await p.waitForTimeout(1500);
    const n = await T(p, () => document.querySelectorAll('.sq.mine').length); ok(n === 0, '相手の手を待つ間に「わからない」を押しても、そのあと駒は動かせない', String(n));
  } else ok(false, '2手詰めの問題が見つからない');
  ok(!d.errs.length, 'エラーなし', d.errs.join(' / ')); await d.close();
});

// 対面が自分の白をポンして北を切る場面を、必ず作る。出来事と時刻を window.__ev に残す
async function ponScene(b, o = {}) {
  const d = await device(b, { saved: saved({}, o.flat ? { mj3d: false } : {}), noVoice: true }), p = d.page;
  await T(p, (wl) => { const t = window.__T, G = t.MJG.Game.prototype, run = G.run; G.shuffle = (a) => { a.splice(0, a.length, ...wl); return a; }; window.__ev = []; G.run = function () { this.dealer = this.startDealer = 0; const h = this.hooks, e = h.emit; h.emit = (ev, s, ...a) => { window.__ev.push({ t: performance.now(), ev, s }); return e(ev, s, ...a); }; return run.call(this); }; t.go({ name: 'mjplay' }); }, wall());
  if (!o.flat) await p.waitForTimeout(1500);
  await p.locator('.cta', { hasText: '対局をはじめる' }).click(); await until(p, () => window.__T.MP.ui.kind === 'turn'); if (!o.flat) await until(p, () => document.querySelector('.mj3d canvas')); await T(p, () => { window.__ev.length = 0; });
  await p.locator('.phand .tbtn[aria-label^="白"]').click(); await until(p, () => document.querySelector('.mjnews')); return d;
}
const gaps = (p) => T(p, () => { const e = window.__ev, i = e.findIndex((x) => x.ev === 'call'), j = e.findIndex((x, k) => k > i && x.ev === 'discard'), k = e.findIndex((x, m) => m > j && x.ev === 'draw'); return { who: e[i].s, call: e[j].t - e[i].t, out: e[k].t - e[j].t }; });

test('麻雀：他家が鳴いたら、何が起きたか見える', async (b) => {
  for (const flat of [false, true]) {
    const d = await ponScene(b, { flat }), p = d.page, name = flat ? '平らな卓' : '3Dの卓'; const read = () => T(p, () => (document.querySelector('.mjnews') || {}).innerText || '');
    let s = await read(); ok(/対面が\s*ポン/.test(s) && /あなたの捨て牌/.test(s), `${name}：誰が、誰の牌をポンしたかが出る`, s); ok(await p.locator('.mjnews .meld .tile[title="白"]').count() === 3 && /対面の番/.test(await p.textContent('.mjact')), '鳴いた3枚と、いま誰の番かが見える', await p.textContent('.mjact'));
    await until(p, () => document.querySelector('.mjnews .out')); ok(await p.locator('.mjnews .out .tile[title="北"]').count() === 1, 'そのあと切った牌も出る'); await until(p, () => window.__T.MP.ui.kind === 'turn');
    const g = await gaps(p); ok(g.who === 2 && g.call > 1500 && g.out > 1000, '鳴いてから切るまで1.5秒以上、切ってから次まで1秒以上ある', JSON.stringify(g)); ok(!(await p.locator('.mjnews').count()), '自分の番には、札は消えている');
    ok(await p.locator('.newsline .tile[title="白"]').count() === 1 && await p.locator('.newsline .tile[title="北"]').count() === 1, '手牌の上に「対面 ポン 白→北」が残っている'); await p.locator('.phand .tbtn:not([disabled])').last().click(); await until(p, () => !document.querySelector('.newsline')); ok(true, '自分が切ると消える');
    ok(!d.errs.length, 'エラーなし', d.errs.join(' / ')); await d.close();
  }
});

test('麻雀：急ぐときは、卓をタップで進む', async (b) => {
  const d = await ponScene(b, { flat: true }), p = d.page; await p.click('.mjnews'); await until(p, () => document.querySelector('.mjnews .out')); await p.locator('.mjstage').click({ position: { x: 20, y: 250 } }); await until(p, () => window.__T.MP.ui.kind === 'turn');
  const g = await gaps(p); ok(g.call < 1200 && g.out < 1000, '2回タップすれば、待たずに自分の番まで進む', JSON.stringify(g)); ok(!d.errs.length, 'エラーなし', d.errs.join(' / ')); await d.close();
});

test('麻雀：1打ずつ、目で追える間がある', async (b) => {
  const d = await ponScene(b, { flat: true }), p = d.page; await until(p, () => window.__T.MP.ui.kind === 'turn');
  const wait = (who) => T(p, (who) => { const e = window.__ev, i = e.findIndex((x) => x.ev === 'discard' && x.s === who), k = e.findIndex((x, m) => m > i && x.ev === 'draw'); return i < 0 || k < 0 ? 0 : Math.round(e[k].t - e[i].t); }, who);
  const cpu = await wait(3); ok(cpu > 600 && cpu < 2500, '上家が切ってから次のツモまで、0.6秒以上ある', cpu + 'ミリ秒');
  await T(p, () => { window.__ev.length = 0; }); await p.locator('.phand .tbtn:not([disabled])').last().click(); await until(p, () => window.__ev.some((x) => x.ev === 'draw' || x.ev === 'call'));
  const me = await T(p, () => { const e = window.__ev, i = e.findIndex((x) => x.ev === 'discard'); return Math.round(e.find((x, k) => k > i && x.ev !== 'discard').t - e[i].t); }); ok(me > 500, '自分が切ったあとも、0.5秒以上ある', me + 'ミリ秒');
  ok(!d.errs.length, 'エラーなし', d.errs.join(' / ')); await d.close();
});

test('狭い画面：長い単語が途中で折れない・数字が枠からはみ出さない', async (b) => {
  for (const width of [320, 375, 390]) {
    const d = await device(b, { saved: saved({}), noVoice: true, viewport: { width, height: 780 } }), p = d.page; await T(p, () => document.fonts && document.fonts.ready.then(() => 0));
    const over = await T(p, () => { const t = window.__T, out = []; for (const [st, tx, xp] of [[1, 0, 105], [12, 55, 1234], [365, 1250, 123456]]) { const P = t.getP(); P.xp = xp; P.daily[t.today()] = tx; P.streak = st; P.last = t.today(); t.go({ name: 'home' });
      for (const s of document.querySelectorAll('.stat')) { const right = s.getBoundingClientRect().right - parseFloat(getComputedStyle(s).paddingRight), r = document.createRange(); r.selectNodeContents(s); const m = Math.max(...[...r.getClientRects()].map((q) => q.right)); if (m > right + 1 || !s.innerText.includes(s === document.querySelector('.stat:last-child') ? xp.toLocaleString('ja-JP') : '')) out.push(s.innerText.replace(/\s+/g, ' ') + ' ' + Math.round(m - right)); } } return out; });
    ok(!over.length, `幅${width}：連続日数・XP の桁が増えても、枠に収まる`, over.join(' / '));
    const cut = await T(p, () => { const t = window.__T, bad = []; for (const w of t.TD.words.filter((x) => Math.max(...x.w.split(' ').map((s) => s.length)) >= 9)) { t.openLesson([t.wordEx(w, 'card')], { cid: 'toeic', title: 'x' }); const n = document.querySelector('.ww').firstChild, r = document.createRange(); let k = 0; for (const s of w.w.split(' ')) { r.setStart(n, k); r.setEnd(n, k + s.length); if (new Set([...r.getClientRects()].map((q) => Math.round(q.top))).size > 1) bad.push(w.w); k += s.length + 1; } } return bad; });
    ok(!cut.length, `幅${width}：新出カードの単語が、語の途中で折れない`, cut.slice(0, 8).join(' ')); ok(!d.errs.length, 'エラーなし', d.errs.join(' / ')); await d.close();
  }
});

// 局の合間の英語。山を積んで、どの局も親の九種九牌ですぐ流れるようにする
async function gapScene(b, o = {}) {
  const d = await device(b, Object.assign({ saved: saved({}, { mj3d: false }), noVoice: true }, o)), p = d.page; await quickMJ(p); if (o.start !== false) await p.locator('.cta', { hasText: '対局をはじめる' }).click(); return d;
}
const quickMJ = (p) => T(p, (wl) => { const t = window.__T, G = t.MJG.Game.prototype, run = G.run; G.shuffle = (a) => { a.splice(0, a.length, ...wl); return a; }; G.run = function () { if (!this.handNo) this.dealer = this.startDealer = 1; return run.call(this); }; t.go({ name: 'mjplay' }); }, wall('quick'));
const kindMJ = (p) => T(p, () => window.__T.MP.ui.kind);
const nextHand = async (p) => { await p.locator('.sheet .cta', { hasText: '次の局へ' }).click(); await until(p, () => ['en', 'result', 'end'].includes(window.__T.MP.ui.kind) && (window.__T.MP.ui.kind === 'en' ? document.querySelector('.ensheet') : document.querySelector('.sheet .cta'))); return kindMJ(p); };
const enPick = async (p, right) => { await p.waitForTimeout(450); const i = await T(p, () => window.__T.MP.ui.ex.a); await p.locator('.ensheet .choice').nth(right ? i : (i + 1) % 4).click(); };
const enSkip = async (p) => { await p.waitForTimeout(450); await p.locator('.ensheet .linkbtn', { hasText: 'とばして' }).click(); };
const enWord = (p) => T(p, () => (window.__T.MP.ui.ex._item || '').slice(3));

test('麻雀：局の合間に、英語が1問出る', async (b) => {
  const d = await gapScene(b, { clips: true }), p = d.page; ok(await nextHand(p) === 'en', '「次の局へ」を押すと、次の局の前に1問出る');
  const s = await T(p, () => { const t = window.__T, m = t.getP().play.mj; return { honba: m.honba, turn: t.MP.g.players[1].drawn, plays: window.__plays.length, blocked: window.__blocked || 0, q: document.querySelector('.ensheet').innerText }; });
  ok(s.honba === 1 && s.turn == null, '前の局の結果は保存済みで、次の局はまだ始まっていない', JSON.stringify(s)); ok(/新しい単語（300点レベル）/.test(s.q) && /勘でいい/.test(s.q), '復習が来ていなければ、新しい単語', s.q); ok(!s.plays && !s.blocked, '勝手に音を鳴らさない', JSON.stringify(s));
  const w1 = await enWord(p); await p.locator('.ensheet .say').click(); await until(p, () => window.__plays.length > 1); ok(texts(await heard(p)).includes(await T(p, () => window.__T.MP.ui.ex.audio)), 'スピーカーを押せば、録音が鳴る');
  await enPick(p, true); ok(await p.locator('.ensheet .choice.right').count() === 1 && !(await p.locator('.ensheet .choice.wrong').count()) && /正解/.test(await p.textContent('.enfoot')) && /東1局1本場へ/.test(await p.textContent('.enfoot .cta')), '1回押せば、その場で答えがわかる', await p.textContent('.enfoot'));
  const r = await T(p, (w) => { const t = window.__T, P = t.getP(), x = t.TS(); return { box: (P.srs['tw.' + w] || [])[0], n: x.newDay.n, xp: P.xp, sec: x.study[t.today()], hist: x.hist.words || '', en: P.play.mj.en }; }, w1); ok(r.box === 1 && r.n === 1 && r.xp === 1 && r.hist === '' && r.en.n === 1 && r.en.ok === 1, '単語の復習予定と「今日の新しい語」に数える', JSON.stringify(r));
  await p.waitForTimeout(1600); ok(await kindMJ(p) === 'en', '自分で押すまで、次の局は始まらない'); await p.locator('.enfoot .cta').click(); await until(p, () => window.__T.MP.ui.kind === 'result'); ok(await T(p, () => window.__T.MP.g.honba) === 1 && await T(p, () => window.__T.TS().study[window.__T.today()]) >= 1, '押すと対局が続き、かけた時間も学習時間に入る');
  await until(p, () => document.querySelector('.sheet .cta')); await nextHand(p); const w2 = await enWord(p); ok(w2 && w2 !== w1, '同じ対局で、同じ語は続けて出ない', `${w1} → ${w2}`); await enPick(p, false); ok(await p.locator('.ensheet .choice.wrong').count() === 1 && /正解は/.test(await p.textContent('.enfoot')) && /あとでもう一度出る/.test(await p.textContent('.enfoot')), '間違えたら、正解と「あとでもう一度」が出る'); ok(await T(p, (w) => window.__T.getP().srs['tw.' + w][0], w2) === 0, '間違えた語は、箱0から');
  await p.locator('.enfoot .cta').click(); await until(p, () => document.querySelector('.sheet .cta') && window.__T.MP.ui.kind === 'result'); await nextHand(p); ok(await enWord(p) !== w2, 'すぐ次の合間には出さない'); await enPick(p, true); await p.locator('.enfoot .cta').click();
  await until(p, () => document.querySelector('.sheet .cta') && window.__T.MP.ui.kind === 'result'); await nextHand(p); ok(await enWord(p) === w2 && /さっき間違えた単語/.test(await p.textContent('.ensheet')), '2局あとに、間違えた語がもう一度出る', await p.textContent('.ensheet')); await enPick(p, true);
  ok(await T(p, (w) => window.__T.getP().srs['tw.' + w][0], w2) === 0, 'やり直しの正解で、復習の間隔は伸ばさない'); await T(p, () => { window.__T.MP.g.scores = [30000, 25000, 23000, 22000]; window.__T.MP.g.over = true; }); await p.locator('.enfoot .cta').click();
  await until(p, () => document.querySelector('.sheet .cta') && window.__T.MP.ui.kind === 'result'); ok(await nextHand(p) === 'end', '最後の局のあとは、出さずに終局へ'); ok(/合間の英語：3問中 2問 正解/.test(await p.textContent('.sheet')), '終局の画面に、最初の答えの正答数が出る', await p.textContent('.sheet')); ok(!d.errs.length, 'エラーなし', d.errs.join(' / ')); await d.close();
});

test('麻雀：合間の英語は、とばせる・切れる', async (b) => {
  const d = await gapScene(b), p = d.page; await nextHand(p); const w = await enWord(p); await T(p, () => { window.__T.MP.ui.at = Date.now(); }); await p.locator('.ensheet .linkbtn').last().click(); await p.locator('.ensheet .choice').first().click(); ok(await kindMJ(p) === 'en' && await T(p, () => window.__T.MP.ui.pick) === -1, '「次の局へ」を2度押しした勢いでは、答えたことにも、とばしたことにもならない');
  await enSkip(p); await until(p, () => document.querySelector('.sheet .cta') && window.__T.MP.ui.kind === 'result'); const r = await T(p, (w) => { const t = window.__T, P = t.getP(); return { srs: P.srs['tw.' + w] || null, xp: P.xp || 0, n: P.play.mj.en.n, sec: t.TS().study[t.today()] || 0 }; }, w); ok(!r.srs && !r.xp && !r.n && !r.sec, 'とばしたら、何も記録しない', JSON.stringify(r));
  await nextHand(p); await enSkip(p); await until(p, () => document.querySelector('.sheet .cta') && window.__T.MP.ui.kind === 'result'); await nextHand(p); ok(/これもとばすと/.test(await p.textContent('.ensheet')), '3回目は、とばす前に知らせる'); await enSkip(p); await until(p, () => document.querySelector('.sheet .cta') && window.__T.MP.ui.kind === 'result');
  ok(await nextHand(p) === 'result', '3回続けてとばしたら、その対局ではもう出ない'); await T(p, () => { window.__T.MP.g = null; window.__T.startMJ(); }); await until(p, () => document.querySelector('.sheet .cta')); ok(await nextHand(p) === 'en', '次の対局では、また出る');
  await p.waitForTimeout(450); await p.locator('.ensheet .linkbtn', { hasText: '今後は出さない' }).click(); ok(await T(p, () => window.__T.getP().mjEn) === false && /もう出さない/.test(await p.textContent('.enfoot')) && /設定/.test(await p.textContent('.enfoot')), '「今後は出さない」で切れ、戻し方も出る'); await p.locator('.enfoot .cta').click();
  await until(p, () => document.querySelector('.sheet .cta') && window.__T.MP.ui.kind === 'result'); ok(await nextHand(p) === 'result', '切ったら出ない'); await reload(p); ok(await T(p, () => window.__T.getP().mjEn) === false, '開き直しても、切れたまま');
  await T(p, () => { window.__T.go({ name: 'home' }); window.__T.openSettings(); }); const sw = p.getByRole('switch', { name: '麻雀の局の合間に英語を1問' }); ok(await sw.getAttribute('aria-checked') === 'false', '設定でも、切れている'); await sw.click(); ok(await T(p, () => window.__T.getP().mjEn) === true && await sw.getAttribute('aria-checked') === 'true', '設定で戻せる');
  const m = await T(p, () => { const { mergeProgress: M } = window.__T, a = { updatedAt: 9, setAt: 1, mjEn: true }, b = { updatedAt: 5, setAt: 3, mjEn: false }; return [M(a, b).mjEn, M(b, a).mjEn, M({ updatedAt: 9 }, { updatedAt: 5 }).mjEn]; }); ok(m[0] === false && m[1] === false && m[2] === undefined, '2台の端末では、あとから変えた方が残る', JSON.stringify(m)); ok(!d.errs.length, 'エラーなし', d.errs.join(' / ')); await d.close();
});

test('麻雀：合間の英語と、対局の続き', async (b) => {
  const d = await gapScene(b), p = d.page; await nextHand(p); await enPick(p, true); await p.waitForTimeout(100); await reload(p); await quickMJ(p); await p.locator('.cta', { hasText: '続きから（東1局・1本場' }).click(); await until(p, () => document.querySelector('.sheet .cta')); ok(await T(p, () => window.__T.MP.en.n) === 1, '答えたあとに閉じても、続きの局から始まり、数も残る', JSON.stringify(await T(p, () => window.__T.MP.en))); ok(await nextHand(p) === 'en', '続きの対局でも、次の合間に出る');
  await T(p, () => { const t = window.__T, P = t.getP(); delete P.play.mj.en; t.save(); }); await reload(p); await quickMJ(p); await p.locator('.cta', { hasText: '続きから' }).click(); await until(p, () => document.querySelector('.sheet .cta')); ok(await nextHand(p) === 'en', '前の版で途中だった対局も、そのまま続けられる');
  await T(p, () => { window.__T.MP.g = null; window.__T.MP.length = 'single'; window.__T.startMJ(); }); await until(p, () => document.querySelector('.sheet .cta')); await p.locator('.sheet .cta', { hasText: '次の局へ' }).click(); await until(p, () => window.__T.MP.ui.kind !== 'result'); ok(await kindMJ(p) === 'end' && !/合間の英語/.test(await p.textContent('.sheet')), '1局だけの対局では、出ない'); ok(!d.errs.length, 'エラーなし', d.errs.join(' / ')); await d.close();
});

test('麻雀：合間に出す問題の選び方', async (b) => {
  const due = Object.fromEntries(['meeting', 'office', 'price'].map((w) => ['tw.' + w, [2, day() - 1, 5]])); const d = await device(b, { saved: saved({}, { srs: due }), clips: true }), p = d.page;
  const r = await T(p, () => {
    const t = window.__T, tag = (e) => (e ? e.tag : null), out = {}; let s = t.newSide(); const got = [1, 2, 3, 4].map(() => t.sideQuestion(s)); out.order = got.map((e) => e._item.slice(3)); out.tags = got.map(tag);
    out.listen = Array.from({ length: 60 }, () => t.sideQuestion(t.newSide())).filter((e) => e.listen || e.t !== 'mc').length;
    const P = t.getP(); P.srs = {}; t.startDaily(); const q = t.getL().queue, held = new Set(q.map((e) => (e.w ? e.w.id : e._item ? e._item.slice(3) : e._q))), fresh = q.filter((e) => e._new).length; t.go({ name: 'home' });
    P.paused.toeic = { at: Date.now(), s: JSON.parse(JSON.stringify(Object.assign({}, t.getL(), { wrong: [], srsSeen: [] }))) }; s = t.newSide(); const a = Array.from({ length: 12 }, () => t.sideQuestion(s)); out.held = a.filter((e) => held.has(e._item ? e._item.slice(3) : e._q)).length; out.fresh = fresh;
    P.paused = {}; t.TS().newDay = { d: t.today(), n: 9 }; s = t.newSide(); const w9 = t.sideQuestion(s); t.TS().newDay.n = 10; out.cap = [!!w9._new, tag(t.sideQuestion(s))];
    const seen = []; s = t.newSide(); for (let i = 0; i < 400; i++) { const e = t.sideQuestion(s); if (!e) break; seen.push(e._q); } out.p5 = [seen.length, new Set(seen).size, seen.filter((x) => t.RESERVED.has(x)).length, t.poolOf('p5').length];
    out.skip = t.sideQuestion(Object.assign(t.newSide(), { skip: 3 })); P.mjEn = false; out.off = t.sideQuestion(t.newSide()); return out;
  });
  ok(r.order.slice(0, 3).sort().join() === 'meeting,office,price' && /^復習/.test(r.tags[0]) && /^新しい単語/.test(r.tags[3]), '復習が来ている語 → 新しい語、の順', JSON.stringify([r.order, r.tags])); ok(r.listen === 0, '音を聞く問題や、長く打ちこむ問題は出さない', String(r.listen));
  ok(r.fresh >= 5 && r.held === 0, '途中の「今日の5分」に残っている問題は、先に使わない', JSON.stringify([r.fresh, r.held])); ok(r.cap[0] && /^Part 5/.test(r.cap[1]), '新しい語は「今日の5分」と合わせて1日10語まで。使い切ったら Part 5', JSON.stringify(r.cap));
  ok(r.p5[2] === 0 && r.p5[0] === r.p5[1] && r.p5[0] === r.p5[3], '模試専用の問題は使わず、1つの対局で同じ問題を2度出さない', JSON.stringify(r.p5)); ok(r.skip === null && r.off === null, '3回とばしたあと・切ってあるときは、何も選ばない'); ok(!d.errs.length, 'エラーなし', d.errs.join(' / ')); await d.close();
});

test('麻雀：合間の Part 5 を、レッスンと同じに記録する', async (b) => {
  const d = await gapScene(b, { saved: saved({ newDay: { d: new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10), n: 10 } }, { mj3d: false }) }), p = d.page; await nextHand(p); const id = await T(p, () => window.__T.MP.ui.ex._q); ok(/^[a-z]+5\./.test(id) && /Part 5/.test(await p.textContent('.ensheet')), '単語の分を使い切った日は、Part 5 が出る', id); await enPick(p, false);
  const r = await T(p, (id) => { const t = window.__T, P = t.getP(), x = t.TS(); return { last: x.last[id], hist: Object.entries(x.hist).filter(([k]) => k.startsWith('p5:')).map((e) => e[1]).join(), note: P.mistakes.toeic.length, txt: document.querySelector('.enfoot').innerText }; }, id); ok(r.last < 0 && r.hist === '0' && r.note === 1, '間違えたら、正答率と間違いノートに入る', JSON.stringify(r)); ok(/訳：/.test(r.txt), '解説と訳が出る', r.txt); ok(!d.errs.length, 'エラーなし', d.errs.join(' / ')); await d.close();
});

test('麻雀：合間の英語が、小さい画面でも重ならない', async (b) => {
  for (const [width, height] of [[320, 568], [375, 640], [390, 780]]) {
    const d = await gapScene(b, { viewport: { width, height } }), p = d.page; await nextHand(p); await T(p, () => document.fonts && document.fonts.ready.then(() => 0));
    const bad = await T(p, async () => {
      const t = window.__T, out = [], P5 = t.TD.p5.filter((x) => !t.RESERVED.has(x.id)), top = (a, f, n) => a.slice().sort((x, y) => f(y) - f(x)).slice(0, n); const ws = t.TD.words, len = (s) => [...(s || '')].length;
      const exs = [...top(P5, (q) => len(q.q + q.ex), 6).map(t.p5Ex), ...top(P5, (q) => len(q.choices.join('')), 6).map(t.p5Ex), ...top(ws, (w) => len(w.ja), 6).map((w) => t.wordEx(w, 'w2m')), ...top(ws, (w) => len(w.w), 6).map((w) => t.wordEx(w, 'm2w')), ...top(ws.filter((w) => w.form && w.exJa), (w) => len(w.ex + w.exJa), 6).map((w) => t.wordEx(w, 'cloze')), ...ws.filter((_, i) => i % 9 === 0).map((w) => t.wordEx(w, 'm2w'))];
      for (const ex of exs) for (const pick of [-1, (ex.a + 1) % 4]) {
        Object.assign(t.MP.ui, { ex, pick, told: pick < 0 ? 0 : Date.now() }); t.mjRefresh(); await null; const s = document.querySelector('.ensheet'), box = (e) => e.getBoundingClientRect(), name = ex.main.slice(0, 24) + (pick < 0 ? '' : '（答えたあと）'); const kids = [...s.children].map(box);
        if (kids.some((k, i) => i && k.top < kids[i - 1].bottom - 1) || box(s.querySelector('.enfoot').firstElementChild || s).top < box(s.querySelector('.choices')).bottom - 1) out.push('重なり：' + name); if (s.scrollWidth > s.clientWidth + 1) out.push('横にはみ出す：' + name);
        if (pick >= 0 && box(s.querySelector('.enfoot .cta')).bottom > innerHeight) out.push('「次へ」が画面の外：' + name);
        for (const c of s.querySelectorAll('.choice .ct')) { const n = c.firstChild, r = document.createRange(); let k = 0; for (const w of n.data.split(/(?<=[ ・])/)) { r.setStart(n, k); r.setEnd(n, k + w.trimEnd().length); if (/^[a-z]/i.test(w) && new Set([...r.getClientRects()].map((q) => Math.round(q.top))).size > 1) out.push('単語が途中で折れる：' + n.data); k += w.length; } }
      }
      return out;
    }); ok(!bad.length, `${width}×${height}：重ならず、答えたあとは「次の局へ」が見える`, [...new Set(bad)].slice(0, 6).join(' / ')); ok(!d.errs.length, 'エラーなし', d.errs.join(' / ')); await d.close();
  }
});

(async () => {
  const b = await chromium.launch();
  for (const [name, f] of tests) { if (only && !name.includes(only)) continue; console.log('■', name); try { await f(b); } catch (e) { bad++; console.log('  NG  途中で止まった：', e.message.split('\n').slice(0, 3).join(' / ')); } }
  await b.close(); console.log(bad ? `\n${bad} 件の失敗（全${count}件）` : `\n全${count}件 OK`); process.exit(bad ? 1 : 0);
})();
