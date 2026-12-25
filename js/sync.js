/* 記録をそろえる（12/06 内田さん「家でパソコン、仕事場でスマホ」「最初に入れて同時連動も作れるんだったらそれにした方がいい」）
   - 合言葉を2つの端末で1回ずつ入れると、あとは自動で同じ記録になる（ログインなし・お金なし）。
   - 置き場は Firebase Realtime Database の無料枠（Spark）。REST で読み書きするだけなので、外の部品は読み込まない。
   - 置き場の場所は「合言葉の SHA-256」。合言葉そのものは外へ出さない（端末の中にだけ覚える）。
   - 2つの端末で同時に遊んでも札が消えないよう、そろえる時は「足し合わせる」（札は多い方・ファンや勝ち数は大きい方）。
   読み書きに失敗しても遊びは止めない（電波が無い時は、次に開いた時にそろう）。 */
(function (root) {
  'use strict';
  // ↓ 置き場の住所（Firebase の Realtime Database の URL）。空の間は「準備中」と出して何もしない
  var BASE = 'https://oshifes-sync-default-rtdb.asia-southeast1.firebasedatabase.app';      // 12/06 作成（Firebase プロジェクト oshifes-sync・無料の Spark・シンガポール）。決まりは「s/<64文字> だけ読み書き・一覧は不可」
  var CFG_KEY = 'oshifes_sync' + (root.OSHI_SLOT || ''),      // 枠ごとに別の合言葉（配信用の枠が、うっちーPの記録とそろってしまわないように）
      PULL_MS = 45000, PUSH_WAIT = 3500, PATH = '/s/';
  var St = root.Store, Y = { on: false, busy: false, last: 0, err: '', onChange: null };

  // 試し用: 手元の偽の置き場（http://127.0.0.1 / localhost）だけは ?syncbase= で差し替えられる
  try {
    var qb = /[?&]syncbase=([^&#]+)/.exec(root.location.search);
    if (qb) { var u = decodeURIComponent(qb[1]); if (/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(u)) BASE = u; }
  } catch (e) { /* そのまま */ }
  Y.ready = function () { return !!BASE; };

  // ===== 合言葉 =====
  // 入れ方の違い（全角半角・カタカナひらがな・すき間・ハイフン・大文字小文字）は同じ合言葉として扱う
  function norm(p) {
    var s = String(p || '');
    try { s = s.normalize('NFKC'); } catch (e) { /* 古い端末はそのまま */ }
    s = s.toLowerCase().replace(/[\s\-ー‐－・、。,.]/g, '');
    return s.replace(/[ァ-ヶ]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0x60); });
  }
  Y.norm = norm;
  // 見せる時の形（どちらの端末でも同じ見た目に: ひらがな・すき間1つ）
  function pretty(p) {
    var s = String(p || '');
    try { s = s.normalize('NFKC'); } catch (e) { /* そのまま */ }
    s = s.toLowerCase().replace(/[ァ-ヶ]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0x60); });
    return s.replace(/[\s\-‐－・、。,.]+/g, ' ').trim();
  }
  var WORDS = ['ねこ', 'いぬ', 'うさぎ', 'くま', 'ぱんだ', 'りす', 'ことり', 'きつね', 'さくら', 'ひまわり', 'もみじ', 'すみれ', 'りんご', 'みかん', 'いちご', 'ぶどう',
    'もも', 'めろん', 'ぎたー', 'ぴあの', 'たいこ', 'らっぱ', 'まいく', 'すてーじ', 'ほし', 'つき', 'たいよう', 'にじ', 'うみ', 'やま', 'かわ', 'そら',
    'あめ', 'ゆき', 'かぜ', 'くも', 'はな', 'もり', 'ふね', 'でんしゃ'];
  Y.make = function () {
    var a = new Uint32Array(4);
    try { root.crypto.getRandomValues(a); } catch (e) { for (var i = 0; i < 4; i++) a[i] = Math.floor(Math.random() * 4294967296); }
    return WORDS[a[0] % WORDS.length] + ' ' + WORDS[a[1] % WORDS.length] + ' ' + WORDS[a[2] % WORDS.length] + ' ' + (1000 + a[3] % 9000);
  };

  // SHA-256（crypto.subtle が使えない http の時のための小さな実装も持つ）
  function sha256js(str) {
    var b = unescape(encodeURIComponent(str)), K = [], H = [], i, j, w = [], l = b.length * 8;
    function frac(x) { return ((x - Math.floor(x)) * 4294967296) | 0; }
    for (var n = 2, c = 0; c < 64; n++) { var pr = true; for (j = 2; j * j <= n; j++) if (n % j === 0) { pr = false; break; } if (pr) { if (c < 8) H[c] = frac(Math.pow(n, 1 / 2)); K[c++] = frac(Math.pow(n, 1 / 3)); } }
    b += '\x80'; while (b.length % 64 !== 56) b += '\x00';
    for (i = 7; i >= 0; i--) b += String.fromCharCode(i > 3 ? 0 : (l >>> (i * 8)) & 255);
    function r(x, s) { return (x >>> s) | (x << (32 - s)); }
    for (i = 0; i < b.length; i += 64) {
      for (j = 0; j < 16; j++) w[j] = (b.charCodeAt(i + j * 4) << 24) | (b.charCodeAt(i + j * 4 + 1) << 16) | (b.charCodeAt(i + j * 4 + 2) << 8) | b.charCodeAt(i + j * 4 + 3);
      for (j = 16; j < 64; j++) { var s0 = r(w[j - 15], 7) ^ r(w[j - 15], 18) ^ (w[j - 15] >>> 3), s1 = r(w[j - 2], 17) ^ r(w[j - 2], 19) ^ (w[j - 2] >>> 10); w[j] = (w[j - 16] + s0 + w[j - 7] + s1) | 0; }
      var a = H.slice();
      for (j = 0; j < 64; j++) {
        var t1 = (a[7] + (r(a[4], 6) ^ r(a[4], 11) ^ r(a[4], 25)) + ((a[4] & a[5]) ^ (~a[4] & a[6])) + K[j] + w[j]) | 0;
        var t2 = ((r(a[0], 2) ^ r(a[0], 13) ^ r(a[0], 22)) + ((a[0] & a[1]) ^ (a[0] & a[2]) ^ (a[1] & a[2]))) | 0;
        a = [(t1 + t2) | 0, a[0], a[1], a[2], (a[3] + t1) | 0, a[4], a[5], a[6]];
      }
      for (j = 0; j < 8; j++) H[j] = (H[j] + a[j]) | 0;
    }
    return H.map(function (x) { return ('00000000' + (x >>> 0).toString(16)).slice(-8); }).join('');
  }
  function keyOf(phrase) {
    var s = 'oshifes-sync:' + norm(phrase);
    try {
      if (root.crypto && root.crypto.subtle && root.TextEncoder) {
        return root.crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)).then(function (h) {
          return Array.prototype.map.call(new Uint8Array(h), function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
        });
      }
    } catch (e) { /* 下の実装で */ }
    return Promise.resolve(sha256js(s));
  }
  Y.keyOf = keyOf; Y._sha = sha256js;

  // ===== 2つの記録を合わせる =====
  // 新しい方（t が大きい方）をもとにして、なくしたくない物だけ足し合わせる
  function merge(a, b) {
    if (!b) return a; if (!a) return b;
    var nw = (b.t || 0) > (a.t || 0) ? b : a, od = nw === a ? b : a, m = JSON.parse(JSON.stringify(nw));
    m.owned = m.owned || {}; m.seenNew = m.seenNew || {};
    Object.keys(od.owned || {}).forEach(function (id) {       // 札: どちらかで持っていれば持っている。重ねは多い方
      var x = od.owned[id], y = m.owned[id];
      if (!y) { m.owned[id] = { n: x.n, first: x.first }; if (od.seenNew && od.seenNew[id]) m.seenNew[id] = 1; }
      else if ((x.n || 1) > (y.n || 1)) y.n = x.n;
    });
    ['fans', 'opened', 'days', 'crown'].forEach(function (k) { var v = Math.max(m[k] || 0, od[k] || 0); if (v || m[k] !== undefined) m[k] = v; });
    m.rec = m.rec || {}; ['win', 'lose', 'draw'].forEach(function (k) { m.rec[k] = Math.max(m.rec[k] || 0, (od.rec && od.rec[k]) || 0); });
    // メダル（12/23）: もらった合計・使った合計を、それぞれ大きい方に（＝片方の端末で交換に使った分が、そろえた時に戻らない）。その日の上限の数え方も、同じ日なら多い方
    if (od.medal || m.medal) {
      var ma = m.medal || { got: 0, used: 0 }, mb = od.medal || { got: 0, used: 0 };
      // 12/25: 使った合計は、端末ごとの数（ud）を足し合わせる。ud に入っていない分（前からの合計）は小さい方＝二重に数えない。古い版の端末（ud なし）とは、今までどおり大きい方
      var su = function (o) { var n = 0; Object.keys(o).forEach(function (k) { n += +o[k] || 0; }); return n; };
      var ua = ma.ud || {}, ub = mb.ud || {}, ud = {}, ba = (ma.used || 0) - su(ua), bb = (mb.used || 0) - su(ub);
      Object.keys(ua).concat(Object.keys(ub)).forEach(function (k) { ud[k] = Math.max(+ua[k] || 0, +ub[k] || 0); });
      ma.got = Math.max(ma.got || 0, mb.got || 0); ma.used = Math.max(ma.used || 0, mb.used || 0, Math.max(0, Math.min(ba, bb)) + su(ud));
      if (Object.keys(ud).length) ma.ud = ud;
      if (mb.day && mb.day === ma.day) { ma.away = Math.max(ma.away || 0, mb.away || 0); ma.home = Math.max(ma.home || 0, mb.home || 0); ma.pvp = ma.pvp || {}; Object.keys(mb.pvp || {}).forEach(function (k) { ma.pvp[k] = Math.max(ma.pvp[k] || 0, mb.pvp[k] || 0); }); }
      else if (mb.day && (!ma.day || mb.day > ma.day)) { ma.day = mb.day; ma.away = mb.away || 0; ma.home = mb.home || 0; ma.pvp = mb.pvp || {}; }
      m.medal = ma;
    }
    // 12/25: 使ったプレゼントコード・今日の1問・紹介とご意見箱のごほうびの印も合わせる（前は、古い端末を後から開くと印が消えて、同じコードがもう一度使えた）
    if (od.codes) { m.codes = m.codes || {}; Object.keys(od.codes).forEach(function (k) { if (!m.codes[k]) m.codes[k] = od.codes[k]; }); }
    if (od.quiz && (!m.quiz || String(od.quiz.day || '') > String(m.quiz.day || ''))) m.quiz = JSON.parse(JSON.stringify(od.quiz));
    if ((od.refGot || 0) > (m.refGot || 0)) m.refGot = od.refGot;
    if (od.refBy && !m.refBy) m.refBy = od.refBy;
    if (od.refTitle) m.refTitle = true;
    if (od.tutDone) m.tutDone = od.tutDone;      // 12/25: 道案内は、どちらかの端末で済んでいれば済み
    if (od.fbGot) { m.fbGot = m.fbGot || {}; Object.keys(od.fbGot).forEach(function (k) { if (!m.fbGot[k]) m.fbGot[k] = od.fbGot[k]; }); }
    if (od.stamp && (!m.stamp || (od.stamp.days || 0) > (m.stamp.days || 0))) m.stamp = JSON.parse(JSON.stringify(od.stamp));
    if (od.sets) { m.sets = m.sets || {}; Object.keys(od.sets).forEach(function (k) { if (od.sets[k]) m.sets[k] = od.sets[k]; }); }
    // その日のパックとごほうびの残り: 同じ日なら少ない方（2台で2倍もらえないように）
    if (od.packs && m.packs && od.packs.day === m.packs.day) m.packs.left = Math.min(m.packs.left, od.packs.left);
    if (od.reward && m.reward && od.reward.day === m.reward.day) { m.reward.left = Math.min(m.reward.left, od.reward.left); if (od.reward.lose !== undefined) m.reward.lose = Math.min(m.reward.lose === undefined ? 99 : m.reward.lose, od.reward.lose); }
    if (od.mis && m.mis && od.mis.day === m.mis.day) { m.mis.done = m.mis.done || {}; Object.keys(od.mis.done || {}).forEach(function (k) { if (od.mis.done[k]) m.mis.done[k] = od.mis.done[k]; }); m.mis.got = !!(m.mis.got || od.mis.got); }
    m.t = Math.max(a.t || 0, b.t || 0);
    if (St.daily) St.daily(m);      // 日が変わっていたら、パックとごほうびを今日の分へ（読み込んだ時と同じ決まり）
    return m;
  }
  Y.merge = merge;

  // ===== 覚えておく設定（合言葉は端末の中だけ） =====
  function cfg() { try { return JSON.parse(root.localStorage.getItem(CFG_KEY) || 'null'); } catch (e) { return null; } }
  function setCfg(c) { try { if (c) root.localStorage.setItem(CFG_KEY, JSON.stringify(c)); else root.localStorage.removeItem(CFG_KEY); } catch (e) { /* 覚えられなくても、その場ではそろう */ } }
  Y.phrase = function () { var c = cfg(); return c ? c.phrase : ''; };

  // ===== 置き場との読み書き =====
  function url(k) { return BASE.replace(/\/+$/, '') + PATH + k + '.json'; }
  function get(k) {
    return fetch(url(k), { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('読む ' + r.status); return r.json(); })
      .then(function (j) { if (!j || typeof j.d !== 'string') return null; var d = JSON.parse(j.d); return d && d.v === 1 ? d : null; });
  }
  function put(k, d, keep) {
    return fetch(url(k), { method: 'PUT', keepalive: !!keep, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ t: d.t || 0, d: JSON.stringify(d) }) })
      .then(function (r) { if (!r.ok) throw new Error('書く ' + r.status); });
  }

  // いまの記録と置き場の記録を合わせて、両方を同じにする
  var origSave = St.save, pushT = 0, again = false;
  function local() { return St.data; }
  function same(x, y) { return JSON.stringify(x) === JSON.stringify(y); }
  Y.now = function (why) {
    var c = cfg(); if (!c || !BASE) return Promise.resolve('off');
    if (Y.busy) { again = true; return Promise.resolve('busy'); }
    Y.busy = true;
    return get(c.key).then(function (remote) {
      var mine = local(), m = merge(mine, remote), changed = !same(m, mine);
      if (changed) { St.data = m; origSave.call(St); }
      var job = (!remote || !same(m, remote)) ? put(c.key, m) : Promise.resolve();
      return job.then(function () {
        Y.last = Date.now(); Y.err = '';
        if (changed && Y.onChange) { try { Y.onChange(mine, m, why); } catch (e) { /* 画面の更新に失敗しても記録はそろっている */ } }
        return changed ? 'changed' : 'same';
      });
    }).catch(function (e) { Y.err = String(e && e.message || e); return 'error'; })
      .then(function (r) { Y.busy = false; if (again) { again = false; setTimeout(function () { Y.now('again'); }, 300); } return r; });
  };

  // ふだんの保存のたびに「いつ変えたか」を付け、少し待ってから置き場へ
  St.save = function () {
    try { St.data.t = Date.now(); } catch (e) { /* そのまま */ }
    origSave.call(St);
    if (!Y.on) return;
    clearTimeout(pushT); pushT = setTimeout(function () { Y.now('save'); }, PUSH_WAIT);
  };

  // 合言葉を決める（新しく作った物でも、もう1台で見た物を入れても同じ）
  Y.join = function (phrase) {
    var p = String(phrase || '').trim();
    if (norm(p).length < 6) return Promise.reject(new Error('合言葉が短すぎます（6文字以上）'));
    if (!BASE) return Promise.reject(new Error('準備中'));
    return keyOf(p).then(function (k) {
      setCfg({ phrase: pretty(p), key: k }); Y.on = true;
      return Y.now('join');
    });
  };
  Y.leave = function () { setCfg(null); Y.on = false; };

  // 開いた時・画面に戻った時・遊んでいる間（45秒ごと）に、そろえる
  Y.start = function () {
    var c = cfg(); Y.on = !!(c && c.key && BASE);
    if (!Y.on) return;
    Y.now('open');
    setInterval(function () { if (Y.on && document.visibilityState === 'visible') Y.now('tick'); }, PULL_MS);
    document.addEventListener('visibilitychange', function () {
      if (!Y.on) return;
      if (document.visibilityState === 'visible') Y.now('back');
      else if (pushT) { clearTimeout(pushT); pushT = 0; Y.now('hide'); }      // 送る前の変更がある時だけ（その時も、必ず合わせてから送る＝もう1台の新しい記録を上書きしない）
    });
  };

  root.Sync = Y;
})(window);
