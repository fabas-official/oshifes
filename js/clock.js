// 推しフェス — 正しい時刻（2026-12-25）
// 端末の時計を動かして「今日の分」（パック・今日の1問・スタンプ・メダルの1日の上限）をもう一度もらう道をふさぐ。
//   通信がつながっている時: このページを出しているサーバーの時刻（返事の Date の行）で確かめ、端末の時計が3分より大きくずれていたら、サーバーの時刻で日付を数える。
//   つながらない時: 進んだ時計は信じる（つながらない所で遊ぶ人を止めない）。戻った時計は信じない（日付は後ろへ戻らない）。
//   開いたまま時計を動かした時: 端末の時計（Date）と、動かせない時計（performance.now）を比べて気づく。確かめが済むまでは、動かせない時計で数える。
//     ※ スマホが眠っていた間は「動かせない時計」が止まるので、起きた時も同じ道を通る（確かめが済めば、すぐ本当の時刻になる）。
//   自動の確かめ（webdriver）と、この PC のファイル（file:）では何もしない＝今までどおり端末の時計。
// 使う所: store.js の today / md、app.js の seaDay / wkNow / dayNo（日付を数える所だけ。ほかの時間の計算は端末の時計のまま）
// 送る物: 自分のページへの HEAD を1回（時計がずれている端末は2回）。何も書きこまない。
(function (root) {
  'use strict';
  var D = root.Date, P = root.performance, LS = 'oshifes_clock';
  var C = root.OshiClock = { on: false, ok: false, skew: 0, now: function () { return D.now(); }, ready: function (f) { f(); } };
  try { if ((root.navigator && root.navigator.webdriver) || !/^https?:$/.test(root.location.protocol) || !root.fetch || !P || !P.now) return; } catch (e) { return; }
  C.on = true;
  var TOL = 3 * 60e3;      // これより小さいずれは、時計のふつうの誤差（直さない）
  var WAIT = 1500;         // 始まる前に確かめを待つ、いちばん長い時間
  var last = 0;            // 前に確かめた時刻（端末に覚えておく）。これより前の時刻になっていたら、時計が戻されている
  try { var sv = JSON.parse(root.localStorage.getItem(LS) || 'null'); if (sv && sv.t > 0) { last = +sv.t; if (Math.abs(+sv.s) > TOL) C.skew = +sv.s; } } catch (e) { last = 0; }
  var hold = last > 0 && D.now() + C.skew < last - TOL;      // hold = 端末の時計を信じていない間
  var a = { t: hold ? last : D.now() + C.skew, m: P.now() };  // 最後に合わせた時刻と、その時の「動かせない時計」
  var busy = false, next = 0, settled = false, cbs = [];      // next = 次に確かめてよい時（確かめられなかった後は8秒あける。確かめられた後は、すぐ次を受ける）
  function est() { return a.t + (P.now() - a.m); }             // 動かせない時計で数えた今（本当の時刻より先へは進まない）
  function keep() { try { root.localStorage.setItem(LS, JSON.stringify({ t: Math.round(est()), s: C.skew })); } catch (e) { /* 覚えられなくても動く */ } }
  function ask() {         // サーバーの時刻を1回読む → 端末の時計との差（ミリ秒）
    var p0 = P.now();
    return root.fetch(root.location.pathname + '?clk=' + D.now().toString(36) + Math.random().toString(36).slice(2, 8), { method: 'HEAD', cache: 'no-store' }).then(function (r) {
      var h = r.headers.get('date'), ms = h ? D.parse(h) : NaN, age = +(r.headers.get('age') || 0);
      if (!(ms > 0) || !(age >= 0) || age > 3600) throw new Error('no date');      // 時刻が読めない返事は使わない
      return ms + age * 1000 + 500 + (P.now() - p0) / 2 - D.now();      // 途中で覚えられていた返事は、作られた時刻（Date）＋ たった秒数（Age）＝ 今
    });
  }
  function done(sk) {      // sk = サーバーとの差（確かめられなかった時は null）
    busy = false; settled = true; next = P.now() + (sk === null ? 8000 : 500);
    if (sk !== null) { C.skew = Math.abs(sk) <= TOL ? 0 : Math.round(sk); C.ok = true; hold = false; a = { t: D.now() + C.skew, m: P.now() }; last = a.t; keep(); }
    else if (hold && D.now() + C.skew > est()) { hold = false; a = { t: D.now() + C.skew, m: P.now() }; }      // つながらない時: 進んだ時計は信じる。戻った時計は信じない（hold のまま）
    var q = cbs; cbs = [];
    for (var i = 0; i < q.length; i++) { try { q[i](); } catch (e) { /* 待っていた側の失敗で止めない */ } }
  }
  function verify() {
    if (busy) return;
    busy = true;
    ask().then(function (sk) {
      if (Math.abs(sk) <= TOL) return done(sk);
      return ask().then(function (s2) { done(Math.abs(s2 - sk) <= TOL ? s2 : null); });      // 大きくずれている時は、もう1回読んで同じだった時だけ信じる
    }).catch(function () { done(null); });
  }
  C.now = function () {
    var w = D.now() + C.skew;
    if (!hold) { if (Math.abs(w - est()) <= TOL) return w; hold = true; }      // 端末の時計が、動かせない時計とずれた（時計を動かした・眠りから起きた）
    if (!busy && P.now() >= next) verify();
    return est();
  };
  // 始まる前に1回待つ（前に遊んだ端末だけ。初めての人は待たせない＝守る物がまだ無い）
  C.ready = function (f) {
    if (settled || (!last && !hold)) return f();
    var fired = false, go = function () { if (!fired) { fired = true; f(); } };
    cbs.push(go); root.setTimeout(go, WAIT);
  };
  var poke = function () { C.now(); };
  root.addEventListener('focus', poke); root.addEventListener('pageshow', poke);
  root.document.addEventListener('visibilitychange', function () { if (root.document.hidden) { if (C.ok && !hold) keep(); } else poke(); });
  verify();      // ほかのファイルの読みこみと並べて、すぐ確かめ始める
})(this);
