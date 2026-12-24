/* 推しフェス おはこカードバトル ― 戦いの計算（フェス対決）
   画面と、計算の確かめ（sim/）が同じこのファイルを使う。画面のことは何も知らない。
   決まり:
   - デッキ5枚。毎ターン1枚を伏せてステージへ出し、同時にめくる。5ターン。
   - ステージは 昼(3ターン目の後に終わる)・夕方(4)・夜(5)。2つ取った方の勝ち。
   - 1つのステージに置けるのは1人3枚まで。最後の1枚は必ず夜の部に出る。 */
(function (root) {
  'use strict';
  var R = root.RULES, TR = root.TRAITS;
  var E = {};

  // ---- 乱数（種を決めれば毎回同じ結果になる。計算の確かめ用） ----
  E.rng = function (seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  };

  // ---- 札1枚の数字 ----
  E.weightOf = function (def) { return R.weight[def.rar]; };
  // def.sp = 季節の限定カードの上乗せ（+1〜2。data/seasons.json）。重さは元の札と同じなので、上乗せは小さくしてある
  E.popOf = function (def, stack) { return Math.round(R.pop[def.rar] * (def.boost ? R.boost : 1)) + (def.sp || 0) + R.stackPop[def.rar][stack || 0]; };
  E.traitV = function (def, stack) {
    if (!def.trait) return 0;
    return (R.trait[def.trait] || 0) + ((stack || 0) >= R.stackTraitAt ? R.traitUp : 0);
  };

  // 絆で「同じ歌手」と数える名前。グループの仲間のソロは、グループの名前で数える（def.group は build_data.py が付ける）
  E.act = function (def) { return def.group || def.artist; };

  // ---- デッキ ----
  // deck = { cards: [{def, stack}], oshi: 推し札の位置(0〜4) または -1 }
  E.deckWeight = function (deck) {
    var w = 0; for (var i = 0; i < deck.cards.length; i++) w += E.weightOf(deck.cards[i].def); return w;
  };
  E.deckSlack = function (deck) { return Math.max(0, (deck.cap > 0 ? deck.cap : R.cap) - E.deckWeight(deck)); };      // 12/25: デッキに持ち主の上限（cap）が付いていればそれで数える（ほかの人のデッキ。app.js deckFrom）
  // デッキの中でそろっている絆（画面の表示と総合力に使う）
  E.deckBonds = function (deck) {
    var by = {}, yr = {}, fab = 0, out = [], k, c;
    for (var i = 0; i < deck.cards.length; i++) {
      c = deck.cards[i].def;
      if (!c.fabas) (by[E.act(c)] = by[E.act(c)] || []).push(c);      // 12/24 夜: Fabas の札は「同じ歌手」の絆に数えない（Fabas だけの絆「嘘から出たまこと」がある）。
      //   札を16枚に増やして数えたら、両方の絆が付く形だと、同じ総合力の相手に 57〜70% 勝った（線は 55%）。「同じ歌手」を外すと 48〜54%（sim/bal_fabas.js）
      if (c.year) (yr[c.year] = yr[c.year] || []).push(c);   // 年が無い札（Fabas）は年の絆に数えない
      if (c.fabas) fab++;
    }
    for (k in by) if (by[k].length >= 2) out.push({ type: 'artist', key: k, n: by[k].length, v: by[k].length >= 5 ? R.bond.artist3 + R.bond.artist5 * 3 : (by[k].length >= 3 ? R.bond.artist3 : R.bond.artist2), name: by[k].length >= 5 ? '推しの5枚' : (by[k].length >= 3 ? 'ワンマンライブ' : '同じ歌手') });
    for (k in yr) if (yr[k].length >= 2) out.push({ type: 'year', key: k, n: yr[k].length, v: yr[k].length >= 5 ? R.bond.year5 * 3 : (yr[k].length >= 3 ? R.bond.year3 : R.bond.year2), name: yr[k].length >= 5 ? 'ベストヒット' + k : (yr[k].length >= 3 ? '同期' : '同じ年') });
    if (fab >= 3) out.push({ type: 'fabas', key: 'Fabas', n: fab, v: R.bond.fabas3 * 3, name: '嘘から出たまこと' });
    var wd = {}, wi;
    for (i = 0; i < deck.cards.length; i++) { c = deck.cards[i].def; for (wi = 0; wi < c.words.length; wi++) if (R.bondWords[c.words[wi]]) wd[c.words[wi]] = (wd[c.words[wi]] || 0) + 1; }
    for (k in wd) if (wd[k] >= 2) out.push({ type: 'word', key: k, n: wd[k], v: wd[k] >= 3 ? R.bond.word3 : R.bond.word2, name: '称号' });
    return out;
  };
  // 総合力 = 人気の合計（重ねを含む）＋ 推し札の上乗せ ＋ そろっている絆
  E.deckPower = function (deck) {
    var p = 0, i, b;
    for (i = 0; i < deck.cards.length; i++) {
      p += E.popOf(deck.cards[i].def, deck.cards[i].stack);
      if ((deck.cards[i].stack || 0) >= R.stackTraitAt) p += R.traitUp;       // 重ねで強くなった特性の分
    }
    if (deck.oshi >= 0) p += E.deckSlack(deck) * R.oshiPerSlack;
    b = E.deckBonds(deck);
    for (i = 0; i < b.length; i++) p += b[i].v;
    if (R.skill && R.skill.on) p += E.skillPower(deck);       // 12/23 必殺技の「平均の上乗せ」（試し版の時だけ）
    return p;
  };

  // ---- 必殺技（12/23・試し版。RULES.skill.on の時だけ動く）----
  // その札の必殺技。無い札は null。返す値 = { id, type, g, name, p: 出る確率(%), v: 効き目, lv: 重ね(0〜3), rar }
  E.skillOf = function (def, stack) {
    var K = R.skill; if (!K || !K.on) return null;
    var id = R.skillId(def); if (!id) return null;
    var mv = K.moves[id], ri = K.rars.indexOf(def.rar), lv = Math.max(0, Math.min(3, stack || 0)), own = K.own[def.orig || def.id];
    var name = (own && own.name) || mv.names[ri] || mv.names[2] || mv.names[1] || mv.names[0];
    if (mv.type === 'guard') return { id: id, type: 'guard', g: mv.g, name: name, p: K.def[lv], v: 0, lv: lv, rar: def.rar, own: !!(own && own.name) };
    var a = K.att[def.rar][lv];
    return { id: id, type: mv.type, g: '', name: name, p: a[0], v: mv.type === 'steal' ? Math.max(1, Math.ceil(a[1] * K.stealRate)) : a[1], lv: lv, rar: def.rar, own: !!(own && own.name) };
  };
  // 札に出す短い言葉（「+2」「相手−2」「2うばう」「よける」など）
  E.skillText = function (sk) {
    if (sk.type === 'up' || sk.type === 'team') return '+' + sk.v;
    if (sk.type === 'down') return '相手−' + sk.v;
    if (sk.type === 'steal') return sk.v + 'うばう';
    return sk.g === 'dodge' ? 'よける' : (sk.g === 'block' ? '半分にする' : 'はね返す');
  };
  // 総合力に入れる「平均の上乗せ」（出る確率 × 効き目 の合計。うばうは差が2倍動くので2倍。守りは小さな決まった数）
  E.skillPower = function (deck) {
    var K = R.skill, v = 0, i, sk;
    for (i = 0; i < deck.cards.length; i++) {
      sk = E.skillOf(deck.cards[i].def, deck.cards[i].stack); if (!sk) continue;
      v += sk.type === 'guard' ? K.guardEv * sk.p / 100 : sk.p / 100 * sk.v * (sk.type === 'steal' ? (K.stealK || 2) : (K.powK || 1));
    }
    return Math.round(v);
  };
  // 抽選（0以上1未満）。試合の種・ターン・だれの札か・何の抽選か で決まる＝同じ試合を別の端末で計算しても同じ結果（対人の時は tag をそろえる）
  E.skillRoll = function (st, side, salt) {
    var tag = st.skTag ? st.skTag[side] : side;
    return E.rng(((st.skSeed >>> 0) ^ Math.imul(st.turn * 8 + tag * 2 + salt + 1, 2654435761)) >>> 0)();
  };
  // このターンにめくった札の必殺技を、まとめて決める（E.play の中から呼ぶ）。
  //   決まり: めくった時に抽選／1つのステージで出るのは1人1回まで（守りも1回に数える）／守りは、相手の「下げる・うばう」が来た時に、そのステージにある守りの札で抽選
  //   両方の技は同時に決める（先に両方の「出たか」を決め、次に守り、最後に効き目）＝どちらの端末で計算しても同じ
  E.skills = function (st, ms, placed, ev) {
    var K = R.skill, acts = [], side, i, a;
    for (side = 0; side < 2; side++) {
      var p = placed[side], sk = p.inst.sk, g = st.stages[ms[side].s];
      if (!g.skUsed) { g.skUsed = [false, false]; g.sk = []; }
      if (!sk || sk.type === 'guard' || g.skUsed[side]) continue;
      if (E.skillRoll(st, side, 0) * 100 >= sk.p) continue;
      acts.push({ side: side, s: ms[side].s, sk: sk, p: p, guard: null });
    }
    for (i = 0; i < acts.length; i++) st.stages[acts[i].s].skUsed[acts[i].side] = true;
    for (i = 0; i < acts.length; i++) {      // 守り
      a = acts[i]; if (a.sk.type !== 'down' && a.sk.type !== 'steal') continue;
      var t = 1 - a.side, gs = st.stages[a.s], best = null, q = gs.cards[t], j, pr = { reflect: 3, dodge: 2, block: 1 };
      if (gs.skUsed[t]) continue;
      for (j = 0; j < q.length; j++) { var gk = q[j].inst.sk; if (gk && gk.type === 'guard' && (!best || gk.p > best.sk.p || (gk.p === best.sk.p && pr[gk.g] > pr[best.sk.g]))) best = { sk: gk, p: q[j] }; }
      if (!best || E.skillRoll(st, t, 1) * 100 >= best.sk.p) continue;
      gs.skUsed[t] = true; a.guard = { side: t, sk: best.sk, p: best.p };
    }
    for (i = 0; i < acts.length; i++) {      // 効き目（ステージの合計に足し引きする。E.stageScore が読む）
      a = acts[i]; var gg = st.stages[a.s], sk2 = a.sk, me = a.side, op = 1 - a.side, v = sk2.v, gd = a.guard ? a.guard.sk.g : '', eff = [];
      if (sk2.type === 'up' || sk2.type === 'team') eff.push({ to: me, v: v, name: sk2.name });
      else {
        if (gd === 'dodge') v = 0; else if (gd === 'block') v = Math.floor(v * K.blockRate);
        if (gd === 'reflect') { eff.push({ to: me, v: -v, name: a.guard.sk.name }); if (sk2.type === 'steal') eff.push({ to: op, v: v, name: a.guard.sk.name }); }
        else if (v) { eff.push({ to: op, v: -v, name: sk2.name }); if (sk2.type === 'steal') eff.push({ to: me, v: v, name: sk2.name }); }
      }
      gg.sk = gg.sk.concat(eff); a.eff = eff; a.v = v;
      if (ev) ev.push({ type: 'skill', side: me, s: a.s, sk: sk2, p: a.p, guard: a.guard, eff: eff, v: v });
    }
    return acts;
  };

  // ---- 試合を始める ----
  // decks: [自分, 相手] / fx: ステージの効き目3つ（STAGE_FX の中身）
  E.newMatch = function (decks, fx, seed) {      // seed = 必殺技の抽選の種（計算の確かめ・対人で、同じ結果にしたい時に渡す）
    var skOn = !!(R.skill && R.skill.on) && seed !== false;      // seed = false → その試合だけ必殺技なし（対人で、相手が必殺技の無い古い版の時）
    var st = { turn: 1, done: 0, over: false, winner: null, wins: [0, 0], hands: [[], []], stages: [], year5: [null, null], fab3: [false, false], art5: [null, null] };
    for (var s = 0; s < 3; s++) st.stages.push({ fx: fx[s], close: R.close[s], closed: false, winner: null, tot: null, cards: [[], []] });
    if (skOn) st.skSeed = (seed === undefined || seed === null ? Math.floor(Math.random() * 4294967296) : seed) >>> 0;
    for (var side = 0; side < 2; side++) {
      var d = decks[side], slack = E.deckSlack(d), yr = {}, fab = 0, ac = {};
      for (var i = 0; i < d.cards.length; i++) {
        var c = d.cards[i], oshi = (d.oshi === i);
        st.hands[side].push({
          def: c.def, stack: c.stack || 0, oshi: oshi,
          pop: E.popOf(c.def, c.stack) + (oshi ? slack * R.oshiPerSlack : 0),
          oshiPlus: oshi ? slack * R.oshiPerSlack : 0,
          tv: E.traitV(c.def, c.stack),
          sk: skOn ? E.skillOf(c.def, c.stack) : null
        });
        if (c.def.year) yr[c.def.year] = (yr[c.def.year] || 0) + 1;
        if (c.def.fabas) fab++;
        if (!c.def.fabas) ac[E.act(c.def)] = (ac[E.act(c.def)] || 0) + 1;      // Fabas は「推しの5枚」にも数えない（上と同じわけ）
      }
      for (var a in ac) if (ac[a] >= 5 && d.cards.length >= 5) st.art5[side] = a;   // 5枚ぜんぶ同じ歌手（仲間）＝推しの5枚
      for (var y in yr) if (yr[y] >= 5) st.year5[side] = y;      // 5枚ぜんぶ同じ年
      st.fab3[side] = fab >= 3;                                   // Fabas の3枚がデッキにそろっている
    }
    return st;
  };

  // 写し（先読みに使う）。置いた札の記録は後から変わらないので、配列だけ写す
  E.clone = function (st) {
    var c = { turn: st.turn, done: st.done, over: st.over, winner: st.winner, wins: [st.wins[0], st.wins[1]], hands: [st.hands[0].slice(), st.hands[1].slice()], stages: [], year5: st.year5, fab3: st.fab3, art5: st.art5 || [null, null], venue: st.venue, star: st.star, edge: st.edge, skSeed: st.skSeed, skTag: st.skTag, sim: true };
    for (var s = 0; s < 3; s++) {
      var g = st.stages[s];
      c.stages.push({ fx: g.fx, close: g.close, closed: g.closed, winner: g.winner, tot: g.tot, cards: [g.cards[0].slice(), g.cards[1].slice()], sk: g.sk, skUsed: g.skUsed });
    }
    return c;
  };

  // ---- 出せる場所 ----
  // 残りの札を最後まで置き切れる置き方だけを返す（夜の部は最後の1枚のために1席あけておく）
  function canFinish(counts, turn) {           // counts: 各ステージの自分の枚数（このターンの分を置いた後）/ turn: 次のターン
    if (turn > R.turns) return true;
    for (var s = 0; s < 3; s++) {
      if (R.close[s] >= turn && counts[s] < R.perStage) {
        counts[s]++; var ok = canFinish(counts, turn + 1); counts[s]--;
        if (ok) return true;
      }
    }
    return false;
  }
  E.legalStages = function (st, side) {
    var out = [], counts = [st.stages[0].cards[side].length, st.stages[1].cards[side].length, st.stages[2].cards[side].length];
    for (var s = 0; s < 3; s++) {
      if (st.stages[s].closed || counts[s] >= R.perStage) continue;
      counts[s]++;
      if (canFinish(counts, st.turn + 1)) out.push(s);
      counts[s]--;
    }
    return out;
  };
  E.legal = function (st, side) {
    var ss = E.legalStages(st, side), out = [];
    for (var i = 0; i < st.hands[side].length; i++) for (var j = 0; j < ss.length; j++) out.push({ i: i, s: ss[j] });
    return out;
  };

  // ---- ステージの点数 ----
  // detail=true の時は「なぜその数字か」の内訳も返す（画面用）。先読みでは false で速く回す。
  // その札に、会場の効き目が付くか
  E.venueHit = function (venue, d) {
    var vf = venue && R.venue[venue];
    if (!vf) return false;
    if (vf.type === 'light') return R.weight[d.rar] <= 2;
    if (vf.type === 'heavy') return R.weight[d.rar] >= 3;
    return vf.kinds.indexOf(d.kind) >= 0;
  };
  E.stageScore = function (st, s, detail) {
    var g = st.stages[s], fx = g.fx, t = Math.min(st.done, g.close);
    var res = { tot: [0, 0], tiewin: [false, false], rows: detail ? [[], []] : null, extra: detail ? [[], []] : null };
    var encore = [0, 0];
    for (var side = 0; side < 2; side++) {
      var ps = g.cards[side], n = ps.length, tot = 0, i, j, p, d, v, m;
      var ouen = 0, ouenFrom = -1, gassho = 0, gasshoFrom = -1;
      for (i = 0; i < n; i++) {
        if (ps[i].inst.def.trait === 'ouen') { ouen += ps[i].inst.tv; ouenFrom = i; }
        if (ps[i].inst.def.trait === 'oh_gassho') { gassho += ps[i].inst.tv; gasshoFrom = i; }
      }
      for (i = 0; i < n; i++) {
        p = ps[i]; d = p.inst.def; v = p.inst.pop; m = detail ? [] : null;
        if (detail && p.inst.oshiPlus) m.push({ k: 'oshi', label: '推し', v: p.inst.oshiPlus, inPop: true });
        // ステージの効き目
        var fv = 0;
        if (fx.type === 'kind' && d.kind === fx.kind) fv = R.fx.kind;
        else if (fx.type === 'word' && d.words.indexOf(fx.word) >= 0) fv = R.fx.word;
        else if (fx.type === 'light' && (d.rar === 'N' || d.rar === 'R')) fv = R.fx.light;
        else if (fx.type === 'heavy' && R.weight[d.rar] >= 3) fv = R.fx.heavy;
        else if (fx.type === 'era' && d.year && d.year >= fx.from && d.year <= fx.to) fv = R.fx.era;   // 年が無い札（Fabas）には付かない
        if (fv) { v += fv; if (detail) m.push({ k: 'fx', label: fx.name, v: fv }); }
        // 会場の効き目
        if (E.venueHit(st.venue, d)) { v += R.venue[st.venue].v; if (detail) m.push({ k: 'venue', label: '会場', v: R.venue[st.venue].v }); }
        // きょうの主役の歌手
        if (st.star && E.act(d) === st.star) { v += R.star; if (detail) m.push({ k: 'star', label: 'きょうの主役', v: R.star }); }
        // 貫禄（12/17）: 総合力がいちばん上の方で、強敵・少し上の相手のデッキが作れる上限に届かない時だけ、相手の札1枚ごとに足す（st.edge = [自分, 相手]）
        if (st.edge && st.edge[side]) { v += st.edge[side]; if (detail) m.push({ k: 'edge', label: '貫禄', v: st.edge[side] }); }
        // ぶつかり
        if (p.clash === 1) { v += R.clash; if (detail) m.push({ k: 'clash', label: 'ぶつかり', v: R.clash }); }
        if (p.loud) { v -= p.loud; if (detail) m.push({ k: 'loud', label: '大音量', v: -p.loud }); }
        // 特性
        var tr = d.trait, tv = p.inst.tv, add = 0;
        if (tr === 'hatsubutai') { if (p.turn === 1) add = tv; }
        else if (tr === 'sakinori') { if (p.first) add = tv; }
        else if (tr === 'jiwajiwa') { add = Math.max(0, t - p.turn) * R.trait.jiwajiwa + (p.inst.stack >= R.stackTraitAt ? R.traitUp : 0); }
        else if (tr === 'tabidachi') { if (p.turn === R.turns) add = tv; }
        else if (tr === 'tokiwokoete') { if (p.behind) add = tv; }
        else if (tr === 'duet') { if (n >= 2) add = tv; }
        else if (tr === 'hitori') { if (n === 1) add = tv; }
        else if (tr === 'tori') { if (s === 2) add = tv; }
        else if (tr === 'ichiban') { if (s === 0) add = tv; }
        else if (tr === 'oh_taisho') { add = tv; res.tiewin[side] = true; }
        else if (tr === 'oh_gyakuten') { if (p.lostOne) add = tv; }
        else if (tr === 'oh_makoto') { if (p.clash === -1) add = tv; }
        else if (tr === 'oh_kaigai') { if (s >= 1) add = tv; }
        else if (tr === 'oh_natsu') {
          var cnt = 0;
          for (var s2 = 0; s2 < 3; s2++) { var q = st.stages[s2].cards[side]; for (j = 0; j < q.length; j++) if (q[j] !== p && q[j].inst.def.year === d.year) cnt++; }
          add = cnt * tv;
        }
        else if (tr === 'oh_encore') { encore[side] += tv; }
        if (add) { v += add; if (detail) m.push({ k: 'trait', label: TR[tr].name, v: add }); }
        if (ouen && !(ouenFrom === i && ouen === p.inst.tv)) {
          var ov = ouen - (d.trait === 'ouen' ? p.inst.tv : 0);
          if (ov) { v += ov; if (detail) m.push({ k: 'trait', label: '声援', v: ov }); }
        }
        if (gassho && d.trait !== 'oh_gassho') { v += gassho; if (detail) m.push({ k: 'trait', label: '最後の合唱', v: gassho }); }
        if (v < 0) v = 0;
        tot += v;
        if (detail) res.rows[side].push({ p: p, total: v, mods: m });
      }
      // 絆（同じ歌手・同じ年が同じステージにそろう）
      if (n >= 2) {
        var mult = fx.type === 'bond2x' ? R.fx.bond2x : 1, ar = {}, yr = {}, wd = {}, k, b, wi;
        for (i = 0; i < n; i++) { d = ps[i].inst.def; if (!d.fabas) ar[E.act(d)] = (ar[E.act(d)] || 0) + 1; if (d.year) yr[d.year] = (yr[d.year] || 0) + 1; for (wi = 0; wi < d.words.length; wi++) if (R.bondWords[d.words[wi]]) wd[d.words[wi]] = (wd[d.words[wi]] || 0) + 1; }
        for (k in ar) if (ar[k] >= 2) { b = (ar[k] >= 3 ? R.bond.artist3 : R.bond.artist2) * mult; tot += b; if (detail) res.extra[side].push({ k: 'bond', label: (ar[k] >= 3 ? '絆 ワンマンライブ' : '絆 同じ歌手'), v: b }); }
        for (k in yr) if (yr[k] >= 2) { b = (yr[k] >= 3 ? R.bond.year3 : R.bond.year2) * mult; tot += b; if (detail) res.extra[side].push({ k: 'bond', label: (yr[k] >= 3 ? '絆 同期' : '絆 同じ年') + ' ' + k, v: b }); }
        for (k in wd) if (wd[k] >= 2) { b = (wd[k] >= 3 ? R.bond.word3 : R.bond.word2) * mult; tot += b; if (detail) res.extra[side].push({ k: 'bond', label: '絆 ' + R.bondWords[k], v: b }); }
      }
      if (n >= 1 && st.year5[side]) { tot += R.bond.year5; if (detail) res.extra[side].push({ k: 'bond', label: '絆 ベストヒット' + st.year5[side], v: R.bond.year5 }); }
      if (n >= 1 && st.art5 && st.art5[side]) { tot += R.bond.artist5; if (detail) res.extra[side].push({ k: 'bond', label: '絆 推しの5枚', v: R.bond.artist5 }); }
      if (st.fab3[side]) {
        var hasFab = false; for (i = 0; i < n; i++) if (ps[i].inst.def.fabas) hasFab = true;
        if (hasFab) { tot += R.bond.fabas3; if (detail) res.extra[side].push({ k: 'bond', label: '絆 嘘から出たまこと', v: R.bond.fabas3 }); }
      }
      // ステージの効き目（枚数で決まるもの）
      if (fx.type === 'solo' && n === 1) { tot += R.fx.solo; if (detail) res.extra[side].push({ k: 'fx', label: fx.name, v: R.fx.solo }); }
      if (fx.type === 'variety' && n >= 1) {
        var seen = {}, kinds = 0; for (i = 0; i < n; i++) if (!seen[ps[i].inst.def.year]) { seen[ps[i].inst.def.year] = 1; kinds++; }
        if (kinds >= 2) { tot += kinds * R.fx.variety; if (detail) res.extra[side].push({ k: 'fx', label: fx.name, v: kinds * R.fx.variety }); }
      }
      res.tot[side] = tot;
    }
    // 必殺技（12/23・試し版）: ステージの合計に足し引きする。0より下にはならない
    if (g.sk && g.sk.length) {
      for (var ki = 0; ki < g.sk.length; ki++) { var ke = g.sk[ki]; if (ke.hid) continue;      // hid = 画面で、まだ演出を見せていない技（見せた時に外す）
        res.tot[ke.to] += ke.v; if (detail) res.extra[ke.to].push({ k: 'skill', label: '必殺 ' + ke.name, v: ke.v }); }
      if (res.tot[0] < 0) res.tot[0] = 0; if (res.tot[1] < 0) res.tot[1] = 0;
    }
    if (fx.type === 'most') {
      var a = g.cards[0].length, bb = g.cards[1].length;
      if (a !== bb) { var w = a > bb ? 0 : 1; res.tot[w] += R.fx.most; if (detail) res.extra[w].push({ k: 'fx', label: fx.name, v: R.fx.most }); }
    }
    // アンコール: 負けている側だけに付く
    for (side = 0; side < 2; side++) {
      if (encore[side] && res.tot[side] < res.tot[1 - side]) {
        res.tot[side] += encore[side];
        if (detail) res.extra[side].push({ k: 'trait', label: 'アンコール', v: encore[side] });
      }
    }
    return res;
  };

  // 勝っている側（0/1）。同点は -1。「大賞の夜」は同点を自分の勝ちにする
  E.leader = function (sc) {
    if (sc.tot[0] > sc.tot[1]) return 0;
    if (sc.tot[1] > sc.tot[0]) return 1;
    if (sc.tiewin[0] && !sc.tiewin[1]) return 0;
    if (sc.tiewin[1] && !sc.tiewin[0]) return 1;
    return -1;
  };

  // ---- 1ターン進める ----
  // m0・m1 = {i: 手札の位置, s: ステージ}。ev に配列を渡すと、起きたことを順に入れる（画面の演出用）
  // 置く前の見こみ（12/04 内田さん「置くと数字がいくつになるかを、決定の前に見せる」）
  // side の手札 i をステージ s に置いたら、その札の人気とステージの合計がいくつになるか。
  // 相手がこのターンに出す札は分からないので、ぶつかり（±）は入らない。
  E.preview = function (st, side, i, s) {
    var c = E.clone(st), inst = st.hands[side][i], tr = inst.def.trait, g = st.stages[s], b = E.stageScore(st, s, false);
    var p = { inst: inst, turn: st.turn, first: false, behind: false, clash: 0, loud: 0, lostOne: false };
    if (tr === 'sakinori') p.first = g.cards[0].length + g.cards[1].length === 0;
    if (tr === 'tokiwokoete') p.behind = b.tot[side] < b.tot[1 - side];
    if (tr === 'oh_gyakuten') p.lostOne = st.wins[1 - side] > 0;
    c.hands[side].splice(i, 1);
    c.stages[s].cards[side] = c.stages[s].cards[side].concat([p]);
    c.done = st.turn;
    var a = E.stageScore(c, s, true), row = null;
    for (var k = 0; k < a.rows[side].length; k++) if (a.rows[side][k].p === p) row = a.rows[side][k];
    return { card: row ? row.total : inst.pop, before: b.tot[side], after: a.tot[side], opp: a.tot[1 - side] };
  };
  E.play = function (st, m0, m1, ev) {
    var ms = [m0, m1], placed = [null, null], side, s, sc;
    var lost = [st.wins[1] > 0, st.wins[0] > 0];           // すでにステージを1つ取られているか
    // 出す前のようす（先乗り・時をこえて の判定に使う）
    var before = [];
    for (s = 0; s < 3; s++) {
      var g0 = st.stages[s];
      before.push({ empty: g0.cards[0].length + g0.cards[1].length === 0, sc: null });
    }
    for (side = 0; side < 2; side++) {
      var m = ms[side], inst = st.hands[side][m.i], tr = inst.def.trait, p;
      p = { inst: inst, turn: st.turn, first: false, behind: false, clash: 0, loud: 0, lostOne: false };
      if (tr === 'sakinori') p.first = before[m.s].empty;
      if (tr === 'tokiwokoete') {
        if (!before[m.s].sc) before[m.s].sc = E.stageScore(st, m.s, false);
        p.behind = before[m.s].sc.tot[side] < before[m.s].sc.tot[1 - side];
      }
      if (tr === 'oh_gyakuten') p.lostOne = lost[side];
      placed[side] = p;
    }
    // 手札から取りのぞいて置く（先に両方の記録を作ってから置く＝同時にめくる）
    for (side = 0; side < 2; side++) {
      st.hands[side].splice(ms[side].i, 1);
      st.stages[ms[side].s].cards[side] = st.stages[ms[side].s].cards[side].concat([placed[side]]);
      if (ev) ev.push({ type: 'place', side: side, s: ms[side].s, p: placed[side] });
    }
    // ぶつかり（同じターン・同じステージ）
    if (m0.s === m1.s) {
      var k0 = placed[0].inst.def.kind, k1 = placed[1].inst.def.kind, win = -1;
      if (R.beats[k0] === k1) win = 0; else if (R.beats[k1] === k0) win = 1;
      if (win >= 0) { placed[win].clash = 1; placed[1 - win].clash = -1; }
      for (side = 0; side < 2; side++) if (placed[side].inst.def.trait === 'loud') placed[1 - side].loud = placed[side].inst.tv;
      if (ev) ev.push({ type: 'clash', s: m0.s, win: win, loud: [placed[0].loud, placed[1].loud] });
    }
    if (st.skSeed !== undefined && !st.sim) E.skills(st, ms, placed, ev);      // 12/23 必殺技（試し版の時だけ。先読みの写しでは抽選しない）
    st.done = st.turn;
    // 終わるステージ
    for (s = 0; s < 3; s++) {
      var g = st.stages[s];
      if (!g.closed && g.close === st.turn) {
        sc = E.stageScore(st, s, false);
        g.closed = true; g.tot = sc.tot; g.winner = E.leader(sc);
        if (g.winner >= 0) st.wins[g.winner]++;
        if (ev) ev.push({ type: 'close', s: s, winner: g.winner, tot: sc.tot });
      }
    }
    if (st.turn >= R.turns) {
      st.over = true;
      if (st.wins[0] !== st.wins[1]) st.winner = st.wins[0] > st.wins[1] ? 0 : 1;
      else {                                     // 取った数が同じ → 人気の合計で決める → それも同じなら引き分け
        var a = 0, b = 0;
        for (s = 0; s < 3; s++) { a += st.stages[s].tot[0]; b += st.stages[s].tot[1]; }
        st.winner = a > b ? 0 : (b > a ? 1 : -1);
        st.byTotal = [a, b];
      }
      if (ev) ev.push({ type: 'end', winner: st.winner, wins: st.wins.slice(), byTotal: st.byTotal || null });
    } else st.turn++;
    return st;
  };

  root.Engine = E;
})(typeof window !== 'undefined' ? window : globalThis);
