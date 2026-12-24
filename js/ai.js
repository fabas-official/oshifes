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
  // ---- 戦い方（キャラの性格）2026-12-17 内田さん「速攻型・後半のステージを重視する人・あんまり考えずバンバン置いちゃう人…キャラに応じて攻め方を変える」 ----
  // どの戦い方も「考えて打つ手（先読み）」と「考えずに打つ手（うっかり＝loose の割合）」の2つでできている。
  //   - 考えて打つ手: 先読みで勝ちの見込みがほぼ同じ手（tol 以内）が並んだ時だけ、その性格に合う手を選ぶ（強さはほとんど落ちない）
  //   - 考えずに打つ手: いままでは でたらめ だった。これを「その性格らしい打ち方」にする（下の段の相手ほど、性格がはっきり見える）
  // 強さ（勝ちやすさ）は、相手の段（強敵・少し上・同じ・少し下）の k と loose で決まる。戦い方ごとの差は lf（うっかりの割合にかける倍率）で、
  //   同じ段なら どの戦い方でも勝ちやすさがほぼ同じになるように合わせる（scratchpad の style_cal.py で数えて決めた）。
  // 12/07 の点検で「戦い方をくじにすると相手が弱くなった（人の勝ち2%→15%）」ので、性格を出すのは「ほぼ同じ見込みの手の中」と「うっかりの手」だけにしている。
  // lf = うっかりの割合にかける倍率（12/17 数えた: 同じ総合力・k10 で、うっかりの手を「性格らしい手」だけにした時の人の勝ち%＝
  //   でたらめ 81／速攻 94／夜型 71／バンバン 87／一点集中 90／絆 93／追いかけ 87、考えて打つ手だけなら どれも 53。
  //   堅実と同じ勝ちやすさになる倍率 = (81−53) ÷ (その性格−53)。夜型は でたらめより強いので 1 より大きい）
  // tol = 考えて打つ時に「ほぼ同じ見込み」とみなす幅。k が小さい相手（20未満）は見込みの数字が荒いので、性格は うっかりの手だけで出す
  AI.STYLES = {
    steady: { lf: 1,    tol: 0 },        // 堅実: よく考えて置く（いままでのコンピューターと同じ）
    rush:   { lf: 0.69, tol: 0.02 },     // 速攻: 強い札を早く出し、昼・夕方の部から取りに来る
    late:   { lf: 1.5,  tol: 0.02 },     // 夜型: 弱い札で昼をしのぎ、強い札は夜の部までとっておく
    wild:   { lf: 0.82, tol: 0.03 },     // バンバン: あまり考えずに、手元の大きい札からどんどん置く
    focus:  { lf: 0.74, tol: 0.02 },     // 一点集中: ステージを1つ捨てて、残りの2つに全力
    bond:   { lf: 0.70, tol: 0.02 },     // 絆: 同じ歌手・同じ年・同じ称号の札を、同じステージにそろえる
    follow: { lf: 0.83, tol: 0.02 }      // 追いかけ: 前のターンにあなたが置いたステージへ、強い札をぶつけてくる
  };
  // 札が手札の中で何番目に強いか（0=いちばん弱い 〜 1=いちばん強い）
  function handRank(hand, i) {
    if (hand.length < 2) return 1;
    var lo = 0; for (var j = 0; j < hand.length; j++) if (hand[j].pop < hand[i].pop) lo++;
    return lo / (hand.length - 1);
  }
  // 同じステージに置くと絆になる相手か（同じ歌手・同じ年・同じ称号）
  function bonds(a, b) {
    if (!a.fabas && !b.fabas && E.act(a) === E.act(b)) return true;      // Fabas の札は「同じ歌手」の絆に数えない（12/24）
    if (a.year && a.year === b.year) return true;
    for (var i = 0; i < a.words.length; i++) if (R.bondWords[a.words[i]] && b.words.indexOf(a.words[i]) >= 0) return true;
    return false;
  }
  // その手が、その性格にどれだけ合うか（大きいほど選びたい）。mem = 1試合のあいだ覚えておく物（一点集中の「捨てるステージ」など）
  function styleScore(st, side, m, style, mem) {
    var hand = st.hands[side], r = handRank(hand, m.i), s = m.s, t = st.turn, n = st.stages[s].cards[side].length, j, k;
    switch (style) {
      case 'rush':   // 早いステージほど・強い札ほど（3ターン目までは特に）
        return (2 - s) * 1.2 + (t <= 3 ? 2 * r : r * 0.5);
      case 'late':   // 強い札は夜、弱い札は昼。はじめの2ターンは弱い札から出す
        return (s === 2 ? 2 * r : (s === 1 ? 1.2 * r : 2 * (1 - r))) + (t <= 2 ? 1.5 * (1 - r) : 0) + (t >= 4 ? 1.5 * r : 0);
      case 'wild':   // 大きい札から、どこにでも
        return 3 * r;
      case 'focus': {   // 捨てるステージには弱い札を1枚まで。ほかの2つには強い札を
        var sk = mem && mem.skip !== undefined ? mem.skip : 0;      // 捨てるステージは試合のはじめに AI.choose が決める
        if (s === sk) return n >= 1 ? -3 : 2 * (1 - r) - 0.5;
        return 1 + 1.5 * r + (n >= 1 ? 0.5 : 0);
      }
      case 'bond': {   // すでに置いた仲間と絆になるステージへ。仲間が手札に残っているなら、2枚入る空きのあるステージへ
        var c = hand[m.i].def, here = 0, inHand = 0, cs = st.stages[s].cards[side];
        for (j = 0; j < cs.length; j++) if (bonds(c, cs[j].inst.def)) here++;
        for (k = 0; k < hand.length; k++) if (k !== m.i && bonds(c, hand[k].def)) inHand++;
        return here * 2.5 + (inHand && n <= 1 && !here ? 1 : 0) + 0.4 * r;
      }
      case 'follow': {   // 前のターンに相手が置いたステージへ（まだ開いていれば）
        var last = -1, os = 1 - side;
        for (j = 0; j < 3; j++) for (k = 0; k < st.stages[j].cards[os].length; k++) if (st.stages[j].cards[os][k].turn === t - 1) last = j;
        if (last < 0 || st.stages[last].closed) return r;      // 1ターン目・追いかける先が終わった時は、強い札から
        return (s === last ? 2.5 : 0) + 1.2 * r;
      }
    }
    return 0;
  }
  // 考えずに打つ手（うっかりの手）。性格のある相手は その性格らしく、堅実な相手は いままでどおり でたらめ
  function naive(st, side, moves, style, mem, rnd) {
    if (!style || style === 'steady') return pick(moves, rnd);
    var best = moves[0], bv = -1e9;
    for (var a = 0; a < moves.length; a++) {
      var v = styleScore(st, side, moves[a], style, mem) + rnd() * (style === 'wild' ? 1.6 : 0.6);      // 少しだけ揺らす（毎回まったく同じにならないように）
      if (v > bv) { bv = v; best = moves[a]; }
    }
    return best;
  }
  AI.styleScore = styleScore;
  // o = { k: 1手あたりに試す回数, rnd: 乱数, loose: この割合で適当に打つ（弱いコンピューター用）, blind: 相手の手札を見ない,
  //       style: 戦い方（AI.STYLES のキー）, mem: 1試合のあいだ覚えておく物（試合ごとに {} を渡す） }
  // 返す値 = { i, s, score（0〜1・勝てそうな見込み） }
  AI.choose = function (st, side, o) {
    o = o || {};
    var rnd = o.rnd || Math.random, k = o.k || 30, moves = E.legal(st, side), sty = AI.STYLES[o.style] || null;
    if (moves.length === 1) return { i: moves[0].i, s: moves[0].s, score: 0.5 };
    if (o.style === 'focus' && o.mem && o.mem.skip === undefined) o.mem.skip = [0, 0, 1][Math.floor(rnd() * 3)];      // 一点集中: 捨てるステージ（昼が多め。夜は最後の1枚が必ず入るので捨てられない）
    var loose = Math.max(0, Math.min(1, (o.loose || 0) * (o.lf !== undefined ? o.lf : (sty ? sty.lf : 1))));      // 性格ごとの倍率 lf（うっかりの手の強さが性格でちがうので、段ごとの勝ちやすさがそろうように）
    if (loose && rnd() < loose) { var m0 = naive(st, side, moves, o.style, o.mem, rnd); return { i: m0.i, s: m0.s, score: 0.5 }; }
    var best = null, bv = -1, opp = E.legal(st, 1 - side), vals = [];
    for (var a = 0; a < moves.length; a++) {
      var m = moves[a], v = 0;
      for (var j = 0; j < k; j++) {
        var c = E.clone(st), om = pick(opp, rnd);
        if (o.blind) guessHand(c, 1 - side, rnd);
        E.play(c, side === 0 ? m : om, side === 0 ? om : m, null);
        v += rollout(c, side, rnd);
      }
      v /= k; vals.push(v);
      if (v > bv) { bv = v; best = m; }
    }
    if (sty && sty.tol && k >= 20) {      // 見込みがほぼ同じ手の中から、性格に合う手を選ぶ
      var bs = -1e9;
      for (a = 0; a < moves.length; a++) {
        if (vals[a] < bv - sty.tol) continue;
        var sc = styleScore(st, side, moves[a], o.style, o.mem) + vals[a] * 10;
        if (sc > bs) { bs = sc; best = moves[a]; }
      }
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
    var d = c.def, m = 0, i, a = d.fabas ? 'Fabas:' + d.id : E.act(d);      // Fabas の札は「同じ歌手」の絆に数えない（12/24）＝1枚ずつ別の歌手として数える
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

  // ---- ねらった総合力のデッキ（2026-12-17）----
  // 内田さん「自分の総合力が70を超えてくると、相手が弱い時がある」。数えると、総合力70の時に強敵が63〜68・同じ強さが56〜60しか作れていなかった
  //   （cpuDeck は でたらめに組んだ5枚から近い物を選ぶので、強いデッキ＝絆のそろったデッキ に届かない）。
  // ここでは ①まず cpuDeck で探し ②届かなければ「強いデッキ」を作り（くじで選んだ札の中から いちばん強い5枚／同じ歌手・同じ年の札を軸に組む）
  // ③重ねを1つずつ下げて、ねらった数字ぴったりまで下ろす。返す値 = デッキ（届かない時は、作れた中でいちばん強いデッキ）
  // 強いデッキの見本帳: 同じ歌手（グループの仲間を含む）の札が5枚以上ある組ごとに、その組でいちばん強い5枚（推しの5枚の絆が付く）。
  //   366組を全部作っても十数ミリ秒。山（pool）・重ね・重さの上限ごとに1回だけ作って覚えておく。返す値 = [{ deck, p }]（弱い順）
  var LIB = {};
  function artistLib(pool, sk, key) {
    var ck = key + '|' + sk + '|' + R.cap;
    if (LIB[ck]) return LIB[ck];
    var by = {}, out = [];
    pool.forEach(function (d) { if (d.fabas) return; var a = E.act(d); (by[a] = by[a] || []).push(d); });      // Fabas だけの5枚組は、コンピューターの相手に作らない（12/24・前と同じ顔ぶれのまま）
    Object.keys(by).forEach(function (a) {
      var g = by[a]; if (g.length < R.deckSize) return;
      var d = AI.autoDeck(g.slice(0, 40).map(function (x) { return { def: x, stack: sk }; }));
      if (d && d.cards.length === R.deckSize && E.deckWeight(d) <= R.cap) out.push({ deck: d, p: E.deckPower(d) });      // 5枚で上限をこえる組は使えない
    });
    // 5枚そろう組が少ない山（印でそろえた山など。しずくの札は同じ歌手で5枚そろう組が1つも無い）は、
    //   同じ歌手3枚以上の組 ＋ 山の中の強い札（重さごとに3枚）でも作る
    if (out.length < 40) {
      var top = strat(pool.slice().sort(function (x, y) { return E.popOf(y, sk) - E.popOf(x, sk); }).map(function (d) { return { def: d, stack: sk }; }), 3);
      var d0 = AI.autoDeck(top); if (d0 && d0.cards.length === R.deckSize && E.deckWeight(d0) <= R.cap) out.push({ deck: d0, p: E.deckPower(d0) });
      Object.keys(by).filter(function (a) { return by[a].length >= 3; }).slice(0, 40).forEach(function (a) {
        var ids = {}, cs = by[a].slice(0, 6).map(function (x) { ids[x.id] = 1; return { def: x, stack: sk }; });
        top.forEach(function (c) { if (!ids[c.def.id]) cs.push(c); });
        var d = AI.autoDeck(cs);
        if (d && d.cards.length === R.deckSize && E.deckWeight(d) <= R.cap) out.push({ deck: d, p: E.deckPower(d) });
      });
    }
    out.sort(function (x, y) { return x.p - y.p; });
    return (LIB[ck] = out);
  }
  function withStack(defs, sk) { return defs.map(function (d) { return { def: d, stack: sk }; }); }
  function poolKey(pool, o) { return (o && o.key) || ('n' + pool.length + ':' + (pool[0] ? pool[0].id : '') + ':' + (pool[pool.length - 1] ? pool[pool.length - 1].id : '')); }
  // 重ねを下げて target に近づける（target を下回らないところまで）
  function trimTo(deck, target, rnd) {
    var cards = deck.cards.map(function (c) { return { def: c.def, stack: c.stack }; }), d = { cards: cards, oshi: deck.oshi }, p = E.deckPower(d);
    for (var guard = 0; guard < 20 && p > target; guard++) {
      var bestI = -1, bestP = 1e9, ord = cards.map(function (c, i) { return i; }).sort(function () { return rnd() - 0.5; });
      for (var a = 0; a < ord.length; a++) {
        var c = cards[ord[a]]; if (!c.stack) continue;
        c.stack--; var q = E.deckPower(d); c.stack++;
        if (q < p && q >= target && q < bestP) { bestP = q; bestI = ord[a]; }
      }
      if (bestI < 0) break;
      cards[bestI].stack--; p = bestP;
    }
    return d;
  }
  // o = { key: 山の名前（見本帳を覚えておく鍵）, over: target をこえてよい幅（ふだん0）}
  AI.targetDeck = function (pool, target, maxStack, rnd, o) {
    rnd = rnd || Math.random; o = o || {};
    var d = AI.cpuDeck(pool, target, rnd, maxStack), p = E.deckPower(d);
    if (p >= target && p - target <= (o.over || 0)) return d;
    // くじで選んだ30枚の中の、いちばん強い5枚（いままでの強敵の作り方と同じ）。届けば重ねを下げて合わせる
    //   同じ歌手5枚のデッキは、対戦ではステージごとに絆が付くので、見た目の総合力より2〜4強く働く（12/17 数えた）。
    //   中くらいの総合力では いままでと同じ手ざわりにするため、見本帳より先にこちらを試す
    for (var r = 0; r < (o.rs === undefined ? 3 : o.rs); r++) {
      var defs = [], seen = {}, a;
      for (a = 0; a < 40 && defs.length < 30; a++) { var x = pool[Math.floor(rnd() * pool.length)]; if (!seen[x.id]) { seen[x.id] = 1; defs.push(x); } }
      if (defs.length < R.deckSize) break;
      var c = AI.autoDeck(withStack(defs, maxStack)), q = E.deckPower(c);
      if (q >= target) { var tc = trimTo(c, target, rnd), tq = E.deckPower(tc); if (tq - target <= 1) return tc; }
    }
    // 見本帳から、target 以上でいちばん近い数字の組（近い順に3つのうち1つ＝毎回同じ相手にならないように）を選び、重ねを下げて合わせる
    var lib = artistLib(pool, maxStack, poolKey(pool, o)), up = lib.filter(function (x) { return x.p >= target; });
    if (up.length) {
      var x = up[Math.floor(rnd() * Math.min(3, up.length))], t = trimTo(x.deck, target, rnd), tp = E.deckPower(t);
      if (Math.abs(tp - target) <= Math.abs(p - target)) return t;
      return d;
    }
    // 見本帳でも届かない（いちばん強い組より上の数字）: いちばん強い組と、でたらめの近い方で強い方
    var top = lib.length ? lib[lib.length - 1] : null;
    return top && top.p > p ? top.deck : d;
  };
  // その山で作れる、いちばん強いデッキの数字（相手の数字の上限）
  AI.ceiling = function (pool, maxStack, o) {
    var lib = artistLib(pool, maxStack, poolKey(pool, o));
    return lib.length ? lib[lib.length - 1].p : 0;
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
