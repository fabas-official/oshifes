/* コンピューターの考え方と「おまかせ」。
   - choose: 次の1手を選ぶ（その手を打った後を何回も最後まで試して、勝ちが多い手を選ぶ）
   - autoDeck: 持っている札からデッキを自動で組む
   - cpuDeck: 決めた総合力に近い、コンピューターのデッキを作る */
(function (root) {
  'use strict';
  var R = root.RULES, E = root.Engine;
  var AI = {};

  function pick(arr, rnd) { return arr[Math.floor(rnd() * arr.length)]; }

  // 最後まで適当に打った時の結果（side から見て 勝ち=1・引き分け=0.5・負け=0。差が大きいほど少し上乗せ）
  function rollout(st, side, rnd) {
    while (!st.over) E.play(st, pick(E.legal(st, 0), rnd), pick(E.legal(st, 1), rnd), null);
    var v = st.winner === side ? 1 : (st.winner === -1 ? 0.5 : 0), d = 0;
    for (var s = 0; s < 3; s++) d += st.stages[s].tot[side] - st.stages[s].tot[1 - side];
    return v + Math.max(-0.05, Math.min(0.05, d * 0.002));
  }

  // 相手の手札を見ない（o.blind）: 相手の残りの札を、重さの見当だけ合わせた「ほかの札」に置きかえてから先を読む
  // 見当 = （重さの上限 − 相手がもう出した札の重さ）÷ 残りの枚数。人は相手の手札を見られないので、コンピューターも同じ条件にする
  var BY_W = null;
  function guessHand(c, other, rnd) {
    var i, s, played = 0, n = c.hands[other].length;
    if (!n) return;
    if (!BY_W) { BY_W = {}; root.CARDS.forEach(function (d) { if (!d.fabas) (BY_W[R.weight[d.rar]] = BY_W[R.weight[d.rar]] || []).push(d); }); }
    for (s = 0; s < 3; s++) for (i = 0; i < c.stages[s].cards[other].length; i++) played += R.weight[c.stages[s].cards[other][i].inst.def.rar];
    var avg = (R.cap - played) / n, hand = [];
    for (i = 0; i < n; i++) {
      var w = Math.max(1, Math.min(5, Math.round(avg + rnd() * 2 - 1))), pool = BY_W[w] || BY_W[2], d = pool[Math.floor(rnd() * pool.length)];
      hand.push({ def: d, stack: 0, oshi: false, pop: E.popOf(d, 0), oshiPlus: 0, tv: E.traitV(d, 0) });
    }
    c.hands[other] = hand;
  }
  // o = { k: 1手あたりに試す回数, rnd: 乱数, loose: この割合で適当に打つ（弱いコンピューター用）, blind: 相手の手札を見ない }
  // 返す値 = { i, s, score（0〜1・勝てそうな見込み） }
  AI.choose = function (st, side, o) {
    o = o || {};
    var rnd = o.rnd || Math.random, k = o.k || 30, moves = E.legal(st, side);
    if (moves.length === 1) return { i: moves[0].i, s: moves[0].s, score: 0.5 };
    if (o.loose && rnd() < o.loose) { var m0 = pick(moves, rnd); return { i: m0.i, s: m0.s, score: 0.5 }; }
    var best = null, bv = -1, opp = E.legal(st, 1 - side);
    for (var a = 0; a < moves.length; a++) {
      var m = moves[a], v = 0;
      for (var j = 0; j < k; j++) {
        var c = E.clone(st), om = pick(opp, rnd);
        if (o.blind) guessHand(c, 1 - side, rnd);
        E.play(c, side === 0 ? m : om, side === 0 ? om : m, null);
        v += rollout(c, side, rnd);
      }
      v /= k;
      if (v > bv) { bv = v; best = m; }
    }
    return { i: best.i, s: best.s, score: bv };
  };

  // ---- デッキを自動で組む ----
  // owned = [{def, stack}]。重さの上限に収まる5枚のうち、総合力がいちばん高い組み合わせを返す。
  // 札が多い時は、強さの上位だけにしぼってから全部の組み合わせを見る。
  AI.autoDeck = function (owned, o) {
    o = o || {};
    var pool = owned.slice().sort(function (a, b) { return E.popOf(b.def, b.stack) - E.popOf(a.def, a.stack); });
    var n = R.deckSize;
    if (pool.length <= n) return finish(pool);
    if (pool.length > 40) {                       // 上位の札＋絆の相手になりそうな札だけ残す
      // 重さごとに強い方から6枚ずつ残す（強い順の上位だけを残すと、札が多い時に重い札ばかりになり、上限に収まる5枚が作れない）
      var keep = strat(pool, 6), seen = {}, cnt = {};
      keep.forEach(function (c) { seen[E.act(c.def)] = 1; cnt[c.def.rar] = (cnt[c.def.rar] || 0) + 1; });
      pool.forEach(function (c) { if (keep.length < 40 && keep.indexOf(c) < 0 && seen[E.act(c.def)] && (cnt[c.def.rar] || 0) < 9) { keep.push(c); cnt[c.def.rar] = (cnt[c.def.rar] || 0) + 1; } });
      pool = keep;
    }
    var best = null, bv = -1, idx = [0, 1, 2, 3, 4], L = pool.length, buf = [null, null, null, null, null], ws = pool.map(function (c) { return R.weight[c.def.rar]; });
    while (true) {
      if (ws[idx[0]] + ws[idx[1]] + ws[idx[2]] + ws[idx[3]] + ws[idx[4]] <= R.cap) {
        buf[0] = pool[idx[0]]; buf[1] = pool[idx[1]]; buf[2] = pool[idx[2]]; buf[3] = pool[idx[3]]; buf[4] = pool[idx[4]];
        var v = fastPower(buf);
        if (v > bv) { bv = v; best = buf.slice(); }
      }
      var p = 4;
      while (p >= 0 && idx[p] === L - 5 + p) p--;
      if (p < 0) break;
      idx[p]++;
      for (var r = p + 1; r < 5; r++) idx[r] = idx[r - 1] + 1;
    }
    return finish(best || pool.slice(-n));
    function finish(cards) {
      // 推し札 = いちばん軽い札のうち、人気が高いもの（軽い札を主役にする）
      var oi = 0, d = { cards: cards, oshi: -1 };
      if (E.deckSlack(d) > 0) {
        for (var i = 1; i < cards.length; i++) {
          var a = cards[i], b = cards[oi];
          if (R.weight[a.def.rar] < R.weight[b.def.rar] || (R.weight[a.def.rar] === R.weight[b.def.rar] && E.popOf(a.def, a.stack) > E.popOf(b.def, b.stack))) oi = i;
        }
      } else oi = -1;
      return { cards: cards, oshi: oi };
    }
  };

  // 推し札を決める（デッキが上限より軽い時だけ。いちばん軽い札のうち人気が高いものを主役にする）
  AI.withOshi = function (cards) {
    var oi = 0, d = { cards: cards, oshi: -1 };
    if (E.deckSlack(d) <= 0) return d;
    for (var i = 1; i < cards.length; i++) {
      var a = cards[i], b = cards[oi];
      if (R.weight[a.def.rar] < R.weight[b.def.rar] || (R.weight[a.def.rar] === R.weight[b.def.rar] && E.popOf(a.def, a.stack) > E.popOf(b.def, b.stack))) oi = i;
    }
    return { cards: cards, oshi: oi };
  };
  // ---- 総合力を速く数える ----
  // E.deckPower({ cards: cs, oshi: 0 }) と同じ値を、物を作らずに数える（組み合わせを何十万通りも見るため）。
  // 絆の決まり（engine.js の E.deckBonds）を変えた時は、ここも合わせて、tools/fast_check.py で答えが合うかを確かめる。
  var ACT_ID = {}, ACT_N = 0, WBIT = null, QS = [];
  function q(c) {            // 札ごとの数字を1回だけ作って札に持たせる（重ねが変わったら作り直す）
    var s = c.stack || 0, x = c._q;
    if (x && x.s === s) return x;
    var d = c.def, m = 0, i, a = E.act(d);
    if (!WBIT) { WBIT = {}; i = 0; for (var k in R.bondWords) WBIT[k] = i++; }
    for (i = 0; i < d.words.length; i++) if (WBIT[d.words[i]] !== undefined) m |= 1 << WBIT[d.words[i]];
    if (!ACT_ID[a]) ACT_ID[a] = ++ACT_N;
    x = { s: s, p: E.popOf(d, s) + (s >= R.stackTraitAt ? R.traitUp : 0), w: R.weight[d.rar], a: ACT_ID[a], y: d.year || 0, f: d.fabas ? 1 : 0, m: m };
    try { Object.defineProperty(c, '_q', { value: x, writable: true, enumerable: false, configurable: true }); } catch (e) { c._q = x; }
    return x;
  }
  function bits(v) { var n = 0; while (v) { v &= v - 1; n++; } return n; }
  function fastPower(cs) {
    var n = cs.length, i, j, k, first, x, p = 0, w = 0, fab = 0, ones = 0, twos = 0, threes = 0, B = R.bond;
    for (i = 0; i < n; i++) { x = q(cs[i]); QS[i] = x; p += x.p; w += x.w; fab += x.f; threes |= twos & x.m; twos |= ones & x.m; ones |= x.m; }
    p += Math.max(0, R.cap - w) * R.oshiPerSlack;
    for (i = 0; i < n; i++) {
      x = QS[i];
      first = true; for (j = 0; j < i; j++) if (QS[j].a === x.a) { first = false; break; }
      if (first) { k = 1; for (j = i + 1; j < n; j++) if (QS[j].a === x.a) k++; if (k >= 2) p += k >= 5 ? B.artist3 + B.artist5 * 3 : (k >= 3 ? B.artist3 : B.artist2); }
      if (x.y) {
        first = true; for (j = 0; j < i; j++) if (QS[j].y === x.y) { first = false; break; }
        if (first) { k = 1; for (j = i + 1; j < n; j++) if (QS[j].y === x.y) k++; if (k >= 2) p += k >= 5 ? B.year5 * 3 : (k >= 3 ? B.year3 : B.year2); }
      }
    }
    if (fab >= 3) p += B.fabas3 * 3;
    return p + bits(twos & ~threes) * B.word2 + bits(threes) * B.word3;
  }
  AI.fastPower = fastPower;
  // 強い順に並んだ札から、重さごとに per 枚まで残す
  function strat(sorted, per) {
    var cnt = {}, out = [];
    sorted.forEach(function (c) { var w = R.weight[c.def.rar]; cnt[w] = (cnt[w] || 0) + 1; if (cnt[w] <= per) out.push(c); });
    return out;
  }
  function weightOf(cards) { var w = 0; for (var i = 0; i < cards.length; i++) w += R.weight[cards[i].def.rar]; return w; }
  function combos(arr, k, cb) {            // arr から k 枚えらぶ組み合わせを全部
    var idx = [], n = arr.length; if (k > n) return;
    for (var i = 0; i < k; i++) idx.push(i);
    while (true) {
      cb(idx.map(function (x) { return arr[x]; }));
      var p = k - 1; while (p >= 0 && idx[p] === n - k + p) p--;
      if (p < 0) break;
      idx[p]++; for (var r = p + 1; r < k; r++) idx[r] = idx[r - 1] + 1;
    }
  }
  // ---- 絆をそろえたデッキ ----
  // 持っている札の中の「同じ歌手」「同じ年」の組ごとに、その組の札を入れたいちばん強いデッキを作る。
  // 返す値 = [{ name: '同じ歌手「○○」', deck, power }]（強い順）。押すたびに順番に見せるためのもの
  AI.themeDecks = function (owned) {
    var groups = {}, out = [], n = R.deckSize;
    owned.forEach(function (c) {
      var ka = 'a:' + E.act(c.def); (groups[ka] = groups[ka] || { name: '同じ歌手「' + E.act(c.def) + '」', cards: [] }).cards.push(c);
      if (c.def.year) { var ky = 'y:' + c.def.year; (groups[ky] = groups[ky] || { name: '同じ年「' + c.def.year + '年」', cards: [] }).cards.push(c); }
      c.def.words.forEach(function (w) { if (R.bondWords[w]) { var kw = 'w:' + w; (groups[kw] = groups[kw] || { name: '称号「' + R.bondWords[w] + '」', cards: [], word: 1 }).cards.push(c); } });
    });
    var byPop = owned.slice().sort(function (a, b) { return E.popOf(b.def, b.stack) - E.popOf(a.def, a.stack); });
    Object.keys(groups).forEach(function (k) {
      var g = groups[k]; if (g.cards.length < 2) return;
      var mem = g.cards.slice().sort(function (a, b) { return E.popOf(b.def, b.stack) - E.popOf(a.def, a.stack); }).slice(0, 6);
      var rest = strat(byPop.filter(function (c) { return g.cards.indexOf(c) < 0; }), 4), best = null, bv = -1;
      for (var m = Math.min(n, mem.length); m >= 2; m--) {
        combos(mem, m, function (ms) {
          var wm = weightOf(ms); if (wm > R.cap) return;
          if (m === n) { var v0 = fastPower(ms); if (v0 > bv) { bv = v0; best = ms; } return; }
          combos(rest, n - m, function (rs) {
            if (wm + weightOf(rs) > R.cap) return;
            var cards = ms.concat(rs), v = fastPower(cards) + m * 0.5;     // 組の札が多い方を少し優先
            if (v > bv) { bv = v; best = cards; }
          });
        });
      }
      if (best) { var d = AI.withOshi(best); out.push({ name: g.name, deck: d, power: E.deckPower(d) }); }
    });
    return out.sort(function (a, b) { return b.power - a.power; });
  };
  // ---- ランダムなデッキ ----
  // でたらめに組んだデッキをたくさん作り、強い方から12個のうち1つを返す（avoid = いまのデッキの id をつなげた文字。同じものは返さない）
  AI.randomDeck = function (owned, avoid, rnd) {
    rnd = rnd || Math.random;
    var n = R.deckSize, list = [], seen = {};
    for (var t = 0; t < 500; t++) {
      var pool = owned.slice(), cards = [], w = 0, guard = 0;
      while (cards.length < n && pool.length && guard++ < 80) {
        var c = pool.splice(Math.floor(rnd() * pool.length), 1)[0];
        if (w + R.weight[c.def.rar] > R.cap - (n - cards.length - 1)) continue;
        cards.push(c); w += R.weight[c.def.rar];
      }
      if (cards.length < n) continue;
      var key = cards.map(function (x) { return x.def.id; }).sort().join();
      if (seen[key] || key === avoid) continue;
      seen[key] = 1;
      var d = AI.withOshi(cards); list.push({ deck: d, power: E.deckPower(d) });
    }
    list.sort(function (a, b) { return b.power - a.power; });
    list = list.slice(0, 12);
    return list.length ? list[Math.floor(rnd() * list.length)].deck : null;
  };

  // ---- 固定した札を入れたまま組む ----
  // keep = 固定した札（1〜4枚）。残りの枠を、持っている札から選ぶ。強い順に、札がちがう組み合わせを count 個まで返す。
  // 返す値 = [{ deck, power }]（固定した札が重すぎて5枚にできない時は空）
  AI.keepDecks = function (owned, keep, count) {
    var n = R.deckSize, need = n - keep.length, kw = weightOf(keep), out = [];
    if (need <= 0 || kw + need > R.cap) return out;
    var kid = {}; keep.forEach(function (c) { kid[c.def.id] = 1; });
    // 残りの枠に入る重さの札だけ見る。重さごとに強い方から12枚＋固定した札と絆になる札（軽い札しか入らない時に候補が無くならないように）
    var maxW = R.cap - kw - (need - 1);
    var elig = owned.filter(function (c) { return !kid[c.def.id] && R.weight[c.def.rar] <= maxW; }).sort(function (a, b) { return E.popOf(b.def, b.stack) - E.popOf(a.def, a.stack); });
    var pool = elig;
    if (elig.length > 44) {
      var cnt = {}; pool = [];
      elig.forEach(function (c) { var w = R.weight[c.def.rar]; cnt[w] = (cnt[w] || 0) + 1; if (cnt[w] <= 12) pool.push(c); });
      elig.forEach(function (c) { if (pool.length < 56 && pool.indexOf(c) < 0 && keep.some(function (k) { return E.act(k.def) === E.act(c.def) || (k.def.year && k.def.year === c.def.year); })) pool.push(c); });
    }
    var all = [];
    combos(pool, need, function (rs) {
      if (kw + weightOf(rs) > R.cap) return;
      all.push({ rs: rs, v: fastPower(keep.concat(rs)) });
    });
    all.sort(function (a, b) { return b.v - a.v; });
    var gap = Math.min(2, need), picked = [];
    for (var i = 0; i < all.length && picked.length < count; i++) {
      var ok = picked.every(function (p) { return all[i].rs.filter(function (c) { return p.rs.indexOf(c) < 0; }).length >= gap; });
      if (ok) picked.push(all[i]);
    }
    picked.forEach(function (p) { var d = AI.withOshi(keep.concat(p.rs)); out.push({ deck: d, power: E.deckPower(d) }); });
    return out.sort(function (a, b) { return b.power - a.power; });
  };

  // ---- コンピューターのデッキ ----
  // 全部の札（defs）から、総合力が target に近い5枚を選ぶ。maxStack = 重ねてよい回数
  AI.cpuDeck = function (defs, target, rnd, maxStack) {
    rnd = rnd || Math.random;
    var best = null, bd = 1e9;
    for (var t = 0; t < 400; t++) {
      var cards = [], used = {}, w = 0, guard = 0;
      while (cards.length < R.deckSize && guard++ < 60) {
        var d = defs[Math.floor(rnd() * defs.length)];
        if (used[d.id]) continue;
        if (w + R.weight[d.rar] > R.cap - (R.deckSize - cards.length - 1)) continue;   // 残りの札の分（最低1ずつ）を残す
        used[d.id] = 1; w += R.weight[d.rar];
        cards.push({ def: d, stack: maxStack ? Math.floor(rnd() * (maxStack + 1)) : 0 });
      }
      if (cards.length < R.deckSize) continue;
      var deck = AI.autoDeck(cards);
      var diff = Math.abs(E.deckPower(deck) - target) + rnd() * 0.9;
      if (diff < bd) { bd = diff; best = deck; }
    }
    return best;
  };

  // ステージの効き目を3つ選ぶ（同じものは出さない）
  AI.pickFx = function (rnd) {
    rnd = rnd || Math.random;
    var pool = root.STAGE_FX.slice(), out = [];
    for (var i = 0; i < 3; i++) out.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
    return out;
  };

  root.AI = AI;
})(typeof window !== 'undefined' ? window : globalThis);
