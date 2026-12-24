// ブラウザで動かす検査の共通部品（playwright が要る）
// index.html に内部関数の窓口 window.__T を足した一時ファイルを作り、偽のクラウド・偽の音声・ずらせる時計を差しこんで開く
const { chromium } = require('playwright'); const fs = require('fs'), os = require('os'), path = require('path'); const { clipBook } = require('./clipbook.js');
const ROOT = path.join(__dirname, '..');
const mod = (f) => { try { return fs.readFileSync(path.join(__dirname, 'node_modules', f), 'utf8'); } catch { return ''; } };
const NAMES = ('TS TD BANDS WBY BY_ID COURSES srsTouch srsDue srsKnown srsAt wordBox wordCounts wordTouch freshWords newLeft wordsDue dailyPlan startDaily startCheck startMock startMockRev ' +
  'startToeicReview startPart startWords startDict mockScore mockAvg mergeProgress mergeToeic normalize pickQs poolOf RESERVED exById dictDiff dictEx plainWords plain similarity dayNo nowMin today ' +
  'daysAgo phaseNow accOf histPush addMistake exKey hashOf pausedOf openLesson startLesson nextLesson lessonsOf go render save saveSet Sync Speech canSpeak stopSpeech qLeft stable bare again openSettings Clips clipHas clipParts AUDIO soundsOf buildLesson srsLesson wordEx p2Ex setEx dictPool AI CP MP MJ MJG Eng startMJ chessTap boardEl sideQuestion newSide newQuiz reviewEx p5Ex mjRefresh').split(' ');

function instrumented() {
  let html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'); const mark = '  // ---------- 起動 ----------';
  if (html.split(mark).length !== 2) throw new Error('起動の目印が見つからない');
  html = html.replace(mark, () => `  window.__T = { ${NAMES.join(', ')}, getP: () => P, setP: (x) => { P = x; }, getL: () => L };\n${mark}`);
  const f = path.join(os.tmpdir(), 'yorozu-dojo-test.html'); fs.writeFileSync(f, html); return f;
}

// 端末をまたいで共有する偽のクラウド。fail に符号を入れると、その失敗を返す
const cloud = () => ({ docs: new Map(), writes: 0, reads: 0, delay: 0, fail: null });

async function device(browser, o = {}) {
  const ctx = await browser.newContext({ viewport: o.viewport || { width: 390, height: 844 }, deviceScaleFactor: o.dsf || 1, colorScheme: o.scheme || 'light', hasTouch: true });
  const page = await ctx.newPage(); const errs = [];
  page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/fonts|ERR_|net::/.test(m.text())) errs.push('console: ' + m.text()); });
  const c = o.cloud;
  if (c) await page.exposeFunction('__db', async (op, p, v) => {
    if (c.delay) await new Promise((r) => { setTimeout(r, c.delay); });
    if (c.fail) return { code: c.fail };
    if (op === 'set') { c.writes++; c.docs.set(p, v); return {}; }
    c.reads++; return { v: c.docs.has(p) ? c.docs.get(p) : null };
  });
  await page.addInitScript(({ hasDb, tts, sample, off, noVoice, deadVoice }) => {
    const RD = Date; let shift = off || +(sessionStorage.getItem('__shift') || 0);
    class D extends RD { constructor(...a) { if (a.length) super(...a); else super(RD.now() + shift); } static now() { return RD.now() + shift; } }
    window.Date = D; window.__shiftDays = (d) => { shift = d * 864e5; sessionStorage.setItem('__shift', String(shift)); };
    if (noVoice) { Object.defineProperty(window, 'speechSynthesis', { value: undefined, configurable: true }); delete window.speechSynthesis; delete window.SpeechSynthesisUtterance; }
    // deadVoice：読み上げの機能はあるのに、何も鳴らさず、何も知らせてこない端末
    if (deadVoice) Object.defineProperty(window, 'speechSynthesis', { value: { getVoices: () => [], speak: () => { window.__asked = (window.__asked || 0) + 1; }, cancel() {}, addEventListener() {} }, configurable: true });
    const err = (code) => Object.assign(new Error(code), { code });
    const db = { doc: (p) => ({
      get: async () => { const r = await window.__db('get', p); if (r.code) throw err(r.code); return { exists: r.v != null, data: () => (r.v == null ? undefined : JSON.parse(r.v)) }; },
      set: async (v) => { const r = await window.__db('set', p, JSON.stringify(v)); if (r.code) throw err(r.code); },
    }) };
    let stopNow = null; window.__spoken = [];
    const voice = {
      speak: (x) => new Promise((res, rej) => { if (stopNow) stopNow(); window.__spoken.push(x); const n = Array.isArray(x) ? x.length : 1; const t = setTimeout(() => { stopNow = null; res(); }, n * (tts === true ? 120 : tts)); stopNow = () => { clearTimeout(t); stopNow = null; rej(err('stopped')); }; }),
      stop: () => { if (stopNow) stopNow(); }, languages: async () => ['en'],
    };
    window.__playing = () => !!stopNow;
    const ask = async () => ({ text: '（テストの解説）' }); ask.json = async () => sample;
    if (hasDb || tts || sample) window.claude = { use: async (n) => (n === 'db' ? (hasDb ? db : null) : n === 'user' ? (hasDb ? { id: async () => 'u_test' } : null) : n === 'tts' ? (tts ? voice : null) : n === 'sample' ? (sample ? ask : null) : null) };
  }, { hasDb: !!c, tts: o.tts || 0, sample: o.sample || null, off: (o.days || 0) * 864e5, noVoice: !!o.noVoice, deadVoice: !!o.deadVoice });
  // clips：録音のファイルごと、ふつうのサイトとして開く。iPhone と同じく「押した瞬間に鳴らした audio だけが、あとから自動で鳴る」決まりにし、鳴らした音を記録する（再生は16倍速）
  if (o.clips) await page.addInitScript(({ noBlob }) => {
    let pressed = false; window.addEventListener('click', (e) => { if (e.isTrusted) { pressed = true; setTimeout(() => { pressed = false; }, 0); } }, true);
    const blobs = new Map(), free = new WeakSet(), mk = URL.createObjectURL.bind(URL), play = HTMLMediaElement.prototype.play; window.__plays = [];
    URL.createObjectURL = (b) => { const u = mk(b); blobs.set(u, b); return u; };
    HTMLMediaElement.prototype.play = function () {
      if (pressed) free.add(this); if (!free.has(this)) { window.__blocked = (window.__blocked || 0) + 1; return Promise.reject(new DOMException('押していない', 'NotAllowedError')); }
      if (noBlob && this.src.startsWith('blob:')) return Promise.reject(new DOMException('blob は鳴らせない', 'NotSupportedError'));
      window.__plays.push({ src: this.src, rate: this.playbackRate, blob: blobs.get(this.src) }); window.__audio = this; const r = play.call(this); this.playbackRate = 16; return r;
    };
  }, { noBlob: !!o.noBlob });
  if (o.saved) await page.addInitScript((s) => { if (!localStorage.getItem('yorozu-dojo-v1')) localStorage.setItem('yorozu-dojo-v1', s); }, JSON.stringify(o.saved));
  await page.route(/cdnjs|jsdelivr/, (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: /three/.test(r.request().url()) ? mod('three/build/three.min.js') : mod('chess.js/chess.js') }));
  await page.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  const file = instrumented(); const gone = o.clips && o.clips.test ? o.clips : null; // clips に正規表現（か test を持つもの）を渡すと、当てはまるファイルだけ読めない
  if (o.clips) await page.route('https://dojo.test/**', (r) => {
    const f = new URL(r.request().url()).pathname.slice(1);
    if (!f) return r.fulfill({ status: 200, contentType: 'text/html', body: fs.readFileSync(file) });
    const at = path.join(ROOT, f); if (!/^audio\/[\w.-]+\.mp3$/.test(f) || !fs.existsSync(at) || (gone && gone.test(f))) return r.fulfill({ status: 404, body: '' });
    return r.fulfill({ status: 200, contentType: 'audio/mpeg', body: fs.readFileSync(at) });
  });
  const url = (o.clips ? 'https://dojo.test/' : 'file://' + file) + (o.hash || '');
  await page.goto(url); await ready(page, o.wait ?? 250);
  return { ctx, page, errs, url, close: () => ctx.close() };
}

let book = null;
// 前に聞いたあとで鳴った音を [{ rate, clips: [{ text, packs }] }] で返す（無音だけのものは数えない）
async function heard(page) {
  const raw = await page.evaluate(() => Promise.all(window.__plays.splice(0).map(async (x) => ({ rate: x.rate, data: x.src.startsWith('data:'), b: await new Promise((r) => { if (!x.blob) { r(x.src.split(',')[1]); return; } const f = new FileReader(); f.onload = () => r(f.result.split(',')[1]); f.readAsDataURL(x.blob); }) }))));
  book = book || clipBook(); return raw.map((x) => ({ rate: x.rate, data: x.data, clips: book.read(Buffer.from(x.b, 'base64')) })).filter((x) => x.clips.length);
}

// いまの問題に答える。ok=false ならわざと間違える。答えたあとの「つづける」まで押す
async function answer(page, ok = true) {
  const e = await page.evaluate(() => { const L = window.__T.getL(), q = L && L.queue[0]; return !document.querySelector('.lesson') || !q ? null : { t: q.t, a: q.a, quick: !!q.quick, n: (q.choices || []).length, qs: q.set && q.set.qs.map((x) => x.a), words: q.words, text: q.text, uid: q._uid }; });
  if (!e) return null;
  const alt = (a, n) => (a + 1) % n;
  if (e.t === 'mc') await page.locator('.choices > .choice').nth(ok ? e.a : alt(e.a, e.n)).click();
  else if (e.t === 'p1' || e.t === 'p2') await page.locator('.abc > .choice').nth(ok ? e.a : alt(e.a, e.n)).click();
  else if (e.t === 'set') for (let i = 0; i < e.qs.length; i++) await page.locator('.mq').nth(i).locator('.choice').nth(ok ? e.qs[i] : alt(e.qs[i], 4)).click();
  else if (e.t === 'dict') await page.fill('.type-in', ok ? e.text : 'zzz');
  else if (e.t === 'type') await page.fill('.type-in', ok ? e.a : 'zzz');
  else if (e.t === 'order' || e.t === 'spell') { // 答えの順にタイルを押す
    const n = e.words.length; if (ok) await page.evaluate(({ a, sep }) => { let rest = a; const tiles = [...document.querySelectorAll('.bank .wtile')]; const nm = (s) => s.toLowerCase().replace(/[.,!?;:]/g, '').trim(); const want = sep ? nm(rest).split(/\s+/) : [...nm(rest)]; for (const w of want) { const t = tiles.find((x) => !x.classList.contains('ghost') && nm(x.textContent) === w); if (t) t.click(); } }, { a: e.a, sep: e.t === 'order' }); else for (let i = 0; i < n; i++) await page.locator('.bank .wtile').nth(i).click();
  } else if (e.t === 'pairs') { await page.evaluate(() => { const [l, r] = document.querySelectorAll('.colp'); [...l.children].forEach((b) => { b.click(); [...r.children].find((x) => x.dataset.i === b.dataset.i).click(); }); }); await page.waitForTimeout(320); }
  else if (e.t !== 'card') { await page.locator('.lfoot button', { hasText: 'わからない' }).click(); await page.locator('.lfoot .cta').click(); return e; }
  if (e.quick) return e;
  if (e.t !== 'pairs') await page.locator('.lfoot .cta').first().click();
  if (await page.locator('.lfoot.good, .lfoot.bad').count()) { e.right = await page.locator('.lfoot.good').count() > 0; await page.locator('.lfoot .cta').click(); }
  return e;
}
async function finish(page, f = () => true, max = 80) { let n = 0; while (n < max && await page.locator('.lesson').count()) { const r = await answer(page, f(n)); if (!r) break; n++; } return n; }

// 開き直して、画面が出るまで待つ（重い機械でも時間切れにならないように、固定の待ち時間だけに頼らない）
const ready = (page, ms) => page.waitForFunction(() => window.__T && document.getElementById('app').children.length > 0).then(() => page.waitForTimeout(ms));
// 検査用のブラウザは、何本も並べて動かすと、開き直した瞬間に localStorage を丸ごと失くすことがある（80回に1回ほど）。
// アプリの知らない目印まで消えるので、アプリのせいではない。目印も消えたときだけ、直前の中身に戻して開き直し、そう表示する
const reload = async (page, ms = 250) => {
  const kept = await page.evaluate(() => { localStorage.setItem('__mark', '1'); return Object.entries(localStorage); }); await page.reload();
  if (!(await page.evaluate(() => localStorage.getItem('__mark')))) {
    console.log('  （ブラウザが保存を失くしたので、戻して開き直した）');
    await page.addInitScript((kept) => { if (localStorage.getItem('__mark')) return; localStorage.clear(); for (const [k, v] of kept) localStorage.setItem(k, v); }, kept); await page.reload();
  }
  await ready(page, ms);
};

module.exports = { chromium, device, cloud, answer, finish, reload, heard, ROOT };
