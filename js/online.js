/* ほかの人と遊ぶ（12/06 内田さん「留守番ライブを進めてください。あと、対人も一緒に。リアルタイム対人ね。相手が退去した場合はそのまま勝ちに」）
   - 留守番ライブ: 自分のデッキを置き場に置いておく → ほかの人が、それとコンピューターの頭で戦う。勝ち負けは置いた人の「留守番の成績」に足される。
   - 人と対戦（リアルタイム）: 待合（q）で相手を見つけ、試合（m）に1手ずつ書く。どちらの端末も同じ決まり（engine.js）で同じ盤を動かす。
     相手の合図（5秒ごと）が25秒とだえた・相手がやめた・手が来ない → こちらの勝ち。
   - 置き場は「記録をそろえる」と同じ Firebase（無料の Spark）。名前の無いログイン（匿名）を使う。ログインの画面もお金もいらない。
   - 決まり（だれが何を書けるか）は outputs/hit_song_cards/firebase_rules.json。他人のデッキは書き換えられない・他人の勝ち負けは +1 ずつだけ。
   通信に失敗しても、ほかの遊び（コンピューターとの対戦など）は止めない。 */
(function (root) {
  'use strict';
  var KEY = 'AIzaSyC9VWZ7465_tvrtSXFwjTgBroAnXABGcAc';      // Firebase の「ウェブ用の鍵」（公開してよい種類。何ができるかは上の決まりで決まる）
  var DB = 'https://oshifes-sync-default-rtdb.asia-southeast1.firebasedatabase.app';
  var SL = root.OSHI_SLOT || '';      // 配信用などの別の枠（store.js が決める）。枠ごとに別の人としてランキングに出る
  var LS = 'oshifes_online' + SL, LS_SHARE = 'oshifes_online_share' + SL, LS_SEEN = 'oshifes_online_seen' + SL;
  var O = { uid: null, err: '' }, tok = null, exp = 0, rt = null, authP = null;

  function now() { return Date.now(); }
  function lsGet(k) { try { return JSON.parse(root.localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function lsSet(k, v) { try { root.localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 入らなくても遊べる */ } }
  (function () { var a = lsGet(LS); if (a && a.uid && a.rt) { O.uid = a.uid; rt = a.rt; } })();

  // ===== 名前の無いログイン（匿名）。1時間で切れる合札を、切れる前に取り直す =====
  function signUp() {
    return fetch('https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=' + KEY, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"returnSecureToken":true}' })
      .then(function (r) { if (!r.ok) throw new Error('ログイン ' + r.status); return r.json(); })
      .then(function (j) { O.uid = j.localId; tok = j.idToken; rt = j.refreshToken; exp = now() + (+j.expiresIn || 3600) * 1000; lsSet(LS, { uid: O.uid, rt: rt }); });
  }
  function refresh() {
    return fetch('https://securetoken.googleapis.com/v1/token?key=' + KEY, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(rt) })
      .then(function (r) { if (!r.ok) throw new Error('ログイン ' + r.status); return r.json(); })
      .then(function (j) { O.uid = j.user_id; tok = j.id_token; rt = j.refresh_token; exp = now() + (+j.expires_in || 3600) * 1000; lsSet(LS, { uid: O.uid, rt: rt }); });
  }
  function auth() {
    if (tok && exp > now() + 120000) return Promise.resolve();
    if (authP) return authP;
    authP = (rt ? refresh().catch(function () { rt = null; return signUp(); }) : signUp())
      .then(function () { authP = null; O.err = ''; }, function (e) { authP = null; O.err = e.message; throw e; });
    return authP;
  }
  O.auth = auth;
  function call(method, path, body, q, keep) {
    return auth().then(function () {
      return fetch(DB + path + '.json?auth=' + tok + (q || ''), { method: method, cache: 'no-store', keepalive: !!keep, headers: body === undefined ? {} : { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
    }).then(function (r) {
      if (!r.ok) { var e = new Error(method + ' ' + r.status); e.status = r.status; throw e; }
      return r.json();
    });
  }
  O.call = call;

  // ===== 留守番ライブ =====
  // 自分のデッキを置く（中身が同じなら6時間に1回まで）。p = { n:名前, c:王冠の段, k:会場ランク, ids:[5枚], s:[重ね], o:推しの番号 }
  O.share = function (p, force) {
    var js = JSON.stringify(p), last = lsGet(LS_SHARE);
    if (!force && last && last.js === js && now() - last.t < 6 * 3600e3) return Promise.resolve(false);
    return auth().then(function () { return call('PATCH', '/r/' + O.uid, { t: now(), d: js }); })      // PATCH にするのは、ほかの人が足した勝ち負け（w・l）を消さないため
      .then(function () { lsSet(LS_SHARE, { js: js, t: now() }); return true; }, function (e) { O.err = e.message; return false; });
  };
  // ほかの人の置いたデッキ（新しい順に60まで・30日以内）。ok(p) でデッキが正しいかを確かめる
  O.ghosts = function (ok) {
    return call('GET', '/r', undefined, '&orderBy=%22t%22&limitToLast=60').then(function (all) {
      var out = [];
      Object.keys(all || {}).forEach(function (u) {
        var e = all[u]; if (u === O.uid || !e || typeof e.d !== 'string' || !(e.t > now() - 30 * 864e5)) return;
        try { var p = JSON.parse(e.d); if (ok(p)) out.push({ uid: u, t: e.t, w: e.w || 0, l: e.l || 0, p: p }); } catch (x) { /* こわれた物は飛ばす */ }
      });
      return out;
    });
  };
  // 留守番のデッキと戦った結果を、置いた人の成績に +1（myWin=true → 置いた人の負け）。引き分けは何もしない
  O.ghostResult = function (uid, w) {
    if (w !== 0 && w !== 1) return Promise.resolve();
    var f = '/r/' + uid + '/' + (w === 0 ? 'l' : 'w'), tryOnce = function () { return call('GET', f).then(function (n) { return call('PUT', f, (n || 0) + 1); }); };
    return tryOnce().catch(function () { return tryOnce(); }).catch(function () { /* 数えられなくても遊びは止めない */ });
  };
  // 自分の留守番の成績 { w, l, newW, newL }（前に見た時から増えた分も）
  O.myRec = function () {
    if (!O.uid) return auth().then(function () { return { w: 0, l: 0, newW: 0, newL: 0 }; });
    return call('GET', '/r/' + O.uid).then(function (e) {
      var w = (e && e.w) || 0, l = (e && e.l) || 0, s = lsGet(LS_SEEN) || { w: 0, l: 0 };
      return { w: w, l: l, newW: Math.max(0, w - s.w), newL: Math.max(0, l - s.l), shared: !!e };
    });
  };
  O.recNew = function (r) { var s = lsGet(LS_SEEN) || { w: 0, l: 0 }; return { newW: Math.max(0, r.w - s.w), newL: Math.max(0, r.l - s.l) }; };      // 12/25: 「前に見た後」の勝ち負けを、今の覚えで数え直す（app.js netAfterVs が払う直前に使う）
  O.markSeen = function (r) { lsSet(LS_SEEN, { w: r.w, l: r.l }); };

  // ===== 人と対戦（リアルタイム）=====
  function rid() { var a = new Uint32Array(3); try { root.crypto.getRandomValues(a); } catch (e) { a = [Math.random() * 4e9, Math.random() * 4e9, Math.random() * 4e9]; } return Array.prototype.map.call(a, function (x) { return (x >>> 0).toString(36); }).join(''); }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  // 相手さがし。cb = { status(文字), setup(相手のデッキ文字列) → { fx, v, pl, star }, match(試合), none() }。60秒で見つからなければ none
  O.find = function (myD, cb) {
    var me = { on: true, hosting: false, end: now() + 60000 };
    var stop = function () { me.on = false; if (me.hosting) { me.hosting = false; call('DELETE', '/q/' + O.uid).catch(function () {}); } };
    var list = function () {
      return call('GET', '/q', undefined, '&orderBy=%22t%22&limitToLast=30').then(function (all) {
        return Object.keys(all || {}).filter(function (u) { var e = all[u]; return u !== O.uid && e && !e.m && typeof e.d === 'string' && e.t > now() - 90000; })
          .map(function (u) { return { u: u, t: all[u].t }; }).sort(function (a, b) { return a.t - b.t; });
      }).catch(function () { return []; });
    };
    // 待っている人に名乗り出る → 相手が試合を作るのを12秒まで待つ
    var join = function (c) {
      var mid = rid();
      return call('PUT', '/q/' + c.u + '/m', { mid: mid, u: O.uid, d: myD }).then(function () {
        cb.status('相手が見つかりました。つないでいます…');
        var tries = 0;
        var poll = function () {
          if (!me.on) return null;
          return call('GET', '/m/' + mid + '/setup').then(function (s) {
            if (s && s.u1 === O.uid) return { mid: mid, side: 1, setup: s };
            if (++tries > 24) return null;
            return wait(500).then(poll);
          }, function () { if (++tries > 24) return null; return wait(500).then(poll); });
        };
        return poll();
      }, function () { return null; });
    };
    var tryJoins = function (cs) {
      if (!cs.length || !me.on) return Promise.resolve(null);
      return join(cs[0]).then(function (m) { return m || tryJoins(cs.slice(1)); });
    };
    // 自分が待つ（待合に名前を出す）。名乗り出た人がいたら試合を作る
    var host = function () {
      me.hosting = true;
      cb.status('相手をさがしています…');
      var lastT = 0, lastScan = now();
      var loop = function () {
        if (!me.on) return null;
        if (now() > me.end) { stop(); return 'none'; }
        var p = now() - lastT > 15000 ? call('PUT', '/q/' + O.uid, { t: now(), d: myD }).then(function () { lastT = now(); }) : Promise.resolve();
        return p.then(function () { return call('GET', '/q/' + O.uid + '/m'); }).then(function (m) {
          if (m && m.mid && m.u && typeof m.d === 'string') {
            var x = cb.setup(m.d); if (!x) { call('DELETE', '/q/' + O.uid).catch(function () {}); lastT = 0; return wait(800).then(loop); }
            var s = { u0: O.uid, u1: m.u, d0: myD, d1: m.d, fx: x.fx, v: x.v, pl: x.pl || '', star: x.star || '', t: now() };
            return call('PUT', '/m/' + m.mid + '/setup', s).then(function () {
              me.hosting = false; call('DELETE', '/q/' + O.uid).catch(function () {});
              return { mid: m.mid, side: 0, setup: s };
            }, function () { call('DELETE', '/q/' + O.uid).catch(function () {}); lastT = 0; return wait(800).then(loop); });
          }
          // 同時に2人とも「待つ」になった時: 自分より前から待っている人がいれば、そちらへ名乗り出る
          if (now() - lastScan > 6000) {
            lastScan = now();
            return list().then(function (cs) {
              cs = cs.filter(function (c) { return c.t < lastT || c.u < O.uid; });
              if (!cs.length) return wait(1200).then(loop);
              return call('GET', '/q/' + O.uid + '/m').then(function (m2) {
                if (m2) return loop();                                         // ちょうど名乗り出た人がいた → そちらを先に
                me.hosting = false;
                return call('DELETE', '/q/' + O.uid).catch(function () {}).then(function () { return tryJoins(cs); })
                  .then(function (r) { if (r) return r; lastT = 0; me.hosting = true; return loop(); });
              });
            });
          }
          return wait(1200).then(loop);
        }, function () { return wait(2000).then(loop); });
      };
      return loop();
    };
    cb.status('相手をさがしています…');
    auth().then(list).then(tryJoins).then(function (r) { return r || (me.on ? host() : null); }).then(function (r) {
      if (!me.on && !(r && r.mid)) return;
      if (r === 'none' || !r) { me.on = false; cb.none(); return; }
      me.on = false; cb.match(r);
    }, function (e) { O.err = e.message; me.on = false; cb.none(e); });
    return { cancel: stop };
  };

  // ===== 人と対戦: 待合の一覧（12/06 夕方 内田さん「探すより、人がいたら画面に出ていて、自分が押す形。コンピューターの並びに対人が出る」）=====
  // 対戦の画面を開いている人は、待合（q/<自分>）に今のデッキを出しておく（15秒ごとに時刻を書き直す）。40秒書き直されない人は、もういないとみなす
  O.presence = function (d, keep) { return call(keep ? 'PATCH' : 'PUT', '/q/' + O.uid, { t: now(), d: d }); };      // まるごと書き直すので、前の申し込み（m）も消える＝「断る」にも使う。keep = 居る印の書き直し（m は消さない。12/22 10秒ごとの書き直しが、届いたばかりの申し込みを消していた）
  O.leave = function (keep) { if (!O.uid) return Promise.resolve(); return call('DELETE', '/q/' + O.uid, undefined, '', keep).catch(function () { }); };
  O.myOffer = function () { return call('GET', '/q/' + O.uid + '/m'); };
  O.people = function () {
    return call('GET', '/q', undefined, '&orderBy=%22t%22&limitToLast=40').then(function (all) {
      return Object.keys(all || {}).filter(function (u) { var e = all[u]; return u !== O.uid && e && !e.m && typeof e.d === 'string' && e.t > now() - 40000; })
        .map(function (u) { return { u: u, t: all[u].t, d: all[u].d }; });
    });
  };
  // 一覧の人に申し込む → 相手が「受ける」を押すと試合が作られる。断られた・ほかの人が先・20秒たった → 'no'。ほかの人が先に申し込んでいた → 'taken'
  O.challenge = function (hostU, myD, inv) {
    var mid = rid(), on = true, t0 = now(), n = 0, lim = inv ? 24000 : 12000;      // 招待の時は、相手が受けるまで少し長く待つ
    var p = call('PUT', '/q/' + hostU + '/m', inv ? { mid: mid, u: O.uid, d: myD, inv: 1 } : { mid: mid, u: O.uid, d: myD }).then(function () {
      var poll = function () {
        if (!on) return null;
        if (now() - t0 > lim) return 'no';
        n++;
        var chk = n % 2 ? call('GET', '/m/' + mid + '/setup') : call('GET', '/q/' + hostU + '/m').then(function (x) { return x && x.mid === mid ? null : 'gone'; });
        return chk.then(function (s) {
          if (s === 'gone') return call('GET', '/m/' + mid + '/setup').then(function (s2) { return s2 && s2.u1 === O.uid ? { mid: mid, side: 1, setup: s2 } : 'no'; });      // 待合から消えた＝受けて試合を作った か 断った
          if (s && s.u1 === O.uid) return { mid: mid, side: 1, setup: s };
          return wait(1000).then(poll);
        }, function () { return wait(1000).then(poll); });
      };
      return poll();
    }, function () { return 'taken'; });
    return { p: p, cancel: function () { on = false; } };
  };
  // 申し込みを受ける（自分が待合に出していたデッキ myD で）。x = { fx, v, pl, star }
  O.accept = function (m, myD, x) {
    var s = { u0: O.uid, u1: m.u, d0: myD, d1: m.d, fx: x.fx, v: x.v, pl: x.pl || '', star: x.star || '', t: now() };
    return call('PUT', '/m/' + m.mid + '/setup', s).then(function () { O.leave(); return { mid: m.mid, side: 0, setup: s }; });
  };

  // ===== 紹介コード（12/06 夕方 内田さん「紹介コードを誰かに出したら、自分も得するような設定」）=====
  //   c/<コード> = 持ち主の番号（はじめに1回だけ書く）／ f/<紹介した人>/<始めた人> = 時刻（始めた人が1回だけ書く・自分は書けない）
  var AB = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';      // まぎらわしい字（I・O・0・1）は使わない
  function codeOf(u, salt) { var h = 0x811c9dc5, t = u + (salt || ''); for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } var s = ''; for (var k = 0; k < 6; k++) { s += AB[h % 32]; h = (Math.floor(h / 32) ^ Math.imul(k + 7, 0x9e3779b1)) >>> 0; } /* かっこが無いと ^ の結果がマイナスになり、AB[マイナス] で文字が作れなかった（12/06 夕方） */ return s; }
  O.myCode = function () {
    var c0 = lsGet('oshifes_mycode' + SL); if (c0 && c0.u === O.uid) return Promise.resolve(c0.c);
    return auth().then(function () {
      var tryOne = function (n) {
        var c = codeOf(O.uid, n ? String(n) : '');
        return call('GET', '/c/' + c).then(function (v) {
          if (v === O.uid) return c;
          if (v) return n < 4 ? tryOne(n + 1) : null;
          return call('PUT', '/c/' + c, O.uid).then(function () { return c; });
        });
      };
      return tryOne(0).then(function (c) { if (c) lsSet('oshifes_mycode' + SL, { u: O.uid, c: c }); return c; });
    });
  };
  // 紹介コード → 持ち主（いなければ null）
  O.codeOwner = function (c) { return call('GET', '/c/' + c); };
  // 紹介を記録する（始めた人が書く）
  O.referBy = function (refU) { return auth().then(function () { if (refU === O.uid) throw new Error('self'); return call('PUT', '/f/' + refU + '/' + O.uid, now()); }); };
  // 自分の紹介で始めた人の数
  O.myRefs = function () { return auth().then(function () { return call('GET', '/f/' + O.uid, undefined, '&shallow=true'); }).then(function (v) { return v ? Object.keys(v).length : 0; }); };

  // ===== 効き目メーター（12/25）。v/<自分> に、入口の印・最初に開いた時刻・対戦の数などを書く（名前は書かない・自分の分だけ書ける・読めるのは管理用の番号だけ）=====
  //   中身を決めるのは app.js（mtStart・mtBattle・mtCode）。PATCH にするのは、前に書いた欄を消さないため
  O.meter = function (o) { return auth().then(function () { return call('PATCH', '/v/' + O.uid, o); }); };

  // ===== みんなのランキング（12/06 夕方）。k/<自分> に 名前・王冠・会場ランク・ファン・勝ち・集めた札 を置く（自分の分だけ書ける）=====
  var LS_RANK = 'oshifes_online_rank' + SL;
  O.rankPut = function (o, force) {      // force: 自分で「決める」を押した時（紹介文・ベストアルバム）。すぐ見えるように、1分待ちを10秒にする
    var js = JSON.stringify(o), last = lsGet(LS_RANK);
    if (last && last.js === js && now() - last.t < 6 * 3600e3) return Promise.resolve(false);      // 変わっていなければ、6時間に1回まで
    if (last && now() - last.t < (force ? 10000 : 60000)) return Promise.resolve(false);           // 書くのは1分に1回まで
    var b = {}; Object.keys(o).forEach(function (k) { b[k] = o[k]; }); b.t = now();
    return auth().then(function () { return call('PUT', '/k/' + O.uid, b); }).then(function () { lsSet(LS_RANK, { js: js, t: now() }); return true; }, function () { return false; });
  };
  // ある人の留守番デッキ（ランキングの人のページで見せる）。無い・こわれている時は null
  O.deckOf = function (u) {
    return call('GET', '/r/' + u).then(function (e) {
      if (!e || typeof e.d !== 'string') return null;
      try { return { p: JSON.parse(e.d), w: +e.w || 0, l: +e.l || 0 }; } catch (x) { return null; }
    });
  };
  O.rankTop = function (f) {
    return call('GET', '/k', undefined, '&orderBy=%22' + f + '%22&limitToLast=50').then(function (all) {
      return Object.keys(all || {}).map(function (u) { var e = all[u] || {}; return { u: u, me: u === O.uid, n: String(e.n || 'ななしのファン').slice(0, 12), c: +e.c || 0, k: +e.k || 0, f: +e.f || 0, w: +e.w || 0, z: +e.z || 0, b: typeof e.b === 'string' ? e.b.slice(0, 400) : '', p: typeof e.p === 'string' ? e.p.slice(0, 40) : '' }; })
        .filter(function (r) { return r.z >= 0 && r.z <= 3000 && r.c >= 0 && r.c <= 7 && r.k >= 0 && r.k <= 60 && r.f >= 0 && r.w >= 0; })      /* ありえない数字（手で書き換えた物）は出さない */
        .sort(function (a, b) { return b[f] - a[f]; });
    });
  };

  // 試合をつなぐ。h = { onData(全体), onLost() }。中身は「写し」（mirror）に合わせて持つ
  O.joinMatch = function (m, h) {
    var path = '/m/' + m.mid, mirror = {}, es = null, poll = null, hb = null, closed = false, lastEv = now();
    var setAt = function (p, d, patch) {
      var ks = p.split('/').filter(function (x) { return x; });
      if (!ks.length) { if (patch) { Object.keys(d || {}).forEach(function (k) { mirror[k] = d[k]; }); } else mirror = d || {}; return; }
      var o = mirror; for (var i = 0; i < ks.length - 1; i++) { if (o[ks[i]] === null || typeof o[ks[i]] !== 'object') o[ks[i]] = {}; o = o[ks[i]]; }
      var last = ks[ks.length - 1];
      if (patch) { if (o[last] === null || typeof o[last] !== 'object') o[last] = {}; Object.keys(d || {}).forEach(function (k) { o[last][k] = d[k]; }); } else o[last] = d;
    };
    var fire = function () { if (!closed) h.onData(mirror); };
    var startPoll = function () {
      if (poll || closed) return;
      poll = setInterval(function () { call('GET', path).then(function (d) { if (d) { mirror = d; fire(); } }).catch(function () {}); }, 1500);
    };
    var startEs = function () {
      if (!root.EventSource) { startPoll(); return; }
      auth().then(function () {
        if (closed) return;
        es = new root.EventSource(DB + path + '.json?auth=' + tok);
        var on = function (patch) { return function (e) { lastEv = now(); try { var j = JSON.parse(e.data); setAt(j.path, j.data, patch); fire(); } catch (x) { /* 読めない知らせは飛ばす */ } }; };
        es.addEventListener('put', on(false)); es.addEventListener('patch', on(true));
        es.addEventListener('keep-alive', function () { lastEv = now(); });
        es.addEventListener('cancel', function () { es.close(); es = null; startPoll(); });
        es.addEventListener('auth_revoked', function () { es.close(); es = null; startPoll(); });
        es.onerror = function () { if (es && es.readyState === 2) { es = null; startPoll(); } };
      }, startPoll);
    };
    startEs();
    // 自分の合図（5秒ごと）。知らせが60秒来ない時は、念のため読みに行く形に切り替える
    var okHb = now();      // 12/25: 自分の合図が最後に届いた時刻（切れたのが自分か相手かを、app.js が見分ける）
    var beat = function () { if (!closed) call('PUT', path + '/hb/' + m.side, now()).then(function () { okHb = now(); }, function () {}); if (es && now() - lastEv > 60000) { es.close(); es = null; startPoll(); } };
    beat(); hb = setInterval(beat, 5000);
    var api = {
      mid: m.mid, side: m.side,
      move: function (turn, mv) { return call('PUT', path + '/mv/' + m.side + '/' + turn, mv); },
      end: function (e, keep) { return call('PUT', path + '/end', e, '', keep).catch(function () {}); },
      close: function (del) {
        if (closed) return; closed = true;
        if (es) es.close(); if (poll) clearInterval(poll); if (hb) clearInterval(hb);
        if (del) setTimeout(function () { call('DELETE', path).catch(function () {}); }, del);
      },
      data: function () { return mirror; },
      myOk: function () { return okHb; }
    };
    return api;
  };
  // 画面を閉じる時に、急いで「やめた」を書く（届かない時は、相手の側で合図がとだえて同じ結果になる）
  O.endNow = function (m, e) {
    if (!tok) return;
    try { fetch(DB + '/m/' + m.mid + '/end.json?auth=' + tok, { method: 'PUT', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(e) }); } catch (x) { /* 届かなくてもよい */ }
  };

  // ===== ご意見箱（12/10 内田さん）。送った文は管理用の番号だけが読める（決まり firebase_rules.json の fb）=====
  O.fbSend = function (o) { return auth().then(function () { return call('POST', '/fb', { u: O.uid, t: now(), k: o.k, m: o.m, v: o.v, d: o.d, s: o.s }); }); };
  // お礼（fbr/<自分>）: 直した・取り入れた報告にだけ、PM の道具（tools/fb_admin.py reward）が置く
  O.fbGifts = function () { return auth().then(function () { return call('GET', '/fbr/' + O.uid); }); };
  O.fbTake = function (id) { return call('DELETE', '/fbr/' + O.uid + '/' + id); };
  root.Online = O;
})(window);
