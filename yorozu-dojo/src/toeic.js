  // ================= TOEIC 900（app.js の中に組み込まれる） =================
  const TD = TOEIC_DATA;
  const WBY = Object.fromEntries(TD.words.map((w) => [w.id, w]));
  const BANDS = [300, 450, 600, 730, 860, 990];
  const CAT_JA = { pos: '品詞', verb: '動詞の形', prep: '前置詞・接続詞', pron: '代名詞', rel: '関係詞', vocab: '語彙', comp: '比較・その他' };
  const PART_JA = { p1: 'Part 1 写真描写', p2: 'Part 2 応答問題', p34: 'Part 3・4 会話・説明文', p5: 'Part 5 文法・語彙', p6: 'Part 6 長文穴埋め', p7: 'Part 7 読解', dict: 'ディクテーション', words: '単語' };
  const POS_JA = { 名: '名詞', 動: '動詞', 形: '形容詞', 副: '副詞', 前: '前置詞', 接: '接続詞', 句: '熟語' };
  const VOICE_OF = { M: 'rounded', W: 'airy', W2: 'glassy', N: 'buttery' };
  const VOICES = ['buttery', 'airy', 'glassy', 'rounded'];
  const AI_KEY = 'yorozu-toeic-ai-v1';
  let AI = { p5: [], p7: [], p34: [] };
  try { const s = localStorage.getItem(AI_KEY); if (s) AI = Object.assign(AI, JSON.parse(s)); } catch { /* 保存できない環境 */ }
  const saveAI = () => { try { localStorage.setItem(AI_KEY, JSON.stringify(AI)); } catch { /* 保存できない環境 */ } };

  function TS() {
    const t = P.toeic || (P.toeic = {});
    if (t.start == null) t.start = 300;
    if (!t.target) t.target = 900;
    t.scores = t.scores || []; t.hist = t.hist || {}; t.histAt = t.histAt || {}; t.study = t.study || {}; t.last = t.last || {}; t.days = t.days || {};
    t.studyTotal = t.studyTotal || 0;
    if (!t.newPerDay) t.newPerDay = 10;
    if (!t.rate) t.rate = 1;
    return t;
  }
  const saveT = () => { TS().setAt = Date.now(); save(); }; // TOEIC の設定（いまのスコア・目標・受験日など）を変えたとき
  const curScore = () => { const t = TS(); return t.cur ?? t.start; };
  const PHASES = [
    { to: 450, name: '土台', hours: '300〜400時間', lv: 1, menu: ['words', 'course', 'p1', 'p2', 'dict', 'p5'],
      focus: '中学英語の文法（英語コースの入門・基礎と、下の文法レッスン）、300〜600点レベルの単語、英語の音を聞き取る耳（ディクテーション・Part 1・Part 2）。この段階で Part 7 の長文に手を出しても伸びない。' },
    { to: 600, name: '型', hours: '約300時間', lv: 2, menu: ['words', 'p5', 'p6', 'p2', 'p34', 'dict'],
      focus: 'Part 5 の頻出パターン（品詞・動詞の形・前置詞と接続詞）、それを文章の中で使う Part 6、730点レベルの単語、Part 3・4 で話の流れを追う。' },
    { to: 750, name: '速さ', hours: '300〜400時間', lv: 2, menu: ['words', 'p5', 'p6', 'p34', 'p7', 'p2'],
      focus: 'Part 7 を1問1分で解く、Part 3・4 は設問を先に読んでから聞く、860点レベルの単語。' },
    { to: 991, name: '精度', hours: '400〜600時間', lv: 3, menu: ['words', 'p5', 'p6', 'p34', 'p7', 'p2'],
      focus: 'Part 5 を1問15秒、990点レベルの単語、模試で自分のミスの型（ひっかけ・時間切れ）をつぶす。' },
  ];
  const phaseIdx = (s) => { const i = PHASES.findIndex((p) => s < p.to); return i < 0 ? PHASES.length - 1 : i; };
  const phaseNow = () => PHASES[phaseIdx(curScore())];
  const phaseFrom = (i) => (i === 0 ? 10 : PHASES[i - 1].to);

  // ---------- 記録 ----------
  function histPush(cat, ok) { const t = TS(); t.hist[cat] = ((t.hist[cat] || '') + (ok ? '1' : '0')).slice(-30); t.histAt[cat] = nowMin(); }
  function accOf(cat) { const s = TS().hist[cat] || ''; return s.length ? { n: s.length, p: [...s].filter((c) => c === '1').length / s.length } : null; }
  // t.last[問題]＝最後に答えた時刻（分）。不正解はマイナスで持つ（古い記録は 1＝正解・0＝不正解）
  const lastAt = (id) => Math.abs(TS().last[id] || 0);
  // 数えるのは最初の答えだけ。その場のやり直しと、答えを見たあとの見直しは正答率に入れない
  function qRecord(id, ok, ex, cat = ex._cat, L0 = L) { // L0＝いまのレッスン。レッスンの外（麻雀の合間）からは {} を渡す
    if (ex._tries) return;
    const t = TS(); t.last[id] = ok ? nowMin() : -nowMin();
    const ks = Object.keys(t.last); if (ks.length > 800) for (const k of ks.sort((a, b) => lastAt(a) - lastAt(b)).slice(0, ks.length - 800)) delete t.last[k];
    if (cat && !L0.review && !L0.mockRev) histPush(cat, ok);
    if (L0.mock && ex._sec) { const m = L0.mock[ex._sec]; m[1]++; if (ok) m[0]++; }
  }
  function studyTick(sec) { if (L && (L.cid === 'toeic' || L.cid === 'en')) studyAdd(sec); }
  function studyAdd(sec) {
    const t = TS(), d = today(); t.study[d] = Math.round((t.study[d] || 0) + sec); t.studyTotal = Math.round(t.studyTotal + sec);
    for (const k of Object.keys(t.study)) if (k < daysAgo(60)) delete t.study[k];
  }
  function menuDone(key) {
    if (!key) return; const t = TS(); const d = today();
    t.days[d] = t.days[d] || {}; t.days[d][key] = 1;
    for (const k of Object.keys(t.days)) if (k < daysAgo(14)) delete t.days[k];
  }
  // 2台の端末の TOEIC 記録を合わせる。n は後から保存された方。項目ごとに「最後に触った方」を採り、片方にしかないものは残す
  function mergeToeic(n, o) {
    if (!n || !o) return JSON.parse(JSON.stringify(n || o));
    const t = JSON.parse(JSON.stringify(n)); const later = (k) => { if (o[k] && (!t[k] || (o[k].at || 0) > (t[k].at || 0))) t[k] = o[k]; };
    if ((o.setAt || 0) > (t.setAt || 0)) { for (const k of ['start', 'target', 'cur', 'exam', 'rate', 'newPerDay']) { if (o[k] === undefined) delete t[k]; else t[k] = o[k]; } t.setAt = o.setAt; }
    const sk = (s) => [s.d, s.kind, s.s || s.mid].join('|'); const have = new Set((t.scores || []).map(sk));
    t.scores = (t.scores || []).concat((o.scores || []).filter((s) => !have.has(sk(s)))).sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : (a.at || 0) - (b.at || 0))).slice(-40);
    t.hist = t.hist || {}; t.histAt = t.histAt || {};
    for (const [k, v] of Object.entries(o.hist || {})) { const x = (o.histAt || {})[k] || 0, y = t.histAt[k] || 0; if (!t.hist[k] || x > y || (x === y && v.length > t.hist[k].length)) { t.hist[k] = v; if (x) t.histAt[k] = x; } }
    t.last = t.last || {}; for (const [k, v] of Object.entries(o.last || {})) if (t.last[k] === undefined || Math.abs(v) > Math.abs(t.last[k])) t.last[k] = v;
    t.study = t.study || {}; for (const [d, v] of Object.entries(o.study || {})) t.study[d] = Math.max(t.study[d] || 0, v);
    t.studyTotal = Math.max(t.studyTotal || 0, o.studyTotal || 0);
    t.days = t.days || {}; for (const [d, v] of Object.entries(o.days || {})) t.days[d] = Object.assign({}, v, t.days[d] || {});
    if (o.gread) t.gread = Object.assign({}, o.gread, t.gread || {});
    if (o.newDay && (!t.newDay || o.newDay.d > t.newDay.d || (o.newDay.d === t.newDay.d && o.newDay.n > t.newDay.n))) t.newDay = o.newDay;
    later('check'); later('rev');
    if (o.forms) { t.forms = t.forms || {}; for (const [k, v] of Object.entries(o.forms)) t.forms[k] = Math.max(t.forms[k] || 0, v); }
    return t;
  }

  // ---------- 音声（複数の声で読む） ----------
  function webLines(lines, rate) {
    return new Promise((res) => {
      if (!Speech.web) { res(false); return; }
      try {
        speechSynthesis.cancel();
        const vs = speechSynthesis.getVoices().filter((v) => /^en/i.test(v.lang));
        let left = lines.length, begun = false, bad = false; const turn = ++Speech.turn;
        const fin = (ok) => { clearTimeout(dead); res(ok); };
        // 機能があるふりをして、何も鳴らさない環境がある。4秒たっても始まらなければ、声なしとして扱う
        const dead = setTimeout(() => { if (begun) return; if (turn === Speech.turn) { Speech.web = false; try { speechSynthesis.cancel(); } catch { /* なし */ } } res(false); }, 4000);
        for (const ln of lines) {
          const u = new SpeechSynthesisUtterance(ln.text); u.lang = 'en-US';
          const v = vs.length ? vs[Math.max(0, VOICES.indexOf(ln.voice)) % vs.length] : null;
          if (v) { u.voice = v; u.lang = v.lang; }
          u.rate = 0.95 * rate;
          u.onstart = () => { begun = true; };
          u.onend = () => { if (--left === 0) fin(!bad); };
          u.onerror = () => { bad = true; if (--left === 0) fin(false); };
          speechSynthesis.speak(u);
        }
      } catch { res(false); }
    });
  }
  async function sayLines(lines, rate = TS().rate) {
    if (clipHas(lines)) { const r = await clipPlay(lines, rate); if (r !== null) return r; if (!liveVoice()) { noSound(); return false; } } else clipStop();
    if (Speech.off) return false;
    if (Speech.tts) {
      try { await Speech.tts.speak(lines.map((l) => ({ text: l.text, voice: l.voice, rate, language: 'en' }))); return true; }
      catch (e) {
        const c = e && e.code;
        if (c === 'not_granted') { Speech.off = true; return false; }
        if (c === 'rate_limited' || c === 'unavailable' || c === 'upstream_error' || c === 'no_gesture') return webLines(lines, rate);
        return false;
      }
    }
    return webLines(lines, rate);
  }
  // Part 1 は4つの文、Part 2 は問いと3つの答え、Part 3・4 は会話のせりふ。id は録音の束、clip は切り出す文、gap は前の間（ミリ秒）
  const p1Lines = (ex) => ex.choices.map((c, i) => ({ text: 'ABCD'[i] + '. ' + c, voice: ex.voice, id: 'p1.' + ex.art, clip: ['ABCD'[i], c], gap: i ? 900 : 200 }));
  const p2Lines = (ex, id = ex.pack || ex._q) => [{ text: ex.qtext, voice: ex.voices[0], id }, ...ex.choices.map((c, i) => ({ text: 'ABC'[i] + '. ' + c, voice: ex.voices[1], id, clip: ['ABC'[i], c], gap: i ? 700 : 900 }))];
  const setLines = (s) => s.lines.map(([sp, text]) => ({ text, voice: VOICE_OF[sp] || 'buttery', id: s.id }));
  // 再生中にもう一度押すと止まる。once（模試）は本番と同じで1回しか流れない。鳴らなかったときは failed を呼ぶ
  function playBtn(lines, once, failed) {
    let plays = 0, heard = false, run = 0; const label = h('span', {}, '再生');
    const b = h('button', { class: 'tplay' }, icon('speaker'), label);
    const idle = () => { run++; b.classList.remove('on'); label.textContent = once && heard ? '再生ずみ（1回だけ）' : plays ? 'もう一度' : '再生'; b.disabled = !!once && heard; };
    b.addEventListener('halt', idle); // stopSpeech() から届く
    const play = async (pressed) => {
      const my = ++run; plays++; b.classList.add('on'); label.textContent = once ? '再生中…' : '止める';
      const ok = await sayLines(lines); if (my !== run) return;
      heard = heard || ok; if (!ok) { plays--; if (failed && (pressed || !Clips.held)) failed(); } idle();
    };
    b.onclick = () => { if (!b.classList.contains('on')) play(true); else if (!once) stopSpeech(); };
    return { el: b, auto: () => { if (!run) play(); }, plays: () => plays };
  }

  // ---------- 単語の問題 ----------
  const posGroup = (p) => (p === '前' || p === '接' ? '前接' : p);
  // 「取る・（時間が）かかる」→ [取る, かかる]。意味が1つでも重なる語は誤答に使わない（正解が2つになるのを防ぐ）
  const senses = (ja) => ja.replace(/（[^）]*）/g, '').split(/[・、,／]/).map((x) => x.trim()).filter(Boolean);
  const overlap = (a, b) => { const sa = new Set(senses(a)); return senses(b).some((x) => sa.has(x)); };
  function wordDistract(w, n, key) {
    const same = TD.words.filter((x) => x !== w && posGroup(x.pos) === posGroup(w.pos) && x[key] !== w[key] && x.w.toLowerCase() !== w.w.toLowerCase() && !overlap(x.ja, w.ja));
    const near = same.filter((x) => Math.abs(BANDS.indexOf(x.band) - BANDS.indexOf(w.band)) <= 1);
    const pool = near.length >= n ? near : same;
    const out = []; for (const x of shuffle(pool)) { if (out.length >= n) break; if (!out.some((y) => y[key] === x[key])) out.push(x); }
    return out;
  }
  const IRREG = { put: 'put', set: 'set', run: 'ran', take: 'took', get: 'got', deal: 'dealt', pay: 'paid', meet: 'met', hold: 'held', undergo: 'underwent', oversee: 'oversaw' };
  function sufS(w) { return /(s|sh|ch|x|z)$/.test(w) ? w + 'es' : /[^aeiou]y$/.test(w) ? w.slice(0, -1) + 'ies' : w + 's'; }
  const DBL = new Set(['submit', 'admit', 'commit', 'permit', 'occur', 'prefer', 'refer', 'transfer', 'control', 'regret', 'equip', 'omit']);
  function sufEd(w) { if (IRREG[w]) return IRREG[w]; if (DBL.has(w)) return w + w.slice(-1) + 'ed'; if (/e$/.test(w)) return w + 'd'; if (/[^aeiou]y$/.test(w)) return w.slice(0, -1) + 'ied'; if (/^[^aeiou]*[aeiou][^aeiouwxy]$/.test(w)) return w + w.slice(-1) + 'ed'; return w + 'ed'; }
  function sufIng(w) { if (DBL.has(w)) return w + w.slice(-1) + 'ing'; if (/ie$/.test(w)) return w.slice(0, -2) + 'ying'; if (/[^e]e$/.test(w)) return w.slice(0, -1) + 'ing'; if (/^[^aeiou]*[aeiou][^aeiouwxy]$/.test(w)) return w + w.slice(-1) + 'ing'; return w + 'ing'; }
  // 例文の形（allocated / Passengers など）に合わせて、ほかの語を同じ形にする
  function inflectLike(base, form, other) {
    const cap = form[0] !== form[0].toLowerCase();
    const b0 = base.split(' ')[0].toLowerCase(), f0 = form.split(' ')[0].toLowerCase();
    const parts = other.split(' '); let o0 = parts[0];
    if (f0 !== b0) {
      if (f0 === sufS(b0) || f0 === b0 + 's') o0 = sufS(o0);
      else if (f0.endsWith('ing')) o0 = sufIng(o0);
      else if (f0 === sufEd(b0) || /ed$/.test(f0) || f0 === IRREG[b0]) o0 = sufEd(o0);
    }
    parts[0] = o0; let r = parts.join(' ');
    if (cap) r = r[0].toUpperCase() + r.slice(1);
    return r;
  }
  function wordEx(w, type) {
    const tag = `単語 ・ ${w.band}点レベル ・ ${POS_JA[w.pos] || ''}`;
    const exLine = `${w.w}＝${w.ja}。` + (w.ex ? (w.exJa ? `${w.ex}（${w.exJa}）` : `例：${w.ex}`) : '');
    const base = { _item: 'tw.' + w.id, _cat: 'words', _noBank: 1 }; // 間違えた語は復習の予定に入るので、苦手リストには入れない
    if (type === 'card') return { t: 'card', q: '新しい単語', tag: `新出 ・ ${w.band}点レベル`, w };
    if (type === 'listen' && canSpeak()) return Object.assign(mcFrom({ q: '聞こえた単語の意味は？', tag, listen: w.w, ex: exLine }, { text: w.ja }, wordDistract(w, 3, 'ja').map((x) => ({ text: x.ja }))), base);
    if (type === 'm2w') return Object.assign(mcFrom({ q: '英語では？', tag, main: w.ja, ex: exLine, sayAfter: canSpeak() ? w.w : null, lang: 'en' }, { text: w.w, cls: 'en' }, wordDistract(w, 3, 'w').map((x) => ({ text: x.w, cls: 'en' }))), base);
    if (type === 'cloze' && w.form && w.exJa && w.ex.includes(w.form)) {
      const ds = wordDistract(w, 6, 'w').map((x) => inflectLike(w.w, w.form, x.w)).filter((x, i, a) => x.toLowerCase() !== w.form.toLowerCase() && a.indexOf(x) === i).slice(0, 3);
      if (ds.length === 3) return Object.assign(mcFrom({ q: '空所に入る語は？', tag, main: w.ex.replace(w.form, '_____'), mainCls: 'en', reading: w.exJa, ex: exLine, sayAfter: canSpeak() ? w.ex : null, lang: 'en', showReading: true }, { text: w.form, cls: 'en' }, ds.map((x) => ({ text: x, cls: 'en' }))), base);
    }
    return Object.assign(mcFrom({ q: 'この単語の意味は？', tag, main: w.w, mainCls: 'en', audio: canSpeak() ? w.w : null, lang: 'en', ex: exLine }, { text: w.ja }, wordDistract(w, 3, 'ja').map((x) => ({ text: x.ja }))), base);
  }
  const wordBox = (w) => { const r = P.srs['tw.' + w.id]; return r ? r[0] : -1; };
  // learned＝12日あけても正解できた語、known＝「もう知ってる」と答えただけの語（35日後に1回確かめる）
  function wordCounts(band) {
    const c = { learned: 0, known: 0, learning: 0, fresh: 0, total: 0 };
    for (const w of TD.words) { if (band && w.band !== band) continue; const r = P.srs['tw.' + w.id]; c.total++; c[!r ? 'fresh' : r[3] === 'k' ? 'known' : r[0] >= LEARNED ? 'learned' : 'learning']++; }
    return c;
  }
  const fromBand = () => { const c = TS().check; return c ? Math.max(0, BANDS.indexOf(c.band)) : 0; };
  // まだ出していない語：実力チェックで間違えた語 → 始める帯から上 → 飛ばした下の帯、の順
  function freshWords() {
    const c = TS().check, from = fromBand(), miss = new Set((c && c.miss) || []);
    const rank = (w) => (miss.has(w.id) ? 0 : BANDS.indexOf(w.band) >= from ? 1 : 2);
    return TD.words.filter((w) => wordBox(w) < 0).map((w) => [rank(w), w]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  }
  const wordsDue = () => srsDue('tw').filter((k) => WBY[k.slice(3)]);
  // 新しい語は1日の上限まで。今回さばけずに残る復習（wait）が6以上なら半分、15以上なら出さない。
  // 増やしすぎても復習待ちがふくらむだけで、覚えた語は増えない（90日ぶんの模擬で、待ちは平均20前後に収まる）
  const newToday = () => { const n = TS().newDay; return n && n.d === today() ? n.n : 0; };
  const thin = (n, wait) => Math.floor(Math.max(0, Math.min(n, TS().newPerDay - newToday())) * (wait >= 15 ? 0 : wait >= 6 ? 0.5 : 1));
  const REV = 20; // 単語だけのセッションで1回に出す復習の数
  const newLeft = () => thin(99, wordsDue().length - REV);
  function wordTouch(e, ok) { // 単語の問題に最初に答えたとき
    const key = e._item, isNew = !P.srs[key];
    if (isNew && e._probe && ok) { srsKnown(key); return; } // 飛ばした帯の抜き打ちに正解 → 知っている語
    srsTouch(key, ok);
    if (isNew && !e._probe) TS().newDay = { d: today(), n: newToday() + 1 };
  }
  const cardEx = (w) => wordEx(w, 'card');
  const newQuiz = (w) => Object.assign(wordEx(w, 'w2m'), { _new: 1 });
  function reviewEx(w, quiet) {
    const b = wordBox(w); const types = b <= 1 ? ['w2m', 'listen', 'm2w'] : b <= 3 ? ['m2w', 'cloze', 'listen'] : ['cloze', 'cloze', 'm2w'];
    return wordEx(w, pick(quiet ? types.filter((x) => x !== 'listen') : types));
  }
  // 復習が先、新しい語はあと。新しい語は5つずつ「カード → 問題」
  function wordSession() {
    const due = wordsDue().slice(0, REV).map((k) => WBY[k.slice(3)]), fresh = freshWords().slice(0, newLeft());
    const exs = due.map((w) => reviewEx(w));
    for (let i = 0; i < fresh.length; i += 5) { const c = fresh.slice(i, i + 5); exs.push(...c.map(cardEx), ...shuffle(c).map(newQuiz)); }
    return exs;
  }
  // 「もう知ってる」：この語の問題は出さず、35日後に1回だけ確かめる。空いた分は次の新しい語で埋める
  function knowWord(w) {
    studyTick(lapse()); srsKnown('tw.' + w.id);
    const q = L.queue; q.shift(); const mk = (e) => Object.assign(e, { _uid: L.uid++, _tries: 0 });
    const inUse = new Set(q.map((e) => (e.w ? e.w.id : e._item ? e._item.slice(3) : ''))), nw = freshWords().find((x) => !inUse.has(x.id));
    const at = q.findIndex((e) => e._item === 'tw.' + w.id);
    if (at >= 0) { if (nw) q.splice(at, 1, mk(newQuiz(nw))); else { q.splice(at, 1); L.total--; } }
    if (nw) q.unshift(mk(cardEx(nw))); else L.total--;
    keepLesson(); if (q.length) { stopSpeech(); render(); window.scrollTo(0, 0); } else finishLesson();
  }

  // ---------- 問題の選び方 ----------
  const RESERVED = new Set(TD.mock.flatMap((f) => Object.values(f).flat())); // 模試専用の問題。練習に混ぜると、模試で「見たことのある問題」になってしまう
  const allOf = (part) => ({ p5: TD.p5.concat(AI.p5), p1: TD.p1, p2: TD.p2, p34: TD.p34.concat(AI.p34), p6: TD.p6, p7: TD.p7.concat(AI.p7) })[part];
  const poolOf = (part) => allOf(part).filter((q) => !RESERVED.has(q.id));
  // 1日以上前に間違えた問題（半分まで）→ まだ解いていない問題 → 残りの間違えた問題 → 1つ上のレベル → 今日間違えた問題 → 正解した問題を古い順。Part 1 で同じ絵が続けて出ないように、1回に使うのは1枚につき1問
  function choose(pool, n, lv = phaseNow().lv) {
    const t = TS(), now = nowMin(), g = { miss: [], fresh: [], up: [], recent: [], old: [], far: [] };
    for (const q of shuffle(pool)) { const r = t.last[q.id]; (r === undefined ? (q.lv <= lv ? g.fresh : q.lv === lv + 1 ? g.up : g.far) : r > 0 ? g.old : now + r >= 1440 ? g.miss : g.recent).push(q); }
    const byAge = (a, b) => lastAt(a.id) - lastAt(b.id); g.miss.sort(byAge); g.old.sort(byAge); const half = Math.floor(n / 2), art = new Set();
    return shuffle([...g.miss.slice(0, half), ...g.fresh, ...g.miss.slice(half), ...g.up, ...g.recent, ...g.old, ...g.far].filter((q) => !q.art || (!art.has(q.art) && art.add(q.art))).slice(0, n));
  }
  const pickQs = (part, n, o = {}) => choose(poolOf(part).filter((q) => (!o.cats || o.cats.includes(q.cat)) && (!o.kind || q.kind === o.kind)), n);
  const GLV = { 1: '〜300', 2: '〜450', 3: '〜600', 4: '〜730', 5: '〜860', 6: '〜950' };
  const grammarQs = (g) => poolOf('p5').filter((q) => q.tag === g.tag || (g.cat && !q.tag && q.cat === g.cat));
  function weakCats() {
    return Object.keys(CAT_JA).map((c) => [c, accOf('p5:' + c)]).filter(([, a]) => a && a.n >= 3).sort((a, b) => a[1].p - b[1].p).slice(0, 2).map(([c]) => c);
  }
  function p5Ex(q) {
    const e = mcFrom({ q: '空所に入る最も適切なものは？', tag: `Part 5 ・ ${CAT_JA[q.cat] || '文法'}${q.ai ? ' ・ AI作成' : ''}`, main: q.q.replace('-------', '_______'), mainCls: 'en p5s', ex: q.ex, letters: true, timer: 20 },
      { text: q.choices[0], cls: 'en' }, q.choices.slice(1).map((c) => ({ text: c, cls: 'en' })));
    return Object.assign(e, { _q: q.id, _cat: 'p5:' + q.cat, _sec: 'R', _p5: 1 });
  }
  function p1Ex(q) {
    const order = shuffle([0, 1, 2, 3]);
    return { t: 'p1', q: '絵に合う文を選ぼう', tag: 'Part 1 ・ 写真描写', art: q.art, choices: order.map((i) => q.choices[i]), ja: order.map((i) => q.ja[i]), a: order.indexOf(0), ex: q.ex, voice: sampleN(VOICES, 1)[0], _q: q.id, _cat: 'p1', _sec: 'L' };
  }
  function p2Ex(q) {
    const order = shuffle([0, 1, 2]); const v = sampleN(VOICES, 2);
    return { t: 'p2', q: '最も適切な応答を選ぼう', tag: 'Part 2 ・ 応答問題', qtext: q.q, choices: order.map((i) => q.choices[i]), a: order.indexOf(0), ex: q.ex, voices: v, pack: q.pack, _q: q.id, _cat: 'p2', _sec: 'L' };
  }
  const DOC_JA = { email: 'メール', memo: '社内連絡', letter: '手紙', notice: 'お知らせ', ad: '広告', article: '記事' };
  function setEx(s, part) {
    const qs = s.qs.map((q) => { const order = shuffle([0, 1, 2, 3]); return { q: q.q, choices: order.map((i) => q.choices[i]), a: order.indexOf(0), ex: q.ex }; });
    if (part === 'p6') return { t: 'set', part, q: '空所に入る最も適切なものを選ぼう', tag: `Part 6 ・ ${DOC_JA[s.docs[0].kind]}`, set: Object.assign({}, s, { qs }), _q: s.id, _sec: 'R' };
    const tag = part === 'p7' ? `Part 7 ・ ${s.label || (s.docs.length > 1 ? '複数の文書' : '1つの文書')}${s.ai ? ' ・ AI作成' : ''}` : `${s.kind === 'talk' ? 'Part 4 ・ 説明文' : 'Part 3 ・ 会話'}${s.ai ? ' ・ AI作成' : ''}`;
    return { t: 'set', part, q: part === 'p7' ? '文書を読んで設問に答えよう' : '設問を先に読んでから再生しよう', tag, set: Object.assign({}, s, { qs }), _q: s.id, _sec: part === 'p7' ? 'R' : 'L' };
  }
  function dictPool() {
    const lv = phaseNow().lv; const seen = TD.words.filter((w) => wordBox(w) >= 0);
    const words = (seen.length >= 5 ? seen : TD.words.filter((w) => w.band <= 450)).filter((w) => w.ex && w.ex.split(' ').length >= 3).map((w) => ({ text: w.ex, ja: w.exJa }));
    const talk = poolOf('p2').filter((q) => q.lv <= lv).map((q) => ({ text: q.q, ja: '' }));
    return { words, talk };
  }
  const exOf = { p5: p5Ex, p1: p1Ex, p2: p2Ex, p34: (x) => setEx(x, 'p34'), p6: (x) => setEx(x, 'p6'), p7: (x) => setEx(x, 'p7') };
  function exById(id) { for (const part of Object.keys(exOf)) { const q = allOf(part).find((x) => x.id === id); if (q) return exOf[part](q); } return null; }
  function dictEx(o) { return { t: 'dict', q: '聞こえた英文を書き取ろう', tag: 'ディクテーション', text: o.text, ja: o.ja, _cat: 'dict' }; }

  // ---------- セッション開始 ----------
  const startToeic = (exs, title, menuKey, extra) => openLesson(exs, Object.assign({ title, menuKey, back: { name: 'toeic' } }, extra || {}));
  const SIZES = { p5: [10, 10, 15, 20], p1: [6, 6, 6, 6], p2: [10, 10, 10, 10], p34: [1, 1, 2, 2], p6: [1, 1, 2, 2], p7: [1, 1, 1, 2] };
  function startPart(part, opts = {}) {
    const pi = phaseIdx(curScore()); const n = opts.n || SIZES[part][pi], menu = opts.menu ? part : null;
    if (part === 'p5') return startToeic(pickQs('p5', n, opts).map(p5Ex), opts.title || 'Part 5 文法・語彙', menu);
    if (part === 'p1') return startToeic(pickQs('p1', n).map(p1Ex), 'Part 1 写真描写', menu);
    if (part === 'p2') return startToeic(pickQs('p2', n).map(p2Ex), 'Part 2 応答問題', menu);
    if (part === 'p34') return startToeic((n > 1 ? [...pickQs('p34', 1, { kind: 'conv' }), ...pickQs('p34', n - 1, { kind: 'talk' })] : pickQs('p34', 1)).map(exOf.p34), 'Part 3・4', menu);
    if (part === 'p6') return startToeic(pickQs('p6', n).map(exOf.p6), 'Part 6 長文穴埋め', menu);
    return startToeic(pickQs('p7', n).map(exOf.p7), 'Part 7 読解', menu);
  }
  function startWords(menu) { return startToeic(wordSession(), '単語', menu ? 'words' : null); }
  function startDict(menu) {
    const p = dictPool(); const items = [...sampleN(p.words, 3), ...sampleN(p.talk, 2)];
    return startToeic(shuffle(items).map(dictEx), 'ディクテーション', menu ? 'dict' : null);
  }
  function startToeicReview() {
    const bank = P.mistakes.toeic || []; // 番号のある問題は、いまの教材から作り直す（直した問題が古い文面のまま出ないように）
    return startToeic(shuffle(bank.slice(-12)).map((m) => (m.e._q && exById(m.e._q)) || again(m.e)), '間違えた問題', null, { review: true });
  }

  // ---------- 今日の5分：復習 → 新しい単語 → Part 5。音がなくてもできる問題だけ ----------
  const dueAll = () => srsDue('tw', 'en').filter((k) => !k.startsWith('tw.') || WBY[k.slice(3)]);
  function dailyPlan() {
    const due = dueAll(), rev = due.slice(0, due.length > 19 ? 20 : 15), wait = due.length - rev.length, from = fromBand();
    const fresh = freshWords().slice(0, thin(rev.length >= 6 ? 5 : 8, wait));
    const probe = sampleN(TD.words.filter((w) => BANDS.indexOf(w.band) < from && wordBox(w) < 0 && !fresh.includes(w)), 2); // 飛ばした帯から抜き打ち
    return { due: due.length, wait, rev, fresh, probe, p5: Math.max(4, Math.min(8, Math.round((18 - rev.length - fresh.length * 1.6) / 2))) };
  }
  function startDaily(back) {
    const p = dailyPlan(); const cut2 = (a) => { const k = Math.ceil(a.length / 2); return [a.slice(0, k), a.slice(k)]; };
    const rev = cut2(p.rev.flatMap((k) => (k.startsWith('tw.') ? [reviewEx(WBY[k.slice(3)], true)] : srsLesson(BY_ID.en, [k], true).map((e) => Object.assign(e, { _bank: 'en' }))))), p5 = cut2(pickQs('p5', p.p5).map(p5Ex));
    const probe = p.probe.map((w) => Object.assign(wordEx(w, 'w2m'), { _probe: 1, tag: `抜き打ち ・ 飛ばした${w.band}点レベルの語` }));
    // 新しい語は、カードを見てすぐではなく、Part 5 をはさんでから思い出させる
    return openLesson([...rev[0], ...p.fresh.map(cardEx), ...p5[0], ...shuffle(p.fresh).map(newQuiz), ...p5[1], ...probe, ...rev[1]], { title: '今日の5分', menuKey: 'daily', back });
  }

  // ---------- 麻雀の局の合間の1問（画面は play.js の mjEnSheet） ----------
  // 対局ごとの控え。n＝答えた数、ok＝最初の答えで合った数、skip＝続けて飛ばした数、gap＝何度目の合間か、again＝[間違えた語, 間違えた合間]、seen＝この対局で出した問題
  const newSide = () => ({ n: 0, ok: 0, skip: 0, gap: 0, again: [], seen: [] });
  const SIDESKIP = 3; // 続けてこれだけ飛ばしたら、その対局ではもう出さない
  // 2局前までに間違えた語 → 復習が来ている語 → 新しい語（1日の上限は「今日の5分」と共通）→ Part 5。音を聞く問題は出さない。
  // 途中で閉じたレッスンに残っている問題は、続きをやるときに出るので、ここでは使わない
  function sideQuestion(s) {
    if (P.mjEn === false || s.skip >= SIDESKIP) return null;
    const left = (pausedOf('toeic') || {}).queue || [], held = new Set(left.map((e) => (e.w ? e.w.id : e._item ? e._item.slice(3) : e._q)));
    s.gap++; const show = (ex, id, tag) => { if (id) s.seen.push(id); return Object.assign(ex, tag ? { tag } : null); }, not = (id) => !s.seen.includes(id) && !held.has(id);
    const i = s.again.findIndex(([id, at]) => s.gap - at >= 2 && WBY[id]);
    if (i >= 0) return show(Object.assign(reviewEx(WBY[s.again.splice(i, 1)[0][0]], true), { _tries: 1 }), null, 'さっき間違えた単語');
    const due = wordsDue().map((k) => WBY[k.slice(3)]).find((w) => not(w.id)); if (due) return show(reviewEx(due, true), due.id, `復習（${due.band}点レベル）`);
    const nw = newLeft() > left.filter((e) => e._new && !P.srs[e._item]).length && freshWords().find((w) => not(w.id)); if (nw) return show(Object.assign(newQuiz(nw), { q: 'この単語の意味は？（勘でいい）' }), nw.id, `新しい単語（${nw.band}点レベル）`);
    const q = choose(poolOf('p5').filter((x) => not(x.id)), 1)[0]; return q ? show(p5Ex(q), q.id) : null;
  }
  // 数えるのは最初の答えだけ（レッスンと同じ）
  function sideAnswer(s, ex, i, sec) {
    const ok = i === ex.a, word = ex._item ? ex._item.slice(3) : ''; s.skip = 0; studyAdd(Math.min(40, sec));
    if (!ex._tries) {
      s.n++; if (ok) s.ok++;
      if (word) { wordTouch(ex, ok); if (!ex._new) histPush('words', ok); }
      else { qRecord(ex._q, ok, ex, ex._cat, {}); if (ok) removeMistake('toeic', ex); else addMistake('toeic', ex); }
    }
    if (!ok && word) s.again.push([word, s.gap]);
    awardXP(1); return ok;
  }

  // ---------- 実力チェック：帯ごとに5語。4語わかれば次の帯へ、2語わからなければそこから始める ----------
  const checkExs = (i) => sampleN(TD.words.filter((w) => w.band === BANDS[i]), 5).map((w, k) => Object.assign(wordEx(w, 'w2m'), { quick: 1, audio: null, ex: '', tag: `実力チェック ・ ${BANDS[i]}点レベル ・ ${k + 1}/5` }));
  function startCheck(back) { return openLesson(checkExs(0), { title: '実力チェック', back, total: BANDS.length * 5, check: { i: 0, r: [], miss: [], known: [] } }); }
  function checkAnswer(q, ok) {
    const c = L.check, id = q._item.slice(3), r = c.r[c.i] || (c.r[c.i] = [0, 0]);
    (ok ? c.known : c.miss).push(id); r[1]++; if (ok) r[0]++;
    if (r[1] - r[0] >= 2) { L.queue = []; return; }
    if (!L.queue.length && ++c.i < BANDS.length) L.queue = checkExs(c.i).map((e) => Object.assign(e, { _uid: L.uid++, _tries: 0 }));
  }
  function saveCheck() {
    const c = L.check; for (const id of c.known) if (!P.srs['tw.' + id]) srsKnown('tw.' + id);
    TS().check = { at: nowMin(), band: BANDS[Math.min(c.i, BANDS.length - 1)], r: c.r, miss: c.miss, all: c.i >= BANDS.length };
  }
  // 新しい端末では、クラウドの記録を読み終えるまで少しだけ待ってから問題を作る
  async function whenSynced(btn, fn) {
    clipOpen();
    if (Sync.state === 'pending') { btn.disabled = true; btn.textContent = '読み込み中…'; await Promise.race([syncDone, new Promise((r) => { setTimeout(r, 2500); })]); }
    fn();
  }
  const goDaily = (back) => (resumeLesson('toeic') ? true : TS().check ? startDaily(back) : startCheck(back));

  // ---------- ミニ模試：3回分の専用問題を順番に使う ----------
  function startMock() {
    if (resumeLesson('mock')) return true;
    const used = TS().forms || {}; const form = [0, 1, 2].sort((a, b) => (used[a] || 0) - (used[b] || 0) || a - b)[0]; const f = TD.mock[form];
    const get = (part, mix) => { const e = f[part].map(exById); return mix ? shuffle(e) : e; };
    return startToeic([...get('p1'), ...get('p2', true), ...get('p34'), ...get('p5', true), ...get('p6'), ...get('p7')], 'ミニ模試', null, { mock: { form, L: [0, 0], R: [0, 0], miss: [], mute: canSpeak() ? 0 : 1 } });
  }
  function saveMock() {
    const m = L.mock, t = TS(), r = mockScore(m);
    t.scores.push({ d: today(), at: nowMin(), kind: 'mock', mid: r.mid, lo: r.lo, hi: r.hi, l: m.L, r: m.R, form: m.form, mute: m.mute || undefined }); t.scores = t.scores.slice(-40);
    t.forms = Object.assign({}, t.forms, { [m.form]: nowMin() }); t.rev = { at: nowMin(), ids: m.miss };
  }
  const mockLeft = () => (TS().rev || { ids: [] }).ids;
  function startMockRev() { return startToeic(mockLeft().map(exById).filter(Boolean), '模試の見直し', null, { mockRev: true }); }
  function mockRevDone(id) { const r = TS().rev; if (r) { r.ids = r.ids.filter((x) => x !== id); r.at = nowMin(); } }
  function startCourseLesson() {
    const c = BY_ID.en; const nx = nextLesson(c); if (!nx) return false;
    startLesson(c, nx.u, nx.l); L.back = { name: 'toeic' }; L.menuKey = 'course'; return true;
  }
  function wordsSub() { const due = wordsDue().length, left = Math.min(newLeft(), wordCounts().fresh); return due + left ? `復習 ${due > REV ? `${REV}（全部で${due}）` : due} ＋ 新しい単語 ${left}` : '今日の分は終わり'; }
  const MENU = {
    words: { name: '単語', sub: wordsSub, start: () => startWords(true) },
    course: { name: '英語コース 1レッスン', sub: () => { const nx = nextLesson(BY_ID.en); return nx ? `${nx.u.title}・${nx.l.name}` : '全部修了'; }, start: startCourseLesson },
    p1: { name: 'Part 1 写真描写', sub: () => '6問・絵を見て、聞いて選ぶ', start: () => startPart('p1', { menu: true }), audio: true },
    p2: { name: 'Part 2 応答問題', sub: () => '10問・聞いて選ぶ', start: () => startPart('p2', { menu: true }), audio: true },
    dict: { name: 'ディクテーション', sub: () => '5文・聞いて書く', start: () => startDict(true), audio: true, hard: true },
    p5: { name: 'Part 5 文法・語彙', sub: () => `${SIZES.p5[phaseIdx(curScore())]}問・1問20秒が目安`, start: () => startPart('p5', { menu: true }) },
    p34: { name: 'Part 3・4 会話・説明文', sub: () => `${SIZES.p34[phaseIdx(curScore())]}セット・先読みしてから聞く`, start: () => startPart('p34', { menu: true }), audio: true },
    p6: { name: 'Part 6 長文穴埋め', sub: () => `${SIZES.p6[phaseIdx(curScore())]}文書・1文書2分が目安`, start: () => startPart('p6', { menu: true }) },
    p7: { name: 'Part 7 読解', sub: () => `${SIZES.p7[phaseIdx(curScore())]}文書・1問1分が目安`, start: () => startPart('p7', { menu: true }) },
  };
  function todayMenu() {
    const ph = phaseNow(); const keys = [];
    for (const k of ph.menu) {
      if (k === 'course' && !nextLesson(BY_ID.en)) { keys.push('p5'); continue; }
      if (MENU[k].hard && !canSpeak()) { keys.push(ph.lv >= 2 ? 'p7' : 'p5'); continue; }
      if (!keys.includes(k)) keys.push(k);
    }
    return [...new Set(keys)];
  }
  const menuState = () => (TS().days[today()] || {});

  // ---------- 問題の描画（TOEIC 用） ----------
  function rCard(ex, ctx, host) {
    const w = ex.w; const audio = canSpeak();
    const i = w.form ? w.ex.indexOf(w.form) : -1;
    const exEl = w.ex ? h('div', { class: 'wex en' }, i >= 0 ? w.ex.slice(0, i) : w.ex, i >= 0 ? h('b', {}, w.form) : null, i >= 0 ? w.ex.slice(i + w.form.length) : null) : null;
    if (exEl && audio) exEl.append(h('button', { class: 'mini-say', 'aria-label': '例文を聞く', onclick: () => speak(w.ex) }, icon('speaker')));
    host.append(h('div', { class: 'wcard' },
      h('div', { class: 'wtop' }, audio ? h('button', { class: 'say', 'aria-label': '発音を聞く', onclick: () => speak(w.w) }, icon('speaker')) : null,
        h('div', {}, h('div', { class: 'ww en', style: `--n:${Math.max(...w.w.split(' ').map((s) => s.length))}` }, w.w), h('div', { class: 'wpos' }, POS_JA[w.pos] || ''))),
      h('div', { class: 'wja' }, w.ja), exEl, w.exJa ? h('div', { class: 'wexja' }, w.exJa) : null));
    if (audio && P.autoplay) later(host, () => speak(w.w));
    ctx.ready(true);
    return { ctaLabel: '次へ（あとで問題に出る）', noSkip: true, alt: ['もう知ってる', () => knowWord(w)], check: () => ({ ok: true, neutral: true, instant: true }) };
  }
  function scriptEl(rows) { return h('div', { class: 'script' }, ...rows); }
  // 再生ボタン。鳴らせなかったときだけ「文字で読む」を出す（いつも出すと、つい読んでしまう）
  function playRow(lines, script, note) {
    const row = h('div', { class: 'tplay-row' }); const box = h('div', {}, row);
    const pb = playBtn(lines, !!L.mock, () => {
      if (box.children.length > 1) return;
      const b = h('button', { class: 'subtle', style: 'display:block;margin:-6px auto 14px' }, '音が出ない？ 文字で読む');
      b.onclick = () => { stopSpeech(); if (L.mock) L.mock.mute = 1; box.replaceChildren(script()); };
      box.append(b);
    });
    row.append(pb.el, note || ''); return { box, pb };
  }
  const artEl = (name) => h('div', { class: 'p1art', html: TOEIC_EXTRA.P1_ART(name) });
  // 聞いて A〜C（Part 1 は絵を見て A〜D）を選ぶ。文は答えるまで見せない
  function rP2(ex, ctx, host) {
    const p1 = ex.t === 'p1', ABC = [...'ABCD'].slice(0, ex.choices.length), lines = p1 ? p1Lines(ex) : p2Lines(ex);
    const rows = (cls, ja) => [p1 ? null : h('div', { class: 'sc-q en' }, ex.qtext), ...ex.choices.map((c, i) => h('div', { class: 'sc-a en' + cls(i) }, `(${ABC[i]}) ${c}`, ja && ex.ja ? h('small', {}, ex.ja[i]) : null))];
    const script = () => scriptEl(rows(() => ''));
    const art = p1 ? artEl(ex.art) : null; if (art) host.append(art);
    const { box, pb } = playRow(lines, script);
    if (canSay(lines)) { host.append(box); if (P.autoplay) later(pb.el, pb.auto, p1 ? 1200 : 300); } // Part 1 は、絵を見てから鳴らす
    else host.append(h('div', { class: 'tnote' }, 'この環境では音声が出ないので、文字で読んで答えます（耳の練習にはなりません）。'), script());
    if (!p1) host.append(h('p', { class: 'mark en' }, 'Mark your answer.'));
    const row = h('div', { class: 'abc', style: `--n:${ABC.length}` }); let sel = -1, locked = false;
    ABC.forEach((x, i) => row.append(h('button', { class: 'choice', onclick: () => { if (locked) return; sel = i; [...row.children].forEach((b, j) => b.classList.toggle('sel', j === i)); ctx.ready(true); } }, x)));
    host.append(row);
    const finish = (ok) => {
      locked = true; qRecord(ex._q, ok, ex);
      [...row.children].forEach((b, j) => { b.disabled = true; if (j === ex.a) b.classList.add('right'); else if (j === sel) b.classList.add('wrong'); });
      const sc = scriptEl([p1 ? null : h('div', { class: 'sc-h' }, 'スクリプト'), ...rows((i) => (i === ex.a ? ' right' : i === sel ? ' wrong' : ''), true)]);
      if (p1) { host.querySelectorAll('.script').forEach((x) => x.remove()); art.after(sc); if (!L.mock) art.scrollIntoView({ block: 'start', behavior: 'smooth' }); } else host.append(sc); // 絵のすぐ下に文と訳を出して、見比べられるようにする
      return `(${ABC[ex.a]}) ${ex.choices[ex.a]}`;
    };
    return {
      key: (k) => { const i = ABC.indexOf(String(k).toUpperCase()); const n = i >= 0 ? i : +k - 1; if (n >= 0 && n < ABC.length) row.children[n].click(); },
      check: () => { const ok = sel === ex.a; const ans = finish(ok); return { ok, answer: ans, note: pb.plays() > 1 ? `再生 ${pb.plays()}回（本番は1回だけ）` : '' }; },
      reveal: () => finish(false),
    };
  }
  // Part 6 の本文では、{1}〜{4} の場所に空所（gaps）が入る
  const withGaps = (text, gaps) => (gaps ? text.split(/\{(\d)\}/).map((x, i) => (i % 2 ? gaps[x - 1] : x)) : text);
  function docEl(d, gaps) {
    if (d.kind === 'chat') return h('div', { class: 'doc chat' }, ...d.lines.map(([who, time, text]) => h('div', { class: 'cmsg' }, h('div', { class: 'cwho' }, who, ' ', h('span', {}, time)), h('div', { class: 'ctext en' }, text))));
    return h('div', { class: 'doc ' + (d.kind || 'notice') },
      d.head && d.head.length ? h('div', { class: 'dhead en' }, ...d.head.map((x) => h('div', {}, x))) : null,
      d.title ? h('div', { class: 'dtitle en' }, d.title) : null,
      ...(d.pre ? [h('div', { class: 'dpre en' }, String(d.body || ''))] : String(d.body || '').split('\n').filter(Boolean).map((p) => h('p', { class: 'en' }, withGaps(p, gaps)))));
  }
  function rSet(ex, ctx, host) {
    const s = ex.set; const isL = ex.part === 'p34', isG = ex.part === 'p6'; const t0 = Date.now(); let pb = null;
    // Part 6：選んだ語句は本文の空所に入る。空所を押すと設問へ、設問の番号を押すと本文へ動く
    const jump = (el, block = 'start') => el.scrollIntoView({ block, behavior: 'smooth' }), isSent = (q) => /[.!?]$/.test(q.choices[0]), qEls = [];
    const gaps = isG ? s.qs.map((q, i) => h('span', { class: 'gap', onclick: () => jump(qEls[i]) })) : null;
    const setGap = (i, text, cls, mark = '') => { gaps[i].className = 'gap ' + cls; gaps[i].replaceChildren(h('i', {}, `(${i + 1})${mark}`), ' ' + text); };
    if (isG) s.qs.forEach((q, i) => setGap(i, '_______' + (isSent(q) ? '.' : ''), ''));
    const transcript = () => scriptEl([h('div', { class: 'sc-h' }, 'スクリプト'), ...s.lines.map(([sp, text]) => h('div', { class: 'sc-l en' }, h('b', {}, sp === 'N' ? '' : (sp === 'W2' ? 'W2' : sp) + ': '), text))]);
    const audio = isL && canSay(setLines(s));
    if (isL) {
      if (audio) { const r = playRow(setLines(s), transcript, h('span', { class: 'tnote' }, L.mock ? '流れるのは1回だけ。先に設問を読んでから' : '本番では1回しか流れません')); pb = r.pb; host.append(r.box); }
      else host.append(h('div', { class: 'tnote' }, 'この環境では音声が出ないので、スクリプトを読んで答えます。'), transcript());
    } else host.append(h('div', { class: 'docs' }, ...s.docs.map((d) => docEl(d, gaps))));
    const sel = s.qs.map(() => -1); let locked = false; const lists = [];
    const qwrap = h('div', { class: 'mqs' });
    s.qs.forEach((q, qi) => {
      const list = h('div', { class: 'choices' + (isG && q.choices.every((c) => c.length <= 14) ? ' grid' : '') });
      q.choices.forEach((c, i) => list.append(h('button', { class: 'choice', onclick: () => { if (locked) return; sel[qi] = i; if (isG) setGap(qi, c, 'on'); [...list.children].forEach((x, j) => x.classList.toggle('sel', j === i)); ctx.ready(sel.every((v) => v >= 0)); } }, h('span', { class: 'kbd' }, 'ABCD'[i]), h('span', { class: 'ct en' }, c))));
      const head = isG ? h('button', { class: 'gq', onclick: () => jump(gaps[qi], 'center') }, h('b', {}, `(${qi + 1})`), isSent(q) ? '入る文' : '入る語句', h('small', {}, '本文を見る ↑')) : h('div', { class: 'mqq en' }, `${qi + 1}. ${q.q}`);
      lists.push(list); qEls.push(h('div', { class: 'mq' }, head, list)); qwrap.append(qEls[qi]);
    });
    host.append(qwrap);
    const finish = () => {
      locked = true; let right = 0;
      s.qs.forEach((q, qi) => {
        const ok = sel[qi] === q.a; if (ok) right++;
        qRecord(`${s.id}#${qi}`, ok, ex, ex.part);
        [...lists[qi].children].forEach((b, j) => { b.disabled = true; if (j === q.a) b.classList.add('right'); else if (j === sel[qi]) b.classList.add('wrong'); });
        if (isG) { setGap(qi, q.choices[q.a], ok ? 'done' : 'done miss', ok ? '' : '×'); qEls[qi].append(h('div', { class: 'sx' }, q.ex)); }
      });
      if (!ex._tries) TS().last[s.id] = right === s.qs.length ? nowMin() : -nowMin();
      if (isG && !L.mock && right < s.qs.length) jump(qEls[s.qs.findIndex((q, i) => sel[i] !== q.a)]); // 最初に間違えた設問の解説を見せる
      const secs = Math.round((Date.now() - t0) / 1000);
      const box = h('div', { class: 'review-box' });
      if (audio) box.append(transcript());
      if (s.ja) box.append(h('details', { class: 'tip', open: true }, h('summary', {}, isL && s.lines.length && s.ja.length < 80 ? '内容' : '日本語訳'), h('p', {}, s.ja)));
      if (!s.ja || (isL && s.ja.length < 80)) box.append(explainEl('ja:' + s.id, '全文の日本語訳（Claude）', () => `次の英文${isL ? '（TOEIC Part 3/4 の音声スクリプト）' : '（TOEIC Part 7 の文書）'}を、自然な日本語に全文訳してください。訳だけを書き、解説や書式記号（**や#）は付けないこと。\n\n${isL ? s.lines.map(([sp, t]) => (sp === 'N' ? '' : sp + ': ') + t).join('\n') : s.docs.map((d) => d.body || (d.lines || []).map((l) => l.join(' ')).join('\n')).join('\n\n')}`));
      if (s.ex) box.append(h('div', { class: 'sx pre' }, s.ex));
      host.append(box);
      return { right, secs };
    };
    return {
      check: () => {
        const { right, secs } = finish(); const n = s.qs.length;
        const pace = !isL ? `・1問あたり ${Math.round(secs / n)}秒（目安${isG ? 30 : 60}秒）` : pb && pb.plays() > 1 ? `・再生 ${pb.plays()}回（本番は1回）` : '';
        return { ok: right === n, noRetry: true, noBank: true, note: `${n}問中 ${right}問正解${pace}`, ex: isG ? '解説は各問の下、全文の訳はいちばん下。' : '画面の下に訳と解説があります。', answer: null };
      },
      reveal: () => { finish(); return null; },
    };
  }
  // 書き取りの採点。表記のゆれ（31 と thirty-first、résumé と resume など）は plainWords がそろえる。人名と敬称は綴りが分からなくて当然なので数えない
  const isTitle = (x) => /^(Mr|Ms|Mrs|Dr)\.$/.test(x || '');
  const isName = (raw, i) => isTitle(raw[i]) || isTitle(raw[i - 1]) || /^(Ann|Tom|Ken|Lisa)\b/.test(raw[i]);
  function dictDiff(ans, ref) {
    const raw = ref.split(/\s+/).filter(Boolean), b = plainWords(ref), bt = b.map((x) => x.t); for (const x of b) x.nm = x.w.some((i) => isName(raw, i));
    const a = plainWords(ans).flatMap(({ t }) => { const j = bt.includes(t) ? -1 : bt.findIndex((x, k) => k + 1 < bt.length && x + bt[k + 1] === t); return j >= 0 ? [bt[j], bt[j + 1]] : [t]; }); // fulltime → full time
    const same = (x, y) => x === y || (y.length > 4 && !/\d/.test(y) && lev(x, y) <= 1);
    const m = a.length, n = b.length; const d = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
    for (let i = m - 1; i >= 0; i--) for (let j = n - 1; j >= 0; j--) d[i][j] = same(a[i], bt[j]) ? d[i + 1][j + 1] + 1 : Math.max(d[i + 1][j], d[i][j + 1]);
    const hit = new Set(); let i = 0, j = 0;
    while (i < m && j < n) { if (same(a[i], bt[j])) { hit.add(j); i++; j++; } else if (d[i + 1][j] >= d[i][j + 1]) i++; else j++; }
    const marks = raw.map((_, k) => { const ts = b.map((x, q) => [x, q]).filter(([x]) => x.w.includes(k)); return !ts.length || ts.every(([x]) => x.nm) ? 'nm' : ts.every(([x, q]) => x.nm || hit.has(q)) ? 'ok' : 'miss'; });
    return { raw, marks, n: b.filter((x) => !x.nm).length, right: b.filter((x, q) => !x.nm && hit.has(q)).length };
  }
  function rDict(ex, ctx, host) {
    const rate = TS().rate, line = [{ text: ex.text, voice: 'buttery' }];
    host.append(h('div', { class: 'listen-big' },
      h('button', { class: 'main-say', 'aria-label': 'もう一度聞く', onclick: () => sayLines(line, rate) }, icon('speaker')),
      h('button', { class: 'slow', 'aria-label': 'ゆっくり聞く', onclick: () => sayLines(line, 0.75) }, 'ゆっくり')));
    if (canSay(line)) later(host, () => sayLines(line, rate), 300);
    else host.append(h('div', { class: 'tnote' }, '音声が使えない環境です。この問題は「わからない」で飛ばしてください。'));
    const ta = h('textarea', { class: 'type-in', placeholder: '聞こえたとおりに英語で入力', autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false', 'aria-label': '書き取り' });
    ta.addEventListener('input', () => ctx.ready(ta.value.trim().length > 0));
    ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); e.stopPropagation(); if (ta.value.trim()) ctx.finish(check()); } });
    host.append(ta);
    const show = (diff) => host.append(h('div', { class: 'review-box' }, h('div', { class: 'sc-h' }, '正解（赤＝聞き取れなかった語、灰色＝人名で採点なし）'),
      h('div', { class: 'ddiff en' }, ...diff.raw.flatMap((w, i) => [h('span', { class: diff.marks[i] }, w), ' '])), ex.ja ? h('div', { class: 'wexja' }, ex.ja) : null));
    const count = (ok) => { if (!ex._tries && !L.review) histPush('dict', ok); };
    function check() {
      ta.disabled = true; const diff = dictDiff(ta.value, ex.text), ok = diff.right === diff.n; show(diff); count(ok);
      return { ok, far: diff.right < diff.n / 2, note: `${diff.n}語中 ${diff.right}語 聞き取れた`, answer: ok ? null : ex.text };
    }
    return { check, reveal: () => { ta.disabled = true; show(dictDiff('', ex.text)); count(false); return ex.text; }, lock: () => { ta.disabled = true; } };
  }
  // 1問ものの記録・タイマー・解説ボタン（rMC を包む）
  function toeicWrap(ex, ctrl, host) {
    if (!ctrl || ex.t !== 'mc' || !ex._cat || ex.quick) return ctrl;
    const t0 = Date.now(); let iv = null; let timerEl = null;
    if (ex.timer) {
      timerEl = h('span', { class: 'qtimer num' }, '0秒');
      const eb = host.querySelector('.eyebrow'); if (eb) eb.append(timerEl);
      iv = setInterval(() => { if (!timerEl.isConnected) { clearInterval(iv); return; } const s = Math.round((Date.now() - t0) / 1000); timerEl.textContent = s + '秒'; timerEl.classList.toggle('over', s > ex.timer); }, 500);
    }
    const done = (ok) => { clearInterval(iv); if (ex._q) qRecord(ex._q, ok, ex); else if (!ex._tries && !ex._new && !ex._probe && !L.review) histPush(ex._cat, ok); return Math.round((Date.now() - t0) / 1000); };
    const addExplain = () => {
      if (!ex._p5) return;
      const mine = (host.querySelector('.choice.wrong .ct') || {}).textContent || '（わからない）';
      host.append(explainEl(`p5:${ex._q}:${mine}`, 'なぜ？（Claude が解説）', () => promptP5(ex, mine)));
    };
    const c0 = ctrl.check, r0 = ctrl.reveal;
    ctrl.check = () => { const r = c0(); const secs = done(r.ok); if (ex.timer) r.note = `回答 ${secs}秒（目安 ${ex.timer}秒）`; if (!r.ok) addExplain(); return r; };
    ctrl.reveal = () => { const a = r0(); done(false); addExplain(); return a; };
    return ctrl;
  }
  function promptP5(ex, mine) {
    const ch = ex.choices.map((c, i) => `(${'ABCD'[i]}) ${c.text}`).join('  ');
    return `あなたは TOEIC 講師です。日本人の学習者（いまのスコアの目安 ${curScore()}点、目標 ${TS().target}点）が次の Part 5 の問題を間違えました。\n\n問題文: ${ex.main.replace('_______', '-------')}\n選択肢: ${ch}\n正解: ${ex.choices[ex.a].text}\n学習者の答え: ${mine}\n教材の解説: ${ex.ex}\n\n日本語で、中学生にも分かる言葉で次の3つを書いてください。\n1. 正解になる理由（空所の前後の語の働きを示して）\n2. 学習者の答えがだめな理由\n3. 本番で同じ型を見抜くコツ（1行）\n全体で250字以内。文法用語には短い説明をつけること。書式記号（**や#）は使わないこと。`;
  }

  // ---------- 推定スコア ----------
  const CONV = { L: [[0, 5], [20, 60], [30, 110], [40, 170], [50, 230], [60, 290], [70, 350], [80, 405], [90, 460], [96, 495], [100, 495]], R: [[0, 5], [20, 40], [30, 90], [40, 140], [50, 195], [60, 255], [70, 315], [80, 375], [90, 440], [97, 495], [100, 495]] };
  function conv(sec, pct) { const t = CONV[sec]; const x = Math.max(0, Math.min(100, pct)); for (let i = 1; i < t.length; i++) if (x <= t[i][0]) { const [x0, y0] = t[i - 1], [x1, y1] = t[i]; return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0); } return 495; }
  const r5 = (x) => Math.max(5, Math.min(495, Math.round(x / 5) * 5));
  function estimate([right, n], sec) {
    if (!n) return { mid: 5, lo: 5, hi: 5, pct: 0 };
    const p = right / n; const q = Math.max(0.1, Math.min(0.9, p));
    const se = Math.sqrt((q * (1 - q)) / n) * 100 + 5; const pct = p * 100;
    return { mid: r5(conv(sec, pct)), lo: r5(conv(sec, pct - se)), hi: r5(conv(sec, pct + se)), pct: Math.round(pct) };
  }
  const r5all = (x) => Math.max(10, Math.min(990, Math.round(x / 5) * 5));
  // 合計の幅。聞く力と読む力のぶれは別々に起きるので、足し算ではなく二乗和の平方根で合わせる
  function mockScore(m) {
    const eL = estimate(m.L, 'L'), eR = estimate(m.R, 'R'), mid = eL.mid + eR.mid;
    return { eL, eR, mid, lo: r5all(mid - Math.hypot(eL.mid - eL.lo, eR.mid - eR.lo)), hi: r5all(mid + Math.hypot(eL.hi - eL.mid, eR.hi - eR.mid)) };
  }
  // 直近60日の模試、最大3回の平均。音なしで受けた回と、問題を分ける前の古い模試は入れない
  function mockAvg() {
    const ms = TS().scores.filter((x) => x.kind === 'mock' && x.form != null && !x.mute && x.d >= daysAgo(60)).slice(-3), n = ms.length; if (!n) return null;
    const mid = ms.reduce((a, x) => a + x.mid, 0) / n;
    return { n, mid: r5all(mid), lo: r5all(mid - Math.hypot(...ms.map((x) => x.mid - x.lo)) / n), hi: r5all(mid + Math.hypot(...ms.map((x) => x.hi - x.mid)) / n) };
  }
  const sealEl = (two) => h('div', { class: 'seal', 'aria-hidden': 'true' }, ...[...two].map((ch) => h('span', {}, ch)));
  function resultPage(...kids) {
    const root = h('div', { class: 'wrap result', style: cvars('toeic') }, ...kids); app.append(root);
    document.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); const b = root.querySelector('.cta'); if (b) b.click(); } };
  }
  function renderMockResult() {
    const m = L.mock, r = mockScore(m), avg = mockAvg(), val = avg && !m.mute ? avg.mid : r.mid, miss = m.miss.length;
    const row = (name, mm, e) => h('div', { class: 'mres' }, h('b', {}, name), h('span', { class: 'num' }, `${mm[0]}/${mm[1]}問（${e.pct}%）`), h('span', { class: 'num' }, `${e.lo}〜${e.hi}`));
    const use = h('button', { class: 'cta alt' }, `${val}点を「いまのスコア」にする`);
    use.onclick = () => { TS().cur = val; saveT(); use.textContent = '更新しました'; use.disabled = true; };
    resultPage(sealEl('模試'), h('h2', {}, m.mute ? '推定スコア（音なし）' : '推定スコア'),
      h('div', { class: 'mbig num' }, `${r.lo}〜${r.hi}`),
      h('div', { class: 'note' }, `真ん中の値 ${r.mid}点 ・ 目標まで ${Math.max(0, TS().target - val)}点`),
      avg && avg.n > 1 && !m.mute ? h('div', { class: 'note' }, `直近${avg.n}回の平均 ${avg.mid}点（${avg.lo}〜${avg.hi}）`) : null,
      h('div', { class: 'mtable' }, row('リスニング', m.L, r.eL), row('リーディング', m.R, r.eR)),
      m.mute ? h('p', { class: 'tnote left' }, '音の出ない環境だったので、リスニングは文字で読んだ結果です。聞く力の点ではないので、平均には入れません。') : null,
      h('p', { class: 'tnote left' }, `${m.L[1] + m.R[1]}問しかないので、実力が同じでも1回で上下90点くらいはぶれます。1回の点ではなく、何回かの平均を見てください。文書は本番より短く、声も本番とは違うので、本番より高めに出やすいはずです。`),
      h('div', { class: 'rbtns' },
        miss ? h('button', { class: 'cta', onclick: startMockRev }, `間違えた所を見直す（${miss}）`) : null, use,
        h('button', { class: miss ? 'cta alt' : 'cta', onclick: () => go({ name: 'toeic' }) }, 'TOEIC のページへ')));
  }
  function renderCheckResult() {
    const c = TS().check, i = BANDS.indexOf(c.band), under = TD.words.filter((w) => BANDS.indexOf(w.band) < i).length;
    resultPage(sealEl('実力'), h('h2', {}, c.all ? '全部の帯を通過' : `${c.band}点レベルの単語から始める`),
      h('div', { class: 'mtable' }, ...c.r.map(([ok, n], k) => h('div', { class: 'mres' }, h('b', {}, BANDS[k] + '点レベル'), h('span', { class: 'num' }, `${ok}/${n}問`), h('span', {}, n - ok >= 2 ? 'ここから' : '通過')))),
      h('p', { class: 'tnote left' }, under ? `それより下の${under}語は飛ばします。1つの帯を5問で決めているので、外れることもある。だから飛ばした帯からも毎日2語だけ抜き打ちで出して、知らない語は普通の単語に戻します。` : 'いちばん下の帯からです。知っている語が出たら、カードの「もう知ってる」で飛ばせます。'),
      h('p', { class: 'tnote left' }, 'これは単語だけの判定で、TOEIC の点数の推定ではありません。'),
      h('div', { class: 'rbtns' }, h('button', { class: 'cta', onclick: () => startDaily(L.back) }, '今日の5分をはじめる'), h('button', { class: 'cta alt', onclick: () => go(L.back || { name: 'home' }) }, 'あとで')));
  }
  function renderDailyResult() {
    const r = L.result, left = dueAll().length, back = L.back || { name: 'home' };
    const tomorrow = Object.entries(P.srs).filter(([k, v]) => v[1] <= dayNo() + 1 && (k.startsWith('tw.') ? WBY[k.slice(3)] : k.startsWith('en.'))).length;
    const stat = (l, v) => h('div', { class: 'rstat' }, h('div', { class: 'lbl' }, l), h('div', { class: 'val num' }, v));
    resultPage(sealEl('修了'), h('h2', {}, '今日の5分、おわり'),
      h('div', { class: 'note' }, `${P.streak > 1 ? `${P.streak}日連続 ・ ` : ''}+${r.xp} XP`),
      h('div', { class: 'rstats' }, stat('一発正解', r.acc + '%'), stat('今日の新単語', newToday()), stat('明日の復習', tomorrow)),
      h('p', { class: 'tnote' }, left ? `復習があと${left}残っている。明日に回してもいいし、もう5分やってもいい。` : 'たまっていた復習は全部片付いた。ここでやめていい。'),
      h('div', { class: 'rbtns' }, h('button', { class: 'cta', onclick: () => startDaily(back) }, 'もう5分'),
        canSpeak() ? h('button', { class: 'cta alt', onclick: () => startPart('p2', { menu: true }) }, '聞き取りもやる（Part 2・音が出る）') : null,
        h('button', { class: 'cta alt', onclick: () => go(back) }, '今日はここまで')));
  }

  // ---------- AI で問題を増やす ----------
  const clean1 = (s, max = 400) => (typeof s === 'string' ? s.trim().replace(/\s+/g, ' ') : '').slice(0, max);
  function aiPrompt(kind) {
    const cur = curScore(), tgt = TS().target; const ph = phaseNow();
    const lvTxt = ph.lv === 1 ? 'easy (TOEIC 400-550 level)' : ph.lv === 2 ? 'intermediate (TOEIC 600-750 level)' : 'advanced (TOEIC 800-900 level)';
    const weak = weakCats().map((c) => c).join(', ') || 'pos, verb, prep';
    const common = `You write ORIGINAL practice items in the style of the TOEIC Listening & Reading test (do not copy real test items). The learner is Japanese, currently about ${cur} points, aiming for ${tgt}. Difficulty: ${lvTxt}. Every item must have exactly one correct answer; avoid items where a second choice could also be defended. Keep the choices of each question similar in length and detail: the correct answer must not stand out as the longest, and wrong choices should reuse words from the text too. Use natural business English. Japanese text must be natural Japanese. Reply with JSON only, no comments.`;
    if (kind === 'p5') return `${common}\n\nCreate 5 Part 5 (incomplete sentence) questions. Focus mostly on these categories: ${weak}. Category codes: pos (word form), verb (tense/voice/agreement/verb form), prep (preposition vs conjunction), pron (pronoun), rel (relative), vocab (word choice), comp (comparison/other). Each sentence has exactly one blank written as ------- (seven hyphens). For word-form questions, the four choices should be forms of the same word.\nJSON shape: {"items":[{"cat":"pos","q":"Please read the instructions -------.","answer":"carefully","wrong":["careful","care","cared"],"ex":"日本語の解説（正解の理由と、迷いやすい誤答がだめな理由を1〜2文）"}]}`;
    if (kind === 'p7') return `${common}\n\nCreate 1 Part 7 reading set: one document (choose one kind: email, notice, ad, article) of 120-200 words, and 3 questions with 4 choices each. Include at least one inference or "NOT true" question when the difficulty is intermediate or above. For an email, put To/From/Date/Subject lines in "head".\nJSON shape: {"kind":"email","title":"","head":["To: ...","From: ...","Date: ...","Subject: ..."],"body":"paragraphs separated by \\n","ja":"文書全体の日本語訳","qs":[{"q":"What is the purpose of the e-mail?","answer":"...","wrong":["...","...","..."]}],"ex":"日本語の解説（各設問の根拠がどこにあるか）"}`;
    return `${common}\n\nCreate 1 Part 3 conversation set: a conversation of 5-7 turns between a man (M) and a woman (W) in a workplace or shop situation, and 3 questions with 4 choices each (purpose / detail / what will happen next). Paraphrase between the conversation and the correct choices, as the real test does.\nJSON shape: {"lines":[["M","..."],["W","..."]],"ja":"会話の日本語訳","qs":[{"q":"What is the woman's problem?","answer":"...","wrong":["...","...","..."]}],"ex":"日本語の解説"}`;
  }
  function aiQs(arr) {
    if (!Array.isArray(arr)) return null;
    const out = [];
    for (const q of arr.slice(0, 4)) {
      const a = clean1(q && q.answer, 160); const w = Array.isArray(q && q.wrong) ? q.wrong.map((x) => clean1(x, 160)).filter(Boolean) : [];
      const all = [a, ...w.slice(0, 3)];
      if (!clean1(q.q) || !a || all.length !== 4 || new Set(all.map((x) => x.toLowerCase())).size !== 4) return null;
      out.push({ q: clean1(q.q, 240), choices: all });
    }
    return out.length >= 2 ? out : null;
  }
  function aiParse(kind, data) {
    const id = () => 'ai.' + Date.now().toString(36) + Math.floor(rand() * 1e4).toString(36);
    const lv = phaseNow().lv;
    if (kind === 'p5') {
      const out = [];
      for (const it of (data && Array.isArray(data.items) ? data.items : []).slice(0, 8)) {
        const q = clean1(it && it.q, 260).replace(/-{3,}|_{3,}/g, '-------');
        const a = clean1(it && it.answer, 80); const w = Array.isArray(it && it.wrong) ? it.wrong.map((x) => clean1(x, 80)).filter(Boolean).slice(0, 3) : [];
        const all = [a, ...w];
        if ((q.match(/-------/g) || []).length !== 1 || all.length !== 4 || new Set(all.map((x) => x.toLowerCase())).size !== 4) continue;
        out.push({ id: id() + out.length, lv, cat: CAT_JA[it.cat] ? it.cat : 'vocab', q, choices: all, ex: clean1(it.ex, 300) || '（解説なし）', ai: true });
      }
      return out;
    }
    const qs = aiQs(data && data.qs); if (!qs) return [];
    if (kind === 'p7') {
      const body = typeof data.body === 'string' ? data.body.trim().slice(0, 2500) : '';
      if (body.length < 200) return [];
      const head = Array.isArray(data.head) ? data.head.map((x) => clean1(x, 120)).filter(Boolean).slice(0, 5) : [];
      const kd = ['email', 'notice', 'ad', 'article'].includes(data.kind) ? data.kind : 'notice';
      return [{ id: id(), lv, docs: [{ kind: kd, title: clean1(data.title, 120), head, body }], ja: clean1(data.ja, 2000) || '（訳なし）', qs, ex: clean1(data.ex, 800) || '', ai: true }];
    }
    const lines = Array.isArray(data.lines) ? data.lines.filter((l) => Array.isArray(l) && VOICE_OF[l[0]] && clean1(l[1])).map((l) => [l[0], clean1(l[1], 400)]).slice(0, 10) : [];
    if (lines.length < 3) return [];
    return [{ id: id(), lv, kind: 'conv', title: 'AI作成の会話', lines, ja: clean1(data.ja, 2000) || '（訳なし）', qs, ex: clean1(data.ex, 800) || '', ai: true }];
  }
  async function aiMake(kind, btn, status) {
    const s = await getSampler();
    if (!s || !s.json) { status.textContent = 'この環境では使えません（claude.ai で開いたときに使えます）。'; return; }
    btn.disabled = true; status.textContent = 'Claude が問題を作っています…（30秒〜1分ほど）';
    try {
      const data = await s.json(aiPrompt(kind), { modelTier: 'default', cache: false });
      const items = aiParse(kind, data);
      if (!items.length) { status.textContent = '形式の合わない問題が返ってきました。もう一度押してください。'; return; }
      AI[kind] = AI[kind].concat(items).slice(-60); saveAI();
      status.textContent = '';
      if (kind === 'p5') startToeic(items.map(p5Ex), 'AI作成：Part 5');
      else startToeic(items.map((x) => setEx(x, kind)), kind === 'p7' ? 'AI作成：Part 7' : 'AI作成：Part 3');
    } catch (e) {
      const c = e && e.code;
      status.textContent = c === 'not_granted' ? 'Claude の利用が許可されていません（アーティファクトの「権限」メニューで許可できます）。' : c === 'rate_limited' ? '混み合っています。少し待ってからもう一度。' : c === 'invalid_json' ? '形式の合わない答えが返ってきました。もう一度押してください。' : '作れませんでした。もう一度押してください。';
    } finally { btn.disabled = false; }
  }

  // ---------- 画面：ホームのカード ----------
  const examDays = () => { const e = TS().exam; return e ? Math.round((new Date(e + 'T00:00:00') - new Date(today() + 'T00:00:00')) / 864e5) : null; };
  const qLeft = (l) => l.queue.reduce((a, e) => a + (e.t === 'set' ? e.set.qs.length : 1), 0);
  // 開いたら、この1つのボタンだけ押せばいい
  function dailyCard(back = { name: 'home' }) {
    const pz = pausedOf('toeic'), mk = pausedOf('mock'), done = !!menuState().daily;
    const card = (title, text, label, fn, sub, quiet) => {
      const b = h('button', { class: quiet ? 'cta alt' : 'cta' }, label); b.onclick = () => whenSynced(b, fn);
      return h('section', { class: 'five', 'aria-label': '今日の5分' }, h('h2', {}, title), h('p', {}, text), b,
        sub ? h('button', { class: 'linkbtn', onclick: sub[1] }, sub[0]) : null,
        mk ? h('button', { class: 'linkbtn', onclick: () => resumeLesson('mock') }, `途中のミニ模試を続ける（残り${qLeft(mk)}問）`) : null);
    };
    const run = () => goDaily(back);
    if (pz) return card('続きから', `「${pz.title}」の途中。${pz.check ? `残りは多くても${pz.total - pz.cleared}問` : `残り${qLeft(pz)}問`}。`, '続ける', run, pz.menuKey === 'daily' ? null : ['これはやめて、今日の5分へ', () => { dropPaused('toeic'); goDaily(back); }]);
    if (!TS().check) return card('まず3分の実力チェック', '単語の意味を選ぶだけ。音は出ない。知っている単語を飛ばして、ちょうどいい所から始めるため。', 'はじめる', run,
      ['チェックしないで、いちばん簡単な所から', () => { TS().check = { at: nowMin(), skip: 1, band: BANDS[0], r: [], miss: [] }; save(); startDaily(back); }]);
    const p = dailyPlan(), what = [p.rev.length ? `復習 ${p.rev.length}` : '', p.fresh.length ? `新しい単語 ${p.fresh.length}` : '', `Part 5 ${p.p5}問`].filter(Boolean).join(' ＋ ');
    const wait = p.wait ? `復習待ちは全部で${p.due}${p.wait >= 6 ? '。追いつくまで新しい単語は減らしている' : ''}。` : '';
    return done ? card('今日の5分は終わった', `ここでやめていい。${wait}もう5分やるなら：${what}`, 'もう5分', run, null, true)
      : card('今日の5分', `${what}。音が出せない場所でもできる。${wait}`, 'はじめる', run);
  }
  function toeicCard() {
    const t = TS(), cur = curScore(), days = examDays();
    return h('button', { class: 'tcard', onclick: () => go({ name: 'toeic' }) },
      h('div', { class: 'tc-top' }, h('b', {}, `TOEIC ${t.target}`), h('span', { class: 'num' }, `いま ${cur}点`)),
      scoreBar(cur, t.target),
      h('div', { class: 'tc-sub' }, days == null || days < 0 ? '受験日は未定' : `本番まで ${days}日`, ` ・ 覚えた単語 ${wordCounts().learned} ・ パート別、模試、文法`));
  }
  function scoreBar(cur, target) {
    const pc = (v) => `${Math.max(0, Math.min(100, ((v - 10) / 980) * 100))}%`;
    return h('div', { class: 'sbar', role: 'img', 'aria-label': `いま ${cur}点、目標 ${target}点` },
      h('i', { style: `width:${pc(cur)}` }), h('span', { class: 'tgt', style: `left:${pc(target)}` }));
  }

  // ---------- 画面：TOEIC ページ ----------
  // たたんでおく区画。開いているかどうかは画面を描き直しても保たれる（data-k）
  const foldEl = (k, title, note, ...kids) => h('details', { class: 'fold', 'data-k': 'f.' + k }, h('summary', {}, h('b', {}, title), h('small', {}, note)), h('div', { class: 'fold-b' }, ...kids));
  function toeicView() {
    const t = TS(), cur = curScore(), pi = phaseIdx(cur), ph = PHASES[pi], days = examDays(), wc = wordCounts();
    const bar = h('div', { class: 'topbar' }, h('div', { class: 'wrap' },
      h('button', { class: 'icon-btn', 'aria-label': 'ホームへ戻る', onclick: () => go({ name: 'home' }) }, icon('back')),
      h('h2', {}, `TOEIC ${t.target}`),
      h('button', { class: 'icon-btn', 'aria-label': 'TOEIC の設定', onclick: toeicSettings }, icon('gear'))));
    const root = h('div', { class: 'wrap tpage', style: cvars('toeic') });
    const hrs = t.studyTotal / 3600;
    root.append(h('section', { class: 'hero thero', style: `background:${cdeep('en')}` },
      h('div', { class: 'th-row' }, h('div', {}, h('div', { class: 'th-l' }, 'いまのスコア'), h('div', { class: 'th-big num' }, cur)), h('div', { class: 'th-arrow', 'aria-hidden': 'true' }, '→'), h('div', {}, h('div', { class: 'th-l' }, '目標'), h('div', { class: 'th-big num' }, t.target))),
      scoreBar(cur, t.target),
      h('p', {}, `段階 ${pi + 1}「${ph.name}」（${phaseFrom(pi)}→${ph.to > 990 ? t.target : ph.to}）`, days != null && days >= 0 ? ` ・ 本番まで ${days}日` : ''),
      h('p', { class: 'small' }, `このアプリでの英語の学習 ${hrs < 10 ? hrs.toFixed(1) : Math.round(hrs)}時間 ・ 今日 ${Math.round((t.study[today()] || 0) / 60)}分`)));
    if (days == null || days < 0) {
      const inp = h('input', { class: 'tin', type: 'date', min: today(), 'aria-label': '受験日' }), msg = h('small', {}, '締め切りは、どの機能よりも効く');
      inp.onchange = () => { if (!inp.value) return; TS().exam = inp.value; saveT(); msg.textContent = `決まり。本番まで ${examDays()}日`; };
      root.append(h('label', { class: 'examrow' }, h('span', {}, h('b', {}, days == null ? '受験日がまだ決まっていない' : '受験日が過ぎている'), msg), inp));
    }
    root.append(dailyCard({ name: 'toeic' }));

    // もっとやる日
    root.append(h('div', { class: 'sec-title' }, 'もっとやる日のメニュー'));
    const st = menuState(), keys = todayMenu(), ml = h('div', { class: 'mlist' });
    for (const k of keys) {
      const m = MENU[k]; const done = !!st[k];
      const msg = h('small', { class: 'mmsg' });
      ml.append(h('button', { class: 'mrow' + (done ? ' done' : ''), onclick: () => { if (m.start() === false) msg.textContent = k === 'words' ? '今日の単語はおしまい（新しい単語も復習もなし）' : 'いまは出せる問題がありません'; } },
        h('span', { class: 'mchk' }, done ? icon('check') : ''),
        h('span', { class: 'mtx' }, h('b', {}, m.name), h('small', {}, m.sub()), msg),
        m.audio && !canSpeak() ? h('span', { class: 'mtag' }, '文字のみ') : icon('play')));
    }
    root.append(ml);
    const bank = P.mistakes.toeic || [], rev = mockLeft().length;
    if (bank.length) root.append(h('button', { class: 'cta alt tmiss', onclick: startToeicReview }, `間違えた問題をやり直す（${bank.length}）`));
    if (rev) root.append(h('button', { class: 'cta alt tmiss', onclick: startMockRev }, `模試で間違えた所を見直す（${rev}）`));

    // パート別
    root.append(h('div', { class: 'sec-title' }, 'ほかの練習と記録'));
    const grid = h('div', { class: 'pgrid' }), mk = pausedOf('mock');
    const tile = (name, sub, fn) => { const b = h('button', { class: 'ptile' }, h('b', {}, name), h('small', {}, sub)); b.onclick = () => { if (fn() === false) b.querySelector('small').textContent = 'いまは出せる問題がありません'; }; return b; };
    grid.append(...[
      tile('単語', `復習待ち ${wordsDue().length} ・ 覚えた ${wc.learned}`, () => startWords(false)),
      tile('Part 1', '写真描写 6問', () => startPart('p1')),
      tile('Part 2', '応答問題 10問', () => startPart('p2')),
      tile('Part 3・4', '会話・説明文', () => startPart('p34', { n: 2 })),
      tile('Part 5', `文法・語彙 ${SIZES.p5[pi]}問`, () => startPart('p5')),
      tile('Part 6', `長文穴埋め ${SIZES.p6[pi]}文書`, () => startPart('p6')),
      tile('Part 7', '読解 2文書', () => startPart('p7', { n: 2 })),
      canSpeak() ? tile('ディクテーション', '聞いて書く 5文', () => startDict(false)) : null,
      tile('ミニ模試', mk ? `続きから（残り${qLeft(mk)}問）` : '44問・20〜25分。月1回で十分', startMock)].filter(Boolean));
    const chips = h('div', { class: 'catchips' }, h('span', {}, 'Part 5 を分野別に：'));
    for (const [c, name] of Object.entries(CAT_JA)) chips.append(h('button', { class: 'chip tog', onclick: () => startPart('p5', { cats: [c], n: 8 }) }, name));
    const wk = weakCats(); if (wk.length) chips.append(h('button', { class: 'chip tog on', onclick: () => startPart('p5', { cats: wk, n: 10, title: 'Part 5：苦手分野' }) }, '苦手分野'));
    root.append(foldEl('part', 'パート別の練習・ミニ模試', '', grid, chips));

    // 文法レッスン（読んで、その文法の Part 5 を解く）
    if (TD.grammar.length) {
      const read = t.gread || {}, gl = h('div', { class: 'glist' });
      for (const g of TD.grammar) {
        const qs = grammarQs(g);
        const det = h('details', { class: 'gles' + (read[g.tag] ? ' read' : ''), 'data-k': 'g.' + g.tag },
          h('summary', {}, h('span', { class: 'glv num' }, GLV[g.lv] || ''), h('b', {}, g.title), read[g.tag] ? icon('check') : null),
          ...g.body.map((x) => h('p', {}, x)),
          g.ex && g.ex.length ? h('div', { class: 'gex' }, ...g.ex.map(([en, ja]) => h('div', { class: 'gexr' }, h('div', { class: 'en' }, en, canSpeak() ? h('button', { class: 'mini-say', 'aria-label': '例文を聞く', onclick: () => speak(en) }, icon('speaker')) : null), h('small', {}, ja)))) : null,
          qs.length ? h('button', { class: 'cta alt', onclick: () => startToeic(choose(qs, Math.min(8, qs.length)).map(p5Ex), `文法：${g.tag}`) }, `この文法の Part 5 を解く（${qs.length}問から）`) : null);
        det.addEventListener('toggle', () => { const now = TS(); now.gread = now.gread || {}; if (det.open && !now.gread[g.tag]) { now.gread[g.tag] = 1; save(); } });
        gl.append(det);
      }
      root.append(foldEl('grammar', '文法レッスン', `${TD.grammar.filter((g) => read[g.tag]).length}/${TD.grammar.length}本 読んだ`, gl));
    }

    // 単語の帯
    const bands = h('div', { class: 'bands' });
    for (const b of BANDS) { const c = wordCounts(b), w = (n) => `width:${(n / c.total) * 100}%`; bands.append(h('div', { class: 'band' }, h('span', { class: 'num' }, b + '点'), h('div', { class: 'bbar' }, h('i', { class: 'l', style: w(c.learned) }), h('i', { class: 'k', style: w(c.known) }), h('i', { class: 'm', style: w(c.learning) })), h('span', { class: 'num' }, `${c.learned + c.known}/${c.total}`))); }
    root.append(foldEl('words', '単語の進み具合', `覚えた ${wc.learned}`, bands,
      h('p', { class: 'tnote left' }, h('span', { class: 'lg l' }), `覚えた ${wc.learned}（12日あけても正解できた語） `, h('span', { class: 'lg k' }), `もう知ってる ${wc.known}（自己申告。35日後に1回確かめる） `, h('span', { class: 'lg m' }), `学習中 ${wc.learning}`),
      h('p', { class: 'tnote left' }, `全${TD.words.length}語。900点には1万語近い語彙が要ると言われるので、ここにあるのは頻出の芯だけです。`)));

    // 正答率
    const rows = [['words', '単語'], ['p1', 'Part 1'], ['p2', 'Part 2'], ['p34', 'Part 3・4'], ['dict', 'ディクテーション'], ['p6', 'Part 6'], ['p7', 'Part 7'], ...Object.entries(CAT_JA).map(([c, n]) => ['p5:' + c, 'Part 5 ' + n])];
    const acc = h('div', { class: 'acc-list' }); let any = false;
    for (const [k, name] of rows) { const a = accOf(k); if (!a) continue; any = true; const pc = Math.round(a.p * 100); acc.append(h('div', { class: 'arow' + (a.n >= 3 && pc < 60 ? ' weak' : '') }, h('span', {}, name), h('div', { class: 'abar' }, h('i', { style: `width:${pc}%` })), h('span', { class: 'num' }, `${pc}%`), h('small', { class: 'num' }, `${a.n}問`))); }
    root.append(foldEl('acc', '正答率', '最近30問', any ? acc : null, h('p', { class: 'tnote left' }, any ? '数えるのは最初の答えだけ。その場のやり直しで正解しても上がりません。' : 'まだ記録がありません。問題を解くとここに出ます。')));

    // スコア
    const sl = h('div', { class: 'slist' }), avg = mockAvg();
    for (const x of t.scores.slice().reverse().slice(0, 8)) sl.append(h('div', { class: 'srec' }, h('span', { class: 'num' }, x.d), h('span', {}, x.kind === 'real' ? '本番' : x.mute ? 'ミニ模試（音なし）' : 'ミニ模試（推定）'), h('b', { class: 'num' }, x.kind === 'real' ? `${x.s}点` : `${x.lo}〜${x.hi}点`)));
    if (!t.scores.length) sl.append(h('p', { class: 'tnote left' }, `まだありません（スタート時点 ${t.start}点）。`));
    root.append(foldEl('score', 'スコアの記録', avg ? `模試${avg.n}回の平均 ${avg.mid}点` : `${t.scores.length}件`, sl, h('button', { class: 'cta alt', onclick: scoreSheet }, '本番のスコアを記録する')));

    // AI
    const aiStatus = h('div', { class: 'tnote left', 'aria-live': 'polite' });
    const aiRow = h('div', { class: 'airow' });
    for (const [k, name] of [['p5', 'Part 5 ×5問'], ['p7', 'Part 7 ×1文書'], ['p34', 'Part 3 ×1会話']]) { const b = h('button', { class: 'explain-btn' }, icon('spark'), name); b.onclick = () => aiMake(k, b, aiStatus); aiRow.append(b); }
    const aiSec = foldEl('ai', 'Claude に新しい問題を作ってもらう', '', h('p', { class: 'tnote left' }, 'いまのレベルと苦手分野に合わせて作ります。AI作成の問題はまれに答えが2つ成り立つなどの誤りがあるので、変だと思ったら疑ってください。'), aiRow, aiStatus);
    aiSec.hidden = true; root.append(aiSec);
    getSampler().then((x) => { if (x && aiSec.isConnected) aiSec.hidden = false; });

    // ロードマップ
    const rm = h('div', { class: 'roadmap' });
    PHASES.forEach((p, i) => rm.append(h('div', { class: 'ph' + (i === pi ? ' now' : i < pi ? ' past' : '') },
      h('div', { class: 'ph-h' }, h('b', {}, `${i + 1}. ${p.name}`), h('span', { class: 'num' }, `${phaseFrom(i)}→${p.to > 990 ? t.target : p.to}点`), h('small', {}, p.hours)),
      h('p', {}, p.focus))));
    root.append(foldEl('road', `${t.start}点から${t.target}点までの道のり`, '', rm, h('div', { class: 'honest' },
      h('b', {}, '正直なところ'),
      h('p', {}, '300点から900点は、よく言われる目安で合計1,300〜1,700時間（1日2時間で2年前後）。この数字自体の根拠は粗いけれど、桁は合っているはず。「今日の5分」は毎日続けるための入口で、それだけで届く量ではない。'),
      h('p', {}, 'このアプリで鍛えられるのは単語・文法・聞き取りの基礎体力まで。本番の音声（アメリカ・イギリス・カナダ・オーストラリアの発音）と2時間通しの集中力は、公式問題集を時間を計って解かないと身につかない。'),
      h('p', {}, '推定スコアは目安。2〜3か月に1回は本番を受けて、実際の点数をここに記録しよう。'))));
    root.append(h('div', { class: 'foot' }, '問題はすべてこのアプリのオリジナルです（本番の問題の転載ではありません）。'));
    app.append(bar, root);
  }

  function toeicSettings() {
    const t = TS();
    const bg = h('div', { class: 'sheet-bg', onclick: (e) => { if (e.target === bg) close(); } });
    const close = () => { bg.remove(); render(); };
    const seg = (vals, get, set, fmt = (v) => v) => { const s = h('div', { class: 'seg' }); vals.forEach((v) => { const b = h('button', { class: get() === v ? 'on' : '' }, fmt(v)); b.onclick = () => { set(v); [...s.children].forEach((x) => x.classList.toggle('on', x === b)); saveT(); }; s.append(b); }); return s; };
    const curIn = h('input', { class: 'tin num', type: 'number', min: '10', max: '990', step: '5', value: String(curScore()), 'aria-label': 'いまのスコア' });
    curIn.onchange = () => { const v = Math.round(+curIn.value / 5) * 5; if (v >= 10 && v <= 990) { TS().cur = v; saveT(); } };
    const exam = h('input', { class: 'tin', type: 'date', value: t.exam || '', 'aria-label': '受験日' });
    exam.onchange = () => { TS().exam = exam.value || null; saveT(); };
    const chk = t.check, redo = h('button', { class: 'chip tog', onclick: () => { bg.remove(); startCheck({ name: 'toeic' }); } }, chk && !chk.skip ? 'やり直す' : '受ける');
    const sheet = h('div', { class: 'sheet', role: 'dialog', 'aria-label': 'TOEIC の設定' },
      h('div', { class: 'srow' }, h('h3', {}, 'TOEIC の設定'), h('button', { class: 'icon-btn', 'aria-label': '閉じる', onclick: close }, icon('close'))),
      h('div', { class: 'srow' }, h('div', { class: 'sl' }, h('b', {}, 'いまのスコア'), h('small', {}, '今日のメニューの中身がこれで決まる')), curIn),
      h('div', { class: 'srow' }, h('div', { class: 'sl' }, h('b', {}, '目標'), h('small', {}, '')), seg([730, 800, 860, 900, 990], () => t.target, (v) => { TS().target = v; })),
      h('div', { class: 'srow' }, h('div', { class: 'sl' }, h('b', {}, '受験日'), h('small', {}, '残り日数を表示')), exam),
      h('div', { class: 'srow' }, h('div', { class: 'sl' }, h('b', {}, '1日の新しい単語'), h('small', {}, '1日の合計の上限。復習が残っている間は自動で減る')), seg([5, 10, 15, 20], () => t.newPerDay, (v) => { TS().newPerDay = v; })),
      h('div', { class: 'srow' }, h('div', { class: 'sl' }, h('b', {}, '実力チェック（3分）'), h('small', {}, chk && !chk.skip ? `いまは${chk.band}点レベルの単語から出している` : 'どのレベルの単語から始めるかを決める')), redo),
      h('div', { class: 'srow' }, h('div', { class: 'sl' }, h('b', {}, '音声の速さ'), h('small', {}, '1.0が普通。本番はやや速め')), seg([0.9, 1, 1.1, 1.25], () => t.rate, (v) => { TS().rate = v; }, (v) => v.toFixed(v === 1.25 ? 2 : 1))));
    bg.append(sheet); document.body.append(bg);
    document.onkeydown = (e) => { if (e.key === 'Escape') { e.preventDefault(); close(); } };
  }
  function scoreSheet() {
    const bg = h('div', { class: 'sheet-bg', onclick: (e) => { if (e.target === bg) close(); } });
    const close = () => { bg.remove(); render(); };
    const sIn = h('input', { class: 'tin num', type: 'number', min: '10', max: '990', step: '5', placeholder: '例 450', 'aria-label': '本番のスコア' });
    const dIn = h('input', { class: 'tin', type: 'date', value: today(), 'aria-label': '受験日' });
    const msg = h('small', { class: 'mmsg' });
    const ok = h('button', { class: 'cta' }, '記録する');
    ok.onclick = () => { const v = Math.round(+sIn.value / 5) * 5; if (!(v >= 10 && v <= 990)) { msg.textContent = '10〜990の数字を入れてください'; return; } const t = TS(); t.scores.push({ d: dIn.value || today(), at: nowMin(), kind: 'real', s: v }); t.scores.sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0)); t.cur = v; saveT(); close(); };
    bg.append(h('div', { class: 'sheet', role: 'dialog', 'aria-label': '本番のスコアを記録' },
      h('div', { class: 'srow' }, h('h3', {}, '本番のスコアを記録'), h('button', { class: 'icon-btn', 'aria-label': '閉じる', onclick: close }, icon('close'))),
      h('div', { class: 'srow' }, h('div', { class: 'sl' }, h('b', {}, '合計スコア')), sIn),
      h('div', { class: 'srow' }, h('div', { class: 'sl' }, h('b', {}, '受験日')), dIn), msg, ok));
    document.body.append(bg); setTimeout(() => sIn.focus(), 50);
    document.onkeydown = (e) => { if (e.key === 'Escape') { e.preventDefault(); close(); } };
  }
