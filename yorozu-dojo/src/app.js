/* よろず道場 — アプリ本体 */
(() => {
  'use strict';
  const COURSES = CONTENT.courses;
  const BY_ID = Object.fromEntries(COURSES.map((c) => [c.id, c]));
  const app = document.getElementById('app');

  // ---------- 小道具 ----------
  const rand = Math.random;
  const pick = (a) => a[Math.floor(rand() * a.length)];
  const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const sampleN = (a, n) => shuffle(a).slice(0, n);
  const dstr = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const today = () => dstr(new Date());
  const daysAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return dstr(d); };
  function h(tag, props, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k === 'style') el.style.cssText = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const kid of kids.flat(Infinity)) {
      if (kid == null || kid === false) continue;
      el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
    }
    return el;
  }
  const ICONS = {
    flame: '<path d="M12 2.5c.8 3.6-2.6 5.2-2.6 8.6a2.6 2.6 0 0 0 5.2 0c0-.9-.3-1.7-.8-2.5 2.3 1.2 4.2 3.8 4.2 6.6A6 6 0 0 1 6 15.2C6 9.6 11.2 7.4 12 2.5z" fill="currentColor"/>',
    bolt: '<path d="M13.5 2 5 13.5h6l-1 8.5 8.5-11.5h-6z" fill="currentColor"/>',
    back: '<path d="M15 5 8 12l7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
    close: '<path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
    speaker: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    gear: '<circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2.8v2.6M12 18.6v2.6M21.2 12h-2.6M5.4 12H2.8M18.5 5.5l-1.8 1.8M7.3 16.7l-1.8 1.8M18.5 18.5l-1.8-1.8M7.3 7.3 5.5 5.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
    x: '<path d="M7 7l10 10M17 7 7 17" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
    loop: '<path d="M6.5 9.5C4.5 9.5 3 11 3 12.5S4.5 15.5 6.5 15.5c3.5 0 7.5-6 11-6 2 0 3.5 1.5 3.5 3s-1.5 3-3.5 3c-3.5 0-7.5-6-11-6z" fill="none" stroke="currentColor" stroke-width="2.2"/>',
    review: '<path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
    play: '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>',
    spark: '<path d="M12 2.5l2.2 6.3 6.3 2.2-6.3 2.2L12 19.5l-2.2-6.3L3.5 11l6.3-2.2z" fill="currentColor"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4M8.5 21h7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  };
  const icon = (n, cls = '') => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'ico ' + cls); s.setAttribute('aria-hidden', 'true'); s.innerHTML = ICONS[n]; return s; };
  const ccolor = (cid) => `var(--c-${cid})`;
  const cdeep = (cid) => `var(--d-${cid})`;
  const cvars = (cid) => `--cc:${ccolor(cid)};--cd:${cdeep(cid)}`;

  // ---------- 進捗の保存 ----------
  const LS_KEY = 'yorozu-dojo-v1';
  const blank = () => ({ v: 1, xp: 0, daily: {}, streak: 0, best: 0, last: null, goal: 30, lessons: {}, mistakes: { en: [], mn: [], ch: [], mj: [], toeic: [] }, sound: true, reading: true, autoplay: true, updatedAt: 0 });
  function normalize(p) {
    const b = blank(); const o = Object.assign(b, p || {});
    o.mistakes = Object.assign(blank().mistakes, o.mistakes || {});
    o.daily = o.daily || {}; o.lessons = o.lessons || {};
    o.play = o.play || {}; o.stats = o.stats || {};
    o.srs = o.srs || {}; o.solved = o.solved || {}; o.paused = o.paused || {}; o.hide = o.hide || {};
    for (const list of Object.values(o.mistakes)) for (const m of list) if (m.e && m.e._q) m.k = exKey(m.e);
    return o;
  }
  function loadLocal() { try { const s = localStorage.getItem(LS_KEY); return s ? normalize(JSON.parse(s)) : null; } catch { return null; } }
  function saveLocal() { try { localStorage.setItem(LS_KEY, JSON.stringify(P)); } catch { /* 保存できない環境 */ } }
  let P = loadLocal() || normalize(null);
  const Sync = { ref: null, state: 'pending', writing: false, dirty: false, retried: false, timer: 0, seenAt: 0, pushedAt: 0 };
  let syncReady; const syncDone = new Promise((r) => { syncReady = r; }); // 最初の読み込みが済んだら（失敗でも）解決する
  const nowMin = () => Math.floor(Date.now() / 60000);
  const newRev = () => rand().toString(36).slice(2, 10);
  function setSync(state) { Sync.state = state; document.querySelectorAll('[data-sync]').forEach((el) => paintSync(el)); }
  function paintSync(el) {
    const m = { pending: ['', '保存先を確認中…'], cloud: ['ok', 'クラウドに保存済み（どの端末でも続きから）'], local: ['', 'この端末のブラウザに保存中'], slow: ['err', 'クラウドに接続できません。この端末に保存中'], error: ['err', 'クラウド保存に失敗。この端末には保存済み'], readonly: ['err', '閲覧専用のため、この端末にだけ保存中'] }[Sync.state] || ['', ''];
    el.className = 'sync ' + m[0]; el.textContent = m[1];
  }
  // クラウドに置く形。1件256KiBの上限に近づいたら、なくても困らないものから外す
  function forCloud() {
    const o = JSON.parse(JSON.stringify(P));
    if (new Blob([JSON.stringify(o)]).size > 230000) { o.paused = {}; for (const c of Object.keys(o.mistakes)) o.mistakes[c] = o.mistakes[c].slice(-12); }
    return o;
  }
  async function pushRemote() {
    clearTimeout(Sync.timer); Sync.timer = 0;
    if (!Sync.ref) return;
    if (Sync.writing) { Sync.dirty = true; return; }
    Sync.writing = true;
    try {
      do {
        Sync.dirty = false;
        // クラウドは「最後に書いた方が勝つ」ので、しばらく見ていなければ先に読んで、ほかの端末の分と合わせてから書く
        if (Date.now() - Sync.seenAt > 30000) await pullRemote();
        await Sync.ref.set(forCloud()); Sync.seenAt = Sync.pushedAt = Date.now(); Sync.retried = false;
      } while (Sync.dirty);
      setSync('cloud');
    } catch (e) {
      const c = e && e.code;
      if (c === 'invalid_argument') { Sync.ref = null; setSync('readonly'); }
      else if (c === 'unavailable' && !Sync.retried) { Sync.retried = true; setTimeout(() => { Sync.writing = false; pushRemote(); }, 1200 + rand() * 1500); return; }
      else { setSync('error'); if (c === 'resource_exhausted' && !Sync.timer) Sync.timer = setTimeout(pushRemote, 30000); }
    }
    Sync.writing = false;
  }
  // soon：1問ごとの保存。端末にはすぐ書き、クラウドへは数秒ぶんまとめて送る
  function save(soon) {
    P.updatedAt = Date.now(); P.rev = newRev(); saveLocal();
    if (!Sync.ref) return;
    if (!soon) pushRemote();
    else if (!Sync.timer) Sync.timer = setTimeout(pushRemote, Date.now() - Sync.pushedAt > 20000 ? 800 : 8000);
  }
  const SETTINGS = ['goal', 'sound', 'reading', 'autoplay', 'hide', 'mnName', 'mnCyr', 'mnNameAsked', 'mj3d', 'board3d', 'mjEn'];
  function saveSet() { P.setAt = Date.now(); save(); }
  const stable = (o) => JSON.stringify(o, (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map((x) => [x, v[x]])) : v));
  const bare = (o) => { const c = Object.assign({}, o); delete c.rev; delete c.updatedAt; return stable(c); };
  const quietView = () => ['home', 'toeic', 'course'].includes(view.name) && !document.querySelector('.sheet-bg');
  // ほかの端末の記録を取り込む。クラウドに無いものが手元にあれば true
  function takeRemote(remote) {
    if (remote.rev && remote.rev === P.rev) return false;
    const m = mergeProgress(P, remote); const toLocal = bare(m) !== bare(P), toCloud = bare(m) !== bare(remote);
    m.rev = toCloud ? newRev() : remote.rev; P = m; saveLocal();
    if (toLocal && quietView()) render();
    return toCloud;
  }
  async function pullRemote() {
    const snap = await Sync.ref.get(); Sync.seenAt = Date.now();
    return snap.exists ? takeRemote(normalize(JSON.parse(JSON.stringify(snap.data())))) : !!P.updatedAt;
  }
  const hashOf = (t) => { let x = 5381; for (let i = 0; i < t.length; i++) x = ((x * 33) ^ t.charCodeAt(i)) >>> 0; return x.toString(36); };
  // 2つの端末の進捗を合わせる。どちらかで進んだものは残し、両方にあるものは「最後に触った方」を採る
  function mergeProgress(a, b) {
    const ta = a.updatedAt || 0, tb = b.updatedAt || 0; const copy = (p) => normalize(JSON.parse(JSON.stringify(p)));
    if ((a.resetAt || 0) > (b.resetAt || 0) && tb < a.resetAt) return copy(a); // リセットより前の記録は混ぜない
    if ((b.resetAt || 0) > (a.resetAt || 0) && ta < b.resetAt) return copy(b);
    const newer = ta > tb || (ta === tb && String(a.rev || '') >= String(b.rev || '')) ? a : b;
    const o = copy(newer), x = copy(newer === a ? b : a);
    if ((x.setAt || 0) > (o.setAt || 0)) { for (const k of SETTINGS) { if (x[k] === undefined) delete o[k]; else o[k] = x[k]; } o.setAt = x.setAt; }
    o.xp = Math.max(o.xp || 0, x.xp || 0);
    for (const [d, v] of Object.entries(x.daily)) o.daily[d] = Math.max(o.daily[d] || 0, v);
    for (const [k, v] of Object.entries(x.lessons)) { const m = o.lessons[k] || { n: 0, best: 0 }; o.lessons[k] = { n: Math.max(m.n, v.n || 0), best: Math.max(m.best || 0, v.best || 0) }; }
    for (const [k, v] of Object.entries(x.srs)) { const m = o.srs[k]; if (!m || srsAt(v) > srsAt(m) || (srsAt(v) === srsAt(m) && v[1] < m[1])) o.srs[k] = v; }
    for (const [cid, list] of Object.entries(x.solved)) { const m = o.solved[cid] || (o.solved[cid] = {}); for (const [k, at] of Object.entries(list)) m[k] = Math.max(m[k] || 0, at); }
    for (const cid of Object.keys(o.mistakes)) {
      const by = new Map(); for (const m of [...(x.mistakes[cid] || []), ...o.mistakes[cid]]) { const p = by.get(m.k); by.set(m.k, p ? Object.assign({}, m, { n: Math.max(m.n, p.n), at: Math.max(m.at || 0, p.at || 0) }) : m); }
      const sv = o.solved[cid] || {}; // 克服した問題は、もう片方の古い記録から復活させない
      o.mistakes[cid] = [...by.values()].filter((m) => !(sv[hashOf(m.k)] >= (m.at || 0))).sort((p, q) => (p.at || 0) - (q.at || 0) || (p.k < q.k ? -1 : 1)).slice(-40);
    }
    if ((x.last || '') > (o.last || '')) { o.last = x.last; o.streak = x.streak; } else if (x.last === o.last) o.streak = Math.max(o.streak || 0, x.streak || 0);
    if (o.last) { let run = 0; const d = new Date(o.last + 'T12:00:00'); while (o.daily[dstr(d)]) { run++; d.setDate(d.getDate() - 1); } o.streak = Math.max(o.streak || 0, run); } // 端末を替えながら毎日やった分もつなぐ
    o.best = Math.max(o.best || 0, x.best || 0, o.streak || 0);
    for (const [k, v] of Object.entries(x.paused)) { const m = o.paused[k]; if (v && (!m || v.at > m.at)) o.paused[k] = v; }
    o.playAt = o.playAt || {}; for (const k of ['chess', 'mj']) { const at = (x.playAt || {})[k] || 0; if (at > (o.playAt[k] || 0)) { o.playAt[k] = at; o.play[k] = x.play[k] || null; } }
    const sa = o.stats, sb = x.stats;
    if (sa.chess || sb.chess) { const r = {}; for (const lv of ['1', '2', '3', '4', '5']) { const p = (sa.chess || {})[lv] || {}, q = (sb.chess || {})[lv] || {}; r[lv] = { w: Math.max(p.w || 0, q.w || 0), d: Math.max(p.d || 0, q.d || 0), l: Math.max(p.l || 0, q.l || 0) }; } o.stats.chess = r; }
    if (sa.mj || sb.mj) { const p = sa.mj || { games: 0 }, q = sb.mj || { games: 0 }; o.stats.mj = (p.games || 0) >= (q.games || 0) ? p : q; }
    if (o.toeic || x.toeic) o.toeic = mergeToeic(o.toeic, x.toeic);
    o.updatedAt = Math.max(ta, tb); o.resetAt = Math.max(a.resetAt || 0, b.resetAt || 0) || undefined;
    return JSON.parse(JSON.stringify(o));
  }
  // ---------- Claude に解説してもらう ----------
  let samplerP = null;
  const getSampler = () => { if (!samplerP) samplerP = window.claude && window.claude.use ? window.claude.use('sample').catch(() => null) : Promise.resolve(null); return samplerP; };
  const EXPL = new Map();
  // key：同じ質問を2度聞かない。build：質問文を作る（async 可）
  function explainEl(key, label, build) {
    const box = h('div', { class: 'explain' });
    const out = h('div', { class: 'explain-out', 'aria-live': 'polite' });
    const clean = (t) => t.replace(/\*\*/g, '').replace(/^#+\s*/gm, '').trim();
    if (EXPL.has(key)) { out.textContent = EXPL.get(key); box.append(out); return box; }
    const btn = h('button', { class: 'explain-btn' }, icon('spark'), label);
    btn.onclick = async () => {
      btn.disabled = true; out.textContent = 'Claude が考え中…'; box.append(out);
      const s = await getSampler();
      if (!s) { out.textContent = 'この環境では Claude の解説が使えません（claude.ai で開いたときに使えます）。'; btn.remove(); return; }
      try {
        const prompt = await build();
        const r = await s(prompt, { modelTier: 'default', onText: ({ text }) => { out.textContent = clean(text); } });
        const t = clean(r.text || out.textContent); out.textContent = t; EXPL.set(key, t); btn.remove();
      } catch (e) {
        const c = e && e.code;
        out.textContent = c === 'not_granted' ? '解説の利用が許可されていません。アーティファクトの「権限」メニューで許可するとつかえます。' : c === 'rate_limited' ? '混み合っています。少し待ってからもう一度押してください。' : c === 'cancelled' ? '' : '解説を作れませんでした。もう一度押してください。';
        btn.disabled = false;
      }
    };
    box.append(btn);
    return box;
  }
  async function initSync(tries = 0) {
    try {
      if (!window.claude || !window.claude.use) { setSync('local'); syncReady(); return; }
      const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
      const id = db && user ? await user.id() : null;
      if (!id) { setSync('local'); syncReady(); return; }
      const ref = db.doc('data/users/' + id + '/progress');
      const slow = setTimeout(() => setSync('slow'), 10000);
      const snap = await ref.get().finally(() => clearTimeout(slow));
      Sync.ref = ref; Sync.seenAt = Date.now();
      const more = snap.exists ? takeRemote(normalize(JSON.parse(JSON.stringify(snap.data())))) : !!P.updatedAt;
      if (more) pushRemote(); else setSync('cloud');
      syncReady();
    } catch { setSync('local'); syncReady(); if (tries < 2) setTimeout(() => initSync(tries + 1), tries ? 20000 : 3000); }
  }
  // 画面を離れるときに未送信ぶんを送り、戻ってきたらほかの端末の分を取り込む
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { if (Sync.timer) pushRemote(); }
    else if (Sync.ref && !Sync.writing && Date.now() - Sync.seenAt > 60000) pullRemote().then((more) => { if (more) save(true); }).catch(() => { /* 次の保存でもう一度合わせる */ });
  });
  window.addEventListener('pagehide', () => { if (Sync.timer) pushRemote(); });

  /*__CLIPS__*/

  // ---------- 音 ----------
  // 英語は 録音 → Claude の声 → 端末の声 の順にためす。録音がないのは、Claude に作らせた問題とモンゴル語だけ
  const Speech = { tts: null, web: false, off: false, mn: false, mnWeb: null, mnAlt: null, dict: null, noSpeak: false, turn: 0 };
  const liveVoice = () => !Speech.off && (!!Speech.tts || Speech.web);
  const canSpeak = (lang = 'en') => (lang === 'mn' ? !Speech.off && (Speech.mn || !!Speech.mnWeb || !!Speech.mnAlt) : Clips.ok || liveVoice());
  const canSay = (lines) => clipHas(lines) || liveVoice(); // この文を鳴らせるか
  // モンゴル語の声がない端末では、いちばん近いロシア語の声で代わりに読む（ロシア語にない ө・ү は о・у に置きかえる）
  const mnByRussian = () => !Speech.mn && !Speech.mnWeb && !!Speech.mnAlt;
  // 画面を離れたら・次の問題に進んだら、読み上げを止める
  function stopSpeech() {
    clipStop(); Speech.turn++;
    if (Speech.web) { try { speechSynthesis.cancel(); } catch { /* なし */ } }
    if (Speech.tts && Speech.tts.stop) { try { Promise.resolve(Speech.tts.stop()).catch(() => {}); } catch { /* なし */ } }
    document.querySelectorAll('.tplay.on').forEach((b) => b.dispatchEvent(new Event('halt')));
  }
  // 少し待ってから読む。その間に画面が変わっていたら読まない
  const later = (el, fn, ms = 250) => setTimeout(() => { if (el.isConnected) fn(); }, ms);
  async function initSpeech() {
    Speech.web = 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
    const findMn = () => { try { const vs = speechSynthesis.getVoices(); Speech.mnWeb = vs.find((v) => /^mn/i.test(v.lang)) || null; Speech.mnAlt = vs.find((v) => /^ru/i.test(v.lang)) || null; } catch { /* なし */ } };
    if (Speech.web) { findMn(); try { speechSynthesis.addEventListener('voiceschanged', findMn); } catch { /* なし */ } }
    if (!window.claude || !window.claude.use) return;
    try {
      Speech.tts = await window.claude.use('tts');
      if (Speech.tts && Speech.tts.languages) { const ls = await Speech.tts.languages().catch(() => []); Speech.mn = (ls || []).some((l) => /^mn/i.test(l)); }
    } catch { Speech.tts = null; }
    try { Speech.dict = await window.claude.use('dictation'); } catch { Speech.dict = null; }
  }
  function webSpeak(text, slow, lang = 'en') {
    if (!Speech.web) return;
    try {
      const u = new SpeechSynthesisUtterance(text); u.rate = slow ? 0.7 : 0.95;
      if (lang === 'mn') {
        const v = Speech.mnWeb || Speech.mnAlt; if (!v) return; u.lang = v.lang; u.voice = v;
        if (!Speech.mnWeb) u.text = text.replace(/ө/g, 'о').replace(/Ө/g, 'О').replace(/ү/g, 'у').replace(/Ү/g, 'У');
      }
      else {
        u.lang = 'en-US';
        const v = speechSynthesis.getVoices().find((x) => /^en(-|_)US/i.test(x.lang)) || speechSynthesis.getVoices().find((x) => /^en/i.test(x.lang));
        if (v) u.voice = v;
      }
      speechSynthesis.cancel(); speechSynthesis.speak(u);
    } catch { /* 無音 */ }
  }
  // 鳴らせなかったときは、黙っていないで理由を短く出す
  function noSound() {
    document.querySelectorAll('.toast').forEach((x) => x.remove());
    const t = h('div', { class: 'toast', role: 'status' }, Clips.why.startsWith('読み込み') ? '音を読み込めませんでした。電波を確かめて、もう一度押してください。' : `音を鳴らせませんでした（${Clips.why}）。`);
    document.body.append(t); setTimeout(() => t.remove(), 4000);
  }
  function speak(text, slow = false, lang = 'en') {
    if (lang === 'en' && clipHas([{ text }])) { clipPlay([{ text }], slow ? 0.75 : 1).then((r) => { if (r === null) { if (liveVoice()) liveSpeak(text, slow, lang); else noSound(); } }); return; }
    clipStop(); liveSpeak(text, slow, lang);
  }
  function liveSpeak(text, slow, lang) {
    if (Speech.off) return;
    if (lang === 'mn' && !Speech.mn) { webSpeak(text, slow, 'mn'); return; }
    if (Speech.tts) {
      Speech.tts.speak(text, { language: lang, rate: slow ? 0.75 : 1 }).catch((e) => {
        const c = e && e.code;
        if (c === 'not_granted') { Speech.off = true; if (!canSpeak()) document.querySelectorAll('.say, .listen-big').forEach((b) => { b.hidden = true; }); }
        else if (c === 'rate_limited' || c === 'unavailable' || c === 'upstream_error') webSpeak(text, slow, lang);
      });
      return;
    }
    webSpeak(text, slow, lang);
  }
  // ---------- 忘却曲線（SRS） ----------
  const dayNo = () => { const d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5); };
  // 記録は [箱, 次に出す日, 最後に答えた時刻（分）, 印]。印 'k' は「もう知ってる」と言っただけで、まだ確かめていない語
  const SRS_INT = [0, 1, 4, 12, 35, 90, 180];
  const SRS_OLD = [0, 1, 3, 7, 14, 30, 60]; // 時刻のない古い記録から、最後に答えた日を逆算するため
  const LEARNED = 4; // 箱4＝12日あけても正解できた
  const srsAt = (v) => v[2] || (v[1] - (v[0] ? SRS_OLD[v[0]] : 1)) * 1440;
  function srsTouch(key, ok) {
    const r = P.srs[key], t = dayNo();
    if (ok && r && r[1] > t) return; // 期限の前に正解しても間隔は伸ばさない（同じ日に何度やっても「覚えた」にはならない）
    const box = ok ? Math.min(6, (r ? r[0] : 0) + 1) : 0;
    P.srs[key] = [box, t + (ok ? SRS_INT[box] : 1), nowMin()];
  }
  const srsKnown = (key) => { P.srs[key] = [LEARNED, dayNo() + SRS_INT[LEARNED], nowMin(), 'k']; };
  // 期限が来たもの。忘れかけの度合い（遅れ ÷ 間隔）が大きい順
  function srsDue(...cids) {
    const t = dayNo(), ps = cids.map((c) => c + '.'); const late = (v) => (t - v[1] + 1) / Math.max(1, SRS_INT[v[0]]);
    return Object.entries(P.srs).filter(([k, v]) => v[1] <= t && ps.some((p) => k.startsWith(p))).sort((a, b) => late(b[1]) - late(a[1]) || a[1][1] - b[1][1]).map(([k]) => k);
  }
  function srsCount(cid) { return Object.keys(P.srs || {}).filter((k) => k.startsWith(cid + '.')).length; }
  let actx = null;
  function sfx(kind) {
    if (!P.sound) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const t0 = actx.currentTime;
      if (kind === 'tile' || kind === 'piece') {
        if (kind === 'tile') { // 牌が卓に当たる重み：低い胴鳴りと、牌そのものの硬い響きを重ねる
          for (const [f, f2, v, dur] of [[210, 120, 0.5, 0.13], [560, 430, 0.26, 0.07], [1250, 1100, 0.09, 0.035]]) {
            const o = actx.createOscillator(), g = actx.createGain(); o.type = 'sine';
            o.frequency.setValueAtTime(f, t0); o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
            g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(v, t0 + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
            o.connect(g); g.connect(actx.destination); o.start(t0); o.stop(t0 + dur + 0.02);
          }
        }
        const len = 0.06; const buf = actx.createBuffer(1, Math.floor(actx.sampleRate * len), actx.sampleRate); const d = buf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, kind === 'tile' ? 6 : 4);
        const src = actx.createBufferSource(); src.buffer = buf; const bp = actx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = kind === 'tile' ? 1500 : 900; bp.Q.value = 1.2;
        const gn = actx.createGain(); gn.gain.value = kind === 'tile' ? 0.5 : 0.7; src.connect(bp); bp.connect(gn); gn.connect(actx.destination); src.start(t0);
        return;
      }
      const notes = kind === 'good' ? [[659, 0], [988, 0.08]] : kind === 'bad' ? [[196, 0], [165, 0.12]] : [[523, 0], [659, 0.1], [784, 0.2], [1047, 0.3]];
      for (const [f, dt] of notes) {
        const o = actx.createOscillator(); const g = actx.createGain();
        o.type = kind === 'bad' ? 'triangle' : 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t0 + dt); g.gain.exponentialRampToValueAtTime(0.16, t0 + dt + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dt + 0.22);
        o.connect(g); g.connect(actx.destination); o.start(t0 + dt); o.stop(t0 + dt + 0.25);
      }
    } catch { /* 音なし */ }
  }

  // ---------- チェスライブラリ ----------
  let chessPromise = null;
  function ensureChess() {
    if (window.Chess) return Promise.resolve(true);
    if (chessPromise) return chessPromise;
    const load = (src) => new Promise((res) => { const s = document.createElement('script'); s.src = src; s.onload = () => res(!!window.Chess); s.onerror = () => res(false); document.head.append(s); });
    chessPromise = load('https://cdnjs.cloudflare.com/ajax/libs/chess.js/0.10.3/chess.min.js')
      .then((ok) => ok || load('https://cdn.jsdelivr.net/npm/chess.js@0.10.3/chess.js'))
      .then((ok) => { if (!ok) chessPromise = null; return ok; });
    return chessPromise;
  }

  // ---------- コース構造 ----------
  function lessonsOf(course, unit) {
    if (unit.lessons) return unit.lessons;
    if (!unit._ls) unit._ls = deriveLessons(unit);
    return unit._ls;
  }
  function deriveLessons(unit) {
    if (unit.curated) { const n = unit.curated.length; const half = Math.ceil(n / 2); return [{ id: 'l1', name: '前半', cur: [0, half] }, { id: 'l2', name: '後半', cur: [half, n] }]; }
    const n = unit.items.length; const half = Math.ceil(n / 2);
    return [{ id: 'l1', name: 'はじめて', lv: 1, range: [0, half] }, { id: 'l2', name: 'つづき', lv: 2, range: [half, n] }, { id: 'l3', name: '仕上げ', lv: 3, range: [0, n] }];
  }
  const keyOf = (c, u, l) => `${c.id}.${u.id}.${l.id}`;
  const timesDone = (k) => (P.lessons[k] && P.lessons[k].n) || 0;
  function courseStats(course) {
    let total = 0, done = 0;
    for (const u of course.units) for (const l of lessonsOf(course, u)) { total++; if (timesDone(keyOf(course, u, l))) done++; }
    return { total, done };
  }
  function nextLesson(course) {
    for (const u of course.units) for (const l of lessonsOf(course, u)) if (!timesDone(keyOf(course, u, l))) return { u, l };
    return null;
  }
  function streakNow() { return (P.last === today() || P.last === daysAgo(1)) ? P.streak : 0; }

  // ---------- 問題づくり ----------
  // mc の choices は「正解が先頭」の文字列 or {text, cls, tile} で書かれている → シャッフルして a を付ける
  function mcFrom(base, correct, wrongs) {
    const all = shuffle([correct, ...wrongs]);
    return Object.assign({ t: 'mc' }, base, { choices: all, a: all.indexOf(correct) });
  }
  function normCurated(e) {
    if (e.t === 'mc') {
      const ch = e.choices.map((c) => (typeof c === 'string' ? { text: c } : c));
      return mcFrom(e, ch[0], ch.slice(1));
    }
    return Object.assign({}, e);
  }
  const distract = (pool, item, f, n = 3) => sampleN(pool.filter((o) => o !== item && o[f] !== item[f]).filter((o, i, arr) => arr.findIndex((x) => x[f] === o[f]) === i), n);
  const tokens = (s) => s.split(/\s+/).map((w) => w.replace(/^[¿¡"“]+|[.,!?;:"”]+$/g, '')).filter(Boolean);

  function langItems(course, unit) {
    const f = unit.tpl ? fillName : (x) => x; // 物語の章は {name}・{cyr} を名前に置きかえる
    return unit.items.map((it, i) => ({ id: unit.id + '.' + i, t: f(it[0]), ja: f(it[1]), rom: it[2] || '', kana: f(it[3] || ''), note: it[4] || '' }));
  }
  function readingOf(o) { return o.rom ? (o.kana ? `${o.rom} ／ ${o.kana}` : o.rom) : ''; }

  function makeLangEx(course, unit, all, o, type) {
    const isEn = course.id === 'en';
    const tcls = isEn ? 'en' : 'cyr';
    const target = (x) => ({ text: x.t, cls: tcls });
    const ja = (x) => ({ text: x.ja });
    if (unit.letters) {
      const lex = o.t + ' ＝ ' + o.ja + (o.note ? '。' + o.note : '');
      if (type === 's2l') return mcFrom({ q: 'この音の文字は？', main: o.ja, ex: lex }, { text: o.t, cls: 'cyr big' }, distract(all, o, 't').map((x) => ({ text: x.t, cls: 'cyr big' })));
      return mcFrom({ q: 'この文字の音は？', main: o.t, mainCls: 'big', ex: lex }, ja(o), distract(all, o, 'ja').map(ja));
    }
    if (type === 'spell' && !isEn && !/\s/.test(o.t) && [...o.t].length <= 9) {
      const a = o.t.replace(/[.?!,]/g, ''), chars = [...a]; // 句読点は並べさせない
      const pool = 'абвгдеёжзийклмноөпрстуүфхцчшыьэюя'.split('').filter((c) => !chars.includes(c.toLowerCase()) && !chars.includes(c));
      return { t: 'spell', q: 'キリル文字でつづろう', main: o.ja, reading: o.rom, cls: 'cyr', words: shuffle([...chars, ...sampleN(pool, 2)]), a, ex: `${o.t}（${o.rom}）＝ ${o.ja}` };
    }
    if (type === 'spell') type = unit.reading ? 'w2r' : 'j2t';
    if (unit.reading) {
      if (type === 'w2j') return mcFrom({ q: 'この単語の意味は？', main: o.t, mainCls: 'cyr', ex: `${o.t}（${o.rom}）＝ ${o.ja}` }, ja(o), distract(all, o, 'ja').map(ja));
      return mcFrom({ q: 'なんと読む？', main: o.t, mainCls: 'cyr', ex: `${o.t}（${o.rom}）＝ ${o.ja}` }, { text: o.rom }, distract(all, o, 'rom').map((x) => ({ text: x.rom })));
    }
    const words = tokens(o.t);
    if (type === 'order' && words.length < 3) type = 'j2t';
    if (type === 'type' && (!isEn || words.length > 6)) type = 'j2t';
    if (type === 'listen' && !isEn) type = 't2j';
    const exText = (readingOf(o) ? `${o.t}（${readingOf(o)}）＝ ${o.ja}` : `${o.t} ＝ ${o.ja}`) + (o.note ? `。${o.note}` : '');
    const lang = isEn ? 'en' : 'mn'; const voice = canSpeak(lang) ? o.t : null;
    if (type === 'speak' && isEn && words.length <= 10) return { t: 'speak', q: '声に出して読んでみよう', main: o.t, ja: o.ja, a: o.t, ex: exText, lang };
    if (type === 'speak') type = 'j2t';
    if (type === 't2j') return mcFrom({ q: 'どういう意味？', main: o.t, mainCls: tcls, reading: readingOf(o), audio: voice, lang, ex: exText }, ja(o), distract(all, o, 'ja').map(ja));
    if (type === 'j2t') return mcFrom({ q: isEn ? '英語で言うと？' : 'モンゴル語で言うと？', main: o.ja, ex: exText, sayAfter: voice, lang }, target(o), distract(all, o, 't').map(target));
    if (type === 'listen') return mcFrom({ q: '聞こえた英語は？', listen: o.t, ex: exText }, target(o), distract(all, o, 't').map(target));
    if (type === 'order') {
      const lower = new Set(words.map((w) => w.toLowerCase()));
      const extra = sampleN([...new Set(all.filter((x) => x !== o).flatMap((x) => tokens(x.t)))].filter((w) => !lower.has(w.toLowerCase())), 2);
      return { t: 'order', q: '並べかえて文を作ろう', main: o.ja, cls: tcls, words: shuffle([...words, ...extra]), a: words.join(' '), ex: exText, sayAfter: voice, lang };
    }
    if (type === 'type') return { t: 'type', q: '英語で書いてみよう', main: o.ja, a: o.t, ex: exText, sayAfter: o.t };
    return null;
  }
  const withItem = (e, course, o) => (e ? Object.assign(e, { _item: `${course.id}.${o.id}` }) : e);
  function pairsEx(course, unit, items) {
    const isEn = course.id === 'en';
    const rightOf = (o) => (unit.letters || unit.reading ? o.rom : o.ja);
    const set = sampleN(items, Math.min(5, items.length));
    return { t: 'pairs', q: 'ペアをそろえよう', cls: isEn ? 'en' : 'cyr', pairs: set.map((o) => [o.t, rightOf(o)]) };
  }
  const LEVEL_TYPES = {
    en: { 1: ['t2j', 'j2t', 'listen'], 2: ['j2t', 'order', 'listen', 't2j', 'speak'], 3: ['order', 'type', 'listen', 'j2t', 'speak'] },
    mn: { 1: ['t2j', 'j2t', 'spell'], 2: ['j2t', 'order', 't2j', 'spell'], 3: ['order', 'j2t', 'spell', 't2j'] },
  };
  function langLesson(course, unit, lesson) {
    const all = langItems(course, unit);
    let items = all.slice(lesson.range[0], lesson.range[1]);
    if (lesson.lv === 3) items = sampleN(items, Math.min(8, items.length)); else items = shuffle(items);
    let types;
    if (unit.letters) types = lesson.lv === 1 ? ['l2s'] : ['l2s', 's2l'];
    else if (unit.reading) types = lesson.lv === 1 ? ['w2r', 'w2j'] : ['w2r', 'w2j', 'spell'];
    else types = LEVEL_TYPES[course.id][lesson.lv];
    if (!canSpeak()) types = types.filter((t) => t !== 'listen');
    if (!Speech.dict || Speech.noSpeak) types = types.filter((t) => t !== 'speak');
    let tq = shuffle(types);
    const exs = items.map((o, i) => { if (i % tq.length === 0 && i) tq = shuffle(types); return withItem(makeLangEx(course, unit, all, o, tq[i % tq.length]), course, o); }).filter(Boolean);
    if (lesson.lv !== 3) {
      const extra = sampleN(items, 2).map((o) => withItem(makeLangEx(course, unit, all, o, unit.letters ? 's2l' : unit.reading ? 'w2j' : 'j2t'), course, o));
      exs.push(...extra);
    }
    const pairPool = items.length >= 4 ? items : all;
    exs.splice(Math.min(3, exs.length), 0, pairsEx(course, unit, pairPool));
    return exs;
  }

  // 麻雀ドリル
  const mjRand = () => rand();
  function tileNameEx() {
    const i = Math.floor(rand() * 34); const c = MJ.code(i);
    const same = [];
    if (i >= 27) { for (let z = 27; z < 34; z++) if (z !== i) same.push(z); }
    else { const s = Math.floor(i / 9) * 9; for (let k = 0; k < 9; k++) if (s + k !== i) same.push(s + k); }
    const wr = sampleN(same, 3);
    if (rand() < 0.5) return mcFrom({ q: 'この牌の読み方は？', tiles: c, ex: `${MJ.name(i)}＝${MJ.yomi(i)}` }, { text: MJ.yomi(i) }, wr.map((w) => ({ text: MJ.yomi(w) })));
    return mcFrom({ q: `「${MJ.yomi(i)}」はどれ？`, main: MJ.yomi(i), grid: true, ex: `${MJ.name(i)}＝${MJ.yomi(i)}` }, { tile: c }, wr.map((w) => ({ tile: MJ.code(w) })));
  }
  function agariEx() {
    const full = MJ.randomComplete(mjRand, { suits: sampleN(['m', 'p', 's'], 2).join(''), seqRate: 0.7 });
    if (rand() < 0.5) {
      const a = MJ.agari(MJ.counts(full));
      return mcFrom({ q: 'この14枚はアガリ形？', tiles: MJ.toStr(full), ex: 'アガリ：' + MJ.describe(a) }, { text: 'アガリ形' }, [{ text: 'アガリ形ではない' }]);
    }
    for (let k = 0; k < 50; k++) {
      const h2 = [...full]; const at = Math.floor(rand() * 14);
      const c = MJ.counts(h2); const cand = []; for (let t = 0; t < 34; t++) if (c[t] < 4 && MJ.code(t) !== h2[at]) cand.push(t);
      h2[at] = MJ.code(pick(cand));
      if (!MJ.agari(MJ.counts(h2))) {
        const ds = MJ.discards(h2);
        const hint = ds.length ? `${MJ.name(ds[0].tile)}を外すとテンパイ（${ds[0].waits.map((t) => MJ.name(t)).join('・')}待ち）。` : '';
        return mcFrom({ q: 'この14枚はアガリ形？', tiles: MJ.toStr(h2), ex: '4面子1雀頭に分けられない。' + hint }, { text: 'アガリ形ではない' }, [{ text: 'アガリ形' }]);
      }
    }
    return agariEx();
  }
  function waitsEx(chin) {
    const opts = chin ? { suits: pick(['m', 'p', 's']), honors: false, seqRate: 0.75 } : { suits: sampleN(['m', 'p', 's'], 2).join(''), seqRate: 0.65 };
    const full = MJ.randomComplete(mjRand, opts);
    const at = Math.floor(rand() * 14); const h13 = full.filter((_, i) => i !== at);
    return { t: 'waits', q: chin ? '待ちを全部選ぼう（清一色）' : '何待ち？ 待ちを全部選ぼう', hand: MJ.toStr(h13) };
  }
  function discardEx() {
    for (let k = 0; k < 60; k++) {
      const full = MJ.randomComplete(mjRand, { suits: sampleN(['m', 'p', 's'], 2).join(''), seqRate: 0.7 });
      const h2 = [...full]; const at = Math.floor(rand() * 14);
      const c = MJ.counts(h2); const cand = []; for (let t = 0; t < 34; t++) if (c[t] < 4 && MJ.code(t) !== h2[at]) cand.push(t);
      h2[at] = MJ.code(pick(cand));
      if (MJ.agari(MJ.counts(h2))) continue;
      const ds = MJ.discards(h2); if (!ds.length) continue;
      return { t: 'discard', q: 'テンパイに取って、待ち枚数が一番多くなる牌を切ろう', hand: MJ.toStr(h2) };
    }
    return { t: 'discard', q: 'テンパイに取って、待ち枚数が一番多くなる牌を切ろう', hand: '123m456p789s2345s1z' };
  }
  function scoreEx() {
    const cases = [[30, 1], [30, 2], [30, 3], [30, 4], [40, 1], [40, 2], [40, 3], [25, 2], [25, 3], [25, 4], [50, 2], [30, 5], [40, 6], [30, 7], [30, 8], [30, 11]];
    const [fu, han] = pick(cases); const dealer = rand() < 0.35;
    const r = MJ.score(fu, han, dealer);
    const cand = new Set();
    for (const [f2, h2, d2] of [[fu, han + 1, dealer], [fu, Math.max(1, han - 1), dealer], [fu, han, !dealer], [fu + 10, han, dealer], [Math.max(20, fu - 10), han, dealer], [fu, han + 2, dealer]]) {
      const v = MJ.score(f2, h2, d2).pts; if (v !== r.pts) cand.add(v);
    }
    const wrongs = sampleN([...cand], 3).map((v) => ({ text: v.toLocaleString('ja-JP') + '点' }));
    const who = dealer ? '親' : '子';
    const label = han >= 5 ? `${han}翻` : `${fu}符${han}翻`;
    let ex;
    if (r.name && han >= 5) ex = `${han}翻は${r.name}。${who}は${r.pts.toLocaleString('ja-JP')}点。`;
    else {
      const b = fu * 2 ** (han + 2); const raw = b * (dealer ? 6 : 4);
      ex = r.name ? `基本点 ${fu}×2^${han + 2}＝${b} は2000を超えるので満貫。${who}は${r.pts.toLocaleString('ja-JP')}点。`
        : `基本点 ${fu}×2^${han + 2}＝${b}、×${dealer ? 6 : 4}＝${raw} → 100点単位に切り上げて${r.pts.toLocaleString('ja-JP')}点。`;
      if (r.pts === 7700 || r.pts === 11600) ex += '（切り上げ満貫ルールなら満貫扱い）';
    }
    return mcFrom({ q: `${who}が ${label} でロン。何点？`, tag: '点数ドリル', ex }, { text: r.pts.toLocaleString('ja-JP') + '点' }, wrongs);
  }
  function safeEx() {
    const types = Array.from({ length: 34 }, (_, i) => i);
    for (let k = 0; k < 80; k++) {
      const river = sampleN(types, 6 + Math.floor(rand() * 4)); const rs = new Set(river);
      const suji = (t) => { if (t >= 27 || rs.has(t)) return false; const n = t % 9, b = t - n; return (n >= 3 ? rs.has(b + n - 3) : true) && (n <= 5 ? rs.has(b + n + 3) : true); };
      const mode = rand() < 0.5 ? 'genbutsu' : 'suji';
      let answer;
      if (mode === 'genbutsu') answer = pick(river.filter((t) => t < 27) .concat(river.filter((t) => t >= 27)));
      else { const c = types.filter(suji); if (!c.length) continue; answer = pick(c); }
      const others = types.filter((t) => t < 27 && !rs.has(t) && !suji(t) && t !== answer);
      if (others.length < 13) continue;
      const hand = [...sampleN(others, 13), answer].sort((a, b) => a - b);
      let ex;
      if (mode === 'genbutsu') ex = `${MJ.name(answer)}は現物（リーチした人が自分で捨てている牌）。フリテンになるので絶対にロンされない。`;
      else { const n = answer % 9, b = answer - n; const via = [n >= 3 ? b + n - 3 : null, n <= 5 ? b + n + 3 : null].filter((x) => x != null).map((x) => MJ.name(x)); ex = `${MJ.name(answer)}は筋（${via.join('と')}が捨てられている）。両面待ちには当たらない。ほかの牌は両面に当たりうる。`; }
      return { t: 'pick', q: mode === 'genbutsu' ? '対面がリーチ。一番安全な牌を切ろう' : '対面がリーチ。現物がない！一番安全な牌は？', river, hand, answer: [answer], ex };
    }
    return safeEx();
  }
  function fuEx() {
    for (let k = 0; k < 100; k++) {
      const full = MJ.randomComplete(mjRand, { suits: sampleN(['m', 'p', 's'], 2).join(''), seqRate: 0.55 });
      const c = MJ.counts(full); const winT = MJ.idx(pick(full)); const tsumo = rand() < 0.4; const seat = Math.floor(rand() * 4);
      const ev = MJG.evaluateWin(c, [], { win: winT, tsumo, riichi: true, seat, round: 0, dealer: seat === 0, doraInd: [], uraInd: [], aka: 0 });
      if (!ev || ev.yakuman || ev.form !== 'std' || ev.han >= 5) continue;
      const hand = full.slice(); hand.splice(hand.indexOf(MJ.code(winT)), 1);
      const wrong = sampleN([ev.fu - 20, ev.fu - 10, ev.fu + 10, ev.fu + 20].filter((f) => f >= 20 && f !== 25 && f <= 110), 3);
      const sw = ['東', '南', '西', '北'][seat];
      return mcFrom({ q: `何符？（${tsumo ? 'ツモ' : '門前ロン'}・東場・自風${sw}）`, tiles: MJ.toStr(hand), win: MJ.code(winT), tag: '符計算ドリル', ex: ev.fuParts.join(' ＋ ') + ` → ${ev.fu}符（待ち：${{ ryanmen: '両面', kanchan: '嵌張', penchan: '辺張', shanpon: '双碰', tanki: '単騎' }[ev.wait]}）` }, { text: ev.fu + '符' }, wrong.map((f) => ({ text: f + '符' })));
    }
    return scoreEx();
  }
  function drillLesson(course, lesson) {
    const n = lesson.count || 6;
    const gen = {
      tileNames: tileNameEx, agari: agariEx, waits: () => waitsEx(false), chinitsu: () => waitsEx(true), discard: discardEx, score: scoreEx, safe: safeEx, fu: fuEx,
    }[lesson.drill];
    if (lesson.drill === 'mateRandom') return sampleN(course.mates, 6).map(normCurated);
    return Array.from({ length: n }, gen);
  }

  function curatedEx(course, unit, e, i) {
    const x = normCurated(Object.assign({ t: 'mc', cls: 'en' }, e, { choices: e.choices.map((c) => ({ text: c, cls: 'en' })) }));
    if (x.listen && !canSpeak()) { x.main = '（音声が使えない環境です）'; }
    x._item = `${course.id}.${unit.id}.c${i}`; return x;
  }
  // 今日の復習：期限が来た項目から問題を作る
  // quiet：音と長い入力がいらない問題だけにする（今日の5分用）
  function srsLesson(course, keys = srsDue(course.id).slice(0, 12), quiet = false) {
    const exs = [];
    for (const k of shuffle(keys)) {
      const [, uid, idx] = k.split('.'); const unit = course.units.find((u) => u.id === uid); if (!unit) continue;
      if (idx[0] === 'c') { const e = unit.curated && unit.curated[+idx.slice(1)]; if (e) exs.push(curatedEx(course, unit, e, +idx.slice(1))); continue; }
      const all = langItems(course, unit); const o = all[+idx]; if (!o) continue;
      const types = unit.letters ? ['l2s', 's2l'] : unit.reading ? ['w2r', 'w2j'] : (course.id === 'en' ? ['j2t', 't2j', 'order'].concat(quiet ? [] : ['type'], canSpeak() && !quiet ? ['listen'] : []) : ['j2t', 't2j', 'order']);
      exs.push(withItem(makeLangEx(course, unit, all, o, pick(types)), course, o));
    }
    return exs.filter(Boolean);
  }
  function buildLesson(course, unit, lesson) {
    if (lesson.replies) return repliesLesson(unit);
    if (lesson.drill) return drillLesson(course, lesson);
    if (lesson.ex) return lesson.ex.map(normCurated);
    if (lesson.cur) return shuffle(unit.curated.slice(lesson.cur[0], lesson.cur[1]).map((e, i) => curatedEx(course, unit, e, lesson.cur[0] + i)));
    return langLesson(course, unit, lesson);
  }

  // ---------- 苦手リスト ----------
  // 番号のある問題（_q）は番号で見分ける。文面を直しても同じ問題として扱える
  function exKey(e) { return e._q ? 'q:' + e._q : [e.t, e.q, e.main || '', e.fen || '', e.tiles || '', e.hand || '', e.listen || '', e.a && e.t !== 'mc' ? e.a : ''].join('|'); }
  // もう一度出すときは選択肢の並びを変える（場所で覚えないように）
  function again(e) {
    const re = JSON.parse(JSON.stringify(e));
    if (re.t === 'mc') { const right = JSON.stringify(re.choices[re.a]); re.choices = shuffle(re.choices); re.a = re.choices.findIndex((c) => JSON.stringify(c) === right); }
    if (re.t === 'order') re.words = shuffle(re.words);
    return re;
  }
  function addMistake(cid, e) {
    if (e.t === 'pairs') return;
    const bank = P.mistakes[cid] || (P.mistakes[cid] = []);
    const k = exKey(e); const clean = JSON.parse(JSON.stringify(e)); delete clean._uid; delete clean._tries;
    const i = bank.findIndex((m) => m.k === k);
    if (i >= 0) { bank[i].n++; bank[i].at = Date.now(); }
    else bank.push({ k, e: clean, n: 1, at: Date.now() });
    if (bank.length > 40) bank.splice(0, bank.length - 40);
  }
  function removeMistake(cid, e) {
    const bank = P.mistakes[cid] || []; const k = exKey(e); const i = bank.findIndex((m) => m.k === k); if (i < 0) return;
    bank.splice(i, 1);
    const sv = P.solved[cid] || (P.solved[cid] = {}); sv[hashOf(k)] = Date.now(); // 別の端末の古い記録と合わせたとき、復活させないための印
    const ks = Object.keys(sv); if (ks.length > 150) for (const x of ks.sort((p, q) => sv[p] - sv[q]).slice(0, ks.length - 150)) delete sv[x];
  }

  // ---------- 画面 ----------
  let view = { name: 'home' };
  const HASH = (v) => ({ home: 'home', course: 'course-' + v.cid, lesson: 'lesson', result: 'result', chess: 'chess', mjplay: 'mahjong', mjreview: 'mjreview', toeic: 'toeic', story: 'story' })[v.name] || 'home';
  function go(v, nav) {
    stopSpeech(); view = v; render(); window.scrollTo(0, 0);
    if (nav === 'pop') return;
    const hsh = HASH(v); if (location.hash.slice(1) === hsh) return;
    try { if (nav === 'replace') location.replace('#' + hsh); else location.hash = hsh; } catch { /* 履歴が使えない環境 */ }
  }
  function navFromHash(name) {
    if (name.startsWith('course-') && BY_ID[name.slice(7)]) return go({ name: 'course', cid: name.slice(7) }, 'pop');
    if (name === 'chess') return go({ name: 'chess' }, 'pop');
    if (name === 'mahjong') return go({ name: 'mjplay' }, 'pop');
    if (name === 'mjreview' && MP.review) return go({ name: 'mjreview' }, 'pop');
    if (name === 'toeic') return go({ name: 'toeic' }, 'pop');
    if (name === 'story') return go(ST ? { name: 'story' } : { name: 'course', cid: 'mn' }, 'pop');
    if ((name === 'lesson' || name === 'result') && L) return go(L.back || { name: 'course', cid: L.cid }, 'pop');
    if (name === 'lesson' && resumeLesson(lastPaused())) return; // レッスン中にページが開き直されたら、続きから
    return go({ name: 'home' }, 'pop');
  }
  window.addEventListener('hashchange', () => { const name = location.hash.slice(1); if (name !== HASH(view)) navFromHash(name); }); // 自分で変えた分（いまの画面と同じ）は無視する
  let lastView = '';
  function render() {
    // 同じ画面の描き直し（音声やクラウドの準備ができた時など）では、開いていた説明を閉じず、位置も動かさない
    const sig = view.name + '/' + (view.cid || ''); const same = sig === lastView && view.name !== 'lesson'; lastView = sig;
    const open = same ? [...app.querySelectorAll('details[data-k]')].filter((d) => d.open).map((d) => d.dataset.k) : [], y = window.scrollY;
    paintView();
    if (open.length) app.querySelectorAll('details[data-k]').forEach((d) => { if (open.includes(d.dataset.k)) d.open = true; });
    if (same && y) window.scrollTo(0, y);
  }
  function paintView() {
    app.replaceChildren();
    document.onkeydown = null;
    if (view.name === 'home') renderHome();
    else if (view.name === 'course') renderCourse(BY_ID[view.cid]);
    else if (view.name === 'lesson') renderLesson();
    else if (view.name === 'result') renderResult();
    else if (view.name === 'chess') chessView();
    else if (view.name === 'mjplay') mjView();
    else if (view.name === 'mjreview') mjReview();
    else if (view.name === 'toeic') toeicView();
    else if (view.name === 'story') storyView();
  }

  function courseIcon(c) {
    const el = h('div', { class: 'cic ' + c.id, style: `background:${cdeep(c.id)}` });
    el.textContent = c.id === 'mn' ? 'Ө' : c.id === 'en' ? 'Aa' : c.short;
    return el;
  }

  const shownCourses = () => COURSES.filter((c) => !P.hide[c.id]);
  // ホームの数字。桁が増えても枠に収まるように、幅の合計（em）を CSS に渡して字を縮める
  function statVal(n, unit, ic) {
    const w = [...String(n)].reduce((s, c) => s + (c === ',' ? .34 : .66), 0) + (ic ? 1.4 : 0) + (unit ? .25 + [...unit].reduce((s, c) => s + (c > '\u00ff' ? .58 : .36), 0) : 0);
    return h('span', { class: 'val num', style: `--w:${w.toFixed(2)}` }, ic ? icon(ic) : null, String(n), unit ? h('small', {}, unit) : null);
  }
  function renderHome() {
    const st = streakNow(); const tx = P.daily[today()] || 0; const goalPct = Math.min(100, Math.round((tx / P.goal) * 100));
    const root = h('div', { class: 'wrap' });
    root.append(h('header', { class: 'brand' },
      h('div', { class: 'stamp', 'aria-hidden': 'true' }, '道'),
      h('div', {}, h('h1', {}, 'よろず道場'), h('div', { class: 'tag' }, shownCourses().map((c) => c.name).join('・'))),
      h('div', { class: 'spacer' }),
      h('button', { class: 'icon-btn', 'aria-label': '設定', onclick: openSettings }, icon('gear'))));
    root.append(dailyCard());
    root.append(h('section', { class: 'stats', 'aria-label': '今日の状況' },
      h('div', { class: 'stat streak' + (st ? '' : ' off') }, h('span', { class: 'lbl' }, '連続日数'), statVal(st, '日', 'flame')),
      h('div', { class: 'stat' }, h('span', { class: 'lbl' }, '今日のXP'), statVal(tx, '/ ' + P.goal), h('div', { class: 'goalbar' }, h('i', { style: `width:${goalPct}%` }))),
      h('div', { class: 'stat' }, h('span', { class: 'lbl' }, '合計XP'), statVal(P.xp.toLocaleString('ja-JP')))));
    root.append(toeicCard());
    root.append(h('div', { class: 'sec-row' }, h('div', { class: 'sec-title' }, 'コース'), h('button', { class: 'linkbtn', onclick: openSettings }, '出す科目を選ぶ')));
    const grid = h('div', { class: 'courses' });
    for (const c of shownCourses()) {
      const s = courseStats(c); const nx = nextLesson(c); const pct = Math.round((s.done / s.total) * 100);
      const mistakes = (P.mistakes[c.id] || []).length, mid = pausedOf(c.id);
      grid.append(h('button', { class: 'ccard', onclick: () => go({ name: 'course', cid: c.id }) },
        courseIcon(c),
        h('div', { class: 'cbody' },
          h('div', { class: 'cname' }, c.name),
          h('div', { class: 'csub' }, mid ? `途中：${mid.title}（残り${mid.queue.length}問）` : nx ? `次：${nx.u.level ? `【${nx.u.level}】` : ''}${nx.u.title} ・ ${nx.l.name}` : '全レッスン修了。復習とドリルで仕上げ'),
          h('div', { class: 'cprog' }, h('div', { class: 'bar' }, h('i', { style: `width:${pct}%;background:${ccolor(c.id)}` })), h('span', { class: 'num' }, `${s.done}/${s.total}`), srsDue(c.id).length ? h('span', { class: 'due' }, `復習 ${srsDue(c.id).length}`) : mistakes ? h('span', {}, `苦手 ${mistakes}`) : null))));
    }
    root.append(grid);
    const plays = playCards(); if (plays) root.append(h('div', { class: 'sec-title' }, 'フリープレイ'), plays);
    root.append(h('div', { class: 'sec-title' }, '今週'));
    const wk = h('div', { class: 'week' });
    const vals = Array.from({ length: 7 }, (_, i) => { const d = daysAgo(6 - i); return { d, xp: P.daily[d] || 0 }; });
    const max = Math.max(P.goal, ...vals.map((v) => v.xp));
    const W = ['日', '月', '火', '水', '木', '金', '土'];
    vals.forEach((v, i) => {
      const dd = new Date(); dd.setDate(dd.getDate() - (6 - i));
      wk.append(h('div', { class: 'd' + (i === 6 ? ' today' : '') + (v.xp >= P.goal ? ' hit' : '') },
        h('div', { class: 'col', title: `${v.d}: ${v.xp} XP` }, h('i', { style: `height:${Math.round((v.xp / max) * 100)}%` })),
        h('span', { class: 'num' }, v.xp || '·'), h('span', {}, W[dd.getDay()])));
    });
    root.append(wk);
    const syncEl = h('span', { 'data-sync': '' }); paintSync(syncEl);
    root.append(h('footer', { class: 'foot' }, h('div', {}, 'ハートなし・広告なし・課金なし。間違えたら覚えるまで出ます。'), syncEl));
    app.append(root);
  }

  function renderCourse(c) {
    const s = courseStats(c); const nx = nextLesson(c); const bank = P.mistakes[c.id] || []; const due = srsDue(c.id).length;
    const bar = h('div', { class: 'topbar' }, h('div', { class: 'wrap' },
      h('button', { class: 'icon-btn', 'aria-label': 'ホームへ戻る', onclick: () => go({ name: 'home' }) }, icon('back')),
      h('h2', {}, c.name), h('span', { class: 'chip num' }, `${s.done}/${s.total}`)));
    const root = h('div', { class: 'wrap', style: cvars(c.id) });
    const mid = pausedOf(c.id);
    const hero = h('section', { class: 'hero', style: `background:${cdeep(c.id)}` },
      h('p', {}, c.sub),
      h('div', { class: 'row' },
        mid ? h('button', { class: 'hbtn', onclick: () => resumeLesson(c.id) }, icon('play'), `途中の「${mid.title}」を続ける（残り${mid.queue.length}問）`) : null,
        nx ? h('button', { class: mid ? 'hbtn ghost' : 'hbtn', onclick: () => startLesson(c, nx.u, nx.l) }, icon('play'), mid ? '次のレッスン' : '続きから') : null,
        due ? h('button', { class: 'hbtn ghost', onclick: () => startSrs(c) }, icon('review'), `今日の復習（${Math.min(12, due)}）`) : null,
        bank.length ? h('button', { class: nx ? 'hbtn ghost' : 'hbtn', onclick: () => startReview(c) }, icon('review'), `苦手を復習（${bank.length}）`) : null,
        c.id === 'ch' || c.id === 'mj' ? h('button', { class: 'hbtn ghost', onclick: () => go({ name: c.id === 'ch' ? 'chess' : 'mjplay' }) }, icon('loop'), c.id === 'ch' ? 'CPUと対局' : 'CPUと対局') : null,
        c.id === 'en' ? h('button', { class: 'hbtn ghost', onclick: () => go({ name: 'toeic' }) }, icon('bolt'), `TOEIC ${TS().target} へ`) : null));
    if (!nx && !bank.length) hero.append(h('p', {}, '全部修了。ドリル（∞）は何度でも新しい問題が出ます。'));
    root.append(hero);
    if (c.id === 'mn' && mnByRussian()) root.append(h('p', { class: 'tnote left' }, 'この端末にはモンゴル語の声がないので、いちばん近いロシア語の声で代わりに読みます。ө と ү はロシア語にない音なので、特にずれます。発音の手本にはしないでください。'));
    let prevLv = null;
    c.units.forEach((u, ui) => {
      if (u.level && u.level !== prevLv) { prevLv = u.level; root.append(h('div', { class: 'lvl-h' }, h('b', {}, u.level), h('span', {}, (c.levels || {})[u.level] || ''))); }
      const sec = h('section', { class: 'unit' }, h('div', { class: 'unit-h' }, h('span', { class: 'no', style: `color:${ccolor(c.id)}` }, 'UNIT ' + (ui + 1)), h('h3', {}, u.title), h('p', {}, u.desc, u.needsAudio && !canSpeak() ? '（この環境では音声が出ないため、文字での確認になります）' : '')),
        u.tip ? h('details', { class: 'tip', 'data-k': c.id + '.' + u.id }, h('summary', {}, 'このユニットのポイント'), h('p', {}, u.tip)) : null);
      const path = h('div', { class: 'path' });
      lessonsOf(c, u).forEach((l, li) => {
        const k = keyOf(c, u, l); const n = timesDone(k); const isNext = nx && nx.u === u && nx.l === l;
        const drill = !!l.drill;
        const ball = h('span', { class: 'ball' }, n ? icon('check') : drill ? icon('loop') : String(li + 1), n > 1 ? h('span', { class: 'badge num' }, '×' + n) : null);
        const best = P.lessons[k] && P.lessons[k].best;
        path.append(h('button', { class: 'node' + (n ? ' done' : '') + (isNext ? ' next' : ''), onclick: () => startLesson(c, u, l) },
          ball, h('span', { class: 'nl' }, h('b', {}, isNext ? h('span', { class: 'start-tag' }, 'START') : null, l.name),
            h('span', {}, drill ? '何度でも新しい問題' : n ? `修了・最高正答率 ${best ?? 0}%` : '未修了'))));
      });
      sec.append(path); root.append(sec);
    });
    root.append(h('div', { class: 'foot' }, c.id === 'mn' ? 'カナ読みはあくまで目安。Ө・Ү・Х は日本語にない音です。' : c.id === 'mj' ? 'ルールは一般的なリーチ麻雀（喰いタンあり）。' : c.id === 'ch' ? '答えの判定は合法手チェック付き。詰み問題は詰ませる手ならどれでも正解。' : '音声は端末やブラウザによって出ないことがあります。'));
    app.append(bar, root);
    if (c.id === 'ch') { ensureChess(); if (P.board3d === true) Chess3D.load(); }
  }

  // ---------- レッスン進行 ----------
  let L = null;
  function openLesson(exs, props) {
    if (!exs.length) return false;
    if (!props || !props.cid || props.cid === 'en') clipOpen();
    L = Object.assign({ cid: 'toeic', key: null, title: '', queue: exs.map((e, i) => Object.assign(e, { _uid: i, _tries: 0 })), uid: exs.length, total: exs.length, cleared: 0, wrong: new Set(), combo: 0, maxCombo: 0, tick: Date.now(), secs: 0, review: false, srsSeen: new Set() }, props);
    go({ name: 'lesson' });
    return true;
  }
  function startLesson(course, unit, lesson) {
    if (lesson.story) { openStory(course, unit, lesson); return; }
    const key = keyOf(course, unit, lesson); const pz = pausedOf(course.id);
    if (pz && pz.key === key) { resumeLesson(course.id); return; }
    openLesson(buildLesson(course, unit, lesson), { cid: course.id, key, title: lesson.name });
  }
  function startSrs(course) { openLesson(srsLesson(course), { cid: course.id, title: '今日の復習', review: true }); }
  function startReview(course) {
    const bank = P.mistakes[course.id] || [];
    openLesson(shuffle(bank.slice(-10)).map((m) => again(m.e)), { cid: course.id, title: '苦手を復習', review: true });
  }

  // ---- 途中保存：1問答えるごとに残りの問題まで書いておき、閉じても続きから再開できる（科目ごとに1つ。模試は別枠） ----
  const slotOf = (l) => (l.mock ? 'mock' : l.cid);
  function pausedOf(slot) { const p = P.paused[slot]; return p && p.s && p.s.queue && p.s.queue.length && Date.now() - p.at < (slot === 'mock' ? 14 : 3) * 864e5 ? p.s : null; }
  const lastPaused = () => Object.keys(P.paused).filter((k) => pausedOf(k)).sort((a, b) => P.paused[b].at - P.paused[a].at)[0];
  function dropPaused(slot) { P.paused[slot] = { at: Date.now(), s: null }; }
  function keepLesson() { // 1問ごとに呼ぶ
    if (!L.queue.length) { recordFinish(); return; }
    const s = Object.assign({}, L, { wrong: [...L.wrong], srsSeen: [...L.srsSeen] }); delete s.tick;
    P.paused[slotOf(L)] = { at: Date.now(), s: JSON.parse(JSON.stringify(s)) };
    save(true);
  }
  function resumeLesson(slot) {
    const s = slot && pausedOf(slot); if (!s) return false;
    if (s.cid === 'en' || s.cid === 'toeic') clipOpen();
    L = JSON.parse(JSON.stringify(s)); L.wrong = new Set(s.wrong); L.srsSeen = new Set(s.srsSeen); L.tick = Date.now();
    go({ name: 'lesson' }); return true;
  }
  // 1問にかけた時間（4分より長く手が止まっていた分は数えない）
  function lapse() { const now = Date.now(); const dt = Math.min(240, Math.max(0, (now - L.tick) / 1000)); L.tick = now; L.secs += dt; return dt; }

  function renderLesson() {
    const ex = L.queue[0]; clipWarm(L.queue.slice(0, 4).flatMap(soundsOf).filter((l) => !l.tap));
    const pbar = h('i', { style: `width:${(L.cleared / L.total) * 100}%` });
    const combo = h('span', { class: 'combo num' }, L.combo >= 3 ? `${L.combo}連続` : '');
    const top = h('div', { class: 'lbar' }, h('div', { class: 'wrap' },
      h('button', { class: 'icon-btn', 'aria-label': 'レッスンをやめる', onclick: () => go(L.back || { name: 'course', cid: L.cid }) }, icon('close')),
      h('div', { class: 'pbar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(L.total), 'aria-valuenow': String(L.cleared) }, pbar), combo));
    const body = h('main', { class: 'lbody' });
    const inner = h('div', { class: 'wrap' }); body.append(inner);
    const foot = h('footer', { class: 'lfoot' }); const fwrap = h('div', { class: 'wrap' }); foot.append(fwrap);
    const cta = h('button', { class: 'cta', disabled: true }, 'チェック');
    let phase = 'answer'; let ctrl = null;
    const skip = h('button', { class: L.check ? 'cta alt' : 'subtle' }, 'わからない');
    skip.onclick = () => grade({ ok: false, answer: ctrl && ctrl.reveal ? ctrl.reveal() : null, ex: ex.ex, skipped: true });
    fwrap.append(cta, skip);
    const ctx = {
      ready: (on) => { if (phase === 'answer') cta.disabled = !on; },
      finish: (res) => grade(res),
    };
    function grade(res) {
      if (phase !== 'answer') return;
      phase = 'feedback';
      studyTick(lapse());
      if (res.instant) { L.queue.shift(); L.cleared++; L.neutralN = (L.neutralN || 0) + 1; keepLesson(); advance(); return; }
      if (ctrl && ctrl.lock) ctrl.lock();
      const ok = !!res.ok;
      if (L.check || L.mock) { // 実力チェックと模試は、1問ごとに答えを見せずに進む
        const q = L.queue.shift(); L.cleared++;
        if (L.check) checkAnswer(q, ok); else if (!ok) L.mock.miss.push(q._q);
        keepLesson(); advance(); return;
      }
      sfx(ok ? 'good' : 'bad');
      if (ex.sayAfter && ok && canSpeak(ex.lang || 'en')) speak(ex.sayAfter, false, ex.lang || 'en');
      fwrap.replaceChildren();
      foot.className = 'lfoot ' + (ok ? 'good' : 'bad');
      fwrap.append(h('div', { class: 'fb-title' }, icon(ok ? 'check' : 'x'), ok ? pick(['正解！', 'いいね！', 'その通り！', '完璧！']) : res.skipped || res.far ? '答えはこちら' : 'おしい！'));
      if (!ok && res.answer) fwrap.append(h('div', { class: 'fb-ans' }, '正解：', res.answer));
      if (res.note) fwrap.append(h('div', { class: 'fb-ans' }, res.note));
      if (res.detail) fwrap.append(res.detail);
      if (res.ex || ex.ex) fwrap.append(h('div', { class: 'fb-ex' }, res.ex || ex.ex));
      const next = h('button', { class: 'cta' }, 'つづける');
      next.onclick = advance; fwrap.append(next); next.focus({ preventScroll: true });
      // 進捗の記録
      const cur = L.queue.shift();
      if (cur._item && !res.neutral && !L.srsSeen.has(cur._item)) { L.srsSeen.add(cur._item); if (cur._item.startsWith('tw.')) wordTouch(cur, ok); else srsTouch(cur._item, ok); }
      if (ok) {
        L.cleared++; L.combo++; L.maxCombo = Math.max(L.maxCombo, L.combo);
        if (!cur._tries) removeMistake(cur._bank || L.cid, cur);
        if (L.mockRev && !cur._tries) mockRevDone(cur._q);
      } else {
        L.combo = 0; L.wrong.add(cur._uid);
        if (!L.mockRev && !res.noBank && !cur._noBank) addMistake(cur._bank || L.cid, cur);
        cur._tries++;
        if (cur._tries < 2 && !res.noRetry && !cur._noRetry) L.queue.push(again(cur));
        else L.cleared++;
      }
      pbar.style.width = `${(L.cleared / L.total) * 100}%`;
      combo.textContent = L.combo >= 3 ? `${L.combo}連続` : '';
      keepLesson();
    }
    function advance() { stopSpeech(); if (L.queue.length) { render(); window.scrollTo(0, 0); } else finishLesson(); }
    cta.onclick = () => { if (phase === 'answer' && ctrl && ctrl.check) grade(ctrl.check()); };
    ctrl = mountExercise(ex, ctx, inner);
    if ((ctrl && ctrl.auto) || ex.quick) cta.hidden = true;
    if (ctrl && ctrl.ctaLabel) cta.textContent = ctrl.ctaLabel;
    if (ctrl && ctrl.noSkip) skip.hidden = true;
    if (ctrl && ctrl.alt) { skip.hidden = false; skip.className = 'cta alt'; skip.textContent = ctrl.alt[0]; skip.onclick = ctrl.alt[1]; }
    document.onkeydown = (e) => {
      if (e.target && (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT') && e.key !== 'Enter') return;
      if (e.key === 'Enter') {
        e.preventDefault();
        if (phase === 'feedback') advance(); else if (!cta.disabled && !cta.hidden) cta.click();
      } else if (phase === 'answer' && ctrl && ctrl.key) ctrl.key(e.key);
    };
    app.append(h('div', { class: 'lesson', style: cvars(L.cid) }, top, body, foot));
  }

  function awardXP(xp) {
    const d = today();
    if (P.last !== d) { P.streak = (P.last === daysAgo(1)) ? P.streak + 1 : 1; P.last = d; }
    P.best = Math.max(P.best, P.streak);
    P.xp += xp; P.daily[d] = (P.daily[d] || 0) + xp;
    for (const k of Object.keys(P.daily)) if (k < daysAgo(60)) delete P.daily[k];
  }

  // 最後の問題に答えた時点で記録する（結果の画面を見る前に閉じても消えない）
  function recordFinish() {
    if (L.done) return; L.done = true;
    const graded = Math.max(1, L.total - (L.neutralN || 0));
    const acc = Math.max(0, Math.round(((graded - L.wrong.size) / graded) * 100));
    if (L.menuKey) menuDone(L.menuKey); else if (L.cid === 'en' && L.key) menuDone('course');
    if (L.check) saveCheck(); if (L.mock) saveMock();
    const xp = 10 + (!L.check && !L.mock && L.wrong.size === 0 ? 5 : 0) + (L.review ? 5 : 0);
    awardXP(xp);
    if (L.key) { const r = P.lessons[L.key] || { n: 0, best: 0 }; r.n++; r.best = Math.max(r.best, acc); P.lessons[L.key] = r; }
    L.result = { xp, acc, secs: Math.round(L.secs) };
    dropPaused(slotOf(L)); save();
  }
  function finishLesson() {
    recordFinish(); sfx('done');
    go({ name: 'result' }, 'replace');
  }

  function renderResult() {
    if (L.mock) { renderMockResult(); return; }
    if (L.check) { renderCheckResult(); return; }
    if (L.menuKey === 'daily') { renderDailyResult(); return; }
    const r = L.result; const c = BY_ID[L.cid] || { id: 'toeic', name: 'TOEIC' };
    const mm = Math.floor(r.secs / 60), ss = String(r.secs % 60).padStart(2, '0');
    const nx = BY_ID[L.cid] ? nextLesson(c) : null;
    const perfect = L.wrong.size === 0;
    const root = h('div', { class: 'wrap result', style: cvars(c.id) },
      h('div', { class: 'seal', 'aria-hidden': 'true' }, ...[...(perfect ? '皆伝' : '修了')].map((ch) => h('span', {}, ch))),
      h('h2', {}, perfect ? 'ノーミス！' : L.review ? '復習おわり' : 'レッスン修了'),
      h('div', { class: 'note' }, `${c.name} ・ ${L.title}${P.streak > 1 ? ` ・ ${P.streak}日連続` : ''}`),
      h('div', { class: 'rstats' },
        h('div', { class: 'rstat' }, h('div', { class: 'lbl' }, '獲得XP'), h('div', { class: 'val num' }, '+' + r.xp)),
        h('div', { class: 'rstat' }, h('div', { class: 'lbl' }, '一発正解'), h('div', { class: 'val num' }, r.acc + '%')),
        h('div', { class: 'rstat' }, h('div', { class: 'lbl' }, 'タイム'), h('div', { class: 'val num' }, `${mm}:${ss}`))),
      h('div', { class: 'rbtns' },
        nx && !L.review ? h('button', { class: 'cta', onclick: () => startLesson(c, nx.u, nx.l) }, '次のレッスンへ') : null,
        h('button', { class: nx && !L.review ? 'cta alt' : 'cta', onclick: () => go(L.back || { name: 'course', cid: c.id }) }, L.back ? 'TOEIC のページへ' : 'コースに戻る'),
        L.cid === 'toeic' && L.mockRev && (TS().rev || { ids: [] }).ids.length ? h('p', { class: 'tnote' }, `まだ ${TS().rev.ids.length}問残っています。TOEIC のページからいつでも続けられます。`) : null,
        h('button', { class: 'cta alt', onclick: () => go({ name: 'home' }) }, 'ホーム')));
    app.append(root);
    document.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); root.querySelector('.cta').click(); } };
  }

  // ---------- 問題の描画 ----------
  // その問題で読み上げる英語。tap は、押したときだけ鳴らすもの（先には読み込まない）
  function soundsOf(ex) {
    if (ex.lang === 'mn' || ex.cls === 'cyr') return [];
    if (ex.t === 'p1') return p1Lines(ex);
    if (ex.t === 'p2') return p2Lines(ex);
    if (ex.t === 'set') return ex.part === 'p34' ? setLines(ex.set) : [];
    if (ex.t === 'pairs') return ex.cls === 'en' ? ex.pairs.map(([text]) => ({ text })) : [];
    if (ex.t === 'card') return [{ text: ex.w.w }, { text: ex.w.ex, tap: 1 }].filter((l) => l.text);
    return [ex.listen, ex.audio, ex.sayAfter, ex.t === 'dict' ? ex.text : ex.t === 'speak' ? ex.main : null].filter(Boolean).map((text) => ({ text }));
  }
  function mountExercise(ex, ctx, host) {
    if (ex.tag) host.append(h('div', { class: 'eyebrow' }, ex.tag));
    host.append(h('p', { class: 'q' }, ex.q));
    if (ex.t === 'mc') return toeicWrap(ex, rMC(ex, ctx, host), host);
    if (ex.t === 'card') return rCard(ex, ctx, host);
    if (ex.t === 'p1' || ex.t === 'p2') return rP2(ex, ctx, host);
    if (ex.t === 'set') return rSet(ex, ctx, host);
    if (ex.t === 'dict') return rDict(ex, ctx, host);
    if (ex.t === 'order' || ex.t === 'spell') return rOrder(ex, ctx, host);
    if (ex.t === 'type') return rType(ex, ctx, host);
    if (ex.t === 'pairs') return rPairs(ex, ctx, host);
    if (ex.t === 'chess') return rChess(ex, ctx, host);
    if (ex.t === 'waits') return rWaits(ex, ctx, host);
    if (ex.t === 'discard') return rDiscard(ex, ctx, host);
    if (ex.t === 'pick') return rPick(ex, ctx, host);
    if (ex.t === 'speak') { if (Speech.dict && !Speech.noSpeak) return rSpeak(ex, ctx, host); return rMC(mcFrom({ q: '英語で言うと？', main: ex.ja, ex: ex.ex }, { text: ex.a, cls: 'en' }, [{ text: ex.a.split(' ').reverse().join(' '), cls: 'en' }]), ctx, host); }
    return null;
  }
  function tileEl(c) { return h('span', { class: 'tile', title: MJ.name(c), html: MJ.svg(c) }); }
  function handEl(codes, cls = '') { const el = h('div', { class: 'hand ' + cls, role: 'img', 'aria-label': codes.map((c) => MJ.name(c)).join(' ') }); codes.forEach((c) => el.append(tileEl(c))); return el; }
  function choiceBody(c) {
    if (c.tile) return h('span', { class: 'ct' }, tileEl(c.tile));
    return h('span', { class: 'ct ' + (c.cls || '').replace('big', '') }, c.text);
  }
  const choiceText = (c) => (c.tile ? MJ.name(c.tile) + '（' + MJ.yomi(c.tile) + '）' : c.text);
  function promptEl(ex, quiet) { // quiet：先に鳴らさず、押したときだけ鳴らす
    const wrap = h('div', { class: 'prompt' });
    if (ex.audio && canSpeak(ex.lang || 'en')) {
      const b = h('button', { class: 'say', 'aria-label': '発音を聞く', onclick: () => speak(ex.audio, false, ex.lang || 'en') }, icon('speaker'));
      wrap.append(b);
      if (P.autoplay && !quiet) later(wrap, () => speak(ex.audio, false, ex.lang || 'en'));
    }
    wrap.append(h('div', { class: 'bubble' }, h('div', { class: 'main ' + (ex.mainCls || '') }, ex.main), ex.reading && (P.reading || ex.showReading) ? h('div', { class: 'reading' }, ex.reading) : null));
    return wrap;
  }
  function rMC(ex, ctx, host) {
    if (ex.fen) host.append(staticBoard(ex.fen));
    if (ex.tiles) { const codes = MJ.parse(ex.tiles); const hd = handEl(codes, codes.length <= 5 ? 'few' : ''); if (ex.win) { hd.append(h('span', { class: 'gap' })); const w = tileEl(ex.win); w.classList.add('win'); hd.append(w); } host.append(hd); }
    if (ex.listen && canSpeak()) {
      host.append(h('div', { class: 'listen-big' },
        h('button', { class: 'main-say', 'aria-label': 'もう一度聞く', onclick: () => speak(ex.listen) }, icon('speaker')),
        h('button', { class: 'slow', 'aria-label': 'ゆっくり聞く', onclick: () => speak(ex.listen, true) }, 'ゆっくり')));
      const lb = host.lastChild; later(lb, () => speak(ex.listen));
      const noSound = h('button', { class: 'subtle', style: 'display:block;margin:-10px auto 14px' }, '音が出ない？ 文字で見る');
      noSound.onclick = () => { lb.replaceWith(promptEl({ main: ex.listen, mainCls: 'en' })); noSound.remove(); };
      host.append(noSound);
    } else if (ex.listen) {
      host.append(promptEl({ main: ex.listen, mainCls: 'en' }));
    } else if (ex.main) host.append(promptEl(ex));
    const isTileGrid = ex.choices.every((c) => c.tile) || ex.grid;
    const list = h('div', { class: 'choices' + (isTileGrid ? ' grid' : '') });
    let sel = -1;
    ex.choices.forEach((c, i) => {
      list.append(h('button', { class: 'choice', onclick: () => { if (ex.quick) { ctx.finish({ ok: i === ex.a }); return; } sel = i; [...list.children].forEach((x, j) => x.classList.toggle('sel', j === i)); ctx.ready(true); } }, h('span', { class: 'kbd' }, ex.letters ? 'ABCD'[i] : i + 1), choiceBody(c)));
    });
    host.append(list);
    return {
      key: (k) => { const li = ex.letters ? 'abcd'.indexOf(String(k).toLowerCase()) : -1; const n = li >= 0 ? li + 1 : +k; if (n >= 1 && n <= ex.choices.length) list.children[n - 1].click(); },
      check: () => {
        const ok = sel === ex.a;
        [...list.children].forEach((b, j) => { b.disabled = true; if (j === ex.a) b.classList.add('right'); else if (j === sel) b.classList.add('wrong'); });
        return { ok, answer: choiceText(ex.choices[ex.a]) };
      },
      reveal: () => { [...list.children].forEach((b, j) => { b.disabled = true; if (j === ex.a) b.classList.add('right'); }); return choiceText(ex.choices[ex.a]); },
    };
  }
  const norm = (s) => s.toLowerCase().replace(/[’‘`]/g, "'").replace(/[.,!?;:"“”]/g, ' ').replace(/\s+/g, ' ').trim();
  const expand = (s) => s.replace(/\bi'm\b/g, 'i am').replace(/\bcan't\b/g, 'cannot').replace(/\bwon't\b/g, 'will not').replace(/\b(\w+)n't\b/g, '$1 not')
    .replace(/\b(\w+)'re\b/g, '$1 are').replace(/\b(\w+)'ll\b/g, '$1 will').replace(/\b(\w+)'ve\b/g, '$1 have').replace(/\b(\w+)'d\b/g, '$1 would')
    .replace(/\blet's\b/g, 'let us').replace(/\b(it|that|what|how|there|he|she|who|where)'s\b/g, '$1 is').replace(/\bcan not\b/g, 'cannot');
  function lev(a, b) { const m = a.length, n = b.length; const d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]); for (let j = 1; j <= n; j++) d[0][j] = j; for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[m][n]; }
  const NUMS = Object.fromEntries(['zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ').map((w, i) => [w, i]),
    'twenty thirty forty fifty sixty seventy eighty ninety'.split(' ').map((w, i) => [w, (i + 2) * 10]),
    'first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth thirteenth fourteenth fifteenth sixteenth seventeenth eighteenth nineteenth'.split(' ').map((w, i) => [w, i + 1]),
    [['twentieth', 20], ['thirtieth', 30]]].flat());
  // 文を「同じとみなす単位」に分ける。t＝そろえた語、w＝元の語の番号（正解の表示で使う）
  function plainWords(str) {
    const a = [];
    String(str).split(/\s+/).filter(Boolean).forEach((raw, i) => {
      const x = raw.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’‘`]/g, "'").replace(/([ap])\.m\.?/g, '$1m').replace(/\be-mail/g, 'email')
        .replace(/(\d),(\d{3})\b/g, '$1$2').replace(/(\d)(?:st|nd|rd|th)\b/g, '$1').replace(/(\d)(am|pm)\b/g, '$1 $2').replace(/[^a-z0-9']+/g, ' ').trim();
      for (const t of expand(x).split(' ')) if (t) a.push({ t, w: [i] });
    });
    const out = []; const at = (i) => (a[i] ? a[i].t : ''); const word = (i) => (at(i) in NUMS ? NUMS[at(i)] : null);
    const under100 = (i) => { const v = word(i) ?? (/^\d{1,2}$/.test(at(i)) ? +at(i) : null); if (v == null) return null; const u = word(i + 1); return at(i) in NUMS && v >= 20 && v % 10 === 0 && u >= 1 && u <= 9 ? [v + u, i + 2] : [v, i + 1]; };
    const num = (i) => { // two hundred and fifty → 250
      const n = under100(i); if (!n) return null; let [v, e] = n; const next = (j, f) => f(at(j) === 'and' ? j + 1 : j);
      if (at(e) === 'hundred') { const r = next(++e, under100); v *= 100; if (r) { v += r[0]; e = r[1]; } }
      if (at(e) === 'thousand') { const r = next(++e, num); v *= 1000; if (r && r[0] < 1000) { v += r[0]; e = r[1]; } }
      return [v, e];
    };
    for (let i = 0; i < a.length;) {
      let end = i + 1, t = a[i].t; const n = num(i), two = t + ' ' + at(i + 1);
      if (n) { t = String(n[0]); end = n[1]; }
      else if (two === 'e mail' || two === 'p m' || two === 'a m' || two === 'can not') { t = two.replace(' ', ''); end = i + 2; }
      out.push({ t, w: a.slice(i, end).flatMap((x) => x.w) }); i = end;
    }
    return out;
  }
  const plain = (str) => plainWords(str).map((x) => x.t).join(' ');
  function rOrder(ex, ctx, host) {
    host.append(promptEl({ main: ex.main, reading: ex.t === 'spell' && P.reading ? 'ヒント：' + ex.reading : null }));
    const sep = ex.t === 'spell' ? '' : ' ';
    const line = h('div', { class: 'answer-line' + (ex.t === 'spell' ? ' spell' : ''), 'aria-label': '答えの並び' });
    const bank = h('div', { class: 'bank' });
    const placed = [];
    ex.words.forEach((w, i) => {
      const src = h('button', { class: 'wtile ' + ex.cls }, w);
      src.onclick = () => {
        if (src.classList.contains('ghost')) return;
        src.classList.add('ghost');
        const t = h('button', { class: 'wtile ' + ex.cls }, w);
        t.onclick = () => { if (locked) return; t.remove(); placed.splice(placed.indexOf(i), 1); src.classList.remove('ghost'); ctx.ready(placed.length > 0); };
        t.dataset.i = i; line.append(t); placed.push(i); ctx.ready(true);
      };
      bank.append(src);
    });
    let locked = false;
    host.append(line, bank);
    const built = () => [...line.children].map((t) => ex.words[+t.dataset.i]).join(sep);
    return {
      check: () => ({ ok: ex.t === 'spell' ? built().toLowerCase() === ex.a.toLowerCase() : norm(built()) === norm(ex.a), answer: ex.a }),
      reveal: () => ex.a,
      lock: () => { locked = true; [...bank.children].forEach((b) => { b.disabled = true; }); },
    };
  }
  function rType(ex, ctx, host) {
    host.append(promptEl({ main: ex.main }));
    const ta = h('textarea', { class: 'type-in', id: 'type-answer', placeholder: 'ここに英語で入力', autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false', 'aria-label': '答えを入力' });
    ta.addEventListener('input', () => ctx.ready(ta.value.trim().length > 0));
    ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); e.stopPropagation(); if (ta.value.trim()) ctx.finish(check()); } });
    host.append(ta);
    setTimeout(() => ta.focus({ preventScroll: true }), 50);
    function check() {
      const a = plain(ta.value), b = plain(ex.a);
      if (a === b) return { ok: true };
      if (b.length > 8 && lev(a, b) <= 1) return { ok: true, note: '小さなタイプミスがあります：' + ex.a };
      return { ok: false, answer: ex.a };
    }
    return { check, reveal: () => ex.a, lock: () => { ta.disabled = true; } };
  }
  function rPairs(ex, ctx, host) {
    const L1 = shuffle(ex.pairs.map((p, i) => ({ i, text: p[0] })));
    const R1 = shuffle(ex.pairs.map((p, i) => ({ i, text: p[1] })));
    const grid = h('div', { class: 'pairs' }); const lc = h('div', { class: 'colp' }); const rc = h('div', { class: 'colp' });
    let selL = null, selR = null, left = ex.pairs.length, mistakes = 0;
    function tryMatch() {
      if (!selL || !selR) return;
      const a = selL, b = selR; selL = selR = null;
      if (a.dataset.i === b.dataset.i) {
        a.classList.remove('sel'); b.classList.remove('sel'); a.classList.add('ok'); b.classList.add('ok'); a.disabled = b.disabled = true; sfx('good');
        if (ex.cls === 'en' && canSpeak()) speak(ex.pairs[+a.dataset.i][0]);
        if (--left === 0) setTimeout(() => ctx.finish({ ok: true, ex: mistakes ? `ミス ${mistakes} 回。もう一息。` : 'ノーミス！' }), 250);
      } else {
        mistakes++; [a, b].forEach((x) => { x.classList.remove('sel'); x.classList.add('ng'); setTimeout(() => x.classList.remove('ng'), 350); });
      }
    }
    const mk = (o, side) => {
      const b = h('button', { class: 'pbtn ' + (side === 'L' ? ex.cls : '') }, o.text); b.dataset.i = o.i;
      b.onclick = () => {
        if (side === 'L') { if (selL) selL.classList.remove('sel'); selL = b; } else { if (selR) selR.classList.remove('sel'); selR = b; }
        b.classList.add('sel');
        if (side === 'L' && ex.cls === 'en' && canSpeak()) speak(o.text);
        tryMatch();
      };
      return b;
    };
    L1.forEach((o) => lc.append(mk(o, 'L'))); R1.forEach((o) => rc.append(mk(o, 'R')));
    grid.append(lc, rc); host.append(grid);
    return { auto: true, reveal: () => ex.pairs.map((p) => p.join(' ＝ ')).join(' ／ ') };
  }

  // チェス
  const FILES = 'abcdefgh';
  const pieceEl = (type, color, cls = '') => h('span', { class: `pc ${color}${cls && ' ' + cls}`, html: Pieces.svg(type) });
  const calm = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  let tapAt = -1e9; // 指（マウス）で盤を押した時刻。そのあとに来る click は同じ操作なので無視し、キーボードや読み上げ機能からの click だけ通す
  // 平面の盤。駒をタップ → 行き先をタップ、でも、駒をつまんで動かしてもよい。
  // onTap(マス, つまんで置いたか)、canDrag(マス)：いま動かせる自分の駒か
  function boardEl(game, flip, onTap, canDrag) {
    const el = h('div', { class: 'board', role: 'grid', 'aria-label': 'チェス盤' });
    const sqs = {};
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const file = flip ? 7 - c : c; const rank = flip ? r + 1 : 8 - r; const name = FILES[file] + rank;
      const b = h('button', { class: 'sq ' + ((file + rank) % 2 === 1 ? 'd' : 'l'), 'data-sq': name, 'aria-label': name, tabindex: onTap ? '0' : '-1' });
      if (c === 0) b.append(h('span', { class: 'co r' }, rank));
      if (r === 7) b.append(h('span', { class: 'co f' }, FILES[file]));
      if (!onTap) b.disabled = true;
      sqs[name] = b; el.append(b);
    }
    const paint = () => {
      for (const [name, b] of Object.entries(sqs)) {
        b.querySelectorAll('.pc,.dot').forEach((x) => x.remove());
        const p = game.get(name); b.classList.toggle('mine', !!(p && canDrag && canDrag(name)));
        if (p) b.append(pieceEl(p.type, p.color));
        b.setAttribute('aria-label', p ? `${name} ${p.color === 'w' ? '白' : '黒'}${PIECE_JA[p.type]}` : name);
      }
    };
    const showMoves = (from) => { for (const m of game.moves({ square: from, verbose: true })) if (!sqs[m.to].querySelector('.dot')) sqs[m.to].append(h('span', { class: 'dot' + (m.captured ? ' cap' : '') })); };
    const cr = (name) => { const f = FILES.indexOf(name[0]), r = +name[1] - 1; return flip ? [7 - f, r] : [f, 7 - r]; }; // 画面で左から何列目、上から何段目か
    // 指された1手を滑らせて見せる。取られた駒は、相手が着くまで残してから消す。past：描き直しで途中から続けるとき、もう何ミリ秒たっているか
    const slide = (m, past = 0, ms = 340) => {
      if (past >= ms || calm()) return;
      const run = (from, to) => {
        const pc = sqs[to].querySelector('.pc:not(.gone)'); if (!pc || !pc.animate) return; const [c0, r0] = cr(from), [c1, r1] = cr(to);
        Object.values(sqs).forEach((b) => { b.style.zIndex = ''; }); sqs[to].style.zIndex = 2;
        pc.animate([{ transform: `translate(${(c0 - c1) * 100}%, ${(r0 - r1) * 100}%)` }, { transform: 'none' }], { duration: ms, easing: 'cubic-bezier(.35, .05, .3, 1)' }).currentTime = past;
      };
      if (m.flags.includes('k')) run('h' + m.from[1], 'f' + m.from[1]); if (m.flags.includes('q')) run('a' + m.from[1], 'd' + m.from[1]); // キャスリングはルークも動く
      run(m.from, m.to);
      if (m.captured) {
        const x = pieceEl(m.captured, m.color === 'w' ? 'b' : 'w', 'gone'); if (!x.animate) return;
        sqs[m.flags.includes('e') ? m.to[0] + m.from[1] : m.to].prepend(x); // アンパッサンで取られるポーンは、行き先の1つ手前にいる
        const a = x.animate([{ opacity: 1 }, { opacity: 1, offset: 0.75 }, { opacity: 0 }], { duration: ms }); a.currentTime = past; a.onfinish = () => x.remove();
      }
    };
    if (onTap) {
      let pt = null; // 押している指：{ id, sq, x, y, pc: つまめる駒, drag: つまんで動かしている, fresh: つまんで初めて選んだ }
      const nameAt = (e) => { const q = (el.isConnected ? el : app.querySelector('.board') || el).getBoundingClientRect(); if (!q.width) return null; const c = Math.floor((e.clientX - q.left) / q.width * 8), r = Math.floor((e.clientY - q.top) / q.height * 8); return c < 0 || c > 7 || r < 0 || r > 7 ? null : flip ? FILES[7 - c] + (r + 1) : FILES[c] + (8 - r); };
      const over = (name) => el.querySelectorAll('.over').forEach((b) => { if (b !== sqs[name]) b.classList.remove('over'); });
      const release = () => { evs.forEach(([n, f]) => window.removeEventListener(n, f)); const p = pt; pt = null; if (p && p.drag) { over(null); p.pc.style.transform = ''; sqs[p.sq].classList.remove('lift'); } return p; };
      const move = (e) => {
        if (!pt || e.pointerId !== pt.id) return;
        if (!pt.drag) {
          if (!pt.pc || Math.hypot(e.clientX - pt.x, e.clientY - pt.y) < 8) return;
          pt.drag = true; pt.fresh = !sqs[pt.sq].classList.contains('sel'); sqs[pt.sq].classList.add('lift');
          if (pt.fresh) { Object.values(sqs).forEach((b) => { b.classList.remove('sel'); b.querySelectorAll('.dot').forEach((d) => d.remove()); }); sqs[pt.sq].classList.add('sel'); showMoves(pt.sq); }
        }
        const q = sqs[pt.sq].getBoundingClientRect(), touch = e.pointerType !== 'mouse'; // 指で隠れないよう、大きくして少し上に出す
        pt.pc.style.transform = `translate(${e.clientX - q.left - q.width / 2}px, ${e.clientY - q.top - q.height / 2 - (touch ? q.height * 0.55 : 0)}px) scale(${touch ? 1.7 : 1.15})`;
        const to = nameAt(e); over(to); if (to && to !== pt.sq && sqs[to].querySelector('.dot')) sqs[to].classList.add('over');
      };
      const up = (e) => {
        if (!pt || e.pointerId !== pt.id) return; tapAt = performance.now();
        const p = release(), to = nameAt(e);
        if (!p.drag) { if (to === p.sq) onTap(p.sq); return; }
        const ok = to && to !== p.sq && game.moves({ square: p.sq, verbose: true }).some((m) => m.to === to);
        if (p.fresh) onTap(p.sq); // 置けない所で離したら、その駒を選んだだけにする（指が少しぶれたタップも、ここで拾う）
        if (ok) onTap(to, true);
      };
      const cancel = (e) => { if (!pt || e.pointerId !== pt.id) return; const p = release(); if (p.drag && p.fresh) onTap(p.sq); };
      const evs = [['pointermove', move], ['pointerup', up], ['pointercancel', cancel]];
      el.addEventListener('pointerdown', (e) => {
        if (e.button || e.isPrimary === false) return; if (pt) release(); const sq = nameAt(e); if (!sq) return;
        pt = { id: e.pointerId, sq, x: e.clientX, y: e.clientY, pc: canDrag && canDrag(sq) ? sqs[sq].querySelector('.pc:not(.gone)') : null, drag: false, fresh: false };
        evs.forEach(([n, f]) => window.addEventListener(n, f));
      });
      el.addEventListener('click', (e) => { if (performance.now() - tapAt < 700) return; const b = e.target.closest('.sq'); if (b) onTap(b.dataset.sq); });
    }
    paint();
    return { el, sqs, paint, slide };
  }
  const use3d = () => P.board3d === true && window.THREE && Chess3D.ok(); // 立体の盤は、自分で選んだときだけ（スマホの幅では、平面のほうがマスも駒も大きい）
  function board3dAdapter(game, flip, onTap, key, canDrag) {
    const el = h('div', { class: 'board3d', role: 'application', 'aria-label': '3Dチェス盤（ドラッグで視点を回転）' });
    const cls = {}; const dotMap = {}; let pending = false;
    const PRI = ['chk', 'ng', 'ok', 'pick', 'sel', 'from', 'hint', 'last', 'miss'];
    const sync = () => { if (pending) return; pending = true; queueMicrotask(() => { pending = false; const marks = {}; for (const [sq, set] of Object.entries(cls)) { const k = PRI.find((x) => set.has(x)); if (k) marks[sq] = k; } Chess3D.setMarks(marks, Object.entries(dotMap).map(([sq, cap]) => ({ sq, cap }))); }); };
    const sqs = {};
    for (const f of FILES) for (let r = 1; r <= 8; r++) {
      const name = f + r; cls[name] = new Set();
      sqs[name] = {
        classList: { add: (k) => { cls[name].add(k); sync(); }, remove: (...ks) => { ks.forEach((k) => cls[name].delete(k)); sync(); }, contains: (k) => cls[name].has(k), toggle: (k, on) => { if (on ?? !cls[name].has(k)) cls[name].add(k); else cls[name].delete(k); sync(); } },
        append: (node) => { if (node && node.classList && node.classList.contains('dot')) { dotMap[name] = node.classList.contains('cap'); sync(); } },
        querySelectorAll: (q) => (/dot/.test(q) && name in dotMap ? [{ remove: () => { delete dotMap[name]; sync(); } }] : []),
        setAttribute() {},
      };
    }
    return {
      el, sqs, is3d: true,
      paint: () => Chess3D.setPosition(game.board(), flip, true), slide() {}, // 動きは setPosition が見せる
      mount: () => { if (!el.isConnected) return; Chess3D.mount(el); Chess3D.onTap = onTap; Chess3D.canDrag = canDrag || null; Chess3D.canDrop = (a, z) => game.moves({ square: a, verbose: true }).some((m) => m.to === z); const same = Chess3D.lastKey === key; Chess3D.lastKey = key; Chess3D.setPosition(game.board(), flip, same); sync(); },
    };
  }
  function turnNote(game, extra) {
    const w = game.turn() === 'w';
    return h('div', { class: 'board-note' }, h('span', { class: 'turn' }, h('i', { class: w ? 'w' : 'b' }), w ? '白の番' : '黒の番'), extra ? ' ・ ' + extra : '');
  }
  function staticBoard(fen) {
    const wrap = h('div', { class: 'board-wrap' });
    const fill = () => { const g = new window.Chess(fen); const b = boardEl(g, g.turn() === 'b', null); wrap.append(b.el, turnNote(g)); };
    if (window.Chess) fill(); else { wrap.append(h('div', { class: 'empty' }, '盤面を読み込み中…')); ensureChess().then((ok) => { wrap.replaceChildren(); if (ok) fill(); else wrap.append(h('div', { class: 'empty' }, 'チェス盤を読み込めませんでした。通信を確認して開き直してください。')); }); }
    return wrap;
  }
  function similarity(a, b) {
    const A = plainWords(a).map((x) => x.t), Bw = plainWords(b).map((x) => x.t);
    if (!Bw.length || !A.length) return 0;
    const dp = Array.from({ length: A.length + 1 }, () => new Array(Bw.length + 1).fill(0));
    for (let i = 1; i <= A.length; i++) for (let j = 1; j <= Bw.length; j++) dp[i][j] = A[i - 1] === Bw[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
    return dp[A.length][Bw.length] / Math.max(A.length, Bw.length);
  }
  function rSpeak(ex, ctx, host) {
    host.append(promptEl({ main: ex.main, mainCls: 'en', audio: canSpeak() ? ex.main : null, reading: ex.ja, lang: 'en' }));
    const d = Speech.dict; let finalText = '', listening = false; const unsubs = [];
    const live = h('div', { class: 'speak-live', 'aria-live': 'polite' }, 'マイクを押して、上の英文を読み上げてください');
    const mic = h('button', { class: 'mic', 'aria-label': '話す・止める' }, icon('mic'));
    const skip = h('button', { class: 'subtle', style: 'display:block;margin:10px auto 0' }, '今は話せない');
    host.append(h('div', { class: 'speak-box' }, mic, live), skip);
    const cleanup = () => { unsubs.splice(0).forEach((u) => { try { u(); } catch { /* 済み */ } }); if (listening) d.stop().catch(() => {}); };
    try {
      unsubs.push(d.onPartial(({ text }) => { live.textContent = (finalText + ' ' + text).trim(); }));
      unsubs.push(d.onFinal(({ text }) => { finalText = (finalText + ' ' + text).trim(); live.textContent = finalText; ctx.ready(!!finalText); }));
      unsubs.push(d.onState(({ state }) => { listening = state === 'listening'; mic.classList.toggle('on', listening); if (!listening && finalText) ctx.ready(true); }));
    } catch { /* 古い環境 */ }
    mic.onclick = () => {
      if (listening) { d.stop().catch(() => {}); return; }
      finalText = ''; live.textContent = '聞いています…';
      d.start({ language: 'en' }).catch((e) => {
        const c = e && e.code;
        live.textContent = c === 'not_granted' ? 'マイクが使えません。「今は話せない」で次へ進めます。' : '開始できませんでした。もう一度マイクを押してください。';
        if (c === 'not_granted') Speech.noSpeak = true;
      });
    };
    skip.onclick = () => { Speech.noSpeak = true; cleanup(); ctx.finish({ ok: true, neutral: true, note: 'このあとの問題では発話を出しません（設定は次のアプリ起動まで）。' }); };
    return {
      check: () => { cleanup(); const sc = similarity(finalText, ex.a); return { ok: sc >= 0.75, neutral: !finalText, note: `聞き取り：「${finalText || '（なし）'}」　一致度 ${Math.round(sc * 100)}%`, answer: ex.a }; },
      reveal: () => { cleanup(); return ex.a; },
      lock: cleanup,
    };
  }
  function rPick(ex, ctx, host) {
    const rv = h('div', { class: 'pick-river' }, h('div', { class: 'palette-label' }, 'リーチした人の捨て牌（最後がリーチ宣言牌）'));
    const row = h('div', { class: 'river big' }); ex.river.forEach((t, i) => { const el = tileEl(MJ.code(t)); if (i === ex.river.length - 1) el.classList.add('rt'); row.append(el); });
    rv.append(row); host.append(rv);
    const hand = h('div', { class: 'hand' }); let sel = null; const btns = [];
    ex.hand.forEach((t) => { const b = h('button', { class: 'tbtn', 'aria-label': MJ.name(t) + 'を切る' }, tileEl(MJ.code(t))); b.onclick = () => { if (locked) return; btns.forEach((x) => x.classList.remove('sel')); b.classList.add('sel'); sel = t; ctx.ready(true); }; btns.push(b); hand.append(b); });
    let locked = false;
    host.append(h('div', { class: 'palette-label' }, 'あなたの手牌：切る牌をタップ'), hand);
    const mark = () => btns.forEach((b, i) => { if (ex.answer.includes(ex.hand[i])) b.classList.add('right'); else if (ex.hand[i] === sel) b.classList.add('wrong'); });
    return {
      check: () => { locked = true; mark(); return { ok: ex.answer.includes(sel), answer: ex.answer.map((t) => MJ.name(t)).join('・') }; },
      reveal: () => { locked = true; mark(); return ex.answer.map((t) => MJ.name(t)).join('・'); },
    };
  }
  function rChess(ex, ctx, host) {
    const wrap = h('div', { class: 'board-wrap' }); host.append(wrap);
    const api = { auto: ex.mode === 'move' || ex.mode === 'line' };
    let game, B, sel = null, locked = false, picked = new Set(), target = [], stage = 1, noteEl = null;
    function build() {
      game = new window.Chess(ex.fen);
      const flip = game.turn() === 'b';
      const mine = (sq) => ex.mode !== 'squares' && !locked && (game.get(sq) || {}).color === game.turn();
      B = use3d() ? board3dAdapter(game, flip, tap, 'lesson:' + ex.fen + ':' + Math.random(), mine) : boardEl(game, flip, tap, mine);
      if (B.mount) requestAnimationFrame(() => B.mount());
      if (ex.mode === 'squares') {
        target = game.moves({ square: ex.from, verbose: true }).map((m) => m.to);
        B.sqs[ex.from].classList.add('from');
        wrap.append(B.el, turnNote(game, `全部で ${new Set(target).size} マス`));
      } else { noteEl = turnNote(game, ex.mode === 'line' ? '王手・取る手から読もう' : ex.goal === 'mate' ? '詰ませる手ならどれでも正解' : '駒をタップ → 行き先をタップ'); wrap.append(B.el, noteEl); }
    }
    function clearDots() { Object.values(B.sqs).forEach((b) => { b.classList.remove('sel'); b.querySelectorAll('.dot').forEach((d) => d.remove()); }); }
    function tap(name, dropped) {
      if (locked) return;
      if (ex.mode === 'squares') {
        if (name === ex.from) return;
        if (picked.has(name)) { picked.delete(name); B.sqs[name].classList.remove('pick'); } else { picked.add(name); B.sqs[name].classList.add('pick'); }
        ctx.ready(picked.size > 0); return;
      }
      const p = game.get(name);
      if (sel) {
        const mv = game.moves({ square: sel, verbose: true }).find((m) => m.to === name);
        if (mv) { doMove(sel, name, dropped); return; }
      }
      clearDots(); sel = null;
      if (p && p.color === game.turn()) {
        sel = name; B.sqs[name].classList.add('sel');
        const seen = new Set();
        game.moves({ square: name, verbose: true }).forEach((m) => { if (seen.has(m.to)) return; seen.add(m.to); B.sqs[m.to].append(h('span', { class: 'dot' + (m.captured ? ' cap' : '') })); });
      }
    }
    let ended = false; // 答え合わせが済んだ（相手の手を待っている間に「わからない」を押されることがある）
    function solutionSan() {
      const g = new window.Chess(ex.fen);
      if (ex.goal === 'mate') { const m = g.moves({ verbose: true }).find((x) => { g.move(x); const r = g.in_checkmate(); g.undo(); return r; }); return m ? m.san : ''; }
      if (ex.mode === 'line' && stage === 2 && game.turn() === g.turn()) { const m = game.moves({ verbose: true }).find((x) => { game.move(x); const r = game.in_checkmate(); game.undo(); return r; }); return m ? m.san : ''; }
      const mv = g.move({ from: ex.goal[0].slice(0, 2), to: ex.goal[0].slice(2, 4), promotion: 'q' }); return mv ? mv.san : '';
    }
    function doMove(from, to, dropped) {
      const before = game.fen();
      const m = game.move({ from, to, promotion: 'q' });
      clearDots(); locked = true;
      Object.values(B.sqs).forEach((b) => b.classList.remove('last'));
      B.paint(); if (!dropped) B.slide(m, 0, 220); B.sqs[from].classList.add('last'); B.sqs[to].classList.add('last');
      if (ex.mode === 'line' && stage === 1 && !game.in_checkmate()) {
        if (!ex.goal.includes(from + to)) {
          const ans = (() => { const g = new window.Chess(ex.fen); const mv = g.move({ from: ex.goal[0].slice(0, 2), to: ex.goal[0].slice(2, 4), promotion: 'q' }); return mv ? mv.san : ''; })();
          setTimeout(() => { ctx.finish({ ok: false, answer: ans + ' から', note: `${m.san} では2手で詰まない。` }); setTimeout(() => { game.load(before); B.paint(); }, 900); }, 350);
          return;
        }
        stage = 2; if (noteEl) noteEl.textContent = '相手の受けを考え中…';
        Promise.all([Eng.call('best', game.fen(), 4, []), wait(650)]).then(([r]) => { // 自分の手が着くのを見届けてから、相手を動かす
          const re = r && r.from ? game.move({ from: r.from, to: r.to, promotion: r.promotion }) : null; locked = ended;
          if (re) { Object.values(B.sqs).forEach((b) => b.classList.remove('last')); B.paint(); B.slide(re, 0, 420); B.sqs[re.from].classList.add('last'); B.sqs[re.to].classList.add('last'); }
          if (noteEl && !ended) noteEl.textContent = '最後の一手でチェックメイト！';
        });
        return;
      }
      let ok;
      if (ex.goal === 'mate' || ex.mode === 'line') ok = game.in_checkmate();
      else ok = ex.goal.includes(from + to);
      const note = ok ? null : (ex.goal === 'mate' || ex.mode === 'line' ? (game.in_check() ? `${m.san} はチェックだけど、逃げられる。` : `${m.san} はチェックになっていない。`) : null);
      setTimeout(() => {
        ctx.finish({ ok, answer: solutionSan(), note: note || (ok ? m.san + (game.in_checkmate() ? '（チェックメイト）' : '') : null) });
        if (!ok) setTimeout(() => { game.load(before); B.paint(); }, 900);
      }, 350);
    }
    api.check = () => {
      locked = true;
      const want = new Set(target);
      let ok = picked.size === want.size && [...picked].every((s) => want.has(s));
      for (const s of picked) B.sqs[s].classList.add(want.has(s) ? 'ok' : 'ng');
      for (const s of want) if (!picked.has(s)) B.sqs[s].classList.add('miss');
      Object.values(B.sqs).forEach((b) => b.classList.remove('pick'));
      const missN = [...want].filter((s) => !picked.has(s)).length; const extraN = [...picked].filter((s) => !want.has(s)).length;
      return { ok, note: ok ? null : `${missN ? `見落とし ${missN} マス（緑枠）` : ''}${missN && extraN ? '・' : ''}${extraN ? `行けないマス ${extraN}（赤）` : ''}` };
    };
    api.reveal = () => {
      locked = ended = true;
      if (ex.mode === 'squares') { for (const s of target) B.sqs[s].classList.add('miss'); return `緑枠の ${new Set(target).size} マス`; }
      return solutionSan();
    };
    api.lock = () => { locked = ended = true; };
    if (window.Chess) build();
    else {
      const ld = h('div', { class: 'empty' }, '盤面を読み込み中…'); wrap.append(ld);
      ensureChess().then((ok) => { ld.remove(); if (ok) build(); else wrap.append(h('div', { class: 'empty' }, 'チェス盤を読み込めませんでした。通信を確認して開き直してください。')); });
    }
    return api;
  }

  // 麻雀：何待ち
  function rWaits(ex, ctx, host) {
    const codes = MJ.parse(ex.hand); const c13 = MJ.counts(codes);
    const ws = MJ.waits(c13);
    host.append(handEl(codes));
    const suits = [...new Set(codes.map((x) => x[1]))].filter((s) => s !== 'z');
    const honors = [...new Set(codes.filter((x) => x[1] === 'z'))];
    const pal = h('div', { class: 'palette' }); const picked = new Set(); const btns = {};
    const mkBtn = (i) => { const b = h('button', { class: 'tbtn', 'aria-label': MJ.name(i), 'aria-pressed': 'false' }, tileEl(MJ.code(i))); b.onclick = () => { if (locked) return; if (picked.has(i)) picked.delete(i); else picked.add(i); b.classList.toggle('sel'); b.setAttribute('aria-pressed', String(picked.has(i))); ctx.ready(picked.size > 0); }; btns[i] = b; return b; };
    for (const s of suits) { const row = h('div', { class: 'prow' }); const base = MJ.SUITS.indexOf(s) * 9; for (let n = 0; n < 9; n++) row.append(mkBtn(base + n)); pal.append(row); }
    if (honors.length) { const row = h('div', { class: 'prow' }); honors.forEach((x) => row.append(mkBtn(MJ.idx(x)))); pal.append(row); }
    let locked = false;
    host.append(h('div', { class: 'palette-label' }, '待ちだと思う牌をすべてタップ'), pal);
    function detail() {
      const box = h('div', { class: 'fb-tiles' }, ...ws.map((t) => tileEl(MJ.code(t))), h('span', { class: 'num', style: 'margin-left:6px' }, `${ws.length}種 ${MJ.remaining(c13, ws)}枚`));
      const lines = ws.slice(0, 4).map((t) => { c13[t]++; const a = MJ.agari(c13); c13[t]--; return `${MJ.name(t)}：${MJ.describe(a)}`; });
      return h('div', {}, box, h('div', { class: 'fb-ex', style: 'margin-top:6px' }, lines.join('　')));
    }
    return {
      check: () => {
        locked = true; const want = new Set(ws);
        const ok = picked.size === want.size && [...picked].every((t) => want.has(t));
        for (const t of picked) btns[t].classList.add(want.has(t) ? 'right' : 'wrong');
        for (const t of want) if (!picked.has(t) && btns[t]) btns[t].classList.add('miss');
        return { ok, detail: detail(), answer: ok ? null : ws.map((t) => MJ.name(t)).join('・') };
      },
      reveal: () => { locked = true; for (const t of ws) if (btns[t]) btns[t].classList.add('miss'); return ws.map((t) => MJ.name(t)).join('・'); },
    };
  }
  // 麻雀：何切る
  function rDiscard(ex, ctx, host) {
    const codes = MJ.parse(ex.hand);
    const ds = MJ.discards(codes); const best = Math.max(...ds.map((d) => d.count));
    const bestSet = new Set(ds.filter((d) => d.count === best).map((d) => d.tile));
    const row = h('div', { class: 'hand' }); let sel = null; const btns = [];
    codes.forEach((c, k) => {
      const b = h('button', { class: 'tbtn', 'aria-label': MJ.name(c) + 'を切る' }, tileEl(c));
      b.onclick = () => { if (locked) return; btns.forEach((x) => x.classList.remove('sel')); b.classList.add('sel'); sel = MJ.idx(c); ctx.ready(true); };
      btns.push(b); row.append(b);
    });
    let locked = false;
    host.append(row, h('div', { class: 'palette-label' }, '切る牌をタップ（待ち枚数＝自分の手牌以外に残っている枚数）'));
    function table() {
      const t = h('table', { class: 'dtable' });
      [...ds].sort((a, b) => b.count - a.count).forEach((d) => {
        t.append(h('tr', {}, h('td', {}, '打 ', h('span', { class: 'mini' }, tileEl(MJ.code(d.tile)))), h('td', {}, h('span', { class: 'mini' }, ...d.waits.map((w) => tileEl(MJ.code(w))))), h('td', { class: 'num' }, `${d.count}枚${d.count === best ? ' ◎' : ''}`)));
      });
      return t;
    }
    return {
      check: () => {
        locked = true; const ok = bestSet.has(sel);
        btns.forEach((b, k) => { const i = MJ.idx(codes[k]); if (bestSet.has(i)) b.classList.add('right'); else if (i === sel) b.classList.add('wrong'); });
        const d = ds.find((x) => x.tile === sel);
        return { ok, note: d ? `選んだ打牌は ${d.waits.map((w) => MJ.name(w)).join('・')} 待ち ${d.count}枚` : 'その牌を切るとテンパイしない', answer: [...bestSet].map((i) => '打' + MJ.name(i)).join(' / '), detail: table() };
      },
      reveal: () => { locked = true; return [...bestSet].map((i) => '打' + MJ.name(i)).join(' / '); },
    };
  }

  // ---------- 設定 ----------
  const soundKind = () => (Clips.ok ? '録音' : Speech.off ? 'なし' : Speech.tts ? 'Claude の声' : Speech.web ? '端末の声' : 'なし') + (Clips.why ? '・' + Clips.why : '');
  function openSettings() {
    const bg = h('div', { class: 'sheet-bg', onclick: (e) => { if (e.target === bg) close(); } });
    const close = () => { bg.remove(); render(); };
    const sw = (key) => { const b = h('button', { class: 'switch' + (P[key] ? ' on' : ''), role: 'switch', 'aria-checked': String(!!P[key]) }); b.onclick = () => { P[key] = !P[key]; b.classList.toggle('on', P[key]); b.setAttribute('aria-checked', String(P[key])); saveSet(); }; return b; };
    const seg = h('div', { class: 'seg', role: 'group', 'aria-label': '1日の目標XP' });
    [10, 20, 30, 50].forEach((v) => { const b = h('button', { class: P.goal === v ? 'on' : '' }, v); b.onclick = () => { P.goal = v; [...seg.children].forEach((x) => x.classList.toggle('on', x === b)); saveSet(); }; seg.append(b); });
    let armed = false;
    const reset = h('button', { class: 'danger' }, '進捗をリセット');
    reset.onclick = () => { if (!armed) { armed = true; reset.textContent = 'もう一度押すと全部消えます'; return; } P = normalize({ goal: P.goal, sound: P.sound, reading: P.reading, autoplay: P.autoplay, hide: P.hide, resetAt: Date.now() }); L = null; save(); close(); };
    const syncEl = h('span', { 'data-sync': '' }); paintSync(syncEl);
    const subj = h('div', { class: 'subj' }, ...COURSES.filter((c) => c.id !== 'en').map((c) => { const b = h('button', { class: 'chip tog' + (P.hide[c.id] ? '' : ' on'), 'aria-pressed': String(!P.hide[c.id]) }, c.name); b.onclick = () => { if (P.hide[c.id]) delete P.hide[c.id]; else P.hide[c.id] = 1; b.classList.toggle('on', !P.hide[c.id]); b.setAttribute('aria-pressed', String(!P.hide[c.id])); saveSet(); }; return b; }));
    const sheet = h('div', { class: 'sheet', role: 'dialog', 'aria-label': '設定' },
      h('div', { class: 'srow' }, h('h3', {}, '設定'), h('button', { class: 'icon-btn', 'aria-label': '閉じる', onclick: close }, icon('close'))),
      h('div', { class: 'srow wrapr' }, h('div', { class: 'sl' }, h('b', {}, 'ホームに出す科目'), h('small', {}, '隠しても記録は消えない。英語は常に表示')), subj),
      h('div', { class: 'srow' }, h('div', { class: 'sl' }, h('b', {}, '1日の目標'), h('small', {}, 'レッスン1回で10〜20XP')), seg),
      h('div', { class: 'srow' }, h('div', { class: 'sl' }, h('b', {}, '効果音'), h('small', {}, '正解・不正解の音')), sw('sound')),
      h('div', { class: 'srow' }, h('div', { class: 'sl' }, h('b', {}, '英語の自動読み上げ'), h('small', {}, (canSpeak() ? '問題が出たら発音を流す' : 'この環境では音声が使えません') + `（いまの音：${soundKind()}）`)), sw('autoplay')),
      h('div', { class: 'srow' }, h('div', { class: 'sl' }, h('b', {}, 'モンゴル語の読みを表示'), h('small', {}, 'ローマ字とカナ（目安）')), sw('reading')),
      (() => { const pv = h('small', { class: P.mnCyr ? 'cyr' : null }, P.mnCyr || '物語と自己紹介で使う'); const inp = h('input', { class: 'tin', type: 'text', value: P.mnName || '', placeholder: 'ひらがな', 'aria-label': 'モンゴル語での名前（ひらがな）' }); inp.addEventListener('input', () => { const c = kana2cyr(inp.value); pv.className = c ? 'cyr' : ''; pv.textContent = c || 'ひらがなかカタカナで'; }); inp.addEventListener('change', () => { if (inp.value.trim() && setMnName(inp.value)) pv.textContent = P.mnCyr; }); return h('div', { class: 'srow' }, h('div', { class: 'sl' }, h('b', {}, 'モンゴル語での名前'), pv), inp); })(),
      h('div', { class: 'srow' }, h('div', { class: 'sl' }, h('b', {}, '麻雀の卓を3Dで表示'), h('small', {}, '牌・山・河を立体で。重い端末ではオフに')), (() => { const b = h('button', { class: 'switch' + (P.mj3d !== false ? ' on' : ''), role: 'switch', 'aria-checked': String(P.mj3d !== false) }); b.onclick = () => { P.mj3d = P.mj3d === false; b.classList.toggle('on', P.mj3d !== false); b.setAttribute('aria-checked', String(P.mj3d !== false)); if (P.mj3d) Mahjong3D.prepare(); saveSet(); }; return b; })()),
      h('div', { class: 'srow' }, h('div', { class: 'sl' }, h('b', {}, '麻雀の局の合間に英語を1問'), h('small', {}, 'とばしてもいい。音は勝手に鳴らない')), (() => { const b = h('button', { class: 'switch' + (P.mjEn !== false ? ' on' : ''), role: 'switch', 'aria-label': '麻雀の局の合間に英語を1問', 'aria-checked': String(P.mjEn !== false) }); b.onclick = () => { P.mjEn = P.mjEn === false; b.classList.toggle('on', P.mjEn !== false); b.setAttribute('aria-checked', String(P.mjEn !== false)); saveSet(); }; return b; })()),
      h('div', { class: 'srow' }, h('div', { class: 'sl' }, h('b', {}, 'チェス盤を3Dで表示'), h('small', {}, '立体の駒と盤。スマホでは平面のほうが見やすい')), (() => { const b = h('button', { class: 'switch' + (P.board3d === true ? ' on' : ''), role: 'switch', 'aria-checked': String(P.board3d === true) }); b.onclick = () => { P.board3d = P.board3d !== true; b.classList.toggle('on', P.board3d === true); b.setAttribute('aria-checked', String(P.board3d === true)); if (P.board3d) Chess3D.load(); saveSet(); }; return b; })()),
      h('div', { class: 'srow' }, h('div', { class: 'sl' }, h('b', {}, '保存先'), syncEl)),
      h('div', { class: 'srow' }, h('div', { class: 'sl' }, h('b', {}, '最長連続'), h('small', { class: 'num' }, `${P.best}日`)), reset));
    bg.append(sheet); document.body.append(bg);
    document.onkeydown = (e) => { if (e.key === 'Escape') { e.preventDefault(); close(); } };
  }

  /*__MNSTORY__*/

  /*__TOEIC__*/

  /*__PLAY__*/

  // ---------- 起動 ----------
  const clipsReady = initClips(() => voiceCheck()), speechReady = initSpeech(); // 録音とブラウザ音声の有無は同期で決まるので、最初の描画より前に呼ぶ
  render();
  if (location.hash.length > 1 && location.hash !== '#home') navFromHash(location.hash.slice(1));
  setTimeout(getSampler, 800);
  let voices0 = [canSpeak(), canSpeak('mn')].join(); // 音声の有無が変わったときだけ描き直す
  const voiceCheck = () => { const v = [canSpeak(), canSpeak('mn')].join(); if (v !== voices0) { voices0 = v; if (quietView()) render(); } };
  speechReady.then(voiceCheck); clipsReady.then(voiceCheck);
  initSync();
  setTimeout(ensureChess, 1500);
})();
