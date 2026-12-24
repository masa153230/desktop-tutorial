  // ================= フリープレイ（app.js の中に組み込まれる） =================
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  function statsOf(k) {
    P.stats = P.stats || {};
    if (k === 'chess') { const s = P.stats.chess || (P.stats.chess = {}); for (const l of [1, 2, 3, 4, 5]) s[l] = s[l] || { w: 0, d: 0, l: 0 }; return s; }
    return P.stats.mj || (P.stats.mj = { games: 0, ranks: [0, 0, 0, 0], agari: 0, houju: 0, hands: 0, best: null, pt: 0 });
  }
  const playSet = (k, v) => { P.play = P.play || {}; P.play[k] = v; P.playAt = P.playAt || {}; P.playAt[k] = Date.now(); };
  function playCards() {
    if (P.hide.ch && P.hide.mj) return null;
    const cs = statsOf('chess'); const ms = statsOf('mj');
    const lv = [1, 2, 3, 4, 5]; const w = lv.reduce((a, l) => a + cs[l].w, 0), all = lv.reduce((a, l) => a + cs[l].w + cs[l].d + cs[l].l, 0);
    const resume = P.play && P.play.chess;
    return h('div', { class: 'playcards' },
      P.hide.ch ? null : h('button', { class: 'pcard', style: `background:${cdeep('ch')}`, onclick: () => go({ name: 'chess' }) },
        h('span', { class: 'big' }, '♞︎'), h('b', {}, 'チェス対局'),
        h('span', {}, resume ? `対局の途中（${CLEVELS[resume.level - 1].name}）` : all ? `${all}局 ${w}勝` : 'CPU 5段階・対局後に解析')),
      P.hide.mj ? null : h('button', { class: 'pcard', style: `background:${cdeep('mj')}`, onclick: () => go({ name: 'mjplay' }) },
        h('span', { class: 'big mjbig' }, '中'), h('b', {}, '麻雀 CPU3人'),
        h('span', {}, P.play && P.play.mj ? `途中の対局（${P.play.mj.kyoku}）` : ms.games ? `${ms.games}戦 トップ${ms.ranks[0]}回` : '鳴き・槓・赤ドラありの本ルール')));
  }
  function playTopbar(title, chipText, onBack, extra) {
    return h('div', { class: 'topbar' }, h('div', { class: 'wrap' },
      h('button', { class: 'icon-btn', 'aria-label': '戻る', onclick: onBack }, icon('back')),
      h('h2', {}, title), extra || null, chipText ? h('span', { class: 'chip' }, chipText) : null));
  }
  async function copyText(text, btn) {
    try { await navigator.clipboard.writeText(text); btn.textContent = 'コピーしました'; }
    catch { const ta = h('textarea', { class: 'type-in', readonly: true, style: 'min-height:90px;margin-top:8px' }); ta.value = text; btn.after(ta); ta.select(); btn.textContent = '選択したのでコピーしてください'; }
  }

  // ---------------- チェス ----------------
  const CLEVELS = [
    { v: 1, name: '入門', note: 'ときどき大きなミスをする' },
    { v: 2, name: '初級', note: '駒をタダではくれない' },
    { v: 3, name: '中級', note: '4手先まで読む' },
    { v: 4, name: '上級', note: '1.5秒しっかり読む（定跡あり）' },
    { v: 5, name: '最強', note: '3.5秒フルに読む。勝てたら本物' },
  ];
  const CLOCKS = [{ v: 'none', name: 'なし' }, { v: '10+0', name: '10分' }, { v: '5+3', name: '5分+3秒' }, { v: '3+2', name: '3分+2秒' }];
  const OPENINGS = [
    ['e4', 'キングズ・ポーン'], ['d4', 'クイーンズ・ポーン'], ['c4', 'イングリッシュ・オープニング'], ['Nf3', 'レティ・オープニング'],
    ['e4 e5', 'オープン・ゲーム'], ['e4 e5 Nf3 Nc6 Bc4', 'イタリアン・ゲーム'], ['e4 e5 Nf3 Nc6 Bb5', 'ルイ・ロペス（スペイン）'],
    ['e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O', 'ルイ・ロペス：クローズド'],
    ['e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Nxe4 d4 Nd6', 'ルイ・ロペス：ベルリン・ディフェンス'],
    ['e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O', 'イタリアン：ジュオコ・ピアノ'],
    ['e4 e5 Nf3 Nc6 Bc4 Nf6 d3 Be7 O-O O-O', 'ツー・ナイツ・ディフェンス'],
    ['e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 bxc6', 'スコッチ・ゲーム'],
    ['e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4 d4 d5', 'ペトロフ・ディフェンス'],
    ['e4 e5 Nf3 d6 d4 Nf6 Nc3 Nbd7', 'フィリドール・ディフェンス'],
    ['e4 e5 Nc3 Nf6 f4 d5', 'ウィーン・ゲーム'], ['e4 e5 f4 exf4 Nf3 g5', 'キングズ・ギャンビット'],
    ['e4 c5', 'シシリアン・ディフェンス'],
    ['e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e5', 'シシリアン：ナイドルフ'],
    ['e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be3 Bg7', 'シシリアン：ドラゴン'],
    ['e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 e5 Ndb5 d6', 'シシリアン：スヴェシニコフ'],
    ['e4 c5 Nf3 e6 d4 cxd4 Nxd4 a6 Nc3 Qc7', 'シシリアン：カン'], ['e4 c5 c3 Nf6 e5 Nd5 d4 cxd4', 'シシリアン：アラピン'],
    ['e4 e6', 'フレンチ・ディフェンス'], ['e4 e6 d4 d5 Nc3 Bb4 e5 c5', 'フレンチ：ウィナワー'], ['e4 e6 d4 d5 e5 c5 c3 Nc6', 'フレンチ：アドバンス'],
    ['e4 c6', 'カロ・カン・ディフェンス'], ['e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6', 'カロ・カン：クラシカル'], ['e4 c6 d4 d5 e5 Bf5 Nf3 e6', 'カロ・カン：アドバンス'],
    ['e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6', 'スカンジナビアン・ディフェンス'], ['e4 d6 d4 Nf6 Nc3 g6', 'ピルツ・ディフェンス'],
    ['e4 Nf6 e5 Nd5 d4 d6', 'アレヒン・ディフェンス'], ['e4 g6 d4 Bg7 Nc3 d6', 'モダン・ディフェンス'],
    ['d4 d5 c4', 'クイーンズ・ギャンビット'], ['d4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O', 'クイーンズ・ギャンビット辞退'],
    ['d4 d5 c4 dxc4 Nf3 Nf6 e3 e6', 'クイーンズ・ギャンビット受諾'], ['d4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4', 'スラブ・ディフェンス'],
    ['d4 d5 Nf3 Nf6 Bf4 e6 e3 c5', 'ロンドン・システム'], ['d4 Nf6 Bf4 d5 e3 e6', 'ロンドン・システム'],
    ['d4 Nf6 c4 e6 Nc3 Bb4 e3 O-O', 'ニムゾ・インディアン'], ['d4 Nf6 c4 e6 Nf3 b6 g3 Bb7', 'クイーンズ・インディアン'],
    ['d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O', 'キングズ・インディアン'], ['d4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4 Nxc3', 'グリュンフェルド'],
    ['d4 f5 g3 Nf6 Bg2 e6', 'ダッチ・ディフェンス'], ['c4 e5 Nc3 Nf6 g3 d5', 'イングリッシュ：逆シシリアン'], ['c4 c5 Nc3 Nc6 g3 g6', 'イングリッシュ：シンメトリカル'],
    ['Nf3 d5 g3 Nf6 Bg2 c6', 'レティ・オープニング'],
  ].map(([l, n]) => [l.split(' '), n]);
  function openingName(sans) {
    let best = null;
    for (const [line, name] of OPENINGS) { if (line.length <= sans.length && line.every((m, i) => sans[i] === m) && (!best || line.length >= best[0].length)) best = [line, name]; }
    return best ? best[1] : null;
  }
  function bookMove(sans) {
    if (sans.length >= 16) return null;
    const cands = OPENINGS.filter(([line]) => line.length > sans.length && sans.every((m, i) => line[i] === m)).map(([line]) => line[sans.length]);
    return cands.length ? pick(cands) : null;
  }
  // エンジンは Web Worker で動かす（画面を止めない）。だめならメインスレッドで
  const Eng = (() => {
    let w = null, seq = 0; const pend = new Map();
    const fallback = (cmd, args) => new Promise((res) => setTimeout(() => res(ChessAI[cmd](...args)), 30));
    try {
      const src = `${makeChessEngine.toString()}\nconst E = makeChessEngine();\nself.onmessage = (e) => { const { id, cmd, args } = e.data; let r = null; try { r = E[cmd](...args); } catch (err) { r = { error: String(err) }; } self.postMessage({ id, r }); };`;
      w = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
      w.onmessage = (e) => { const p = pend.get(e.data.id); if (p) { pend.delete(e.data.id); p.res(e.data.r); } };
      w.onerror = () => { const all = [...pend.values()]; pend.clear(); w = null; all.forEach((p) => fallback(p.cmd, p.args).then(p.res)); };
    } catch { w = null; }
    return {
      call(cmd, ...args) { if (!w) return fallback(cmd, args); return new Promise((res) => { const id = ++seq; pend.set(id, { res, cmd, args }); w.postMessage({ id, cmd, args }); }); },
    };
  })();
  const CP = { game: null, color: 'w', level: 3, sel: null, hint: null, thinking: false, promo: null, resignArmed: false, newArmed: false, over: null, pickColor: 'w', pickLevel: 3, pickClock: 'none', clock: null, evalOn: false, evalCp: null, flip: false, review: null, viewPly: null, timer: null };
  const PIECE_JA = { k: 'キング', q: 'クイーン', r: 'ルーク', b: 'ビショップ', n: 'ナイト', p: 'ポーン' };
  const prevFens = (g) => { const tmp = new window.Chess(); const out = [tmp.fen()]; for (const m of g.history()) { tmp.move(m); out.push(tmp.fen()); } out.pop(); return out.slice(-100); };

  function chessView() {
    if (!window.Chess) {
      app.append(playTopbar('チェス対局', null, () => go({ name: 'home' })), h('div', { class: 'wrap empty' }, '盤面を読み込み中…'));
      ensureChess().then((ok) => { if (view.name !== 'chess') return; if (ok) render(); else { const e = app.querySelector('.empty'); if (e) e.textContent = 'チェス盤を読み込めませんでした。通信を確認して開き直してください。'; } });
      return;
    }
    if (!CP.game && P.play && P.play.chess) resumeChess();
    if (!CP.game) return chessSetup();
    chessGame();
  }
  function resumeChess() {
    const s = P.play.chess; const g = new window.Chess();
    for (const m of s.moves || []) if (!g.move(m)) break;
    CP.gameId = Date.now(); Object.assign(CP, { game: g, color: s.color, level: s.level, sel: null, hint: null, thinking: false, promo: null, over: null, resignArmed: false, newArmed: false, clock: s.clock || null, review: null, viewPly: null, evalCp: null });
    if (CP.clock) CP.clock.last = Date.now();
  }
  function chessSetup() {
    const st = statsOf('chess');
    const root = h('div', { class: 'wrap setup', style: cvars('ch') });
    root.append(h('div', { class: 'sec-title' }, '相手の強さ'));
    const lv = h('div', { class: 'opt-list', role: 'radiogroup', 'aria-label': '相手の強さ' });
    for (const L2 of CLEVELS) {
      const s = st[L2.v];
      lv.append(h('button', { class: 'opt' + (CP.pickLevel === L2.v ? ' on' : ''), role: 'radio', 'aria-checked': String(CP.pickLevel === L2.v), onclick: () => { CP.pickLevel = L2.v; render(); } },
        h('span', { class: 'sl' }, h('b', {}, `Lv${L2.v} ${L2.name}`), h('small', {}, L2.note)), h('small', { class: 'num' }, `${s.w}勝 ${s.d}分 ${s.l}敗`)));
    }
    root.append(lv, h('div', { class: 'sec-title' }, 'あなたの色'));
    const seg = h('div', { class: 'seg wide', role: 'group', 'aria-label': 'あなたの色' });
    for (const [v, t] of [['w', '白（先手）'], ['b', '黒（後手）'], ['r', 'おまかせ']]) seg.append(h('button', { class: CP.pickColor === v ? 'on' : '', onclick: () => { CP.pickColor = v; render(); } }, t));
    root.append(seg, h('div', { class: 'sec-title' }, '持ち時間'));
    const seg2 = h('div', { class: 'seg wide', role: 'group', 'aria-label': '持ち時間' });
    for (const c of CLOCKS) seg2.append(h('button', { class: CP.pickClock === c.v ? 'on' : '', onclick: () => { CP.pickClock = c.v; render(); } }, c.name));
    root.append(seg2, h('button', { class: 'cta', onclick: startChess }, '対局をはじめる'),
      h('p', { class: 'note' }, '駒をタップ→行き先をタップ（つまんで動かしてもいい）。待った・ヒント・評価バーあり。終局後は全手をエンジンで解析して、悪手と正解手を見せます。'));
    app.append(playTopbar('チェス対局', null, () => go({ name: 'home' })), root);
  }
  function startChess() {
    const color = CP.pickColor === 'r' ? (rand() < 0.5 ? 'w' : 'b') : CP.pickColor;
    let clock = null;
    if (CP.pickClock !== 'none') { const [m, inc] = CP.pickClock.split('+').map(Number); clock = { w: m * 60000, b: m * 60000, inc: inc * 1000, last: Date.now(), label: CP.pickClock }; }
    CP.gameId = Date.now(); Object.assign(CP, { game: new window.Chess(), color, level: CP.pickLevel, sel: null, hint: null, thinking: false, promo: null, over: null, resignArmed: false, newArmed: false, clock, review: null, viewPly: null, evalCp: null, flip: false });
    persistChess(); render();
  }
  function persistChess() {
    playSet('chess', CP.game && !CP.over ? { moves: CP.game.history(), color: CP.color, level: CP.level, clock: CP.clock ? { w: CP.clock.w, b: CP.clock.b, inc: CP.clock.inc, label: CP.clock.label } : null } : null);
    save();
  }
  function tickClock() {
    const c = CP.clock; if (!c || CP.over || !CP.game) return;
    const now = Date.now(); const t = CP.game.turn(); c[t] -= now - c.last; c.last = now;
    if (c[t] <= 0) { c[t] = 0; finishChess(t === CP.color ? 'flag' : 'cpuflag'); return; }
    document.querySelectorAll('[data-clock]').forEach((el) => { const side = el.dataset.clock; el.textContent = fmtClock(c[side]); el.classList.toggle('run', side === t); el.classList.toggle('low', c[side] < 20000); });
  }
  const fmtClock = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  function pressClock(mover) { const c = CP.clock; if (!c) return; const now = Date.now(); c[mover] -= now - c.last; c[mover] += c.inc; c.last = now; }
  async function aiMove() {
    if (CP.thinking || !CP.game || CP.over) return;
    CP.thinking = true; const g = CP.game; const fen = g.fen(); render();
    let mv = null;
    const sans = g.history();
    const bm = CP.level >= 2 || rand() < 0.5 ? bookMove(sans) : null;
    if (bm) { await wait(650); const t = new window.Chess(fen); const r = t.move(bm); if (r) mv = { from: r.from, to: r.to, promotion: r.promotion }; }
    if (!mv) [mv] = await Promise.all([Eng.call('best', fen, CP.level, prevFens(g)), wait(650)]); // すぐ読み終わっても、自分の手が着くのを見届けてから動かす
    if (view.name !== 'chess' || CP.game !== g || g.fen() !== fen || CP.over) { CP.thinking = false; return; }
    await wait(0);
    if (mv && mv.from) { pressClock(g.turn()); g.move({ from: mv.from, to: mv.to, promotion: mv.promotion }); sfx('piece'); }
    CP.thinking = false;
    afterMove();
  }
  function afterMove() {
    CP.hint = null; CP.sel = null; CP.resignArmed = false; CP.newArmed = false;
    if (CP.game.game_over()) return finishChess(null);
    persistChess(); render();
    if (CP.evalOn) refreshEval();
  }
  async function refreshEval() { const g = CP.game; const fen = g.fen(); const r = await Eng.call('analyze', fen, 250, prevFens(g)); if (CP.game === g && g.fen() === fen) { CP.evalCp = r; if (view.name === 'chess' && !CP.thinking) render(); } }
  function finishChess(kind) {
    const g = CP.game; let res, why;
    if (kind === 'resign') { res = 'l'; why = '投了'; }
    else if (kind === 'flag') { res = 'l'; why = '時間切れ'; }
    else if (kind === 'cpuflag') { res = 'w'; why = 'CPUの時間切れ'; }
    else if (g.in_checkmate()) { res = g.turn() === CP.color ? 'l' : 'w'; why = 'チェックメイト'; }
    else { res = 'd'; why = g.in_stalemate() ? 'ステイルメイト' : g.in_threefold_repetition() ? '同じ局面が3回' : g.insufficient_material() ? '詰ませる駒が足りない' : '50手ルール'; }
    const xp = res === 'w' ? 10 + CP.level * 5 : res === 'd' ? 8 + CP.level : 5;
    statsOf('chess')[CP.level][res]++;
    CP.over = { res, why, xp }; CP.thinking = false;
    awardXP(xp); persistChess(); sfx(res === 'w' ? 'done' : 'bad'); render();
  }
  function chessTap(sq, dropped) {
    const g = CP.game;
    if (CP.over || CP.thinking || g.turn() !== CP.color || CP.promo || CP.viewPly != null) return;
    if (CP.sel) {
      const mv = g.moves({ square: CP.sel, verbose: true }).filter((m) => m.to === sq);
      if (mv.length) {
        if (mv.some((m) => m.promotion)) { CP.promo = { from: CP.sel, to: sq }; render(); return; }
        pressClock(g.turn()); g.move({ from: CP.sel, to: sq }); CP.dropped = !!dropped; sfx('piece'); afterMove(); return;
      }
    }
    const p = g.get(sq);
    CP.sel = p && p.color === CP.color && CP.sel !== sq ? sq : null;
    render();
  }
  function capturedBy(g, color) {
    const start = { p: 8, n: 2, b: 2, r: 2, q: 1 }; const now = { p: 0, n: 0, b: 0, r: 0, q: 0 };
    const opp = color === 'w' ? 'b' : 'w';
    for (const row of g.board()) for (const x of row) if (x && x.color === opp && x.type !== 'k') now[x.type]++;
    const list = []; let val = 0; const V = { p: 1, n: 3, b: 3, r: 5, q: 9 };
    for (const t of ['q', 'r', 'b', 'n', 'p']) { const n = Math.max(0, start[t] - now[t]); for (let i = 0; i < n; i++) list.push(pieceEl(t, opp)); val += n * V[t]; }
    return { list, val };
  }
  const evalText = (r) => (r == null ? '' : r.mate != null ? `M${Math.abs(r.mate)}${r.mate > 0 ? '（白）' : '（黒）'}` : `${r.score > 0 ? '+' : ''}${(r.score / 100).toFixed(1)}`);
  const winPct = (cp) => 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
  const cpOf = (r) => (r.mate != null ? Math.sign(r.mate) * 10000 : r.score);
  function chessGame() {
    const g0 = CP.game;
    // 解析中の手の表示（viewPly）なら、その局面を盤に出す
    let g = g0; let reviewMove = null;
    if (CP.viewPly != null) { g = new window.Chess(); const hs = g0.history(); for (let i = 0; i < CP.viewPly; i++) g.move(hs[i]); reviewMove = CP.review && CP.review.moves[CP.viewPly - 1]; }
    const flip = (CP.color === 'b') !== CP.flip; const myTurn = g0.turn() === CP.color && !CP.over;
    const canGrab = (sq) => !CP.over && !CP.thinking && CP.viewPly == null && !CP.promo && g0.turn() === CP.color && (g.get(sq) || {}).color === CP.color;
    const B = use3d() ? board3dAdapter(g, flip, chessTap, 'game:' + CP.gameId, canGrab) : boardEl(g, flip, chessTap, canGrab);
    if (P.board3d === true && !window.THREE) Chess3D.load().then((ok) => { if (ok && view.name === 'chess') render(); });
    const hist = g.history({ verbose: true }); const last = hist[hist.length - 1];
    if (last) { B.sqs[last.from].classList.add('last'); B.sqs[last.to].classList.add('last'); }
    // 1手進んだときだけ、その手を滑らせて見せる（描き直しをまたいでも途中から続ける。つまんで置いた自分の手は、もう着いている）
    const was = CP.shown, now = performance.now(), key = CP.gameId + ':' + hist.length; CP.shown = { id: CP.gameId, n: hist.length };
    if (last && was && was.id === CP.gameId && was.n === hist.length - 1) CP.slide = { key, at: now, ms: CP.dropped ? 0 : last.color === CP.color ? 260 : 420 };
    CP.dropped = false;
    if (g.in_check()) for (const [n, b] of Object.entries(B.sqs)) { const p = g.get(n); if (p && p.type === 'k' && p.color === g.turn()) b.classList.add('chk'); }
    if (CP.hint) { B.sqs[CP.hint.from].classList.add('hint'); B.sqs[CP.hint.to].classList.add('hint'); }
    if (reviewMove && reviewMove.best && reviewMove.cls !== 'best') { const bb = reviewMove.best; if (B.sqs[bb.from]) { B.sqs[bb.from].classList.add('hint'); B.sqs[bb.to].classList.add('hint'); } }
    if (CP.sel && CP.viewPly == null) {
      B.sqs[CP.sel].classList.add('sel');
      const seen = new Set();
      g.moves({ square: CP.sel, verbose: true }).forEach((m) => { if (seen.has(m.to)) return; seen.add(m.to); B.sqs[m.to].append(h('span', { class: 'dot' + (m.captured ? ' cap' : '') })); });
    }
    const mine = capturedBy(g, CP.color), theirs = capturedBy(g, CP.color === 'w' ? 'b' : 'w');
    const diff = mine.val - theirs.val;
    const lvName = `Lv${CP.level} ${CLEVELS[CP.level - 1].name}`;
    const oppC = CP.color === 'w' ? 'b' : 'w';
    const strip = (name, cap, d, color) => h('div', { class: 'cplayer' },
      h('span', { class: 'nm' }, h('span', { class: 'turn' }, h('i', { class: color })), name, CP.thinking && color === oppC ? h('span', { class: 'thinking' }, '考え中') : null),
      h('span', { class: 'caps' }, ...cap.list, d > 0 ? h('small', { class: 'num' }, ' +' + d) : null),
      CP.clock ? h('span', { class: 'clock num' + (g0.turn() === color && !CP.over ? ' run' : ''), 'data-clock': color }, fmtClock(CP.clock[color])) : null);
    const root = h('div', { class: 'wrap cplay', style: cvars('ch') });
    const name = openingName(g0.history());
    if (name) root.append(h('div', { class: 'opening' }, name));
    root.append(strip(`CPU（${lvName}）`, theirs, -diff, oppC));
    const bw = h('div', { class: 'board-wrap' + (CP.evalOn ? ' with-eval' : '') });
    if (CP.evalOn) {
      const r = CP.viewPly != null && CP.review ? CP.review.evals[CP.viewPly] : CP.evalCp;
      const wp = r ? winPct(cpOf(r)) : 50;
      const bar = h('div', { class: 'evalbar' + (flip ? ' flip' : ''), title: evalText(r) }, h('i', { style: `height:${wp}%` }), h('span', { class: 'num' }, evalText(r)));
      bw.append(bar);
    }
    bw.append(B.el); root.append(bw);
    root.append(strip('あなた', mine, diff, CP.color));
    if (CP.promo) {
      const row = h('div', { class: 'promo', role: 'group', 'aria-label': '昇格する駒' });
      for (const t of ['q', 'r', 'b', 'n']) row.append(h('button', { class: 'pc-btn', 'aria-label': PIECE_JA[t], onclick: () => { const pr = CP.promo; CP.promo = null; pressClock(g0.turn()); g0.move({ from: pr.from, to: pr.to, promotion: t }); afterMove(); } }, pieceEl(t, CP.color)));
      row.append(h('button', { class: 'sbtn', onclick: () => { CP.promo = null; render(); } }, 'やめる'));
      root.append(h('div', { class: 'cstatus' }, '昇格する駒を選んでください'), row);
    } else if (!CP.over) {
      const status = CP.thinking || !myTurn ? 'CPUが考え中…' : g0.in_check() ? 'チェックされています！' : 'あなたの番';
      root.append(h('div', { class: 'cstatus' + (g0.in_check() && myTurn ? ' warn' : '') }, status, CP.hint ? h('span', { class: 'hinttext' }, `　ヒント：${CP.hint.san}`) : null));
    }
    if (CP.over) root.append(chessOverPanel(g0));
    else {
      const canUndo = !CP.thinking && g0.history().length >= (CP.color === 'w' ? 1 : 2) && !CP.clock;
      const btn = (label, on, f, cls = '') => h('button', { class: 'sbtn ' + cls, disabled: !on, onclick: f }, label);
      root.append(h('div', { class: 'cbtns' },
        btn('待った', canUndo, () => { g0.undo(); if (g0.turn() !== CP.color) g0.undo(); CP.sel = null; CP.hint = null; persistChess(); render(); if (CP.evalOn) refreshEval(); }),
        btn('ヒント', myTurn && !CP.thinking, async (e) => { e.target.textContent = '考え中…'; const fen = g0.fen(); const m = await Eng.call('best', fen, 'hint', prevFens(g0)); if (m && CP.game === g0 && g0.fen() === fen) { const t2 = new window.Chess(fen); const mv = t2.move({ from: m.from, to: m.to, promotion: m.promotion }); CP.hint = { from: m.from, to: m.to, san: mv ? mv.san : '' }; render(); } }),
        btn(CP.evalOn ? '評価バー○' : '評価バー', true, () => { CP.evalOn = !CP.evalOn; render(); if (CP.evalOn) refreshEval(); }, CP.evalOn ? 'on' : ''),
        btn('盤を反転', true, () => { CP.flip = !CP.flip; render(); }),
        btn(B.is3d ? '2D表示' : '3D表示', true, () => { P.board3d = !B.is3d; saveSet(); render(); }),
        B.is3d ? btn('視点を変える', true, () => Chess3D.topView()) : null,
        btn(CP.newArmed ? '本当に新しく' : '新しく', true, () => { if (!CP.newArmed) { CP.newArmed = true; render(); return; } CP.game = null; CP.over = null; persistChess(); render(); }, CP.newArmed ? 'warn' : ''),
        btn(CP.resignArmed ? '本当に投了' : '投了', !CP.thinking, () => { if (!CP.resignArmed) { CP.resignArmed = true; render(); return; } finishChess('resign'); }, CP.resignArmed ? 'warn' : '')));
      if (CP.clock) root.append(h('p', { class: 'note' }, '持ち時間ありの対局では待ったは使えません。'));
    }
    root.append(moveList(g0));
    app.append(playTopbar('チェス対局', lvName, () => { CP.sel = null; go({ name: 'home' }); }), root);
    if (B.mount) B.mount();
    if (CP.slide && CP.slide.key === key) B.slide(last, now - CP.slide.at, CP.slide.ms);
    const ml = root.querySelector('.movelist'); if (ml && CP.viewPly == null) ml.scrollTop = ml.scrollHeight;
    clearInterval(CP.timer); if (CP.clock && !CP.over) CP.timer = setInterval(() => { if (view.name === 'chess') tickClock(); else clearInterval(CP.timer); }, 250);
    if (!CP.over && g0.turn() !== CP.color && !CP.thinking) aiMove();
  }
  function moveList(g0) {
    const sans = g0.history(); const box = h('div', { class: 'movelist', 'aria-label': '棋譜' });
    if (!sans.length) { box.textContent = '棋譜はここに出ます'; return box; }
    const marks = CP.review ? CP.review.moves : null;
    for (let i = 0; i < sans.length; i++) {
      if (i % 2 === 0) box.append(h('span', { class: 'mno' }, `${i / 2 + 1}.`));
      const mk = marks && marks[i] ? marks[i].mark : '';
      const el = h(CP.review ? 'button' : 'span', { class: 'mv' + (CP.viewPly === i + 1 ? ' cur' : '') + (mk ? ' m-' + marks[i].cls : '') }, sans[i] + mk);
      if (CP.review) el.onclick = () => { CP.viewPly = i + 1; render(); };
      box.append(el);
    }
    return box;
  }
  function chessOverPanel(g0) {
    const t = { w: 'あなたの勝ち！', l: 'CPUの勝ち', d: '引き分け' }[CP.over.res];
    const panel = h('div', { class: 'cover' }, h('h3', {}, t), h('p', {}, `${CP.over.why} ・ +${CP.over.xp} XP`));
    const rv = CP.review;
    if (!rv) panel.append(h('button', { class: 'cta', onclick: () => runReview(g0) }, '全手を解析する'));
    else if (rv.running) panel.append(h('div', { class: 'goalbar' }, h('i', { style: `width:${Math.round(rv.done / rv.total * 100)}%;background:var(--c-ch)` })), h('p', { class: 'note' }, `解析中… ${rv.done}/${rv.total}`));
    else {
      panel.append(h('div', { class: 'acc' },
        h('div', {}, h('div', { class: 'lbl' }, 'あなたの精度'), h('b', { class: 'num' }, `${rv.acc[CP.color]}%`)),
        h('div', {}, h('div', { class: 'lbl' }, 'CPUの精度'), h('b', { class: 'num' }, `${rv.acc[CP.color === 'w' ? 'b' : 'w']}%`)),
        h('div', {}, h('div', { class: 'lbl' }, '悪手・大悪手'), h('b', { class: 'num' }, `${rv.count.mistake}・${rv.count.blunder}`))));
      panel.append(evalGraph(rv));
      const nav = h('div', { class: 'cbtns nav' },
        h('button', { class: 'sbtn', onclick: () => { CP.viewPly = 0; render(); } }, '|◀'),
        h('button', { class: 'sbtn', onclick: () => { CP.viewPly = Math.max(0, (CP.viewPly ?? g0.history().length) - 1); render(); } }, '◀'),
        h('button', { class: 'sbtn', onclick: () => { CP.viewPly = Math.min(g0.history().length, (CP.viewPly ?? 0) + 1); render(); } }, '▶'),
        h('button', { class: 'sbtn', onclick: () => { const i = rv.moves.findIndex((m, k) => k >= (CP.viewPly ?? 0) && m.color === CP.color && (m.cls === 'blunder' || m.cls === 'mistake')); if (i >= 0) { CP.viewPly = i + 1; render(); } } }, '次の悪手'));
      panel.append(nav);
      const cur = CP.viewPly ? rv.moves[CP.viewPly - 1] : null;
      if (cur) { panel.append(h('p', { class: 'note' }, `${Math.ceil(CP.viewPly / 2)}${CP.viewPly % 2 ? '.' : '...'} ${cur.san}：${cur.label}${cur.cls !== 'best' && cur.bestSan ? `　最善は ${cur.bestSan}（緑のマス）` : ''}`)); if (['inacc', 'mistake', 'blunder'].includes(cur.cls)) { const ply = CP.viewPly; panel.append(explainEl(`chess:${CP.gameId}:${ply}`, 'なぜ悪手？（Claude が解説）', () => promptChess(ply))); } }
      else panel.append(h('p', { class: 'note' }, '棋譜の手をタップするとその局面と最善手を表示します。'));
    }
    const pgnBtn = h('button', { class: 'sbtn' }, '棋譜（PGN）をコピー');
    pgnBtn.onclick = () => { g0.header('Event', 'よろず道場', 'White', CP.color === 'w' ? 'あなた' : 'CPU Lv' + CP.level, 'Black', CP.color === 'b' ? 'あなた' : 'CPU Lv' + CP.level, 'Result', CP.over.res === 'd' ? '1/2-1/2' : (CP.over.res === 'w') === (CP.color === 'w') ? '1-0' : '0-1'); copyText(g0.pgn(), pgnBtn); };
    panel.append(h('div', { class: 'row2' }, h('button', { class: 'cta', onclick: () => { CP.game = null; CP.over = null; CP.review = null; CP.viewPly = null; render(); } }, 'もう1局'), h('button', { class: 'cta alt', onclick: () => go({ name: 'home' }) }, 'ホーム')), pgnBtn);
    return panel;
  }
  function evalGraph(rv) {
    const W = 300, H = 70; const n = rv.evals.length;
    const y = (r) => H / 2 - (winPct(cpOf(r)) - 50) / 50 * (H / 2 - 2);
    const pts = rv.evals.map((r, i) => `${(i / Math.max(1, n - 1)) * W},${y(r).toFixed(1)}`).join(' ');
    const sel = CP.viewPly != null ? (CP.viewPly / Math.max(1, n - 1)) * W : null;
    const marks = rv.moves.map((m, i) => (m.cls === 'blunder' || m.cls === 'mistake') ? `<circle cx="${((i + 1) / Math.max(1, n - 1)) * W}" cy="${y(rv.evals[i + 1]).toFixed(1)}" r="3" fill="${m.cls === 'blunder' ? 'var(--bad)' : 'var(--gold)'}"/>` : '').join('');
    const el = h('div', { class: 'evalgraph', role: 'img', 'aria-label': '評価値の推移' });
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><rect width="${W}" height="${H}" fill="var(--surface-2)"/><polygon points="0,${H} ${pts} ${W},${H}" fill="var(--eval-white)"/><line x1="0" x2="${W}" y1="${H / 2}" y2="${H / 2}" stroke="var(--line)" stroke-width="1"/><polyline points="${pts}" fill="none" stroke="var(--c-ch)" stroke-width="1.6"/>${marks}${sel != null ? `<line x1="${sel}" x2="${sel}" y1="0" y2="${H}" stroke="var(--accent)" stroke-width="1.5"/>` : ''}</svg>`;
    el.onclick = (e) => { const r = el.getBoundingClientRect(); CP.viewPly = Math.round((e.clientX - r.left) / r.width * (n - 1)); render(); };
    return el;
  }
  async function runReview(g0) {
    const sans = g0.history(); const t = new window.Chess(); const fens = [t.fen()];
    for (const m of sans) { t.move(m); fens.push(t.fen()); }
    CP.review = { running: true, done: 0, total: fens.length, evals: [], moves: [] }; render();
    const evals = [];
    for (let i = 0; i < fens.length; i++) {
      const tt = new window.Chess(fens[i]);
      if (tt.in_checkmate()) evals.push({ score: tt.turn() === 'w' ? -30000 : 30000, mate: tt.turn() === 'w' ? -0.5 : 0.5, best: null });
      else if (tt.game_over()) evals.push({ score: 0, mate: null, best: null });
      else evals.push(await Eng.call('analyze', fens[i], 220, fens.slice(Math.max(0, i - 100), i)));
      if (CP.game !== g0) return;
      CP.review.done = i + 1; if (view.name === 'chess' && (i % 3 === 0 || i === fens.length - 1)) render();
    }
    const moves = []; const accSum = { w: 0, b: 0 }, accN = { w: 0, b: 0 }; const count = { mistake: 0, blunder: 0 };
    for (let i = 0; i < sans.length; i++) {
      const color = i % 2 === 0 ? 'w' : 'b'; const sgn = color === 'w' ? 1 : -1;
      const before = winPct(sgn * cpOf(evals[i])), after = winPct(sgn * cpOf(evals[i + 1]));
      const drop = Math.max(0, before - after);
      const acc = Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * drop) - 3.1669));
      accSum[color] += acc; accN[color]++;
      const best = evals[i].best; const tt = new window.Chess(fens[i]); const played = tt.move(sans[i]);
      const isBest = best && played && best.from === played.from && best.to === played.to;
      let cls, mark = '', label;
      if (isBest || drop < 2) { cls = 'best'; label = isBest ? '最善手' : '好手'; }
      else if (drop < 5) { cls = 'good'; label = '悪くない'; }
      else if (drop < 10) { cls = 'inacc'; mark = '?!'; label = '疑問手'; }
      else if (drop < 20) { cls = 'mistake'; mark = '?'; label = '悪手'; }
      else { cls = 'blunder'; mark = '??'; label = '大悪手'; }
      if (color === CP.color && cls === 'mistake') count.mistake++; if (color === CP.color && cls === 'blunder') count.blunder++;
      let bestSan = '';
      if (best) { const t2 = new window.Chess(fens[i]); const r = t2.move({ from: best.from, to: best.to, promotion: best.promotion }); bestSan = r ? r.san : ''; }
      moves.push({ san: sans[i], color, cls, mark, label: `${label}（勝率 ${before.toFixed(0)}% → ${after.toFixed(0)}%）`, best, bestSan });
    }
    CP.review = { running: false, evals, moves, count, fens, acc: { w: Math.round(accSum.w / Math.max(1, accN.w)), b: Math.round(accSum.b / Math.max(1, accN.b)) } };
    CP.viewPly = null; CP.evalOn = true;
    if (view.name === 'chess') render();
  }

  // ---------------- 麻雀 ----------------
  const SEATN = ['あなた', '下家', '対面', '上家'];
  const MP = { g: null, ui: { kind: 'idle' }, length: 'tonpu', hints: true, reveal: false, callPrompt: true, aka: true, quitArmed: false, en: null, ask: false };
  const fmt = (n) => n.toLocaleString('ja-JP');
  const tT = (t, cls = '') => { const el = tileEl(MJ.code(t)); if (cls) el.className += ' ' + cls; return el; };
  function tId(id, cls = '') {
    const t = id >> 2; const red = MP.g ? MP.g.isRed(id) : MJG.RED.has(id);
    return h('span', { class: 'tile' + (red ? ' aka' : '') + (cls ? ' ' + cls : ''), title: MJ.name(t) + (red ? '（赤）' : ''), html: MJ.svg(t, red) });
  }
  function meldEl(m, owner) {
    const box = h('span', { class: 'meld' });
    if (m.kind === 'ankan') { m.ids.forEach((id, i) => box.append(i === 0 || i === 3 ? h('span', { class: 'tile back' }) : tId(id))); return box; }
    const rel = (m.from - owner + 4) % 4;
    const others = m.ids.filter((id) => id !== m.called && id !== m.added);
    const seq = others.map((id) => tId(id));
    const called = tId(m.called, 'side');
    const pos = m.kind === 'chi' || rel === 3 ? 0 : rel === 2 ? 1 : seq.length;
    seq.splice(pos, 0, called);
    if (m.kind === 'kakan') seq.splice(pos + 1, 0, tId(m.added, 'side'));
    seq.forEach((x) => box.append(x));
    return box;
  }
  // 他家が鳴いたら：卓の上に札（誰が・何を・誰の捨て牌で、何を切ったか）を出して、読めるだけ待つ。急ぐときは卓をタップ。
  // MP.news は手牌の上の1行にも使い、自分が次に切るまで残す。
  const CALLJA = { chi: 'チー', pon: 'ポン', minkan: 'カン', ankan: 'カン', kakan: 'カン' }, CALLMS = 1800, CALLOUTMS = 1300;
  const holdMJ = (ms) => new Promise((done) => { const end = () => { clearTimeout(t); if (MP.hurry === end) MP.hurry = null; done(); }; const t = setTimeout(end, ms); MP.hurry = end; });
  function newsCard(n) {
    const m = n.meld; const src = m.kind === 'ankan' ? '同じ牌4枚' : m.kind === 'kakan' ? 'ポンに1枚足した' : `${SEATN[m.from]}の捨て牌`;
    return h('div', { class: `mjnews s${n.seat}` + (Date.now() - n.at < 80 ? ' in' : ''), role: 'status' },
      h('b', {}, `${SEATN[n.seat]}が`, h('em', {}, CALLJA[m.kind])), meldEl(m, n.seat),
      n.out == null ? h('span', { class: 'nl' }, src) : h('span', { class: 'nl out' }, tId(n.out), 'を切った'),
      h('small', {}, 'タップで次へ'));
  }
  const newsLine = (n) => h('span', { class: 'newsline' }, h('b', {}, SEATN[n.seat] + ' ' + CALLJA[n.meld.kind]), ...(n.meld.kind === 'chi' ? n.meld.ids : n.meld.ids.slice(0, 1)).map((id) => tId(id)), n.out == null ? null : ['→', tId(n.out)]);
  function mjView() { if (!MP.g) return mjSetup(); mjTable(); }
  function mjSetup() {
    const st = statsOf('mj');
    if (P.mj3d !== false) Mahjong3D.prepare();
    const root = h('div', { class: 'wrap setup', style: cvars('mj') });
    root.append(h('p', { class: 'note' }, 'CPU3人との4人打ち。一般的なリーチ麻雀のルール：鳴き（チー・ポン・カン）、赤ドラ3枚、槓ドラ・裏ドラ・一発・嶺上・槍槓・海底・河底、喰いタン・後付けあり、喰い替え禁止、ダブロンあり、途中流局（九種九牌・四風連打・四家立直・四槓散了・三家和）、流し満貫、ダブル役満。25000点持ち30000点返し、ウマ10-30。'));
    root.append(h('div', { class: 'sec-title' }, '長さ'));
    const seg = h('div', { class: 'seg wide', role: 'group', 'aria-label': '長さ' });
    for (const [v, t] of [['tonpu', '東風戦'], ['hanchan', '半荘戦'], ['single', '1局だけ']]) seg.append(h('button', { class: MP.length === v ? 'on' : '', onclick: () => { MP.length = v; render(); } }, t));
    root.append(seg);
    const sw = (key, label, sub) => { const b = h('button', { class: 'switch' + (MP[key] ? ' on' : ''), role: 'switch', 'aria-checked': String(MP[key]) }); b.onclick = () => { MP[key] = !MP[key]; render(); }; return h('div', { class: 'srow' }, h('div', { class: 'sl' }, h('b', {}, label), h('small', {}, sub)), b); };
    root.append(sw('hints', 'ヒントを出す', '何シャンテンか・おすすめの打牌・待ち・フリテン・役なし警告'));
    root.append(sw('callPrompt', '鳴きの確認を出す', 'オフにするとチー・ポンの確認を全部スキップ（ロンは必ず聞く）'));
    root.append(sw('aka', '赤ドラあり', '5萬・5筒・5索に1枚ずつ'));
    root.append(sw('reveal', '相手の手牌を見る', '練習用。CPUの狙いや待ちが分かる'));
    const saved = P.play && P.play.mj;
    if (saved) root.append(h('button', { class: 'cta', onclick: () => startMJ(saved) }, `続きから（${saved.kyoku}・${saved.honba}本場・あなた ${fmt(saved.scores[0])}点）`), h('button', { class: 'cta alt', onclick: () => { playSet('mj', null); save(); startMJ(); } }, '新しく始める'));
    else root.append(h('button', { class: 'cta', onclick: () => startMJ() }, '対局をはじめる'));
    if (st.games) {
      const avg = (st.ranks.reduce((a, n, i) => a + n * (i + 1), 0) / st.games).toFixed(2);
      root.append(h('div', { class: 'statline' }, `${st.games}戦　1位${st.ranks[0]}・2位${st.ranks[1]}・3位${st.ranks[2]}・4位${st.ranks[3]}　平均順位 ${avg}　通算 ${st.pt > 0 ? '+' : ''}${(st.pt || 0).toFixed(1)}pt`, h('div', {}, `和了率 ${st.hands ? Math.round(st.agari / st.hands * 100) : 0}%・放銃率 ${st.hands ? Math.round(st.houju / st.hands * 100) : 0}%`), st.best ? h('div', {}, `最高の手：${st.best.name}（${fmt(st.best.total)}点）`) : null));
    }
    app.append(playTopbar('麻雀 フリープレイ', null, () => go({ name: 'home' })), root);
  }
  function mjRefresh() { if (view.name === 'mjplay') { const y = window.scrollY; render(); window.scrollTo(0, y); } }
  function startMJ(resume) {
    MP.log = resume && resume.log ? resume.log : newLog(); MP.review = null; MP.peek = false;
    MP.en = (resume && resume.en) || newSide(); MP.ask = false;
    if (resume) { MP.length = resume.rules.length; MP.aka = resume.rules.aka; }
    const human = {
      onTurn: (g, seat, opts) => new Promise((resolve) => {
        const p = g.players[0];
        if (p.riichi && !opts.tsumo && !opts.ankan.length) { MP.ui = { kind: 'auto' }; mjRefresh(); setTimeout(() => resolve({ type: 'discard', id: p.drawn }), 600); return; }
        MP.ui = { kind: 'turn', opts, resolve, riichiMode: false }; mjRefresh();
      }),
      onRon: (g, seat, id) => new Promise((resolve) => { MP.ui = { kind: 'ron', id, resolve }; sfx('good'); mjRefresh(); }),
      onCall: (g, seat, id, o) => new Promise((resolve) => { if (!MP.callPrompt) return resolve(null); MP.ui = { kind: 'call', id, o, resolve }; mjRefresh(); }),
    };
    const g = new MJG.Game({
      rules: { length: MP.length, aka: MP.aka }, resume: resume || null,
      agents: [human, MJG.cpuAgent(), MJG.cpuAgent(), MJG.cpuAgent()],
      hooks: {
        emit: (ev, seat, meld) => {
          if (MP.g !== g || ev === 'result') return;
          if (ev === 'start') { MP.news = MP.card = null; playSet('mj', Object.assign(g.snapshot(), { log: MP.log, en: MP.en })); save(); }
          let text = null;
          if (ev === 'discard') { const rv = g.players[seat].river[g.players[seat].river.length - 1]; if (rv && rv.riichi) { text = 'リーチ'; if (seat === 0 && MP.log) MP.log.riichi++; } if (seat !== 0) sfx('tile'); }
          if (ev === 'discard' && seat === 0) MP.news = MP.card = null;
          else if (ev === 'discard' && MP.card && MP.card.seat === seat) MP.card.out = g.lastDiscard.id;
          if (ev === 'call') { text = CALLJA[meld.kind]; sfx('tile'); if (seat === 0 && MP.log) MP.log.calls++; }
          if (ev === 'kan') text = 'カン';
          if (meld && seat !== 0) { MP.news = MP.card = { seat, meld, out: null, at: Date.now() }; text = null; }
          if (text) { MP.shout = { seat, text, until: Date.now() + 1100 }; setTimeout(() => { if (MP.g === g) mjRefresh(); }, 1150); }
          if (!['turn', 'ron', 'call', 'auto'].includes(MP.ui.kind)) MP.ui = { kind: 'idle' }; mjRefresh();
        },
        sleep: (kind, seat) => {
          if (kind === 'start' && MP.ask && MP.g === g) { // 次の局が配られ、保存も済んだところで1問。ここで閉じても、前の局の結果は消えない
            MP.ask = false; let ex = null; try { ex = sideQuestion(MP.en); } catch { /* 出せなくても、対局は続ける */ }
            if (ex) return new Promise((resolve) => { MP.ui = { kind: 'en', ex, resolve, at: Date.now(), pick: -1 }; mjRefresh(); }).then(() => wait(450));
          }
          if (kind === 'call') return seat === 0 ? wait(250) : holdMJ(CALLMS);
          const card = MP.g === g && kind === 'discard' && MP.card && MP.card.seat === seat ? MP.card : null; // 鳴いた人の1打
          if (card) return holdMJ(CALLOUTMS).then(() => { if (MP.card === card) MP.card = null; });
          if (kind === 'discard') return holdMJ(seat === 0 ? 600 : 700); // 1打ずつ目で追える間。急ぐときは卓をタップ
          return wait(450);
        },
        pause: (r) => new Promise((resolve) => {
          if (MP.g !== g) return resolve(); MP.card = null;
          if (r.type === 'end') finishMJ(g, r);
          else logResult(g, r);
          if (r.type !== 'end' && r.wins) {
            const mine = r.wins.find((w) => w.winner === 0);
            if (mine) { const st = statsOf('mj'); if (!st.best || mine.ev.total > st.best.total) st.best = { total: mine.ev.total, name: mine.ev.yaku.filter((y) => !/ドラ/.test(y[0])).map((y) => y[0]).join('・') }; sfx('done'); }
            else if (r.from === 0) sfx('bad');
          }
          if (r.wins) MP.shout = { seat: r.wins[0].winner, text: r.type === 'ron' ? 'ロン' : 'ツモ', until: Date.now() + 1500 };
          MP.ui = { kind: r.type === 'end' ? 'end' : 'result', r, resolve, at: Date.now() }; mjRefresh();
        }),
      },
    });
    MP.g = g; MP.ui = { kind: 'idle' }; MP.quitArmed = false; MP.news = MP.card = null;
    g.run(); // 最初の await まで同期で進み、配牌が済んでから画面を出す
    go({ name: 'mjplay' });
  }
  function quitMJ() {
    const g = MP.g; if (g) { g.aborted = true; const r = MP.ui.resolve; MP.ui = { kind: 'idle' }; if (r) r(null); }
    MP.g = null; playSet('mj', null); save(); go({ name: 'home' });
  }
  function finishMJ(g, r) {
    const st = statsOf('mj'); const rank = r.rank.indexOf(0);
    st.games++; st.ranks[rank]++; st.agari += g.stats.agari[0]; st.houju += g.stats.houju[0]; st.hands += g.stats.hands; st.pt = Math.round(((st.pt || 0) + r.pts[0]) * 10) / 10;
    const xp = g.rules.length === 'single' ? [15, 10, 8, 6][rank] : g.rules.length === 'hanchan' ? [50, 35, 25, 15][rank] : [30, 20, 15, 10][rank];
    r.xp = xp; awardXP(xp); playSet('mj', null); MP.review = MP.log; save();
  }
  // ---- 振り返り（麻雀）：自分の判断を記録して、終局後にまとめて見せる ----
  const newLog = () => ({ eff: 0, match: 0, misses: [], defTurns: 0, foldOK: 0, pushes: [], dealins: [], wins: [], riichi: 0, calls: 0 });
  const tn = (t) => MJ.name(t);
  const tl = (ts) => ts.map(tn).join('・');
  function logDiscard(g, id, opts) {
    const me = g.players[0]; const Lg = MP.log; if (me.riichi || !Lg) return;
    const pool = me.hand.filter((x) => !opts.forbidden.includes(x >> 2));
    const e = MJG.efficiency(g, 0, me.hand);
    const valid = e.opts.filter((o) => pool.some((x) => (x >> 2) === o.t)); if (!valid.length) return;
    const minS = Math.min(...valid.map((o) => o.s)); const top = valid.filter((o) => o.s === minS); const maxU = Math.max(...top.map((o) => o.uke));
    const best = top.filter((o) => o.uke === maxU); const ch = valid.find((o) => o.t === (id >> 2)); if (!ch) return;
    const threats = MJG.threatsOf(g, 0);
    const snap = { kyoku: g.kyokuName(), turn: me.river.length + 1, hand: me.hand.slice().sort((a, b) => a - b), melds: me.melds.map((m) => Object.assign({}, m)), chosen: ch.t, chosenS: ch.s, chosenUke: ch.uke, chosenTiles: ch.tiles, best: best.map((o) => o.t), bestS: minS, bestUke: maxU, bestTiles: best[0].tiles };
    if (!threats.length) {
      Lg.eff++;
      if (ch.s === minS && ch.uke === maxU) Lg.match++;
      else { snap.loss = (ch.s - minS) * 40 + (maxU - ch.uke); if (snap.loss >= 4) { Lg.misses.push(snap); Lg.misses.sort((a, b) => b.loss - a.loss); Lg.misses.length = Math.min(Lg.misses.length, 12); } }
    } else if (minS >= 1) {
      Lg.defTurns++;
      const sf = (t) => MJG.safety(g, 0, t); const maxSafe = Math.max(...valid.map((o) => sf(o.t))); const mine = sf(ch.t);
      if (minS >= 2 && mine < maxSafe - 10) { Lg.pushes.push(Object.assign(snap, { safety: mine, safest: valid.filter((o) => sf(o.t) === maxSafe).map((o) => o.t), threats: threats.map((s) => SEATN[s]) })); Lg.pushes.length = Math.min(Lg.pushes.length, 10); }
      else Lg.foldOK++;
    }
  }
  function logResult(g, r) {
    const Lg = MP.log; if (!Lg || !r.wins) return;
    const mine = r.wins.find((w) => w.winner === 0);
    if (mine) Lg.wins.push({ kyoku: r.kyoku, total: mine.ev.total, yaku: mine.ev.yaku.map((y) => y[0]).join('・') });
    if (r.type === 'ron' && r.from === 0) {
      const w = r.wins[0]; const wp = g.players[w.winner]; const me = g.players[0];
      const riverT = wp.river.map((rv) => rv.id >> 2); const myT = [...new Set(me.hand.map((x) => x >> 2))];
      const gen = myT.filter((t) => riverT.includes(t) || (wp.safe && wp.safe.has(t)));
      Lg.dealins.push({ kyoku: r.kyoku, tile: r.tile, winner: SEATN[w.winner], pts: w.ev.total, riichi: wp.riichi, open: wp.melds.some((m) => m.kind !== 'ankan'), hand: [...me.hand, r.id].sort((a, b) => a - b), shanten: MJG.shanten(MJG.countsId(me.hand), me.melds.length), river: riverT, genbutsu: gen, yaku: w.ev.yaku.map((y) => y[0]).join('・') });
    }
  }
  function handRowMarked(ids, bad, good) {
    const row = h('div', { class: 'hand small' }); let badDone = false;
    ids.forEach((id) => { const t = id >> 2; let cls = ''; if (!badDone && t === bad) { cls = 'bad'; badDone = true; } else if (good.includes(t)) cls = 'good'; row.append(tId(id, cls)); });
    return row;
  }
  const meldText = (ms) => (ms && ms.length ? ms.map((m) => ({ chi: 'チー', pon: 'ポン', minkan: '明槓', ankan: '暗槓', kakan: '加槓' }[m.kind] + tl(m.ids.map((x) => x >> 2)))).join('、') : 'なし');
  const COACH = 'あなたは日本の麻雀教室の先生です。生徒は麻雀を覚えたばかりの初心者です。下の「計算結果」だけを根拠に、日本語で3〜5文で説明してください。書かれていない他家の手牌や手順を想像で作らないこと。専門用語（受け入れ・両面・嵌張・孤立牌・現物・筋など）には短い補足を付け、最後に「次から気をつけること」を1文で。';
  function promptMiss(m) {
    return `${COACH}\n\n【場面】${m.kyoku} ${m.turn}巡目、誰もリーチしていない\n【手牌（14枚）】${tl(m.hand.map((x) => x >> 2))}\n【副露】${meldText(m.melds)}\n【生徒が切った牌】${tn(m.chosen)} → ${m.chosenS}シャンテン、受け入れ ${m.chosenUke}枚（${tl(m.chosenTiles) || 'なし'}）\n【計算上いちばん良い打牌】${tl(m.best)} → ${m.bestS}シャンテン、受け入れ ${m.bestUke}枚（${tl(m.bestTiles) || 'なし'}）\n\n質問：なぜ${tn(m.chosen)}を切るのは損で、${tn(m.best[0])}を切るほうが良いのですか？`;
  }
  function promptPush(m) {
    return `${COACH}\n\n【場面】${m.kyoku} ${m.turn}巡目、${m.threats.join('・')}がリーチ（またはテンパイ気配）\n【生徒の手牌（14枚）】${tl(m.hand.map((x) => x >> 2))}（この時点で${m.bestS}シャンテン）\n【生徒が切った牌】${tn(m.chosen)}（安全度 ${m.safety}／100）\n【手の中で一番安全な牌】${tl(m.safest)}\n\n質問：まだ${m.bestS}シャンテンなのに${tn(m.chosen)}を切るのはなぜ危ないのですか？ 押すか降りるかの考え方も教えてください。`;
  }
  function promptDealin(d) {
    return `${COACH}\n\n【場面】${d.kyoku}、生徒が${tn(d.tile)}を切って${d.winner}に放銃（${fmt(d.pts)}点、${d.riichi ? 'リーチ' : d.open ? '鳴いた手' : 'リーチなしの門前（ダマ）'}、役：${d.yaku}）\n【放銃前の生徒の手牌（14枚）】${tl(d.hand.map((x) => x >> 2))}（切ったあと${d.shanten}シャンテン）\n【${d.winner}の捨て牌】${tl(d.river) || 'なし'}\n【生徒の手にあった現物（${d.winner}が捨てた牌）】${tl(d.genbutsu) || 'なし'}\n\n質問：この放銃は避けられましたか？ どう考えればよかったですか？（${d.riichi ? '' : 'リーチがない相手への放銃は避けにくいこともあるので、その場合は正直にそう言ってください。'}）`;
  }
  function mjReview() {
    const R = MP.review || MP.log;
    const root = h('div', { class: 'wrap setup', style: cvars('mj') });
    const back = () => (MP.g ? go({ name: 'mjplay' }) : go({ name: 'home' }));
    if (!R) { root.append(h('p', { class: 'empty' }, 'まだ記録がありません。1局打つと振り返りが作られます。')); app.append(playTopbar('振り返り', null, back), root); return; }
    const pct = R.eff ? Math.round((R.match / R.eff) * 100) : 0;
    const cell = (l, v) => h('div', {}, h('div', { class: 'lbl' }, l), h('b', { class: 'num' }, v));
    root.append(h('div', { class: 'rv-sum' }, cell('牌効率の一致率', R.eff ? pct + '%' : '—'), cell('和了', R.wins.length + '回'), cell('放銃', R.dealins.length + '回'), cell('リーチ', R.riichi + '回'), cell('鳴き', R.calls + '回'), cell('降りの判断', R.defTurns ? Math.round((R.foldOK / R.defTurns) * 100) + '%' : '—')));
    root.append(h('p', { class: 'note' }, `一致率＝誰もリーチしていない場面で、あなたの打牌が「シャンテン数が進み、受け入れ枚数が最大」の牌と一致した割合（${R.match}/${R.eff}打）。60%台で初級、80%を超えれば牌効率はかなり身についています。降りの判断＝リーチや3副露の相手がいて自分が1シャンテン以上のとき、手の中で安全な牌を選べた割合。`));
    if (R.misses.length) {
      root.append(h('div', { class: 'rv-h' }, '牌効率で損した打牌'));
      const list = h('div', { class: 'rv-list' });
      R.misses.forEach((m, i) => {
        list.append(h('div', { class: 'rv-item' }, h('div', { class: 'note' }, `${m.kyoku} ${m.turn}巡目`), handRowMarked(m.hand, m.chosen, m.best),
          h('div', { class: 'rv-line' }, '切った：', tT(m.chosen), ` → ${sLabel(m.chosenS)}・受け入れ ${m.chosenUke}枚`),
          h('div', { class: 'rv-line' }, 'おすすめ：', ...m.best.slice(0, 3).map((t) => tT(t)), ` → ${sLabel(m.bestS)}・受け入れ ${m.bestUke}枚`),
          explainEl('mjmiss:' + JSON.stringify([m.hand, m.chosen]), 'なぜ損？（Claude が解説）', () => promptMiss(m))));
      });
      root.append(list);
    }
    if (R.pushes.length) {
      root.append(h('div', { class: 'rv-h' }, '危ない牌を押した場面'));
      const list = h('div', { class: 'rv-list' });
      R.pushes.forEach((m) => list.append(h('div', { class: 'rv-item' }, h('div', { class: 'note' }, `${m.kyoku} ${m.turn}巡目・${m.threats.join('・')}がテンパイ気配・あなたは${sLabel(m.bestS)}`), handRowMarked(m.hand, m.chosen, m.safest),
        h('div', { class: 'rv-line' }, '切った：', tT(m.chosen), `（安全度 ${m.safety}）　安全だった牌：`, ...m.safest.slice(0, 3).map((t) => tT(t))),
        explainEl('mjpush:' + JSON.stringify([m.hand, m.chosen]), 'なぜ危ない？（Claude が解説）', () => promptPush(m)))));
      root.append(list);
    }
    if (R.dealins.length) {
      root.append(h('div', { class: 'rv-h' }, '放銃した局'));
      const list = h('div', { class: 'rv-list' });
      R.dealins.forEach((d) => list.append(h('div', { class: 'rv-item' }, h('div', { class: 'note' }, `${d.kyoku}・${d.winner}に ${fmt(d.pts)}点（${d.riichi ? 'リーチ' : d.open ? '鳴き' : 'ダマ'}）・役：${d.yaku}`), handRowMarked(d.hand, d.tile, d.genbutsu),
        h('div', { class: 'rv-line' }, '放銃牌：', tT(d.tile), d.genbutsu.length ? '　手にあった現物：' : '　手に現物なし', ...d.genbutsu.slice(0, 4).map((t) => tT(t))),
        explainEl('mjdeal:' + JSON.stringify([d.hand, d.tile]), '避けられた？（Claude が解説）', () => promptDealin(d)))));
      root.append(list);
    }
    if (!R.misses.length && !R.pushes.length && !R.dealins.length) root.append(h('p', { class: 'empty' }, '大きなミスはありませんでした。'));
    root.append(h('div', { class: 'row2', style: 'margin-top:16px' }, h('button', { class: 'cta', onclick: back }, MP.g ? '対局に戻る' : 'ホーム'), h('button', { class: 'cta alt', onclick: () => go({ name: 'home' }) }, 'ホーム')));
    app.append(playTopbar('麻雀の振り返り', null, back), root);
  }
  // チェス：悪手の説明
  function pieceList(fen) {
    const g = new window.Chess(fen); const W = [], B = []; const F = 'abcdefgh';
    g.board().forEach((row, r) => row.forEach((x, f) => { if (x) (x.color === 'w' ? W : B).push(x.type.toUpperCase() + F[f] + (8 - r)); }));
    return `白：${W.join(' ')}／黒：${B.join(' ')}`;
  }
  async function promptChess(ply) {
    const rv = CP.review; const i = ply - 1; const mv = rv.moves[i]; const fenB = rv.fens[i];
    const t = new window.Chess(fenB); t.move(mv.san); const fenA = t.fen();
    const rep = await Eng.call('analyze', fenA, 600, []); let replySan = '';
    if (rep && rep.best) { const t2 = new window.Chess(fenA); const r2 = t2.move({ from: rep.best.from, to: rep.best.to, promotion: rep.best.promotion }); replySan = r2 ? r2.san : ''; }
    const side = mv.color === 'w' ? '白' : '黒'; const sg = mv.color === 'w' ? 1 : -1;
    const evs = (r) => (r.mate != null ? (Math.sign(r.mate) === sg ? `${side}が${Math.abs(Math.round(r.mate))}手で詰ませる` : `${side}が${Math.abs(Math.round(r.mate))}手で詰まされる`) : `${side}から見て ${(sg * r.score / 100).toFixed(1)}ポーン分`);
    return `あなたはチェス教室のコーチです。生徒は初心者です。下の「エンジンの事実」だけを根拠に、日本語で3〜5文で説明してください。書かれていない手順や変化を想像で作らないこと（駒の配置は下の一覧で確認すること）。駒の名前は日本語（キング・クイーン・ルーク・ビショップ・ナイト・ポーン）で。最後に「次から気をつけること」を1文で。\n\n【局面】FEN ${fenB}（${side}の番）\n【駒の配置】${pieceList(fenB)}\n【生徒が指した手】${mv.san}（判定：${mv.label}）\n【その後の相手の最善の応手】${replySan || '不明'}、その局面の評価：${rep ? evs(rep) : '不明'}\n【エンジンの最善手】${mv.bestSan || '不明'}、指していれば評価：${evs(rv.evals[i])}\n\n質問：なぜ ${mv.san} は悪い手で、${mv.bestSan || '最善手'} のほうが良いのですか？`;
  }
  // ---- 卓（上から見た配置を奥に傾けて立体に見せる。各家の河・手牌・副露は「自分が下」の向きで作って回転） ----
  const ROT = [0, -90, 180, 90];
  function tableSize() { const w = Math.min(window.innerWidth || 390, document.documentElement.clientWidth || 9999); return Math.max(300, Math.min(600, w - 30)); }
  function riverRows(g, s, tw, th) {
    const p = g.players[s]; const rows = []; const all = p.river;
    for (let i = 0; i < all.length; i += 6) rows.push(all.slice(i, i + 6).map((rv, k) => ({ rv, k: i + k })));
    const box = h('div', { class: 'river3d' });
    rows.forEach((row) => {
      const r = h('div', { class: 'rrow' });
      row.forEach(({ rv, k }) => {
        const isLast = g.lastDiscard && g.lastDiscard.seat === s && k === all.length - 1;
        const t = tId(rv.id, 'ft' + (isLast ? ' last' : '') + (rv.called ? ' gone' : '') + (rv.tsumogiri ? ' tg' : ''));
        if (rv.riichi) { r.append(h('span', { class: 'side-slot', style: `width:${th}px;height:${tw}px` }, Object.assign(t, { className: t.className + ' side' }))); }
        else r.append(t);
      });
      box.append(r);
    });
    return box;
  }
  function zoneEl(g, s, S, C, tw, th, reveal) {
    const p = g.players[s];
    const z = h('div', { class: 'zone', style: `transform:rotate(${ROT[s]}deg)` });
    const rv = riverRows(g, s, tw, th); rv.style.left = `${(S - C) / 2}px`; rv.style.top = `${(S + C) / 2 + 3}px`; z.append(rv);
    if (s !== 0) {
      const hand = p.hand.slice().sort((a, b) => a - b);
      const open = MP.reveal || reveal.has(s);
      const hd = h('div', { class: 'ohand3d' + (open ? ' open' : ''), style: `left:${S * 0.44}px;top:${S - tw * 1.12 - 5}px` });
      hand.forEach((id) => hd.append(open ? tId(id, 'ft small') : h('span', { class: 'stand' })));
      z.append(hd);
      if (p.melds.length) { const md = h('div', { class: 'tmelds', style: `right:6px;top:${S - th * 0.95 - 6}px` }); p.melds.slice().reverse().forEach((m) => md.append(meldEl(m, s))); z.append(md); }
    }
    if (MP.shout && MP.shout.seat === s && Date.now() < MP.shout.until) z.append(h('div', { class: 'shout', style: `left:${S / 2}px;top:${S * 0.77}px;transform:translate(-50%,-50%) rotate(${-ROT[s]}deg)` }, MP.shout.text));
    return z;
  }
  function centerEl(g, C) {
    const c = h('div', { class: 'tcenter', style: `width:${C}px;height:${C}px` });
    for (let s = 0; s < 4; s++) {
      const p = g.players[s];
      const lab = h('div', { class: 'cseat' + (g.turn === s && !g.result ? ' turn' : '') + (s === g.dealer ? ' dealer' : ''), style: `transform:rotate(${ROT[s]}deg)` },
        h('div', { class: 'cline' }, h('b', { class: 'cw' }, MJG.WIND[g.seatWind(s)]), h('span', { class: 'num' }, fmt(g.scores[s]))),
        p.riichi ? h('div', { class: 'stick' }, h('i')) : null);
      c.append(lab);
    }
    c.append(h('div', { class: 'cmid' },
      h('b', {}, `${g.kyokuName()}`), h('span', { class: 'num' }, `${g.honba}本場`), h('span', { class: 'num' }, `供託${g.sticks}・残${g.live.length}`),
      h('div', { class: 'cdora' }, ...g.doraInd.map((d) => tT(d)))));
    return c;
  }
  function tableEl(g, reveal = new Set()) {
    const S = tableSize(); const C = Math.round(S * 0.3); const tw = +(C / 4.95).toFixed(2); const th = +(tw * 1.33).toFixed(2);
    const stage = h('div', { class: 'mjstage', style: `height:${Math.round(S * 0.9)}px` });
    const table = h('div', { class: 'mjtable', style: `width:${S}px;height:${S}px;--tw:${tw}px;--th:${th}px` });
    for (const s of [2, 1, 3, 0]) table.append(zoneEl(g, s, S, C, tw, th, reveal));
    const ctr = centerEl(g, C); ctr.style.left = `${(S - C) / 2}px`; ctr.style.top = `${(S - C) / 2}px`; table.append(ctr);
    stage.append(table);
    return stage;
  }
  const sLabel = (s) => (s === -1 ? 'アガリ' : s === 0 ? 'テンパイ' : `${s}シャンテン`);
  function callShanten(g, pat, kind) {
    const p = g.players[0]; const c = MJG.countsId(p.hand); for (const t of pat) c[t]--; const k = p.melds.length + 1;
    if (kind === 'minkan') return MJG.shanten(c, k);
    let best = 9; for (let t = 0; t < 34; t++) if (c[t]) { c[t]--; best = Math.min(best, MJG.shanten(c, k)); c[t]++; } return best;
  }
  function mjTable() {
    const g = MP.g; const ui = MP.ui; const me = g.players[0];
    const root = h('div', { class: 'wrap mjt', style: cvars('mj') });
    const reveal = new Set();
    if ((ui.kind === 'result' || ui.kind === 'end') && ui.r) { if (ui.r.type === 'draw') [0, 1, 2, 3].forEach((s) => reveal.add(s)); else if (ui.r.wins) ui.r.wins.forEach((w) => reveal.add(w.winner)); }
    if (MP.reveal) [1, 2, 3].forEach((s) => reveal.add(s));
    let box3d = null;
    if (P.mj3d !== false && Mahjong3D.ready()) { box3d = h('div', { class: 'mj3d' }); root.append(box3d); }
    else {
      root.append(tableEl(g, reveal));
      if (P.mj3d !== false && !Mahjong3D.isBroken()) Mahjong3D.prepare().then((ok) => { if (ok && view.name === 'mjplay' && MP.g) mjRefresh(); });
    }
    const meBox = h('div', { class: 'mebox', style: `margin-top:${box3d ? -10 : -Math.round(tableSize() * 0.05)}px` });
    const head = h('div', { class: 'mehead' + (g.turn === 0 && !g.result ? ' turn' : '') },
      h('span', { class: 'wind' + (g.dealer === 0 ? ' dealer' : '') }, MJG.WIND[g.seatWind(0)]), h('span', {}, 'あなた'), h('span', { class: 'num' }, fmt(g.scores[0])),
      me.riichi ? h('span', { class: 'rbadge' }, me.dbl ? 'Wリーチ' : 'リーチ') : null);
    if (me.hand.length % 3 === 1 && MJG.shanten(MJG.countsId(me.hand), me.melds.length) === 0 && g.isFuriten(0)) head.append(h('span', { class: 'rbadge warnb' }, 'フリテン'));
    if (MP.news) head.append(newsLine(MP.news));
    meBox.append(head);
    // 手牌
    const turn = ui.kind === 'turn'; const opts = turn ? ui.opts : null;
    let rest = me.hand.slice(), drawn = null;
    if (me.drawn != null && me.hand.includes(me.drawn)) { rest.splice(rest.indexOf(me.drawn), 1); drawn = me.drawn; }
    rest.sort((a, b) => a - b);
    let eff = null; const rec = new Set();
    if (turn && MP.hints && !me.riichi) {
      const pool = me.hand.filter((x) => !opts.forbidden.includes(x >> 2));
      const e0 = MJG.efficiency(g, 0, me.hand);
      const valid = e0.opts.filter((o) => pool.some((x) => (x >> 2) === o.t));
      const minS = Math.min(...valid.map((o) => o.s)); const top = valid.filter((o) => o.s === minS); const maxU = Math.max(...top.map((o) => o.uke));
      eff = { minS, best: top.filter((o) => o.uke === maxU), valid };
      if (minS >= 0) eff.best.forEach((o) => rec.add(o.t));
    }
    const handRow = h('div', { class: 'phand' });
    const mkT = (id, isDrawn) => {
      const t = id >> 2;
      const forbidden = turn && opts.forbidden.includes(t);
      const allowed = turn && !me.riichi && !forbidden && (!ui.riichiMode || opts.riichi.includes(id));
      const b = h('button', { class: 'tbtn' + (rec.has(t) ? ' rec' : '') + ((turn && ui.riichiMode && !opts.riichi.includes(id)) || forbidden ? ' dim' : ''), disabled: !allowed, 'aria-label': MJ.name(t) + (isDrawn ? '（ツモ）' : '') + (forbidden ? '（喰い替え禁止）' : '') }, tId(id));
      b.onclick = () => { if (MP.ui !== ui || ui.kind !== 'turn') return; try { logDiscard(g, id, opts); } catch { /* 記録できなくても続ける */ } const res = ui.resolve; MP.ui = { kind: 'idle' }; sfx('tile'); res({ type: 'discard', id, riichi: !!ui.riichiMode }); };
      return b;
    };
    rest.forEach((id) => handRow.append(mkT(id, false)));
    if (drawn != null) { handRow.append(h('span', { class: 'gap' })); handRow.append(mkT(drawn, true)); }
    meBox.append(handRow);
    if (me.melds.length) meBox.append(h('div', { class: 'mymelds' }, ...me.melds.map((m) => meldEl(m, 0))));
    // 操作
    const act = h('div', { class: 'mjact' });
    const done = (v) => () => { const r = ui.resolve; MP.ui = { kind: 'idle' }; r(v); };
    if (turn) {
      if (opts.tsumo) act.append(h('button', { class: 'abtn shu', onclick: done({ type: 'tsumo' }) }, 'ツモ'));
      if (me.riichi && (opts.tsumo || opts.ankan.length)) act.append(h('button', { class: 'abtn ghost', onclick: done({ type: 'discard', id: me.drawn }) }, 'ツモ切り'));
      if (opts.riichi.length && !ui.riichiMode && !me.riichi) act.append(h('button', { class: 'abtn', onclick: () => { ui.riichiMode = true; mjRefresh(); } }, 'リーチ'));
      for (const t of opts.ankan) act.append(h('button', { class: 'abtn', onclick: done({ type: 'ankan', t }) }, '暗槓 ', tT(t)));
      for (const t of opts.kakan) act.append(h('button', { class: 'abtn', onclick: done({ type: 'kakan', t }) }, '加槓 ', tT(t)));
      if (opts.kyuushu) act.append(h('button', { class: 'abtn ghost', onclick: done({ type: 'kyuushu' }) }, '九種九牌で流す'));
      if (ui.riichiMode) act.append(h('span', { class: 'note' }, 'リーチ宣言する牌をタップ'), h('button', { class: 'abtn ghost', onclick: () => { ui.riichiMode = false; mjRefresh(); } }, 'やめる'));
      if (!act.childNodes.length) act.append(h('span', { class: 'note' }, opts.forbidden.length ? '切る牌をタップ（喰い替えになる牌は切れません）' : 'あなたの番：切る牌をタップ'));
    } else if (ui.kind === 'ron') {
      act.append(h('span', { class: 'ronq' }, tId(ui.id), 'でロンできます'),
        h('button', { class: 'abtn shu', onclick: done(true) }, 'ロン'), h('button', { class: 'abtn ghost', onclick: done(false) }, '見送る'));
    } else if (ui.kind === 'call') {
      const o = ui.o; const now = MJG.shanten(MJG.countsId(me.hand), me.melds.length);
      const lab = (pat, kind) => MP.hints ? h('small', { class: 'cs' }, `→${sLabel(callShanten(g, pat, kind))}`) : null;
      act.append(h('span', { class: 'ronq' }, tId(ui.id), MP.hints ? h('small', { class: 'note' }, `（今 ${sLabel(now)}）`) : null));
      const t = ui.id >> 2;
      if (o.pon) act.append(h('button', { class: 'abtn', onclick: done({ type: 'pon' }) }, 'ポン', lab([t, t], 'pon')));
      if (o.minkan) act.append(h('button', { class: 'abtn', onclick: done({ type: 'minkan' }) }, 'カン', lab([t, t, t], 'minkan')));
      for (const pat of o.chi) act.append(h('button', { class: 'abtn chi', onclick: done({ type: 'chi', pat }) }, 'チー', tT(pat[0]), tT(pat[1]), lab(pat, 'chi')));
      act.append(h('button', { class: 'abtn ghost', onclick: done(null) }, 'スキップ'));
    } else if (ui.kind === 'auto') act.append(h('span', { class: 'note' }, 'リーチ中：自動でツモ切り'));
    else act.append(h('span', { class: 'note' }, g.result ? '' : `${SEATN[g.turn]}の番…`));
    meBox.append(act);
    // ヒント
    if (MP.hints) {
      const hb = h('div', { class: 'hintbar' });
      if (eff) {
        if (eff.minS === -1) hb.append('アガリ形だけど役がないのでツモれません');
        else if (eff.minS === 0) hb.append(h('b', {}, 'テンパイ'), 'に取れる：', ...eff.best.slice(0, 4).map((o) => tT(o.t)), `を切ると ${eff.best[0].tiles.map((t) => MJ.name(t)).join('・')}待ち ${eff.best[0].uke}枚`);
        else hb.append(h('b', {}, `${eff.minS}シャンテン`), '　おすすめ：', ...eff.best.slice(0, 4).map((o) => tT(o.t)), `（受け入れ ${eff.best[0].uke}枚）`);
        const threats = MJG.threatsOf(g, 0);
        if (threats.length) hb.append(h('span', { class: 'warn' }, `　${threats.map((s) => SEATN[s]).join('・')}がテンパイ気配。安全牌は`), ...[...new Set(me.hand.map((x) => x >> 2))].filter((t) => MJG.safety(g, 0, t) >= 92).slice(0, 4).map((t) => tT(t)));
        if (eff.minS >= 0 && !threats.length) {
          const bestT = eff.best.map((o) => o.t); const alt = eff.valid.filter((o) => !bestT.includes(o.t)).sort((a, b) => a.s - b.s || b.uke - a.uke)[0];
          const handNames = tl(me.hand.slice().sort((a, b) => a - b).map((x) => x >> 2));
          hb.append(explainEl('hint:' + me.hand.slice().sort((a, b) => a - b).join(','), 'なぜこの牌？', () => `${COACH}\n\n【手牌（14枚）】${handNames}\n【副露】${meldText(me.melds)}\n【おすすめの打牌】${tl(bestT)} → ${sLabel(eff.minS)}、受け入れ ${eff.best[0].uke}枚（${tl(eff.best[0].tiles) || 'なし'}）\n${alt ? `【次点の打牌】${tn(alt.t)} → ${sLabel(alt.s)}、受け入れ ${alt.uke}枚（${tl(alt.tiles) || 'なし'}）\n` : ''}\n質問：なぜ${tn(bestT[0])}を切るのがよいのですか？${alt ? `${tn(alt.t)}と比べて教えてください。` : ''}`));
        }
      } else if (me.hand.length % 3 === 1) {
        const c = MJG.countsId(me.hand); const s = MJG.shanten(c, me.melds.length);
        if (s === 0) {
          const ws = MJG.waits(c, me.melds.length); const vis = g.visible(0); const left = ws.reduce((a, w) => a + Math.max(0, 4 - c[w] - vis[w]), 0);
          hb.append(h('b', {}, 'テンパイ'), '　待ち：', ...ws.map((w) => tT(w)), `残り${left}枚`);
          if (g.isFuriten(0)) hb.append(h('span', { class: 'warn' }, '　フリテン（ロン不可・ツモのみ）'));
          else if (ws.every((w) => !g.ronResult(0, w * 4 + 1))) hb.append(h('span', { class: 'warn' }, g.closed(0) && !me.riichi ? '　役なし：ロンできない（リーチかツモで役がつく）' : me.riichi ? '' : '　役なし：このままではアガれない'));
        } else hb.append(`${s}シャンテン`);
      }
      meBox.append(hb);
    }
    root.append(meBox);
    if (ui.kind === 'result' && ui.at && Date.now() - ui.at < 1300) setTimeout(() => { if (MP.ui === ui) mjRefresh(); }, 1350 - (Date.now() - ui.at));
    else if ((ui.kind === 'result' || ui.kind === 'end') && MP.peek) act.replaceChildren(h('button', { class: 'abtn', onclick: () => { MP.peek = false; mjRefresh(); } }, '結果に戻る'));
    else if (ui.kind === 'result' || ui.kind === 'end') root.append(mjResultSheet(g, ui));
    else if (ui.kind === 'en') root.append(mjEnSheet(g, ui));
    const quit = () => { if (!MP.quitArmed && ui.kind !== 'end') { MP.quitArmed = true; mjRefresh(); setTimeout(() => { if (MP.quitArmed) { MP.quitArmed = false; mjRefresh(); } }, 3000); return; } quitMJ(); };
    const tog = (key, label) => h('button', { class: 'chip tog' + (MP[key] ? ' on' : ''), 'aria-pressed': String(MP[key]), onclick: () => { MP[key] = !MP[key]; mjRefresh(); } }, label);
    app.append(playTopbar('麻雀', null, () => go({ name: 'home' }), h('span', { class: 'togs' }, tog('hints', 'ヒント'), tog('callPrompt', '鳴き'), tog('reveal', '手牌'), box3d ? h('button', { class: 'chip tog', onclick: () => Mahjong3D.toggleView() }, '視点') : null)), root);
    root.append(h('div', { class: 'row2 mjfoot' }, h('button', { class: 'sbtn', onclick: () => { MP.review = MP.log; go({ name: 'mjreview' }); } }, 'ここまでの振り返り'), h('button', { class: 'sbtn' + (MP.quitArmed ? ' warn' : ''), onclick: quit }, MP.quitArmed ? '本当にやめる（記録は消える）' : '対局をやめる')));
    const table = root.firstChild; table.onclick = () => { if (MP.hurry) MP.hurry(); };
    if (MP.card) table.append(newsCard(MP.card));
    if (box3d) {
      Mahjong3D.mount(box3d); Mahjong3D.update(g, { reveal });
      if (MP.shout && Date.now() < MP.shout.until) { const pos = Mahjong3D.screenPos(MP.shout.seat, 0, 7); if (pos) box3d.append(h('div', { class: 'shout3d', style: `left:${pos.x}px;top:${pos.y}px` }, MP.shout.text)); }
    }
  }
  function handWithMelds(hand, melds, owner, winId) {
    const hd = h('div', { class: 'hand small' }); hand.forEach((id) => hd.append(tId(id)));
    if (winId != null) { hd.append(h('span', { class: 'gap' }), tId(winId, 'win')); }
    (melds || []).forEach((m) => hd.append(meldEl(m, owner)));
    return hd;
  }
  // 局の合間の英語。答えなくても次へ進める。音は、スピーカーを押したときだけ
  function mjEnSheet(g, ui) {
    const sh = h('div', { class: 'sheet ensheet', role: 'dialog', 'aria-label': '局の合間の英語', style: cvars('toeic') });
    const at = g.kyokuName() + (g.honba ? `${g.honba}本場` : ''), ex = ui.ex;
    const live = () => MP.ui === ui && Date.now() - ui.at > 400; // 「次の局へ」を続けて2度押した指で、答えや「とばす」まで押さないように
    const close = () => { const r = ui.resolve; stopSpeech(); MP.ui = { kind: 'idle' }; mjRefresh(); r(); };
    const keep = () => { if (P.play && P.play.mj) P.play.mj.en = MP.en; save(true); }; // 同期で P が差し替わっていても、この対局の控えを残す
    const pen = document.createElement('canvas').getContext('2d'); pen.font = `700 16px ${getComputedStyle(document.body).fontFamily}`;
    const room = (Math.min(window.innerWidth, 600) - 40) / 2 - 68, short = (t) => pen.measureText(t).width <= room; // 2列に並べても、選択肢が1行に収まるか
    const fill = () => {
      const done = ui.pick >= 0, ok = ui.pick === ex.a, foot = h('div', { class: 'enfoot' });
      const list = h('div', { class: 'choices' + (ex.choices.every((c) => short(c.text)) ? ' grid' : '') });
      ex.choices.forEach((c, i) => list.append(h('button', { class: 'choice' + (!done ? '' : i === ex.a ? ' right' : i === ui.pick ? ' wrong' : ''), disabled: done || !!ui.off, onclick: () => {
        if (!live() || ui.pick >= 0) return; ui.pick = i; const right = sideAnswer(MP.en, ex, i, (Date.now() - ui.at) / 1000); ui.told = Date.now(); keep(); sfx(right ? 'good' : 'bad'); fill();
      } }, h('span', { class: 'kbd' }, ex.letters ? 'ABCD'[i] : i + 1), choiceBody(c))));
      const next = h('button', { class: 'cta', onclick: () => { if (MP.ui !== ui) return; if (ui.told) { studyAdd(Math.min(20, (Date.now() - ui.told) / 1000)); keep(); } close(); } }, `${at}へ`);
      if (ui.off) foot.append(h('p', {}, 'わかった、もう出さない。'), h('p', { class: 'note' }, '戻すときは、ホームの「設定」で。'), next);
      else if (done) {
        const say = ex.audio || ex.sayAfter;
        foot.append(h('div', { class: 'fb-title ' + (ok ? 'ok' : 'ng') }, icon(ok ? 'check' : 'x'), ok ? '正解' : `正解は ${choiceText(ex.choices[ex.a])}`),
          h('div', { class: 'fb-ex' }, ex.ex, say && canSpeak() ? h('button', { class: 'mini-say', 'aria-label': '発音を聞く', onclick: () => speak(say) }, icon('speaker')) : null, !ok && ex._item ? h('span', { class: 'note' }, ' あとでもう一度出る。') : null), next);
      } else {
        foot.append(MP.en.skip === SIDESKIP - 1 ? h('p', { class: 'note' }, 'これもとばすと、この対局ではもう出ない。') : '',
          h('div', { class: 'enskip' }, h('button', { class: 'linkbtn off', onclick: () => { if (!live()) return; P.mjEn = false; saveSet(); ui.off = true; fill(); } }, '今後は出さない'), // 「次の局へ」と同じ右下には置かない
            h('button', { class: 'linkbtn', onclick: () => { if (!live()) return; MP.en.skip++; keep(); close(); } }, `とばして${at}へ`)));
      }
      sh.replaceChildren(h('div', { class: 'enh' }, h('small', {}, `局の合間の1問 ・ ${ex.tag}`), h('b', {}, ex.q)), promptEl(ex, true), list, foot);
      if (done || ui.off) queueMicrotask(() => { sh.scrollTop = sh.scrollHeight; }); // 低い画面では、答えの説明と「次の局へ」が見えるところまで送る（卓ごと描き直したときは、画面に載ってから）
    };
    fill(); return h('div', { class: 'sheet-bg' }, sh);
  }
  function mjResultSheet(g, ui) {
    const r = ui.r;
    const bg = h('div', { class: 'sheet-bg' }); const sh = h('div', { class: 'sheet', role: 'dialog', 'aria-label': '結果' }); bg.append(sh);
    const next = (label) => h('button', { class: 'cta', onclick: () => { const res = ui.resolve; MP.ui = { kind: 'idle' }; MP.peek = false; MP.ask = true; mjRefresh(); res(); } }, label);
    const deltas = (d) => h('div', { class: 'deltas' }, ...[0, 1, 2, 3].map((s) => h('div', {}, h('div', { class: 'dn' }, SEATN[s]), h('div', { class: 'num ' + (d[s] > 0 ? 'plus' : d[s] < 0 ? 'minus' : '') }, d[s] > 0 ? '+' + fmt(d[s]) : d[s] ? fmt(d[s]) : '±0'), h('div', { class: 'num dn' }, fmt(g.scores[s])))));
    if (r.type === 'end') {
      sh.append(h('h3', {}, { single: '対局終了', tonpu: '東風戦 終了', hanchan: '半荘戦 終了' }[g.rules.length]));
      const t = h('table', { class: 'dtable rank' });
      r.rank.forEach((s, i) => t.append(h('tr', { class: s === 0 ? 'me' : '' }, h('td', {}, `${i + 1}位`), h('td', {}, SEATN[s]), h('td', { class: 'num' }, fmt(r.scores[s]) + '点'), h('td', { class: 'num' }, `${r.pts[s] > 0 ? '+' : ''}${r.pts[s].toFixed(1)}`))));
      sh.append(t, h('p', { class: 'note' }, `30000点返し・ウマ10-30　+${r.xp || 0} XP`), MP.en && MP.en.n ? h('p', { class: 'ensum' }, `合間の英語：${MP.en.n}問中 ${MP.en.ok}問 正解`) : '', h('button', { class: 'cta', style: 'margin-bottom:8px', onclick: () => { const res = ui.resolve; MP.g = null; if (res) res(); MP.review = MP.log; go({ name: 'mjreview' }); } }, 'この対局を振り返る'),
        h('div', { class: 'row2' }, h('button', { class: 'cta', onclick: () => { const res = ui.resolve; MP.g = null; if (res) res(); startMJ(); } }, 'もう一回'), h('button', { class: 'cta alt', onclick: () => { const res = ui.resolve; MP.g = null; if (res) res(); go({ name: 'home' }); } }, 'ホーム')));
      return bg;
    }
    if (r.type === 'draw') {
      sh.append(h('h3', {}, `${r.abortive ? '途中流局：' : ''}${r.reason}（${r.kyoku}）`));
      if (!r.abortive) sh.append(h('div', { class: 'yrows' }, ...[0, 1, 2, 3].map((s) => h('div', { class: 'yrow' }, h('span', {}, SEATN[s]), h('b', {}, r.nagashi.includes(s) ? '流し満貫' : r.tenpai[s] ? 'テンパイ' : 'ノーテン')))));
      [0, 1, 2, 3].forEach((s) => sh.append(h('div', { class: 'note handlab' }, SEATN[s], r.abortive ? '' : (r.nagashi.includes(s) ? '（流し満貫）' : r.tenpai[s] ? '（テンパイ）' : '（ノーテン）')), handWithMelds(r.hands[s], r.melds[s], s)));
      sh.append(deltas(r.delta), h('div', { class: 'row2' }, h('button', { class: 'cta alt', onclick: () => { MP.peek = true; mjRefresh(); } }, '卓を見る'), next('次の局へ')));
      return bg;
    }
    sh.append(h('h3', {}, r.wins.length > 1 ? 'ダブロン！' : `${SEATN[r.wins[0].winner]}の${r.type === 'ron' ? 'ロン' : 'ツモ'}！`, r.type === 'ron' ? h('small', { class: 'note' }, `　${SEATN[r.from]}から${r.chankan ? '（槍槓）' : ''}`) : null));
    for (const w of r.wins) {
      const ev = w.ev;
      if (r.wins.length > 1) sh.append(h('b', {}, SEATN[w.winner]));
      sh.append(handWithMelds(w.hand, w.melds, w.winner, r.id));
      sh.append(h('div', { class: 'yrows' }, ...ev.yaku.map(([n, hn]) => h('div', { class: 'yrow' }, h('span', {}, n), h('b', { class: 'num' }, ev.yakuman ? (hn === 26 ? 'ダブル役満' : '役満') : `${hn}翻`)))));
      const isDealer = w.winner === r.dealer;
      const ptsText = r.type === 'ron' ? `${fmt(ev.pay.ron)}点` : isDealer ? `${fmt(ev.pay.tsumoDealer)}点オール` : `${fmt(ev.pay.tsumoChild)}・${fmt(ev.pay.tsumoDealer)}点`;
      sh.append(h('div', { class: 'scoreline' }, h('span', {}, ev.yakuman ? ev.pay.limit : `${ev.fu}符 ${ev.han}翻${ev.pay.limit ? '　' + ev.pay.limit : ''}`), h('span', { class: 'points num' }, ptsText)));
      if (w.honba || w.sticks) sh.append(h('div', { class: 'note' }, `${w.honba ? `${w.honba}本場 +${fmt(w.honba * (r.type === 'ron' ? 300 : 300))}　` : ''}${w.sticks ? `供託 +${fmt(w.sticks * 1000)}` : ''}`));
      if (ev.fuParts && !ev.yakuman && ev.han < 5) sh.append(h('details', { class: 'fu' }, h('summary', {}, '符の内訳'), h('div', { class: 'note' }, ev.fuParts.join(' ＋ ') + ` → 切り上げ ${ev.fu}符`)));
    }
    const indic = h('div', { class: 'note dora' }, 'ドラ表示', ...r.doraInd.map((d) => tT(d)));
    if (r.wins.some((w) => w.riichi)) indic.append('　裏ドラ表示', ...r.uraInd.map((d) => tT(d)));
    sh.append(indic, deltas(r.delta), h('div', { class: 'row2' }, h('button', { class: 'cta alt', onclick: () => { MP.peek = true; mjRefresh(); } }, '卓を見る'), next('次の局へ')));
    return bg;
  }
