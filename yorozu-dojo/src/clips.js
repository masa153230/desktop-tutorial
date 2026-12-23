  // ---------- 録音した音声（app.js の中に組み込まれる） ----------
  // audio/ の1ファイル（束）に、何本かの文をつなげて入れてある。1コマ24ミリ秒・同じ長さの MP3 なので、
  // バイトの位置だけで文を切り出し、あいだに無音のコマをはさんでつなげられる。
  // 文は中身の印（hashOf）で探す。問題文を直して録音を作り直し忘れても、まちがった音は鳴らず、ほかの声か文字に回る
  const Clips = { ok: false, why: '', at: new Map(), buf: new Map(), el: null, open: false, held: false, run: 0, stop: null };
  AUDIO.packs.forEach(([, , list], p) => {
    const xs = list.split(' '); let off = 0;
    for (let i = 0; i + 1 < xs.length; i += 2) { const n = parseInt(xs[i + 1], 36); if (!Clips.at.has(xs[i])) Clips.at.set(xs[i], []); Clips.at.get(xs[i]).push([p, off, n]); off += n; }
    AUDIO.packs[p][3] = off * AUDIO.fb;
  });
  // 同じ文が何か所かにあれば、その問題の束、次に読み込みずみの束を選ぶ
  const clipFind = (t, id) => { const c = Clips.at.get(hashOf(t)); return c ? (id && c.find((x) => AUDIO.packs[x[0]][0] === id)) || c.find((x) => Clips.buf.has(x[0])) || c[0] : null; };
  const clipParts = (l) => (l.clip || [l.text]).map((t) => clipFind(t, l.id));
  const clipHas = (lines) => Clips.ok && lines.length > 0 && lines.every((l) => clipParts(l).every(Boolean));
  function clipLoad(p) {
    let r = Clips.buf.get(p); if (r) return r;
    const [id, ver, , size] = AUDIO.packs[p]; const ac = new AbortController(), t = setTimeout(() => ac.abort(), 15000);
    r = fetch(`audio/${id}-${ver}.mp3`, { signal: ac.signal }).then((x) => { if (!x.ok) throw new Error('HTTP ' + x.status); return x.arrayBuffer(); })
      .then((b) => { if (b.byteLength !== size) throw new Error('長さが違う'); return b; }).finally(() => clearTimeout(t));
    Clips.buf.set(p, r); r.catch((e) => { Clips.why = '読み込み：' + e.message; Clips.buf.delete(p); });
    if (Clips.buf.size > 60) Clips.buf.delete(Clips.buf.keys().next().value);
    return r;
  }
  // 先の問題の音を読み込んでおく
  const clipWarm = (lines) => { if (Clips.ok) for (const p of new Set(lines.flatMap(clipParts).filter(Boolean).map((c) => c[0]))) clipLoad(p).catch(() => { /* 鳴らすときにもう一度ためす */ }); };
  const HUSH = new Uint8Array(AUDIO.fb); HUSH.set(AUDIO.head); // 無音の1コマ
  const hush = (ms) => Array(Math.max(1, Math.round(ms / AUDIO.ms))).fill(HUSH);
  // iPhone で自動再生できるのは、画面を押した瞬間に一度鳴らした audio だけ。レッスンを始めるひと押しで、無音を鳴らしておく
  function clipOpen() {
    if (!Clips.ok || Clips.open) return;
    try {
      const a = Clips.el || (Clips.el = new Audio()); a.preload = 'auto';
      const u = URL.createObjectURL(new Blob(hush(120), { type: 'audio/mpeg' })); a.src = u;
      a.play().then(() => { Clips.open = true; }).catch(() => { /* 次に押したときにもう一度 */ }).finally(() => URL.revokeObjectURL(u));
    } catch { /* 音の出ない環境 */ }
  }
  // 最後まで鳴ったら true、止めた・止められたら false、鳴らせなければ null
  const clipRun = (src, rate, ms) => new Promise((res) => {
    const a = Clips.el; let t = 0;
    const end = (v) => { if (!t) return; clearTimeout(t); t = 0; a.onended = a.onerror = a.onpause = null; if (Clips.stop === halt) Clips.stop = null; res(v); };
    const halt = () => { end(false); a.pause(); };
    t = setTimeout(() => { Clips.why = '再生：途中で止まった'; end(null); a.pause(); }, ms / rate + 8000);
    a.onended = () => end(true);
    a.onpause = () => { if (a.paused && !a.ended) end(false); }; // 電話やイヤホンの抜き差しで止められたとき
    a.onerror = () => { Clips.why = '再生：' + (a.error ? 'code ' + a.error.code : '不明'); end(null); };
    Clips.stop = halt; a.src = src; a.defaultPlaybackRate = a.playbackRate = rate;
    a.play().catch((e) => {
      if (e.name === 'AbortError') return;
      Clips.held = e.name === 'NotAllowedError'; // 画面を押す前の自動再生は、端末に止められる。押せば鳴るので、故障とは数えない
      if (!Clips.held || Clips.open) Clips.why = '再生：' + e.name;
      end(Clips.held ? false : null);
    });
  });
  const dataUrl = (blob) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(blob); });
  function clipStop() { Clips.run++; if (Clips.stop) Clips.stop(); }
  // lines の1行は { text, id: 束, clip: [切り出す文…], gap: 前にあける間（ミリ秒） }
  async function clipPlay(lines, rate = 1) {
    clipStop(); const my = Clips.run; Clips.held = false; clipOpen();
    const want = lines.map(clipParts); let bufs; const slow = setTimeout(() => document.body.classList.add('sound-wait'), 250); // 読み込みを待つあいだは、ボタンを薄くする
    try { const ps = [...new Set(want.flat().map((c) => c[0]))]; bufs = new Map(await Promise.all(ps.map(async (p) => [p, await clipLoad(p)]))); } catch { return my === Clips.run ? null : false; } finally { clearTimeout(slow); document.body.classList.remove('sound-wait'); }
    if (my !== Clips.run) return false;
    const out = hush(50);
    want.forEach((cs, i) => cs.forEach((c, k) => { if (i || k) out.push(...hush(k ? 200 : lines[i].gap || 400)); out.push(new Uint8Array(bufs.get(c[0]), c[1] * AUDIO.fb, c[2] * AUDIO.fb)); }));
    out.push(...hush(100)); if (!Clips.el) Clips.el = new Audio();
    const blob = new Blob(out, { type: 'audio/mpeg' }), u = URL.createObjectURL(blob), ms = (blob.size / AUDIO.fb) * AUDIO.ms;
    let r = await clipRun(u, rate, ms); URL.revokeObjectURL(u);
    if (r === null && my === Clips.run) { const d = await dataUrl(blob).catch(() => null); if (d && my === Clips.run) r = await clipRun(d, rate, ms); } // blob: を鳴らせない環境では data: でためす
    if (r) { Clips.why = ''; Clips.open = true; }
    return r === null && my !== Clips.run ? false : r;
  }
  // 録音のファイルが読める環境かを確かめる。はじめは読めるものとして画面を出し、だめなら声なしの画面に描き直す
  async function initClips(changed) {
    if (!AUDIO.packs.length || location.protocol === 'file:') return;
    Clips.ok = true;
    const small = AUDIO.packs.reduce((a, p, i) => (p[0].startsWith('c.') && (a < 0 || p[3] < AUDIO.packs[a][3]) ? i : a), -1); // ためすのは、コースのいちばん小さい束
    for (const wait of [0, 4000, 20000]) {
      if (wait) await new Promise((r) => { setTimeout(r, wait); });
      const ok = await clipLoad(Math.max(0, small)).then(() => true, () => false);
      if (ok !== Clips.ok) { Clips.ok = ok; changed(); }
      if (ok) return;
    }
  }
