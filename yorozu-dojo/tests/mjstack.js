// 他家が鳴く場面を必ず作るための、積み込みの山（麻雀の画面の検査用）。親は自分（席0）。
// 自分の1打目の白を、対面（席2）がポンして北を切る → 上家（席3）が6萬を切る → 自分のツモ
const M = (n) => n - 1, P = (n) => 8 + n, S = (n) => 17 + n, Z = { 東: 27, 南: 28, 西: 29, 北: 30, 白: 31, 發: 32, 中: 33 };
const hands = [
  [M(1), M(2), M(3), M(5), M(6), P(2), P(3), P(4), S(7), S(8), S(9), Z.東, Z.白],
  [M(1), M(4), M(7), P(1), P(5), P(9), S(1), S(4), S(6), Z.南, Z.西, Z.北, Z.發],
  [Z.白, Z.白, M(2), M(3), M(4), P(6), P(7), P(8), S(2), S(3), S(5), Z.南, Z.北],
  [M(9), M(8), M(6), P(1), P(4), P(9), S(1), S(3), S(9), Z.西, Z.中, Z.南, Z.發],
];
const draws = [Z.東, M(9), P(9), S(1), M(7), Z.中, Z.北, S(6)];
// すぐ流れる局：親は CPU で、么九牌がちょうど9種。1枚ツモったら九種九牌を宣言し、同じ局が本場だけ増えて続く
const quick = [
  [M(1), M(9), P(1), P(9), S(1), S(9), Z.東, Z.南, Z.西, M(3), M(5), P(5), S(5)],
  [M(2), M(3), M(4), M(6), M(7), P(2), P(3), P(4), S(6), S(7), S(8), P(6), P(6)],
  [M(2), M(2), M(4), M(6), M(7), P(2), P(3), P(4), S(6), S(7), S(8), P(7), P(7)],
  [M(3), M(4), M(5), M(8), M(8), P(3), P(4), P(5), S(2), S(3), S(4), P(8), P(8)],
];
function wall(kind) {
  const [hs, ds] = kind === 'quick' ? [quick, [P(2), S(6), M(6), M(8)]] : [hands, draws];
  const left = new Map(); for (let t = 0; t < 34; t++) left.set(t, [0, 1, 2, 3].map((k) => t * 4 + k));
  const take = (t) => { const a = left.get(t); if (!a.length) throw new Error('牌が足りない ' + t); return a.pop(); };
  const out = hs.flat().map(take).concat(ds.map(take)); for (const a of left.values()) out.push(...a); return out;
}
module.exports = { wall };
