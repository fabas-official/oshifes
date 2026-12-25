/* 記録の置き場（端末の中だけ・ログインなし）。持っている札・デッキ・パックの残り・対戦の記録。
   保存に失敗しても（シークレットモードなど）遊べるよう、読み書きは必ず try で囲む。 */
(function (root) {
  'use strict';
  // ----- 記録の枠（12/10 内田さん「うっちーPは残して、もう一度1からのやつを作りたい」・配信用）-----
  //   ?slot=2〜9 で別の枠（持っている札・ランキングの名前・合言葉のそろえ も別）。?slot=1 で元の枠へ戻る。
  //   選んだ枠はそのタブの間だけ覚える（録画用の ?rec=1 と同じ）。音の設定と言葉は枠で分けない。
  var SL = '';
  try {
    var mS = /[?&]slot=(\d)(&|$)/.exec(root.location ? root.location.search : '');
    if (mS) { if (+mS[1] >= 2) root.sessionStorage.setItem('oshifes_slot', mS[1]); else root.sessionStorage.removeItem('oshifes_slot'); }
    var sv = root.sessionStorage.getItem('oshifes_slot');
    if (sv && +sv >= 2 && +sv <= 9) SL = '_s' + sv;
  } catch (e) { /* 覚えられない時は、元の枠で遊ぶ */ }
  root.OSHI_SLOT = SL;      // online.js・sync.js も、この印を保存の名前に付ける
  var KEY = 'oshifes_trial_v1' + SL, R = root.RULES;
  var S = {};

  function CK() { return root.OshiClock ? root.OshiClock.now() : Date.now(); }      // 12/25: 日付を数える時の「今」（js/clock.js）
  function today() { var d = new Date(CK()); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function md() { var d = new Date(CK()); return (d.getMonth() + 1) + '/' + ('0' + d.getDate()).slice(-2); }
  function fresh() {
    return { v: 1, pack: '80a', owned: {}, deck: { ids: [], oshi: null }, packs: { day: today(), left: R.packsFirstDay }, opened: 0, hist: [], reward: { day: today(), left: R.rewardPerDay }, rec: { win: 0, lose: 0, draw: 0 }, fans: 0, seenNew: {}, days: 1, dayLast: today(), gift: null, sets: {} };
  }
  S.data = fresh();
  S.load = function () {
    try {
      var t = root.localStorage.getItem(KEY);
      if (t) { var d = JSON.parse(t); if (d && d.v === 1) S.data = d; }
    } catch (e) { /* 読めない時は新しい記録で始める */ }
    return S.daily(S.data);
  };
  // 日が変わっていたら、パックとごほうびを今日の分へ（12/06: 記録をそろえた後にも同じ決まりを使うので分けた）
  S.daily = function (d2) {
    var t2 = today(), rk = R.rank[R.rankOf(d2.fans || 0)];      // 毎日のパックとごほうびの回数は、会場ランクで増える（12/05）
    // 遊んだ日数（通算）。日が変わって開いた時に1つ進む。決まった日には、次のパックにプレゼントが付く
    // （数えるのは app.js の stampCheck。スタンプと同じ数）
    if (!d2.sets) d2.sets = {};
    // 12/25: 先の日付の印（時計を進めていた時に付いた物）は「今日の分はもう受け取った」と数える＝時計を戻しても、もう一度は戻らない
    if (d2.packs.day > t2) d2.packs.day = t2;
    if (d2.reward.day > t2) d2.reward.day = t2;
    if (d2.packs.day !== t2) { d2.packs = { day: t2, left: Math.max(d2.packs.left, rk.packs) }; }      // 日が変わったらパックが戻る（余りは消さない）
    if (d2.reward.day !== t2) { d2.reward = { day: t2, left: rk.reward, lose: rk.reward }; }
    return d2;
  };
  S.today = today;
  S.save = function () { try { root.localStorage.setItem(KEY, JSON.stringify(S.data)); } catch (e) { /* 保存できなくても続ける */ } };
  S.reset = function () { S.data = fresh(); S.save(); };

  var byId = {}, base = {};
  root.CARDS.forEach(function (c) { byId[c.id] = c; base[c.id] = 1; });
  // 季節の限定カード（data.js の SEASON_CARDS）。CARDS とは別の並び＝図鑑の「ぜんぶ」の数やパックの数には入れない。引く・持つ・デッキ・対戦は同じ形で使える
  (root.SEASON_CARDS || []).forEach(function (c) { byId[c.id] = c; });
  // 季節の言葉（「クリスマス」など）は、同じステージに2枚で絆になる（称号の絆と同じ数字）
  (root.SEASONS || []).forEach(function (s) { if (s.word && s.bond) R.bondWords[s.word] = s.bond; });
  S.def = function (id) { return byId[id]; };
  S.stack = function (id) { var o = S.data.owned[id]; return o ? Math.min(3, o.n - 1) : -1; };   // 持っていない札は -1
  S.has = function (id) { return !!S.data.owned[id]; };
  S.count = function () { return Object.keys(S.data.owned).filter(function (id) { return base[id]; }).length; };      // 図鑑の数（限定カードは別に数える＝「〜／2064」をこえないように）
  S.countOf = function (ids) { return ids.filter(function (id) { return !!S.data.owned[id]; }).length; };
  S.ownedList = function () {
    return root.CARDS.concat(root.SEASON_CARDS || []).filter(function (c) { return S.has(c.id); }).map(function (c) { return { def: c, stack: S.stack(c.id) }; });      // 限定カードもデッキに使える
  };
  // 札を1枚もらう。返す値 = { isNew: 初めてか, stack: もらった後の重ね, over: もう重ねられなかったか }
  S.give = function (id) {
    var o = S.data.owned[id];
    if (!o) { S.data.owned[id] = { n: 1, first: md() }; S.data.seenNew[id] = 1; return { isNew: true, stack: 0, over: false }; }
    if (o.n >= 4) return { isNew: false, stack: 3, over: true };
    o.n++; return { isNew: false, stack: o.n - 1, over: false };
  };
  // いまのデッキ（Engine が使う形）。持っていない札の id は捨てる
  S.deck = function () {
    var d = S.data.deck, ids = d.ids.filter(function (id) { return S.has(id); });
    return { cards: ids.map(function (id) { return { def: byId[id], stack: S.stack(id) }; }), oshi: d.oshi ? ids.indexOf(d.oshi) : -1 };
  };
  // デッキを3つ覚えておける（12/05）。いま使っているデッキは今までどおり data.deck。data.decks は3つの置き場、data.deckNo はいまの番号
  S.slots = function () { var d = S.data; if (!d.decks) { d.decks = [null, null, null]; d.deckNo = 0; } d.decks[d.deckNo] = d.deck; return d.decks; };
  S.useSlot = function (n) { var d = S.data, a = S.slots(); d.deckNo = n; if (!a[n]) a[n] = { ids: [], oshi: null }; d.deck = a[n]; S.save(); };
  S.deckOf = function (n) {
    var d = S.slots()[n]; if (!d) return { cards: [], oshi: -1 };
    var ids = d.ids.filter(function (id) { return S.has(id); });
    return { cards: ids.map(function (id) { return { def: byId[id], stack: S.stack(id) }; }), oshi: d.oshi ? ids.indexOf(d.oshi) : -1 };
  };
  // 固定した札（おまかせで入れ替えない札）の id。デッキに入っている札だけ
  S.keep = function () {
    var d = S.data.deck;
    return (d.keep || []).filter(function (id) { return d.ids.indexOf(id) >= 0 && S.has(id); });
  };
  S.setDeck = function (deck) {
    var ids = deck.cards.map(function (c) { return c.def.id; });
    S.data.deck = { ids: ids, oshi: deck.oshi >= 0 && deck.cards[deck.oshi] ? deck.cards[deck.oshi].def.id : null, keep: S.keep().filter(function (id) { return ids.indexOf(id) >= 0; }),
      hide: (S.data.deck.hide || []).filter(function (id) { return ids.indexOf(id) >= 0; }) };      // 留守番デッキの隠す札（組み直しても、残った札の分は覚えておく）
    S.save();
  };

  root.Store = S;
})(window);
