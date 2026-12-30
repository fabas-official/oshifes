/* 推しフェス おはこカードバトル ― 画面（試作）。パック／図鑑／デッキ／対戦／遊び方。
   押せる所には data-a="動作の名前" を付け、いちばん下の1つの受け口（document の click）で振り分ける。 */
(function () {
  'use strict';
  var R = RULES, E = Engine, C = Card, S = Store;
  var $ = function (id) { return document.getElementById(id); };
  var main, ov, ov2, bt, view = 'pack';
  var ORDER = ['N', 'R', 'SR', 'SSR', 'SSSR'];
  var MAXW = 720;                       // 広い画面（パソコン・縦置きの画面）では、この幅まで広げて真ん中に寄せる
  function W() { return Math.min(window.innerWidth, MAXW); }
  function esc(s) { return C.esc(s); }
  var T = window.T || function (s) { return s; };      // 英語モード（js/i18n.js）。画面の外に出る文字（シェアの文・画像・確認）だけここで通す
  function defOf(id) { return S.def(id); }
  function ownOf(id) { var o = S.data.owned[id]; return o ? { stack: S.stack(id), first: o.first } : {}; }

  // ================= パック =================
  // いま選んでいるパック（記録に無い・準備中の時は、最初の出せるパック）
  // ミックスパック（ぜんぶの年代から出る。当たりが少し出やすい）。data.js は道具が作るファイルなので、ここで足す
  //   12/10: 数はぜんぶの札（Fabas の札も、毎週の新カードもふくむ）＝図鑑の「〜／2064」と同じ数（前は Fabas の3枚を引いた 2061 で、図鑑の数と合わなかった）
  if (!PACKS.some(function (p) { return p.id === 'mix'; })) PACKS.push({ id: 'mix', name: 'ミックス（ぜんぶの年代）', short: 'ミックス', ready: true, mix: true, count: CARDS.length, col: ['#3a2400', '#b8860b', '#ffd95a'] });
  function curPack() {
    var id = ({ '80b': '80a', '90b': '90a', '00b': '00a', 'wwb': 'ww' })[S.data.pack] || S.data.pack, r = PACKS.filter(function (p) { return p.ready && p.id === id; })[0];
    return r || PACKS.filter(function (p) { return p.ready && p.id === '80a'; })[0] || PACKS.filter(function (p) { return p.ready; })[0];
  }
  function inPack(c, setId) { return !setId || setId === 'mix' || c.set === setId || c.fabas; }       // Fabas の札はどのパックからも出る
  // ---- 毎週の新カード（2026-12-10 内田さん「毎週3枚ずつ、その時の話題の曲を新カードに」・木曜に足す）----
  //   札の wk = 入った日（tools/build_data.py が data/weekly/ から入れる）。WEEKLY[0] = いちばん新しい週の3枚。
  //   NEW の印は、入った日から14日だけ（内田さん「ずっとではなく、入った週だけ」）。日付は日本の時間で数える
  var WK = window.WEEKLY || [];
  function CK() { return window.OshiClock ? window.OshiClock.now() : Date.now(); }      // 12/25: 日付を数える時の「今」（js/clock.js。端末の時計を動かしても、日付が進まない・戻らない）
  function wkNow() {          // 確かめ用: ?wknow=2026-12-30 でその日のつもりで見る（14日を過ぎて印が消えるか）
    var m = isTest() && /[?&]wknow=(\d{4}-\d\d-\d\d)/.exec(location.search);      // 12/25: 確かめの時だけ（公開の住所では効かない）
    return m ? Date.parse(m[1] + 'T12:00:00+09:00') : CK();
  }
  function wkOn(d) {
    if (!d || !d.wk) return false;
    var t0 = Date.parse(d.wk + 'T00:00:00+09:00'), now = wkNow();
    return now >= t0 && now < t0 + 14 * 864e5;
  }
  function wkThis(d) { return wkOn(d) && !!WK[0] && WK[0].ids.indexOf(d.id) >= 0; }       // いちばん新しい週の札か（「今週の」と書くか）
  function wkBadge(d) { return wkOn(d) ? '<span class="wkn">NEW</span>' : ''; }            // 図鑑・デッキ・一覧の札の上のまん中に付ける小さい印
  function wkWhy(w, id) { return (w && w.why && w.why[id]) || ''; }        // その札を今週入れたわけ（data/weekly の why。札の面には出さない）
  // ---- 新カードの出やすい期間（2026-12-10 夕方 内田さん了承）----
  //   NEW の14日の間は、どのパック（年代のパックもミックスも）からも出やすい: 1パックに R.wkPull の合計 %（SR・SSR・SSSR ごとの % は R.wkPull）。
  //   14日を過ぎたら、ほかの札と同じ（その年代のパックとミックスだけ・ふつうの確率）。ずっと持てる。時間で取れなくなるのは季節の限定カードだけ
  function wkCur() { return CARDS.filter(wkOn); }      // いま NEW の期間の札（2週ぶん重なることもある）
  function wkTot() { return R.wkPull.SR + R.wkPull.SSR + R.wkPull.SSSR; }
  function wkRateTxt() { return '1パックに' + wkTot() + '%（SR ' + R.wkPull.SR + '%・SSR ' + R.wkPull.SSR + '%・SSSR ' + R.wkPull.SSSR + '%）'; }
  function wkDay(ms) { return new Date(ms + 9 * 3600e3).toISOString().slice(0, 10); }      // 日本の時間の日付（'2026-12-10'）
  function wkAddDay(d, n) { return wkDay(Date.parse(d + 'T12:00:00+09:00') + n * 864e5); }
  // その札の「ふつうの」1パックの確率（1枚以上出る割合のおよそ）: 1〜4枚目＝rate（ミックスは rateMix）、5枚目＝rateLast（rateMixLast）を、
  //   そのパックの同じレア度の札の数（Fabas の札は fabasWeight で数える）で割る。推しの歌手・プレゼント・季節の札は入れない（だいたいの目安）
  function normPct(d, setId) {
    var mix = setId === 'mix', tb = mix ? R.rateMix : R.rate, tl = mix ? R.rateMixLast : R.rateLast, n = 0;
    CARDS.forEach(function (c) { if (c.rar === d.rar && inPack(c, setId)) n += c.fabas ? R.fabasWeight : 1; });
    if (!n) return 0;
    var p1 = tb[d.rar] / 100 / n, p5 = tl[d.rar] / 100 / n;
    return (1 - Math.pow(1 - p1, R.packSize - 1) * (1 - p5)) * 100;
  }
  function pctTxt(x) { return '約' + (x >= 1 ? x.toFixed(1) : (x >= 0.1 ? x.toFixed(2) : x.toFixed(3))) + '%'; }
  // 出やすい期間の新カードを1枚（レア度は R.wkPull で決める。その週に無いレア度なら1つ下、それも無ければ上の札）。出さない時は null
  function rollWk(taken) {
    var cur = wkCur(); if (!cur.length) return null;
    var x = Math.random() * 100, P = R.wkPull, want = x < P.SSSR ? 'SSSR' : (x < P.SSSR + P.SSR ? 'SSR' : (x < wkTot() ? 'SR' : null));
    if (!want) return null;
    var i = ORDER.indexOf(want), ord = [], k;
    for (k = i; k >= 0; k--) ord.push(ORDER[k]);
    for (k = i + 1; k < ORDER.length; k++) ord.push(ORDER[k]);
    for (k = 0; k < ord.length; k++) {
      var cand = cur.filter(function (c) { return c.rar === ord[k] && S.stack(c.id) < 3 && taken.indexOf(c.id) < 0; });
      if (cand.length) return cand[Math.floor(Math.random() * cand.length)].id;
    }
    return null;
  }
  // ---- 季節の限定カード（2026-12-10 内田さん「その期間しか取れない限定カード…面白い」「人がやりたくなるような感じに」・表は data/seasons.json）----
  //   季節の間（日本の時間で start〜end の日）だけ、パックの3枚目が RULES.seasonPull % で限定カードに替わる。
  //   季節が終わると新しくは出ない。持っている札はずっと使える（デッキ・対戦・ランキングのアルバムも同じ）
  var SEAS = window.SEASONS || [], SEAC = window.SEASON_CARDS || [];
  var ALLC = CARDS.concat(SEAC);      // 絆の一覧など「言葉で札をさがす」所だけ、限定カードもふくめる（CARDS は図鑑の数・パック・コンピューターが使うので混ぜない）
  function seaDay() {      // 今日（日本の時間・'2026-12-10' の形）。確かめ用: ?test=1&date=2026-12-27 でその日のつもりにする（公開の画面では効かない）
    var m = isTest() && /[?&]date=(\d{4}-\d\d-\d\d)/.exec(location.search);
    return m ? m[1] : new Date(CK() + 9 * 3600e3).toISOString().slice(0, 10);
  }
  function seaById(id) { return SEAS.filter(function (s) { return s.id === id; })[0] || null; }
  function seaCur() { var t = seaDay(); return SEAS.filter(function (s) { return s.start <= t && t <= s.end; })[0] || null; }
  function seaLeft(s) { return Math.round((Date.parse(s.end + 'T00:00:00Z') - Date.parse(seaDay() + 'T00:00:00Z')) / 864e5); }      // 終わりの日まで何日（終わりの日は 0）
  function seaLeftTxt(s) { return leftTxt(seaLeft(s) + 1); }
  // 「あと N 日」は今日をふくめて数える（12/10〜12/23 の14日間の初日＝「あと 14 日」。新カードの窓と季節の帯で同じ数え方）。最後の日は「今日まで！」
  function leftTxt(n) { return n > 1 ? 'あと ' + n + ' 日' : '今日まで！'; }
  function seaMD(d) { return +d.slice(5, 7) + '/' + +d.slice(8, 10); }
  function seaDefs(s) { return s.ids.map(defOf).filter(Boolean); }
  function seaState(s) { var t = seaDay(); return t < s.start ? 'before' : (t > s.end ? 'after' : 'on'); }
  // 限定カードを1枚（最大まで重ねた札と、このパックでもう出た札は出さない）。重み R.seasonW（N が出やすく、SSR 版は出にくい＝そろえる楽しみを残す）
  function rollSea(s, taken) {
    var cand = seaDefs(s).filter(function (c) { return S.stack(c.id) < 3 && taken.indexOf(c.id) < 0; });
    if (!cand.length) return null;
    var tot = 0, ws = cand.map(function (c) { var w = R.seasonW[c.rar] || 1; tot += w; return w; }), x = Math.random() * tot;
    for (var k = 0; k < cand.length; k++) { x -= ws[k]; if (x <= 0) return cand[k].id; }
    return cand[cand.length - 1].id;
  }
  // 雪（お正月は金の粒）がふる飾り。限定カードが出た時と、限定カードの窓・左の欄に使う。押した所は横取りしない
  function snowHtml(n, kind) {
    var h = '<div class="snowfx sea-' + kind + '" aria-hidden="true">';
    for (var i = 0; i < n; i++) { var w = 4 + Math.random() * 7; h += '<i style="left:' + (Math.random() * 100).toFixed(1) + '%;width:' + w.toFixed(0) + 'px;height:' + w.toFixed(0) + 'px;animation-delay:-' + (Math.random() * 8).toFixed(2) + 's;animation-duration:' + (5 + Math.random() * 5).toFixed(2) + 's;--x:' + Math.round(Math.random() * 80 - 40) + 'px"></i>'; }
    return h + '</div>';
  }
  // ---- ゲームのロゴ（字をそのまま置かず、絵として組む。12/04 内田さん「一番大事な所だから、フォントではなく絵で」）----
  // ペンライト・星・音符の上に、ふち取りした「推しフェス」と、金のリボンの「おはこカードバトル」。置き場所を変える時は、この1つを差し替える
  function logoSvg() {
    var star = function (x, y, r, c) { return '<path transform="translate(' + x + ' ' + y + ') scale(' + r + ')" d="M0-10 L2.6-2.6 10 0 2.6 2.6 0 10 -2.6 2.6 -10 0 -2.6-2.6Z" fill="' + c + '"/>'; };
    var light = function (x, y, rot, c) { return '<g transform="translate(' + x + ' ' + y + ') rotate(' + rot + ')"><rect x="-5" y="-46" width="10" height="46" rx="5" fill="' + c + '"/><rect x="-5" y="-46" width="10" height="46" rx="5" fill="#fff" opacity=".45"/><rect x="-3" y="-42" width="3" height="34" rx="1.5" fill="#fff" opacity=".8"/><rect x="-6" y="0" width="12" height="20" rx="3" fill="#241a3d"/></g>'; };
    return '<svg class="lg" viewBox="-16 0 332 168" aria-label="推しフェス おはこカードバトル"><defs>' +
      '<linearGradient id="lgF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff9a8"/><stop offset=".42" stop-color="#ffd23a"/><stop offset=".62" stop-color="#ff8a3c"/><stop offset="1" stop-color="#ff4f93"/></linearGradient>' +
      '<linearGradient id="lgR" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#c9972b"/><stop offset=".3" stop-color="#fff3c0"/><stop offset=".55" stop-color="#e2b84a"/><stop offset=".8" stop-color="#fff6cf"/><stop offset="1" stop-color="#b98a22"/></linearGradient>' +
      '<radialGradient id="lgG" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>' +
      '<ellipse cx="150" cy="78" rx="150" ry="74" fill="url(#lgG)"/>' +
      light(40, 78, -28, '#ff5aa0') + light(262, 76, 28, '#4fc3ff') + light(72, 58, -10, '#5af0aa') + light(230, 56, 10, '#ffd23a') +
      star(22, 30, 1.1, '#fff6cf') + star(282, 26, 0.9, '#fff6cf') + star(150, 10, 0.75, '#ffd23a') + star(12, 104, 0.6, '#ff9ccb') + star(290, 108, 0.7, '#9fe3ff') +
      '<g transform="rotate(-5 150 84)">' +
      '<text class="fpop" x="150" y="102" text-anchor="middle" font-size="62" stroke="#1b1436" stroke-width="17" stroke-linejoin="round" fill="#1b1436">推しフェス</text>' +
      '<text class="fpop" x="150" y="102" text-anchor="middle" font-size="62" stroke="#ffffff" stroke-width="8" stroke-linejoin="round" fill="#ffffff">推しフェス</text>' +
      '<text class="fpop" x="150" y="102" text-anchor="middle" font-size="62" fill="url(#lgF)">推しフェス</text>' +
      '<path d="M258 34c4-9 17-5 14 5-2 6-9 10-13 13-5-2-13-5-16-11-4-9 8-15 15-7z" fill="#ff4f93" stroke="#fff" stroke-width="3"/>' +
      '<g transform="translate(150 139) scale(1.2)"><path d="M-124-17 H124 L110 0 124 17 H-124 L-110 0Z" fill="#6b4a08"/><path d="M-114-21 H114 V15 H-114Z" fill="#3a2600"/><path d="M-112-19 H112 V13 H-112Z" fill="url(#lgR)" stroke="#fff6cf" stroke-width="1.2"/>' +
      '<path d="M-108-16 H108 V-9 H-108Z" fill="#fff" opacity=".45"/><path d="M-112 9 H112 V13 H-112Z" fill="#8a6410" opacity=".55"/>' +
      '<text class="frnd" x="0" y="4.5" text-anchor="middle" font-size="19.5" font-weight="900" fill="#2a1d02" letter-spacing="2" stroke="#fff6cf" stroke-width=".5">おはこカードバトル</text>' +
      '<g class="tw">' + star(-112, -19, 0.75, '#ffffff') + '</g><g class="tw t2">' + star(112, 13, 0.6, '#ffffff') + '</g><g class="tw t3">' + star(96, -20, 0.4, '#fff6cf') + '</g><g class="tw t2">' + star(-98, 14, 0.4, '#fff6cf') + '</g></g>' +
      '<g class="tw t3">' + star(64, 18, 0.55, '#ffffff') + '</g><g class="tw">' + star(238, 16, 0.6, '#ffffff') + '</g><g class="tw t2">' + star(300, 66, 0.5, '#ffd23a') + '</g><g class="tw t3">' + star(2, 62, 0.5, '#9fe3ff') + '</g>' +
      '</g></svg>';
  }
  // パックごとの小さい絵（80年代=カセット／90年代=CD／2000年代〜=スマホ／洋楽=レコード）
  function packIcon(pack) {
    var c = pack.col, f = '#fff6cf';
    if (pack.id === '90a') return '<g><circle r="26" fill="' + f + '"/><circle r="26" fill="none" stroke="#fff" stroke-width="2" opacity=".7"/><path d="M-22-12 A26 26 0 0 1 12-23 L4-8 A9 9 0 0 0 -8-4Z" fill="#9fe3ff" opacity=".8"/><circle r="8" fill="' + c[0] + '"/><circle r="3" fill="' + f + '"/></g>';
    if (pack.id === '00a') return '<g><rect x="-17" y="-28" width="34" height="56" rx="6" fill="#1d1b1a" stroke="' + f + '" stroke-width="2.5"/><rect x="-13" y="-22" width="26" height="40" rx="2" fill="' + f + '"/><rect x="-8" y="-16" width="16" height="16" rx="3" fill="' + c[1] + '"/><text x="0" y="-3" text-anchor="middle" font-size="13" fill="#fff">♪</text><rect x="-9" y="6" width="18" height="3" rx="1.5" fill="' + c[0] + '" opacity=".6"/><rect x="-9" y="12" width="11" height="3" rx="1.5" fill="' + c[0] + '" opacity=".4"/></g>';
    if (pack.id === 'ww') return '<g><circle r="27" fill="#141312"/><circle r="21" fill="none" stroke="#3a3836" stroke-width="1.5"/><circle r="16" fill="none" stroke="#3a3836" stroke-width="1.5"/><circle r="10" fill="' + f + '"/><circle r="10" fill="none" stroke="' + c[1] + '" stroke-width="2"/><circle r="2.2" fill="#141312"/></g>';
    return '<g><rect x="-36" y="-23" width="72" height="46" rx="5" fill="' + f + '"/><rect x="-30" y="-18" width="60" height="19" rx="2" fill="' + c[0] + '"/><circle cx="-12" cy="-8" r="5.5" fill="' + f + '"/><circle cx="12" cy="-8" r="5.5" fill="' + f + '"/><rect x="-12" y="-10.5" width="24" height="5" fill="' + f + '" opacity=".6"/><path d="M-20 23 L-14 8 H14 L20 23Z" fill="' + c[0] + '"/><circle cx="-7" cy="16" r="2" fill="' + f + '"/><circle cx="7" cy="16" r="2" fill="' + f + '"/></g>';
  }
  function packSvg(part, pack) {
    // 袋は案A（キエルちゃんが主役）に決定（12/04 内田さん「1・5 の縦の並びがいちばんいい」）。上の帯（切り取り線より上）と本体に分けて返す
    if (window.PackPlans) {
      var full = window.PackPlans.svg('A', pack, 'img/').replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, ''), cid = 'pc' + part + pack.id, top = part === 'top';
      return '<svg' + (top ? ' class="pktop"' : '') + ' viewBox="0 0 210 360"><defs><clipPath id="' + cid + '"><rect x="0" y="' + (top ? 0 : 34) + '" width="210" height="' + (top ? 34 : 326) + '"/></clipPath></defs><g clip-path="url(#' + cid + ')">' + full + '</g></svg>';
    }
    // part: 'body' = 袋の本体 / 'top' = 開ける時にちぎれる上の帯。色はパックごと。絵はこのゲームだけのもの
    // 袋は札より縦長（210×360）。字は丸い字（.fpop / .frnd）
    var H = 360, zig = function (y, dir) { var d = 'M0 ' + y; for (var x = 0; x < 210; x += 14) d += ' l7 ' + (dir * 6) + ' l7 ' + (-dir * 6); return d; };
    var g = 'pkg' + pack.id, c = pack.col;
    var grad = '<defs><linearGradient id="' + g + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + c[0] + '"/><stop offset=".5" stop-color="' + c[1] + '"/><stop offset="1" stop-color="' + c[2] + '"/></linearGradient>' +
      '<linearGradient id="pkf" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b98a22"/><stop offset=".3" stop-color="#fff3c0"/><stop offset=".55" stop-color="#d4a437"/><stop offset=".8" stop-color="#fff6cf"/><stop offset="1" stop-color="#a87a17"/></linearGradient>' +
      '<linearGradient id="pks" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".28"/><stop offset=".12" stop-color="#fff" stop-opacity=".10"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset=".88" stop-color="#fff" stop-opacity=".08"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient></defs>';
    if (part === 'top') return '<svg class="pktop" viewBox="0 0 210 ' + H + '">' + grad + '<path d="' + zig(8, -1) + ' L210 40 L0 40 Z" fill="url(#' + g + ')"/><path d="' + zig(8, -1) + ' L210 40 L0 40 Z" fill="url(#pks)"/><path d="M0 40 H210" stroke="#fff6cf" stroke-width="1.5" stroke-dasharray="5 4"/><text class="frnd" x="105" y="30" text-anchor="middle" font-size="11.5" font-weight="900" fill="#fff6cf" letter-spacing="4">♪ OSHI FES ♪</text></svg>';
    var dots = ''; [[20, 60, 2.6], [192, 70, 2.2], [16, 196, 2], [196, 204, 2.6], [30, 318, 2], [182, 322, 2.4], [104, 334, 1.6]].forEach(function (q) { dots += '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="' + q[2] + '" fill="#fff6cf" opacity=".8"/>'; });
    var long = pack.short.length > 4;
    return '<svg viewBox="0 0 210 ' + H + '">' + grad +
      '<path d="M0 40 H210 V' + (H - 8) + ' ' + zig(H - 8, 1).replace('M0 ' + (H - 8), '').replace(/l7 6 l7 -6/g, 'l-7 6 l-7 -6') + ' Z" fill="url(#' + g + ')"/>' + dots +
      '<svg x="3" y="48" width="204" height="103" viewBox="-16 0 332 168" style="overflow:visible">' + logoSvg().replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '') + '</svg>' +
      '<g transform="translate(105 190)">' + packIcon(pack) + '</g>' +
      '<g transform="rotate(-4 105 258)"><rect x="-10" y="226" width="230" height="64" fill="#6b4a08" opacity=".55" transform="translate(0 4)"/><rect x="-10" y="226" width="230" height="64" fill="url(#pkf)"/><path d="M-10 230 H220 M-10 286 H220" stroke="#8a6410" stroke-width="1.2" stroke-dasharray="2 3"/>' +
      '<text class="fpop" x="' + (long ? 105 : 84) + '" y="' + (long ? 270 : 273) + '" text-anchor="middle" font-size="' + (long ? 27 : 38) + '" stroke="#fff" stroke-width="5" stroke-linejoin="round" fill="#fff">' + esc(pack.short) + '</text>' +
      '<text class="fpop" x="' + (long ? 105 : 84) + '" y="' + (long ? 270 : 273) + '" text-anchor="middle" font-size="' + (long ? 27 : 38) + '" fill="' + c[0] + '">' + esc(pack.short) + '</text>' +
      (long ? '<text class="frnd" x="105" y="286" text-anchor="middle" font-size="11" font-weight="900" fill="#2a1d02" letter-spacing="3">第1弾</text>'
            : '<g transform="translate(181 257)"><circle r="19" fill="' + c[1] + '" stroke="#fff" stroke-width="2.5"/><text class="frnd" x="0" y="-2" text-anchor="middle" font-size="10" font-weight="900" fill="#fff">第</text><text class="fpop" x="0" y="13" text-anchor="middle" font-size="15" fill="#fff">1弾</text></g>') + '</g>' +
      '<g transform="translate(105 322)"><rect x="-58" y="-13" width="116" height="24" rx="12" fill="rgba(0,0,0,.32)" stroke="#fff6cf" stroke-width="1.2"/><text class="frnd" x="0" y="4" text-anchor="middle" font-size="13" font-weight="900" fill="#fff6cf" letter-spacing="1">カード 5枚入り</text></g>' +
      '<path d="M0 40 H210 V' + (H - 8) + ' H0Z" fill="url(#pks)"/></svg>';
  }
  function pk(cls) { var p = curPack(); return '<div class="pk' + (cls ? ' ' + cls : '') + '">' + packSvg('body', p) + packSvg('top', p) + '</div>'; }

  function rollRar(tb) { var x = Math.random() * 100, acc = 0; for (var i = 0; i < ORDER.length; i++) { acc += tb[ORDER[i]]; if (x < acc) return ORDER[i]; } return 'R'; }
  // そのレア度の中から1枚（最大まで重ねた札と、このパックでもう出た札は出さない。無ければ近いレア度から）
  function rollCard(rar, taken, setId) {
    var i = ORDER.indexOf(rar), tryOrder = [i, i - 1, i + 1, i - 2, i + 2, i - 3, i + 3, i - 4, i + 4];
    for (var t = 0; t < tryOrder.length; t++) {
      var r = ORDER[tryOrder[t]]; if (!r) continue;
      var cand = CARDS.filter(function (c) { return c.rar === r && inPack(c, setId) && S.stack(c.id) < 3 && taken.indexOf(c.id) < 0; });
      if (!cand.length) continue;
      var tot = 0, ws = cand.map(function (c) { var w = c.fabas ? R.fabasWeight : 1; tot += w; return w; }), x = Math.random() * tot;
      for (var k = 0; k < cand.length; k++) { x -= ws[k]; if (x <= 0) return cand[k].id; }
      return cand[cand.length - 1].id;
    }
    return CARDS[Math.floor(Math.random() * CARDS.length)].id;
  }
  // 推しの歌手の札を1枚（最大まで重ねた札・このパックでもう出た札は出さない。どのパックの札でも出る）。出せる札が無ければ null
  // レア度の出やすさは、ふつうの札とだいたい同じ（その歌手の中で、レア度ごとの割合 R.rate で選ぶ）
  function rollAct(act, taken) {
    var cand = CARDS.filter(function (c) { return E.act(c) === act && S.stack(c.id) < 3 && taken.indexOf(c.id) < 0; });
    if (!cand.length) return null;
    var nR = {}; cand.forEach(function (c) { nR[c.rar] = (nR[c.rar] || 0) + 1; });
    var tot = 0, ws = cand.map(function (c) { var w = R.rate[c.rar] / nR[c.rar] + 0.5; tot += w; return w; }), x = Math.random() * tot;
    for (var k = 0; k < cand.length; k++) { x -= ws[k]; if (x <= 0) return cand[k].id; }
    return cand[cand.length - 1].id;
  }
  // はじめてのパックに入れる Fabas の札（R.firstFabas のレア度の中から、同じ割合で1枚。無ければ null）
  function rollFirstFabas(taken) {
    var rs = R.firstFabas; if (!rs || !rs.length) return null;
    var cand = CARDS.filter(function (c) { return c.fabas && rs.indexOf(c.rar) >= 0 && S.stack(c.id) < 3 && taken.indexOf(c.id) < 0; });
    return cand.length ? cand[Math.floor(Math.random() * cand.length)].id : null;
  }
  // このパックの5枚目に付く約束（1パックに1つ。使わなかった約束は次のパックへ残る）
  var GLAB = { SR: 'SR 以上', SSR: 'SSR 以上', SSSR: 'SSSR' }, ROLLG = null;
  function packGift() {
    var d = S.data, setId = curPack().id;
    if (d.opened === 0) return null;
    if ((d.opened + 1) % 10 === 0) return { key: 'ten', kind: 'SSR', tb: { N: 0, R: 0, SR: 0, SSR: 80, SSSR: 20 }, why: '10パックごとのプレゼント' };
    if (d.gift && R.giftRate[d.gift]) return { key: 'day', kind: d.gift, tb: R.giftRate[d.gift], why: '遊んだ日 ' + ((d.stamp && d.stamp.days) || d.days) + '日目のプレゼント' };
    if (!(d.sets || {})[setId] && d.setDay !== S.today()) return { key: 'set', kind: 'SSR', tb: R.giftRate.SSR, why: '初めて開けるパックのプレゼント' };
    return null;
  }
  function rollPack() {
    var d = S.data, ids = [], setId = curPack().id, i;
    ROLLG = null;
    if (d.opened === 0) {
      // はじめての1パックは、そのままデッキになる組み合わせ（80年代は、同じ歌手と同じ年の絆が入っている5枚）
      // 12/24 夜: 4枚目は Fabas の札（R.firstFabas）。80年代は、絆に入っていない1枚（80a-015）と入れ替え＝同じ歌手（チェッカーズ）と同じ年（1984年）の絆は残る
      var fb = rollFirstFabas(ids);
      if (setId === '80a') ids = fb ? ['80a-020', '80a-024', '80a-010'] : ['80a-020', '80a-024', '80a-015', '80a-010'];
      else (fb ? ['N', 'N', 'R'] : ['N', 'N', 'R', 'R']).forEach(function (r) { ids.push(rollCard(r, ids, setId)); });
      if (fb) ids.push(fb);
      ids.push(rollCard(rollRar(R.giftRate.SSR), ids, setId));      // はじめての1パックに SSR 以上を1枚（12/05 夜 内田さん「最初に1回も使っていないと、イメージが湧かない」。前は SR で、SSR 以上は2パック目だった）
      return ids;
    }
    for (i = 0; i < R.packSize; i++) {
      if (i === R.packSize - 1 && isTest() && /[?&]sssrpull=1/.test(location.search)) { ids.push(rollCard('SSSR', ids, setId)); continue; }      // 確かめ用（公開の画面では効かない）
      if (i === 3 && d.oshiAct && Math.random() * 100 < R.oshiPull) { var oid = rollAct(d.oshiAct, ids); if (oid) { ids.push(oid); continue; } }
      var last = i === R.packSize - 1, mixP = setId === 'mix', tb = last ? (mixP ? R.rateMixLast : R.rateLast) : (mixP ? R.rateMix : R.rate);
      if (last) { ROLLG = packGift(); if (ROLLG) tb = ROLLG.tb; }      // 5枚目のプレゼント（10パックごと・はじめての日・遊んだ日数・初めて開けるパック）
      ids.push(rollCard(rollRar(tb), ids, setId));
    }
    // 新カードの出やすい期間（NEW の14日）は、どのパックでも2枚目が R.wkPull の合計 % で新カードに替わる
    var wid = rollWk(ids); if (wid) ids[1] = wid;
    // 季節の間は、3枚目が R.seasonPull % で限定カード（4枚目＝推し・5枚目＝プレゼントの約束は替えない）
    var sea = seaCur();
    if (sea && ids.length >= 3 && Math.random() * 100 < R.seasonPull) { var xid = rollSea(sea, ids); if (xid) ids[2] = xid; }
    return ids;
  }
  function artistPairs() { var m = {}; S.ownedList().forEach(function (c) { if (c.def.fabas) return; m[E.act(c.def)] = (m[E.act(c.def)] || 0) + 1; }); return m; }      // Fabas は「同じ歌手」の絆に数えない（12/24）

  var OP = null;       // パックを開けている間の状態
  // 次に開けるパックの中身（先に決めておく）。パック・推しの歌手・開けた数・持っている種類の数が変わったら、決め直す
  var NEXT = null;
  function nextKey() { var d = S.data; return curPack().id + '|' + (d.oshiAct || '') + '|' + d.opened + '|' + S.count() + '|' + (d.gift || '') + '|' + (d.setDay || '') + '|' + ((seaCur() || {}).id || '') + '|' + wkCur().length; }      // 季節が替わった・新カードの期間が終わったら決め直す
  function preRoll() {
    if (S.data.packs.left <= 0) { NEXT = null; return; }
    var k = nextKey(); if (NEXT && NEXT.key === k) return;
    NEXT = { key: k, ids: rollPack(), g: ROLLG };
    warmAmp(NEXT.ids);                               // 裏の再生の枠を先に読みこむ（開けてすぐ裏にしても、待たないように）
  }
  function openPack() {
    var d = S.data;
    if (d.packs.left <= 0) { toast('今日のパックは終わりです', '明日また2パック引けます'); return; }
    Snd.scene('open');                               // パックを開けている間は、開ける時の音楽に替える
    var before = artistPairs(), pre = NEXT && NEXT.key === nextKey(), ids = pre ? NEXT.ids : rollPack(), pg = pre ? NEXT.g : ROLLG, sid = curPack().id;
    NEXT = null;
    if (!d.sets) d.sets = {};
    if (pg && pg.key === 'day') d.gift = null;                                   // 使った約束は消す
    if (pg && pg.key === 'set') { d.sets[sid] = true; d.setDay = S.today(); }
    if (d.opened === 0) d.sets[sid] = true;                                      // 最初のパックの種類は、もう開けた物として数える
    var res = ids.map(function (id) { var g = S.give(id); return { def: defOf(id), isNew: g.isNew, stack: g.stack, over: g.over, oshi: !!d.oshiAct && E.act(defOf(id)) === d.oshiAct }; });
    if (pg && res.length) res[res.length - 1].gift = pg.why;
    if (d.opened === 0 && res.length) res[res.length - 1].gift = 'はじめてのパックのプレゼント';
    if (d.opened === 0 && R.firstFabas && R.firstFabas.length && res.length >= 2 && res[res.length - 2].def.fabas) res[res.length - 2].gift = 'Fabas のカードをプレゼント';      // 4枚目の Fabas の札にも、わけを出す
    d.packs.left--; d.opened++;
    mission('open');
    d.hist = ids.concat(d.hist).slice(0, 10);
    var after = artistPairs(), bonds = [];
    for (var k in after) if (after[k] >= 2 && (before[k] || 0) < 2) bonds.push(k);
    S.save();
    OP = { res: res, i: -1, bonds: bonds, first: d.opened === 1 };
    if (res.some(function (r) { return r.def.rar === 'SSSR'; })) sssrPreload();
    warmAmp(res.map(function (r) { return r.def.id; }));
    ov.hidden = false;
    ov.innerHTML = '<div class="open-stage" data-a="tear"><i class="aura"></i><i class="burst"></i>' + pk() + '</div>';
    header();
    setTimeout(function () { Snd.play('tear'); tear(); }, 350);          // 「パックを開ける」を押したら、もう一度押さなくてもそのまま開く（12/04 内田さん「一手間」）
  }
  function tear() {
    var p = ov.querySelector('.pk'); if (!p || p.classList.contains('torn')) return;
    p.classList.add('shake');
    // 袋の色: いちばんいい札が SR なら金、SSR 以上なら金から虹へ上がる（色と中身は必ず合わせる。金なのに N だけ、は出さない）
    var stg = ov.querySelector('.open-stage'), bl = 0; OP.res.forEach(function (r) { bl = Math.max(bl, rarLv(r, stackFx(r))); });
    if (bl >= 2) setTimeout(function () { if (stg.isConnected) { stg.classList.add('bag-gd'); buzz(20); } }, 120);
    // 12/23: SSSR が入っている袋は、破れる前に強い金色で光って、少し長くためる（「演出を短くする」の時は、ためない）
    var ex = bl >= 4 && !fxShort() && !isStill() ? 900 : 0;
    if (bl >= 3) setTimeout(function () { if (stg.isConnected) { stg.classList.remove('bag-gd'); stg.classList.add('bag-rb'); buzz([20, 30, 40]); } }, ex ? 380 : 560);
    if (ex) setTimeout(function () { if (stg.isConnected) { stg.classList.remove('bag-rb'); stg.classList.add('bag-sp'); buzz([30, 30, 30, 30, 80]); Snd.play('rare', 3); } }, 760);
    setTimeout(function () { p.classList.remove('shake'); p.classList.add('torn'); ov.querySelector('.burst').classList.add('go'); }, 420 + ex);
    setTimeout(function () { p.classList.add('gone'); }, 900 + ex);
    setTimeout(function () { OP.i = 0; showPull(); }, 1300 + ex);
  }
  // 札が出た時の演出（レア度が高いほど派手）。part='rays' は札の後ろの光、'over' は画面ぜんたいの紙ふぶきと閃光
  function fxHtml(rar, part) {
    var lv = ORDER.indexOf(rar), i, h = '';        // N=0 R=1 SR=2 SSR=3 SSSR=4
    if (lv < 1) return '';
    if (part === 'rays') {
      if (lv < 2) return '';
      for (i = 0; i < lv - 1; i++) h += '<i class="ring" style="animation-delay:' + (0.55 + i * 0.28) + 's"></i>';
      return '<div class="rays lv' + lv + '"></div>' + h;
    }
    var n = [0, 18, 60, 110, 170][lv];
    var cols = lv === 1 ? ['#e6ebf0', '#aeb8c2', '#ffffff'] : lv === 2 ? ['#ffe58a', '#d9ab3c', '#fff6d2'] : lv === 3 ? ['#ff5aa0', '#ffd250', '#5af0aa', '#50aaff', '#be78ff', '#ffffff'] : ['#ffe58a', '#d9ab3c', '#fff6d2', '#ffffff', '#ff5aa0', '#50aaff'];
    h = '<div class="fxl lv' + lv + '">' + (lv >= 2 ? '<i class="gl"></i>' : '') + (lv >= 3 ? '<i class="flash"></i>' : '');
    for (i = 0; i < n; i++) {
      var w = 6 + Math.random() * 8;
      h += '<i class="cf" style="left:' + (Math.random() * 100).toFixed(1) + '%;width:' + w.toFixed(0) + 'px;height:' + (w * (0.5 + Math.random())).toFixed(0) + 'px;background:' + cols[i % cols.length] +
        ';animation-delay:' + (0.35 + Math.random() * (lv >= 3 ? 2.2 : 1.1)).toFixed(2) + 's;animation-duration:' + (2.2 + Math.random() * 2.2).toFixed(2) + 's;--r:' + Math.round(360 + Math.random() * 900) + 'deg;--x:' + Math.round(Math.random() * 160 - 80) + 'px"></i>';
    }
    return h + '</div>';
  }
  // 重なった時の演出。返す値 = { cls: 札の外わくに付けるクラス, fxRar: 光の筋と紙ふぶきに使うレア度, max: 最大になったか }
  function stackFx(r) {
    if (r.isNew || r.over || !r.stack) return { cls: '', fxRar: r.def.rar, max: false };
    var mx = r.stack >= 3, lv = ORDER.indexOf(r.def.rar);
    return { cls: ' sring s' + r.stack + (mx ? ' smax' : ''), fxRar: r.def.rar, max: mx };     // 12/05: 最大でも、上のレア度の演出は借りない（当たりの時と見分けがつくように）
  }
  function maxBanner(r) { return '<div class="rbn mxb">MAX!!<small>限定盤になった</small></div>'; }
  function badge(r) {
    if (r.isNew) return '<span class="badge new">NEW! はじめての札</span>';
    if (r.over) return '<span class="badge over">もう最大まで重ねています</span>';
    // 重ねて何が起きたかを正しく言う（人気が上がらない回は「あと何回で限定盤」と伝える）
    var up = R.stackPop[r.def.rar][r.stack] - R.stackPop[r.def.rar][r.stack - 1], parts = [];
    if (up) parts.push('人気+' + up);
    if (r.stack === R.stackTraitAt) parts.push('特性が強くなった');
    if (r.stack >= 3) parts.push('限定盤になった');
    var t = parts.length ? parts.join('・') : 'あと' + (3 - r.stack) + '回で限定盤';
    return '<span class="badge stk">重ね ' + r.stack + '／3　' + t + '</span>';
  }
  function rarLv(r, sf) { return ORDER.indexOf(r.def.rar); }
  function showPull() {
    var r0 = OP.res[OP.i], sf0 = stackFx(r0), lv0 = rarLv(r0, sf0);
    if (r0.def.rar === 'SSSR' && !r0.seq) { r0.seq = 1; sssrIntro(r0, showPull); return; }      // SSSR: 先にランキング板の演出（終わると、もう一度ここへ来る）
    var wk0 = wkOn(r0.def) || !!r0.def.sea;      // 限定カードも、R でも当たりの音を鳴らす
    if (lv0 >= 3) buzz([40, 50, 90]); else if (lv0 === 2 || sf0.max || wk0) buzz(30);
    // 今週の新カードは、R でも当たりの音を鳴らす（12/10 内田さん「たくさん持っている人でも『新しいのが出た！』と喜べるように」）
    Snd.play('card'); if (r0.seq === 2) Snd.play('rare', Math.max(lv0, 2), 700);      /* 「第1位！」の音の後、金の爆発がはじける所に合わせる */
    else if (lv0 >= 2 || wk0) Snd.play('rare', Math.max(lv0, 2), 140); else if (!r0.isNew && !r0.over) Snd.play('stack', r0.stack, 160);
    var r = OP.res[OP.i], sf = stackFx(r), zs = sumFit().z, zfit = Math.min((window.innerWidth - 60) / 260, (window.innerHeight - 250) / 372);
    // 12/05 夕方 内田さん「1枚ずつの時と、まとめて見る時で、札の大きさがちがう。まとめての大きさにそろえる。1枚ずつも大きい方が見やすい」
    //   PC（まとめての札が十分大きい時）= まとめてと同じ大きさ／スマホ（まとめては2列で小さい）= 画面に入るいちばん大きい大きさ（1.3倍まで）
    var z = Math.round((zs >= 0.9 ? Math.min(zs, zfit) : Math.min(1.3, zfit)) * 1000) / 1000;
    var halo = r.def.rar === 'SR' ? ' h-sr' : (r.def.rar === 'SSR' || r.def.rar === 'SSSR' ? ' h-ssr' : '');
    var wkh = wkOn(r.def) ? '<div class="rbn wkbn">NEW!<small>' + (wkThis(r.def) ? '今週の新カード' : '新カード') + '</small></div>' : '';
    // 季節の限定カード: 大きい「🎄 クリスマス限定！」＋雪（NEW と同じくらい目立たせる）
    var sea = C.sea(r.def), seah = sea ? '<div class="rbn seabn sea-' + sea.kind + '">' + sea.icon + ' ' + esc(sea.label) + '！<small>' + esc(sea.year + ' ' + sea.short) + '</small></div>' : '';
    if (seah) wkh = seah;
    ov.innerHTML = '<div class="open-stage' + (wkh ? ' wkst' : '') + (sea ? ' seast' : '') + '" data-a="next">' + (sea ? snowHtml(46, sea.kind) : '') + (sf.max ? maxBanner(r) : '') + wkh + '<div class="rv' + halo + (sf.cls ? sf.cls + ' late' : '') + '"><div class="halo"></div>' + fxHtml(sf.fxRar, 'rays') + C.flip(r.def, { stack: r.stack, first: ownOf(r.def.id).first }, 'front', { zoom: z }) + '</div>' +
      '<div class="rvinfo">' + (sea ? '<span class="badge seab sea-' + sea.kind + '">' + sea.icon + ' ' + esc(sea.label) + '！ 人気+' + (r.def.sp || 0) + '</span>' : (wkh ? '<span class="badge wkb"><b>NEW！</b>' + (wkThis(r.def) ? '今週の新カード' : '新カード') + '</span>' : '')) + (r.oshi ? '<span class="badge osh">💗 推しの歌手</span>' : '') + (r.gift ? '<span class="badge gft">🎁 ' + r.gift + '</span>' : '') + badge(r) + '<span class="cnt">' + (OP.i + 1) + '／' + OP.res.length + '　画面を押すと次へ</span></div></div>' +
      '<button class="btn sm" data-a="skip">まとめて見る</button>' + fxHtml(sf.fxRar, 'over');
    if (r.seq && !r.burst) { r.burst = 1; sssrBurst(); }      // SSSR: 金の爆発の動画を、札の上に重ねる（黒が透ける）
  }
  // ================= SSSR が出た時の特別な演出（12/23） =================
  // 流れ: 暗転とドラムロール → ランキング板がパタパタ回る（第3位 → 第2位 → 第1位）→ 曲名が1文字ずつ出る → 歌手名 → 金の爆発の動画の中で札が出る。
  // どこを押しても飛ばせる。設定の「演出を短くする」の時は、「第1位」と曲名を1秒だけ見せて札へ。動画が無い・間に合わない時は、今までの紙ふぶきだけ。
  var SSQ = null;
  function sssrPreload() { fxLoad('sssr_burst', 'sssr_burst'); if (Snd.fxWarm) Snd.fxWarm(['sssrRoll', 'sssrFlap', 'sssrNo1']); }
  function sssrIntro(r, done) {
    var short = fxShort() || isStill(), el = document.createElement('div'), TM = [], fin = false, def = r.def, k = 0;
    var cells = Array.from(String(def.title).replace(/\s+/g, ' ').trim()), size = cells.length <= 8 ? ' big' : (cells.length > 16 ? ' sm' : '');
    function end() { if (fin) return; fin = true; TM.forEach(clearTimeout); SSQ = null; if (el.parentNode) el.parentNode.removeChild(el); done(); }
    function at(ms, f) { TM.push(setTimeout(function () { if (!fin) f(); }, ms)); }
    function flap(e, txt, snd) { e.textContent = txt; e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); if (snd) Snd.play('sssrFlap', ++k); }
    el.id = 'sssq'; el.className = 'sssq' + (short ? ' short' : ''); el.setAttribute('data-a', 'sssqSkip');
    el.innerHTML = '<i class="sqsp a"></i><i class="sqsp b"></i><div class="sqb" hidden><p class="sqh">♪ ヒットチャート</p><p class="sqrk"><b class="flap"></b></p>' +
      '<p class="sqt' + size + '"><span class="w">' + cells.map(function (c) { return c === ' ' ? '</span><span class="w">' : '<b class="flap">・</b>'; }).join('') + '</span></p><p class="sqa">' + esc(def.artist) + '</p></div><p class="sqs">画面を押すと飛ばせます</p>';
    ov.appendChild(el); SSQ = { end: end, r: r };
    var bd = el.querySelector('.sqb'), rk = el.querySelector('.sqrk .flap'), tc = el.querySelectorAll('.sqt .flap');
    function rank(n) { flap(rk, T('第' + n + '位'), true); if (n === 1) { el.classList.add('no1'); r.seq = 2; Snd.play('sssrNo1'); buzz([60, 40, 120]); } }
    var ci = []; cells.forEach(function (c, i) { if (c !== ' ') ci.push(i); });      // 空白は札にしない（言葉のすき間）
    function chr(n, snd) { flap(tc[n], cells[ci[n]], snd); }
    if (short) { bd.hidden = false; rank(1); ci.forEach(function (c, n) { chr(n, false); }); el.classList.add('ton'); at(isStill() ? 300 : 1000, end); return; }
    Snd.play('sssrRoll'); buzz(30);
    at(850, function () { bd.hidden = false; rank(3); });
    at(1250, function () { rank(2); });
    at(1650, function () { rank(1); });
    at(1950, function () { var step = Math.min(70, 800 / ci.length); ci.forEach(function (c, n) { at(n * step, function () { chr(n, n % 2 === 0); }); }); });
    at(2850, function () { el.classList.add('ton'); });      // 歌手名
    at(3800, end);
  }
  function sssrBurst() {
    var v = skVideo('sssr_burst'); if (!v || isStill()) return;
    var w = document.createElement('div'), rm = function () { if (w.parentNode) w.parentNode.removeChild(w); };
    w.className = 'sqv'; try { v.currentTime = 0; } catch (er) {}
    w.appendChild(v); ov.appendChild(w); v.onended = rm; setTimeout(rm, 2600);
    var pr = v.play(); if (pr && pr.catch) pr.catch(rm);
  }
  // 確かめ用: 決めたレア度の5枚で、まとめの面だけを出す（tools/fx_check.py が使う）
  function demoSum(rars, one, seq) {
    var used = {};
    OP = { i: 0, bonds: [], res: rars.map(function (r0) { var k = (r0.match(/\+/g) || []).length, r = r0.replace(/\+/g, ''), c = CARDS.filter(function (x) { return x.rar === r && !used[x.id]; })[0]; used[c.id] = 1; return { def: c, stack: k, isNew: !k, over: false, seq: seq ? 0 : 1, burst: seq ? 0 : 1 }; }) };
    if (seq) sssrPreload();
    ov.hidden = false; if (one) showPull(); else showSum();
  }
  // まとめて見る面の、札の大きさと並べ方（横5枚・3枚+2枚・2枚ずつ のうち、札がいちばん大きくなる形）。1枚ずつ見る面も、この大きさにそろえる
  function sumFit() {
    var vw = window.innerWidth - 24, vh = window.innerHeight - 186 - (OP ? OP.bonds.length : 0) * 62, GAP = 12, best = null, n = OP ? OP.res.length : 5;
    var wkx = OP && OP.res.some(function (r) { return wkOn(r.def) || r.def.sea; }) ? 34 : 0;      // 今週の新カード・限定カードの札（札の下の1行ぶん）
    [5, 3, 2].forEach(function (cols) {
      var rows = Math.ceil(n / cols);
      var z1 = Math.min((vw - (cols - 1) * GAP) / cols / 260, (vh - rows * (34 + wkx) - (rows - 1) * 88) / rows / 372, 1.3);      // 段の間は広め（下の段の「SR!」の見出しが、上の段の札の下の字に重ならないように。12/05 夕方 内田さん）
      if (!best || z1 > best.z) best = { z: z1, cols: cols };
    });
    if (best.z < 0.62) best = { z: Math.min(1, (vw - GAP) / 2 / 260), cols: 2 };
    return best;
  }
  function nextPull() { if (!OP) return; if (OP.toSum) { showSum(); return; } OP.i++; if (OP.i >= OP.res.length) showSum(); else showPull(); }
  // 「まとめて見る」: まだ見ていない SSSR がある時は、その1枚の演出だけ先に見せてから、まとめの面へ（押せばすぐ飛ばせる）
  function skipPull() {
    var k = -1; if (OP && OP.res) OP.res.forEach(function (r, i) { if (k < 0 && i > OP.i && i < 90 && r.def.rar === 'SSSR' && !r.seq) k = i; });
    if (k >= 0) { OP.i = k; OP.toSum = 1; showPull(); } else showSum();
  }
  function showSum() {
    if (OP && !OP.sumSnd) {          // まとめて開けた時: いちばんいい札の音だけ鳴らす
      OP.sumSnd = 1; var bl = 0, seenTo = OP.i; OP.res.forEach(function (r, k) { if (k > seenTo) bl = Math.max(bl, rarLv(r, stackFx(r))); });      // 1枚ずつ見て、もう音を聞いた札の分は鳴らさない（12/05 夜 内田さん「まとめて見るを押すと同じ音がまた鳴る」）
      if (OP.i < OP.res.length - 1 || OP.i < 0) { Snd.play('card'); if (bl >= 2) Snd.play('rare', bl, 160); }
    }
    // 5枚を画面いっぱいに並べる（12/04 内田さん「これだと読めない。目いっぱいで見せてほしい」）。
    // 横5枚・3枚+2枚・2枚ずつ の3通りのうち、札がいちばん大きくなる並べ方を選ぶ。
    // どれも小さすぎる時（スマホ）は、高さに合わせるのをやめて2列にし、下へ送って見る。
    var GAP = 12, best = sumFit(), z = Math.round(best.z * 1000) / 1000;
    var h = '<div class="sum" style="max-width:' + Math.ceil(best.cols * 260 * z + (best.cols - 1) * GAP + 2) + 'px">' + OP.res.map(function (r) {
      var sf = stackFx(r), lv = ORDER.indexOf(r.def.rar), flv = ORDER.indexOf(sf.fxRar), hot = lv >= 2 || sf.max;       // SR 以上と、最大まで重なった札: 上に見出し・後ろに光の筋・ふちが光る
      var wk = wkOn(r.def), sea = C.sea(r.def);          // 今週の新カード: 札の後ろに虹の光（字の上にはかけない）＋下に「NEW！今週の新カード」／限定カード: 金と緑の光＋「🎄 クリスマス限定！」
      return '<div class="it' + (lv >= 2 ? ' rv hot lv' + lv : (hot ? ' rv' : '')) + (wk ? ' wkit' : '') + (sea ? ' seait sea-' + sea.kind : '') + '">' +
        (hot ? '<div class="stag">' + (sf.max ? maxBanner(r) : '<div class="rbn lv' + lv + '">' + (lv === 4 ? 'SSSR!!!' : (lv === 3 ? 'SSR!!' : 'SR!')) + '</div>') + '</div>' + (lv >= 2 ? '<div class="rays lv' + lv + '"></div>' : '') : '') +
        '<div class="cw' + sf.cls + '" data-a="card" data-v="' + r.def.id + '">' + (wk ? '<i class="wkglow"></i>' : '') + (sea ? '<i class="seaglow"></i>' : '') + '<div class="two' + (OP.side === 'back' ? ' bk' : '') + '">' + (C.front(r.def, { stack: r.stack }, { pile: false }) + C.back(r.def, { stack: r.stack, first: ownOf(r.def.id).first }, { player: true })).replace(/class="card /g, 'style="zoom:' + z + '" class="card ') + '</div></div>' +
        (wk ? '<span class="wkp"><b>NEW！</b>' + (wkThis(r.def) ? '今週の新カード' : '新カード') + '</span>' : '') + (sea ? '<span class="seap">' + sea.icon + ' ' + esc(sea.label) + '！</span>' : '') +
        '<span class="mu">' + (r.gift ? '🎁 ' : '') + (r.oshi ? '💗 ' : '') + (r.isNew ? '<b style="color:#ff9bbd">NEW</b>' : (r.over ? '最大' : '<b class="stk2">' + (sf.max ? '最大まで重なった！' : '重なった！ 重ね ' + r.stack) + '</b>')) + '</span></div>';
    }).join('') + '</div>';
    OP.bonds.forEach(function (a) { h += '<p class="note" style="margin:12px 0 0">絆ができました：同じ歌手「' + esc(a) + '」<br><span style="font-weight:600;font-size:13px">同じステージに出すと人気+' + R.bond.artist2 + '</span></p>'; });
    var nNew = OP.res.filter(function (r) { return r.isNew; }).length, zEnd = Math.max(nNew, S.count()), zNow = OP.zk ? zEnd : zEnd - nNew;
    h += '<p class="zkup">図鑑 <b id="zkN">' + zNow + '</b>／' + CARDS.length + (nNew ? '　<i>+' + nNew + '枚</i>' : '') + '</p>';
    h += '<button class="btn pri sumflip" data-a="sumside">' + (OP.side === 'back' ? 'ぜんぶ表にする' : 'ぜんぶ裏にする') + '</button><div class="row sumact" style="justify-content:center;margin-top:16px">';
    if (S.deck().cards.length < R.deckSize) h += '<button class="btn pri" data-a="autoGo">おまかせでデッキを組んで対戦へ</button>';
    else if (S.data.packs.left > 0) h += '<button class="btn pri" data-a="again">同じパックをもう1つ開ける（あと' + S.data.packs.left + '）</button>';
    // 最初の画面へ戻るボタン。パックが残っている時は「ほかのパックを選ぶ」と書く（12/05 夜 内田さん「とじる、だけでは戻れると分かりにくい」）
    h += '<button class="btn" data-a="closeTo" data-v="pack">' + (S.data.packs.left > 0 ? 'ほかのパックを選ぶ' : '最初の画面へ戻る') + '</button><button class="btn" data-a="closeTo" data-v="zukan">図鑑を見る</button></div>' +
      '<div class="row sumact sum2" style="justify-content:center;margin-top:10px"><button class="btn" data-a="closeTo" data-v="deck">🃏 デッキを組む</button><button class="btn" data-a="closeTo" data-v="vs">⚔ 対戦へ</button></div>';      // 12/05 夕方 内田さん「下の段でいいので、デッキと対戦へ行くボタンを」
    if (OP.i < OP.res.length - 1) {          // 1枚ずつ最後まで見た時は、もう演出を見ているので、紙ふぶきと閃光は出さない
      h += fxHtml(OP.res.reduce(function (a, r) { var fr = stackFx(r).fxRar; return ORDER.indexOf(fr) > ORDER.indexOf(a) ? fr : a; }, 'N'), 'over');
    }
    ov.innerHTML = h; OP.i = 99;
    sumClear(z);
    if (nNew && !OP.zk) {            // はじめての札の分だけ、図鑑の数字を1つずつ増やして見せる
      OP.zk = 1; var zb = $('zkN'), zt = setInterval(function () {
        if (!zb.isConnected || zNow >= zEnd) { clearInterval(zt); return; }
        zNow++; zb.textContent = zNow; zb.classList.remove('tick'); void zb.offsetWidth; zb.classList.add('tick');
      }, 260);
    }
  }

  // 12/25: 背の低いパソコンでは、下に止まるボタンの帯が図鑑の数にかぶる → かぶる分だけ札を小さくする（小さくても元の 3/4 まで）
  function sumClear(z) {
    var zk = $('zkN'), bar = ov.querySelector('.sumact:not(.sum2)'), sum = ov.querySelector('.sum');
    if (window.innerWidth < 900 || !zk || !bar || !sum) return;
    var over = zk.parentNode.getBoundingClientRect().bottom - bar.getBoundingClientRect().top - 2;
    if (over <= 0) return;
    var z2 = Math.max(z * 0.75, z - over / 372), cols = sumFit().cols;
    Array.prototype.forEach.call(sum.querySelectorAll('.card'), function (c) { c.style.zoom = z2.toFixed(3); });
    sum.style.maxWidth = Math.ceil(cols * 260 * z2 + (cols - 1) * 12 + 2) + 'px';
  }

  // パックの面の、プレゼントの1行（次のパックに付く約束と、遊んだ日数の次の約束）
  function giftLine() {
    var d = S.data, dn = (d.stamp && d.stamp.days) || d.days || 1, g = d.packs.left > 0 ? packGift() : null, nx = R.nextGift(dn), h = '';
    if (g) h += '<b class="on">🎁 次のパックの5枚目は ' + GLAB[g.kind] + '（' + g.why + '）</b>';
    else if (d.opened === 0 && d.packs.left > 0) h += '<b class="on">🎁 はじめてのパックには SSR 以上が1枚入っています</b>';
    // 12/05 夜 内田さん「ここに出すなら、もっと分かりやすく」→ 2つの段に分ける（遊んだ日数／あと何日で何がもらえるか）
    h += '<span class="gd">📅 遊んだ日 <b>' + dn + '</b> 日目</span>' + (nx ? '<span class="gn">あと <b>' + (nx.day - dn) + '</b> 日で <b class="gk">' + GLAB[nx.kind] + '</b> が1枚</span>' : '');
    return '<p class="gftl">' + h + '</p>';
  }
  function renderPack() {
    var d = S.data, n = S.count(), h = '<button class="mebar" data-a="prof">' + meHtml(42) + '</button>';
    var cp = curPack(), inSet = CARDS.filter(function (c) { return cp.mix ? !c.fabas : c.set === cp.id; }), fabN = CARDS.filter(function (c) { return c.fabas; }).length;
    h += '<p class="pkh">🎴 パックの種類をえらぶ<small>（押すと下の袋が変わります。くわしくは「遊び方」）</small></p><div class="packsel">' + PACKS.map(function (p) {
      var own = p.mix ? S.count() : CARDS.filter(function (c) { return c.set === p.id && S.has(c.id); }).length;
      return '<button data-a="psel" data-v="' + p.id + '" class="' + (p.id === cp.id ? 'on' : '') + (p.mix ? ' mixb' : '') + '"' + (p.ready ? '' : ' disabled') + '>' + (p.mix ? '<i class="hot">当たりUP</i>' : '') + esc(p.short) + '<small>' + (p.ready ? own + '／' + p.count : '準備中') + '</small></button>';
    }).join('') + '</div><p class="pcap">下の数字＝持っている札の数／そのパックの札の数（集めるほど左の数がふえます）</p>';
    // 12/05 夕方: PC の横長では袋を左・言葉とボタンを右に並べる（「パックを開ける」が下に隠れていた）。スマホは今までどおり縦（.phs は display:contents）
    // スマホで読み取る QR（12/06 内田さん「パソコンの横画面なら『今日はあと◯パック』の上に、スマホでもできますよ、と取りやすい大きさで」）
    //   絵 img/qr.png は公開の時に tools/make_dist.py --url=… が、公開した場所のアドレスで作る。絵が無い時（手元・束の作り直し前）は出さない
    //   スマホ・タブレット（指で触る画面）では出さない（もうスマホで開いているため）＝CSS の .qrbox。記録はスマホとパソコンで別々なので、そう書く
    //   出すのは、束を作る時に QR を入れた時（index.html に window.HAS_QR）か、手元で ?qr=1 を付けた時だけ（絵の無い所を読みに行かない＝読めないファイルのエラーを出さない）
    var qrH = !(window.HAS_QR || /[?&]qr=1/.test(location.search)) ? '' : '<div class="qrbox"><img src="img/qr.png" alt="このゲームのアドレスのQRコード" onerror="this.parentNode.remove()"><p><b>📱 スマホでも遊べます</b><span>スマホのカメラで<br>読み取ってください</span><small>記録はパソコンとは別々です</small></p></div>';
    // 12/10 内田さん「パックの隣あたりに『NEW 今週の新カード』のボタン」「毎週木曜に足すと分かるように」→ 袋の右上に貼ったシールの形（スマホでも袋の横にはみ出さない大きさ）
    // 12/10 夕方 内田さん: 「NEW 今週の新カード」は袋の上に貼らない。PC の横長（900以上）は、袋の左の空いた所に小さい欄（3枚が見える・「くわしく見る」）。
    //   その下に季節の限定カードの欄。スマホ（左に空きが無い）は、袋の上に1行の帯（押すと窓）。どちらも css の .sidep／.pbars で出し分ける
    var sea = seaCur(), side = sidePanel(sea), bars = phoneBars(sea);
    if (bars) h += '<div class="pbars">' + bars + '</div>';
    h += '<div class="packhero' + (side ? ' has-side' : '') + '"><div class="glow"></div>' + (side ? '<div class="sidep">' + side + '</div>' : '') + '<div class="phk" data-a="open">' + pk() + '</div><div class="phs">' + qrH +
      (cp.mix ? '<p class="mixn">✨ <b>ミックスは、SR・SSR・SSSR が ほかのパックより出やすい！</b><br><span>ぜんぶの年代から出ます（SSR 以上が出る割合は、ほかのパックの約1.25倍）</span></p>' : '') + '<p class="left">今日はあと <b>' + d.packs.left + '</b> パック<small>（1パック5枚）</small></p>' + giftLine() +
      '<button class="btn pri" data-a="open"' + (d.packs.left > 0 ? '' : ' disabled') + '>パックを開ける</button>' +
      (wkCur().length ? '<p class="wkrl" data-a="wkOpen">🆕 今週の新カードが出る確率：' + wkRateTxt() + '</p>' : '') +      // 12/10 夕方: どのパックでも同じ（NEW の14日だけ）
      '<button class="btn sm" data-a="lineup" style="margin-top:10px">このパックで出るカードを見る（' + (inSet.length + fabN) + '枚）</button><div class="qzrow">' + quizBtn() + '<button class="btn sm cdb" data-a="codeOpen">🎁 プレゼントコードを入れる</button></div></div></div>';      // 12/24: 今日の1問とプレゼントコードは、横に並べる（パソコンの低い画面でも、スクロールなしで両方見える）
    h += oshiRow() + misPanel();
    h += '<details class="pn rates"><summary>🎴 カードの出現率（N・R・SR・SSR・SSSR が、それぞれ何%で出るか）<small class="mu">　押すと開きます</small></summary><table class="rt"><tr><th>レア度</th><th>重さ</th><th>人気</th><th>1〜4枚目</th><th>5枚目</th></tr>' +
      ORDER.slice().reverse().map(function (r) { return '<tr><td><b>' + r + '</b></td><td>' + R.weight[r] + '</td><td>' + R.pop[r] + '</td><td>' + R.rate[r] + '%</td><td>' + R.rateLast[r] + '%</td></tr>'; }).join('') +
      '</table><p class="mu" style="margin:8px 0 0">5枚目は R 以上。「推しの歌手」を決めると、4枚目が ' + R.oshiPull + '% でその歌手の札。10パックごとに SSR 以上が1枚。同じ札は3回まで重なって少し強くなります。</p>' +
      (wkCur().length ? '<p class="mu" style="margin:6px 0 0">🆕 今週の新カードが出る確率：' + wkRateTxt() + '。NEW の14日の間は、どのパックでも2枚目が替わります（その週に無いレア度の時は、1つ下の札）。</p>' : '') +
      (sea ? '<p class="mu" style="margin:6px 0 0">' + sea.icon + ' ' + esc(sea.name) + 'の間（' + seaMD(sea.end) + 'まで）は、どのパックでも3枚目が ' + R.seasonPull + '% で限定カードに替わります（約3パックに1回）。</p>' : '') + '</details>';
    // 12/05 夜 内田さん「いちばん下に注意書きを。非公認のファンの物・みんなに音楽を聴いてほしい・Apple Music で聴いて買ってほしい・完全無料、を強く大きく」
    // 12/06 昼 内田さん「毎日やる人には邪魔になる。枠の右上に ON／OFF を。はじめは ON。自分で OFF にできるように」→ OFF の時は、枠を細い1行だけにする
    var abOn = S.data.aboutOff !== true;
    if (!abOn) h += '<div class="about2 off"><span class="abm"><b>完全無料</b>・非公式のファンメイド<span class="abst2">📺 実況・配信OK</span></span><button class="exsw" data-a="aboutTog" aria-pressed="false">説明 <b>OFF</b></button>' + (window.I18N ? I18N.btn() : '') + '</div>';
    else h += '<div class="about2"><button class="exsw on abt" data-a="aboutTog" aria-pressed="true">説明 <b>ON</b></button>' + (window.I18N ? I18N.btn() : '') + '<p class="ab1"><b>完全無料</b><span>お金は一切かかりません（課金なし・広告なし）</span></p>' +
      // 同じ夜の2回目: 「音楽紹介の場所・Apple Music で買ってもらう・子どもからお年寄りまで無料でガチャとゲーム・音楽とゲームでみんなをつなぐ。長すぎず短すぎず、心に残るように」
      '<p class="ab0">音楽で、みんなをつなぐ。<br>ゲームで、みんなをつなぐ。</p>' +
      '<p class="ab2">子どもからお年寄りまで、だれでも無料でカードを引いて、いっしょに遊べる。<br>そんな場所を作りたくて、このゲームを作りました。<br>おじいちゃんの青春の一曲と、孫の「今の推し」が、同じステージに並びます。<br>「この曲、知ってる？」のひとことから、会話が始まりますように。</p>' +
      '<p class="ab2 ab2b">🎵 ここは、音楽を紹介する場所でもあります。<br>気になった曲は、ぜひ <b>Apple Music で聴いて、買って</b>、歌手を応援してください。</p>' +
      // 12/06 夜 内田さん「ここから Apple Music の公式へそのまま飛べるように。基本はカードの裏から飛べばいいけど、ここにも」
      '<p class="abam"><a href="https://music.apple.com/jp/" target="_blank" rel="noopener">🎵 Apple Music（公式）を開く ›</a><small>1曲ずつなら、札を裏返した所の Apple Music のプレーヤーから、その曲のページへ飛べます</small></p>' +
      // 12/10 内田さん（実況者・紹介サイトに広めてもらう前に）「パックのところの一番下のあたり」＝配信してよいかの決まりをここに。試聴の音は他人の動画に権利の申し立てが付くおそれがあるので入れないよう頼む
      '<p class="abst">📺 <b>実況・配信・動画は自由にどうぞ</b><span>連絡はいりません。収益化もOKです。</span><small>札の裏の Apple Music の試聴は、配信や動画には入れないでください（曲の権利は歌手・レコード会社のものです）。</small>' +
        // 12/10 内田さん「ゲーム配信しているから、YouTube に直で飛べるやつを入れてもいい」。うっちーP本人のチャンネル（@uccheep は使えなくなったので UC… のアドレス）。推しフェスの再生リストができたら、そこへ差し替える
        '<a class="abyt" href="https://www.youtube.com/channel/UCGkI3Cpu_a6yvizyqQLbKKA" target="_blank" rel="noopener">▶ YouTube でゲーム実況を見る ›</a></p>' +
      '<p class="ab3">これは<b>非公式のファンメイド作品</b>です。歌手・レコード会社・Apple とは関係ありません。<br>曲名・歌手名は、曲を紹介するために載せています。記録はこの端末の中だけに残ります。</p>' +
      // 12/25 効き目メーターを入れたので、数えている事をここに書く（何を数えて、何を数えないか）
      '<p class="ab3 ab3m">どの入口から来た人が何人遊んだかを、名前の無い数だけ数えています（宣伝の効き目を知るためです）。</p></div>';
    h += '<div class="foot">' +
      // 試作用のボタンと、手元専用の「音を選ぶページ」への道は、アドレスに ?test=1 を付けた時（と、確かめの道具）だけ出す。公開した物には出さない
      (!isTest() ? '</div>' : '<br>試作用： <button data-a="tPacks">パックを5つ足す</button>　<button data-a="tAll">全部の札を1枚ずつもらう</button>　<button data-a="tReward">ごほうびの回数を戻す</button>　<button data-a="tFans">ファン+250</button>　<a class="sndlink" href="sim/sound_picker.html" data-act="link">🔊 音を選ぶページ</a>　<button data-a="tReset">最初からやり直す</button>' + (isLocalTest() ? '　<button data-a="tTrial">お試しデッキを入れ直す</button>' : '') + '</div>');
    main.innerHTML = h;
  }

  // パックの面の左の欄（PC の横長だけ。12/10 夕方 内田さん）: 今週の新カード3枚（押すとその札の裏）＋「くわしく見る」／その下に季節の限定カード
  function sideRow(d, act, why) {
    //   画面の高さ（768）に、新カードの欄と限定カードの欄の両方が入るよう、1行ずつを低くしている（小さい札・曲名1行・わけ2行まで）
    return '<div class="sdr" data-a="' + act + '" data-v="' + d.id + '"><span class="sdt">' + C.front(d, { stack: Math.max(0, S.stack(d.id)) }, { pile: false }).replace('class="card ', 'style="zoom:.152" class="card ') + '</span>' +
      '<span class="sdn"><b>' + esc(d.title) + '</b><small>' + esc(d.artist) + '</small>' + (why ? '<em>' + esc(why) + '</em>' : '') + (S.has(d.id) ? '<u>✓ 持っている</u>' : '') + '</span></div>';
  }
  function sidePanel(sea) {
    var h = '';
    if (WK.length) {
      var w = WK[0], cur = w.ids.some(function (id) { return wkOn(defOf(id)); });
      h += '<div class="sdp sdwk"><p class="sdh"><b>NEW</b><span>' + (cur ? '今週の新カード' : '最近の新カード') + '</span></p><p class="sds">毎週木曜に追加</p>' +
        '<div class="sdl">' + w.ids.map(defOf).filter(Boolean).map(function (d) { return sideRow(d, 'wkCard', wkWhy(w, d.id)); }).join('') + '</div>' +
        '<button class="btn sdgo" data-a="wkOpen">▶ 今週の3枚を見る</button></div>';      // 12/10 夜 内田さん「くわしく見るが目立たない」→ 大きく・金と虹の光
    }
    if (sea) {
      var n = S.countOf(sea.ids);
      h += '<div class="sdp sdsea sea-' + sea.kind + '" data-a="seaOpen" data-v="' + sea.id + '">' + snowHtml(14, sea.kind) + '<p class="sdh"><b>' + sea.icon + '</b><span>' + esc(sea.label) + 'カード</span></p>' +
        '<p class="sds">出現中（' + seaMD(sea.end) + 'まで）<em>' + seaLeftTxt(sea) + '</em></p>' +
        '<div class="sdcr"><p class="sdc">' + esc(sea.short) + ' <b>' + n + '</b>／' + sea.ids.length + '</p><button class="btn sm" data-a="seaOpen" data-v="' + sea.id + '">ぜんぶ見る</button></div></div>';
    }
    return h;
  }
  function phoneBars(sea) {
    var h = '';
    if (WK.length) h += '<button class="pbar pwk" data-a="wkOpen"><b>NEW</b><span>' + (WK[0].ids.some(function (id) { return wkOn(defOf(id)); }) ? '今週の新カード' : '最近の新カード') + '</span><em class="pgo">▶ 3枚を見る</em></button>';      // 押せると分かるよう、右に光るボタンの形
    if (sea) h += '<button class="pbar psea sea-' + sea.kind + '" data-a="seaOpen" data-v="' + sea.id + '"><span><b>' + esc(sea.icon + ' ' + sea.label + 'カード') + '</b> <em>出現中（' + seaMD(sea.end) + 'まで）</em></span><small>' + seaLeftTxt(sea) + '</small><i>›</i></button>';
    h += quizBar();      // 12/24 今日の1問（今週の新カード・季節の限定カードの帯のすぐ下）
    return h;
  }

  // ================= 推しの歌手 =================
  function oshiRow() {
    var a = S.data.oshiAct, mine = a ? CARDS.filter(function (c) { return E.act(c) === a; }) : [];
    return '<div class="pn oshirow"><div><b>💗 推しの歌手</b>' + (a ? '<span class="on">' + esc(a) + '</span><small>持っている札 ' + mine.filter(function (c) { return S.has(c.id); }).length + '／' + mine.length + '。どのパックを開けても、4枚目が ' + R.oshiPull + '% でこの歌手の札になります。</small>'
      : '<small>決めると、どのパックを開けても、4枚目が ' + R.oshiPull + '% でその歌手の札になります。5枚そろえて「推しの5枚」をねらえます。</small>') + '</div><button class="btn sm" data-a="oshiPick">' + (a ? '変える' : '決める') + '</button></div>';
  }
  function showOshiPick() {
    var m = {}, groups = {}, cur = curPack().id;
    CARDS.forEach(function (c) { if (!c.fabas) (m[E.act(c)] = m[E.act(c)] || []).push(c); });
    Object.keys(m).forEach(function (a) {          // 札が3枚以上ある歌手を、札がいちばん多いパックの所に並べる
      if (m[a].length < 3) return;
      var cnt = {}, best = null; m[a].forEach(function (c) { cnt[c.set] = (cnt[c.set] || 0) + 1; if (!best || cnt[c.set] > cnt[best]) best = c.set; });
      (groups[best] = groups[best] || []).push(a);
    });
    var order = PACKS.filter(function (p) { return p.ready; }).sort(function (x, y) { return (y.id === cur) - (x.id === cur); });
    var h = '<button class="x" data-a="close2">✕</button><div class="bd opick"><h3 style="font-size:20px;margin-top:0">推しの歌手を決める</h3><p class="mu" style="margin:0 0 10px">決めた歌手の札が、パックの4枚目に ' + R.oshiPull + '% で出ます（どのパックを開けても）。いつでも変えられます。名前の横は「持っている札／ぜんぶの札」。</p>';
    // 12/06 夕方 内田さん「推しを Fabas にしたい」「90年代に入れといて」→ Fabas を 90年代の列に並べる
    var fab = CARDS.filter(function (c) { return c.fabas; });
    var fa = null;
    if (fab.length) { fa = E.act(fab[0]); m[fa] = fab; (groups['90a'] = groups['90a'] || []).push(fa); }
    order.forEach(function (p) {
      var list = (groups[p.id] || []).sort(function (a, b) { return a.localeCompare(b, 'ja'); }); if (!list.length) return;
      // 12/06 夜 内田さん「Fabas は ほかの人と同じ書き方で。90年代の列に入っていること自体に意味がある」→ 先頭・金色・✨ はやめ、ほかの歌手と同じ並び（ABC・あいうえお順）と見た目にする
      h += '<h4>' + esc(p.name) + '</h4><div class="ol">' + list.map(function (a) {
        var cls = S.data.oshiAct === a ? 'on' : '';
        return '<button data-a="oshiSet" data-v="' + esc(a) + '"' + (cls ? ' class="' + cls + '"' : '') + '>' + esc(a) + '<small>' + m[a].filter(function (c) { return S.has(c.id); }).length + '／' + m[a].length + '</small></button>';
      }).join('') + '</div>';
    });
    h += '<div class="row" style="margin-top:14px"><button class="btn" data-a="oshiSet" data-v="">決めない</button><button class="btn" data-a="close2">✕ とじる</button></div></div>';
    ov2.className = 'ov'; ov2.innerHTML = h; ov2.hidden = false; ov2.scrollTop = 0;
  }

  // ================= 出るカードの一覧 =================
  // 「どんなカードが取れるか」を見せる面（12/04 内田さん）。表だけ。押すと特性・絆の相手・出る確率が出る
  var LU = { side: 'front' };
  function showLineup() {
    var cp = curPack(), list = CARDS.filter(function (c) { return inPack(c, cp.id); }).sort(function (a, b) { return ORDER.indexOf(b.rar) - ORDER.indexOf(a.rar) || a.no - b.no; });
    var topN = list.filter(function (c) { return c.rar === 'SSSR' || c.rar === 'SSR'; }), rest = list.filter(function (c) { return topN.indexOf(c) < 0; });
    var w = W(), tc = w >= 520 ? 4 : 2, zt = ((w - 20 - (tc - 1) * 10) / tc - 2) / 260, cols = w >= 520 ? 4 : 3, zr = ((w - 20 - (cols - 1) * 8) / cols - 2) / 260;
    var cell = function (c, z) {
      return '<div class="gc" data-a="info" data-v="' + c.id + '">' + wkBadge(c) + (S.has(c.id) ? '<span class="hv">持っている</span>' : '') + (LU.side === 'back' ? C.back(c, { stack: Math.max(0, S.stack(c.id)) }, { player: true, lazy: true }) : C.front(c, { stack: Math.max(0, S.stack(c.id)) }, { pile: false })).replace('class="card ', 'style="zoom:' + z.toFixed(3) + '" class="card ') + '</div>';
    };
    var h = '<button class="x" data-a="close">✕</button><div class="lu"><h1 class="t" style="margin-top:0">' + esc(cp.name) + ' で出るカード</h1>' +
      '<div class="lubar"><button class="btn pri" data-a="luside">' + (LU.side === 'back' ? 'ぜんぶ表にする' : 'ぜんぶ裏にする（ジャケットと試聴）') + '</button></div>' +
      '<p class="mu" style="margin:0 0 12px">ぜんぶで ' + list.length + '枚。' + (LU.side === 'back' ? 'いまは裏です。上の枠は Apple Music のプレーヤーで、ジャケットが出て ▶ で試聴できます。枠の外を押すと説明が開きます。' : 'カードを押すと、特性や絆の相手が見られます。') + (list.some(function (c) { return c.fabas; }) ? 'Fabas の札は、どのパックからも低い割合で出ます。' : '') + '</p>' +
      '<h2 class="t" style="margin-top:0">目玉のカード（SSSR・SSR）</h2><div class="grid two">' + topN.map(function (c) { return cell(c, Math.min(zt, 0.72)); }).join('') + '</div>' +
      '<h2 class="t">そのほかのカード</h2><div class="grid">' + rest.map(function (c) { return cell(c, zr); }).join('') + '</div><button class="btn wide" data-a="close" style="margin:18px 0 8px">✕ とじる</button></div>';
    var keepY = LU.keepY || 0; LU.keepY = 0;
    ov.innerHTML = h; ov.hidden = false; ov.scrollTop = keepY;
    lazyAmp(ov);
    if (LU.side !== 'back') warmAmp(list.map(function (c) { return c.id; }), 16);
  }
  // 一覧から押した時: 表だけを大きく見せて、下に説明を出す（裏返らない）
  function showInfo(id, side) {
    warmAmp([id]);
    var d = defOf(id), own = S.has(id), st = Math.max(0, S.stack(id)), tt = C.traitText(d, st), z = Math.min(1.1, (W() - 60) / 260);
    var mates = CARDS.filter(function (c) { return c.id !== id && E.act(c) === E.act(d); }), sameY = d.year ? CARDS.filter(function (c) { return c.id !== id && c.year === d.year; }) : [];
    var h = '<button class="x" data-a="close2">✕</button><div style="zoom:' + z.toFixed(3) + '">' + (side === 'back' ? C.back(d, { stack: st }, { player: true }) : C.front(d, { stack: st }, { pile: false })) + '</div>' +
      '<div class="row cdrow" style="justify-content:center;margin-top:12px">' + C.lyricBtn(d) + '<button class="btn pri" data-a="infoFlip" data-v="' + id + '|' + (side === 'back' ? 'front' : 'back') + '">' + (side === 'back' ? '表を見る' : '裏返す（ジャケットと試聴）') + '</button><button class="btn" data-a="close2">✕ とじる</button></div><div class="bd" style="margin-top:14px">' +
      '<h3>' + esc(d.title) + (d.sub ? '<small class="mu">　' + esc(d.sub) + '</small>' : '') + '</h3><p class="mu" style="margin:0 0 6px">' + esc(d.artist) + (d.year ? ' ・ ' + d.year + '年' : '') + '</p>' +
      '<div class="ln"><span class="n">レア度 <b style="font-size:15px">' + d.rar + '</b>　重さ ' + R.weight[d.rar] + '　人気 ' + R.pop[d.rar] + (d.sp ? '<b class="spx">（限定 +' + d.sp + '）</b>' : '') + '　印 ' + C.kindIcon(d.kind) + '</span></div>' +
      '<div class="ln"><span class="n"><small>' + (tt.oh ? '十八番（このカードだけの技）' : '特性') + '</small>「' + esc(tt.name) + '」 ' + tt.text + '</span></div>' +
      '<div class="ln"><span class="n"><small>言葉（ステージのお題と合うと人気が上がる）</small>' + d.words.map(esc).join('・') + '</span></div>' +
      '<div class="ln"><span class="n"><small>絆の相手（同じステージに出すと人気が上がる）</small>' +
        (mates.length ? '同じ歌手：' + mates.map(function (c) { return '「' + esc(c.title) + '」'; }).join('') : '同じ歌手の札はまだありません') +
        (sameY.length ? '<br>同じ年（' + d.year + '年）の札：' + sameY.length + '枚' : '') + '</span></div>' +
      '<div class="ln"><span class="n"><small>出やすさ</small>' + d.rar + ' は 1〜4枚目で ' + R.rate[d.rar] + '%・5枚目で ' + R.rateLast[d.rar] + '%' + (d.fabas ? '（Fabas の札はその中でも出にくい）' : '') + '</span></div>' +
      '<div class="ln" style="border:0"><span class="n">' + (own ? '持っています（重ね ' + st + '／3）' : 'まだ持っていません') + '</span></div><button class="btn wide" data-a="close2" style="margin-top:10px">✕ とじる</button></div>';
    ov2.className = 'ov'; ov2.innerHTML = h; ov2.hidden = false; ov2.scrollTop = 0;
  }

  // ================= 図鑑 =================
  var ZK = { side: 'front', kind: '', rar: '', set: null, open: false, act: '' };
  // 歌手ごとの集めた数（cs = 数える札の並び）。返す値 = [{ a: 歌手, own: 持っている数, tot: ぜんぶの数 }]
  function actStats(cs) {
    var m = {}, o = [];
    cs.forEach(function (c) { var a = E.act(c); if (!m[a]) { m[a] = { a: a, own: 0, tot: 0 }; o.push(m[a]); } m[a].tot++; if (S.has(c.id)) m[a].own++; });
    return o;
  }
  function showActPick() {
    var inSet = CARDS.filter(function (c) { return inPack(c, ZK.set); }), st = actStats(inSet).sort(function (x, y) { return (y.own / y.tot - x.own / x.tot) || (y.own - x.own) || (y.tot - x.tot); });
    var h = '<button class="x" data-a="close2">✕</button><div class="bd"><h3 style="font-size:20px;margin-top:0">歌手でさがす</h3><p class="mu" style="margin:0 0 10px">集まっている順です。<b style="color:var(--gold2)">★</b> は5枚以上（推しの5枚がねらえる）、<b style="color:#7dffb0">◎</b> はその歌手の札をぜんぶ集めた印です。</p><div class="actl">' +
      st.map(function (x) { return '<button data-a="zact" data-v="' + esc(x.a) + '"' + (x.own ? '' : ' class="none"') + '><b>' + (x.own === x.tot ? '<i class="all">◎</i>' : (x.own >= 5 ? '<i class="five">★</i>' : '')) + esc(x.a) + '</b><span>' + x.own + '／' + x.tot + '</span><em><i style="width:' + Math.round(x.own / x.tot * 100) + '%"></i></em></button>'; }).join('') +
      '</div><button class="btn wide" data-a="close2" style="margin-top:10px">✕ とじる</button></div>';
    ov2.className = 'ov'; ov2.innerHTML = h; ov2.hidden = false; ov2.scrollTop = 0;
  }
  // 図鑑のパックの段の「限定」ボタン（季節の限定カードの欄へ）。季節の印は、いまの季節（無ければ最後の季節）のもの
  function zSeaBtn() { if (!SEAS.length) return ''; var s = seaCur() || SEAS[SEAS.length - 1]; return '<button data-a="zset" data-v="sea" class="zsea' + (ZK.set === 'sea' ? ' on' : '') + '">' + s.icon + ' 限定</button>'; }
  // 図鑑の「限定」の欄: 季節ごとに「🎄 2026 クリスマス版 3／12」の見出しと札。持っていない札は季節の印だけ
  function renderSeaZukan(z) {
    var h = '<h1 class="t">図鑑　<small class="mu">季節の限定カード</small></h1><div class="fl" style="align-items:center"><span class="flb">パック</span><button data-a="zset" data-v="">ぜんぶ</button>' + PACKS.filter(function (p) { return p.ready && !p.mix; }).map(function (p) { return '<button data-a="zset" data-v="' + p.id + '">' + esc(p.short) + '</button>'; }).join('') + zSeaBtn() + '</div>' +
      '<div class="zbar"><span class="chip">集めた数 <b>' + S.countOf(SEAC.map(function (c) { return c.id; })) + '</b>／' + SEAC.length + '</span><span class="sp"></span><button class="btn sm pri" data-a="zside">' + (ZK.side === 'back' ? 'ぜんぶ表にする' : 'ぜんぶ裏にする') + '</button></div>' +
      '<p class="mu" style="margin:0 0 10px">季節の間だけ、パックから出る特別な札です（元の札より人気が少し高い）。季節が終わると出なくなりますが、持っている札はずっと使えます。</p>';
    var all = [];
    SEAS.forEach(function (s) {
      var defs = seaDefs(s), st = seaState(s);
      all = all.concat(defs);
      h += '<div class="zseah sea-' + s.kind + '"><b>' + s.icon + ' ' + esc(s.year + ' ' + s.short) + ' <i>' + S.countOf(s.ids) + '</i>／' + s.ids.length + '</b><span>' + (st === 'on' ? '出現中（' + seaMD(s.end) + 'まで・' + seaLeftTxt(s) + '）' : (st === 'before' ? seaMD(s.start) + 'から出現' : 'もう出ません（' + seaMD(s.start) + '〜' + seaMD(s.end) + '）')) + '</span>' +
        '<button class="btn sm" data-a="seaOpen" data-v="' + s.id + '">ぜんぶ見る</button></div><div class="grid">' + defs.map(zCard).join('') + '</div>';
    });
    ZK.list = all; ZK.n = all.length;
    main.innerHTML = h;
    lazyAmp();
  }
  function renderZukan(keep) {
    var cols = W() >= 520 ? 4 : 3, z = ((W() - 24 - (cols - 1) * 8) / cols - 2) / 260;
    if (ZK.set === null) ZK.set = curPack().mix ? '' : curPack().id;      // ミックスの時は「ぜんぶ」
    if (ZK.set === 'sea') { ZK.z = z; renderSeaZukan(z); return; }
    var inSet = CARDS.filter(function (c) { return inPack(c, ZK.set); });
    var list = inSet.filter(function (c) { return (!ZK.kind || c.kind === ZK.kind) && (!ZK.rar || c.rar === ZK.rar) && (!ZK.act || E.act(c) === ZK.act); });
    // 今週の新カード（入って14日まで）は、図鑑のいちばん前に出す（札の並びのいちばん後ろに足すので、そのままだと最後まで見ないと出会えない）
    list = list.filter(wkOn).concat(list.filter(function (c) { return !wkOn(c); }));
    var zp = PACKS.filter(function (p) { return p.id === ZK.set; })[0];
    var h = '<h1 class="t">図鑑　<small class="mu">' + (zp ? esc(zp.name) : 'ぜんぶのパック') + '</small></h1>' +
      '<div class="fl" style="align-items:center"><span class="flb">パック</span><button data-a="zset" data-v=""' + (ZK.set ? '' : ' class="on"') + '>ぜんぶ</button>' + PACKS.filter(function (p) { return p.ready && !p.mix; }).map(function (p) { return '<button data-a="zset" data-v="' + p.id + '"' + (ZK.set === p.id ? ' class="on"' : '') + '>' + esc(p.short) + '</button>'; }).join('') + zSeaBtn() + '</div>' +
      '<div class="zbar"><span class="chip">集めた数 <b>' + inSet.filter(function (c) { return S.has(c.id); }).length + '</b>／' + inSet.length + '</span>' + (SEAC.length ? '<button class="chip zseac" data-a="zset" data-v="sea">' + (seaCur() || SEAS[SEAS.length - 1]).icon + ' 限定 <b>' + S.countOf(SEAC.map(function (c) { return c.id; })) + '</b>／' + SEAC.length + '</button>' : '') + '<span class="sp"></span>' +
      '<button class="btn sm pri" data-a="zside">' + (ZK.side === 'back' ? 'ぜんぶ表にする' : 'ぜんぶ裏にする') + '</button></div>';
    var act = (ZK.kind ? '印 ' + C.kindIcon(ZK.kind) : '') + (ZK.kind && ZK.rar ? '・' : '') + (ZK.rar ? 'レア度 ' + ZK.rar : '');
    if (ZK.act) act = '歌手「' + esc(ZK.act) + '」 ' + list.filter(function (c) { return S.has(c.id); }).length + '／' + list.length + (act ? '・' + act : '');
    h += '<div class="fl" style="align-items:center"><button data-a="zactPick"' + (ZK.act ? ' class="on"' : '') + '>歌手でさがす</button><button data-a="zopen"' + (ZK.open || (act && !ZK.act) ? ' class="on"' : '') + '>しぼりこむ ' + (ZK.open ? '▲' : '▼') + '</button>' +
      (act ? '<span class="mu">いま：' + act + ' だけ</span><button data-a="zclear">しぼりこみをやめる</button>' : '<span class="mu">いまは、このパックの札をぜんぶ見せています</span>') + '</div>';
    if (ZK.open) h += '<div class="pn" style="margin-bottom:10px"><div class="fl" style="align-items:center;margin-bottom:6px"><span class="flb">印</span>' + ['heart', 'drop', 'mega', 'flame'].map(function (k) { return '<button data-a="zkind" data-v="' + k + '"' + (ZK.kind === k ? ' class="on"' : '') + '>' + C.kindIcon(k) + '</button>'; }).join('') + '</div>' +
      '<div class="fl" style="align-items:center;margin:0"><span class="flb">レア度</span>' + ORDER.slice().reverse().map(function (r) { return '<button data-a="zrar" data-v="' + r + '"' + (ZK.rar === r ? ' class="on"' : '') + '>' + r + '</button>'; }).join('') + '</div></div>';
    h += '<p class="mu" style="margin:0 0 10px">' + (ZK.side === 'back' ? 'いまは裏（曲を紹介する面）です。上の枠は Apple Music のプレーヤーで、ジャケットが出て、▶ で試聴できます。枠の外を押すと大きく開きます。' : 'いまは表（ゲームで使う面）です。カードを押すと大きく開きます。「ぜんぶ裏にする」でジャケットと試聴が並びます。') + '</p>';
    // 札が2,000枚をこえたので、いちどに描くのは96枚まで。下まで来たら続きを足す（ぜんぶを一度に描くと、画面が何十秒も固まる）
    ZK.list = list; ZK.z = z; ZK.n = Math.min(list.length, keep && ZK.n ? Math.max(ZK.n, ZCH) : ZCH);
    h += '<div class="grid" id="zgrid">' + list.slice(0, ZK.n).map(zCard).join('') + '</div><div id="zmore">' + zMoreHtml() + '</div>';
    main.innerHTML = h;
    lazyAmp(); zWatch();
    if (ZK.side !== 'back') warmAmp(list.slice(0, ZK.n).filter(function (c) { return S.has(c.id); }).map(function (c) { return c.id; }), 24);
  }
  var ZCH = 96, zIO = null;
  function zCard(c) {
    var inner;
    if (!S.has(c.id)) inner = C.unknown(c);
    else inner = ZK.side === 'back' ? C.back(c, ownOf(c.id), { player: true, lazy: true }) : C.front(c, ownOf(c.id), { pile: false });
    return '<div class="gc' + (isRecent(c.id) ? ' rc5' : '') + '" data-a="card" data-v="' + c.id + '">' + wkBadge(c) + (isRecent(c.id) ? '<span class="rct">いま引いた</span>' : '') + (S.data.seenNew[c.id] ? '<span class="nw">NEW</span>' : '') + inner.replace('class="card ', 'style="zoom:' + ZK.z.toFixed(3) + '" class="card ') + '</div>';
  }
  function zMoreHtml() { var rest = (ZK.list || []).length - ZK.n; return rest > 0 ? '<div class="row" style="justify-content:center;margin:14px 0"><button class="btn" data-a="zmore">つづきを見る（あと ' + rest + ' 枚）</button></div>' : ''; }
  function zMore() {
    var g = $('zgrid'), m = $('zmore'); if (!g || !m || !ZK.list || ZK.n >= ZK.list.length) return;
    var from = ZK.n; ZK.n = Math.min(ZK.list.length, ZK.n + ZCH);
    g.insertAdjacentHTML('beforeend', ZK.list.slice(from, ZK.n).map(zCard).join(''));
    m.innerHTML = zMoreHtml(); lazyAmp(); zWatch();
  }
  function zWatch() {                                      // 「つづきを見る」が画面に近づいたら、押さなくても続きを足す
    if (zIO) { zIO.disconnect(); zIO = null; }
    var m = $('zmore'); if (!m || !m.firstChild || !('IntersectionObserver' in window)) return;
    zIO = new IntersectionObserver(function (es) { if (es[0].isIntersecting) zMore(); }, { rootMargin: '700px 0px' });
    zIO.observe(m);
  }
  // 裏の再生の枠の先読み（12/04 内田さん「裏にした時の一瞬の間をなくしたい」）
  var WARM = { q: [], on: 0, done: {} };
  function warmAmp(ids, max) {
    if (C.REC) return;   // 録画用の画面では再生枠を使わないので、先読みもしない
    var n = 0;
    (ids || []).forEach(function (id) {
      var d = defOf(id);
      if (!d || !d.apple || d.fabas || WARM.done[id] || (max && n >= max)) return;
      WARM.done[id] = 1; n++; WARM.q.push(C.embedUrl(d.apple));
    });
    warmNext();
  }
  function warmNext() {
    while (WARM.on < 3 && WARM.q.length) (function (u) {
      var f = document.createElement('iframe'), fin = false;
      var end = function (wait) { if (fin) return; fin = true; setTimeout(function () { WARM.on--; warmNext(); }, wait); setTimeout(function () { if (f.parentNode) f.parentNode.removeChild(f); }, wait + 9000); };
      WARM.on++;
      f.className = 'warm'; f.setAttribute('aria-hidden', 'true'); f.tabIndex = -1; f.title = '';
      f.setAttribute('allow', 'autoplay *; encrypted-media *; fullscreen *; clipboard-write');
      f.setAttribute('sandbox', 'allow-forms allow-popups allow-same-origin allow-scripts allow-storage-access-by-user-activation allow-top-navigation-by-user-activation');
      f.onload = function () { end(1200); }; f.onerror = function () { end(0); };
      setTimeout(function () { end(0); }, 9000);
      f.src = u; document.body.appendChild(f);
    })(WARM.q.shift());
  }
  // 並べた札の裏のプレーヤーは、画面に入った札から順に読みこむ（100枚をいちどに読むと重いため）
  var ampIO = null;
  function lazyAmp(root) {
    if (ampIO) { ampIO.disconnect(); ampIO = null; }
    var fr = (root || main).querySelectorAll('iframe[data-src]'); if (!fr.length) return;
    if (!('IntersectionObserver' in window)) { for (var i = 0; i < fr.length; i++) fr[i].src = fr[i].getAttribute('data-src'); return; }
    ampIO = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.src = e.target.getAttribute('data-src'); e.target.removeAttribute('data-src'); ampIO.unobserve(e.target); } });
    }, { rootMargin: '900px 0px' });
    for (var j = 0; j < fr.length; j++) ampIO.observe(fr[j]);
  }
  function zside() {
    if (ZK.set === 'sea') { ZK.side = ZK.side === 'back' ? 'front' : 'back'; var y0 = window.scrollY; renderZukan(true); window.scrollTo(0, y0); return; }      // 限定の欄（札が少ないので、そのまま描き直す）
    var g = $('zgrid'); if (!g) return;
    g.classList.add('turning');
    setTimeout(function () { ZK.side = ZK.side === 'back' ? 'front' : 'back'; var y = window.scrollY; renderZukan(true); $('zgrid').classList.add('turning'); window.scrollTo(0, y); }, 180);
  }

  // 札を1枚、大きく見る（押すと裏返る）
  function showCard(id, side, peek) {          // peek = 今週の新カードの窓から開いた時（持っていなくても中身を見せる）
    var def = defOf(id); if (!def) return;
    mission('song');
    var z = Math.min(1.7, (W() - 36) / 260, (window.innerHeight - 190) / 372), h = '<i class="cardov" hidden></i><button class="x" data-a="close2">✕</button>';      // cardov: 「札を大きく開いた画面」の目じるし（とじた時の戻り先を決めるのに使う）
    var sea = C.sea(def), seaNote = !sea ? 'パックから出ます。' : (seaState(sea) === 'on' ? sea.name + 'の間（' + seaMD(sea.end) + 'まで）、パックから出ます。' : (seaState(sea) === 'before' ? seaMD(sea.start) + 'から、パックから出ます。' : 'この季節は終わったので、もう出ません。'));
    if (!S.has(id) && !(B && B.st) && !peek) h += '<div style="zoom:' + z + '">' + C.unknown(def) + '</div><p class="cap">まだ持っていない札です。' + seaNote + '</p><button class="btn" data-a="close2" style="margin-top:12px">✕ とじる</button>';
    else {
      var own = S.has(id) ? ownOf(id) : {};
      h += (wkOn(def) ? '<p class="wkcap"><span class="wkn">NEW</span>' + (wkThis(def) ? '今週の新カード' : '新カード') + '</p>' : '') + (sea ? '<p class="wkcap seacap sea-' + sea.kind + '">' + sea.icon + ' ' + esc(sea.year + ' ' + sea.label) + '</p>' : '') + '<div data-a="flip" id="bigflip">' + C.flip(def, own, side || (view === 'zukan' ? ZK.side : 'front'), { zoom: z, player: true }) + '</div><div class="row cdrow" style="justify-content:center;margin-top:14px">' + C.lyricBtn(def) + '<button class="btn" data-a="flipBtn">裏返す</button><button class="btn" data-a="close2">✕ とじる</button></div>' + C.lyricNote(def) + (S.has(id) ? '' : '<p class="cap">まだ持っていない札です。' + seaNote + '</p>') + '<p class="cap" style="margin-top:8px">表＝ゲームで使う面／裏＝曲を紹介する面（本物のジャケットと試聴は Apple Music のプレーヤーが出します）</p>';
    }
    if (S.data.seenNew[id]) { delete S.data.seenNew[id]; S.save(); }
    ov2.className = 'ov'; ov2.innerHTML = h; ov2.hidden = false; ov2.scrollTop = 0;
    // 大きく開いた札の「言葉の札」（年・称号など）は、押すとその絆だけの一覧が開く（12/05 夜 内田さん）。小さい札では付けない（札を押す動きとぶつかるため）
    var bfw = ov2.querySelectorAll('#bigflip .card:not(.bkf) .words span');
    for (var q = 0; q < bfw.length; q++) { bfw[q].setAttribute('data-a', 'bondOf'); bfw[q].setAttribute('data-v', id + '|' + bfw[q].textContent); bfw[q].classList.add('tapw'); }
    // 裏の赤い枠の言葉（作詞・作曲・タイアップなど、曲を紹介する言葉）も押せるようにする（12/06 昼 内田さん「井上陽水・赤玉パンチの赤枠を押しても反応しない。エラーだと思う」）
    //   → 押すと、同じ言葉が付いた札の一覧が開く（絆とは別。絆にならない事も書く）
    var btg = ov2.querySelectorAll('#bigflip .card.bkf .ctags span');
    for (q = 0; q < btg.length; q++) { btg[q].setAttribute('data-a', 'bondOf'); btg[q].setAttribute('data-v', id + '|tag:' + btg[q].textContent); btg[q].classList.add('tapw'); }
    // 裏の歌手名・年も押せるようにする（同じ歌手・同じ年の絆を裏からも見られる）
    var bta = ov2.querySelector('#bigflip .card.bkf .cta'), byr = ov2.querySelector('#bigflip .card.bkf .cyr');
    if (bta) { bta.setAttribute('data-a', 'bondOf'); bta.setAttribute('data-v', id + '|*'); bta.classList.add('tapw'); }
    if (byr && defOf(id).year) { byr.setAttribute('data-a', 'bondOf'); byr.setAttribute('data-v', id + '|' + defOf(id).year + '年'); byr.classList.add('tapw'); }
    var rowE = ov2.querySelector('#bigflip + .row');
    if (rowE) rowE.insertAdjacentHTML('afterend', '<div class="row bofr" style="justify-content:center;margin-top:8px"><button class="btn sm" data-a="bondOf" data-v="' + id + '|*">🔗 この札の絆を見る</button><button class="btn sm" data-a="cardGuide">❓ カードの見方</button></div>' + (R.skill.on && rowE.parentNode.querySelector('#bigflip') ? skillInfoHtml(def, S.has(id) ? S.stack(id) : 0) : ''));
  }
  // 今週の新カードの窓（12/10 内田さん「押すと3枚がバーンと出る → 1枚押すと裏の情報（説明・Apple Music など）が見られる」）
  //   札は表（ゲームの面）で、裏返りながら1枚ずつ飛び出す。押すと、持っていなくても裏が開く（ACT.wkCard）
  function showWeekly() {
    var w = WK[0]; if (!w) return;
    var defs = w.ids.map(defOf).filter(Boolean); if (!defs.length) return;
    var cur = defs.some(wkOn), vw = Math.min(window.innerWidth, 1060), bk = WKV.side === 'back';
    // 12/10 夜 内田さん: 開いた時に、スクロールしなくても「今だけ」の箱と3枚が見えるように（札の大きさは、横幅と、箱の下に残る高さで決める）
    var ph = vw < 520, gap = ph ? 6 : 14;
    var z = Math.max(0.3, Math.min(1, (vw - (ph ? 44 : 64) - 2 * gap) / 3 / 266, (window.innerHeight - (ph ? 330 : 430)) / 374));
    var sets = [], md = w.added.slice(5).replace(/^0/, '').replace('-0', '/').replace('-', '/');
    defs.forEach(function (d) { if (sets.indexOf(d.set) < 0) sets.push(d.set); });
    var pn = sets.map(function (s) { var p = PACKS.filter(function (x) { return x.id === s; })[0]; return p ? p.name : s; });
    var h = '<button class="x" data-a="close2">✕</button><div class="wkm"><i class="wkrays"></i>' +
      '<h2 class="wkt wkt2"><b>NEW</b><span>' + (cur ? '今週の新カード' : '最近の新カード') + '</span></h2>' +
      '<p class="wks"><span class="wkev">毎週木曜に新カード追加</span><span class="wkd"><i>追加した日</i> <b>' + md + '</b></span></p>' +
      wkNowBox(w, defs) +      // 12/10 夜 内田さん「今週は毎日パックを開けたくなるように」→ 大きい「今だけ」の箱
      '<div class="row wkfr"><button class="btn sm pri wkflip" data-a="wkSide">' + (bk ? 'ぜんぶ表にする' : 'ぜんぶ裏にする') + '</button></div>' +
      '<div class="wkr" style="gap:' + gap + 'px">' + defs.map(function (d, k) {
        var own = { stack: Math.max(0, S.stack(d.id)), first: ownOf(d.id).first }, why = wkWhy(w, d.id);
        return '<div class="wki" style="width:' + Math.round(262 * z + 4) + 'px;animation-delay:' + (0.12 + k * 0.26).toFixed(2) + 's"><div class="wkc" data-a="wkCard" data-v="' + d.id + '"><div class="two' + (bk ? ' bk' : '') + '">' +
          (C.front(d, own, { pile: false }) + C.back(d, own, { player: true, lazy: true })).replace(/class="card /g, 'style="zoom:' + z.toFixed(3) + '" class="card ') + '</div></div>' +
          (why ? '<p class="wkwhy">' + esc(why) + '</p>' : '') + wkOdds(w, d) +
          '<p class="wkh">' + (S.has(d.id) ? '<b>✓ 持っている</b>' : '<span>まだ持っていない</span>') + '</p></div>';
      }).join('') + '</div>' +
      (w.weekNote ? '<p class="wkwn">' + esc(w.weekNote) + '</p>' : '') +      // 週のひとこと（12/10 夜: 札の下へ）
      '<p class="wkn2">カードを押すと、裏（曲の説明・Apple Music）が見られます</p>' +
      wkFine(w, defs) +
      '<p class="wkp2"><i>出るパック</i> ' + pn.map(function (n) { return '<b>' + esc(n) + '</b>'; }).join('') + '</p>' +
      '<div class="row" style="justify-content:center;margin-top:10px"><button class="btn pri" data-a="wkGo" data-v="' + sets[0] + '">出るパックを選ぶ</button><button class="btn" data-a="close2">✕ とじる</button></div></div>';
    ov2.className = 'ov wkov'; ov2.innerHTML = h; ov2.hidden = false; ov2.scrollTop = 0;
    lazyAmp(ov2);
    Snd.play('flip');      // 12/10 内田さん「パックを引いたと勘違いした」→ 当たりの音（rare）は鳴らさない。窓を開く音だけ
  }
  // 札の下の1行: 「12/24からは出にくくなります（2020年代パックで約1.1%）」（rules.js の確率から計算。12/10 夜 内田さん「分かりにくい」→ 言い方を変えた）
  function wkOdds(w, d) {
    var on = wkOn(d), pn = packShort(d.set);
    return '<p class="wkodd' + (on ? '' : ' now') + '"><b>' + (on ? seaMD(wkAddDay(w.added, 14)) + 'からは出にくくなります' : 'いまは ふつうの確率') + '</b><span>（' + pn + 'パックで' + pctTxt(normPct(d, d.set)) + '）</span></p>';
  }
  function packShort(id) { var p = PACKS.filter(function (x) { return x.id === id; })[0]; return p ? p.short : id; }
  // 大きい「今だけ」の箱（12/10 夜 内田さん）: 期間中＝「⏰ 今だけ！12/23まで」「どのパックからも」「1パックに20%で出る」「あと14日」。期間の後＝小さい1行
  function wkNowBox(w, defs) {
    var end = wkAddDay(w.added, 13), today = wkDay(wkNow()), on = today <= end && today >= w.added;
    var names = []; defs.forEach(function (d) { var n = packShort(d.set); if (names.indexOf(n) < 0) names.push(n); });
    if (!on) return '<div class="wknow off"><p>いまは ふつうの確率です（' + names.join('・') + 'のパックとミックスだけ）</p></div>';
    var left = Math.round((Date.parse(end + 'T00:00:00Z') - Date.parse(today + 'T00:00:00Z')) / 864e5) + 1;
    return '<div class="wknow" data-a="wkGo" data-v="' + defs[0].set + '"><i class="wknr"></i>' +
      '<p class="wn1">⏰ 今だけ！' + seaMD(end) + 'まで</p>' +
      '<p class="wn2">どのパックからも</p><p class="wn3">1パックに' + wkTot() + '%で出る</p>' +
      '<p class="wn4"><em>' + leftTxt(left) + '</em><small>SR ' + R.wkPull.SR + '%・SSR ' + R.wkPull.SSR + '%・SSSR ' + R.wkPull.SSSR + '%</small></p></div>';
  }
  // いちばん下の小さい注意書き: ミックスの確率・無いレア度の時・ずっと使える
  function wkFine(w, defs) {
    var ps = defs.map(function (d) { return normPct(d, 'mix'); }), lo = Math.min.apply(null, ps), hi = Math.max.apply(null, ps);
    var mx = pctTxt(lo).replace('約', '') === pctTxt(hi).replace('約', '') ? pctTxt(lo) : pctTxt(lo) + '〜' + pctTxt(hi).replace('約', '');
    return '<p class="wkfine">' + seaMD(wkAddDay(w.added, 14)) + 'からのミックスでは1枚' + mx + '。その週に無いレア度の時は、1つ下の札。持っている札はずっと使えます。</p>';
  }
  var WKV = { side: 'front' }, SEAV = { side: 'front' };      // 窓の「ぜんぶ裏にする」の向き（開き直しても覚えている）
  // 窓の中の札をまとめて裏返す（パックのまとめの面の「ぜんぶ裏にする」と同じ形: 表と裏を重ねて置き、.bk で入れ替える）
  function flipAll(stt, sel, btnSel) {
    stt.side = stt.side === 'back' ? 'front' : 'back';
    var tw = ov2.querySelectorAll(sel), b = ov2.querySelector(btnSel);
    for (var i = 0; i < tw.length; i++) tw[i].classList.toggle('bk', stt.side === 'back');
    if (b) b.textContent = stt.side === 'back' ? 'ぜんぶ表にする' : 'ぜんぶ裏にする';
  }
  // 季節の限定カードの窓（パックの面の帯・左の欄・図鑑から）。ぜんぶの限定カードを見せる（持っていなくても表は見える＝集めたくなるように）
  function showSeason(id) {
    var s = seaById(id) || seaCur() || SEAS[0]; if (!s) return;
    var defs = seaDefs(s), st = seaState(s), bk = SEAV.side === 'back', vw = Math.min(window.innerWidth, 1060);
    var cols = vw >= 900 ? 6 : (vw >= 520 ? 4 : 3), z = Math.max(0.28, Math.min(0.62, (vw - 36 - (cols - 1) * 8) / cols / 262));
    var h = '<button class="x" data-a="close2">✕</button><div class="wkm seam2 sea-' + s.kind + '">' + snowHtml(40, s.kind) +
      '<h2 class="wkt seat"><b>' + s.icon + '</b><span>' + esc(s.year + ' ' + s.label) + 'カード</span></h2>' +
      '<p class="wks"><span class="wkev">' + (st === 'on' ? '出現中（' + seaMD(s.end) + 'まで）' : (st === 'before' ? seaMD(s.start) + 'から出現' : 'この季節は終わりました')) + '</span>' + (st === 'on' ? '<span class="wkd"><b>' + seaLeftTxt(s) + '</b></span>' : '') + '</p>' +
      '<p class="seacnt">' + esc(s.short) + ' <b>' + S.countOf(s.ids) + '</b>／' + defs.length + '</p>' +
      '<ul class="seanote"><li>元の札より人気が少し高い特別仕様（重さは同じ）</li><li>同じステージに2枚出すと、絆<b>「' + esc(s.bond) + '」</b></li><li>' + (st === 'after' ? '期間中だけパックから出ました。持っている札はずっと使えます' : '期間中は、どのパックでも約3パックに1回、3枚目が限定カードに。期間がすぎると出なくなります（持っている札はずっと使えます）') + '</li></ul>' +
      '<div class="row" style="justify-content:center;margin:0 0 10px"><button class="btn sm pri seaflip" data-a="seaSide">' + (bk ? 'ぜんぶ表にする' : 'ぜんぶ裏にする') + '</button></div>' +
      '<div class="sear" style="grid-template-columns:repeat(' + cols + ',auto)">' + defs.map(function (d) {
        var own = { stack: Math.max(0, S.stack(d.id)), first: ownOf(d.id).first };
        return '<div class="seai' + (S.has(d.id) ? ' got' : '') + '"><div class="wkc" data-a="seaCard" data-v="' + d.id + '"><div class="two' + (bk ? ' bk' : '') + '">' +
          (C.front(d, own, { pile: false }) + C.back(d, own, { player: true, lazy: true })).replace(/class="card /g, 'style="zoom:' + z.toFixed(3) + '" class="card ') + '</div></div>' +
          '<p class="wkh">' + (S.has(d.id) ? '<b>✓ 持っている</b>' : '<span>まだ持っていない</span>') + '</p></div>';
      }).join('') + '</div>' +
      '<p class="wkn2">カードを押すと、裏（曲の説明・Apple Music）が見られます</p>' +
      '<div class="row" style="justify-content:center;margin-top:10px">' + (st === 'on' ? '<button class="btn pri" data-a="seaGo">パックを開けに行く</button>' : '') + '<button class="btn" data-a="close2">✕ とじる</button></div></div>';
    ov2.className = 'ov wkov seaov'; ov2.innerHTML = h; ov2.hidden = false; ov2.scrollTop = 0;
    lazyAmp(ov2);
    Snd.play('flip');
  }
  // 1つの絆だけの一覧（大きく開いた札の、言葉の札を押した時）。key = 言葉そのもの／'*' = その札の絆ぜんぶ
  function showBondOf(v) {
    var ix = v.indexOf('|'), id = v.slice(0, ix), key = v.slice(ix + 1), def = defOf(id), B2 = R.bond; if (!def) return;
    var sec = function (title, pts, list, note) {
      var o = list.filter(function (c) { return S.has(c.id); }).length;
      return '<div class="bo1"><h4>' + title + '<em class="bp">2枚で <i>人気+' + pts[0] + '</i>・3枚で <i>+' + pts[1] + '</i></em></h4>' + (note ? '<p class="mu">' + note + '</p>' : '') +
        '<p class="bs">' + list.map(function (c) { return '<span class="' + (S.has(c.id) ? 'has' : 'no') + (c.id === id ? ' me' : '') + '" data-a="card" data-v="' + c.id + '">' + (S.has(c.id) ? '● ' : '○ ') + esc(c.title) + '<small>' + esc(c.artist) + '</small></span>'; }).join('') + '</p><p class="btot">持っている ' + o + ' 枚／合計 ' + list.length + ' 枚</p></div>';
    };
    var parts = [], act = E.act(def);
    var doArtist = function () { parts.push(sec('同じ歌手「' + esc(act) + '」', [B2.artist2, B2.artist3], CARDS.filter(function (c) { return !c.fabas && E.act(c) === act; }), 'グループの仲間のソロ曲も、同じ歌手に数えます。')); };
    var doYear = function () { if (def.year) parts.push(sec('同じ年「' + def.year + '年」', [B2.year2, B2.year3], CARDS.filter(function (c) { return String(c.year) === String(def.year); }))); };
    var doWord = function (w) { parts.push(sec('称号「' + esc(R.bondWords[w]) + '」', [B2.word2, B2.word3], ALLC.filter(function (c) { return c.words.indexOf(w) >= 0; }))); };
    // 裏の言葉が、この札の表の言葉（絆・お題）と同じ意味なら、表と同じ一覧を開く（12/06 昼 内田さん「表でも絆を確認できるし、裏でもその絆があるなら、その絆が見えないとまずい。マニアックな人は裏で組み合わせを考える」）
    //   例: 裏「グラミー受賞」→ 表「グラミー」の絆／裏「ダブルミリオン」→「ミリオン」の絆／裏「ドラマ主題歌」→「主題歌」の札／裏「1985年」→ 同じ年の絆
    //   表にその言葉が無い札は、ゲームでも絆にならないので、つなげない（裏の言葉だけの一覧のまま）
    var viaTag = '';
    if (key.indexOf('tag:') === 0) {
      var tg0 = key.slice(4), hit = def.words.filter(function (w) { return tg0 === w || tg0.indexOf(w) >= 0; });
      hit.sort(function (a, b) { return (R.bondWords[b] ? 1 : 0) - (R.bondWords[a] ? 1 : 0) || b.length - a.length; });      // 絆になる言葉を先に・長い言葉を先に
      if (def.year && tg0 === def.year + '年') { viaTag = tg0; key = tg0; }
      else if (hit.length) { viaTag = tg0; key = hit[0]; }
    }
    if (viaTag) parts.push('<p class="mu bvia">裏の「<b>' + esc(viaTag) + '</b>」は、表の「<b>' + esc(key) + '</b>」と同じです。</p>');
    if (key.indexOf('tag:') === 0) {      // 裏の紹介の言葉: 同じ言葉が付いた札を並べる
      var tg = key.slice(4), tl = CARDS.filter(function (c) { return (c.tags || []).indexOf(tg) >= 0; }), to = tl.filter(function (c) { return S.has(c.id); }).length;
      parts.push('<div class="bo1"><h4>「' + esc(tg) + '」の札</h4><p class="mu">曲を紹介する言葉です。<b>絆（人気+）にはなりません</b>が、同じ言葉の付いた札を集めて楽しめます。</p>' +
        '<p class="bs">' + tl.map(function (c) { return '<span class="' + (S.has(c.id) ? 'has' : 'no') + (c.id === id ? ' me' : '') + '" data-a="card" data-v="' + c.id + '">' + (S.has(c.id) ? '● ' : '○ ') + esc(c.title) + '<small>' + esc(c.artist) + '</small></span>'; }).join('') + '</p><p class="btot">持っている ' + to + ' 枚／合計 ' + tl.length + ' 枚</p></div>');
    }
    else if (key === '*') { doArtist(); doYear(); def.words.forEach(function (w) { if (R.bondWords[w]) doWord(w); }); }
    else if (/^\d{4}年$/.test(key)) doYear();
    else if (R.bondWords[key]) doWord(key);
    else {      // 絆にならない言葉（主題歌・紅白など、お題で効く言葉）も、同じ言葉の札を並べる（12/06 昼 内田さん「表も裏も反応しないと、お題に合うカードを探す時に大変」）
      var wl = ALLC.filter(function (c) { return c.words.indexOf(key) >= 0; }), wo = wl.filter(function (c) { return S.has(c.id); }).length;
      parts.push('<div class="bo1"><h4>「' + esc(key) + '」の札</h4><p class="mu">この言葉は<b>絆にはなりません</b>。ステージの<b>お題</b>で効く言葉です（お題が「' + esc(key) + '」のステージに出すと、点数が上がります）。</p>' +
        '<p class="bs">' + wl.map(function (c) { return '<span class="' + (S.has(c.id) ? 'has' : 'no') + (c.id === id ? ' me' : '') + '" data-a="card" data-v="' + c.id + '">' + (S.has(c.id) ? '● ' : '○ ') + esc(c.title) + '<small>' + esc(c.artist) + '</small></span>'; }).join('') + '</p><p class="btot">持っている ' + wo + ' 枚／合計 ' + wl.length + ' 枚</p></div>');
    }
    ov2.className = 'ov';
    var lst = key.indexOf('tag:') === 0 || (key !== '*' && !/^\d{4}年$/.test(key) && !R.bondWords[key]);      // 絆ではなく「同じ言葉の札」の一覧の時
    // 右上の ✕ は付けない（12/06 昼 内田さん「✕ を押すと、カードではなく前の面（負けた画面）まで戻ってしまう。下まで見ない人は ✕ を押すので、消して」）→ 戻るのは下の「← カードに戻る」
    ov2.innerHTML = '<div class="bd bnd bof"><h3 style="font-size:20px;margin-top:0">「' + esc(def.title) + (lst ? '」と同じ言葉の札</h3>' : '」の絆</h3>') +
      '<p class="bex1"' + (lst ? ' hidden' : '') + '><b class="pl">「人気+2」の意味</b>：同じステージに一緒に出すと、そのステージの自分の点数に2点が足されます。● は持っている札。札の名前を押すと、その札が開きます。</p>' +
      parts.join('') + '<div class="row" style="justify-content:center;margin-top:14px"><button class="btn" data-a="cardBack" data-v="' + id + '">← カードに戻る</button><button class="btn" data-a="bondList">絆の一覧（ぜんぶ）</button><button class="btn" data-a="close2">✕ とじる</button></div></div>';
    ov2.hidden = false; ov2.scrollTop = 0;
  }
  // カードの見方（家電の説明書のように、カード2枚に番号を付けて説明する。12/05 夜 内田さん）
  function showCardGuide() {
    var pick = function (box, rar) { var L = CARDS.filter(function (c) { return c.box === box && c.rar === rar && c.trait && c.words.length >= 3 && !c.fabas; }); return L[0] || CARDS[0]; };
    var a = pick('cassette', 'SR'), b = pick('cd', 'SSR'), z = Math.min(1.12, (Math.min(W(), 980) - 70) / (W() >= 760 ? 560 : 270));
    var one = function (def, name) { return '<div class="cg1"><p class="cgn">' + name + '</p><div class="cgw" style="zoom:' + z.toFixed(3) + '">' + C.front(def, { stack: 1 }, { pile: false }) + '</div></div>'; };
    var L = [['.wt', '重さ', 'デッキは5枚で、重さの合計が ' + R.cap + ' まで。強い札ほど重い。'], ['.pp', '人気（いちばん大事な数字）', '札の強さ。ステージに出した札の人気の合計が、そのステージの点数になります。'],
      ['.ty', '印', 'ハート・しずく・メガホン・炎の4つ。同じターンに同じステージでぶつかると、強い印の側が人気+' + R.clash + '。'], ['.plus', '+1 の印', '重ね・推し・昭和で、人気が上がっている分。'],
      ['.art', '絵（曲名と歌手名）', 'カセット・CD・レコードなど、その時代の入れ物の絵。'], ['.words', '言葉の札', '年や称号。同じ言葉の札を一緒に出すと「絆」。札を大きく開いて、ここを押すと、その絆の札が見られます。'],
      ['.ab', '特性', 'その札だけの力（例：1ターン目に出すと人気+3）。'], ['.band .rr', 'レア度', 'N・R・SR・SSR・SSSR の5つ。右ほどめずらしく、強い。'], ['.stk', '重ね', '同じ札がまた出ると重なって、少し強くなる（3回まで）。']];
    ov2.className = 'ov';
    ov2.innerHTML = '<button class="x" data-a="close2">✕</button><div class="bd cgd"><h3 style="font-size:22px;margin-top:0">カードの見方</h3><div class="cgs">' + one(a, 'カセットの札') + one(b, 'CD の札') + '</div>' +
      '<ol class="cgl">' + L.map(function (x, k) { return '<li><i>' + (k + 1) + '</i><div><b>' + x[1] + '</b><span>' + x[2] + '</span></div></li>'; }).join('') + '</ol>' +
      '<p class="mu" style="font-size:15.5px;margin:10px 0 0">レコード・携帯の札も、見方は同じです。札を押すと裏返って、その曲を少し聴けます。</p><button class="btn wide" data-a="close2" style="margin-top:14px">✕ とじる</button></div>';
    ov2.hidden = false; ov2.scrollTop = 0;
    // 番号の丸を、本物の札のその場所に置く（札の大きさが変わっても、ずれないように測って置く）
    var ws = ov2.querySelectorAll('.cgw');
    for (var i = 0; i < ws.length; i++) {
      var wr = ws[i].getBoundingClientRect(), zz = wr.width / ws[i].offsetWidth || 1;
      L.forEach(function (x, k) {
        var e = ws[i].querySelector(x[0]); if (!e || !e.getBoundingClientRect().width) return;
        var r = e.getBoundingClientRect(), m = document.createElement('b'); m.className = 'cgm'; m.textContent = k + 1;
        m.style.left = ((r.left - wr.left) / zz - 9) + 'px'; m.style.top = ((r.top - wr.top) / zz - 9 + (x[0] === '.art' ? r.height / zz * 0.42 : 0)) + 'px'; ws[i].appendChild(m);      // 絵の番号は、重さの丸と重ならないよう、絵の左のまん中あたりに置く
      });
    }
  }
  function openMV(yt) {
    // 手元のファイルを直接開いている時は埋め込みが動かないので、YouTube を別のタブで開く
    if (location.protocol === 'file:') { window.open('https://www.youtube.com/watch?v=' + yt, '_blank', 'noopener'); return; }
    var w = Math.min(W() - 16, 560), hgt = Math.max(200, Math.round(w * 9 / 16));
    ov2.innerHTML = '<button class="x" data-a="close2">✕</button><iframe width="' + w + '" height="' + hgt + '" src="https://www.youtube-nocookie.com/embed/' + yt + '?autoplay=1&rel=0" title="YouTube" frameborder="0" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>';
    ov2.hidden = false;
  }

  // ================= デッキ =================
  // おまかせの「おすすめ」の一覧。押すたびに次へ進む。持っている札が変わったら作り直す
  var REC = { key: '', list: [], ix: -1, label: '' };
  function buildRecs() {
    var owned = S.ownedList(), seen = {}, list = [];
    var add = function (name, deck) {
      var k = deck.cards.map(function (c) { return c.def.id; }).sort().join();
      if (seen[k]) return; seen[k] = 1; list.push({ name: name, deck: deck, power: E.deckPower(deck) });
    };
    var kp = stayIds();
    if (kp.length) {      // 固定した札がある時: それを入れたまま、残りの枠だけ選ぶ
      var kc = kp.map(function (id) { return { def: defOf(id), stack: S.stack(id) }; });
      AI.keepDecks(owned, kc, 6).forEach(function (r, i) {
        add(i ? '推し・固定の札は入れたまま、ちがう札で組んだ形' : '推し・固定の ' + kp.length + ' 枚を入れた、いちばん強い組み合わせ', r.deck);
      });
      return list;
    }
    var th = AI.themeDecks(owned), best = AI.autoDeck(owned);
    if (th.length && th[0].power > E.deckPower(best)) add('いちばん強い組み合わせ（絆 ' + th[0].name + '）', th[0].deck); else add('いちばん強い組み合わせ', best);
    th.slice(0, 5).forEach(function (t) { add('絆 ' + t.name + ' でそろえた形', t.deck); });
    th.filter(function (t) { return t.name.indexOf('称号') === 0; }).slice(0, 3).forEach(function (t) { add('絆 ' + t.name + ' でそろえた形（世代をまたぐ）', t.deck); });
    for (var i = 0; i < 4; i++) { var d = AI.randomDeck(owned, ''); if (d) add('ちがう札で組んだ形', d); }
    return list;
  }
  function nextRec() {
    var owned = S.ownedList(); if (owned.length < R.deckSize) return false;
    var key = owned.map(function (c) { return c.def.id + c.stack; }).join() + '|' + stayIds().join() + '|' + (S.data.deck.oshi || '');
    if (REC.key !== key) { REC.key = key; REC.list = buildRecs(); REC.ix = -1; }
    if (!REC.list.length) return 'heavy';        // 固定した札が重くて、5枚にできない
    REC.ix = (REC.ix + 1) % REC.list.length;
    var r = REC.list[REC.ix], oldO = S.data.deck.oshi, oi = -1;
    r.deck.cards.forEach(function (c, i) { if (c.def.id === oldO) oi = i; });   // 推しの札は、推しのまま残す
    S.setDeck(oi >= 0 ? { cards: r.deck.cards, oshi: oi } : r.deck);
    REC.label = 'おすすめ ' + (REC.ix + 1) + '／' + REC.list.length + '：' + esc(r.name) + '（総合力 ' + r.power + '）';
    return true;
  }
  // おまかせで入れたままにする札 = 固定した札 ＋ 推しの札（合わせて4枚まで）
  function stayIds() {
    var k = S.keep().slice(), o = S.data.deck.oshi;
    if (o && deckIds().indexOf(o) >= 0 && k.indexOf(o) < 0 && k.length < R.deckSize - 1) k.unshift(o);
    return k;
  }
  function deckIds() { return S.data.deck.ids.filter(function (id) { return S.has(id); }); }
  function autoDeck() {
    var owned = S.ownedList(); if (owned.length < R.deckSize) return false;
    // いちばん強い組み合わせ。絆でそろえたデッキの方が強い時は、そちらを使う
    var best = AI.autoDeck(owned), th = AI.themeDecks(owned);
    if (th.length && th[0].power > E.deckPower(best)) best = th[0].deck;
    S.setDeck(best); return true;
  }
  // 早見（記号で一目で分かる形）。デッキの面のいちばん上に置く（12/04 内田さん「下ではダメ・上で見えないと」）
  function quickRef() {
    var k = C.kindIcon, ar = '<i class="ar">▶</i>';
    return '<div class="pn qk"><div class="qr"><b class="ql">印</b><span class="qc">' + k('heart') + ar + k('drop') + ar + k('mega') + ar + k('flame') + ar + k('heart') + '</span><small>矢印の先の印に強い（同じターン・同じステージでぶつかると人気+' + R.clash + '）</small><button class="btn sm" data-a="kindHelp">図で見る</button></div>' +
      '<div class="qr"><b class="ql">重さ</b><span class="qw">' + ORDER.map(function (r) { return '<span><i>' + R.weight[r] + '</i>' + r + '</span>'; }).join('') + '</span><small>札の左上の数字。5枚で ' + R.cap + ' まで</small><button class="btn sm pri blb" data-a="bondList">🔗 絆の一覧（ぜんぶ見る）</button></div></div>';
  }
  // 絆の一覧（下のナビの「絆」・デッキの面のボタンから開く）。決まりの表 ＋ 絆になる札の組（持っている札に印）
  function showBonds() {
    var B2 = R.bond, gA = {}, gY = {};
    CARDS.forEach(function (c) { (gA[E.act(c)] = gA[E.act(c)] || []).push(c); if (c.year) (gY[c.year] = gY[c.year] || []).push(c); });
    var own = function (l) { return l.filter(function (c) { return S.has(c.id); }).length; };
    var rowsA = Object.keys(gA).filter(function (a) { return gA[a].length >= 2; }).sort(function (a, b) { return own(gA[b]) - own(gA[a]) || gA[b].length - gA[a].length; });
    var rowsY = Object.keys(gY).filter(function (y) { return gY[y].length >= 2; }).sort();
    // 12/05 夜 内田さん: 行の名前の後ろに点数を付ける（2枚で人気+◯・3枚で+◯）。「◯／37枚」は行からなくし、開いた中の右下に「合計◯枚」
    var PT = { word: [B2.word2, B2.word3], artist: [B2.artist2, B2.artist3], year: [B2.year2, B2.year3] };
    var line = function (name, l, kind) {
      var o = own(l), pt = PT[kind || 'word'];
      return '<details class="bl' + (o >= 2 ? ' ok' : '') + '"><summary class="bh"><b>' + esc(name) + '</b><em class="bp">2枚で <i>人気+' + pt[0] + '</i>・3枚で <i>+' + pt[1] + '</i></em><span>' + (o >= 2 ? '絆ができます' : (o === 1 ? 'あと1枚で絆' : 'まだ持っていない')) + '</span></summary><p class="bs">' +
        l.map(function (c) { return '<span class="' + (S.has(c.id) ? 'has' : 'no') + '" data-a="card" data-v="' + c.id + '">' + (S.has(c.id) ? '● ' : '○ ') + esc(c.title) + '</span>'; }).join('') + '</p><p class="btot">持っている ' + o + ' 枚／合計 ' + l.length + ' 枚</p></details>';
    };
    ov2.className = 'ov';
    ov2.innerHTML = '<button class="x" data-a="close2">✕</button><div class="bd bnd"><h3 style="font-size:20px;margin-top:0">絆の一覧</h3>' +
      '<div class="bex"><p><b>絆</b>＝同じ歌手・同じ年・同じ称号の札を、<b>同じステージに2枚より多く出す</b>とできます。</p>' +
      '<p><b class="pl">「人気+2」の意味</b>：そのステージの<b>自分の点数に、2点が足される</b>ということです。3枚そろうと、もっと足されます。ステージは点数の多い方が取るので、絆があると勝ちやすくなります。</p>' +
      '<p>下の行を押すと、その絆になる札の名前が開きます（● は持っている札）。</p></div>' +
      '<details class="sec"><summary>そのほかの絆と、点の表を見る（5枚ぜんぶ同じ歌手 など）</summary><table class="rt"><tr><th>そろえ方（同じステージに出す）</th><th>人気</th></tr>' +
      '<tr><td>同じ歌手の札 2枚</td><td>+' + B2.artist2 + '</td></tr><tr><td>同じ歌手の札 3枚（ワンマンライブ）</td><td>+' + B2.artist3 + '</td></tr>' +
      '<tr><td>デッキの5枚ぜんぶ同じ歌手（推しの5枚）<br><small class="mu">グループの仲間のソロ曲も、同じ歌手に数えます</small></td><td>出したステージぜんぶに +' + B2.artist5 + '</td></tr>' +
      '<tr><td>同じ年の札 2枚</td><td>+' + B2.year2 + '</td></tr><tr><td>同じ年の札 3枚（同期）</td><td>+' + B2.year3 + '</td></tr>' +
      '<tr><td>同じ称号の札 2枚（レコード大賞・ミリオンセラーなど）</td><td>+' + B2.word2 + '</td></tr><tr><td>同じ称号の札 3枚</td><td>+' + B2.word3 + '</td></tr>' +
      '<tr><td>デッキの5枚ぜんぶ同じ年（ベストヒット）</td><td>出したステージぜんぶに +' + B2.year5 + '</td></tr>' +
      '<tr><td>Fabas の札がデッキに3枚（嘘から出たまこと）</td><td>Fabas を出したステージに +' + B2.fabas3 + '</td></tr></table>' +
      '<p class="mu" style="margin:6px 0 0">Fabas の札は「同じ歌手」の絆には数えません。Fabas だけの絆「嘘から出たまこと」が付きます。</p>' +
      '<p class="mu" style="margin:8px 0 0">お題が「きずなの広場」のステージでは、絆の点が' + R.fx.bond2x + '倍になります。</p></details>' +
      '<h3 style="margin-top:18px">称号（世代をまたいでそろう・' + Object.keys(R.bondWords).length + '種）</h3>' + Object.keys(R.bondWords).map(function (w) { return line(R.bondWords[w], ALLC.filter(function (c) { return c.words.indexOf(w) >= 0; }), 'word'); }).join('') +
      '<details class="sec"><summary>同じ歌手（' + rowsA.length + '組のうち、絆ができる ' + rowsA.filter(function (a) { return own(gA[a]) >= 2; }).length + '組）</summary>' + rowsA.map(function (a) { return line(a, gA[a], 'artist'); }).join('') + '</details>' +
      '<details class="sec"><summary>同じ年（' + rowsY.length + '組のうち、絆ができる ' + rowsY.filter(function (y) { return own(gY[y]) >= 2; }).length + '組）</summary>' + rowsY.map(function (y) { return line(y + '年', gY[y], 'year'); }).join('') + '</details>' +
      '<button class="btn wide" data-a="close2" style="margin-top:14px">✕ とじる</button></div>';
    ov2.hidden = false; ov2.scrollTop = 0;
  }
  // デッキの面の札（縦長）。小さい札では足りない情報（歌手・言葉・年・特性の中身）をぜんぶ載せる（12/04 内田さん）
  // 留守番の置き場の時だけ、推し以外の札に「隠す」を出す（hid = true 隠している／false 表／null 出さない）
  function awayNote() {
    if ((S.data.deckNo || 0) !== AWAY) return '';
    return '<p class="awn">🏠 ここに組んだデッキが、ほかの人の対戦相手として置かれます（留守番デッキ）' + (slotOk(AWAY) ? '' : '<b>5枚そろうまでは、いちばん強いデッキを置いています</b>') +
      '<small>🙈 ほかの人には、推しと2枚が見えて、2枚は「？」に見えます。札の下の「隠す」を押すと、隠す札が入れかわります（推しは隠せません）</small></p>';
  }
  function deckTile(c, isO, isK, slack, hid) {
    var d = c.def, t = C.traitText(d, c.stack), lv = ORDER.indexOf(d.rar), pop = E.popOf(d, c.stack) + (isO ? slack * R.oshiPerSlack : 0), tw = '';
    if (lv >= 3) [[8, 6], [92, 14], [5, 46], [95, 58], [10, 90], [88, 94], [50, 3]].forEach(function (q, x) { tw += '<i class="tw" style="left:' + q[0] + '%;top:' + q[1] + '%;animation-delay:-' + (x * 0.41).toFixed(2) + 's"></i>'; });
    return '<div class="slot dc r-' + d.rar.toLowerCase() + '" data-a="slot" data-v="' + d.id + '">' + wkBadge(d) + (isO ? '<span class="ob">推し</span>' : '') + (c.stack ? '<span class="sb">重ね' + c.stack + '</span>' : '') + (isK ? '<span class="kp">固定</span>' : '') +
      '<div class="di"><div class="dt"><span class="wt">' + R.weight[d.rar] + '</span><span class="rr">' + d.rar + '</span><span class="pp' + (pop > R.pop[d.rar] ? ' up' : '') + '">' + pop + '</span>' + C.kindIcon(d.kind) + '</div>' +
      '<div class="da">' + C.miniArt(d, c.stack) + '</div><p class="tt">' + esc(d.title) + '</p><p class="ta">' + esc(d.artist) + '</p>' +
      '<p class="tg2">' + (d.year && (d.words || []).indexOf(d.year + '年') < 0 ? '<span>' + d.year + '年</span>' : '') + (d.words || []).map(function (w) { return '<span>' + esc(w) + '</span>'; }).join('') + '</p>' +
      (t.name ? '<div class="tr"><b>' + (t.oh ? '★ ' : '') + esc(t.name) + '</b><span>' + t.text + '</span></div>' : '') + '</div>' + tw +
      (hid === null || hid === undefined || isO ? '' : '<button class="hdb' + (hid ? ' on' : '') + '" data-a="hideTog" data-v="' + d.id + '">' + (hid ? '🙈 隠し中' : '隠す') + '</button>') + '</div>';
  }
  // デッキの5枚の裏（ジャケットと試聴・曲の紹介）を、いちどに並べて見せる
  function showDeckBacks() {
    var deck = S.deck(), n = deck.cards.length; if (!n) return;
    var vw = window.innerWidth - 24, vh = window.innerHeight - 150, GAP = 12, best = null;
    [5, 3, 2].forEach(function (cols) {
      var rows = Math.ceil(n / cols), z1 = Math.min((vw - (cols - 1) * GAP) / cols / 260, (vh - rows * 12) / rows / 372, 1.3);
      if (!best || z1 > best.z) best = { z: z1, cols: cols };
    });
    if (best.z < 0.62) best = { z: Math.min(1, (vw - GAP) / 2 / 260), cols: 2 };
    var z = Math.round(best.z * 1000) / 1000;
    ov2.className = 'ov';
    ov2.innerHTML = '<button class="x" data-a="close2">✕</button><h2 class="t" style="margin:0 0 10px">デッキの5枚の裏</h2><div class="sum" style="margin-top:0;max-width:' + Math.ceil(best.cols * 260 * z + (best.cols - 1) * GAP + 2) + 'px">' +
      deck.cards.map(function (c) { return '<div class="it"><div class="cw" data-a="card" data-v="' + c.def.id + '">' + C.back(c.def, { stack: c.stack, first: ownOf(c.def.id).first }, { player: true }).replace('class="card ', 'style="zoom:' + z + '" class="card ') + '</div></div>'; }).join('') +
      '</div><button class="btn" data-a="close2" style="margin-top:14px">✕ とじる</button>';
    ov2.hidden = false; ov2.scrollTop = 0;
  }
  // デッキの面の上: 次に重さの上限が上がる会場の予告と、上限が上がった時の知らせ（12/05 内田さん「次をがんばりやすくなる・レベルが上がった感じがする」）
  function capNote() {
    var d = S.data, i = curRank(), f = d.fans || 0, k, h = '';
    if (d.capSeen === undefined) d.capSeen = R.cap;
    if (R.cap > d.capSeen) {
      var slack = Math.max(0, E.deckSlack(S.deck()));
      h += '<div class="capup"><b>🎉 会場が上がって、デッキの重さの上限が ' + d.capSeen + ' → ' + R.cap + ' になりました！</b><span>' + (slack > 0 ? 'いまのデッキは、あと <i>' + slack + '</i> だけ重い札を入れられます。' : 'いまのデッキは、上限いっぱいです。') + '</span>' +
        '<div><button class="btn sm pri" data-a="capAuto">おまかせで組み直す</button><button class="btn sm" data-a="capOk">自分で直す</button></div></div>';
    }
    for (k = i + 1; k < R.rank.length; k++) if (R.rank[k].cap > R.cap) { h += '<p class="capnx">次は <b>' + vLab(R.rank[k].venue, R.rank[k].place) + '</b>（ファン あと <b>' + (R.rank[k].fans - f) + '</b> 人）で、重さの合計が <b>' + R.rank[k].cap + '</b> までになります</p>'; break; }
    return h;
  }
  function renderDeck() {
    var deck = S.deck(), ids = deckIds(), n = ids.length, w = E.deckWeight(deck), slack = E.deckSlack(deck), pw = n ? E.deckPower(deck) : 0;
    warmAmp(ids);
    var keepIds = S.keep(), isAw = (S.data.deckNo || 0) === AWAY, hd = isAw ? hideIds(deck, S.data.deck.hide) : [];
    var zs = ((W() - 24 - 4 * 6) / 5) / 120, h = '<div class="dkt"><h1 class="t">デッキ　<b class="dcap">5枚・重さの合計は <i>' + R.cap + '</i> まで</b></h1>' + (n ? '<button class="btn sm pri" data-a="deckBacks">カードの裏も見る</button>' : '') + '</div>' + capNote() + slotBar() + awayNote() + '<p class="mu" style="margin:0 0 8px">デッキは3つ覚えておけます。相手に合わせて持ちかえられます。</p>' + quickRef() + '<div class="slots">';
    for (var i = 0; i < R.deckSize; i++) {
      if (i < n) h += deckTile(deck.cards[i], deck.oshi === i, keepIds.indexOf(ids[i]) >= 0, slack, isAw && n >= 3 ? hd.indexOf(ids[i]) >= 0 : null);
      else h += '<div class="slot empty" data-a="pick"><b>＋</b><small>押して選ぶ</small></div>';
    }
    h += '</div>';
    // 12/05 2つのボタンは、札のすぐ下（「このデッキ」の説明の上）。PC の横画面でも、動かさずに押せるように
    h += '<div class="dkb"><button class="btn pri" data-a="auto">おまかせで組む' + (REC.label ? '<small>（次のおすすめ）</small>' : '') + '</button>' +
      '<button class="btn go" data-a="nav" data-v="vs"' + (n === R.deckSize && w <= R.cap ? '' : ' disabled') + '>⚔ このデッキで対戦へ</button></div>';      // 12/05 夜 内田さん「字を大きく。対戦へ、は赤い枠で」→ .dkb .btn.go
    // ---- このデッキの中身（ボタンの下）。12/04 内田さん「押したデッキの特性だけ、上の段に。下だと見づらい」----
    var bonds = n ? E.deckBonds(deck) : [], B2 = R.bond, k = C.kindIcon;
    h += '<div class="pn dkl' + (S.data.noEx ? ' noex' : '') + (isAw ? ' awy' : '') + '"><div class="dkh"><b>' + (REC.label ? REC.label : (isAw ? '🏠 留守番デッキ' : 'このデッキ')) + '</b><span class="dv">総合力 <b class="pv">' + pw + '</b>　重さ <b class="wv' + (w > R.cap ? ' ng' : '') + '">' + w + '</b>／' + R.cap + '</span>' +
      // 説明のスイッチ（12/05 夜 内田さん「右が空いているから、そこにスイッチを作ってオンオフを。そうすれば、やる人が自分で変えられる」）。切ると、絆・推しの説明の行と、下の小さい案内をしまう
      '<button class="exsw' + (S.data.noEx ? '' : ' on') + '" data-a="exTog" aria-pressed="' + (S.data.noEx ? 'false' : 'true') + '">説明 <b>' + (S.data.noEx ? 'OFF' : 'ON') + '</b></button></div>';
    if (!n) h += '<p class="dn">まだ札が入っていません。上の「おまかせで組む」か、「＋」を押してください。</p>';
    if (n && !bonds.length) h += '<p class="dn">絆はまだありません（同じ歌手・同じ年の札を2枚入れるとできます）。</p>';
    bonds.forEach(function (b) {
      var mem = deck.cards.filter(function (c) { return b.type === 'artist' ? E.act(c.def) === b.key : (b.type === 'year' ? String(c.def.year) === String(b.key) : (b.type === 'word' ? c.def.words.indexOf(b.key) >= 0 : c.def.fabas)); });
      var fx = b.type === 'word' ? (b.n >= 3 ? '同じステージに2枚で+' + B2.word2 + '、3枚で+' + B2.word3 : '同じステージに出すと人気+' + B2.word2) : b.type === 'artist' ? (b.n >= 5 ? '同じステージに2枚で+' + B2.artist2 + '、3枚で+' + B2.artist3 + '。出したステージぜんぶに+' + B2.artist5 : b.n >= 3 ? '同じステージに2枚で+' + B2.artist2 + '、3枚で+' + B2.artist3 : '同じステージに出すと人気+' + B2.artist2)
        : b.type === 'year' ? (b.n >= 5 ? '同じステージに2枚で+' + B2.year2 + '、3枚で+' + B2.year3 + '。出したステージぜんぶに+' + B2.year5 : (b.n >= 3 ? '同じステージに2枚で+' + B2.year2 + '、3枚で+' + B2.year3 : '同じステージに出すと人気+' + B2.year2))
        : 'Fabas の札を出したステージに人気+' + B2.fabas3;
      h += '<div class="dr bd2"><i class="tg b">絆</i><p><b class="nm">' + esc(b.name) + '「' + esc(b.type === 'word' ? R.bondWords[b.key] : b.key) + (b.type === 'year' ? '年' : '') + '」</b><small>' + mem.map(function (c) { return esc(c.def.title); }).join(' ＋ ') + '</small><span class="tx bx2">' + fx + '</span></p></div>';
    });
    if (n === R.deckSize && w <= R.cap && slack > 0) h += '<div class="dr bd2"><i class="tg o">推し</i><p><span class="tx">' + (deck.oshi >= 0 ? '「' + esc(deck.cards[deck.oshi].def.title) + '」：デッキが上限より ' + slack + ' 軽いので、この1枚の人気+' + (slack * R.oshiPerSlack) : 'デッキが上限より ' + slack + ' 軽いです。上の札を押して「推し」を決めると、その1枚が人気+' + (slack * R.oshiPerSlack)) + '</span></p></div>';
    h += '</div>';
    if (w > R.cap) h += '<p class="note" style="margin:8px 0 0;border-color:#ff8d86;color:#ffb4a8">重さが上限をこえています。重い札を1枚、軽い札に替えてください。</p>';
    h += '<p class="mu dkex' + (S.data.noEx ? ' off' : '') + '" style="margin:8px 0 0">おまかせは、押すたびにちがうおすすめが出ます（1回目がいちばん強い）。上の札を押すと「推し」「固定」「外す」を選べます。' + (stayIds().length ? '推し・固定の <b>' + stayIds().length + '</b> 枚は、おまかせで入れ替わりません。' : '残したい札は「推し」か「固定」にすると入れ替わりません（合わせて4枚まで）。') + '</p>';
    var owned = S.ownedList().sort(function (a, b) { return ORDER.indexOf(b.def.rar) - ORDER.indexOf(a.def.rar) || a.def.no - b.def.no; });
    var cols = W() >= 520 ? 5 : 4, zo = ((W() - 24 - (cols - 1) * 6) / cols) / 120;
    // 持っている札の一覧は、はじめは閉じておく（12/05 夜 内田さん「見出しの右にオンオフを付けて、はじめはオフ。オンにしたらバーッと広がるように」）。閉じている時は一覧を作らないので、札が多い人も面が軽い
    var ownOn = S.data.ownOpen === true;
    h += '<h2 class="t ownh" id="ownh">持っている札（' + owned.length + '）<button class="exsw' + (ownOn ? ' on' : '') + '" data-a="ownTog" aria-pressed="' + ownOn + '">一覧 <b>' + (ownOn ? 'ON' : 'OFF') + '</b></button></h2>';
    if (!ownOn) h += owned.length ? '<p class="mu" style="margin:0">右の「一覧」を ON にすると、持っている札がぜんぶ出ます（自分で選んで組みたい時に）。</p>' : '';
    else h += '<p class="mu" style="margin:0">札を押すとデッキに入れる／外す。デッキが5枚いっぱいの時は、押すとその札が大きく開きます。</p><div class="own">' + owned.map(function (c) {
      return '<div class="oc' + (ids.indexOf(c.def.id) >= 0 ? ' in' : '') + '" data-a="own" data-v="' + c.def.id + '">' + wkBadge(c.def) + '<div style="zoom:' + zo.toFixed(3) + '">' + C.mini(c, { artist: true }) + '</div><button class="zm" data-a="card" data-v="' + c.def.id + '">大</button></div>';
    }).join('') + '</div>';
    if (!owned.length) h += '<p class="pn" style="margin-top:10px">まだ札がありません。先にパックを開けてください。</p>';
    main.innerHTML = '<div class="dk">' + h + '</div>';
  }
  function toggleOwn(id) {
    var d = S.data.deck, i = d.ids.indexOf(id);
    d.ids = deckIds();
    if (i >= 0) { d.ids.splice(d.ids.indexOf(id), 1); if (d.oshi === id) d.oshi = null; d.keep = (d.keep || []).filter(function (x) { return x !== id; }); }
    else if (d.ids.length >= R.deckSize) { showCard(id); return; }      // いっぱいの時は札の確認（入れ替える時は、上の札を先に外す）
    else d.ids.push(id);
    REC.label = ''; S.save(); renderDeck();
  }
  function slotSheet(id) {
    var def = defOf(id), isO = S.data.deck.oshi === id, isK = S.keep().indexOf(id) >= 0, slack = E.deckSlack(S.deck()), up = slack * R.oshiPerSlack;
    ov2.className = 'ov light';
    ov2.innerHTML = '<div class="sheet"><p>' + esc(def.title) + '</p>' +
      '<button class="btn" data-a="oshi" data-v="' + id + '">' + (isO ? '推しをやめる' : 'この札を「推し」にする') + '</button>' +
      '<small class="sx">推し＝デッキの主役に決める1枚（1枚だけ）。①デッキが上限 ' + R.cap + ' より軽い分だけ、その1枚の人気が上がります（' + (up > 0 ? 'いまなら +' + up : 'いまは重さがちょうど上限なので +0') + '）。②「おまかせで組む」を押しても外れません。</small>' +
      '<button class="btn" data-a="keep" data-v="' + id + '">' + (isK ? '固定をやめる' : 'この札を固定する') + '</button>' +
      '<small class="sx">固定＝「おまかせで組む」を押しても、この札は入れ替わりません（人気は変わりません）。推しと合わせて4枚まで（いま ' + stayIds().length + ' 枚）。</small>' +
      '<button class="btn" data-a="card" data-v="' + id + '">大きく見る</button>' +
      '<div class="two"><button class="btn" data-a="remove" data-v="' + id + '">この札を外す</button><button class="btn" data-a="clearDeck">ぜんぶ外す</button></div>' +
      '<button class="btn" data-a="close2">✕ とじる</button></div>';
    ov2.hidden = false;
  }
  // 空きの枠を押した時: デッキに入れる札を選ぶ面。デッキが5枚になるまで開いたまま（1枚ごとに開き直さなくてよい）
  function pickSheet() {
    var deck = S.deck(), ids = deckIds(), left = R.deckSize - ids.length, room = R.cap - E.deckWeight(deck);
    if (left <= 0) { close2(); return; }
    var owned = S.ownedList().filter(function (c) { return ids.indexOf(c.def.id) < 0; })
      .sort(function (a, b) { return ORDER.indexOf(b.def.rar) - ORDER.indexOf(a.def.rar) || a.def.no - b.def.no; });
    var cols = W() >= 520 ? 5 : 4, zo = ((W() - 24 - (cols - 1) * 6) / cols) / 120;
    var h = '<div class="pk2"><h2 class="t" style="margin-top:0">デッキに入れる札を選ぶ</h2>' +
      '<p class="pkl">あと <b>' + left + '</b> 枚　／　重さは あと <b>' + Math.max(0, room - (left - 1)) + '</b> まで</p>';
    // 入れられる札を先に、重くて入らない札は下にまとめる
    var okL = [], ngL = [];
    owned.forEach(function (c) { (R.weight[c.def.rar] > room - (left - 1) ? ngL : okL).push(c); });
    var cell = function (c, over) { return '<div class="oc' + (over ? ' ov2x' : '') + (isRecent(c.def.id) ? ' rc5' : '') + '" data-a="pickAdd" data-v="' + c.def.id + '">' + wkBadge(c.def) + '<div style="zoom:' + zo.toFixed(3) + '">' + C.mini(c, { artist: true }) + '</div></div>'; };
    if (!owned.length) h += '<p class="pn">入れられる札がありません。先にパックを開けてください。</p>';
    else {
      h += okL.length ? '<div class="own">' + okL.map(function (c) { return cell(c, false); }).join('') + '</div>' : '<p class="pn">いまの重さで入れられる札がありません。先に重い札を外してください。</p>';
      if (ngL.length) h += '<h2 class="t">重くて入らない札（' + ngL.length + '）</h2><div class="own">' + ngL.map(function (c) { return cell(c, true); }).join('') + '</div>';
    }
    h += '<button class="btn" data-a="close2" style="margin-top:14px">✕ とじる</button></div>';
    ov2.className = 'ov'; ov2.innerHTML = h; ov2.hidden = false; ov2.scrollTop = 0;
  }
  function pickAdd(id) {
    var d = S.data.deck, deck = S.deck(), def = defOf(id); d.ids = deckIds();
    var left = R.deckSize - d.ids.length, room = R.cap - E.deckWeight(deck);
    if (left <= 0 || d.ids.indexOf(id) >= 0) { close2(); return; }
    if (R.weight[def.rar] > room - (left - 1)) { toast('重さが上限をこえます', 'もっと軽い札を選ぶか、先に重い札を外してください'); return; }
    d.ids.push(id); REC.label = ''; S.save(); close2(); renderDeck(); window.scrollTo(0, 0);      // 1枚入れるごとにデッキの面へ戻る（いま何を組んでいるかが見えるように）
  }
  // 固定する／やめる（4枚まで。5枚ぜんぶ固定すると、おまかせで入れ替える所が無くなるため）
  function toggleKeep(id) {
    var d = S.data.deck, k = S.keep(), i = k.indexOf(id);
    if (i >= 0) k.splice(i, 1);
    else if (stayIds().length >= R.deckSize - 1 && stayIds().indexOf(id) < 0) { toast('残せるのは4枚までです', '推しと固定を合わせて4枚まで。先にどれか1枚をやめてください'); return; }
    else k.push(id);
    d.keep = k; REC.label = ''; S.save(); close2(); renderDeck();
  }
  function clearDeck() { S.data.deck = { ids: [], oshi: null }; REC.label = ''; S.save(); close2(); renderDeck(); }

  // ================= 対戦（相手を選ぶ） =================
  var VS = { opps: null, key: '' };
  // 相手の名前・戦い方・好きな札は js/rivals.js の名簿（2026-12-17 12人 → 22人。内田さん「最低でも10キャラぐらい」）
  // 強いデッキを作る（総合力が target に届くまで、重ねを増やして作り直す）。
  //   12/17: でたらめに選んだ36枚の中から探していたので、総合力70をこえると強敵でも63〜68にしかならなかった（内田さん「70を超えてくると相手が弱い時がある」）。
  //   → AI.targetDeck（同じ歌手5枚の見本帳から近い物を選び、重ねを下げて合わせる）に変えた
  function strongDeck(target, minStack, from) {
    var best = null, bp = -1;
    for (var sk = Math.min(3, minStack); sk <= 3; sk++) {
      var d = AI.targetDeck(from || CARDS, target, sk, Math.random), p = E.deckPower(d);
      if (p > bp) { bp = p; best = d; }
      if (p >= target) return d;
    }
    return best;
  }
  // キャラの好きな札でデッキを作る。好きな札の山で届かない時は、もとの山（全部の札・または印でそろえた山）で作る。
  //   ms = 重ね / up = 届かない時は重ねを3まで上げてよい / ok = この数字なら良い（ぴったりの判定）
  function rivalDeck(rv, base, baseKey, tg, ms, up, ok, rs) {
    var tp = rv ? RIVALS.poolOf(rv, base, baseKey) : null, pools = tp ? [[tp, rv.id + '|' + baseKey], [base, baseKey]] : [[base, baseKey]], best = null, bp = 0;
    for (var sk = ms; sk <= (up ? 3 : ms); sk++) {
      for (var i = 0; i < pools.length; i++) {
        var d = AI.targetDeck(pools[i][0], tg, sk, Math.random, { key: pools[i][1], rs: rs || 0 }), p = E.deckPower(d);      // rs = くじで強い5枚を探す回数（強敵・少し上だけ。重いので）
        if (ok(p)) return d;
        if (!best || Math.abs(p - tg) < Math.abs(bp - tg)) { best = d; bp = p; }
      }
    }
    return best;
  }
  // ===== デッキの置き場（3つ）・王冠・名前 =====
  // 12/10 夜 内田さん了承: 3つ目の置き場は「留守番」。ここに組んだデッキが、ほかの人の対戦相手として置かれる（自分の対戦にも、ほかの置き場と同じに使える）
  var SLOT = ['おはこ', '作戦2', '🏠 留守番'], AWAY = 2;
  function slotOk(i) { var d = S.deckOf(i); return d.cards.length === R.deckSize && E.deckWeight(d) <= R.cap; }
  function slotBar() {
    var a = S.slots(), no = S.data.deckNo || 0;
    return '<div class="sltb">' + SLOT.map(function (nm, i) {
      var n = a[i] ? a[i].ids.filter(function (id) { return S.has(id); }).length : 0;
      return '<button data-a="dslot" data-v="' + i + '" class="' + (i === no ? 'on' : '') + (i === AWAY ? ' awy' : '') + '"><b>' + (i + 1) + ' ' + nm + '</b><small>' + (slotOk(i) ? '総合力 <i>' + E.deckPower(S.deckOf(i)) + '</i>' :(n ? n + '／' + R.deckSize + '枚' : 'から')) + '</small></button>';
    }).join('') + '</div>';
  }
  // 3つのうち、いちばん強いデッキ（相手は、これを基準に作る。弱いデッキに持ちかえても相手は弱くならない）
  function bestDeck() {
    var best = S.deck(), bp = deckOk() ? E.deckPower(best) : -1;
    for (var i = 0; i < 3; i++) if (slotOk(i)) { var d = S.deckOf(i), p = E.deckPower(d); if (p > bp) { bp = p; best = d; } }
    return best;
  }
  // 留守番に置くデッキ: 3つ目の置き場が5枚そろって重さの上限内ならそれ。そうでなければ、今までどおり いちばん強いデッキ
  function awayDeck() { return slotOk(AWAY) ? S.deckOf(AWAY) : bestDeck(); }
  // 隠す2枚（ほかの人には裏で「？」に見える）。raw = 本人が選んだ札の id。足りない分・おかしな物は、推し以外でいちばん強い札から自動で埋める
  //   （置き場のデッキに h が無い古い形のデッキも、見る側でこの決まりで2枚を隠す）
  function hideIds(d, raw) {
    if (!d || !d.cards || d.cards.length < 3) return [];
    var oid = d.oshi >= 0 && d.cards[d.oshi] ? d.cards[d.oshi].def.id : null, ids = d.cards.map(function (c) { return c.def.id; }), out = [];
    (Array.isArray(raw) ? raw : []).forEach(function (x) { x = String(x); if (out.length < 2 && ids.indexOf(x) >= 0 && x !== oid && out.indexOf(x) < 0) out.push(x); });
    d.cards.slice().sort(function (a, b) { return E.popOf(b.def, b.stack) - E.popOf(a.def, a.stack); }).forEach(function (c) { if (out.length < 2 && c.def.id !== oid && out.indexOf(c.def.id) < 0) out.push(c.def.id); });
    return out;
  }
  function awayHide(d) { return hideIds(d, slotOk(AWAY) ? (S.slots()[AWAY] || {}).hide : null); }
  // ほかの人に見える形（推し＋2枚が表・隠す2枚は裏の「？」）。z = 札の大きさ。act = 表の札を押した時の動き
  function awayView(d, hd, z, act) {
    var o = d.oshi >= 0 && d.cards[d.oshi] ? [d.cards[d.oshi]] : [], vis = o.concat(d.cards.filter(function (c, k) { return k !== d.oshi && hd.indexOf(c.def.id) < 0; }));
    return '<div class="rkcs alw awv">' + vis.map(function (c) { return alTile(c.def, c.stack, act || 'card', z).replace('<div class="see"', '<div class="see' + (c === o[0] ? ' awo' : '') + '"'); }).join('') +
      hd.map(function () { return '<div class="see awh"' + (z ? ' style="zoom:' + z + '"' : '') + '><div class="alf"><div class="awbk"><b>？</b><small>隠し札</small></div></div></div>'; }).join('') + '</div>';
  }
  function showAwayNote() {
    ov2.className = 'ov'; ov2.hidden = false; ov2.scrollTop = 0;
    ov2.innerHTML = '<div class="bd awnote"><h3>🏠 留守番デッキ</h3><p>作戦3は『留守番デッキ』になりました。ここに組んだデッキが、ほかの人の対戦相手として置かれます。</p><button class="btn pri wide" data-a="close2">わかった</button></div>';
  }
  function myName() { return S.data.name || 'あなた'; }
  // コレクターの王冠（集めた種類の数で上がる。見た目だけで、強さは変わらない）
  var CROWN = [[100, '銅の王冠', '#e0a066', '#8a5524'], [200, '銀の王冠', '#f1f5fa', '#93a0b2'], [400, 'オパールの王冠', '#e8f6ff', '#b9a8ff'], [700, 'プラチナの王冠', '#f3fdff', '#79cfe8'], [1000, '黄金の王冠', '#ffe680', '#d39a14'], [1500, '星の王冠', '', ''], [2000, '殿堂の王冠', '', '']];
  function crownLv(n) { n = n === undefined ? S.count() : n; var lv = 0; CROWN.forEach(function (c, i) { if (n >= c[0]) lv = i + 1; }); return lv; }
  // 相手の王冠の段（12/05 夜 内田さん「相手の総合力の上に王冠を。全部の相手に・対戦の最中も」）。相手はコンピューターで札の数を持たないので、
  // 自分の王冠の段を基準に、強さの札で決める（強敵 +2・少し上 +1・同じ強さ 0・少し下 −1。0〜7 の中におさめる）
  function oppCrown(o) { if (o && typeof o.crown === 'number') return Math.max(0, Math.min(7, o.crown | 0)); return Math.max(0, Math.min(7, crownLv() + ({ boss: 2, up: 1, same: 0, down: -1 }[o && o.tier] || 0))); }
  // 王冠の絵（12/05 夕方に描き直し: 内田さん「しょぼい。もっと本物らしく、すごい王冠に」）。
  //   金属は 暗い→明るい→暗い の横のグラデーションで丸みを出す／帯は手前にふくらむ形／先には真珠か宝石／3段目から赤いビロード・5段目からアーチと宝珠・6段目は星・7段目は光の輪と月桂樹
  // 王冠の絵（12/05 夕方に絵へ替えた: 内田さん「センスが微妙」→ 写真のような宝飾品の7つ（Gemini で作った自作の絵・img/crown/c0〜c7.png）から内田さんが選んだ）。
  //   だんだん大きく立派になる順 = 鉄（まだ無い時）→ 銅 → 銀 → オパール → プラチナ → 黄金（赤いビロード）→ 星 → 殿堂。上にキラキラ（またたく星）を重ねる。上の段ほど星が多い
  function crownSvg(lv, px) {
    var n = !lv ? 0 : (px < 30 ? 2 : Math.min(8, 3 + lv)), st = '', F = [0.50, 0.56, 0.64, 0.72, 0.80, 0.88, 0.95, 1.0][lv];      // F = その段の絵が、わくの中で占める大きさ（crown_src/cut.py と同じ数）。星は絵の上にだけ出す
    for (var k = 0; k < n; k++) st += '<i class="k' + k + '"></i>';
    return '<span class="crw crwi lv' + lv + '" style="--cw:' + px + 'px"><img alt="" src="img/crown/c' + lv + '.png">' + (n ? '<b style="left:' + ((1 - F) * 50) + '%;top:' + ((1 - F) * 100) + '%;width:' + (F * 100) + '%;height:' + (F * 100) + '%">' + st + '</b>' : '') + '</span>';
  }
  function showProf() {
    var n = S.count(), lv = crownLv(), nx = CROWN[lv], r = R.rank[curRank()];
    var h = '<button class="x" data-a="close2">✕</button><div class="bd prof"><div class="pc">' + crownSvg(lv, 150) + '</div><h3 style="font-size:22px;margin:4px 0 0">' + esc(myName()) + '</h3>' +
      '<p style="margin:2px 0 8px"><b style="color:var(--gold2);font-size:17px">' + (lv ? CROWN[lv - 1][1] : '王冠はまだありません') + '</b><br>集めた札 <b>' + n + '</b> 種類／' + CARDS.length + '</p>' +
      '<div class="phome"><small>🏟 いまのホーム会場</small>' + vPic(r, 320) + '<b>' + vLab(r.venue, r.place) + '</b><span>会場ランク ' + (curRank() + 1) + '／' + R.rank.length + '　ファン ' + (S.data.fans || 0) + ' 人　' + S.data.rec.win + '勝</span></div>' +
      '<p class="note" style="margin:0 0 10px">' + (nx ? 'あと <b>' + (nx[0] - n) + '</b> 種類で「' + nx[1] + '」。' : 'いちばん上の王冠です。') + '王冠は、集めた札の種類の数で上がります（見た目だけで、対戦の強さは変わりません）。</p>' +
      '<div class="row" style="justify-content:center;margin-bottom:12px"><input id="nmIn" maxlength="12" value="' + esc(S.data.name || '') + '" placeholder="名前（12文字まで）" style="font-size:16px;padding:8px 10px;border-radius:10px;border:1px solid var(--ln);background:var(--pn2);color:inherit;width:190px"><button class="btn pri" data-a="nameSave">名前を決める</button></div>' +
      '<div class="pbio"><textarea id="bioIn" maxlength="40" rows="2" placeholder="ひとこと紹介（40文字まで）　例: 80年代アイドルが大好き！ 推しは…">' + esc(S.data.bio || '') + '</textarea><button class="btn pri" data-a="bioSave">紹介文を決める</button>' +
      '<small>ランキングで、あなたのページを開いた人に見えます。リンク・メールアドレス・電話番号は入れられません。</small></div>' +

      (function () {      // 12/06 夜: 自分のベストアルバム（ランキングでほかの人が見る12曲）をここで見て、選び直せる
        var al = bestAlbum(), set = albumSet(), emp = '';
        if (set) for (var i = al.length; i < 12; i++) emp += '<div class="pemp" data-a="albSlot"><span>空き<br>＋ 押して選ぶ</span></div>';      // 自分で決めた後は、空いた所を「空き」で見せる（押すとその場で札を選べる）
        return '<div class="pn palb"><b>💿 わたしのベストアルバム（' + al.length + '曲）</b><small>' + (set ? '自分で選んだ曲 ' + al.length + '／12。札を押すと大きく見られて、ここから外せます' + (al.length < 12 ? '。点線の「空き」を押すと曲を入れられます' : '') : 'いまは自動（レア度の高い札から12曲）。札を押すと大きく見られて、ここから外せます') + '</small>' +
          (al.length ? '<div class="row apsd">' + alSideBtn() + '</div>' : '') +
          (al.length || set ? '<div class="rkcs alw' + (ALS === 'back' ? ' bk' : '') + '">' + al.map(function (d) { return alTile(d, S.stack(d.id), 'albCard'); }).join('') + emp + '</div>' : '<p class="mu">札を持つと、ここに並びます。</p>') +
          (S.count() ? '<button class="btn wide pri" data-a="albumOpen">🎵 12曲を自分で選ぶ</button>' : '') + '</div>';
      })() +
      (function () {      // 12/10 夜: 自分の留守番デッキ（ほかの人に見える形のまま）と成績
        var d = awayDeck(); if (d.cards.length !== R.deckSize || E.deckWeight(d) > R.cap) d = null;
        return '<div class="pn pawy"><b>🏠 あなたの留守番デッキ</b><small>' + (slotOk(AWAY) ? 'デッキの「3 🏠 留守番」に組んだデッキです。' : '「3 🏠 留守番」が5枚そろうまでは、いちばん強いデッキを置いています。') + 'ほかの人にはこう見えます</small>' +
          (d ? awayView(d, awayHide(d), 0) + '<p class="mu" style="margin:6px 0 0">総合力 <b>' + E.deckPower(d) + '</b></p>' : '<p class="mu">デッキが5枚そろうと、ここに出ます。</p>') +
          '<p class="mu ghm" id="ghProf"></p><button class="btn wide awgo" data-a="awayEdit">デッキの画面で変える ›</button></div>';
      })() +
      (netOn() ? '<button class="btn wide rkb3" data-a="rankOpen" data-v="' + ((S.data.rkBest && S.data.rkBest.best && S.data.rkBest.best.k) || 'f') + '">🏆 みんなのランキングを見る' + (rankBadge() ? '<small>' + rankBadge().replace(/<[^>]+>/g, '') + '</small>' : '') + '</button>' : '') +      // 12/06 夕方 内田さん「上の名前の中からも見られるように」
      '<button class="btn wide syb" data-a="syncOpen">📱💻 ほかの端末と記録をそろえる' + (window.Sync && Sync.on ? '<small>そろえています ✓</small>' : '<small>パソコンとスマホで同じ記録で遊べます</small>') + '</button>' +
      (function () {
        var st = actStats(CARDS.filter(function (c) { return !c.fabas; })), all = st.filter(function (x) { return x.tot >= 3 && x.own === x.tot; }), five = st.filter(function (x) { return x.own >= 5; });
        return '<div class="pn ttl"><b>称号</b><p>' + (S.data.refTitle ? '<span class="tt">🏅 名プロデューサー</span>' : '') + (all.length ? all.slice(0, 6).map(function (x) { return '<span class="tt">◎ ' + esc(x.a) + ' マスター</span>'; }).join('') + (all.length > 6 ? '<span class="tt">ほか ' + (all.length - 6) + '</span>' : '') : '<span class="mu">まだありません。1人の歌手の札をぜんぶ集めると「◯◯ マスター」が付きます。</span>') +
          '</p><p class="mu" style="margin:6px 0 0">5枚以上そろった歌手 <b style="color:var(--gold2)">★ ' + five.length + '</b> 人　／　ぜんぶ集めた歌手 <b style="color:#7dffb0">◎ ' + all.length + '</b> 人</p>' +
          PACKS.filter(function (p) { return p.ready; }).map(function (p) { var cs = CARDS.filter(function (c) { return inPack(c, p.id); }), o = cs.filter(function (c) { return S.has(c.id); }).length; return '<div class="pkr"><span>' + esc(p.name) + '</span><em><i style="width:' + Math.round(o / Math.max(1, cs.length) * 100) + '%"></i></em><small>' + o + '／' + cs.length + '</small></div>'; }).join('') + '</div>';
      })() +
      '<div class="cwl">' + CROWN.map(function (c, i) { return '<div class="cw' + (i < lv ? ' got' : '') + '">' + crownSvg(i + 1, 54) + '<b>' + c[1] + '</b><small>' + c[0] + ' 種類' + (i < lv ? ' ✓' : '') + '</small></div>'; }).join('') + '</div>' +
      '<button class="btn wide" data-a="close2" style="margin-top:12px">✕ とじる</button></div>';
    ov2.className = 'ov'; ov2.innerHTML = h; ov2.hidden = false; ov2.scrollTop = 0;
    if (netOn()) Online.myRec().then(function (r) { var e = $('ghProf'); if (e && r.shared) e.innerHTML = '留守番の成績　<b>' + r.w + '勝 ' + r.l + '敗</b>（あなたのデッキと、ほかの人が戦った結果）'; }).catch(function () { /* 出さない */ });
  }
  // ===== 結果を画像にして出す（12/06 夕方 内田さん「みんながこのゲームをしてくれないと対人も増えない」→ 遊んだ人が SNS に出せる1枚）=====
  //   歌のジャケットは使わない（札は色と文字だけ）。画像は手元で描くだけで、どこにも送らない。出すかどうかは遊んだ人が決める
  var RES = null, RESIMG = null;
  var RCOL = { N: ['#5b6070', '#3a3e4a'], R: ['#3d8bff', '#1d4f9c'], SR: ['#ffd23a', '#b8860b'], SSR: ['#ff6fb0', '#7a5cff'], SSSR: ['#fff3b0', '#c9972b'] };
  function resCanvas() {
    var r = RES, W0 = 1200, H0 = 675, cv = document.createElement('canvas'); cv.width = W0; cv.height = H0;
    var x = cv.getContext('2d'), F = '"Mochiy Pop One","M PLUS Rounded 1c","Hiragino Maru Gothic ProN","Meiryo",sans-serif';
    var g = x.createLinearGradient(0, 0, W0, H0); g.addColorStop(0, '#2a1846'); g.addColorStop(1, '#101a33'); x.fillStyle = g; x.fillRect(0, 0, W0, H0);
    for (var i = 0; i < 70; i++) { x.fillStyle = 'rgba(255,255,255,' + (Math.random() * 0.25).toFixed(2) + ')'; x.beginPath(); x.arc(Math.random() * W0, Math.random() * H0, Math.random() * 2.2, 0, 7); x.fill(); }
    x.textAlign = 'left'; x.fillStyle = '#ffd95a'; x.font = '44px ' + F; x.fillText(T('推しフェス'), 48, 78);
    x.fillStyle = '#fff'; x.font = '24px ' + F; x.fillText(T('おはこカードバトル'), 290, 76);
    var big = T(r.w === 0 ? '勝利！' : (r.w === 1 ? '負け…' : '引き分け'));
    x.textAlign = 'center'; x.font = '120px ' + F; x.fillStyle = r.w === 0 ? '#ffd95a' : (r.w === 1 ? '#9fb4ff' : '#e9e4f6');
    x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 16; x.fillText(big, W0 / 2, 220); x.shadowBlur = 0;
    x.font = '34px ' + F; x.fillStyle = '#fff'; x.fillText(T('あなた ' + r.a + ' － ' + r.b + ' 相手'), W0 / 2, 278);
    x.font = '26px ' + F; x.fillStyle = '#e9e4f6'; x.fillText(T(String(r.name).slice(0, 12) + '  vs  ' + String(r.opp).slice(0, 14) + '（' + r.kind + '）'), W0 / 2, 322);
    var cw = 196, ch = 230, gap = 18, x0 = (W0 - (cw * 5 + gap * 4)) / 2, y0 = 352;
    r.cards.forEach(function (d, k) {
      var cx = x0 + k * (cw + gap), c = RCOL[d.rar] || RCOL.N, gg = x.createLinearGradient(cx, y0, cx + cw, y0 + ch); gg.addColorStop(0, c[0]); gg.addColorStop(1, c[1]);
      x.fillStyle = gg; x.beginPath(); if (x.roundRect) x.roundRect(cx, y0, cw, ch, 16); else x.rect(cx, y0, cw, ch); x.fill();
      x.fillStyle = 'rgba(10,12,22,.78)'; x.beginPath(); if (x.roundRect) x.roundRect(cx + 8, y0 + 46, cw - 16, ch - 54, 10); else x.rect(cx + 8, y0 + 46, cw - 16, ch - 54); x.fill();
      x.textAlign = 'left'; x.fillStyle = '#12141a'; x.font = '26px ' + F; x.fillText(d.rar, cx + 14, y0 + 34);
      x.fillStyle = '#fff'; x.font = '21px ' + F;
      var t = String(d.title || ''), lines = [], cur = '';
      for (var j = 0; j < t.length && lines.length < 4; j++) { var nx = cur + t[j]; if (x.measureText(nx).width > cw - 34) { lines.push(cur); cur = t[j]; } else cur = nx; }
      if (cur && lines.length < 4) lines.push(cur);
      lines.forEach(function (ln, q) { x.fillText(ln, cx + 17, y0 + 80 + q * 28); });
      x.fillStyle = '#ffd95a'; x.font = '16px ' + F; var a = String(d.artist || ''); while (a && x.measureText(a).width > cw - 34) a = a.slice(0, -1);
      x.fillText(a, cx + 17, y0 + ch - 18);
    });
    x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = '24px ' + F; x.fillText(T('総合力 ' + r.power + '　｜　' + r.venue + '　｜　#推しフェス'), W0 / 2, 622);
    x.fillStyle = '#9fd0ff'; x.font = '22px ' + F; x.fillText(T('無料で遊べる → fabas-official.github.io/oshifes'), W0 / 2, 656);
    return cv;
  }
  function resText() { var r = RES; return T('推しフェス おはこカードバトルで ' + String(r.opp).slice(0, 14) + '（' + r.kind + '）に' + (r.w === 0 ? '勝ちました！' : (r.w === 1 ? '負けました…次は勝つ！' : '引き分けでした')) + '（' + r.a + '－' + r.b + '）\n好きな曲がカードになる、無料のカードゲームです。 #推しフェス'); }
  function shareRes() {
    if (!RES) return;
    var cv = resCanvas(), url = 'https://fabas-official.github.io/oshifes/';
    cv.toBlob(function (bl) { RESIMG = bl; });
    ov2.className = 'ov';
    ov2.innerHTML = '<button class="x" data-a="close2">✕</button><div class="bd shp"><h3>📸 結果の画像</h3><img class="shi" alt="結果の画像" src="' + cv.toDataURL('image/png') + '">' +
      '<div class="row" style="justify-content:center;gap:8px;flex-wrap:wrap;margin-top:10px">' +
      (navigator.canShare ? '<button class="btn pri" data-a="resSend">📤 画像を送る・SNS に出す</button>' : '') +
      '<a class="btn' + (navigator.canShare ? '' : ' pri') + '" download="oshifes_result.png" href="' + cv.toDataURL('image/png') + '">💾 画像を保存</a>' +
      '<a class="btn" target="_blank" rel="noopener" href="https://x.com/intent/post?text=' + encodeURIComponent(resText()) + '&url=' + encodeURIComponent(url) + '">X に書く</a></div>' +
      '<p class="mu" style="margin:8px 0 0;font-size:13px">X に画像を付ける時は、先に「画像を保存」してから、X の画面で画像を選んでください。</p></div>';
    ov2.hidden = false;
  }
  function resSend() {
    var go = function (bl) {
      var f = new File([bl], 'oshifes_result.png', { type: 'image/png' }), dt = { files: [f], text: resText() + '\nhttps://fabas-official.github.io/oshifes/' };
      if (navigator.canShare && navigator.canShare({ files: [f] })) navigator.share(dt).catch(function () { /* やめた時は何もしない */ });
      else toast('この端末では、画像を直接送れません', '「画像を保存」してから、SNS で選んでください');
    };
    if (RESIMG) go(RESIMG); else resCanvas().toBlob(go);
  }
  // ===== プレゼントコード（12/06 夕方 内田さん「合言葉を入れると、パックを5回まわせる、みたいなことはできる？」）=====
  //   コードそのものはここに書かない（ずらした数＝ハッシュだけを書く）。1つのコードは1人1回。期限を過ぎたら使えない
  //   新しいコードを足す時: 下の CODES に ハッシュ（fnv('oshifes:' + 大文字のコード)）・パックの数・期限 を1行足す
  //   12/24 内田さん「プレゼントのやつで…コイン5000枚プラスとか、SSSR 1枚プラスとか、カードを3回引けるとか。そういうセットにすると」
  //     → medal: N を書くと、メダルも N 枚渡る（例 { n: 3, give: { SSSR: 1 }, medal: 5000, until: '2027-01-31', lab: '第2弾の記念' }）。n は 0 でもよい（メダルだけ・カードだけのコード）
  //     合言葉・枚数・期限は内田さんが決める（PM は足さない）。メダルは強化月間の倍にしない・1日の上限にも数えない
  //     lab（名前）を付けた時は、英語の文も js/i18n.js に1行足す（'🎉 名前！' の形で引かれる。今ある『推しフェス スタート特典』の行が見本）
  var CODES = {
    '9ca9be91': { n: 3, give: { SSR: 2, SSSR: 1 }, until: '2027-03-31', lab: '推しフェス スタート特典' }      // OSHIFES。12/06 夕方 内田さん「パックの券を3つ。ゲームスタート特典みたいな感じで、ページ＋その番号で」
    ,'b41516f7': { n: 2, give: { SSR: 1 }, lab: '感想・バグ報告のお礼' }      // KANSOU。12/10 内田さん「バグ報告や改善点を書いてくれたら、プレゼント番号がもらえる」（5ちゃんねる等で配る・書いた人を確かめる手段はないので、だれでも使える）
                                                                             // 期限なし（12/12 内田さん「これずっと継続してもらっていい？…YouTube のやつに使っちゃうんで」）＝ until を書かない（codeUse は until がある時だけ期限を見る）
    ,'0ca999d0': { n: 3, give: { SSSR: 1 }, medal: 5000, until: '2027-03-31', lab: '第2弾の記念' }      // OHAKO。12/24 夜 内田さん（PV 第2弾のチャット）「コインプラス SSS カード1枚…プレゼントコード的なやつ…あなたが打ち込んでください」「先ほど話したメダル的なコード的なやつを入れといてあげてください」
                                                                             // PV 第2弾の YouTube の固定コメントと SNS で配る。中身は 12/24 昼に確かめたセットと同じ（券3・SSSR 1・メダル5,000）。期限はスタート特典と同じ日。案の紙 = video/pv2/pv2_upload_kit.md
    ,'1f324fe3': { n: 3, give: { SSR: 1 }, medal: 2027, from: '2027-01-01', until: '2027-01-15', lab: 'お年玉' }      // OTOSHIDAMA。12/25 朝 内田さん（課長のチャット・原文）「お年玉コードは、合言葉 OTOSHIDAMA・券3・SSR 1枚・メダル 2027枚・1/1〜1/15 で入れて公開して。」
                                                                             // from = この日から使える（それより前に入れると「まだ使えません」と出る）。お正月に、顔なじみへのあいさつと自分の投稿で配る。案の紙 = outputs/pm/fable_1225/proposal_before_reset.md
  };
  function codeNorm(t) { t = String(t || ''); try { t = t.normalize('NFKC'); } catch (e) { /* 古い端末はそのまま */ } return t.toUpperCase().replace(/[\s\-ー_・.]/g, ''); }
  function fnv(t) { var h = 0x811c9dc5; for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return ('0000000' + h.toString(16)).slice(-8); }
  // 札を配る（{ SSR: 2, SSSR: 1 } など）。まだ持っていない札から選ぶ。見せる html を返す
  function giftCards(give) {
    var got = [];
    Object.keys(give).forEach(function (rr) {
      for (var q = 0; q < give[rr]; q++) {
        var pool = CARDS.filter(function (c) { return c.rar === rr && !c.fabas && got.indexOf(c) < 0; }), fresh = pool.filter(function (c) { return !S.has(c.id); }), from = fresh.length ? fresh : pool, pk = from[Math.floor(Math.random() * from.length)];
        if (pk) { S.give(pk.id); got.push(pk); }
      }
    });
    return got.length ? '<div class="cdg">' + got.map(function (c) { return '<div style="zoom:.78">' + C.mini({ def: c, stack: 0 }) + '</div>'; }).join('') + '</div><p style="margin:6px 0 0">' + got.map(function (c) { return c.rar + '「<b>' + esc(c.title) + '</b>」'; }).join('・') + ' もプレゼント！</p>' : '';
  }
  // ----- 紹介コード（12/06 夕方 内田さん「紹介コードを誰かに出したら、自分も得するような設定」）-----
  //   始めた人: スタート特典と同じ物（パックの券3枚・SSR 2枚・SSSR 1枚）。紹介した人: 1人ごとにパックの券1枚・3人目 SSR・5人目 SSSR・10人目 称号（10人まで）
  var REF_GIFT = { n: 3, give: { SSR: 2, SSSR: 1 } };
  function refOk() { return !S.data.refBy && (S.data.days || 1) <= 3; }      // 紹介で始められるのは、始めて3日以内・1回だけ
  function refStart(owner, say) {
    return Online.referBy(owner).then(function () {
      S.data.refBy = owner; S.data.packs.left += REF_GIFT.n;
      var g = giftCards(REF_GIFT.give); S.save();
      return g;
    });
  }
  function refCheck() {      // 紹介した人へのごほうび（ゲームを開いた時・対戦の画面で）
    if (!netOn()) return;
    Online.myRefs().then(function (n) {
      var had = S.data.refGot || 0, upto = Math.min(n, 10); if (upto <= had) return;
      var tk = 0, give = {};
      for (var k = had + 1; k <= upto; k++) { tk++; if (k === 3) give.SSR = (give.SSR || 0) + 1; if (k === 5) give.SSSR = (give.SSSR || 0) + 1; if (k === 10) S.data.refTitle = true; }
      S.data.refGot = upto; S.data.packs.left += tk;
      var g = giftCards(give); S.save();
      ov2.className = 'ov';
      ov2.innerHTML = '<button class="x" data-a="close2">✕</button><div class="bd cdp"><h3>🎉 あなたの紹介で、' + (upto - had) + '人が始めました！</h3><p>ごほうびに、パックの券を <b>' + tk + '</b> 枚。' + (S.data.refTitle && upto >= 10 && had < 10 ? '称号「🏅 名プロデューサー」も付きました！' : '') + '</p>' + g + '<p class="mu" style="margin:8px 0 0">これまでに紹介した人 ' + n + '人（ごほうびは10人まで）</p></div>';
      ov2.hidden = false;
      try { Snd.play('rankup'); } catch (x) { /* 鳴らなくてよい */ }
      if (view === 'pack') renderPack();
    }).catch(function () { /* つながらない時は、次に開いた時 */ });
  }
  function myCodeFill() {
    if (!netOn()) return;
    Online.myCode().then(function (c) { Array.prototype.forEach.call(document.querySelectorAll('.myCode'), function (e) { e.textContent = c || '—'; }); INV.code = c; }).catch(function () { });
  }
  function myCodeBox() {
    if (!netOn()) return '';
    return '<div class="myc"><span>あなたの紹介コード</span><b class="myCode">…</b><button class="btn sm" data-a="myCodeCopy">コピー</button><small>友だちがこのコードを入れて始めると、友だちにはスタート特典、あなたにも1人ごとにパックの券1枚（3人目で SSR・5人目で SSSR・10人目で称号「名プロデューサー」）</small></div>';
  }
  function codeOpen() {
    ov2.className = 'ov';
    ov2.innerHTML = '<button class="x" data-a="close2">✕</button><div class="bd cdp"><h3>🎁 プレゼントコード</h3><p>SNS などで配っているコードを入れると、パックの券・カード・メダルがもらえます（1つのコードは1回まで）。</p>' +
      '<div class="row" style="justify-content:center;gap:8px"><input id="cdIn" maxlength="24" placeholder="コードを入れる" autocomplete="off" autocapitalize="characters"><button class="btn pri" data-a="codeUse">受け取る</button></div><p id="cdMsg" class="mu" style="min-height:1.4em;margin:10px 0 0"></p>' + myCodeBox() + '</div>';
    ov2.hidden = false; myCodeFill();
    setTimeout(function () { var e = $('cdIn'); if (e) e.focus(); }, 50);
  }
  function codeUse() {
    var e = $('cdIn'), m = $('cdMsg'); if (!e) return;
    var c = codeNorm(e.value), k = fnv('oshifes:' + c), f = CODES[k];
    var say = function (t, ok) { if (m) { m.innerHTML = t; m.style.color = ok ? '#7dffb0' : '#ffb4a8'; } };
    if (!c) return say('コードを入れてください');
    if (!f && /^[A-HJ-NP-Z2-9]{6}$/.test(c) && netOn()) {      // 6文字 = 友だちの紹介コード
      if (!refOk()) return say(S.data.refBy ? '紹介コードは、1人1回までです' : '紹介コードは、始めて3日以内の人だけ使えます');
      say('しらべています…', true);
      Online.codeOwner(c).then(function (u) {
        if (!u) return say('その紹介コードは見つかりませんでした');
        if (u === Online.uid) return say('自分の紹介コードは使えません');
        return refStart(u).then(function (g) { say('🎉 紹介スタート特典！<br>パックの券を <b>' + REF_GIFT.n + '</b> 枚 もらいました！' + g, true); try { Snd.play('rankup'); } catch (x) { } if (view === 'pack') setTimeout(renderPack, 6000); });
      }).catch(function () { say('いまはつながりません。電波がもどったら、もう一度押してください'); });
      return;
    }
    if (!f) return say('そのコードは見つかりませんでした。もう一度たしかめてください');
    if (f.from && S.today() < f.from) return say('このコードは、まだ使えません（' + f.from.replace(/-/g, '/') + ' から）');      // 12/25: 始まる日のあるコード（お年玉）。日付は期限と同じく端末の今日で見る
    if (f.until && S.today() > f.until) return say('このコードは期限が切れています（' + f.until.replace(/-/g, '/') + ' まで）');
    S.data.codes = S.data.codes || {};
    if (S.data.codes[k]) return say('このコードは、もう使いました');
    var np = Math.max(0, Math.round(+f.n || 0)), md = medalAdd(+f.medal || 0);      // md = 渡したメダル（medal を書いていないコードは 0）
    S.data.codes[k] = S.today(); S.data.packs.left += np;
    var gift = '';
    if (f.give) gift = giftCards(f.give);
    S.save();
    mtCode(c);      // 効き目メーター（どのコードが使われたか。名前は書かない）
    var ln = [];
    if (np) ln.push('パックの券を <b>' + np + '</b> 枚 もらいました！');
    if (md) ln.push('🏅 メダルを <b>' + fmtN(md) + '</b> 枚 もらいました！');
    say((f.lab ? '🎉 ' + esc(f.lab) + '！<br>' : (np ? '🎉 ' : '')) + ln.join('<br>') + gift, true);      // メダルだけで名前も無いコードは、🏅 から始める（絵文字が2つ並ばない）
    try { Snd.play('rankup'); } catch (x) { /* 鳴らなくてよい */ }
    setTimeout(function () {
      if (m && document.body.contains(m)) close2();      // 12/24: 受け取った後に欄を開き直していたら、新しい欄は閉じない（前は、次のコードを打っている途中で閉じた）
      if (view === 'pack') renderPack();
      if (np) toast('🎁 パックの券 +' + np, (md ? '🏅 メダル +' + fmtN(md) + ' 枚／' : '') + '今日はあと ' + S.data.packs.left + ' パック開けられます');
      else if (md) toast('🏅 メダル +' + fmtN(md) + ' 枚', 'いま ' + fmtN(medalLeft()) + ' 枚');
    }, f.give ? 6000 : (md ? 2600 : 1400));      // SSR を見る時間（メダルの行がある時は、読む時間を少し足す）
  }
  // ===== 今日の1問（毎日クイズ。12/24 内田さん「毎日クイズみたいな感じで」「3択ぐらいだとボタンを押すだけだからやりやすい」「クイズには正解が出ないとまずい」「その後の情報が手に入ると楽しい」）=====
  //   その日の問題と3つの年は、日付（seaDay）だけで決まる＝みんな同じ。1日1問・押し直しなし。メダルは RULES.medal.quiz（強化月間でも倍にしない）
  //   問題にする札: SR より上・豆知識がある・Fabas と季節の限定は外す。決まった並びを毎日1つずつ進む＝札の数の日数は、同じ問題が出ない
  //   記録: S.data.quiz = { day, id, pick: えらんだ年, ok: 当たったか, got: もらった枚数 }
  var QZ = null;
  function quizToday() {
    var day = seaDay(); if (QZ && QZ.day === day) return QZ;
    var pool = CARDS.filter(function (c) { return (c.rar === 'SR' || c.rar === 'SSR' || c.rar === 'SSSR') && !c.fabas && !c.sea && c.trivia && c.year > 1900; }).map(function (c) { return { k: fnv('q:' + c.id), c: c }; });
    if (!pool.length) return null;
    pool.sort(function (a, b) { return a.k < b.k ? -1 : (a.k > b.k ? 1 : 0); });
    var p = day.split('-'), dn = Math.round(Date.UTC(+p[0], +p[1] - 1, +p[2]) / 864e5), def = pool[dn % pool.length].c;
    var maxY = Math.max(def.year, +p[0]), offs = [-4, -3, -2, -1, 1, 2, 3, 4].filter(function (o) { return def.year + o <= maxY; }).map(function (o) { return { k: fnv(day + ':' + o), o: o }; });
    offs.sort(function (a, b) { return a.k < b.k ? -1 : (a.k > b.k ? 1 : 0); });      // 外れの2つ = 正解から1〜4年ずれた年（今年より先の年は出さない）
    QZ = { day: day, def: def, years: [def.year, def.year + offs[0].o, def.year + offs[1].o].sort(function (a, b) { return a - b; }) };      // 年の小さい順に並べる
    return QZ;
  }
  var QZ_SHOWN = null;      // 12/25: いま画面に出している問題の日（開いたまま0時を過ぎたかを見る）
  function quizDone() { var q = S.data.quiz; return q && q.day >= seaDay() ? q : null; }      // 12/25: >= ＝ 先の日付で答えた印（時計を進めていた時）があれば、時計を戻しても「もう答えた」のまま
  // パックの面の入口。帯 = スマホ（今週の新カード・季節の限定カードの帯のすぐ下）／ボタン = 右の欄（プレゼントコードのすぐ上）
  function quizBar() {
    if (!quizToday()) return ''; var q = quizDone();
    return '<button class="pbar pqz' + (q ? ' done' : '') + '" data-a="quizOpen"><b>🎵</b><span>今日の1問</span><small>' + (q ? (q.ok ? '○ 正解！' : '× ざんねん') : '🏅 メダルがもらえる') + '</small><em class="pgo">' + (q ? '答えを見る' : '▶ 答える') + '</em></button>';
  }
  function quizBtn() {
    if (!quizToday()) return ''; var q = quizDone();
    return '<button class="btn sm qzb' + (q ? ' done' : '') + '" data-a="quizOpen"><span>🎵 今日の1問</span><small>' + (q ? (q.ok ? '○ 正解・答えを見る' : '× ざんねん・答えを見る') : 'メダルがもらえる') + '</small></button>';
  }
  // 答えた後に出す物（○×・メダル・正解の年・その曲のカード・言葉の札・豆知識）。live = いま答えた所（数え上がる）
  function quizResult(z, q, live) {
    var d = S.def(q.id) || z.def, own = S.has(d.id), near = !q.ok && Math.abs(q.pick - d.year) === 1;
    var zc = Math.max(0.45, Math.min(0.72, (W() - 110) / 260, (window.innerHeight - 500) / 372));
    return '<div class="qzr ' + (q.ok ? 'ok' : 'ng') + '"><b class="qzj fpop">' + (q.ok ? '○ 正解！' : (near ? '× おしい！' : '× ざんねん')) + '</b>' +
      '<span class="qzm">' + (q.ok ? '' : '<em>参加賞</em>') + '<b>🏅 +<i id="qzN">' + (live && !fxShort() ? 0 : q.got) + '</i></b></span></div>' +
      '<p class="qza"><span>正解は</span><b>' + d.year + '年</b>' + (q.ok ? '' : '<small>あなたの答え：' + q.pick + '年</small>') + '</p>' +
      '<div class="qzw"><div class="qzc' + (live ? ' in' : '') + '" style="zoom:' + zc.toFixed(3) + '"' + (own ? ' data-a="card" data-v="' + d.id + '"' : '') + '>' + C.front(d, own ? ownOf(d.id) : {}) + '</div>' +
      '<div class="qzi">' + (d.tags && d.tags.length ? '<p class="qzt qzd">' + d.tags.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</p>' : '') + '<p class="qzv qzd">' + esc(d.trivia) + '</p></div></div>' +
      (own ? '<button class="btn sm" data-a="card" data-v="' + d.id + '">このカードを開く（歌が聴けます）</button>' : '<p class="mu qzh">このカードは、まだ持っていません。パックから出ます。</p>') +
      '<p class="mu qzh">明日は、新しい問題が出ます。</p><button class="btn wide" data-a="close2" style="margin-top:10px">✕ とじる</button>';
  }
  function quizOpen() {
    var z = quizToday(); if (!z) return;
    var q = quizDone(), d = z.def, h = '<button class="x" data-a="close2">✕</button><div class="bd cdp qzp"><h3>🎵 今日の1問</h3>';
    if (q) h += quizResult(z, q, false);
    else {
      h += '<p class="qzs"><b class="qzd">' + esc(d.title) + '</b><span class="qzd">' + esc(d.artist) + '</span></p><p class="qzq">この曲は、何年の歌？</p>' +
        '<div class="qzy">' + z.years.map(function (y) { return '<button class="btn qzyb" data-a="quizPick" data-v="' + y + '">' + y + '年</button>'; }).join('') + '</div>' +
        '<p class="mu qzh">正解で 🏅 ' + R.medal.quiz.ok + ' 枚。外れても参加賞 ' + R.medal.quiz.ng + ' 枚。</p><p class="mu qzh">答えられるのは、1日1回です。</p>';
      QZ_SHOWN = z.day;
      btPreload();      // 正解の紙ふぶきを、先に読んでおく
    }
    ov2.className = 'ov'; ov2.innerHTML = h + '</div>'; ov2.hidden = false; ov2.scrollTop = 0;
  }
  function quizPick(y) {
    var z = quizToday(); if (!z) return; if (quizDone()) return quizOpen();
    if (QZ_SHOWN && QZ_SHOWN !== z.day) return quizOpen();      // 12/25: 開いたまま日付が変わった → 新しい日の問題を出し直す（前は、押しても無反応か、別の曲で採点された）
    y = +y; if (z.years.indexOf(y) < 0) return;
    var ok = y === z.def.year, got = medalAdd(ok ? R.medal.quiz.ok : R.medal.quiz.ng), fast = fxShort();
    S.data.quiz = { day: z.day, id: z.def.id, pick: y, ok: ok, got: got }; S.save(); header();
    var bd = ov2.querySelector('.qzp'); if (!bd) return;
    bd.innerHTML = '<h3>🎵 今日の1問</h3>' + quizResult(z, S.data.quiz, true); ov2.scrollTop = 0;
    try { Snd.play(ok ? 'rankup' : 'draw'); Snd.play('medal', ok ? 3 : 1, 500); } catch (e) { /* 鳴らなくてよい */ }
    if (ok) btFx('confetti', ov2, 2600);      // 正解の時だけ紙ふぶき（演出を短くしている人・動画が間に合わない時は出ない）
    var el = $('qzN');
    if (el && !fast) { var t0 = Date.now() + 350, tick = function () { if (!el.isConnected) return; var k = Math.max(0, Math.min(1, (Date.now() - t0) / 900)); el.textContent = Math.round(got * k); if (k < 1) requestAnimationFrame(tick); }; requestAnimationFrame(tick); }
    if (view === 'pack') renderPack();      // 帯とボタンを「答えた後」の形に
  }
  // ===== ご意見箱（12/10 内田さん「バグはあなたが直す。こうしたら面白いは私に言って2人で決める。直した報告には粗品を」）=====
  //   送った文は PM と内田さんだけが読む（掲示板にはしない）。お礼は、直した・取り入れた報告にだけ後から届く（送っただけでは無し＝中身のない報告の山を防ぐ）
  var FB_MAX = 3;      // 1つの端末から1日に送れる数
  function fbVer() { var s = document.querySelector('script[src*="app.js"]'), m = s && /v=(\d+)/.exec(s.src); return m ? m[1] : 'dev'; }
  function fbOpen() {
    ov2.className = 'ov';
    ov2.innerHTML = '<button class="x" data-a="close2">✕</button><div class="bd cdp fbp"><h3>✉ ご意見・バグ報告</h3>' +
      '<p>「うまく動かない」「こうしたら面白い」など、なんでも送ってください。読むのは作った人だけです（ほかの人には見えません）。</p>' +
      '<div class="fbk"><label><input type="radio" name="fbk" value="bug" checked> 🐞 バグ・うまく動かない</label><label><input type="radio" name="fbk" value="idea"> 💡 こうしたら面白い</label><label><input type="radio" name="fbk" value="etc"> ✉ そのほか・感想</label></div>' +
      '<textarea id="fbIn" maxlength="500" rows="5" placeholder="どの画面で・何をしたら・どうなったか、を書いてもらえると助かります"></textarea>' +
      '<p class="fbn">⚠ 名前・住所・学校など、自分のことは書かないでください。<br>🎁 直した・取り入れた報告には、後で<b>この端末に</b>お礼のプレゼントが届きます（記録を消すと届きません）。</p>' +
      '<div class="row" style="justify-content:center"><button class="btn pri" data-a="fbSend">送る</button></div><p id="fbMsg" class="mu" style="min-height:1.4em;margin:10px 0 0"></p></div>';
    ov2.hidden = false;
  }
  function fbSend() {
    var e = $('fbIn'), m = $('fbMsg'); if (!e) return;
    var say = function (t, ok) { if (m) { m.innerHTML = t; m.style.color = ok ? '#7dffb0' : '#ffb4a8'; } };
    var txt = String(e.value || '').trim().slice(0, 500), kk = document.querySelector('input[name=fbk]:checked');
    if (!txt) return say('書いてから「送る」を押してください');
    if (!window.Online) return say('いまは送れません。時間をおいて、もう一度押してください');
    var d = S.data.fbDay || {}; if (d.day > S.today()) d.day = S.today(); if (d.day !== S.today()) d = { day: S.today(), n: 0 };
    if (d.n >= FB_MAX) return say('今日はもう送れません（1日 ' + FB_MAX + ' 件まで）。また明日お願いします');
    var btn = document.querySelector('[data-a=fbSend]'); if (btn) btn.disabled = true;
    say('送っています…', true);
    Online.fbSend({ k: kk ? kk.value : 'etc', m: txt, v: fbVer(), d: (matchMedia('(pointer:coarse)').matches ? 'スマホ' : 'PC') + ' ' + innerWidth + 'x' + innerHeight, s: String(view || '') + (window.OSHI_SLOT || '') })
      .then(function () {
        d.n++; S.data.fbDay = d; S.save();
        e.value = ''; say('✅ 届きました。ありがとうございます！<br>直した時・取り入れた時は、この端末にお礼が届きます。', true);
      }, function () { say('送れませんでした。電波がもどったら、もう一度押してください'); })
      .then(function () { if (btn) btn.disabled = false; });
  }
  function fbCheck() {      // 開いた時（はじめるを押した後）: お礼が置いてあれば受け取る
    if (!netOn()) return;
    Online.fbGifts().then(function (all) {
      var ids = Object.keys(all || {}); if (!ids.length) return;
      S.data.fbGot = S.data.fbGot || {};
      var n = 0, give = {};
      ids.forEach(function (id) {
        var g = all[id] || {}; if (S.data.fbGot[id]) { Online.fbTake(id).catch(function () { }); return; }      // 受け取り済み（消し損ね）
        S.data.fbGot[id] = S.today(); n += (+g.p || 0);
        ['SSR', 'SSSR'].forEach(function (r) { if (+g[r] > 0) give[r] = (give[r] || 0) + (+g[r]); });
        Online.fbTake(id).catch(function () { });
      });
      if (!n && !give.SSR && !give.SSSR) { S.save(); return; }
      S.data.packs.left += n;
      var gh = giftCards(give); S.save();
      ov2.className = 'ov';
      ov2.innerHTML = '<button class="x" data-a="close2">✕</button><div class="bd cdp"><h3>💌 あなたの報告で、ゲームが良くなりました！</h3><p>送ってくれたご意見をもとに、直しました（取り入れました）。本当にありがとうございます。<br>お礼に、パックの券を <b>' + n + '</b> 枚。</p>' + gh + '</div>';
      ov2.hidden = false; try { Snd.play('rankup'); } catch (x) { }
      if (view === 'pack') setTimeout(renderPack, 300);
    }).catch(function () { /* つながらなくても遊びは止めない */ });
  }
  // ===== 記録をそろえる（12/06 内田さん「家でパソコン、仕事場でスマホ」・合言葉は最初に1回だけ） =====
  var SYNC_NEW = '';
  function showSync(msg) {
    var Y = window.Sync, h = '<button class="x" data-a="close2">✕</button><div class="bd syp"><h3>📱💻 ほかの端末と記録をそろえる</h3>';
    if (!Y || !Y.ready()) h += '<p class="note">いま準備中です。もうしばらくお待ちください。</p>';
    else if (Y.on) {
      h += '<p class="syok">✓ この端末は、記録をそろえています</p><p>もう1台でも、下の合言葉を入れてください。あとは自動で同じ記録になります。</p>' +
        '<div class="syw">' + esc(Y.phrase()) + '</div>' +
        '<p class="mu">札・デッキ・ファンの数・勝ち数がそろいます。2台で同時に遊んでも、手に入れた札は消えません（多い方に合わせます）。音の大きさは端末ごとです。</p>' +
        (Y.err ? '<p class="syer">いまは置き場に届いていません（' + esc(Y.err) + '）。電波がもどれば、自動でそろいます。</p>' : '') +
        '<div class="row" style="justify-content:center;gap:10px"><button class="btn pri" data-a="syncNow">いますぐそろえる</button><button class="btn" data-a="syncLeave">この端末ではやめる</button></div>';
    } else {
      if (!SYNC_NEW) SYNC_NEW = Y.make();
      h += '<p>合言葉を、2つの端末で1回ずつ入れるだけです。ログインもお金もいりません。</p>' +
        '<div class="pn syc"><b>① はじめの1台（こちらで作る）</b><p>この合言葉を、メモか写真で残してください。</p><div class="syw">' + esc(SYNC_NEW) + '</div>' +
        '<button class="btn pri wide" data-a="syncMake">この合言葉で そろえはじめる</button></div>' +
        '<div class="pn syc"><b>② もう1台（もう作ってある時）</b><p>はじめの1台に出ている合言葉を入れてください。</p>' +
        '<input id="syIn" maxlength="60" placeholder="例: ねこ さくら ぎたー 1234" autocomplete="off">' +
        '<button class="btn pri wide" data-a="syncJoin">この合言葉で そろえる</button></div>' +
        '<p class="mu">この端末の記録と、もう1台の記録は「足し合わせ」ます（札は多い方）。どちらの札も消えません。</p>';
    }
    if (msg) h += '<p class="note symsg">' + msg + '</p>';
    h += '<button class="btn wide" data-a="close2" style="margin-top:12px">✕ とじる</button></div>';
    ov2.className = 'ov'; ov2.innerHTML = h; ov2.hidden = false; ov2.scrollTop = 0;
  }
  function syncGo(p) {
    showSync('そろえています…');
    Sync.join(p).then(function (r) {
      SYNC_NEW = '';
      showSync(r === 'error' ? '合言葉は覚えました。いまは置き場に届かないので、電波がもどったら自動でそろえます。' : '✓ そろえました。');
      if (!B) { applyRank(); }
    }, function (e) { showSync(esc(e.message || String(e))); });
  }
  // 置き場からの記録で中身が変わった時（もう1台で遊んだ分が届いた時）
  function syncChanged(before, after, why) {
    applyRank();
    var nb = Object.keys(before.owned || {}).length, na = Object.keys(after.owned || {}).length;
    if (!B && ov.hidden && ov2.hidden) nav(view);
    if (why !== 'save' && why !== 'join' && ov2.hidden && (na > nb || (after.fans || 0) > (before.fans || 0))) toast('📱💻 もう1台の記録とそろえました', na > nb ? '札が ' + (na - nb) + ' 種類ふえました' : 'ファンの数をそろえました');
  }
  // ===== 相手づくり =====
  function mainKind(deck) {                                    // デッキにいちばん多い印（同じ数なら、人気が高い札の印）
    var n = {}, best = null;
    deck.cards.forEach(function (c) { n[c.def.kind] = (n[c.def.kind] || 0) + 1; });
    deck.cards.slice().sort(function (x, y) { return E.popOf(y.def, y.stack) - E.popOf(x.def, x.stack); }).forEach(function (c) { if (best === null || n[c.def.kind] > n[best]) best = c.def.kind; });
    return best;
  }
  function beaterOf(k) { return Object.keys(R.beats).filter(function (x) { return R.beats[x] === k; })[0]; }      // k に強い印
  function vsKey() { return curRank() + '|' + (S.data.rec.win + S.data.rec.lose + S.data.rec.draw) + '|' + E.deckPower(bestDeck()); }
  // 相手の並びは、会場ランクで変わる（12/05 内田さん「強くなったら、勝てる敵1に対して、かなり強い敵を2。おはこだけでは勝ち続けられないように」）
  //   1〜8段: 強敵1・いい勝負1・勝ちやすい2／9〜17段: 強敵1・強い1・いい勝負1・勝ちやすい1／18段（武道館）〜: 強敵1・かなり強い1・強い1・いい勝負1・勝てる1
  //   c=1 の相手は、こちらのいちばん強いデッキに多い印に「強い印」だけでデッキを組む（わけは相手の行に出す）。勝てる相手は必ず1人残す。
  //   12/17 内田さん「敵が少ない」→ どの段も「いい勝負（同じ強さ）」を2人にして5人に（12/05 の「4人にする」を置き換え）
  var BAND = [
    [{ t: 'boss' }, { t: 'same' }, { t: 'same' }, { t: 'down' }, { t: 'down', m: 0.78, lab: '自分よりだいぶ下' }],
    [{ t: 'boss', c: 1 }, { t: 'up', c: 1 }, { t: 'same' }, { t: 'same' }, { t: 'down' }],
    [{ t: 'boss', c: 1 }, { t: 'up', c: 1, g: 'up2', lab: '自分よりかなり上' }, { t: 'same' }, { t: 'same' }, { t: 'down' }]      // 12/05 夕方 内田さん「4人にする。黄色を1人へらして、自分と同じ数字の相手を1人（白わく）。弱い相手は1人」
  ];
  function makeOpps() {
    var me = bestDeck(), P = E.deckPower(me), maxStack = 0, rk = curRank(), band = rk < 8 ? 0 : (rk < 17 ? 1 : 2);
    me.cards.forEach(function (c) { if (c.stack > maxStack) maxStack = c.stack; });
    var games = S.data.rec.win + S.data.rec.lose + S.data.rec.draw, mk = mainKind(me), ck = beaterOf(mk), cpool = CARDS.filter(function (c) { return c.kind === ck; });
    var MUL = { boss: 1.22, up: 1.12, same: 1, down: 0.8 }, ADD = { boss: 3, up: 1, same: 0, down: -1 }, LAB = { boss: '強敵（かなり強い）', up: '自分より少し上', same: '同じ強さ', down: '自分より少し下' };
    var AIK = games < 3 ? { boss: { k: 80, loose: 0 }, up: { k: 20, loose: 0.15 }, same: { k: 12, loose: 0.35 }, down: { k: 8, loose: 0.55 } }      // はじめの3試合は、相手が少しうっかりする
                        : { boss: { k: 80, loose: 0 }, up: { k: 40, loose: 0 }, same: { k: 12, loose: 0.32 }, down: { k: 6, loose: 0.65 } };      // 同じ強さの相手: おまかせを5回押すだけでも6〜7割勝てるように（12/05 夕方 内田さん「おじいちゃんおばあちゃんでも、選ばずにポンポン押して勝てるように」）      // 12/05 夕方: ゲームの中で数えたら「勝ちやすい」が 72%（看板は10回に8回）だった → 下の相手を少し弱く・うっかりを多く（scratchpad/autowin.py）
    if (games >= 3 && rk < 17) AIK.same = { k: 10, loose: rk >= 10 ? 0.68 : 0.58 };      // 12/05 夜: 300試合ずつ数え直した。ホールの段（10〜16）は 57% 前後と低めだったので、もう少しゆるく      // 17段より下の会場は、同じ強さの相手がもう少しうっかりする（数えたら 43% だったので。ねらいは6〜7割）
    else if (games >= 3 && P >= 70) AIK.same = { k: 12, loose: 0.45 };      // 12/17: 総合力70より上は、同じ数字のデッキが強く組めるようになり、同じ強さの相手に 47〜57% しか勝てなかった（ねらいは6割前後）
    var STEP = { boss: 2, up: 1, same: 0, down: -1 }, used = {}, recent = (S.data.rvSeen || VS.recent || []).slice();      // 12/24 夜: 最近会った相手（新しい順・60人まで）を記録に残す＝日をまたいでも、ちがう顔ぶれが出る
    // 印でそろえる相手（c=1）: その印の札だけでは自分より強くできない時（総合力が高い時）は、全部の札で組む（「おはこが通じない」わけも出さない）
    //   12/17 数えた: 線を「自分−4」まで下げると、総合力72〜74で強敵に 56〜70% 勝ててしまった（印でそろえても数字が足りないデッキは弱い）→ 自分+1 のまま
    var cOK = cpool.length >= R.deckSize && AI.ceiling(cpool, 3, { key: 'k' + ck }) >= P + 1;
    VS.opps = BAND[band].map(function (sp) {
      // ねらう総合力。強敵 = 自分 +10（総合力が低い時は 1.22倍+3 の方が小さい）・少し上 = +3（かなり上 = +5）・少し下 = 0.8倍−1
      //   12/17: 前の作り方で実際に出ていた差（強敵 +6〜15・少し上 +1〜3）に合わせた。作れる数字が強くなった分、式のままだと中くらいの段が急に難しくなる
      //   （数えた: 総合力56 で 1.22倍の強敵だと 人の勝ち 13% → 2%）
      var GAP = { boss: Math.min(R.rivalGap.boss, Math.round(P * 0.22 + 3)), up: R.rivalGap[sp.g || 'up'] };      // 数字は rules.js の rivalGap
      var t = sp.t, useC = sp.c && cOK, base = useC ? cpool : CARDS, bkey = useC ? 'k' + ck : 'all', tg = GAP[t] !== undefined ? P + GAP[t] : Math.round(P * (sp.m || MUL[t]) + ADD[t]), d = null, p = 0, a;
      var rv = RIVALS.pick(t, used, recent, Math.random); if (rv) used[rv.id] = 1;
      if (t === 'boss') { d = rivalDeck(rv, base, bkey, tg, Math.min(3, maxStack), true, function (x) { return x >= tg; }, 3); p = E.deckPower(d); }
      else if (t === 'up') {
        // 「上」は必ず自分より上。作れる上限が自分と同じくらいの時（総合力がいちばん上の方）は、同じ数字でも「腕前が上」の相手にする
        d = rivalDeck(rv, base, bkey, tg, maxStack, true, function (x) { return x > P && Math.abs(x - tg) <= 1; }, 3); p = E.deckPower(d);
      } else {
        // 「同じ強さ」は総合力をぴったり同じに。そのうえで、会場の効き目（重さ2以下は+1 など）が相手にだけ多く乗らないデッキを選ぶ
        //   （12/05 夕方: ゲームの中で数えたら、下の会場で「同じ強さ」に 37% しか勝てなかった。相手のデッキにだけ会場の効き目が乗っていたため。scratchpad/autowin.py）
        var vS = RK(rk + STEP[t]).venue, hit = function (dk) { return dk.cards.filter(function (c) { return E.venueHit(vS, c.def); }).length; }, myHit = hit(me);
        var want = t === 'same' ? P : Math.min(tg, P - 1), okW = function (x) { return t === 'same' ? x === P : (x < P && Math.abs(x - want) <= 1); };
        var cost = function (dk, pw) { return Math.abs(pw - want) * 10 + Math.max(0, hit(dk) - myHit) * 4 + (t === 'down' && pw >= P ? 1000 : 0); }, bd = null, bc = 1e9;
        for (a = 0; a < 8 && bc > 0; a++) {
          var d2 = rivalDeck(a < 6 ? rv : null, base, bkey, want, maxStack, t === 'same', okW), c2 = cost(d2, E.deckPower(d2));      // 6回までは好きな札で。だめなら全部の札で
          if (c2 < bc) { bd = d2; bc = c2; }
        }
        d = bd; p = E.deckPower(d);
      }
      // 会場: その相手の段の会場。印でそろえた相手は、近くの段から、自分の印に効いてこちらの印に効かない会場を選ぶ（あれば）
      var v = RK(rk + STEP[t]), q;
      if (useC) for (a = -2; a <= 3; a++) { q = RK(rk + STEP[t] + a); var f = R.venue[q.venue]; if (f.kinds && f.kinds.indexOf(ck) >= 0 && f.kinds.indexOf(mk) < 0) { v = q; break; } }
      // 貫禄: 総合力がいちばん上の方（77前後）では、強敵・少し上の相手のデッキがそれ以上強くできない。
      //   ねらう数字（強敵 +10・少し上 +3）に足りない分を、札1枚ごとの人気（+1〜2）で足す。総合力の数字にも入れて見せる（隠れた強さにはしない）
      //   12/17 数えた: 総合力76の時、貫禄なしでは強敵に46%・少し上に39%勝てた（ふだんの段では強敵2〜10%・少し上8%）
      var edge = 0;
      // 貫禄の数は四捨五入（切り上げにすると「少し上」が1〜2足りないだけで+5になり、総合力60で少し上に7%しか勝てなかった・12/17）
      if (t === 'boss' || t === 'up') { if (p < tg) edge = Math.max(0, Math.min(R.edgeMax, Math.round((tg - p) / R.deckSize))); }
      var shown = p + edge * R.deckSize, lab = sp.lab || LAB[t];
      if (t === 'up' && shown <= P) lab = '同じ数字・腕前が上';
      return { name: rv ? rv.name : 'コンピューター', rv: rv ? rv.id : '', icon: rv ? rv.icon : '', style: rv ? rv.style : 'steady', line: rv ? rv.line : '', edge: edge, deck: d, power: shown, label: lab, ai: AIK[t], boss: t === 'boss', tier: t, venue: v.venue, place: v.place, why: useC ? { ck: ck, mk: mk } : null };
    });
    VS.recent = Object.keys(used);
    S.data.rvSeen = VS.recent.concat((S.data.rvSeen || []).filter(function (id) { return !used[id]; })).slice(0, 60); S.save();      // 60人ぶん = 12回ぶんの並び（強敵12人をひと回りするまで覚えておく）      // 「相手を入れ替える」と、なるべく ちがうキャラが出る
    VS.key = vsKey();
  }
  // 相手の行の下: わけ（印でそろえた相手）と、デッキ5枚のうち3枚（強い順の 1・3・5 枚目）
  // 相手のデッキのうち、見えている3枚（人気の高い順の 1・3・5 番目）の札の番号
  // いちばん新しく開けたパックの5枚か（図鑑とデッキの面で、うすい赤のわくを付ける。12/05 夜 内田さん「当てた札を探しに行くのが大変」）
  function isRecent(id) { return (S.data.hist || []).slice(0, R.packSize).indexOf(id) >= 0; }
  function oppSorted(o) { return o.deck.cards.slice().sort(function (x, y) { return E.popOf(y.def, y.stack) - E.popOf(x.def, x.stack); }); }
  function oppSeen(o) {
    if (o.seen) return o.seen;
    if (o.ghost || o.official || o.person || o.online) { var hd = hideIds(o.deck, o.hide); return (o.seen = o.deck.cards.map(function (c) { return c.def.id; }).filter(function (id) { return hd.indexOf(id) < 0; })); }      // 本人が選んだ2枚（無ければ推し以外でいちばん強い2枚）を隠す
    return (o.seen = oppSorted(o).filter(function (c, k) { return k % 2 === 0; }).map(function (c) { return c.def.id; }));
  }
  // 相手の番号 → 相手（"g0" などは留守番ライブの相手）
  // ほかの人と遊ぶ部品を使うか（自動の確かめの時は、?online=1 を付けた時だけ。確かめのデッキを置き場に置かないため）
  function netOn() { return !!window.Online && (!navigator.webdriver || /[?&]online=1/.test(location.search)); }      // 12/23: 必殺技の試し版（?sk=1）の間は、通信を使う物（ランキング・留守番・対人）を止める＝総合力の数え方がちがうので、みんなの記録に混ぜない
  function oppRef(v) { v = String(v); var c = v.charAt(0); return c === 'g' ? (VS.ghosts || [])[+v.slice(1)] : (c === 'p' ? (VS.people || [])[+v.slice(1)] : (c === 'f' ? (VS.offi || [])[+v.slice(1)] : VS.opps[+v])); }      // "0"〜"3" = コンピューター／"g0" = 留守番／"p0" = いま来ている人
  // 相手の名前の横の札（コンピューター／留守番＝ほかの人のデッキをコンピューターが動かす／対人＝いま人が動かしている）
  function oppTag(o) { return o && (o.online || o.person) ?'<span class="cpu net">対人</span>' : (o && (o.ghost || o.official) ? '<span class="cpu gh">留守番</span>' : '<span class="cpu">コンピューター</span>'); }
  // キャラの戦い方の札（相手の行の下の段）と、くわしく見る面の説明（12/17 内田さん「キャラクターに応じて攻め方を変える」）
  //   英語の辞書（i18n.js）が1つずつ置きかえられるように、言葉ごとに別の箱に入れる
  function rvTag(o) { var y = o && o.rv && RIVALS.style[o.style]; return (y ? '<span class="rvs s-' + o.style + '">' + y.tag + '</span>' : '') + (o && o.edge ? '<span class="rvs s-edge">👑 貫禄 <b>+' + o.edge + '</b></span>' : ''); }
  function rvInfo(o) {
    var y = o && o.rv && RIVALS.style[o.style]; if (!y) return '';
    return '<div class="rvd"><p class="rvl"><span class="rvi">' + o.icon + '</span><span class="rvq">「<i>' + esc(o.line) + '</i>」</span></p>' +
      '<p><span class="rvh">戦い方</span><b class="rvs s-' + o.style + '">' + y.tag + '</b><span class="rvx">' + y.text + '</span></p>' +
      '<p><span class="rvh">作戦のヒント</span><span class="rvx">' + y.hint + '</span></p>' +
      (o.edge ? '<p><span class="rvh">👑 貫禄</span><span class="rvx">この相手の札は、1枚ごとに人気</span><b class="rve"> +' + o.edge + ' </b><span class="rvx">（あなたの総合力が高いので、強さを足しています。総合力の数字に入っています）</span></p>' : '') + '</div>';
  }
  // 相手のデッキをくわしく見る面（見えている3枚を大きく・特性の言葉・印の数・絆）。ここからも対戦を申し込める
  function showOppInfo(i) {
    var o = oppRef(i); if (!o) return;
    var cs = oppSorted(o), sn = oppSeen(o), seen = cs.filter(function (c) { return sn.indexOf(c.def.id) >= 0; }), bs = E.deckBonds(o.deck).map(function (b) { return b.name; }), P = E.deckPower(bestDeck()), z = Math.min(0.62, (W() - 56) / 3 / 260), kc = {};
    seen.forEach(function (c) { kc[c.def.kind] = (kc[c.def.kind] || 0) + 1; });
    var h = '<button class="x" data-a="close2">✕</button><div class="bd oinf"><h3>相手のデッキ　' + esc(o.name) + '</h3>' +
      '<p class="op">総合力 <b>' + o.power + '</b>　（あなた <b>' + P + '</b>）　' + esc(o.label) + '</p>' +
      (o.why ? '<p class="why2">⚠ ' + C.marks(T('ぜんぶ [' + o.why.ck + '] の札。あなたのデッキに多い [' + o.why.mk + '] に強い')) + '<br><b>' + C.marks(T('[' + beaterOf(o.why.ck) + '] を多くしたデッキなら、逆にこちらが有利')) + '</b></p>' : '') + rvInfo(o) +
      '<div class="oc">' + seen.map(function (c) { return '<div data-a="card" data-v="' + c.def.id + '">' + C.front(c.def, { stack: c.stack }, { pile: false }).replace('class="card ', 'style="zoom:' + z.toFixed(3) + '" class="card ') + '</div>'; }).join('') + '</div>' +
      '<p class="mu" style="margin:6px 0 8px">5枚のうち、この3枚が見えています（あとの2枚は、戦うまで分かりません）。札を押すと大きく見られます。</p>' +
      seen.map(function (c) { var t = C.traitText(c.def, c.stack); return '<p class="ol"><b>' + esc(c.def.title) + '</b>（' + esc(c.def.artist) + '）<br>' + c.def.rar + '　重さ ' + E.weightOf(c.def) + '　人気 <b>' + E.popOf(c.def, c.stack) + '</b>　' + C.kindIcon(c.def.kind, 18) + (t && t.name ? '<br>特性「' + esc(t.name) + '」' + (t.text ? '：' + t.text : '') : '') + '</p>'; }).join('') +
      '<p class="ol">見えている3枚の印：' + Object.keys(kc).map(function (k) { return C.kindIcon(k, 18) + ' ×' + kc[k]; }).join('　') + '<br>相手のデッキの絆：' + (bs.length ? esc(bs.join('・')) : 'なし') + '</p>' +
      '<button class="btn pri wide" data-a="fight" data-v="' + i + '">この相手に対戦を申し込む</button><button class="btn wide" data-a="close2" style="margin-top:8px">とじる</button></div>';
    ov2.className = 'ov'; ov2.innerHTML = h; ov2.hidden = false; ov2.scrollTop = 0;
  }
  // 対戦中、相手の手札のうち分かっている札（3枚まで）の「絆になる言葉」を並べる（同じ歌手・同じ年・称号）。2枚そろっている言葉は金色（同じステージに出されると絆になる）。
  // 分からない2枚は「？」のまま。相手が札を出すと、その分は消える（12/05 夜 内田さん「相手が持っていそうな物が分かると、作戦がふえる」）
  function oppHint(st) {
    var sn = oppSeen(B.opp), m = {}, ord = [], hid = 0;
    st.hands[1].forEach(function (c) {
      if (sn.indexOf(c.def.id) < 0) { hid++; return; }
      var ks = c.def.fabas ? [] : [E.act(c.def)]; if (c.def.year) ks.push(c.def.year + '年');
      (c.def.words || []).forEach(function (w) { if (R.bondWords[w] && ks.indexOf(R.bondWords[w]) < 0) ks.push(R.bondWords[w]); });
      ks.forEach(function (k) { if (!m[k]) { m[k] = 0; ord.push(k); } m[k]++; });
    });
    ord.sort(function (a, b) { return m[b] - m[a]; });
    if (!ord.length && !hid) return '';
    return '<span class="ohint"><span class="ohw">' + ord.slice(0, 8).map(function (k) { return '<i' + (m[k] >= 2 ? ' class="two"' : '') + '>' + esc(k) + (m[k] >= 2 ? ' ×' + m[k] : '') + '</i>'; }).join('') + (hid ? '<i class="q">？' + hid + '枚</i>' : '') + '</span></span>';
  }
  function oppPeek(o, i) {
    var cs = oppSorted(o), bs = E.deckBonds(o.deck).map(function (b) { return b.name; });
    var h = '<button class="od odb" data-a="oppInfo" data-v="' + i + '">';
    if (o.why) h += '<p class="why2">⚠ ' + C.marks(T('ぜんぶ [' + o.why.ck + '] の札。あなたのデッキに多い [' + o.why.mk + '] に強い')) + T('（同じステージでぶつかると、相手に +' + R.clash + '）') + '<br><b>' + C.marks(T('[' + beaterOf(o.why.ck) + '] を多くしたデッキなら、逆にこちらが有利')) + '</b></p>';
    var sn = oppSeen(o);
    h += '<div class="ohr">' + cs.map(function (c, k) { return sn.indexOf(c.def.id) >= 0 ? '<div style="zoom:.36">' + C.mini({ def: c.def, stack: c.stack }, { noTrait: true }) + '</div>' : '<div class="hidc"><div style="zoom:.36;visibility:hidden">' + C.mini({ def: cs[0].def, stack: 0 }, { noTrait: true }) + '</div><i>？</i></div>'; }).join('') +
      // 12/06 昼 内田さん「会場の名前と効き目が途中で2段に分かれている。会場は上の段、効き目はその下の段に。白い字で（下が黒いので映える）。会場の絵の印はいらない」「相手のデッキ…と絆…の行は黄色に（今の色は見づらい）」
      '<small><span class="ohd">相手のデッキ（5枚のうち3枚が見えます）</span><span class="obd">絆：' + (bs.length ? esc(bs.join('・')) : 'なし') + '</span><span class="vn"><b>会場：' + esc(o.place || Venue.names[o.venue || 'fes']) + '</b><span class="vx">' + C.marks(R.venue[o.venue || 'fes'].text) + '</span></span></small><span class="more">🔍 押すと、くわしく見られます</span></div>';
    return h + '</button>';
  }
  // ===== 会場ランク（ファンの数で上がる）=====
  function RK(i) { return R.rank[Math.max(0, Math.min(R.rank.length - 1, i))]; }      // はみ出した段は、いちばん下・いちばん上に寄せる
  function rankIdx(f) { return R.rankOf(f); }
  function curRank() { return rankIdx(S.data.fans || 0); }
  function applyRank() { var r = R.rank[curRank()]; R.cap = r.cap; R.packsPerDay = r.packs; R.rewardPerDay = r.reward; R.oshiPull = r.oshi; }
  function curTitle() { var i = curRank(), t = ''; for (var k = 0; k <= i; k++) if (R.rank[k].title) t = R.rank[k].title; return t; }      // 12/23 称号（海外の会場で付く。いまの段までで、いちばん上の物）
  function vLab(kind, place) { return Venue.icons[kind] + ' ' + esc(place || Venue.names[kind]); }
  // 会場の絵（r = R.rank の1段・w = 幅）。今は無い会場は、古い写真のような色合い（CSS の .gone）
  function vPic(r, w) { return '<span class="vp' + (r.gone ? ' gone' : '') + '" style="width:' + w + 'px">' + Venue.pic(Venue.picOf[r.place] || 'base', R.rank.indexOf(r)) + '</span>'; }
  // その段で良くなること（前の段とくらべる）を、短い言葉の並びで返す
  function perkList(i) {
    var r = R.rank[i], p = R.rank[i - 1], o = []; if (!p) return o;
    if (r.cap > p.cap) o.push('デッキの重さの上限 ' + p.cap + ' → ' + r.cap);
    if (r.packs > p.packs) o.push('毎日のパック ' + p.packs + ' → ' + r.packs + 'つ');
    if (r.reward > p.reward) o.push('勝ちのごほうび 1日 ' + p.reward + ' → ' + r.reward + '回');
    if (r.oshi > p.oshi) o.push('推しの歌手の出やすさ ' + p.oshi + ' → ' + r.oshi + '%');
    if (r.medal) o.push('メダル ' + r.medal + '枚');      // 12/23 海外の会場の特典（メダル・称号）
    if (r.title) o.push('称号「' + r.title + '」');
    if (r.gift) o.push('記念のカード（' + ORDER.filter(function (k) { return r.gift[k] > 0; })[0] + ' 以上）');
    return o.map(T);      // 英語モードでは1つずつ英語に（「・」でつなぐ前に）
  }
  function rankPanel() {
    var f = S.data.fans || 0, i = curRank(), r = R.rank[i], nx = R.rank[i + 1], v = r.venue, k, big = null;
    var pct = nx ? Math.max(3, Math.round((f - r.fans) / (nx.fans - r.fans) * 100)) : 100;
    for (k = i + 1; k < R.rank.length; k++) if (perkList(k).length) { big = k; break; }
    return '<div class="pn rk2"><div class="rkh">' + vPic(r, 112) + '<span class="rkv">' + vLab(v, r.place) + '<small>会場ランク ' + (i + 1) + '／' + R.rank.length + '　' + Venue.names[v] + (r.gone ? '・いまは無い昔の会場' : '') + '</small></span><span class="rkf">ファン <b>' + f + '</b> 人</span></div>' +
      '<div class="rkb"><i style="width:' + pct + '%"></i></div>' +
      // 12/05 夜 内田さん「17も、1行だけでいい。細かい情報は、会場の道のりで自分で確かめればいい」→ ここは「次の会場まで あと◯人」の1行だけ。会場の説明・次の特典・これまでの勝ち数・ファンのふえ方は「会場の道のり」の頭へ移した
      '<p>' + (nx ? '次の会場「' + vLab(nx.venue, nx.place) + '」まで あと <b>' + (nx.fans - f) + '</b> 人。<span style="white-space:nowrap">上がるたびにパック1つ。</span>' : 'いちばん上の会場です。') + '</p>' +
      '<button class="btn sm" data-a="ladder">会場の道のりを見る（' + R.rank.length + 'の会場と特典）</button></div>';
  }
  // 会場の道のり（50の会場・上がるファンの数・特典）
  function showLadder() {
    var f = S.data.fans || 0, i = curRank();
    var h = '<button class="x" data-a="close2">✕</button><div class="bd"><h3 style="font-size:20px;margin-top:0">会場の道のり</h3><p class="mu" style="margin:0 0 10px">路上ライブから日本でいちばん大きいスタジアムへ、その先は海外の有名な会場へ。ファンがふえると会場が上がります（下がりません）。上がるたびにパック1つ。<b style="color:var(--gold2)">★</b> の会場では、ずっと続く特典が付きます。<br><b style="color:#9fd0ff">🔍 会場を押すと、絵と特典が大きく開きます。</b></p>' +
      '<p style="margin:0 0 6px"><span class="rkw">🏆 これまで <b>' + S.data.rec.win + '</b> 勝　強敵に <b>' + (S.data.rec.boss || 0) + '</b> 勝　少し上の相手に <b>' + (S.data.rec.up || 0) + '</b> 勝　3タテ <b>' + (S.data.rec.sweep || 0) + '</b> 回</span>' + (function () { var bg = null, q; for (q = i + 1; q < R.rank.length; q++) if (perkList(q).length) { bg = q; break; } return bg !== null ? '<br>次の特典：<b>' + esc(R.rank[bg].place) + '</b>（あと ' + (R.rank[bg].fans - f) + ' 人）で ' + perkList(bg).join('・') : ''; })() + '</p>' +
      '<p class="mu" style="margin:0 0 10px">ファンは、勝つと多く、負けても少しふえます（強い相手ほど多く、強敵は同じくらいの相手の7倍。3タテは1.5倍。大きい会場ほど、一度にふえる数も多い）。ランクは下がりません。</p><div class="ldr">' +
      R.rank.map(function (r, k) {
        var pk = perkList(k);
        return '<div class="lr' + (k === i ? ' now' : (k < i ? ' done' : '')) + '" data-a="ladBig" data-v="' + k + '"><span class="no">' + (k + 1) + '</span>' + vPic(r, 104) + '<div class="lb"><b' + (r.place.length > 11 ? ' class="lng"' : '') + '>' + vLab(r.venue, r.place) + '</b>' + (r.gone ? '<i class="gone">昔の会場</i>' : '') + (k === i ? '<i class="here">いまここ</i>' : '') +
          '<small>' + esc(r.memo) + '</small>' + (pk.length ? '<small class="lpk">★ ' + pk.join('・') + '</small>' : '') + '</div><span class="fn">' + (k <= i ? '✓' : 'あと ' + (r.fans - f) + ' 人') + '<small>' + r.fans + ' 人</small></span></div>';
      }).join('') + '</div><button class="btn wide" data-a="close2" style="margin-top:10px">✕ とじる</button></div>';
    ov2.className = 'ov'; ov2.innerHTML = h; ov2.hidden = false;
    var now = ov2.querySelector('.lr.now'); ov2.scrollTop = now ? Math.max(0, now.offsetTop - 160) : 0;
  }
  // ファンをふやす。会場が上がった時は、パック（と、その段の特典）を渡して、その知らせの HTML を返す
  function addFans(gain) {
    var d = S.data, f0 = d.fans || 0, r0 = rankIdx(f0), r1, n = 0, ex = [], h = '', mdSum = 0;      // mdSum = 上がった会場のメダルの合計（いちどに2つ以上あがった時は、1つにまとめて見せる）
    d.fans = f0 + gain; r1 = rankIdx(d.fans);
    for (var r = r0 + 1; r <= r1; r++) {
      var nr = R.rank[r], pr = R.rank[r - 1];
      n++; d.packs.left += 1;
      var mdT = nr.medal ? T('メダル ' + nr.medal + '枚') : null;
      perkList(r).forEach(function (t) { if (t.indexOf('記念のカード') !== 0 && t !== mdT) ex.push(t); });
      if (nr.reward > pr.reward && d.reward) { d.reward.left += 1; if (d.reward.lose !== undefined) d.reward.lose += 1; }      // ごほうびの回数がふえた日は、その日の分もすぐ1回足す
      if (nr.medal) { medalAdd(nr.medal, 'rank'); mdSum += nr.medal; } d.rkm = r;      // 12/23 海外の会場: 上がった時にメダル（perkList の言葉がそのまま知らせに出る）
      if (nr.gift) { var gid = rollCard(rollRar(nr.gift), [], null), gd = defOf(gid); S.give(gid); ex.push('記念のカード「' + esc(gd.title) + '」（' + gd.rar + '）'); }
    }
    if (mdSum) ex.push(T('メダル ' + mdSum + '枚'));      // 12/24: 「メダル 200枚」が上がった数だけ並んでいたのを、合計の1つに
    if (n) {      // 知らせは1つにまとめる（いちどに2つ以上あがった時も）: 前の会場 → 矢印 → 新しい会場
      var a = R.rank[r0], z = R.rank[r1];
      h = '<div class="swp fpop"><span class="vstep"><span class="was">' + vPic(a, 96) + '<small>' + esc(a.place) + '</small></span><i>➜</i><span class="now">' + vPic(z, 150) + '</span></span><span class="swt">🎉 会場ランクアップ！' + (n > 1 ? '<em>' + n + 'つ上がった</em>' : '') +
        '<small><b style="font-size:1.25em">' + vLab(z.venue, z.place) + '</b> へ（' + (r1 + 1) + '／' + R.rank.length + '）' + (z.gone ? '　いまは無い、昔の会場' : '') + '<span class="vm"><br>' + esc(z.memo) + '</span><br><b class="vpk">🎁 ' + ['パック +' + n].concat(ex).join('　／　') + '</b></small></span></div>';      // もらえる物は、色を変えて大きく（12/05 夕方 内田さん「いちばん大事な所。もっと目立たせる」）
      applyRank(); VS.opps = null; Snd.play('rankup', null, 2300);
    }
    return h;
  }
  // ===== メダル（12/23 内田さん「対戦で勝つとメダルがもらえる…練習を除く…留守番で戦っても…リアルで戦った方がもらえる量は多い…貯めると好きな SSSR や SSR と交換できる」）=====
  //   枚数と上限は rules.js の RULES.medal。
  //   記録の形: S.data.medal = { got: もらった合計, used: 使った合計, day: その日, away: その日に留守番へ挑んで勝った数, home: その日に自分の留守番デッキの勝ちでもらった枚数, pvp: { 相手の印: その日の試合数 } }
  //   「もらった合計」と「使った合計」を別々に持つ（残り＝差）。2台の端末で記録をそろえる時は、どちらも大きい方を取る（sync.js）＝交換で使った分が戻らない
  function medalRec() {
    var d = S.data, t = S.today(); if (!d.medal) d.medal = { got: 0, used: 0 };
    var m = d.medal; if (m.day > t) m.day = t;      /* 12/25: 先の日付の印は、今日の分として数える（時計を戻しても1日の上限が戻らない） */
    if (m.day !== t) { m.day = t; m.away = 0; m.home = 0; m.pvp = {}; }
    if (!m.pvp) m.pvp = {};
    return m;
  }
  function medalLeft() { var m = medalRec(); return Math.max(0, (m.got || 0) - (m.used || 0)); }
  function medalAdd(n) { n = Math.max(0, Math.round(n || 0)); if (n) { var m = medalRec(); m.got = (m.got || 0) + n; } return n; }
  // 強化月間（rules.js の RULES.medal.boost）。今日が期間の中なら、その行を返す（無ければ null）。日付は seaDay()＝日本の時間（確かめ用の &date= も効く）
  function medalBoost() { var L = R.medal.boost || [], t = seaDay(); for (var i = 0; i < L.length; i++) if (L[i].from <= t && t <= L[i].to && L[i].mul > 1) return L[i]; return null; }
  function howBoost() {      // 遊び方の行: 今の期間か、これから来る期間を1つ
    var L = R.medal.boost || [], t = seaDay(), b = null; for (var i = 0; i < L.length; i++) if (L[i].to >= t && L[i].mul > 1) { b = L[i]; break; }
    return b ? '<br>・強化月間の間は、対戦でもらえるメダルが ' + b.mul + ' 倍になります（会場が上がった時のメダルは、同じ枚数です）。<br>今回の期間：' + boostDay(b.from) + '〜' + boostDay(b.to) + ' <span>' + esc(b.name) + '</span>' : '';
  }
  function boostDay(t) { var p = String(t).split('-'); return (+p[1]) + '/' + (+p[2]); }
  // 知らせの1行（対戦の面・メダルの表）。強化月間でない日は ''
  function boostLine() { var b = medalBoost(); return b ? '<p class="mdboost" data-a="shHow"><span>🔥 ' + esc(b.name) + '</span><b>対戦のメダル ' + b.mul + '倍</b><small>' + boostDay(b.to) + ' まで</small></p>' : ''; }
  // 12/25: 交換に使った枚数は、端末ごとにも数える（ud）。2台をそろえている人が、同じ時に別々の札を交換した時、そろえる側（sync.js merge）が両方の分を足せるように
  //   前は「使った合計の大きい方」にそろえていたので、2台で1枚ずつ交換すると、1枚ぶんのメダルで2枚もらえた
  function devId() { var k = 'oshifes_dev' + (window.OSHI_SLOT || ''), v = ''; try { v = localStorage.getItem(k) || ''; if (!/^[a-z0-9]{6,12}$/.test(v)) { v = (Math.random().toString(36).slice(2, 10) + '000000').slice(0, 8); localStorage.setItem(k, v); } } catch (e) { v = v || 'x'; } return v; }
  function medalUse(n) { var m = medalRec(); if (!(n > 0) || medalLeft() < n) return false; m.used = (m.used || 0) + n; var k = devId(); if (!m.ud) m.ud = {}; m.ud[k] = (m.ud[k] || 0) + n; return true; }
  function fmtN(n) { return String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  // 対戦の結果でもらえるメダルを数えて、その場で足す。
  //   opp = 相手／w = 0勝ち 1負け 2引き分け／sweep = 3タテ／hadReward = この試合の前に、その日の勝ちのごほうびが残っていたか（残っていなければ「練習」）／net = リアルタイムの対人の時だけ
  //   返す値 = { n: もらった枚数, note: もらえなかった時のわけ（無ければ ''）, tag: 'cpu' | 'away' | 'pvp', sweep: 3タテの倍が付いたか, boost: 強化月間の倍（無ければ 0） }
  function medalForResult(opp, w, sweep, hadReward, net) {
    var M = R.medal, m = medalRec(), n = 0, note = '', tag;
    if (net || opp.online) {      // リアル対人: 勝ち100・負けと引き分け20。同じ相手は1日3試合まで
      tag = 'pvp';
      var key = String((opp.online !== true && opp.online) || opp.uid || opp.person || opp.name || '?').slice(0, 40)      /* 12/25: 対人の相手は番号（uid）で数える。前は名前で数えていたので、名前なしの人はみんな同じ相手になっていた */, c = m.pvp[key] || 0;
      if (c >= M.pvpSame) note = '同じ相手とのメダルは、1日' + M.pvpSame + '試合までです';
      else { m.pvp[key] = c + 1; n = w === 0 ? M.pvpWin : M.pvpLose; }
    } else if (opp.ghost || opp.official) {      // 留守番デッキに挑む: 勝ち40。1日5勝分まで
      tag = 'away';
      if (w === 0) { if ((m.away || 0) >= M.awayMax) note = '留守番の相手からのメダルは、1日' + M.awayMax + '勝分までです'; else { m.away = (m.away || 0) + 1; n = M.away; } }
    } else {      // コンピューター: その日の勝ちのごほうびの回数の中だけ（もらい終わった後は練習＝0）
      tag = 'cpu';
      if (w === 0) { if (!hadReward) note = '練習の試合では、メダルは出ません'; else n = M.cpu[opp.boss ? 'boss' : (opp.tier || 'same')] || M.cpu.same; }
    }
    var sw = !!(n && w === 0 && sweep); if (sw) n = Math.round(n * M.sweep);
    var bs = n ? medalBoost() : null; if (bs) n = Math.round(n * bs.mul);      // 12/24 強化月間: 対戦のメダルが倍（3タテの倍の後に掛ける）
    return { n: medalAdd(n), note: note, tag: tag, sweep: sw, boost: bs ? bs.mul : 0 };
  }
  // 自分の留守番デッキが勝った分（前に見た時から増えた勝ち数）。1勝10枚・1日100枚まで。返す値 = もらった枚数
  function medalForHome(newW) {
    var M = R.medal, m = medalRec(), room = Math.max(0, M.homeMax - (m.home || 0)), n = Math.min(room, Math.max(0, newW || 0) * M.home);
    var bs = n ? medalBoost() : null, pay = bs ? Math.round(n * bs.mul) : n;      // 12/24 強化月間: 1日の上限（homeMax）は、倍にする前の枚数で数える
    if (n) { m.home = (m.home || 0) + n; medalAdd(pay); }
    return pay;
  }
  // ===== 今日のミッション・来た日のスタンプ・きょうの主役（記録は端末の中だけ。日付で決まる）=====
  var MIS = { open: 'パックを1つ開ける', fight: '対戦を1回する（勝ち負けは問わない）', stage: '対戦でステージを1つ取る', song: '曲の紹介の面を1つ開く（札を押す）', win: '対戦に1回勝つ' };
  function dayNo() { var d = new Date(CK()); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); }
  function misList() { return ['open', 'fight', ['stage', 'song', 'win'][dayNo() % 3]]; }        // 3つ目は日替わり
  function misState() { var d = S.data, t = S.today(); if (d.mis && d.mis.day > t) d.mis.day = t; if (!d.mis || d.mis.day !== t) d.mis = { day: t, done: {}, got: false }; return d.mis; }
  function mission(k) {
    var m = misState(), list = misList();
    if (list.indexOf(k) < 0 || m.done[k]) return;
    m.done[k] = 1;
    if (list.every(function (x) { return m.done[x]; }) && !m.got) { m.got = true; m.note = true; S.data.packs.left += 1; }   // 3つ終わったら、おまけのパック
    S.save();
  }
  function misNote() { var m = S.data.mis; if (m && m.note) { m.note = false; S.save(); toast('🎯 今日のミッション達成！', 'おまけのパック +1'); Snd.play('stageWin', null, 200); } }
  var STAR = null;
  function starArtist() {
    if (STAR && STAR.day === S.today()) return STAR.name;
    var m = {};
    CARDS.forEach(function (c) { if (!c.fabas) m[E.act(c)] = (m[E.act(c)] || 0) + 1; });
    var list = Object.keys(m).filter(function (k) { return m[k] >= 3; }).sort();          // 札が3枚以上ある歌手から、日替わりで1組
    STAR = { day: S.today(), name: list.length ? list[(dayNo() * 7 + 3) % list.length] : null };
    return STAR.name;
  }
  function stampCheck() {
    var d = S.data, sp = d.stamp || (d.stamp = { days: 0, last: '' });
    if (sp.last >= S.today()) return;      // 12/25: >= ＝ 時計を戻しても、スタンプは増えない
    sp.days++; sp.last = S.today();
    d.days = sp.days;                                // 遊んだ日数 = スタンプの数（12/05 夜に1つにまとめた。前は7つごとに記念のカードを直接渡していた）
    var dg = R.dayGift(sp.days); if (dg) { d.gift = dg; setTimeout(function () { toast('スタンプ ' + sp.days + ' 個目のプレゼント', '今日のパックの5枚目が ' + GLAB[dg] + ' になります'); }, 900); }
    S.save();
  }
  function misPanel() {
    var m = misState(), list = misList(), n = list.filter(function (x) { return m.done[x]; }).length, sp = S.data.stamp || { days: 0 }, k = sp.days % 7, star = starArtist(), i, dots = '';
    for (i = 0; i < 7; i++) dots += '<i class="' + (i < (k === 0 && sp.days > 0 ? 7 : k) ? 'on' : '') + '">' + (i === 6 ? '🎁' : '') + '</i>';
    var own = star ? CARDS.filter(function (c) { return E.act(c) === star && S.has(c.id); }).length : 0;
    return '<div class="pn mis"><div class="msh"><b>🎯 今日のミッション</b><span class="' + (n === 3 ? 'ok' : '') + '">' + n + '／3</span></div>' +
      list.map(function (x) { return '<div class="mi' + (m.done[x] ? ' done' : '') + '"><i>' + (m.done[x] ? '✓' : '') + '</i><span>' + MIS[x] + '</span></div>'; }).join('') +
      '<p class="mrw">' + (m.got ? '🎁 達成！ おまけのパックを1つもらいました。' : '3つ終わると、<b>おまけのパック +1</b>') + '</p>' +
      '<div class="stp"><b>来た日のスタンプ</b><span class="dots">' + dots + '</span><span class="stn">7つたまると <b>' + (GLAB[R.dayGift((Math.floor(sp.days / 7) + (sp.days % 7 === 0 && sp.days > 0 ? 0 : 1)) * 7)] || 'SSR 以上') + '</b> が1枚、パックに入ります</span></div>' +      // 12/05 夜 内田さん「下に書かず、スタンプの横に書けばいい。そうすれば縮まる」
      (star ? '<div class="starl">🌟 きょうの主役　<b>' + esc(star) + '</b><small>この歌手の札は、今日の対戦で人気 +' + R.star + '（持っている札 ' + own + ' 枚）</small></div>' : '') + '</div>';
  }
  function deckOk() { var d = S.deck(); return d.cards.length === R.deckSize && E.deckWeight(d) <= R.cap; }
  function renderVs() {
    if (!deckOk()) {
      if (S.ownedList().length >= R.deckSize && deckIds().length === 0) { autoDeck(); }
      if (!deckOk()) {
        main.innerHTML = '<h1 class="t">対戦</h1><div class="pn"><p style="margin:0 0 10px">' + (S.ownedList().length < R.deckSize ? '先にパックを開けて、札を5枚集めてください。' : 'デッキが5枚そろっていない（または重さが上限をこえています）。') + '</p>' +
          '<div class="row"><button class="btn pri" data-a="nav" data-v="' + (S.ownedList().length < R.deckSize ? 'pack' : 'deck') + '">' + (S.ownedList().length < R.deckSize ? 'パックへ' : 'デッキへ') + '</button></div></div>';
        return;
      }
    }
    var me = S.deck(), P = E.deckPower(me);
    if (!VS.opps || VS.key !== vsKey()) makeOpps();
    var h = '<h1 class="t">対戦　<small class="mu">相手を選ぶ</small></h1>' + rankPanel() + boostLine() + (starArtist() ? '<p class="starl one"><span class="sth">🌟 きょうの主役</span><b>' + esc(starArtist()) + '</b><span class="stx">の札は</span><em class="stu fpop">人気 +' + R.star + '</em><span class="stx sty">（自分にも相手にも）</span></p>' : '') + '<div class="pn me">' + slotBar() + '<div class="mh"><span class="mhn" data-a="prof" style="cursor:pointer">' + crownSvg(crownLv(), 40) + '<span>' + esc(myName()) + ' のデッキ</span></span><span class="pw">総合力<b>' + P + '</b></span></div><div class="mr">' + me.cards.map(function (c, i) { return '<div style="zoom:' + (((W() - 24 - 30 - 16) / 5) / 120).toFixed(3) + '">' + C.mini({ def: c.def, stack: c.stack, oshi: me.oshi === i, pop: E.popOf(c.def, c.stack) + (me.oshi === i ? E.deckSlack(me) * R.oshiPerSlack : 0) }) + '</div>'; }).join('') + '</div></div>';
    h += (S.data.reward.left > 0 ? '<p class="rwl"><span>🎁 勝つと、その場でカードが1枚</span><b>今日はあと <i>' + S.data.reward.left + '</i> 回</b></p>'      /* 12/05 夜 内田さん「白い字で大きく・2段にしない・今日はあと◯回を目立たせる」→ 1行におさめるため「名前の下の数字が相手の強さです」は外した */ : '<div class="note" style="margin-top:10px">今日のごほうび（1日3回）は、もうもらい終わりました。対戦はできますが、カードは出ません。明日になると、また3回もらえます。' + (isTest() ? '<br><button class="btn sm" data-a="tReward" style="margin-top:8px">試作用：ごほうびの回数を戻す</button>' : '') + '</div>');      // 12/06 内田さん「ご褒美の回数を戻すボタンが残ってる・忘れ」→ 試作用の時だけ出す
    if (netOn() && INV.u && INV.u !== Online.uid && (INV.done || INV.off)) h += '<button class="btn pri wide" data-a="invAgain" style="margin:10px 0">🔗 招待してくれた人と対戦する</button>';
    h += '<div id="oppList">' + oppList(P) + '</div>';
    h += netNote();      // 対人・留守番ライブの見方（12/06 内田さん）
    h += '<p class="mu" style="margin:10px 0 0">上の「1 おはこ・2 作戦2・3 🏠 留守番」でデッキを持ちかえても、相手は変わりません。相手に合わせて、デッキを選んでください。</p><div class="row" style="margin-top:12px"><button class="btn sm" data-a="reroll">相手を入れ替える</button><button class="btn sm" data-a="nav" data-v="deck">デッキを直す</button></div>';
    h += '<p class="mu" style="margin-top:14px">戦績　' + S.data.rec.win + '勝 ' + S.data.rec.lose + '敗 ' + S.data.rec.draw + '分</p>';
    main.innerHTML = h;
    if (netOn() && !B) setTimeout(function () { if (view === 'vs' && !B && invPending()) lobbyLoop(); }, 0);      // 招待で来た人: 相手の並びを押される前に、つなぐ画面を出す
    netAfterVs();
  }
  // 相手の並び。12/06 夕方 内田さん「コンピューターの4人のところに、留守番ライブの人が何人か入る。コンピューターに変わって」「対人がいる時は、そこに更新される」
  //   → いま来ている人（対人）と留守番のデッキを、合わせて2人まで、総合力が自分にいちばん近いコンピューターと入れ替える（いちばん強い相手＝ボスは残す）
  function oppList(P) {
    var rows = VS.opps.map(function (o, i) { return { o: o, ref: String(i) }; }), hum = [];
    (VS.people || []).forEach(function (o, k) { if (hum.length < 2) hum.push({ o: o, ref: 'p' + k }); });
    (VS.ghosts || []).forEach(function (o, k) { if (hum.length < 2 && !hum.some(function (x) { return x.o.person === o.ghost; })) hum.push({ o: o, ref: 'g' + k }); });
    if (netOn() && hum.length < 2) {      // 人が足りない時は、Fabas 公式の留守番デッキで埋める
      if (!VS.offi || VS.okey !== VS.key) { VS.offi = officialGhosts(); VS.okey = VS.key; }
      VS.offi.forEach(function (o, k) { if (hum.length < 2) hum.push({ o: o, ref: 'f' + k }); });
    }
    if (hum.length) {
      // 12/10 内田さん「敵が強いか弱いかだけで、自分と同じぐらいの相手（中間の黄色と白）がいなかった。人がいない時はコンピューターを入れて」
      //   → 前は「総合力がいちばん近いコンピューター」から入れ替えていたので、同じ強さの相手が先に消えていた。
      //     強敵・同じ強さ（1人）・勝てる相手（1人）のコンピューターは残し、入れ替えるのはそれ以外だけ。入れ替える席が足りない時は、人を足して並びを長くする
      var keep = {}, kept = { same: 0, down: 0 };
      rows.forEach(function (r) { var t = r.o.tier; if (r.o.boss) keep[r.ref] = 1; else if ((t === 'same' || t === 'down') && !kept[t]) { kept[t] = 1; keep[r.ref] = 1; } });
      var drop = rows.filter(function (r) { return !keep[r.ref]; }).sort(function (a, b) { return Math.abs(a.o.power - P) - Math.abs(b.o.power - P); }).slice(0, hum.length).map(function (r) { return r.ref; });
      rows = rows.filter(function (r) { return drop.indexOf(r.ref) < 0; }).concat(hum);
      rows.sort(function (a, b) { return (b.o.boss ? 1 : 0) - (a.o.boss ? 1 : 0) || b.o.power - a.o.power; });      // いつも強い相手が上
    }
    var cpu = rows.filter(function (r) { return /^\d/.test(r.ref); }).map(function (r) { return r.o; });
    var games = S.data.rec.win + S.data.rec.lose + S.data.rec.draw, rec = games < 3 && !TUT.on ? 'down' : 'same', recDone = false, h = '';
    if (!cpu.some(function (o) { return o.tier === rec; })) rec = 'down';      // 「いい勝負」がいない段では、勝てる相手をおすすめにする
    rows.forEach(function (r) {
      var isRec = /^\d/.test(r.ref) && r.o.tier === rec && !recDone; if (isRec) recDone = true;
      h += oppRow(r.o, r.ref, isRec, P);
    });
    return h;
  }
  function paintOpp() {      // 相手の並びだけ書き直す（来ている人が変わった時・留守番を読み終えた時）
    var e = $('oppList'); if (!e || view !== 'vs' || B) return;
    var h = oppList(E.deckPower(S.deck())); if (e.innerHTML !== h) e.innerHTML = h;
  }
  // 相手の行（コンピューター・留守番ライブの相手で同じ形）。ref = 相手の番号（留守番は "g0" など）
  function oppRow(o, ref, isRec, P) {
    var top = o.deck.cards[o.deck.oshi >= 0 ? o.deck.oshi : 0], h = '';
    {
      var i = ref;
      // わくの色 = 強さ（赤 = かなり強い／黄 = 少し上／青 = いい勝負・勝ちやすい）。おすすめは太い青わくで大きく（12/05 夜 内田さん）
      h += '<div class="opp t-' + o.tier + (o.boss ? ' boss' : '') + (isRec ? ' isrec' : '') + (o.ghost || o.official ? ' gho' : '') + (o.person ? ' per' + (VS.pnew && Date.now() - (VS.pnew[o.person] || 0) < 5000 ? ' arr' : '') : '') + '"><div class="av" style="zoom:.5">' + C.mini({ def: top.def, stack: top.stack }, { noTrait: true }) + '</div><div class="nm"><b>' + (o.icon ? '<span class="rvi">' + o.icon + '</span>' : '') + esc(o.name) + '</b><small><span class="feel f-' + o.tier + '">' + o.label + '</span>' + (isRec ? '<em class="rec">👍 おすすめ</em>' : '') + oppTag(o) + rvTag(o) + '</small></div>' +      // 会場の行は、下の段（相手のデッキ・絆）の下へ移した（12/05 夜 内田さん）／12/06 昼 内田さん「名前の横におすすめがあると、長い名前でおかしくなる。名前は上・下の段に おすすめ と コンピューター。全部この形に」
        // 12/05 夕方 内田さん「縦に長すぎる。勝つと…は横に長く、申し込むボタンと同じ高さに」→ ごほうび・総合力・申し込む を1段に並べる
        '<div class="orow">' + (S.data.reward.left > 0
          ? '<span class="rw"><span><i>🎁 勝つと</i> <b class="rr">' + (o.boss || o.power > P ? 'SR 以上' : 'R 以上') + '</b> が1枚' + (o.boss ? '<em>SSR・SSSR が出やすい</em>' : '') + '</span><b class="fw">ファン +' + R.fanGain(curRank(), o.tier, 'win', false) + ' 人</b></span>'
          // 今日のごほうびをもらい終わった後は「練習」と書く（カードは出ない・ファンはふえる）。12/05 夕方 内田さん「3回の後はごほうびが無いので、ボタンを練習にした方がいい」
          : '<span class="rw prac"><span><i>🎯 練習</i> カードは出ません<em>（今日の分はもらい終わり）</em></span><b class="fw">ファン +' + R.fanGain(curRank(), o.tier, 'win', false, true) + ' 人</b></span>') +
        // 12/05 夜 内田さん「相手の総合力の数字の上に、相手の王冠を。見た感じで、どのくらい集めている相手か分かる」
        //   相手はコンピューターで札の数を持たないので、自分の王冠の段を基準に、強さの札で決める（強敵 +2・少し上 +1・同じ強さ 0・少し下 −1。0〜7 の中におさめる）
        '<div class="pwv ' + (o.power > P ? 'up' : (o.power < P ? 'dn' : '')) + '">' + crownSvg(oppCrown(o), 54) + '<b>' + o.power + '</b><small>総合力</small></div><button class="btn pri go' + (S.data.reward.left > 0 ? '' : ' prac') + '" data-a="fight" data-v="' + i + '">' + (S.data.reward.left > 0 ? '対戦を<br>申し込む' : '練習で<br>対戦する') + '</button></div>' + oppPeek(o, i) + (o.ghost ? '<p class="ghr">この人の留守番デッキの成績　' + o.gw + '勝 ' + o.gl + '敗</p>' : '') + (o.official ? '<p class="ghr">Fabas 公式の留守番デッキ（' + o.official + '）</p>' : '') + '</div>';
    }
    return h;
  }

  // ================= 対戦（盤） =================
  var B = null;
  // 歌詞ボタン（12/23）: 対戦中は出さない（コンピューター戦も対人戦も同じ）。結果が出た後は出す
  C.lyricOk = function () { return !(B && B.st && !B.st.over); };
  // Fabas の曲だけ: ゲームの中の面で歌詞を出す（作詞・作曲 うっちーP 本人。歌詞は js/lyrics.js の fabas に入っている曲だけ）
  function showLyric(id) {
    var def = defOf(id), L = window.LYRICS, x = L && def && L.fabas[def.orig || def.id]; if (!x || !C.lyricOk()) return;
    var p = document.getElementById('lyrp'); if (!p) { p = document.createElement('div'); p.id = 'lyrp'; p.className = 'lyrp'; document.body.appendChild(p); }
    p.innerHTML = '<div class="lyrb"><button class="x" data-a="lyricX">✕</button><p class="lyh">歌詞</p><h3>' + esc(def.title) + '</h3><p class="lya">' + esc(def.artist) + '</p>' +
      '<div class="lyt">' + esc(x.text) + '</div><p class="lyc">' + esc(x.credit || '作詞・作曲 うっちーP') + '</p><button class="btn wide" data-a="lyricX">✕ とじる</button></div>';
    p.hidden = false; p.scrollTop = 0;
  }
  function startBattle(i, net) {
    var o = typeof i === 'object' ? i : oppRef(i), me = net ? net.me : S.deck();
    if (!o) return;
    B = { opp: o, me: me, myPower: E.deckPower(me), st: E.newMatch([me, o.deck], net ? net.fx : AI.pickFx(), net ? net.seed : undefined), venue: o.venue || 'fes', place: o.place || '', sel: { i: -1, s: -1 }, rec: null, busy: false, aiMem: {}, fresh: [], hideRes: {}, freshRes: {}, cards: me.cards.concat(o.deck.cards).map(function (c) { return c.def.id; }) };
    B.st.venue = B.venue;
    if (net && B.st.skSeed !== undefined) B.st.skTag = [net.side, 1 - net.side];      // 対人: 必殺技の抽選の印を、両方の端末でそろえる（自分の側の番号）＝どちらの画面でも同じ結果
    skillPreload();      // 12/23 必殺技の動画（試し版の時だけ。その試合で使う分だけ）
    btPreload();         // 12/23 対戦の演出の動画（ぶつかり・紙吹雪・花火）
    if (o.edge && !net) B.st.edge = [0, o.edge];      // 12/17 貫禄（強敵・少し上の相手だけ。makeOpps）
    B.st.star = net ? (net.star || null) : starArtist();      // 人と対戦の時は、待っていた側の「きょうの主役」にそろえる（両方の盤を同じにするため）
    if (net) { B.net = net; netStart(); }
    bt.hidden = false; document.body.style.overflow = 'hidden';
    Snd.bgm(true);                                   // BGM は対戦の間だけ（選んでいない時は何も流れない）
    renderBattle();
    if (net) toast('人と対戦　' + vLab(B.venue, B.place), '1手 60秒。迷ったら「おまかせ」→「決定」');      // 人と対戦は持ち時間があるので、はじめての説明の面は出さない
    else if (S.data.rec.win + S.data.rec.lose + S.data.rec.draw === 0) firstGuide();
    else if (o.line) toast('<span class="rvi">' + o.icon + '</span><b>' + esc(o.name) + '</b><span class="rvq">「<i>' + esc(o.line) + '</i>」</span>', vLab(B.venue, B.place) + ' でフェス開始', true);      // 12/17 キャラのひとこと
    else toast(vLab(B.venue, B.place) + ' でフェス開始', '昼 → 夕方 → 夜 の順に決着。2つ取った方の勝ち');
  }
  // はじめての対戦の前に、覚える決まり3つだけを見せる
  function firstGuide() {
    ov2.className = 'ov';
    if (TUT.on) {      // 12/25: 道案内の間は、決まりを1つと「おまかせ→決定」だけ（二重の長い説明にしない）
      ov2.innerHTML = '<div class="bd how bth tutfg"><h3 style="font-size:21px">はじめての対戦</h3><div class="pn"><h3>ステージを2つ取った方の勝ち</h3></div><p class="easy1"><b>「おまかせ」→「決定」を5回押すだけ</b>でも遊べます。</p><button class="btn pri wide" data-a="close2">はじめる</button></div>';
      ov2.hidden = false; return;
    }
    ov2.innerHTML = '<div class="bd how bth"><h3 style="font-size:21px">はじめての対戦</h3><p class="mu" style="margin:0 0 4px">きょうの会場は <b style="color:#f6df9a">' + vLab(B.venue, B.place) + '</b>。覚えることは3つだけです。</p><p class="easy1">むずかしく考えなくて大丈夫です。<b>「おまかせ」→「決定」を5回押すだけ</b>でも遊べます。</p>' +
      '<div class="pn"><h3>1. ステージを2つ取った方の勝ち</h3><p>ステージは「昼の部・夕方の部・夜の部」の3つ。毎ターン、札を1枚えらんで、好きなステージに出します。そのステージに置いた札の<b>人気（札の右上の大きい数字）の合計</b>が多い方が、そのステージを取ります。</p></div>' +
      '<div class="pn"><h3>2. 昼 → 夕方 → 夜 の順に決着</h3>' + flowHtml(null) + '<p>3つのステージには、はじめからどこへでも出せます。早く決着するステージから取りに行くか、夜の部にためるかが、かけひきです。</p></div>' +
      '<div class="pn"><h3>きょうの会場の効き目「' + R.venue[B.venue].name + '」</h3><p>' + C.marks(R.venue[B.venue].text) + '。3つのステージぜんぶで、あなたにも相手にも効きます。ステージごとの「お題」は、これとは別に毎回変わります。</p></div>' +
      '<div class="pn"><h3>3. 印の相性</h3>' + kindBlock(200) + '</div>' +
      '<p class="mu" style="margin:10px 0">迷ったら「おまかせ」を押すと、おすすめの札と置き場所を選んでくれます。見方は、対戦の画面にいつも出ています。</p><button class="btn pri wide" data-a="close2">はじめる</button></div>';
    ov2.hidden = false;
  }
  function fxText(fx) { var v = R.fx[fx.type]; return C.marks(fx.text.replace('{v}', v)); }
  var SICON = ['☀️', '🌇', '🌙'];
  // 印の相性の図（輪）。矢印の先の印に強い。4つを 上・右・下・左 に置く（12/04 内田さん「東西南北のような図で、パッと分かるように」）
  function kindWheel(sz, mini) {
    var pos = { heart: [130, 40], drop: [220, 130], mega: [130, 220], flame: [40, 130] }, order = ['heart', 'drop', 'mega', 'flame'], h = '';
    var arc = [['M163 46 A90 90 0 0 1 214 97', 217, 103, 64], ['M214 163 A90 90 0 0 1 163 214', 157, 217, 154], ['M97 214 A90 90 0 0 1 46 163', 43, 157, 244], ['M46 97 A90 90 0 0 1 97 46', 103, 43, 334]];
    arc.forEach(function (a) { h += '<path d="' + a[0] + '" fill="none" stroke="#f6df9a" stroke-width="7" stroke-linecap="round"/><path d="M-9-11 L10 0 L-9 11Z" fill="#f6df9a" transform="translate(' + a[1] + ' ' + a[2] + ') rotate(' + a[3] + ')"/>'; });
    order.forEach(function (k) {
      var t = C.KIND[k], q = pos[k];
      h += '<g transform="translate(' + q[0] + ' ' + q[1] + ')"><circle r="30" fill="#15171d"/><circle r="27" fill="' + t.m + '" stroke="#fff" stroke-width="2.5"/><g transform="translate(-17 -17) scale(1.42)" fill="#fff" color="#fff">' + t.ic.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '') + '</g></g>';
    });
    var tx = function (x, y, t, fs, c) { return '<text class="frnd" x="' + x + '" y="' + y + '" text-anchor="middle" font-size="' + (fs || 14) + '" font-weight="900" fill="' + (c || '#f0ede6') + '">' + t + '</text>'; };
    if (mini === 'hd') return '<svg class="kwh" viewBox="0 0 260 260" style="width:' + sz + 'px;height:' + sz + 'px;display:block">' + h + '</svg>';      // 頭の欄用（字なし）
    if (mini) return '<svg class="kwh" viewBox="0 0 260 260" style="width:' + sz + 'px;height:auto;display:block">' + h + tx(130, 124, '矢印の先に', 24, '#f6df9a') + tx(130, 156, '強い', 30, '#f6df9a') + '</svg>';
    h += tx(130, 88, 'ハート') + tx(130, 181, 'メガホン') + tx(88, 135, '炎') + tx(170, 135, 'しずく');
    return '<svg class="kwh" viewBox="0 0 260 286" style="width:' + (sz || 200) + 'px;max-width:100%;height:auto">' + h + tx(130, 276, '矢印の先の印に強い', 17, '#f6df9a') + '</svg>';
  }
  function kindBlock(sz, short) {
    var k = C.kindIcon;
    if (short) return '<div class="kwrap">' + kindWheel(sz) + '<p>同じターンに同じステージへ出すと「ぶつかり」。勝った札の人気が+' + R.clash + '。</p></div>';
    return '<div class="kwrap">' + kindWheel(sz) + '<p>同じターンに同じステージへ出すと「ぶつかり」。<b>矢印の先の印に強く</b>、勝った札の人気が+' + R.clash + '。<br>例：' + k('heart') + ' は ' + k('drop') + ' に強く、' + k('flame') + ' に弱い。</p></div>';
  }
  // フェスの流れ（どのターンで、どのステージが決着するか）。st があれば今のターンに印を付ける
  function flowHtml(st) {
    var h = '<ol class="tl">', close = st ? st.stages.map(function (g) { return g.close; }) : [3, 4, 5], turn = st ? Math.min(st.turn, R.turns) : 0;
    for (var t = 1; t <= R.turns; t++) {
      var cs = []; close.forEach(function (c, s) { if (c === t) cs.push(SICON[s] + STAGE_NAMES[s]); });
      h += '<li class="' + (st && (t < turn || st.over) ? 'past' : (t === turn ? 'now' : '')) + (cs.length ? ' cl' : '') + '"><i>' + t + '</i><span>' + (cs.length ? '<b>' + cs.join('・') + '</b> が決着' : '札を出すだけ') + '</span></li>';
    }
    return h + '</ol>';
  }
  // 対戦の横の説明。広い画面では左右にいつも出す。せまい画面では「？見方」で開く
  function helpLeft() {
    return '<div class="hp"><h4>印の相性</h4>' + kindBlock(168, true) + '</div>' +
      '<div class="hp"><h4>札の数字の見方</h4><ul class="lg">' +
      '<li><span class="wt">3</span><div><b>重さ</b>（左上の黒い丸）<br>強い札ほど重い。デッキは5枚で合計' + R.cap + 'まで。</div></li>' +
      '<li><b class="pp">8</b><div><b>人気</b>（右上の大きい数字）<br>これの合計で、ステージの勝ち負けが決まる。</div></li>' +
      '<li>' + C.kindIcon('heart') + '<div><b>印</b>（数字の右の丸）<br>上の図の相性に使う。</div></li>' +
      '<li><span class="scx"><i class="o">11</i><i class="m">7</i></span><div><b>ステージの点</b><br>赤＝相手、青＝あなた。押すと、足し算の内訳が見られる。</div></li>' +
      '<li><span class="fit pv" style="margin:0"><span class="up"><b>8</b></span></span><div><b>置くと◯</b><br>そこに置いた時の人気の見こみ。お題・会場・絆・特性こみ。ぶつかりは相手しだいなので入っていない。</div></li></ul></div>';
  }
  function helpRight() {
    var st = B.st, v = B.venue, bs = E.deckBonds(B.me);
    var h = '<div class="hp"><h4>きょうの会場</h4><p class="vn">' + vLab(v, B.place) + '</p><p>' + Venue.notes[v] + '同じ会場の、昼・夕方・夜の3つの出番で勝負します。</p><p class="vfx"><b>会場の効き目「' + R.venue[v].name + '」</b><br>' + C.marks(R.venue[v].text) + '（3つのステージぜんぶ・相手にも効く）</p></div>' +
      (st.star ? '<div class="hp"><h4>🌟 きょうの主役</h4><p><b>' + esc(st.star) + '</b> の札は、人気 +' + R.star + '（自分にも相手にも）。主役は毎日かわります。</p></div>' : '') +
      '<div class="hp"><h4>フェスの流れ</h4>' + flowHtml(st) + '<p>3つのステージには、はじめからどこへでも出せます。<b>2つ取った方の勝ち</b>。3つとも取る（3タテ）と、ごほうびにいいカードが出やすくなります。</p></div>';
    h += '<div class="hp"><h4>あなたのデッキの絆</h4>' + (bs.length ? '<ul class="bl">' + bs.map(function (b) { return '<li><b>' + esc(b.type === 'word' ? '称号「' + R.bondWords[b.key] + '」' : b.name) + '</b>' + (b.type === 'word' ? '' : ' ' + esc(b.key)) + ' ×' + b.n + '</li>'; }).join('') + '</ul><p><b>同じステージに並べると</b>、人気が足されます。手札の「絆」の印が目じるし。</p>' : '<p>いまのデッキに絆はありません。同じ歌手・同じ年・同じ称号の札を入れると、同じステージに並べた時に人気が足されます。</p>') + '</div>' +
      '<div class="hp"><h4>相手の手札</h4><p>中身は見えません（枚数だけ）。出した札は、決定のあとに同時にめくります。</p></div>';
    return h;
  }
  // 札が、そのステージのお題に合うか（合うと人気が上がる）
  function fxMatch(def, fx) {
    if (fx.type === 'kind') return def.kind === fx.kind;
    if (fx.type === 'word') return def.words.indexOf(fx.word) >= 0;
    if (fx.type === 'era') return !!def.year && def.year >= fx.from && def.year <= fx.to;
    if (fx.type === 'light') return R.weight[def.rar] <= 2;
    if (fx.type === 'heavy') return R.weight[def.rar] >= 3;
    return false;
  }
  // そのステージに置いてある自分の札と、絆になるか
  function bondHint(def, st, s) {
    return st.stages[s].cards[0].some(function (p) {
      var d = p.inst.def;
      if (!d.fabas && !def.fabas && E.act(d) === E.act(def)) return true;
      if (d.year && def.year && d.year === def.year) return true;
      return d.words.some(function (w) { return R.bondWords[w] && def.words.indexOf(w) >= 0; });
    });
  }
  // 手札の札（対戦で要る情報をぜんぶ載せる。12/04 内田さん「数字と印だけでは足りない」）
  // 置けるステージごとの見こみ（人気がいくつになるか）。いちばん高い所に best の印
  function previews(st, i) {
    if (st.over) return [];
    var out = E.legalStages(st, 0).map(function (s) { var p = E.preview(st, 0, i, s); p.s = s; return p; }), mx = -99;
    out.forEach(function (p) { if (p.card > mx) mx = p.card; });
    out.forEach(function (p) { p.best = out.length > 1 && p.card === mx; });
    return out;
  }
  function pvChips(st, i, x) {
    return previews(st, i).map(function (p) {
      var a = fxMatch(x.def, st.stages[p.s].fx), b = bondHint(x.def, st, p.s);
      return '<span class="' + (p.card > x.pop ? 'up' : (p.card < x.pop ? 'dn' : '')) + (p.best ? ' best' : '') + '"' + (a || b ? ' title="' + (a ? 'お題に合う ' : '') + (b ? '絆になる' : '') + '"' : '') + '>' + SICON[p.s] + '<b>' + p.card + '</b>' + (a || b ? '<i>' + (a ? 'お題' : '') + (b ? '絆' : '') + '</i>' : '') + '</span>';
    }).join('');
  }
  // 手札の札（対戦で要る情報をぜんぶ載せる。12/04 内田さん「数字と印だけでは足りない」）
  function handTile(x, st, i) {
    var d = x.def, t = C.traitText(d, x.stack), pop = x.pop !== undefined ? x.pop : E.popOf(d, x.stack), fit = pvChips(st, i, x);
    return '<div class="dc ht r-' + d.rar.toLowerCase() + '">' + (x.oshi ? '<span class="ob">推し</span>' : '') + (x.stack ? '<span class="sb">重ね' + x.stack + '</span>' : '') +
      '<div class="di"><div class="dt"><span class="wt">' + R.weight[d.rar] + '</span><span class="rr">' + d.rar + '</span><span class="pp' + (pop > R.pop[d.rar] ? ' up' : '') + '">' + pop + '</span>' + C.kindIcon(d.kind) + '</div>' +
      '<div class="da">' + C.miniArt(d, x.stack) + '</div><p class="tt">' + esc(d.title) + '</p><p class="ta">' + esc(d.artist) + '</p>' +
      '<p class="tg2">' + (d.year && (d.words || []).indexOf(d.year + '年') < 0 ? '<span>' + d.year + '年</span>' : '') + (d.words || []).map(function (w) { return '<span' + (R.bondWords[w] ? ' class="bw"' : '') + '>' + esc(w) + '</span>'; }).join('') + '</p>' +
      (t.name ? '<div class="tr"><b>' + (t.oh ? '★ ' : '') + esc(t.name) + '</b><span>' + t.text + '</span></div>' : '') +
      (fit ? '<p class="fit pv"><small>置くと</small>' + fit + '</p>' : '') + '</div></div>';
  }
  function wideBt() { return window.innerWidth >= 1240; }
  function renderBattle() {
    var st = B.st, iw = window.innerWidth, ih = window.innerHeight, row = iw >= 1000, canWide = iw >= 1480, wide = canWide && S.data.sideOn === true, dkh = B.dkh || 296;      // 左右の説明の箱は、はじめは出さない（12/05 夜 内田さん「やり込みたい人が出せばいい。オン・オフのボタンで」）
    var w = row ? (wide ? Math.min(iw - 552, 1180) : Math.min(iw - 16, 1100)) : W(), colW = (w - 16 - 12) / 3 - 12;
    var zz = row ? Math.max(0.5, Math.min(1.15, (colW - 6) / 368, (ih - (wide ? 122 : (ih <= 880 ? 150 : 172)) - dkh - (ih <= 880 ? 200 : 236)) / 264)) : Math.max(0.6, Math.min(1.5, colW / 120, (ih - 600) / 396)), zh = ((w - 16 - 4 * 5) / 5) / 120;
    var ovl = row ? 0 : Math.round((132 - 33) * zz), zmin = Math.round((row ? 132 : 198) * zz);
    var turn = Math.min(st.turn, R.turns), v = B.venue, h = '', k = C.kindIcon, ar = '<i class="ar">▶</i>';
    if (!B.vsvg) {      // 会場ごとの絵（12/06 夜）。会場の名前が分からない相手（人との対戦など）は、今までの4種類の絵
      var pk = Venue.picOf[B.place], pi = -1; R.rank.forEach(function (q, j) { if (q.place === B.place) pi = j; });
      B.vsvg = [0, 1, 2].map(function (t) { return pk && pi >= 0 ? Venue.stage(pk, pi, t) : Venue.svg(v, t); });
    }
    if (wide) h += '<aside class="bside l">' + helpRight() + '</aside><aside class="bside r">' + helpLeft() + '</aside>';
    h += '<div class="bin"><div class="bar"><button class="quit" data-a="quit">✕</button><span class="vchip">' + Venue.icons[v] + (row ? ' ' + esc(B.place || Venue.names[v]) : '') + '</span><div class="trk">';
    for (var t = 1; t <= R.turns; t++) {
      var cs = ''; st.stages.forEach(function (g2, s2) { if (g2.close === t) cs += SICON[s2]; });
      h += '<span class="tk' + (t < turn || st.over ? ' past' : (t === turn ? ' now' : '')) + '"><i>' + t + '</i><small>' + (cs ? cs + '決着' : '&nbsp;') + '</small></span>';
    }
    h += '</div>' + (B.net ? '<span class="ntm" id="nTm">' + netClock() + '</span>' : '') + (canWide ? '<button class="btn sm hb sdsw' + (wide ? ' on' : '') + '" data-a="sideTog">説明 <b>' + (wide ? 'ON' : 'OFF') + '</b></button>' : '') + (wide ? '' : '<button class="btn sm hb" data-a="btHelp">？見方</button>') + '</div>';
    // 12/05 夜 内田さん: ターンと取ったステージは、夕方の部の真上（まん中）に大きく。会場の効き目もそこへ。相手の行（who）の3つの列のまん中に入れる
    var scb = '<div class="scb"><span class="s1"><span class="tn">ターン <b>' + turn + '</b>／' + R.turns + '</span><span class="sw"><span class="swl">取ったステージ　</span>あなた <b class="m">' + st.wins[0] + '</b> － <b class="o">' + st.wins[1] + '</b> 相手</span></span><small class="vfx">会場の効き目「' + R.venue[v].name + '」' + C.marks(R.venue[v].text) + '</small></div>';
    if (!wide) h += '<div class="kmini" data-a="btHelp">' + kindWheel(row ? 104 : 92, true) + '</div>';
    // 相手の手札は伏せる。この型のゲームは、相手の手札は枚数だけ見せるのがふつう（12/04 内田さん「見えていると戦略性が無い」）
    h += '<div class="who who2"><div class="wl"><span class="wn">' + esc(B.opp.name) + oppTag(B.opp) + '</span><span class="ohand"><span class="ohc">' + (function () { var sn = oppSeen(B.opp), hd = st.hands[1].slice().sort(function (x, y) { return (sn.indexOf(y.def.id) >= 0) - (sn.indexOf(x.def.id) >= 0); });      // 分かっている札（相手を選ぶ面で見えていた3枚）は表で見せる。大きさは前の倍（12/05 夜 内田さん）
        return hd.map(function (c) { return sn.indexOf(c.def.id) >= 0 ? '<div class="see" style="zoom:.58" data-a="card" data-v="' + c.def.id + '">' + C.mini({ def: c.def, stack: c.stack }, { noTrait: true }) + '</div>' : '<div style="zoom:.58">' + C.miniDown() + '</div>'; }).join(''); })() + '</span>' + '</span>' + oppHint(st) + '</div>' + scb + '<span class="pwn">' + crownSvg(oppCrown(B.opp), 50) + '総合力 <b>' + B.opp.power + '</b></span></div>';
    var legal = (!st.over && B.sel.i >= 0 && !B.busy) ? E.legalStages(st, 0) : [];
    h += '<div class="stages">';
    for (var s = 0; s < 3; s++) {
      var g = st.stages[s], sc = E.stageScore(st, s, true), shown = g.closed && !B.hideRes[s], can = legal.indexOf(s) >= 0, left = g.close - turn;
      var lead = g.closed && shown ? g.winner : E.leader(sc);
      h += '<div class="stg s' + s + (can ? ' can' : '') + (B.sel.s === s ? ' pick' : '') + (shown ? ' closed' + (g.winner === 0 ? ' won' : '') : '') + '" data-a="stage" data-v="' + s + '">' +
        '<div class="sky">' + B.vsvg[s] + '</div><div class="sh"><b><i class="sic">' + SICON[s] + '</i>' + STAGE_NAMES[s] + '</b><span class="cl' + (shown ? ' done' : (left <= 0 ? ' now' : (left === 1 ? ' soon' : ' far'))) + '">' + (shown ? '決着ずみ' : (left <= 0 ? (row ? 'このターンで決着！' : 'いま決着！') : 'あと' + left + 'ターン' + (row ? 'で決着' : ''))) + '</span></div>' +
        '<div class="fxb"><small>お題</small><b>' + esc(g.fx.name) + '</b><span>' + fxText(g.fx) + '</span></div>';
      h += '<div class="zone zo" style="--ov:' + ovl + 'px;min-height:' + zmin + 'px">' + zoneHtml(sc.rows[1], 1, s, zz, can) + '</div>';
      h += '<div class="sc" data-a="bd" data-v="' + s + '"><span class="o' + (lead === 1 ? ' lead' : '') + '"><small>相手</small><b>' + sc.tot[1] + '</b></span><i>' + (row ? 'うちわけ ›' : '内訳›') + '</i><span class="m' + (lead === 0 ? ' lead' : '') + '"><small>あなた</small><b>' + sc.tot[0] + '</b></span></div>';
      // 「ここに置く」は、点数のすぐ下のいつも同じ所に出す（札が3枚になっても見える。12/04 内田さん「3枚目の時に置く場所が出ない」）
      var pv = can ? E.preview(st, 0, B.sel.i, s) : null, pb = pv ? st.hands[0][B.sel.i].pop : 0;
      h += '<div class="put' + (can ? '' : ' off') + (B.sel.s === s ? ' on' : '') + '">' + (B.sel.s === s ? '✓ ' : '▼ ') + (pv ? 'ここに置くと <b class="pvn' + (pv.card > pb ? ' up' : (pv.card < pb ? ' dn' : '')) + '">' + pv.card + '</b>' + (row ? '<small>あなたの合計 ' + pv.before + ' → ' + pv.after + '</small>' : '') : 'ここに置く') + '</div>';
      var ghost = (B.sel.s === s && B.sel.i >= 0 && !B.busy) ? '<div class="zc ghost" style="zoom:' + zz.toFixed(3) + '">' + C.mini(st.hands[0][B.sel.i], pv ? { pop: pv.card, up: pv.card > pb } : null) + '</div>' : '';
      h += '<div class="zone zm' + (can ? ' drop' : '') + '" style="--ov:' + ovl + 'px;min-height:' + zmin + 'px">' + zoneHtml(sc.rows[0], 0, s, zz, can) + ghost + '</div>';
      if (shown) h += '<span class="res ' + (g.winner === 0 ? 'w' : (g.winner === 1 ? 'l' : 'd')) + (B.freshRes[s] ? ' fresh' : '') + '">' + (g.winner === 0 ? '<i class="ry"></i><b class="fpop">勝利！</b><small>あなたの勝ち</small>' : (g.winner === 1 ? '<b>相手の勝ち</b>' : '<b>引き分け</b>')) + '</span>';
      h += '</div>';
    }
    h += '</div></div>';
    // 下の操作の所
    var say, sel = B.sel.i >= 0 ? st.hands[0][B.sel.i] : null;
    if (st.over) say = '<div class="tx"><b>試合が終わりました</b></div>';
    else if (B.busy) say = B.wait ? '<div class="tx"><b>相手が選ぶのを待っています…</b><span>そろったら、同時にめくります。</span></div>' : '<div class="tx"><b>同時にめくります…</b></div>';
    else if (!sel) {
      // 勝ち負けが先に決まった時の言葉（12/05 夜 内田さん「もう勝てない時は、そこで終わってもいい」）。
      //   相手が2つ取った = もう負け → のこりの札は自動で出して、すぐ結果へ／こちらが2つ取った = 3タテをねらえる／勝ちは無いが引き分けは残っている = そう伝える
      var openN = 0; for (var sq = 0; sq < 3; sq++) if (!st.stages[sq].closed) openN++;
      if (st.wins[1] >= 2) {
        say = '<div class="tx"><b>この試合は負けが決まりました</b><span>のこりの札は自動で出して、結果へ進みます。</span></div>';
        if (!B.autoEnd) { B.autoEnd = 1; setTimeout(function () { if (B && B.st === st && !st.over && !B.busy) { omakase(); go(); } }, 1100); }
      }
      else if (st.wins[0] >= 2) say = '<div class="tx"><b>勝ちが決まりました！</b><span>のこりのステージも取れば、完全勝利（3タテ）です。札を押す → 「ここに置く」 → 決定。</span></div>';
      else if (st.wins[0] + openN < 2 && openN > 0 && st.wins[0] + openN >= st.wins[1]) say = '<div class="tx"><b>まだ勝てます。のこりを取れば、取った数が同じになります</b><span>その時は、3つのステージの人気の合計が多い方の勝ちです。札を押す → 「ここに置く」 → 決定。</span></div>';
      else say = '<div class="tx"><b>出す札を選んでください</b>' + (((S.data.stamp || {}).days || 0) <= 3 ? '<span>下の札を押す → ステージの「ここに置く」を押す → 決定。迷ったら「おまかせ」。</span>' : '') + '</div>';      // 案内の文は、遊んだ日が3日までの人にだけ出す（12/05 夜 内田さん「3試合だと1日で終わる。3日やった人には出さなくていい」）
    }
    else {
      var det = '';
      if (!row) {       // スマホ: 選んだ札の中身（歌手・言葉・特性・得なステージ）をここに出す
        var tt = C.traitText(sel.def, sel.stack), tip = '';
        for (var s3 = 0; s3 < 3; s3++) { if (st.stages[s3].closed) continue; var fa = fxMatch(sel.def, st.stages[s3].fx), fb = bondHint(sel.def, st, s3); if (fa || fb) tip += '　' + SICON[s3] + (fa ? 'お題' : '') + (fb ? '絆' : ''); }
        det = '<span>' + esc(sel.def.artist) + '｜' + sel.def.words.map(esc).join('・') + '</span><span>' + (tt.name ? (tt.oh ? '★' : '') + esc(tt.name) + '：' + tt.text : '') + '</span><span class="fit pv"><small>置くと</small>' + pvChips(st, B.sel.i, sel) + '</span>';
      }
      say = '<div class="tx"><b>' + esc(sel.def.title) + (B.sel.s >= 0 ? ' を ' + SICON[B.sel.s] + STAGE_NAMES[B.sel.s] + ' に出す' : (row ? '　→ 置くステージを選んでください' : '')) + '</b>' + (row ? (B.sel.s >= 0 ? '<span>よければ「決定」。札をもう一度押すと選び直せます。</span>' : '') : det) + '</div><button class="btn sm" data-a="card" data-v="' + sel.def.id + '">カードを大きく</button>';
    }
    h += '<div class="dock"><div class="din">' + (row ? '' : '<div class="say">' + say + '</div>') + '<div class="hand">' + st.hands[0].map(function (x, i) {
      return '<div class="hc' + (B.sel.i === i ? ' sel' : '') + (B.rec && B.rec.i === i && B.sel.i === i ? ' rec' : '') + '" data-a="hand" data-v="' + i + '"' + (row ? '>' + handTile(x, st, i) : ' style="zoom:' + zh.toFixed(3) + '">' + C.mini(x)) + '</div>';
    }).join('') + '</div><div class="acts"><span class="mine"><small>あなた<br>総合力</small><b>' + B.myPower + '</b></span>' + (row ? '<div class="say">' + say + '</div>' : '') + '<button class="btn" data-a="omakase"' + (B.busy || st.over ? ' disabled' : '') + '>おまかせ</button><button class="btn pri" data-a="go"' + (B.sel.i >= 0 && B.sel.s >= 0 && !B.busy ? '' : ' disabled') + '>決定</button></div></div></div>';
    var oh = bt.querySelector('.hand'), sl = oh ? oh.scrollLeft : 0;
    bt.className = 'bt' + (row ? ' row' : '') + (wide ? ' wide' : '') + (!row && ih < 800 ? ' short' : '');
    bt.style.setProperty('--bw', w + 'px');
    bt.innerHTML = h;
    var nh = bt.querySelector('.hand'), dk = bt.querySelector('.dock');
    if (nh && sl) nh.scrollLeft = sl;
    if (dk) { bt.style.setProperty('--dk', dk.offsetHeight + 'px'); var first = !B.dkh; B.dkh = dk.offsetHeight; if (first && Math.abs(B.dkh - 296) > 6) return renderBattle(); }
    fitPortrait(bt, dk, row);
  }
  // 12/06 内田さん「スマホで対戦…自分のカードを置いた場所が見えない」: スマホの縦はアドレスバーの分だけ背が低く、
  //   ステージの下半分（自分の札の列と「ここに置く」）が下の手札の枠の裏に入っていた。
  //   縦の時は、上の部分（相手・ステージ）を手札の枠の上にちょうど収まる大きさへ縮める（形は変えない）。
  // 12/25: 背の低いパソコン（1366x768 など）の横並びでも、手札の帯が置いた札に重なったので、同じ縮め方を使う
  function fitPortrait(bt, dk, row) {
    var bin = bt.querySelector('.bin'), stg = bt.querySelector('.stages');
    if (!bin || !stg) return;
    bin.style.zoom = ''; bin.style.maxWidth = '';
    if (!dk) return;
    var need = stg.getBoundingClientRect().bottom + bt.scrollTop + 6, avail = window.innerHeight - dk.offsetHeight;
    var z = need > avail ? Math.max(0.6, avail / need) : 1;
    if (row) {      // 12/25: 同じ画面の大きさの間は、いちばん小さい倍率のまま（選ぶたびに盤が伸び縮みしないように）。横幅は縮めない
      var size = window.innerWidth + 'x' + window.innerHeight;
      if (B.fitAt === size) z = Math.min(z, B.fitZ); B.fitAt = size; B.fitZ = z;
      if (z < 1) bin.style.maxWidth = Math.round(parseFloat(bt.style.getPropertyValue('--bw')) / z) + 'px';
    }
    if (z < 1) { bin.style.zoom = z.toFixed(3); bt.scrollTop = 0; }
  }
  function zoneHtml(rows, side, s, zz, place) {
    return rows.map(function (r, j) {
      var fresh = B.fresh.some(function (f) { return f.side === side && f.s === s && f.p === r.p; });
      return '<div class="zc' + (fresh ? ' fresh' : '') + '" ' + (place ? 'data-a="stage" data-v="' + s + '"' : 'data-a="card" data-v="' + r.p.inst.def.id + '"') + ' style="zoom:' + zz.toFixed(3) + ';z-index:' + (j + 1) + '">' + C.mini(r.p.inst, { pop: r.total, up: r.total > R.pop[r.p.inst.def.rar] }) + '</div>';
    }).join('');
  }
  function pickHand(i) {
    if (B.busy || B.st.over) return;
    if (B.sel.i === i) B.sel = { i: -1, s: -1 }; else { B.sel.i = i; var l = E.legalStages(B.st, 0); if (l.length === 1) B.sel.s = l[0]; else if (l.indexOf(B.sel.s) < 0) B.sel.s = -1; }
    B.rec = null; renderBattle();
  }
  function pickStage(s) {
    if (B.busy || B.st.over) return;
    if (B.sel.i < 0) { toast('先に、下の札を選んでください'); return; }
    if (E.legalStages(B.st, 0).indexOf(s) < 0) { toast(B.st.stages[s].closed ? 'このステージはもう終わりました' : 'ここには置けません', B.st.stages[s].closed ? '' : '1つのステージに3枚まで。最後の1枚は夜の部に出します'); return; }
    B.sel.s = s; renderBattle();
  }
  function omakase() {
    if (B.busy || B.st.over) return;
    var m = AI.choose(B.st, 0, { k: 40, blind: true });
    B.sel = { i: m.i, s: m.s }; B.rec = { i: m.i, s: m.s }; renderBattle();
  }
  function go() {
    if (B.busy || B.sel.i < 0 || B.sel.s < 0) return;
    if (B.net) return netGo();
    var cm = AI.choose(B.st, 1, { k: B.opp.ai.k, loose: B.opp.ai.loose, blind: true, style: B.opp.style, mem: B.aiMem });      // 12/17 キャラの戦い方（速攻・夜型 など）
    playTurn({ i: B.sel.i, s: B.sel.s }, { i: cm.i, s: cm.s });
  }
  // 自分の手（mm）と相手の手（cm）を同時にめくる。コンピューター・人と対戦で同じ
  function playTurn(mm, cm) {
    var st = B.st, ev = [];
    B.busy = true; B.wait = false; Snd.play('place'); Snd.play('place', null, 110);
    E.play(st, mm, cm, ev);
    B.sel = { i: -1, s: -1 }; B.rec = null;
    B.fresh = ev.filter(function (e) { return e.type === 'place'; });
    var closes = ev.filter(function (e) { return e.type === 'close'; }), clash = ev.filter(function (e) { return e.type === 'clash'; })[0], end = ev.filter(function (e) { return e.type === 'end'; })[0];
    B.hideRes = {}; closes.forEach(function (c) { B.hideRes[c.s] = 1; });
    // 12/23 必殺技（試し版の時だけ ev に入る）: 演出が出るまでは、技の足し引きを数字に入れない（出た時に、数字が動くのを見せる）
    var sks = ev.filter(function (e) { return e.type === 'skill'; });
    sks.forEach(function (e) { e.eff.forEach(function (x) { x.hid = true; }); });
    renderBattle();
    var me0 = B, steps = [{ wait: 650 }];
    if (clash) {
      var pm = B.fresh[0].p.inst.def, po = B.fresh[1].p.inst.def;
      steps.push({ run: function () {
        Snd.play('clash'); btFx('clash', bt, 2300);
        if (clash.win === 0) toast('ぶつかり！<br><span style="white-space:nowrap">' + C.kindIcon(pm.kind) + ' は ' + C.kindIcon(po.kind) + ' に強い</span>', 'あなたの札が人気+' + R.clash, 1, clash.s);
        else if (clash.win === 1) toast('ぶつかり！<br><span style="white-space:nowrap">' + C.kindIcon(po.kind) + ' は ' + C.kindIcon(pm.kind) + ' に強い</span>', '相手の札が人気+' + R.clash, 1, clash.s);
        else toast('ぶつかり！', '相性はあいこでした', 0, clash.s);
      }, wait: 1750 });
    }
    sks.forEach(function (e) { steps.push({ run: function () { skillFx(e); }, wait: skillDur(e), skip: true, end: function () { skillFxEnd(e); } }); });
    if (closes.length) {
      steps.push({ run: function () {
        B.freshRes = {}; closes.forEach(function (c) { B.freshRes[c.s] = 1; }); B.hideRes = {}; B.fresh = [];
        renderBattle();
        var c = closes[0];
        Snd.play(c.winner === 0 ? 'stageWin' : (c.winner === 1 ? 'stageLose' : 'stageDraw'));
        if (closes.some(function (x) { return x.winner === 0; })) btFx('confetti', bt, 2500);      // 自分がステージを取った時だけ、金と銀の紙吹雪
        // 決着したステージごとに、そのステージの上へ出す（同じ時に2つ決着したら2つとも）
        closes.forEach(function (c, k) { toast(STAGE_NAMES[c.s] + ' おわり', (c.winner === 0 ? 'あなたの勝ち' : (c.winner === 1 ? '相手の勝ち' : '引き分け')) + '（' + c.tot[0] + ' － ' + c.tot[1] + '）', 0, c.s, k > 0); });
      }, wait: 1800 });
    }
    steps.push({ run: function () {
      if (st.over && !end) return;      // その間に、相手の退出で試合が終わった時
      B.busy = false; B.fresh = []; B.freshRes = {};
      if (end) showResult(); else { if (B.net) netTurnStart(); renderBattle(); }
    } });
    // 順番に進める。待ち時間の間に B.skipStep() を呼ぶと、その段をすぐ終える（必殺技の演出は、押せば飛ばせる）
    var k = 0, tm = null;
    var next = function () {
      if (B !== me0) return;
      var cur = steps[k - 1]; if (cur && cur.end) cur.end();
      B.skipStep = null;
      if (k >= steps.length) return;
      var sp = steps[k++]; if (sp.run) sp.run();
      if (k >= steps.length && !sp.wait) return;
      if (sp.skip) B.skipStep = function () { clearTimeout(tm); next(); };
      tm = setTimeout(next, sp.wait || 0);
    };
    next();
  }
  // ---- 必殺技の演出（12/23・試し版）----
  //   重ね（持っている枚数）= まわりのキラキラの量と色（なし → 銀 → 金 → 虹）と長さ（約1.0 → 1.3 → 1.6 → 2.0秒）
  //   レア度 = 技名の札の大きさと飾り・数字の大きさ。動画（fx/sk_*.mp4）は黒が透ける形で重ねる。読み込みが間に合わない時は、プログラムの光だけ
  var SKV = {};      // 読み込んだ動画（技のキー → video）
  function fxShort() { return !!S.data.fxShort; }
  // 演出の長さ（12/24 内田さん「必殺技が出た時の文字、もう1秒ぐらい長くてもいい…ペンライトの海とかってやつが読む前に消えちゃう。読み切れる速さは計算して」）
  //   それまで = 重ねの段だけで決めていた（1.5・1.8・2.1・2.5秒、SSSR は +0.3秒）。文字の数を見ていなかった。
  //   今 = 「重ねの段の長さ」と「文字を読み切る時間」の長い方。
  //   文字を読み切る時間 = 0.5秒（出てきた文字に目が行くまで。札がふくらんで止まるのに0.34秒）＋ 文字数 ÷ 6.7字（1秒に読める数。ゆっくり読む人の速さ＝1分に400字で数える）
  //   数える文字 = 技の名前＋大きい数字＋下の1行（「あなたの必殺技」は毎回同じ言葉なので、最初の0.5秒に入れる）。空白は数えない。英語も同じ式（字は増えるが、読むのも速い）
  //   守りが出た時 = 前半（技の名前だけ見える）＋後半（守りの名前・結果・下の1行が出てから）。後半も同じ式で数える（それまでは一律1.1秒）
  //   「演出を短くする」にしている人は、今までどおり 0.7秒（守り +0.5秒）
  var SKREAD = { lead: 500, cps: 6.7 };
  function skLen(t) { return String(t === undefined || t === null ? '' : t).replace(/[\s\u3000]/g, '').length; }
  function skReadMs(n) { return SKREAD.lead + Math.round(n / SKREAD.cps * 1000); }
  function skillParts(e) {      // { a: 技の札が出ている間（守りが出るまで）, g: 守りが出てからの間（守りが無ければ 0） }
    if (fxShort()) return { a: 700, g: e.guard ? 500 : 0 };
    var base = [1500, 1800, 2100, 2500][e.sk.lv] + (e.sk.rar === 'SSSR' ? 300 : 0), tx = skillText(e);
    if (!e.guard) return { a: Math.max(base, skReadMs(skLen(e.sk.name) + skLen(tx.big) + skLen(tx.sub))), g: 0 };
    return { a: Math.max(base, skReadMs(skLen(e.sk.name))), g: Math.max(1100, skReadMs(skLen(tx.big) + skLen(tx.sub))) };
  }
  function skillDur(e) { var p = skillParts(e); return p.a + p.g; }
  // その試合で使う技の動画だけ、対戦の始めに読み込む（ファイルが無い・間に合わない時は、プログラムの演出になる）
  // 動画の速さ: 音（js/sound.js）は、重ねの段ごとに長さが 1.0・1.3・1.6・2.0秒で、山場を「動画の最初の2秒を、その長さに縮めた時」の位置に置いてある。
  //   動画をそのままの速さで流すと、1〜3枚目は音が 0.1〜0.5秒ほど先に鳴る（12/24 音の部下の報告）→ 動画の方を早回しして合わせる（4枚目はそのまま）
  function skRate(lv) { return 2 / ([1.0, 1.3, 1.6, 2.0][lv] || 2); }
  function skillPreload() {
    if (!R.skill.on || !B || !B.st) return;
    if (isStill()) return;
    var ids = {}; B.st.hands.forEach(function (h) { h.forEach(function (c) { if (c.sk) ids[c.sk.id] = 1; }); });
    Object.keys(ids).forEach(function (id) { fxLoad(id, 'sk_' + id); });
    if (Snd.fxWarm) Snd.fxWarm(Object.keys(ids).map(function (id) { return 'sk_' + id; }));      // その試合で出る技の音だけ、先に計算しておく
  }
  // 動画を1本読み込む（key = SKV の名前／file = fx/ の中のファイル名）。js/fxlist.js に無い名前は、取りに行かない（無いファイルでエラーの行を出さない）
  function fxLoad(key, file) {
    if (SKV[key] || isStill()) return;
    if ((window.FXLIST || []).indexOf(file) < 0) { SKV[key] = { bad: true }; return; }
    var v = document.createElement('video'); v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto'; v.src = 'fx/' + file + '.mp4';
    v.addEventListener('error', function () { SKV[key] = { bad: true }; });
    SKV[key] = v; try { v.load(); } catch (er) { SKV[key] = { bad: true }; }
  }
  // 対戦の演出の動画（12/23）: ぶつかり = bt_clash／自分がステージを取った時 = bt_confetti／完全勝利（3タテ）= bt_fireworks。
  //   黒が透ける重ね方で、今までの演出の上に足すだけ（動画が無い・間に合わない・「演出を短くする」の時は、今までどおり）
  function btPreload() { if (fxShort()) return; ['bt_clash', 'bt_confetti', 'bt_fireworks'].forEach(function (n) { fxLoad(n, n); }); }
  function btFx(name, box, ms) {
    var v = skVideo('bt_' + name); if (!v || isStill() || fxShort() || !box) return;
    var old = v.parentNode; if (old && old.parentNode) old.parentNode.removeChild(old);
    var w = document.createElement('div'), rm = function () { if (w.parentNode) w.parentNode.removeChild(w); };
    w.className = 'btv bt-' + name; try { v.currentTime = 0; } catch (er) {}
    w.appendChild(v); box.appendChild(w); v.onended = rm; setTimeout(rm, ms || 2400);
    var pr = v.play(); if (pr && pr.catch) pr.catch(rm);
  }
  function isStill() { return document.body.classList.contains('still'); }
  function skVideo(id) { var v = SKV[id]; return v && !v.bad && v.readyState >= 3 ? v : null; }
  function skillText(e) {      // 画面に出す、効き目の言葉
    var sk = e.sk, g = e.guard;
    if (sk.type === 'up' || sk.type === 'team') return { big: '+' + sk.v, sub: (e.side === 0 ? 'あなた' : '相手') + 'の ' + STAGE_NAMES[e.s] + ' の合計 +' + sk.v };
    if (g && g.sk.g === 'dodge') return { big: 'よけた！', sub: (g.side === 0 ? 'あなた' : '相手') + 'の「' + g.sk.name + '」で、何も起きなかった' };
    if (g && g.sk.g === 'reflect') return { big: 'はね返した！', sub: (g.side === 0 ? 'あなた' : '相手') + 'の「' + g.sk.name + '」で、' + (e.side === 0 ? 'あなた' : '相手') + 'に ' + (sk.type === 'steal' ? e.v + ' うばい返し' : '−' + e.v) };
    var blk = g && g.sk.g === 'block' ? '（' + (g.side === 0 ? 'あなた' : '相手') + 'の「' + g.sk.name + '」で半分）' : '';
    if (sk.type === 'down') return { big: e.v ? '−' + e.v : '0', sub: (e.side === 0 ? '相手' : 'あなた') + 'の ' + STAGE_NAMES[e.s] + ' の合計 −' + e.v + blk };
    return { big: e.v ? e.v + ' うばう' : '0', sub: (e.side === 0 ? '相手' : 'あなた') + 'から ' + e.v + ' うばった' + blk };
  }
  function skillFx(e) {
    var sk = e.sk, me = e.side === 0, tx = skillText(e), sh = fxShort(), old = $('skfx'); if (old) old.remove();
    e.eff.forEach(function (x) { x.hid = false; });      // ここで数字に入れる
    if (B) renderBattle();      // 対戦していない時（必殺技の見本の面）は、盤が無い
    var el = document.createElement('div'); el.id = 'skfx';
    el.className = 'skfx t-' + sk.type + ' l' + sk.lv + ' r-' + sk.rar.toLowerCase() + (me ? ' me' : ' op') + (sh ? ' short' : '') + (e.guard ? ' hasg' : '') + (sk.own ? ' own' : '');
    el.setAttribute('data-a', 'skSkip');
    var stars = C.STARS[sk.lv], n = sh ? 0 : [0, 10, 18, 26][sk.lv], sp = '', i;
    for (i = 0; i < n; i++) sp += '<i style="--a:' + Math.round(360 / n * i) + 'deg;--d:' + (i % 5) * 0.07 + 's;--r:' + (38 + (i * 7) % 12) + 'vmin"></i>';
    el.innerHTML = '<div class="skv"></div><div class="skglow"></div>' + (sk.lv >= 2 && !sh ? '<div class="skring"></div>' : '') + '<div class="sksp">' + sp + '</div>' +
      '<div class="skb"><small>' + (me ? 'あなたの必殺技' : '相手の必殺技') + '<u>' + stars + '</u></small><b>' + esc(sk.name) + '</b><em>' + tx.big + '</em><span>' + esc(tx.sub) + '</span></div>' +
      (e.guard ? '<div class="skg g-' + e.guard.sk.g + '"><small>' + (e.guard.side === 0 ? 'あなたの守り' : '相手の守り') + '<u>' + C.STARS[e.guard.sk.lv] + '</u></small><b>' + esc(e.guard.sk.name) + '</b></div>' : '') +
      '<p class="skt">押すと飛ばせます</p>';
    bt.appendChild(el);
    var v = !sh && !isStill() ? skVideo(sk.id) : null;
    if (v) { try { v.currentTime = 0; v.playbackRate = skRate(sk.lv); v.onended = function () { if (v.parentNode) v.parentNode.classList.add('vend'); }; el.querySelector('.skv').appendChild(v); var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } catch (er) { /* 動画が出せない時は、光だけ */ } }
    else el.classList.add('nov');
    if (sk.lv >= 2 && !sh) { bt.classList.add('skshake'); setTimeout(function () { bt.classList.remove('skshake'); }, 500); }
    if (Snd.skill) Snd.skill('sk_' + sk.id, sk.lv + 1, sk.rar); else Snd.play('rare', sk.rar === 'SSSR' ? 4 : (sk.rar === 'SSR' ? 3 : 2));
    if (e.guard) {
      setTimeout(function () {
        if (!el.parentNode) return; el.classList.add('gon');
        var gv = !sh && !isStill() ? skVideo(e.guard.sk.id) : null, box = el.querySelector('.skv');
        if (gv && box) { try { box.innerHTML = ''; box.classList.remove('vend'); gv.currentTime = 0; gv.playbackRate = skRate(e.guard.sk.lv); gv.onended = function () { if (gv.parentNode) gv.parentNode.classList.add('vend'); }; box.appendChild(gv); var p2 = gv.play(); if (p2 && p2.catch) p2.catch(function () {}); } catch (er) { /* 光だけ */ } }
        if (Snd.skill) Snd.skill('sk_' + e.guard.sk.id, e.guard.sk.lv + 1, e.guard.sk.rar); else Snd.play('stageDraw');
      }, skillParts(e).a);
    }
  }
  function skillFxEnd(e) {
    var el = $('skfx'); if (el) { var v = el.querySelector('video'); if (v) { try { v.pause(); } catch (er) { /* 何もしない */ } } el.remove(); }
    e.eff.forEach(function (x) { x.hid = false; });
  }
  // 札を大きく開いた面に出す、必殺技の説明と育ち方（試し版の時だけ）
  function skillInfoHtml(def, stack) {
    var sk = E.skillOf(def, stack); if (!sk) return '';
    var K = R.skill, guard = sk.type === 'guard', rows = '', i, a, v;
    for (i = 0; i < 4; i++) {
      a = guard ? [K.def[i], 0] : K.att[def.rar][i]; v = sk.type === 'steal' ? Math.max(1, Math.ceil(a[1] * K.stealRate)) : a[1];
      rows += '<span class="' + (i === sk.lv ? 'on' : '') + '"><small>' + (i + 1) + '枚目' + (i === 3 ? '（限定盤）' : '') + '</small><b>' + a[0] + '%</b>' + (guard ? '' : '<em>' + E.skillText({ type: sk.type, v: v, g: '' }) + '</em>') + '<u>' + C.STARS[i] + '</u></span>';
    }
    var what = { up: 'この札を出したステージの、自分の合計が上がります。', team: 'ファンみんなで盛り上げて、この札を出したステージの、自分の合計が上がります。', down: 'この札を出したステージの、相手の合計を下げます（0より下にはなりません）。', steal: 'この札を出したステージで、相手の合計からうばって、自分の合計に足します。' }[sk.type] ||
      { dodge: '守りの技。このステージに相手の「下げる・うばう」が来た時に、無かった事にします。', block: '守りの技。このステージに相手の「下げる・うばう」が来た時に、半分にします。', reflect: '守りの技。このステージに相手の「下げる・うばう」が来た時に、そのまま相手に返します。' }[sk.g];
    return '<div class="pn skinfo"><h3>必殺技「' + esc(sk.name) + '」</h3><p>' + what + '</p><div class="skgrow">' + rows + '</div>' +
      '<p class="mu">' + (guard ? '相手の技が来た時に抽選します。' : '札をめくった時に抽選します。') + '1つのステージで出るのは、1人1回までです。同じ札を重ねるほど、出やすく・強くなります。</p></div>';      // 12/25: 「試し版の間は記録しません」を消した（必殺技は公開の版でも有効で、記録も止めていない）
  }
  function breakdown(s) {
    var st = B.st, g = st.stages[s], sc = E.stageScore(st, s, true);
    var side = function (i, name, cls) {
      var h = '<div class="side ' + cls + '">' + name + '　' + sc.tot[i] + '</div>';
      if (!sc.rows[i].length) h += '<div class="ln"><span class="n mu">まだ札がありません</span></div>';
      sc.rows[i].forEach(function (r) {
        var d = r.p.inst.def, mods = r.mods.map(function (m) { return esc(m.label) + (m.v >= 0 ? '+' : '') + m.v; }).join('　');
        h += '<div class="ln"><span class="n">' + C.kindIcon(d.kind) + ' ' + esc(d.title) + '<small>元の人気 ' + E.popOf(d, r.p.inst.stack) + (mods ? '　' + mods : '') + '</small></span><b>' + r.total + '</b></div>';
      });
      sc.extra[i].forEach(function (x) { h += '<div class="ln"><span class="n" style="color:' + (x.k === 'skill' ? '#ff9c8f' : '#f6df9a') + '">' + esc(x.label) + '</span><b>' + (x.v >= 0 ? '+' : '−') + Math.abs(x.v) + '</b></div>'; });
      return h;
    };
    ov2.className = 'ov';
    ov2.innerHTML = '<button class="x" data-a="close2">✕</button><div class="bd"><h3>' + STAGE_NAMES[s] + ' のうちわけ</h3><p class="mu" style="margin:0">' + esc(g.fx.name) + '：' + fxText(g.fx) + '</p>' +
      side(1, '相手', 'o') + side(0, 'あなた', 'm') + '<p class="mu" style="margin:10px 0 0">' + (g.closed ? '' : 'まだ途中の数字です。') + '人気の合計が多い方が、このステージを取ります。</p><button class="btn wide" data-a="close2" style="margin-top:10px">✕ とじる</button></div>';
    ov2.hidden = false;
  }
  function rewardRoll(win, upper, boss, sweep) {
    if (win && sweep) return rollCard(rollRar(boss ? { N: 0, R: 0, SR: 15, SSR: 60, SSSR: 25 } : (upper ? { N: 0, R: 0, SR: 55, SSR: 36, SSSR: 9 } : { N: 0, R: 30, SR: 50, SSR: 17, SSSR: 3 })), [], null);
    if (win && boss) return rollCard(rollRar({ N: 0, R: 0, SR: 40, SSR: 46, SSSR: 14 }), [], null);
    if (win) return upper ? rollCard(rollRar({ N: 0, R: 0, SR: 76, SSR: 20, SSSR: 4 }), [], null) : rollCard(rollRar({ N: 0, R: 60, SR: 32, SSR: 8, SSSR: 0 }), [], null);
    return rollCard(Math.random() < 0.92 ? 'R' : 'SR', [], null);      // 負けた時の残念賞: R が基本（92%）、たまに SR（8%）。12/05 夜 内田さん
  }
  // ----- 勝ちのごほうびの2択（12/24）。a = あなた好みの袋／b = いろいろの袋。レア度はどちらも rewardRoll と同じ表 -----
  var PICK = null;      // いま出している2択（{ a, b, set, left, rz, pre, done }）
  // いちばん多く持っている年代（パック）の id。同じ数の時は、いま選んでいるパック → 並びの早い方
  function favSet() {
    var n = {}, best = null, cur = curPack().id;
    S.ownedList().forEach(function (o) { var c = o.def || defOf(o.id || o); if (c && !c.fabas && !c.sea) n[c.set] = (n[c.set] || 0) + 1; });
    PACKS.forEach(function (pp) { if (!pp.ready || pp.mix || !n[pp.id]) return; if (!best || n[pp.id] > n[best] || (n[pp.id] === n[best] && pp.id === cur)) best = pp.id; });
    return best;
  }
  // あなた好みの1枚（推しの歌手か、いちばん多い年代から。そのレア度で出せる札が無ければ null）
  function favCard(rar, taken, set) {
    var ok = function (c) { return c.rar === rar && !c.sea && S.stack(c.id) < 3 && taken.indexOf(c.id) < 0; }, o = S.data.oshiAct, pool = [];
    if (o && Math.random() < R.pick.oshi) pool = CARDS.filter(function (c) { return ok(c) && !c.fabas && E.act(c) === o; });
    if (!pool.length && set) pool = CARDS.filter(function (c) { return ok(c) && c.set === set; });
    return pool.length ? pool[Math.floor(Math.random() * pool.length)].id : null;
  }
  function rewardPair(upper, boss, sweep) {
    var set = favSet(), b = rewardRoll(true, upper, boss, sweep), rarA = defOf(rewardRoll(true, upper, boss, sweep)).rar, a = favCard(rarA, [b], set);
    if (!a) a = rollCard(rarA, [b], null);
    return { a: a, b: b, set: set };
  }
  function pkOf(pp) { pp = pp || curPack(); return '<div class="pk">' + packSvg('body', pp) + packSvg('top', pp) + '</div>'; }
  // ごほうびのカードが下のボタンに隠れる時は、カードを縮める（showResult の中の測り方と同じ。えらんだ後にもう一度測る）
  function rwFit() {
    var fk = ov.querySelector('.rkm'), fb2 = ov.querySelector('.rbar'), fc = ov.querySelector('.rwtop .rwc'), ft = ov.querySelector('.rwtop'), fz = 1;
    for (var fq = 0; fk && fb2 && fc && fq < 3; fq++) {
      var fo = Math.max(fk.getBoundingClientRect().bottom, ft ? ft.getBoundingClientRect().bottom : 0) - fb2.getBoundingClientRect().top + 8, fhh = fc.getBoundingClientRect().height;
      if (fo <= 0 || fhh < 40) break;
      fz = Math.max(0.4, fz * (fhh - fo) / fhh); fc.style.zoom = fz.toFixed(3);
    }
  }
  // 袋を押した: その札を渡す → 押した袋が破れて札が出る。えらばなかった袋の中身も、その場で見せる
  function rwPick(k) {
    var P = PICK, ft = ov.querySelector('.rwtop'), pb = ft && ft.querySelector('.rwpk2'); if (!P || P.done || !pb || (k !== 'a' && k !== 'b')) return;
    P.done = true;
    var id = P[k], oth = P[k === 'a' ? 'b' : 'a'], od = defOf(oth), gv = S.give(id), lv = ORDER.indexOf(defOf(id).rar), fast = fxShort();
    delete S.data.rwPick; S.save(); header();
    var me = pb.querySelector('.rwb[data-v="' + k + '"]'), ot = pb.querySelector('.rwb:not([data-v="' + k + '"])'), pkE = me && me.querySelector('.pk');
    Array.prototype.forEach.call(pb.querySelectorAll('.rwb'), function (x) { x.disabled = true; });
    pb.classList.add('picked'); if (me) me.classList.add('yes');
    if (ot) { ot.classList.add('no'); var og = ot.querySelector('.rwbg'), ol = ot.querySelector('b'); if (og) og.innerHTML = '<div style="zoom:' + (og.getBoundingClientRect().width / 120).toFixed(3) + '">' + C.mini({ def: od, stack: 0 }) + '</div>'; if (ol) { ol.textContent = od.rar; ol.className = 'rwr r-' + od.rar; } }
    // 場所取りの札を、えらんだ札に入れ替える（まだ袋の下に隠れている）。大きさを測り直す
    Array.prototype.slice.call(ft.children).forEach(function (c) { if (c !== pb) c.remove(); });
    pb.insertAdjacentHTML('beforebegin', P.pre + rewardHtml(id, gv, true, P.left, P.rz, '<i class="rwo">もう1つの袋：<b class="r-' + od.rar + '">' + od.rar + '</b></i>'));
    rwFit();
    if (pkE) { pkE.classList.add('shake'); Snd.play('tear'); }
    setTimeout(function () { if (pkE && pb.isConnected) { pkE.classList.remove('shake'); pkE.classList.add('torn'); } }, fast ? 200 : 450);
    setTimeout(function () { if (pb.isConnected) { pb.classList.add('out'); ft.classList.remove('pkwait'); ft.classList.add('pkshow'); } }, fast ? 700 : 1500);      // えらばなかった方の中身を見る時間
    setTimeout(function () { if (pb.isConnected) pb.remove(); }, fast ? 1150 : 2000);
    Snd.play(lv >= 2 ? 'rare' : 'card', lv >= 2 ? lv : null, fast ? 710 : 1510);
  }
  // えらばずに閉じた時（もう1試合・パックへ・開き直し）: 「あなた好み」の方を渡す＝もらいそこねを作らない
  function rwPickFlush(wait) {
    var q = S.data.rwPick; PICK = null; if (!q) return;
    delete S.data.rwPick;
    var id = S.def(q.a) ? q.a : (S.def(q.b) ? q.b : null); if (!id) { S.save(); return; }
    S.give(id); S.save();
    setTimeout(function () { toast('🎁 ごほうびのカードを受け取りました', defOf(id).rar + '「' + defOf(id).title + '」'); }, wait || 300);
  }
  function rewardHtml(id, gv, win, left, small, extra) {      // small = 結果の面の上に出す時（小さめ）／extra = 「あと◯回」の後ろに足す物（2択のもう1つの袋）
    var rd = defOf(id), lv = ORDER.indexOf(rd.rar), rz = Math.min(typeof small === 'number' ? small : (small ? 0.66 : 1.05), (W() - 70) / 260), cap = '<h2 class="t" style="margin-top:8px;color:#f6df9a">' + (win ? '🎁 ごほうびのカードをもらいました' : '残念賞のカードをもらいました') + '</h2>', sf = stackFx({ def: rd, isNew: gv.isNew, over: gv.over, stack: gv.stack });
    return (small ? '' : cap) +
      (sf.max ? maxBanner({ def: rd }) : (lv >= 2 ? '<div class="rbn lv' + lv + '">' + (lv === 4 ? 'SSSR!!!<small>大当たり</small>' : (lv === 3 ? 'SSR!!' : 'SR!')) + '</div>' : '')) +
      '<div style="display:flex;flex-direction:column;align-items:center;gap:10px"><div data-a="card" data-v="' + id + '" class="rv rwc' + (rd.rar === 'SR' ? ' h-sr' : (lv > 2 ? ' h-ssr' : '')) + (sf.cls ? sf.cls + ' late' : '') + '"><div class="halo"></div>' + fxHtml(sf.fxRar, 'rays') +
      C.flip(rd, { stack: gv.stack }, 'front', { zoom: rz }) + '</div>' + (small ? cap : '') + badge({ def: rd, isNew: gv.isNew, stack: gv.stack, over: gv.over }) + '<span class="mu">今日のごほうびは あと ' + left + ' 回' + (extra || '') + '</span></div>' + fxHtml(sf.fxRar, 'over');
  }
  // 確かめ用: レア度を指定して、ごほうびの演出だけを出す（tools/fx_check.py が使う）
  function demoReward(rar) {
    var c = CARDS.filter(function (x) { return x.rar === rar; })[0];
    ov.innerHTML = '<div class="result"><div class="big w">勝ち！</div>' + rewardHtml(c.id, { stack: 0, isNew: true }, true, 2) + '<button class="btn" data-a="close" style="margin-top:14px">✕ とじる</button></div>'; ov.hidden = false; ov.scrollTop = 0;
  }
  // 次のめあて: 持っている札が2〜4枚で、5枚そろえられる歌手（推しの歌手を決めていれば、その歌手を先に）
  function goalLine() {
    var by = {}, tot = {}, best = null, o = S.data.oshiAct;
    CARDS.forEach(function (c) { if (c.fabas) return; var a = E.act(c); tot[a] = (tot[a] || 0) + 1; if (S.has(c.id)) by[a] = (by[a] || 0) + 1; });
    Object.keys(by).forEach(function (a) { if (tot[a] >= 5 && by[a] >= 2 && by[a] < 5 && (!best || by[a] > by[best])) best = a; });
    if (o && tot[o] >= 5 && (by[o] || 0) < 5) best = o;
    return best ? '次のめあて：<b>' + esc(best) + '</b> の札が ' + (by[best] || 0) + ' 枚。あと <b>' + (5 - (by[best] || 0)) + '</b> 枚で「推しの5枚」がねらえます。' : '';
  }
  function showResult() {
    var st = B.st, w = st.winner, d = S.data, h = '<div class="result">', mid = '', rw = '', rwS = null;   // rw=ごほうび（いちばん上に出す）／mid=ステージの結果
    if (w === 0) { d.rec.win++; if (B.opp.boss) d.rec.boss = (d.rec.boss || 0) + 1; else if (B.opp.tier === 'up') d.rec.up = (d.rec.up || 0) + 1; if (st.wins[0] === 3) d.rec.sweep = (d.rec.sweep || 0) + 1; } else if (w === 1) d.rec.lose++; else d.rec.draw++;      // 強敵・少し上の相手に勝った数と3タテの数も数える（12/05 夜）
    mission('fight'); if (st.wins[0] >= 1) mission('stage'); if (w === 0) mission('win');
    mtBattle();      // 効き目メーター（対戦の数。1・3・10・30・100 戦目の時だけ書く）
    if (w === 0) buzz([60, 50, 120]);
    h += '<div class="rhead"><img class="rk ' + (w === 0 ? (st.wins[0] === 3 ? 'w3' : 'w') : (w === 1 ? (st.wins[1] === 3 ? 'l3' : 'l') : 'd')) + '" alt="" src="img/' + (w === 0 ? (st.wins[0] === 3 ? 'kieru_win' : 'kieru_ureshii') : (w === 1 ? 'kieru_shiku' : 'kieru_bust')) + '.png"><div class="big fpop ' + (w === 0 ? 'w' : 'l') + '">' + (w === 0 ? '<i class="ry"></i>' + (st.wins[0] === 3 ? '完全勝利！' : '勝利！') : (w === 1 ? (st.wins[1] === 3 ? '完敗…' : '負け…') : '引き分け')) + '</div></div><p class="rtot">取ったステージ　あなた ' + st.wins[0] + ' － ' + st.wins[1] + ' 相手' + (st.byTotal ? '　（同じ数なので人気の合計 ' + st.byTotal[0] + ' － ' + st.byTotal[1] + ' で決定）' : '') + '</p>' +
      (B.leave === 'cut' ? '<p class="near lvw">通信が切れたため、この試合は負けになりました。</p>' : (B.leave ? '<p class="near win lvw">' + (B.leave === 'slow' ? '相手が戻ってきませんでした。' : '相手が退出しました。') + 'あなたの勝ちです。</p>' : ''));
    h += '%%MDL%%%%RW%%';      // %%MDL%% = メダルの行（12/25）
    if (w === 1) {
      var nb = -1, nd = 1e9;
      st.stages.forEach(function (g0, k) { if (g0.winner === 1 && g0.tot && g0.tot[1] - g0.tot[0] < nd) { nd = g0.tot[1] - g0.tot[0]; nb = k; } });
      if (nb >= 0) h += '<p class="near">いちばん惜しかったのは ' + SICON[nb] + ' ' + STAGE_NAMES[nb] + '。あと <b>' + (nd + 1) + '</b> で取れていました。</p>';
    }
    h += '%%WHY%%';
    var sum = {}, osum = {};
    for (var s = 0; s < 3; s++) {
      var g = st.stages[s], sc = E.stageScore(st, s, true);
      mid += '<div class="rt ' + (g.winner === 0 ? 'w' : (g.winner === 1 ? 'l' : 'd')) + '" data-a="bd" data-v="' + s + '"><small>' + SICON[s] + ' ' + STAGE_NAMES[s] + '</small><b class="fpop">' + (!g.closed ? '途中' : (g.winner === 0 ? '勝利！' : (g.winner === 1 ? '負け' : '引き分け'))) + '</b><span>' + (g.tot || sc.tot)[0] + ' － ' + (g.tot || sc.tot)[1] + '</span><i>内訳 ›</i></div>';
      [0, 1].forEach(function (side) {
        var acc = side === 0 ? sum : osum;
        sc.rows[side].forEach(function (r) { r.mods.forEach(function (m) { if (m.v > 0 && !m.inPop) acc[m.label] = (acc[m.label] || 0) + m.v; }); });
        sc.extra[side].forEach(function (x) { acc[x.label] = (acc[x.label] || 0) + x.v; });
      });
    }
    var top = function (o, n) { return Object.keys(o).sort(function (a, b) { return o[b] - o[a]; }).slice(0, n).map(function (k) { return '<span class="wc">' + esc(k) + '<b>+' + o[k] + '</b></span>'; }).join(''); };
    mid += '<div class="why"><b class="wh">あなたに効いたもの</b>' + (top(sum, 3) || '<span class="wc">なし</span>') + '<details><summary>相手に効いたものを見る</summary>' + (top(osum, 4) || '<span class="wc">なし</span>') + '</details></div>';
    // 勝ったわけ（いちばん効いたもの1つ）と、次のめあて（あと少しでそろう歌手）
    var wk = Object.keys(sum).sort(function (x, y) { return sum[y] - sum[x]; })[0], gl = goalLine();
    h = h.replace('%%WHY%%', (w === 0 && wk ? '<p class="near win">勝ったわけ：「<b>' + esc(wk) + '</b>」が効きました（合わせて +' + sum[wk] + '）。</p>' : '') + (gl ? '<p class="near goal">' + gl + '</p>' : ''));
    var tier = B.opp.tier || 'same', gain = R.fanGain(curRank(), tier, w === 0 ? 'win' : (w === 1 ? 'lose' : 'draw'), st.wins[0] === 3, d.reward.left <= 0);      // 勝ちのごほうびをもらい終わった後は練習（ファン半分）
    var mdl = medalForResult(B.opp, w, st.wins[0] === 3, d.reward.left > 0, B.net);      // 12/23 メダル（ごほうびの回数を減らす前に数える＝練習かどうか）
    var up = addFans(gain);                          // 会場ランクアップの知らせ（あれば）。カードの大きさを決めるので、ごほうびより先に数える
    var rz2 = window.innerWidth >= 900 ? Math.max(0.52, Math.min(0.95, (window.innerHeight - 340) / 372)) : Math.max(0.52, Math.min(0.95, (window.innerHeight - 430 - (up ? 150 : 0)) / 372));      // 横長の画面は、カードを左・会場とファンを右に並べるので、カードを大きくできる      // ごほうびのカードの大きさ: 1画面に、カード・ファンの帯・下のボタンがおさまる中で、いちばん大きく
    // ごほうび（1日3回まで）
    if (d.rwPick) rwPickFlush();      // 前の試合の2択が残っていたら、先に渡す（ふつうは残らない）
    PICK = null;
    if (d.reward.lose === undefined) d.reward.lose = R.rewardPerDay;      // 負けた時の「参加のカード」の残り（勝ちのごほうびとは別に数える）
    if (w === 0 && d.reward.left > 0) {
      var upper = B.opp.power > B.myPower, sweep = st.wins[0] === 3, swH = (sweep ? '<div class="swp fpop">🏆 3タテ！<small>3つとも取ったので、いいカードが出やすくなりました</small></div>' : '');
      d.reward.left--;
      if (R.pick && R.pick.on) {      // 12/24 2つの袋から1つえらぶ。札を渡すのは、えらんだ時（rwPick）。えらばずに閉じたら a を渡す（rwPickFlush）
        var pr2 = rewardPair(upper, !!B.opp.boss, sweep);
        d.rwPick = { a: pr2.a, b: pr2.b };
        PICK = { a: pr2.a, b: pr2.b, set: pr2.set, left: d.reward.left, rz: rz2, pre: swH };
        rw += swH + rewardHtml(pr2.a, { stack: 0, isNew: false }, true, d.reward.left, rz2);      // 場所取り（袋の下に隠れていて、見えない・押せない）
      } else {
        var id = rewardRoll(true, upper, !!B.opp.boss, sweep), gv = S.give(id);
        rwS = ORDER.indexOf(defOf(id).rar) >= 2 ? ['rare', ORDER.indexOf(defOf(id).rar)] : ['card', null];
        rw += swH + rewardHtml(id, gv, true, d.reward.left, rz2);
      }
    } else if (w === 1 && d.reward.lose > 0) {
      var id2 = rewardRoll(false, false, false), gv2 = S.give(id2); rwS = ['card', null];
      d.reward.lose--;
      rw += rewardHtml(id2, gv2, false, d.reward.lose, rz2).replace('今日のごほうびは あと', '今日の残念賞は あと') + '<p class="mu" style="margin:4px 0 0;font-size:12.5px">負けても、残念賞のカード（R。たまに SR）が1枚もらえます。</p>';
    } else if (w === 0) rw += '<div class="note" style="margin:8px 0">今日のごほうび（勝ちで1日3回）は、もうもらい終わりました。対戦は何回でもできます。' + (isTest() ? '<br><button class="btn sm" data-a="tReward" style="margin-top:8px">試作用：ごほうびの回数を戻す</button>' : '') + '</div>';
    Snd.bgm(false);                                  // 勝ち負けの音がきれいに聞こえるように、BGM はここで止める
    Snd.play(w === 0 ? (st.wins[0] === 3 ? 'sweep' : 'win') : (w === 1 ? 'lose' : 'draw'));
    // ファンと会場の細い帯（1画面の中に見せる。次の会場まであと何人かが、すぐ分かるように）
    var fi = curRank(), fr = R.rank[fi], fnx = R.rank[fi + 1], ff = d.fans || 0, fpct = fnx ? Math.max(3, Math.round((ff - fr.fans) / (fnx.fans - fr.fans) * 100)) : 100;
    // ファンの帯（ファンの数と、次の会場までの帯）＋「次はここを目指そう」の箱（次の会場の絵・あと何人・上がるともらえる物）。12/05 夜 内田さん
    var fpk = fnx ? ['パック+1'].concat(perkList(fi + 1)) : [];
    var mh = (mdl.n ? '<div class="mdl mdt fpop">🏅 メダル +' + mdl.n + ' 枚' + (mdl.boost ? '<small class="bst">🔥 ' + (mdl.sweep ? '3タテで' + (R.medal.sweep * mdl.boost) : mdl.boost) + '倍</small>' : (mdl.sweep ? '<small>3タテで1.5倍</small>' : '')) + '<span>いま <b>' + fmtN(medalLeft()) + '</b> 枚</span></div>' : (mdl.note ? '<div class="mdl mdt none">🏅 ' + mdl.note + '</div>' : ''));
    h = h.replace('%%MDL%%', function () { return mh; });
    var fh = '<div class="pn rkm' + (up ? ' up' : '') + '"><div class="rkh"><span class="fg fpop">ファン +' + gain + ' 人' + (w === 0 && st.wins[0] === 3 ? '<small>3タテで1.5倍</small>' : '') + '</span><span class="rkf">いま <b>' + ff + '</b> 人</span></div>' +
      // 12/25: メダルの行は、ここ（ファンの箱の中）から勝ち負けのすぐ下へ移した。スマホでは、ごほうびや会場ランクアップが出た試合で、下のボタンの陰に入って見えなかった
      // 左 = いまの会場（自分の今の場所）／右 = 次に目指す会場。半分ずつ（12/05 夜 内田さん「まず自分の今の箱を映して、その次に目指す所を」）
      '<div class="rk2v"><div class="vn now">' + vPic(fr, 170) + '<small>いまの会場</small><b class="fpop">' + vLab(fr.venue, fr.place) + '</b></div>' +
      (fnx ? '<i class="ar">➜</i><div class="vn nxt" data-a="ladder">' + vPic(fnx, 170) + '<small>次はここを目指そう！</small><b class="fpop">' + vLab(fnx.venue, fnx.place) + '</b><span>あと <b>' + (fnx.fans - ff) + '</b> 人</span></div>' : '') + '</div>' +
      '<div class="rkb"><i style="width:' + fpct + '%"></i></div>' +
      (fnx ? '<em class="rke">上がると ' + fpk.join('・') + '</em>' : '<p>いちばん上の会場です<button class="btn sm" data-a="ladder">道のり</button></p>') + '</div>';
    S.save();
    var zo = ((Math.min(W() - 24, 520) - 56 - 16) / 5 / 120).toFixed(3);      // 12/10 夜: 相手のデッキの5枚を、結果の枠（PC は約520）に1列でおさめる（前の式は PC で 9px はみ出していた）
    var isG = !!(B.opp.ghost || B.opp.official || B.opp.person || B.opp.online), sn = isG ? oppSeen(B.opp) : [];
    var od = '<div class="pn rdk' + (isG ? ' rdkg' : '') + '"><small>相手（' + esc(B.opp.name) + '）のデッキ' + (isG ? '　🔓 隠れていた2枚も見せます' : '') + '</small><div class="mr">' + B.opp.deck.cards.map(function (c, k) { var was = isG && sn.indexOf(c.def.id) < 0; return '<div class="odw' + (was ? ' was' : '') + '"><div style="zoom:' + zo + '">' + C.mini({ def: c.def, stack: c.stack, oshi: B.opp.deck.oshi === k }) + '</div>' + (was ? '<i>隠し札</i>' : '') + '</div>'; }).join('') + '</div></div>';
    h = h.replace('%%RW%%', function () { return '<div class="rgrid' + (rw ? '' : ' one') + '">' + (rw ? '<div class="rwtop">' + rw + '</div>' : '') + '<div class="rside">' + up + fh + '</div></div>'; });      // もらったカードと会場ランクアップは、勝ち負けのすぐ下
    RES = { w: w, a: st.wins[0], b: st.wins[1], opp: B.opp.name, kind: B.opp.online ? '対人' : (B.opp.ghost || B.opp.official ? '留守番' : 'コンピューター'), cards: B.me.cards.map(function (c) { return c.def; }), name: myName(), power: B.myPower, venue: vLab(B.venue, B.place) };
    h += '<p class="rmb"><button class="btn sm shb" data-a="shareRes">📸 結果を画像にして出す</button></p>';      // 12/06 夕方: 遊んだ人が広めてくれる入口
    if (isG) h += od;      // 12/10 夜: 留守番・人の相手は、試合の後に5枚ぜんぶを（たたまずに）見せる
    h += '<p class="rmb"><button class="btn sm" data-a="resMore">▼ くわしく見る（ステージごとの点数' + (isG ? '' : '・相手のデッキ') + '）</button></p><div class="rmore" hidden><div class="rs3">' + mid + '</div>' + (isG ? '' : od) + '</div>';      // 12/05 夜 内田さん「見たい人は押して見ればいい。点数の内訳と相手のデッキは一緒に」
    h += '<h2 class="t" style="margin-top:16px">この試合の曲</h2><p class="mu" style="margin:0">押すと、その曲を紹介する面が開きます。</p><div class="songs">' + B.cards.map(function (id) {
      return '<div class="sg" data-a="song" data-v="' + id + '">' + C.back(defOf(id), ownOf(id)).replace('class="card ', 'style="zoom:.36" class="card ') + '</div>';
    }).join('') + '</div>';
    h += '<div class="rbar"><button class="btn pri" data-a="rematch">もう1試合</button><button class="btn" data-a="endTo" data-v="deck">デッキを直す</button><button class="btn" data-a="endTo" data-v="pack">パックへ</button></div>';      // 画面の下に固定
    h += '</div>';
    ov.innerHTML = h; ov.hidden = false; ov.scrollTop = 0;
    if (w === 0 && st.wins[0] === 3) btFx('fireworks', ov, 3100);      // 完全勝利（3タテ）: 花火
    // ファンの帯が下のボタンに隠れる時は、ごほうびのカードをその分だけ小さくする（1画面に、カード・会場ランクアップ・ファンの帯・ボタンをおさめる）
    // （12/05 夜に直した: 前は中の札だけを縮めていて、外の枠が大きいまま残っていた。札の外わくごと縮める。2回まで測り直す）
    var fk = ov.querySelector('.rkm'), fb2 = ov.querySelector('.rbar'), fc = ov.querySelector('.rwtop .rwc'), fz = 1;
    var ft = ov.querySelector('.rwtop'); if (ft) ft.style.animation = 'none';      // 出てくる動き（半分の大きさから始まる）の間は正しく測れないので、測る間だけ止める
    // ランクアップの知らせが入って、高さが足りない時（低い画面・スマホ）は、先に知らせの方を詰める（説明の1行をしまう → それでも足りなければ絵と字を横に並べる）。そのあとで札を縮める
    var fres = ov.querySelector('.result'), fover = function () { return Math.max(fk.getBoundingClientRect().bottom, ft ? ft.getBoundingClientRect().bottom : 0) - fb2.getBoundingClientRect().top + 8; };
    if (fres && fk && fb2 && fover() > 0) { fres.classList.add('tight'); if (fover() > 60) fres.classList.add('tight2'); }      // ランクアップが無い時も、右の箱（ファンと会場）が入らなければ詰める
    for (var fq = 0; fk && fb2 && fc && fq < 3; fq++) {
      var fo = Math.max(fk.getBoundingClientRect().bottom, ft ? ft.getBoundingClientRect().bottom : 0) - fb2.getBoundingClientRect().top + 8, fhh = fc.getBoundingClientRect().height;
      if (fo <= 0 || fhh < 40) break;
      fz = Math.max(0.4, fz * (fhh - fo) / fhh); fc.style.zoom = fz.toFixed(3);
    }
    // 12/05 夜 内田さん「ボタンは押さない。自動でパックが開いて、1枚出る。カードが出る黄色い枠の中で」→ 勝ちのごほうびも、負けの参加のカードも、
    // 枠の中に袋が出る → ゆれる → 上が破れる → 袋が消えてカードがポンと出る。大きさと位置は、測る間（動きを止めている今）に決める
    var pkOn = false;
    if (ft && fc && w === 0 && PICK && !PICK.done) {      // 12/24 2択: 袋を2つ並べて、押されるのを待つ
      var qr = ft.getBoundingClientRect(), bh = Math.max(64, Math.min(qr.height - 70, (qr.width - 34) / 2 / 0.7, 300)), bw = bh * 0.7, bst = 'width:' + bw.toFixed(1) + 'px;height:' + bh.toFixed(1) + 'px';
      var fp = PICK.set ? PACKS.filter(function (pp) { return pp.id === PICK.set; })[0] : null, mp = PACKS.filter(function (pp) { return pp.mix; })[0];
      var pk2 = document.createElement('div'); pk2.className = 'rwpk rwpk2';
      pk2.innerHTML = '<p class="rwq">🎁 ごほうびの袋を1つえらんでね</p><div class="rwbs">' +
        '<button class="rwb" data-a="rwPick" data-v="a"><span class="rwbg" style="' + bst + '">' + pkOf(fp) + '</span><b>💗 あなた好み</b></button>' +
        '<button class="rwb" data-a="rwPick" data-v="b"><span class="rwbg" style="' + bst + '">' + pkOf(mp) + '</span><b>🌏 いろいろ</b></button></div>' +
        '<small class="rwn">レア度の出やすさは、どちらも同じです</small>';
      ft.style.position = 'relative'; ft.appendChild(pk2); ft.classList.add('pkwait');
    } else
    if (ft && fc && w === 0) {      // 袋が開く演出は、勝った時のごほうびだけ。負けた時の残念賞は、そのままカードを出す（12/05 夜 内田さん・あらためて）
      var pcr = fc.getBoundingClientRect(), ptr = ft.getBoundingClientRect(), pkh = Math.max(60, pcr.height, Math.min(ptr.height - 8, (ptr.width - 8) / 0.7)), pkw = pkh * 0.7;      /* 12/05 夜 内田さん「袋を、出てくるカードの大きさぐらいに。なるべく大きく」→ 340 の上限を外し、枠いっぱい（カードより小さくはしない） */      // 袋は、黄色い枠いっぱいの大きさ（カードが小さく縮んだスマホでも、袋は大きく見せる）
      var pkB = document.createElement('div'); pkB.className = 'rwpk';
      pkB.style.cssText = 'left:' + (ptr.width / 2 - pkw / 2).toFixed(1) + 'px;top:' + (ptr.height / 2 - pkh / 2).toFixed(1) + 'px;width:' + pkw.toFixed(1) + 'px;height:' + pkh.toFixed(1) + 'px';
      pkB.innerHTML = pk();
      ft.style.position = 'relative'; ft.appendChild(pkB); ft.classList.add('pkwait'); pkOn = true;
      var pkE = pkB.querySelector('.pk'), pkLive = function () { return pkB.isConnected; };
      setTimeout(function () { if (pkLive()) { pkE.classList.add('shake'); Snd.play('tear'); } }, 1650);
      setTimeout(function () { if (pkLive()) { pkE.classList.remove('shake'); pkE.classList.add('torn'); } }, 2100);
      setTimeout(function () { if (pkLive()) { pkB.classList.add('out'); ft.classList.remove('pkwait'); ft.classList.add('pkshow'); } }, 2550);
      setTimeout(function () { if (pkLive()) pkB.remove(); }, 3050);
    }
    if (ft) { void ft.offsetHeight; ft.style.animation = ''; }
    if (rwS) Snd.play(rwS[0], rwS[1], pkOn ? 2560 : 1050);      // カードがポンと出るのに合わせて鳴らす
    if (mdl.n) Snd.play('medal', mdl.n >= 100 ? 3 : (mdl.n >= 40 ? 2 : 1), 600);      // メダルの「チャリン」（枚数で華やかさが変わる）
    if (B.opp.ghost && netOn()) Online.ghostResult(B.opp.ghost, w);      // 留守番ライブ: 置いた人の成績に +1
    if (B.net) netStop(true);
    if (!B.opp.ghost && !B.net && !B.opp.practice) VS.opps = null;      // 留守番・対人の後は、コンピューターの相手を入れ替えない
    if (B.opp.ghost) VS.ghosts = null;
    shareDeck();
    header();
  }
  function endBattle(to) { rwPickFlush(); netStop(); Snd.bgm(false); B = null; bt.hidden = true; bt.innerHTML = ''; ov.hidden = true; ov.innerHTML = ''; document.body.style.overflow = ''; nav(to || 'vs'); }

  // ================= ほかの人と対戦（留守番ライブ・人と対戦）=================
  // 12/06 内田さん「留守番ライブを進めてください。あと、対人も一緒に。リアルタイム対人ね。相手が退去した場合はそのまま勝ちに」
  // 置き場に置くデッキの形（名前・王冠の段・会場ランク・5枚の番号・重ね・推し）。カードの中身は番号から手元で作る（数字を書き換えられても効かない）
  function deckPayload(d, hd) { var p = { n: S.data.name || 'ななしのファン', c: crownLv(), k: curRank(), ids: d.cards.map(function (c) { return c.def.id; }), s: d.cards.map(function (c) { return c.stack || 0; }), o: d.oshi }; if (hd && hd.length) p.h = hd; if (R.skill.on) p.sk = 1; p.cp = R.cap; return p; }      /* cp = このデッキの持ち主の重さの上限（12/25。相手の端末でも、持ち主の上限で推しの上乗せを数える） */      // sk = この端末は必殺技あり（対人で、両方にこの印がある時だけ必殺技を動かす。古い版は読み飛ばす）
  function deckFrom(p) {      // 置き場のデッキ → 盤で使う形。おかしな物は null
    if (!p || !Array.isArray(p.ids) || p.ids.length !== R.deckSize) return null;
    var cards = [], seen = {};
    for (var k = 0; k < p.ids.length; k++) {
      var df = defOf(p.ids[k]), sk = +((p.s || [])[k] || 0);
      if (!df || seen[df.id] || !(sk >= 0 && sk <= 3)) return null;
      seen[df.id] = 1; cards.push({ def: df, stack: sk | 0 });
    }
    var out = { cards: cards, oshi: typeof p.o === 'number' && p.o >= -1 && p.o < cards.length ? p.o | 0 : -1 };
    // 12/25: 持ち主の重さの上限（cp）。会場ランク（k）の上限と合っている時だけ使う。無い時（古い版の相手）は、今までどおり自分の上限で数える
    //   前は、どちらの端末も「自分の上限」で相手の推しの上乗せまで数えていたので、上限のちがう2人の対人戦では、2台の点数が食いちがっていた
    var rk = R.rank[+p.k | 0]; if (typeof p.cp === 'number' && rk && rk.cap === p.cp) out.cap = p.cp;
    return out;
  }
  // 留守番ライブ: 留守番デッキ（3つ目の置き場。そろっていなければ、いちばん強いデッキ）を置いておく（中身が同じなら6時間に1回だけ書く）
  //   h = 隠す2枚（置き場の r/<uid>/d の文字の中なので、Firebase の決まりは変えなくてよい）
  function shareDeck() { if (!netOn()) return; rankPush(); var d = awayDeck(); if (d.cards.length !== R.deckSize || E.deckWeight(d) > R.cap) return; try { Online.share(deckPayload(d, awayHide(d))); } catch (e) { /* 置けなくても遊べる */ } }
  // みんなのランキング（12/06 夕方）: 自分の数字を置く・上位50人を見る
  function rankPush(force) { try { Online.rankPut({ n: (S.data.name || 'ななしのファン').slice(0, 12), c: crownLv(), k: curRank(), f: S.data.fans || 0, w: S.data.rec.win || 0, z: S.count(), b: bestAlbum().map(function (c) { return c.id + ':' + Math.max(0, S.stack(c.id)); }).join(','), p: bio40(S.data.bio) }, force); } catch (e) { /* 置けなくても遊べる */ } }
  // ひとこと紹介（12/06 夜 内田さん「名前みたいに、何文字か限定して紹介文を入れられると面白い」）: 40文字まで。
  //   ほかの人に見える文なので、リンク・メールアドレス・電話番号らしい物は入れられない（見る側でも、当てはまる物は出さない）
  var BIO_NG = /https?:|www\.|\.(com|net|org|jp|io|me|ly|xyz|link|site)\b|[@＠]|\d{3,}\s*[-ー－]?\s*\d{3,}|[０-９]{3,}/i;
  function bio40(s) { s = String(s || '').replace(/\s+/g, ' ').trim().slice(0, 40); return BIO_NG.test(s) ? '' : s; }
  // ベストアルバム（12/06 夕方 内田さん「その人のベストアルバムみたいなやつ。10種類ぐらい」→ 同じ日に「CD はだいたい12曲。ベスト12に」）: 持っている札から、レア度の高い順・重ねた数の多い順に12枚
  var RARO = ['N', 'R', 'SR', 'SSR', 'SSSR'];
  function albumAuto() {
    return Object.keys(S.data.owned || {}).map(defOf).filter(function (d) { return d; })
      .sort(function (a, b) { return (RARO.indexOf(b.rar) - RARO.indexOf(a.rar)) || (S.stack(b.id) - S.stack(a.id)) || (a.id < b.id ? -1 : 1); });
  }
  // 12/06 夜 内田さん「自分のベストアルバムって、どこで12曲決めるの」→ 自分で選べるようにした（S.data.album＝選んだ札の id の並び）。
  //   選んだ札を先に（選んだ順）、空いた所は今までどおり自動（レア度・重ねた数の順）で埋める＝いつも12曲そろう
  function albumMine() { return (S.data.album || []).filter(function (id) { return S.has(id) && defOf(id); }).slice(0, 12); }
  // 12/06 夜 内田さん「外したら、その人が入れない限り空欄に。一番初めはオートでいいけど、その後は自分で押さない限り外しっぱなし（推しが3曲しかない人もいる）」
  //   S.data.album が無い＝最初の自動（レア度の高い札から12曲・集めるほど入れ替わる）／並びがある＝その曲だけ（空いた所は空いたまま）
  function albumSet() { return Array.isArray(S.data.album); }
  function bestAlbum() { return albumSet() ? albumMine().map(defOf) : albumAuto().slice(0, 12); }
  // ===== ベストアルバムの12曲を選ぶ画面（自分のページから開く）=====
  var AP = { sel: [], q: '', r: '', n: 120, auto: false, side: 'front' };
  function albumOpen() { AP = { sel: bestAlbum().map(function (d) { return d.id; }), q: '', r: '', n: 120, auto: !albumSet(), side: 'back' }; albumDraw(true); }      // 最初の自動の12曲も、上に並べた所から始める（外すのも入れ替えるのも楽）
  function albumList() {      // 持っている札を、絞り込み（レア度・曲名や歌手名）に合わせて並べる
    var q = qKey(AP.q);      // 12/23 交換所の検索と同じ決まり（ひらがな・カタカナ、全角・半角を区別しない）
    return albumAuto().filter(function (d) { return (!AP.r || d.rar === AP.r) && (!q || qOf(d).indexOf(q) >= 0); });
  }
  // 札1枚。表＝小さい札／裏＝曲を紹介する面（小さく）。🔍＝大きく開く（裏返せる。とじるとこの画面へ戻る）
  // 小さい札の「裏」（12/06 夜 内田さん「曲の名前だけだから。歌手の名前と歌の2つが見えた方がいい」）:
  //   本物の裏面は小さくすると字が読めないので、曲名と歌手名だけを大きな字で見せる札にする
  function nameFace(d) { return '<div class="nf r' + d.rar + '"><i>' + d.rar + '</i><b>' + esc(d.title) + '</b><span>' + esc(d.artist || E.act(d)) + '</span>' + (d.year ? '<small>' + d.year + '</small>' : '') + '</div>'; }
  function apMini(d, num, act) {
    var face = AP.side === 'back' ? nameFace(d) : '<div class="see">' + C.mini({ def: d, stack: S.stack(d.id) }, { noTrait: true }) + '</div>';
    return '<div class="apc' + (num ? ' on' : '') + (AP.side === 'back' ? ' bk' : '') + '" data-a="' + (act || 'apTog') + '" data-v="' + d.id + '">' + (num ? '<i class="apn">' + num + '</i>' : '') + (act ? '' : '<button class="apz" data-a="card" data-v="' + d.id + '" title="大きく見る（裏返せます）">🔍</button>') + face + '</div>';
  }
  // 空いた枠（点線）を押した時に出す「この枠に入れる札を選ぶ」（12/06 夜 内田さん「下から探すんじゃなくて、点々の所を押すと選べるように」）
  function apChoose() {
    var q = qKey(AP.q2), l = albumAuto().filter(function (d) { return AP.sel.indexOf(d.id) < 0 && (!q || qOf(d).indexOf(q) >= 0); });
    return (l.length ? '<div class="apgrid' + (AP.side === 'back' ? ' bk' : '') + '">' + l.slice(0, AP.n2).map(function (d) { return apMini(d, 0, 'apPick'); }).join('') + '</div>' : '<p class="mu">当てはまる札がありません。</p>') +
      (l.length > AP.n2 ? '<button class="btn wide" data-a="apMore2">もっと見る（あと ' + (l.length - AP.n2) + ' 枚）</button>' : '');
  }
  function apSlot() {
    if (AP.sel.length >= 12) return;
    AP.q2 = ''; AP.n2 = 120;
    var old = ov2.querySelector('.apch'); if (old) old.remove();
    ov2.querySelector('.apk').insertAdjacentHTML('beforeend', '<div class="apch"><div class="apchb"><div class="apchh"><b>' + (AP.sel.length + 1) + '曲目に入れる札を選ぶ</b><span class="row"><button class="btn sm" data-a="apSide2">' + apSide2Txt() + '</button><button class="btn sm" data-a="apChX">やめる</button></span></div>' +
      '<p class="mu" style="margin:0 0 6px">押すと、その札が' + (AP.sel.length + 1) + '曲目に入ります。</p><input id="apQ2" placeholder="曲名・歌手名でさがす"><div id="apChB">' + apChoose() + '</div></div></div>');
  }
  function apSide2Txt() { return AP.side === 'back' ? '🃏 表で見る' : '💿 裏返す'; }
  function apSide2() {      // 選ぶ窓の中で裏返す（後ろの選ぶ画面も同じ向きにそろえる）
    AP.side = AP.side === 'back' ? 'front' : 'back';
    ov2.querySelectorAll('[data-a=apSide]').forEach(function (e) { e.classList.toggle('pri', e.getAttribute('data-v') === AP.side); });
    $('apTop').innerHTML = albumTop(); $('apBody').innerHTML = albumGrid(); $('apChB').innerHTML = apChoose();
    var b = ov2.querySelector('[data-a=apSide2]'); if (b) b.textContent = apSide2Txt();
  }
  function apPick(id) {
    var c = ov2.querySelector('.apch'); if (c) c.remove();
    if (AP.sel.indexOf(id) < 0 && AP.sel.length < 12) AP.sel.push(id);
    AP.auto = false; albumDraw();
  }
  // 自分のページ・ランキングの人のページの札も、ボタン1つで裏（曲名と歌手名）にできる。どの画面でも同じ向きを覚えておく
  var ALS = 'back';      // 12/07 内田さん「裏（曲名・歌手名・年）の方が見やすい。はじめからこっちで」
  function alTile(def, stack, act, z) {
    return '<div class="see"' + (z ? ' style="zoom:' + z + '"' : '') + ' data-a="' + act + '" data-v="' + def.id + '"><div class="alf">' + C.mini({ def: def, stack: stack }, { noTrait: true }) + '</div>' + nameFace(def) + '</div>';
  }
  function alSideBtn() { return '<button class="btn sm alsd" data-a="alSide">' + (ALS === 'back' ? '🃏 表（ゲームの面）を見る' : '💿 曲名と歌手名で見る') + '</button>'; }
  function alSide() {
    ALS = ALS === 'back' ? 'front' : 'back';
    ov2.querySelectorAll('.alw').forEach(function (e) { e.classList.toggle('bk', ALS === 'back'); });
    ov2.querySelectorAll('.alsd').forEach(function (e) { e.outerHTML = alSideBtn(); });
  }
  function albumGrid() {
    var l = albumList(), h = l.slice(0, AP.n).map(function (d) { var k = AP.sel.indexOf(d.id); return apMini(d, k >= 0 ? k + 1 : 0); }).join('');
    return (l.length ? '<div class="apgrid' + (AP.side === 'back' ? ' bk' : '') + '">' + h + '</div>' : '<p class="mu">当てはまる札がありません。</p>') + (l.length > AP.n ? '<button class="btn wide" data-a="apMore">もっと見る（あと ' + (l.length - AP.n) + ' 枚）</button>' : '');
  }
  function albumTop() {
    var s = AP.sel.map(defOf), cells = '';
    for (var i = 0; i < 12; i++) cells += s[i] ? apMini(s[i], i + 1) : '<div class="apc emp' + (AP.side === 'back' ? ' bk' : '') + '" data-a="apSlot"><i class="apn">' + (i + 1) + '</i><span>空き<br>＋ 押して選ぶ</span></div>';
    return '<p class="apcnt">選んだ曲 <b>' + s.length + '</b>／12<small>' + (AP.auto ? 'いまは自動で選んだ12曲です。押すと外れ、下から選ぶと入ります' : (s.length < 12 ? '点線の「空き」を押すと、そこに入れる札を選べます。空いた所は、自分で入れるまで空いたままです（12曲そろえなくても大丈夫）' : '')) + '</small></p><div class="apsel' + (AP.side === 'back' ? ' bk' : '') + '">' + cells + '</div>';
  }
  function albumDraw(first) {
    if (!first && ov2.querySelector('.apk')) { $('apTop').innerHTML = albumTop(); $('apBody').innerHTML = albumGrid(); return; }      // 入力欄の文字を消さないように、上と下だけ書き直す
    var rb = function (v, t) { return '<button class="btn sm' + (AP.r === v ? ' pri' : '') + '" data-a="apRar" data-v="' + v + '">' + t + '</button>'; };
    var sb = function (v, t) { return '<button class="btn sm' + (AP.side === v ? ' pri' : '') + '" data-a="apSide" data-v="' + v + '">' + t + '</button>'; };
    ov2.className = 'ov'; ov2.innerHTML = '<button class="x" data-a="close2">✕</button><div class="bd apk"><button class="btn sm" data-a="prof">‹ 自分のページへもどる</button><h3>💿 ベストアルバムの12曲を選ぶ</h3>' +
      '<p class="mu" style="margin:0 0 8px">押すと入り、もう一度押すと外れます。選んだ順に1曲目・2曲目…になります。🔍 を押すと大きく見られます（裏返せます）。ランキングで、ほかの人があなたのページを開くと見られます。</p>' +
      '<div class="row apsd">' + sb('front', '🃏 表で見る') + sb('back', '💿 裏（曲の紹介）で見る') + '</div>' +
      '<div id="apTop">' + albumTop() + '</div>' +
      '<div class="row apbt"><button class="btn" data-a="apClear">おまかせ（自動）に戻す</button><button class="btn pri" data-a="apSave">これで決める</button></div>' +
      '<h4>持っている札から選ぶ</h4><div class="row aprf">' + rb('', 'すべて') + RARO.slice().reverse().map(function (r) { return rb(r, r); }).join('') + '</div>' +
      '<input id="apQ" placeholder="曲名・歌手名でさがす" value="' + esc(AP.q) + '">' +
      '<div id="apBody">' + albumGrid() + '</div></div>';
    ov2.hidden = false; if (first) ov2.scrollTop = 0;
  }
  function apTog(id) {
    var k = AP.sel.indexOf(id);
    if (k >= 0) AP.sel.splice(k, 1);
    else if (AP.sel.length >= 12) { toast('12曲までです', '入れ替える時は、上の曲を押して外してから選んでください'); return; }
    else AP.sel.push(id);
    AP.auto = false; albumDraw();
  }
  function apSave() {
    if (AP.auto) delete S.data.album; else S.data.album = AP.sel.slice(0, 12);      // 自動のまま決めた時は、自動のまま（集めるほど入れ替わる）
    S.save(); if (netOn()) rankPush(true);
    toast('ベストアルバムを決めました', AP.auto ? 'いまは自動（レア度の高い札から12曲）です' : (AP.sel.length < 12 ? AP.sel.length + ' 曲です。空いた所は空いたままです' : '12曲そろいました'));
    OV2B = []; showProf(); albScroll();
  }
  // 大きく開いた札から外す（自分のページのベストアルバムの札を押した時だけ出る）。外した所は、自分で入れるまで空いたまま
  function albOut(id) {
    S.data.album = bestAlbum().map(function (d) { return d.id; }).filter(function (x) { return x !== id; });
    S.save(); if (netOn()) rankPush(true);
    toast('ベストアルバムから外しました', '空いた所は、自分で入れるまで空いたままです');
    OV2B = []; showProf(); albScroll();
  }
  function albScroll() { var e = ov2.querySelector('.palb'); if (e) ov2.scrollTop = Math.max(0, e.offsetTop - 20); }
  document.addEventListener('input', function (e) { if (e.target && e.target.id === 'apQ2') { AP.q2 = e.target.value; AP.n2 = 120; $('apChB').innerHTML = apChoose(); } });
  document.addEventListener('input', function (e) { if (e.target && e.target.id === 'apQ') { AP.q = e.target.value; e.target.setAttribute('value', AP.q); AP.n = 120; $('apBody').innerHTML = albumGrid(); } });      // value の印も書きかえる（札を大きく開いて戻った時に、文字が消えないように）
  function albumFrom(str) {      // 置き場の「id:重ね,…」→ 札の並び（知らない札・おかしな数は飛ばす）
    return String(str || '').split(',').slice(0, 12).map(function (x) { var p = x.split(':'), d = defOf(p[0]), s = +p[1]; return d ? { def: d, stack: s >= 0 && s <= 3 ? s | 0 : 0 } : null; }).filter(function (c) { return c; });
  }
  var RKT = { f: ['ファン', '人'], w: ['勝ち', '勝'], z: ['集めた札', '種類'] }, RKL = { f: 'f', list: [] };
  function rankOpen(f) {
    f = RKT[f] ? f : 'f'; rankPush();
    var head = '<button class="x" data-a="close2">✕</button><div class="bd rkp"><h3>🏆 みんなのランキング</h3><div class="rktab">' + Object.keys(RKT).map(function (k) { return '<button class="btn' + (k === f ? ' pri' : '') + '" data-a="rankOpen" data-v="' + k + '">' + RKT[k][0] + '</button>'; }).join('') + '</div>';
    ov2.className = 'ov'; ov2.innerHTML = head + '<p class="mu">読みこんでいます…</p></div>'; ov2.hidden = false; ov2.scrollTop = 0;
    Online.rankTop(f).then(function (list) {
      if (ov2.hidden || !ov2.querySelector('.rkp')) return;
      RKL = { f: f, list: list }; rankNote(f, list);
      var mine = list.filter(function (r) { return r.me; })[0], h = head;
      h += '<p class="rkme">' + (mine ? 'あなたは <b>' + (list.indexOf(mine) + 1) + ' 位</b>' : 'あなたは 50位より下です。遊ぶほど上がります') + '</p><p class="mu" style="margin:0 0 8px">1〜10位の人は、押すと その人のベストアルバム（いちばん良い札12曲）と留守番デッキが見られます。</p><ol class="rkl">';
      // 12/06 夕方 内田さん「ちっちゃい。もっと大きく」「1位から10位までは、押すとその人の情報が見られる」
      h += list.map(function (r, i) { return '<li class="' + (r.me ? 'me' : '') + (i < 3 ? ' t' + (i + 1) : '') + (i < 10 ? ' can" data-a="rankWho" data-v="' + i : '') + '"><span class="rn">' + (i < 3 ? ['🥇', '🥈', '🥉'][i] : (i + 1)) + '</span>' + crownSvg(r.c, 40) + '<b class="nm">' + esc(nm12(r.n)) + '</b><span class="rv">' + r[f] + '<small>' + RKT[f][1] + '</small></span>' + (i < 10 ? '<i class="go">›</i>' : '') + '</li>'; }).join('') + '</ol>';
      if (!list.length) h += '<p class="mu">まだだれもいません。</p>';
      ov2.innerHTML = h + '</div>';
    }, function () { if (ov2.querySelector('.rkp')) ov2.innerHTML = head + '<p class="mu">いまは読めません。電波がもどったら、もう一度押してください。</p></div>'; });
  }
  // ランキングの人のページ: 王冠・数字・ベストアルバム10枚・留守番デッキ
  function rankWho(i) {
    var r = RKL.list[+i]; if (!r) return;
    var rk = R.rank[Math.max(0, Math.min(R.rank.length - 1, r.k))], al = albumFrom(r.b);
    var cards = function (cs, z) { return '<div class="rkcs alw' + (ALS === 'back' ? ' bk' : '') + '">' + cs.map(function (c) { return alTile(c.def, c.stack, 'card', z); }).join('') + '</div>'; };
    var h = '<button class="x" data-a="close2">✕</button><div class="bd rkp rkwho"><button class="btn sm" data-a="rankOpen" data-v="' + RKL.f + '">‹ ランキングへもどる</button>' +
      '<div class="pc">' + crownSvg(r.c, 110) + '</div><h3>' + (+i < 3 ? ['🥇', '🥈', '🥉'][+i] + ' ' : (+i + 1) + '位　') + esc(nm12(r.n)) + (r.me ? '（あなた）' : '') + '</h3>' +
      '<p class="mu" style="margin:0 0 10px">' + (r.c ? CROWN[r.c - 1][1] + '　' : '') + '会場ランク ' + (r.k + 1) + '／' + R.rank.length + '　' + esc(rk ? rk.place : '') + '</p>' +
      (bio40(r.p) ? '<p class="rkbio">💬 ' + esc(bio40(r.p)) + '</p>' : '') +
      '<div class="rkst">' + Object.keys(RKT).map(function (k) { return '<span' + (k === RKL.f ? ' class="on"' : '') + '><small>' + RKT[k][0] + '</small><b>' + r[k] + '</b><i>' + RKT[k][1] + '</i></span>'; }).join('') + '</div>' +
      '<h4>💿 ベストアルバム（' + (al.length || 12) + '曲）</h4>' + (al.length ? '<div class="row apsd">' + alSideBtn() + '</div>' + cards(al, 0.62) : '<p class="mu">まだ曲が入っていません。</p>') +
      '<h4>🏠 留守番デッキ</h4><div id="rkDeck"><p class="mu">読みこんでいます…</p></div></div>';
    ov2.className = 'ov'; ov2.innerHTML = h; ov2.hidden = false; ov2.scrollTop = 0;
    Online.deckOf(r.u).then(function (g) {
      var e = $('rkDeck'); if (!e) return;
      var d = g && deckFrom(g.p);
      e.innerHTML = d ? awayView(d, hideIds(d, g.p.h), 0.62) + '<p class="mu" style="margin:6px 0 0">総合力 <b>' + E.deckPower(d) + '</b>　留守番の成績 ' + g.w + '勝 ' + g.l + '敗<br>5枚のうち2枚は、戦うまで分かりません</p>' : '<p class="mu">この人は、留守番デッキを置いていません。</p>';
    }, function () { var e = $('rkDeck'); if (e) e.innerHTML = '<p class="mu">いまは読めません。</p>'; });
  }
  // 自分のいちばん良い順位（3種類のうち）。上の名前の後ろに出す（12/06 夕方 内田さん「一番いい数字のやつを、名前の後ろに 何々1位 って見やすく」）
  function rankNote(f, list) {
    var b = S.data.rkBest || {}, now = Date.now(); b.v = b.v || {};
    var i = -1; list.forEach(function (r, k) { if (r.me) i = k; });
    b.v[f] = i >= 0 ? i + 1 : 0; b.t = b.t || {}; b.t[f] = now;
    var best = null; Object.keys(RKT).forEach(function (k) { var v = b.v[k]; if (v && (!best || v < best.r)) best = { k: k, r: v }; });
    var old = S.data.rkBest && S.data.rkBest.best, ch = JSON.stringify(old || null) !== JSON.stringify(best);
    b.best = best; S.data.rkBest = b;
    if (ch) { S.save(); header(); Array.prototype.forEach.call(document.querySelectorAll('.mebar'), function (e) { e.innerHTML = meHtml(42); }); }      // せまい画面の名前の枠（パックの面の上）も書き直す
  }
  function rankMine(force) {      // 3種類を読み直す（10分に1回まで）
    if (!netOn()) return;
    var b = S.data.rkBest || {}, t = b.t || {};
    Object.keys(RKT).forEach(function (k) { if (force || !(Date.now() - (t[k] || 0) < 10 * 60e3)) Online.rankTop(k).then(function (l) { rankNote(k, l); }, function () { }); });
  }
  function rankBadge() {
    var b = S.data.rkBest && S.data.rkBest.best; if (!b || !netOn()) return '';
    return '<em class="rkbg r' + Math.min(4, b.r) + '" data-a="rankOpen" data-v="' + b.k + '">' + (b.r <= 3 ? ['🥇', '🥈', '🥉'][b.r - 1] : '🏆') + ' ' + RKT[b.k][0] + ' ' + b.r + '位</em>';
  }
  // 対戦の面の下の説明（対人・留守番の見方）と、自分の留守番デッキの成績
  function netNote() {
    if (!netOn()) return '';
    return '<div class="pn net"><p class="nh">👥 ほかの人と対戦</p><p class="mu" style="margin:4px 0 0">上の相手には、<b>対人</b>（いまこの画面を開いている人）と<b>留守番</b>（ほかの人が置いていったデッキ・動かすのはコンピューター）が入ることがあります。総合力の差が5くらいまでの人を選んで、コンピューターと入れ替えます。対人に申し込んで10秒で返事が無い時は、その人のデッキと留守番ライブで戦います。</p>' +
      '<p id="lbIdle" class="invw" hidden>😴 3分さわらなかったので、対人さがしをお休みしています。画面のどこかにさわると、また始まります。</p>' + '<button class="btn wide rkb2" data-a="rankOpen" data-v="f">🏆 みんなのランキング<small>ファン・勝ち・集めた札の数で、上位50人</small></button><button class="btn wide invb" data-a="invite">🔗 友だちを対戦に呼ぶ<small>リンクを送ると、友だちと時間を合わせて対人ができます</small></button><p id="ghMine" class="mu ghm"></p></div>';
  }
  // 留守番の相手を2人まで（総合力の差が5まで → いなければ10まで。その中から近い順）
  function pickGhosts(list) {
    var P = E.deckPower(S.deck());
    var os = list.map(function (g) {
      var d = deckFrom(g.p), p = E.deckPower(d), v = RK(+g.p.k || 0);
      return { name: nm12(g.p.n), deck: d, power: p, label: p > P ? '自分より上' : (p < P ? '自分より下' : '同じ強さ'), ai: { k: 12, loose: 0.32 }, tier: p > P ? 'up' : (p < P ? 'down' : 'same'), venue: v.venue, place: v.place, ghost: g.uid, crown: +g.p.c || 0, gw: g.w, gl: g.l, hide: g.p.h };
    });
    var near = os.filter(function (o) { return Math.abs(o.power - P) <= 5; });
    for (var i = near.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = near[i]; near[i] = near[j]; near[j] = t; }      // 差5までの中は、毎回ちがう人に
    if (near.length < 2) near = near.concat(os.filter(function (o) { var d = Math.abs(o.power - P); return d > 5 && d <= 10; }).sort(function (a, b) { return Math.abs(a.power - P) - Math.abs(b.power - P); }));
    return near.slice(0, 2);
  }
  // Fabas 公式の留守番デッキ（12/06 夕方 内田さん「Q と Kiku は、あなたが適当に組んで作って」）。人が少ない時期でも、留守番の枠が空にならないように
  //   Q（臨床心理士）= こころ・夢・涙・空の歌／Kiku（恋愛カウンセラー）= 恋の歌。強さは自分の総合力に合わせる（差5の中）。勝ち負けは置き場に書かない
  var OFFI = [
    // t = 名前に付ける二つ名（12/06 夕方 内田さん「Kiku と Q のところに、なんか入れてあげて。7つの歌声を操る Kiku とか…あなたに任せます」）
    { n: 'Q', t: '心の奥まで聴く Q', re: /心|こころ|ココロ|夢|涙|空|星|希望|ありがとう|明日|光|奇跡|祈|Heart|heart|Dream|dream/, why: '臨床心理士 Q が、こころ・夢・涙の歌でそろえたデッキ', d: 1 },
    { n: 'Kiku', t: '7つの歌声を操る Kiku', re: /恋|愛|好き|すき|スキ|キス|ラブ|Love|LOVE|love|ハート|片想い|片思い|会いたい|kiss|Kiss/, why: '恋愛カウンセラー Kiku が、恋の歌でそろえたデッキ', d: -1 }
  ];
  function officialGhosts() {
    var me = bestDeck(), P = E.deckPower(me), maxStack = 0, v = RK(curRank());
    me.cards.forEach(function (c) { if (c.stack > maxStack) maxStack = c.stack; });
    // 12/07 内田さん「Q と Kiku がいつも同じ人。ランダムにしないと」→ 並びを作り直すたびに、だれも出ない 4割・Q 3割・Kiku 3割（2人そろっては出さない）。
    //   出ない時の空き枠は、名前も強さも毎回かわるコンピューターのまま
    var rr = Math.random(), use = rr < 0.4 ? [] : [OFFI[rr < 0.7 ? 0 : 1]];
    return use.map(function (f) {
      var pool = CARDS.filter(function (c) { return f.re.test(String(c.title || '')); });
      if (pool.length < 20) pool = CARDS;      // 歌が少ない時は、ぜんぶの札から
      var tg = P + f.d + Math.floor(Math.random() * 3) - 1, d = null, p = 0, bd = null, bp = 0;
      for (var a = 0; a < 12; a++) { d = AI.cpuDeck(pool, tg, Math.random, maxStack); p = E.deckPower(d); if (!bd || Math.abs(p - tg) < Math.abs(bp - tg)) { bd = d; bp = p; } if (Math.abs(p - P) <= 5 && Math.abs(p - tg) <= 1) break; }
      if (Math.abs(bp - P) > 5) { bd = AI.cpuDeck(CARDS, P, Math.random, maxStack); bp = E.deckPower(bd); }
      return { name: f.t || ('Fabas の ' + f.n), deck: bd, power: bp, label: bp > P ? '自分より上' : (bp < P ? '自分より下' : '同じ強さ'), ai: { k: 12, loose: 0.32 }, tier: bp > P ? 'up' : (bp < P ? 'down' : 'same'), venue: v.venue, place: v.place, official: f.why, crown: crownLv() };
    });
  }
  function netAfterVs(force) {
    if (!netOn()) return;
    shareDeck();
    if (!VS.refT || Date.now() - VS.refT > 300000) { VS.refT = Date.now(); refCheck(); }
    if ((!VS.ghosts || force || Date.now() - (VS.gt || 0) > 300000) && !VS.gload) {      // 5分たったら読み直す（新しく置かれたデッキも出るように）
      VS.gload = true; VS.gt = Date.now();
      Online.ghosts(function (p) { return !!deckFrom(p); }).then(function (list) { VS.ghosts = pickGhosts(list); }, function () { VS.ghosts = []; })
        .then(function () { VS.gload = false; paintOpp(); });
    }
    if (!VS.recBusy) { VS.recBusy = true; Online.myRec().then(function (r) {      // 12/25: 問い合わせが重ならないようにし、「前に見た後の勝ち」は払う直前に数え直す（重なると、同じ勝ちの分を2回払う道があった）
      var nw = Online.recNew ? Online.recNew(r) : r;
      var e = $('ghMine'); if (e) e.innerHTML = r.shared ? '🏠 あなたの留守番デッキ（デッキの「3 🏠 留守番」・5枚そろうまでは、いちばん強いデッキ）の成績　<b>' + r.w + '勝 ' + r.l + '敗</b>' : '';
      var hm = nw.newW > 0 ? medalForHome(nw.newW) : 0; if (hm) { S.save(); header(); }      // 12/23 留守番デッキが勝った分のメダル（1勝10枚・1日100枚まで）
      if (nw.newW + nw.newL > 0 && !B) toast('🏠 留守番のあいだに', 'あなたのデッキが ' + nw.newW + '勝 ' + nw.newL + '敗 しました' + (hm ? '（メダル +' + hm + ' 枚）' : ''));
      Online.markSeen(r);
    }).catch(function () { /* つながらない時は出さない */ }).then(function () { VS.recBusy = false; }); }
  }
  // ----- 人と対戦: 待合（12/06 夕方 内田さん「探すより、人がいたら画面に出ていて自分が押す」「1分は長い。30秒、下手すりゃ10秒」）-----
  //   対戦の画面を開いている間だけ、待合に今のデッキを出す（10秒ごと）。ほかの人を6秒ごとに読み、総合力の差が5までの人を相手の並びへ入れる。
  //   申し込まれた側には「受ける／断る」が8秒出る。返事が無い・断られた → 申し込んだ側は、その人のデッキと留守番ライブで戦う（待たせない）
  var LB = { on: false, lastT: 0, lastL: 0, d: '', busy: false, offer: null, ch: null };
  // ほかの人の名前: URL・メールアドレスらしい物は出さない（宣伝・荒らしよけ。12/06 夕方 公開前の点検で足した）
  function nm12(n) { n = String(n || '').slice(0, 12); return !n || /https?:|www\.|\.(com|net|org|jp|io|me|ly|xyz)\b|[@＠]/i.test(n) ? 'ななしのファン' : n; }
  // 3分さわらなかったら、対人さがしをお休みにする（12/06 夜 内田さん「5分いる人はいない。3分で」）（開きっぱなしで置き場の無料枠＝月10GB を食わないように。さわると再開）
  var LASTIN = Date.now();
  function idleNow() { return Date.now() - LASTIN > 3 * 60e3 && Date.now() - ((INV && INV.t) || 0) > 15 * 60e3; }      // 12/22 招待で待っている間（QR を出してから・招待で来てから15分）は休まない。相手がデッキを作る間に見えなくなっていたため
  function idleShow() { ['lbIdle', 'invIdle'].forEach(function (id) { var e = $(id); if (e) e.hidden = !(view === 'vs' && idleNow()); }); }
  ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(function (ev) { document.addEventListener(ev, function () { var was = idleNow(); LASTIN = Date.now(); if (was) idleShow(); }, { passive: true }); });
  function lobbyWant() { return netOn() && view === 'vs' && !B && !LB.ch && !document.hidden && deckOk() && !idleNow(); }
  function lobbyLoop() {
    idleShow();
    if (LB.busy || LB.offer) return;
    if (!lobbyWant()) { if (LB.on) { LB.on = false; Online.leave(); } if (VS.people && VS.people.length && !B) { VS.people = []; } return; }
    if (invPending()) { if (LB.on) { LB.on = false; Online.leave(); } invLoop(); return; }      // 招待で来た人は、まず呼んでくれた人につなぐ
    LB.busy = true;
    var me = S.deck(), d = JSON.stringify(deckPayload(me)), P = E.deckPower(me);
    var p0 = (!LB.on || Date.now() - LB.lastT > 10000 || d !== LB.d) ? Online.presence(d, LB.on && d === LB.d).then(function () { LB.on = true; LB.lastT = Date.now(); LB.d = d; }) : Promise.resolve();
    p0.then(function () { return LB.on ? Online.myOffer() : null; }).then(function (m) {
      if (m && m.mid && m.u && typeof m.d === 'string' && lobbyWant()) return lobbyOffer(m);
      if (Date.now() - LB.lastL < 6000) return;
      LB.lastL = Date.now();
      return Online.people().then(function (list) {
        var os = [];
        list.forEach(function (x) {
          var pp; try { pp = JSON.parse(x.d); } catch (e) { return; }
          var dd = deckFrom(pp); if (!dd) return;
          var p = E.deckPower(dd), inv = x.u === INV.u; if (!inv && Math.abs(p - P) > 5) return;      // 12/06 内田さん「総合力が差があるから、せめて5ぐらいの上下で」（招待してくれた人は別）
          var v = RK(+pp.k || 0);
          os.push({ name: nm12(pp.n), deck: dd, power: p, label: p > P ? '自分より上' : (p < P ? '自分より下' : '同じ強さ'), ai: { k: 12, loose: 0.32 }, tier: p > P ? 'up' : (p < P ? 'down' : 'same'), venue: v.venue, place: v.place, person: x.u, crown: +pp.c || 0, inv: inv });
        });
        os.sort(function (a, b) { return (b.inv ? 1 : 0) - (a.inv ? 1 : 0) || Math.abs(a.power - P) - Math.abs(b.power - P); });
        var key = os.map(function (o) { return o.person; }).join(',');
        if (key !== VS.pkey) {
          var was = (VS.people || []).map(function (o) { return o.person; }), fresh = os.slice(0, 2).filter(function (o) { return was.indexOf(o.person) < 0; });
          VS.pkey = key; VS.people = os.slice(0, 2); VS.pnew = VS.pnew || {};
          fresh.forEach(function (o) { VS.pnew[o.person] = Date.now(); });
          paintOpp();
          if (fresh.length && view === 'vs' && !B) {      // 12/06 夕方 内田さん「対人が来ましたよ、と分かる演出を。カードが当たった時みたいに回るとか」
            toast('⚡ 対人が来ました！', esc(fresh[0].name) + ' さんが、いま対戦の画面にいます');
            try { Snd.play('rare'); } catch (e) { /* 鳴らなくてよい */ }
            setTimeout(function () { Array.prototype.forEach.call(document.querySelectorAll('#oppList .opp.arr'), function (e) { e.classList.remove('arr'); }); }, 5000);
          }
        }
      });
    }).catch(function () { /* つながらない時は、コンピューターだけで遊べる */ }).then(function () { LB.busy = false; });
  }
  setInterval(lobbyLoop, 2000);
  window.addEventListener('pagehide', function () { if (LB.on) Online.leave(true); });
  // ----- 友だちを呼ぶリンク（12/06 夕方 内田さん「みんながこのゲームをしてくれないと対人も増えない」→ 知り合いどうしなら、時間を合わせて対人ができる）-----
  //   リンク = 公開アドレス + ?vs=<自分の番号>。開いた人は、デッキがそろって対戦の画面に来ると、呼んだ人へ自動で申し込む（呼んだ人は対戦の画面で待つ）
  // ===== 効き目メーター（12/25 朝 内田さん・原文「効き目メーター（名前なしの数だけ数える物）をゲームに入れて公開して。」）=====
  //   宣伝をどこに出すと人が来て、そのうち何人が1戦するのかを知るための物。書くのは「入口の印・最初に開いた時刻・言葉・スマホか PC か・対戦の数・使ったプレゼントコード」だけ。
  //   名前・ひとこと・持っている札・端末のくわしい情報は書かない。置き場 v/<名前の無いログインの番号>。読めるのは管理用の番号だけ（決まり firebase_rules.json の v）。
  //   入口の印: アドレスの ?s=yt など（英数字と - _ で16文字まで）→ 無ければ、対戦の招待（?vs=）は inv → 無ければ、来る前にいたサイトの名前だけ（r:youtube.com。ページのアドレスは読まない）→ 無ければ '-'
  //   メーターを入れる前から遊んでいた人は 'old'（入口が分からないので、新しく来た人の数に混ぜない）。印は最初の1回で決まり、後から変わらない。
  //   数える道具 = tools/meter_report.py（PM 用・公開の束には入らない）。通信に失敗しても遊びは止めない。自動の確かめ（webdriver）では書かない（netOn）。
  //   ※ 下の INV が ?vs= をアドレスから消す前に、入口の印を読む（順番を入れ替えない）
  var MT_KEY = 'oshifes_meter' + (window.OSHI_SLOT || ''), MT_STEPS = [1, 3, 10, 30, 100];
  var MT_SRC = (function () {
    try {
      var q = /[?&]s=([A-Za-z0-9_\-]{1,16})(?:&|$)/.exec(location.search); if (q) return q[1].toLowerCase();
      if (/[?&]vs=[A-Za-z0-9]{10,40}/.test(location.search)) return 'inv';
      var h = document.referrer ? new URL(document.referrer).hostname.replace(/^(www|m|l|lm)\./, '') : '';
      if (!h) return '-';
      return h === location.hostname ? 'site' : ('r:' + h).replace(/[^a-z0-9:.\-]/gi, '').slice(0, 32);
    } catch (e) { return '-'; }
  })();
  function mtGet() { try { return JSON.parse(localStorage.getItem(MT_KEY) || 'null'); } catch (e) { return null; } }
  function mtSet(m) { try { localStorage.setItem(MT_KEY, JSON.stringify(m)); } catch (e) { /* 入らなくても遊べる */ } }
  function mtSend(m, o, done) {      // 届いた時だけ done（端末の覚えを進める）。届かなければ、次に開いた時・次の対戦の後にもう一度
    try { Online.meter(o).then(function () { done(); mtSet(m); }, function () { /* 数えられなくても遊びは止めない */ }); } catch (e) { /* 同じ */ }
  }
  // 2026-12-30: リンクの下見ロボットが「来た」に混ざっていた（画面を1度も押していない）ので、1回でも押されるまで送らない。開く前から見張る
  var MT_TOUCH = { done: false, then: null }, MT_EV = ['pointerdown', 'keydown', 'touchstart'];
  function mtOnTouch() {
    MT_TOUCH.done = true; MT_EV.forEach(function (n) { window.removeEventListener(n, mtOnTouch, true); });
    var f = MT_TOUCH.then; MT_TOUCH.then = null; if (f) f();
  }
  MT_EV.forEach(function (n) { window.addEventListener(n, mtOnTouch, { capture: true, passive: true }); });
  function mtStart() {      // ゲームを開いて1.5秒後に1回
    if (!netOn() || wazaOn()) return;
    var m = mtGet();
    if (!m) {
      var d = S.data, r = d.rec || {}, played = (d.opened || 0) > 0 || ((r.win || 0) + (r.lose || 0) + (r.draw || 0)) > 0 || (d.days || 1) > 1;
      m = { s: played ? 'old' : MT_SRC, t: Date.now(), ok: 0, n: 0, b: 0, g: '' }; mtSet(m);
    }
    if (m.ok) { mtBattle(); return; }      // 前に届かなかった分があれば、ここで書く
    var come = function () {      // 2026-12-30: 「来た」の1行。先に押されていれば今（開いて1.5秒後）、まだなら最初に押された時
      var now = mtGet() || m; if (now.ok) return;      // 待っている間に、ほかのタブが送っていたら送らない
      mtSend(now, { t: now.t, s: now.s, l: (window.I18N && I18N.lang) === 'en' ? 'en' : 'ja', d: /Mobi|Android|iPhone|iPad/.test(navigator.userAgent) ? 'sp' : 'pc' }, function () { now.ok = 1; });
    };
    if (MT_TOUCH.done) come(); else MT_TOUCH.then = come;
  }
  function mtBattle() {      // 対戦が1つ終わるたびに呼ぶ。書くのは 1・3・10・30・100 戦目をこえた時だけ（置き場を混ませない）
    if (!netOn()) return; var m = mtGet(); if (!m || !m.ok) return;
    var r = S.data.rec || {}, tot = (r.win || 0) + (r.lose || 0) + (r.draw || 0), step = 0;
    MT_STEPS.forEach(function (x) { if (tot >= x) step = x; });
    if (step <= (m.n || 0)) return;
    var o = { n: tot }; if (!m.b && m.s !== 'old') o.b = Date.now();      // b = 最初の対戦が終わった時刻（前から遊んでいた人には付けない）
    mtSend(m, o, function () { m.n = step; m.b = 1; });
  }
  function mtCode(c) {      // 使ったプレゼントコードの名前（合っていたコードだけ）。配った所に対して、どれだけ使われたかを見る
    if (!netOn()) return; var m = mtGet(); if (!m || !m.ok) return;
    var g = m.g ? m.g.split(',') : []; if (g.indexOf(c) >= 0) return; g.push(c);
    var s = g.join(',').slice(0, 80);
    mtSend(m, { g: s }, function () { m.g = s; });
  }
  var INV = (function () {
    var u = null, m = /[?&]vs=([A-Za-z0-9]{10,40})/.exec(location.search);
    try { if (m) { sessionStorage.setItem('oshifes_inv', m[1]); var rest = location.search.replace(/([?&])vs=[^&]*&?/, '$1').replace(/[?&]$/, ''); history.replaceState(null, '', location.pathname + rest); /* 招待の印だけ消す（ほかの印は残す） */ } u =sessionStorage.getItem('oshifes_inv'); } catch (e) { u = m && m[1]; }
    return { u: u, done: false, off: false, hold: false, msg: '', t: u ? Date.now() : 0 };
  })();
  // 招待で来た人を、呼んでくれた人へ必ず先につなぐ（12/22 内田さん「留守番対戦でリアル対戦にはならなかった」）
  //   前は、つながる前に留守番の相手が並び、先にそれを選ぶと申し込みが黙って消えていた。今は、つながるか自分でやめるまで、この画面を上に出して相手の並びを押せなくする
  //   相手は一覧からさがさず、招待の番号で直接読む。いるかどうかは、時刻が新しい か 読むたびに時刻が動いている（2台の時計がずれていても見える）
  function invPending() { return !!INV.u && !INV.done && !INV.off && INV.u !== Online.uid; }
  function invBox(msg) {
    var again = INV.hold, e = $('invSt');
    if (e && e.getAttribute('data-h') === String(again)) { if (e.textContent !== T(msg)) e.textContent = msg; return; }
    if (!ov2.hidden && !e) return;      // ほかの箱を見ている時は、閉じるまで待つ
    ov2.className = 'ov';
    ov2.innerHTML = '<div class="bd pvp"><h3>🔗 招待してくれた人と対戦</h3>' + (again ? '' : '<div class="pvs"><i></i><i></i><i></i></div>') + '<p class="pvm" id="invSt" data-h="' + again + '">' + msg + '</p>' + (again ? '<button class="btn pri wide" data-a="invAgain">もう一度申し込む</button>' : '') + '<button class="btn wide" data-a="invOff" style="margin-top:10px">ほかの相手と遊ぶ</button></div>';
    ov2.hidden = false;
  }
  function invLoop() {
    if (INV.hold) { invBox(INV.msg); return; }
    invBox(INV.msg || '相手につないでいます…');
    LB.busy = true;
    Online.auth().then(function () { return invPending() ? Online.call('GET', '/q/' + INV.u) : null; }).then(function (e) {
      if (!lobbyWant() || !invPending()) return;
      var away = '相手の画面を待っています。相手に「対戦」の画面を開いてもらってください。';
      if (!e || typeof e.d !== 'string') { INV.t0 = null; INV.msg = away; invBox(away); return; }
      var fresh = Math.abs(Date.now() - e.t) < 40000 || (INV.t0 != null && INV.t0 !== e.t); INV.t0 = e.t;
      if (!fresh) { INV.msg = away; invBox(away); return; }
      if (e.m) { INV.msg = '相手は、ほかの人の申し込みに答えています。少し待ってください。'; invBox(INV.msg); return; }
      var pp = null; try { pp = JSON.parse(e.d); } catch (x) { /* 下で知らせる */ }
      var dd = pp && deckFrom(pp);
      if (!dd) { INV.hold = true; INV.msg = '相手のデッキを読めませんでした。2台ともページを読み込み直してください。'; invBox(INV.msg); return; }
      if (!ov2.hidden && !$('invSt')) return;
      var P = E.deckPower(S.deck()), p = E.deckPower(dd), v = RK(+pp.k || 0);
      INV.msg = '';
      pvpChallenge({ name: nm12(pp.n), deck: dd, power: p, label: '対人', ai: { k: 12, loose: 0.32 }, tier: p > P ? 'up' : (p < P ? 'down' : 'same'), venue: v.venue, place: v.place, person: INV.u, crown: +pp.c || 0, inv: true });
    }).catch(function () { INV.msg = 'いまはつながりません。電波を確かめてください。'; if (lobbyWant() && invPending()) invBox(INV.msg); }).then(function () { LB.busy = false; });
  }
  // 招待の間は、スマホの画面を消さない（消えると、相手から見えなくなる）。使えない機種では何もしない
  var WAKE = null;
  function awake() {
    if (!navigator.wakeLock || WAKE || document.hidden || Date.now() - (INV.t || 0) > 15 * 60e3) return;
    navigator.wakeLock.request('screen').then(function (w) { WAKE = w; w.addEventListener('release', function () { WAKE = null; }); setTimeout(function () { w.release().catch(function () { }); }, 15 * 60e3); }).catch(function () { });
  }
  document.addEventListener('visibilitychange', awake);
  setTimeout(function () {      // 招待のリンクから始めた人は、その人の紹介で始めたことにする
    if (!INV.u || !netOn() || !refOk()) return;
    Online.auth().then(function () { if (INV.u === Online.uid) return; return refStart(INV.u).then(function (g) { toast('🎉 紹介スタート特典', 'パックの券 ' + REF_GIFT.n + ' 枚と、SSR・SSSR のカードをもらいました', g); if (view === 'pack') renderPack(); }); }).catch(function () { });
  }, 2500);
  setTimeout(refCheck, 4000);
  setTimeout(function () { rankMine(); }, 6000); setInterval(function () { rankMine(); }, 10 * 60e3);      // 名前の後ろの「◯◯ N位」を読み直す（10分に1回まで）
  function inviteUrl(uid) { var base = /^https?:/.test(location.protocol) && !/localhost|127\.0\.0\.1|^192\.168/.test(location.hostname) ? location.origin + location.pathname : 'https://fabas-official.github.io/oshifes/'; return base + '?vs=' + uid; }
  function invite() {
    if (!netOn()) return;
    Online.auth().then(function () {
      var url = inviteUrl(Online.uid), txt = T('推しフェス おはこカードバトルで対戦しよう！ このリンクを開いて、デッキを作ったら「対戦」の画面に来てね。');
      ov2.className = 'ov';
      ov2.innerHTML = '<div class="bd pvp inv"><h3>🔗 友だちを対戦に呼ぶ</h3><p>このリンクを友だちに送ってください。友だちが開いて「対戦」の画面に来ると、あなたに申し込みが届きます。<b>あなたは、この「対戦」の画面で待っていてください。</b></p><p id="invIdle" class="invw" hidden>😴 しばらくさわらなかったので、対人さがしをお休みしています。画面のどこかにさわると、また始まります。</p>' + invQr(url) +
        '<input class="invu" readonly value="' + esc(url) + '" onclick="this.select()"><div class="row" style="justify-content:center;gap:8px;flex-wrap:wrap;margin-top:10px">' +
        (navigator.share ? '<button class="btn pri" data-a="invShare">📤 送る</button>' : '') +
        '<button class="btn' + (navigator.share ? '' : ' pri') + '" data-a="invCopy">📋 コピー</button>' +
        '<a class="btn" target="_blank" rel="noopener" href="https://line.me/R/share?text=' + encodeURIComponent(txt + '\n' + url) + '">LINE で送る</a>' +
        '<a class="btn" target="_blank" rel="noopener" href="https://x.com/intent/post?text=' + encodeURIComponent(txt) + '&url=' + encodeURIComponent(url) + '">X で送る</a></div>' +
        myCodeBox() + '<button class="btn wide" data-a="close2" style="margin-top:12px">とじる</button></div>';
      ov2.hidden = false; myCodeFill();
      INV.mine = { url: url, txt: txt }; INV.t = Date.now(); awake();
    }, function () { toast('いまはつながりません', '電波がもどったら、もう一度押してください'); });
  }
  // 招待リンクの QR（12/22 内田さん「招待QRを作って」）: 同じ部屋の家族や友だちが、スマホのカメラで読み取って入れる。端末の中で作り、外へは送らない。作れない時は出さない（リンクはそのまま使える）
  function invQr(url) {
    var s = ''; try { s = window.QR ? QR.svg(url) : ''; } catch (e) { s = ''; }
    return s ? '<div class="invq">' + s + '<p><b>📷 近くにいる人は、これを読み取るだけ</b><span>スマホのカメラを向けると、招待のページが開きます</span></p></div>' : '';
  }
  function invCopy() {
    var u = INV.mine && INV.mine.url; if (!u) return;
    var ok = function () { toast('コピーしました', 'LINE やメールに貼りつけて送ってください'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(u).then(ok, function () { var e = document.querySelector('.invu'); if (e) { e.select(); try { document.execCommand('copy'); ok(); } catch (x) { /* 長押しでコピー */ } } });
    else { var e = document.querySelector('.invu'); if (e) { e.select(); try { document.execCommand('copy'); ok(); } catch (x) { /* 長押しでコピー */ } } }
  }
  function invShare() { var m = INV.mine; if (!m || !navigator.share) return; navigator.share({ title: T('推しフェス おはこカードバトル'), text: m.txt, url: m.url }).catch(function () { /* やめた時は何もしない */ }); }
  // 申し込まれた側: 8秒のあいだ「受ける／断る」
  function lobbyOffer(m) {
    var pp; try { pp = JSON.parse(m.d); } catch (e) { pp = null; }
    var od = pp && deckFrom(pp);
    if (!od) { LB.on = false; return; }      // おかしな申し込み → 次の回で待合を書き直す（＝断る）
    var t0 = Date.now(), my = LB.d, lim = m.inv ? 20 : 8;
    LB.offer = { m: m, tick: setInterval(function () { var e = $('ofT'); var r = lim - Math.floor((Date.now() - t0) / 1000); if (e) e.textContent = Math.max(0, r); if (r <= 0) offerNo(); }, 250) };
    ov2.className = 'ov';
    ov2.innerHTML = '<div class="bd pvp"><h3>' + (m.inv ? '🔗 招待した友だちが来ました！' : '⚡ 対戦の申し込み') + '</h3><p><b>' + esc(nm12(pp.n)) + '</b> さん（総合力 ' + E.deckPower(od) + '）から、対戦の申し込みが来ました。</p><p class="mu">あと <b id="ofT">' + lim + '</b> 秒で、自動で断ります</p><div class="row" style="justify-content:center;gap:10px"><button class="btn pri" data-a="ofYes">受ける</button><button class="btn" data-a="ofNo">断る</button></div></div>';
    ov2.hidden = false;
    try { Snd.play('tear'); } catch (e) { /* 鳴らなくてよい */ }
    LB.offer.my = my;
  }
  function offerEnd() { if (!LB.offer) return null; var o = LB.offer; clearInterval(o.tick); LB.offer = null; close2(); return o; }
  function offerNo() { var o = offerEnd(); if (!o) return; LB.on = false; LB.lastT = 0; }      // 次の回に待合を書き直す＝申し込みが消える
  function offerYes() {
    var o = offerEnd(); if (!o) return;
    var x = pvpSetup(o.m.d); if (!x) { LB.on = false; return; }
    LB.busy = true;
    Online.accept(o.m, o.my, x).then(function (r) { LB.on = false; LB.busy = false; netBegin(r); }, function () { LB.busy = false; LB.on = false; toast('つながりませんでした', '相手が取り消したようです'); });
  }
  // 申し込んだ側: 10秒まで返事を待つ。だめなら、その人のデッキと留守番ライブ
  function pvpChallenge(o) {
    if (!o || !deckOk()) return;
    var tok = LB.ch = { inv: !!o.inv }, t0 = Date.now();
    if (LB.on) { LB.on = false; Online.leave(); }
    ov2.className = 'ov';
    var lim = o.inv ? 22 : 10;
    ov2.innerHTML = '<div class="bd pvp"><h3>⚡ 対戦を申し込みました</h3><div class="pvs"><i></i><i></i><i></i></div><p class="pvm"><b>' + esc(o.name) + '</b> さんの返事を待っています…</p><p class="mu">あと <span id="pvT">' + lim + '</span> 秒。' + (o.inv ? '' : '返事が無い時は、この人のデッキと留守番ライブで戦います。') + '</p><button class="btn wide" data-a="chCancel">やめる</button></div>';
    ov2.hidden = false;
    var tick = setInterval(function () { var e = $('pvT'); if (e) e.textContent = Math.max(0, lim - Math.floor((Date.now() - t0) / 1000)); }, 250);
    var h = Online.challenge(o.person, JSON.stringify(deckPayload(S.deck())), o.inv);
    tok.h = h; tok.tick = tick;
    h.p.then(function (r) {
      clearInterval(tick);
      if (LB.ch !== tok) return;
      LB.ch = null; close2();
      if (r && r.mid) { if (o.inv) INV.done = true; netBegin(r); return; }
      if (o.inv) { INV.done = false; INV.hold = true; INV.msg = '返事がありませんでした。相手に「受ける」を押してもらってください。'; if (!INV.off) invBox(INV.msg); else toast('返事がありませんでした', 'もう一度「対戦を申し込む」を押すと、また届きます'); return; }
      toast(r === 'taken' ? 'ほかの人が先に申し込んでいました' : '返事がありませんでした', 'かわりに ' + o.name + ' さんのデッキと、留守番ライブで戦います');
      var g = {}; for (var k in o) g[k] = o[k];
      delete g.person; g.ghost = o.person; g.gw = 0; g.gl = 0;
      startBattle(g);
    }, function () { clearInterval(tick); if (LB.ch === tok) { LB.ch = null; close2(); } });
  }
  function chCancel() { var t = LB.ch; if (!t) return; if (t.inv) { INV.off = true; setTimeout(function () { if (view === 'vs' && !B) renderVs(); }, 0); } LB.ch = null; clearInterval(t.tick); if (t.h) t.h.cancel(); close2(); }
  // 待っていた側（受けた側）が、ステージのお題・会場・きょうの主役を決める（両方の盤を同じにするため）
  function pvpSetup(od) {
    var p; try { p = JSON.parse(od); } catch (e) { return null; }
    if (!deckFrom(p)) return null;
    var r = RK(curRank());
    return { fx: AI.pickFx().map(function (f) { return window.STAGE_FX.indexOf(f); }), v: r.venue, pl: r.place, star: starArtist() || '' };
  }
  // ----- 人と対戦: 相手さがし -----
  var PV = null;
  function pvpStart() {
    if (!netOn()) return;
    if (!deckOk()) { toast('デッキが5枚そろっていません', '「デッキ」で組んでから対戦できます'); return; }
    pvpStop();
    var me = S.deck(), myD = JSON.stringify(deckPayload(me)), t0 = Date.now();
    var show = function (msg, none) {
      ov2.className = 'ov';
      ov2.innerHTML = '<div class="bd pvp"><h3>⚡ 人と対戦</h3>' + (none
        ? '<p>' + msg + '</p><div class="row" style="justify-content:center;gap:10px"><button class="btn pri" data-a="pvp">もう一度さがす</button><button class="btn" data-a="pvpGhost">留守番ライブで遊ぶ</button></div><button class="btn wide" data-a="close2" style="margin-top:12px">とじる</button>'
        : '<div class="pvs"><i></i><i></i><i></i></div><p class="pvm">' + msg + '</p><p class="mu">いまのデッキ（総合力 ' + E.deckPower(me) + '）で戦います。<span id="pvT"></span></p><button class="btn wide" data-a="pvpCancel">やめる</button>') + '</div>';
      ov2.hidden = false;
    };
    show('相手をさがしています…');
    var pv = PV = { tick: setInterval(function () { var e = $('pvT'); if (e) e.textContent = '　あと ' + Math.max(0, 60 - Math.round((Date.now() - t0) / 1000)) + ' 秒'; }, 1000) };
    pv.h = Online.find(myD, {
      status: function (m) { if (PV !== pv) return; var e = ov2.querySelector('.pvm'); if (e) e.textContent = m; },
      // 待っていた側が、ステージのお題・会場・きょうの主役を決める（両方の盤を同じにするため）
      setup: function (od) {
        var p; try { p = JSON.parse(od); } catch (e) { return null; }
        if (!deckFrom(p)) return null;
        var r = RK(curRank());
        return { fx: AI.pickFx().map(function (f) { return window.STAGE_FX.indexOf(f); }), v: r.venue, pl: r.place, star: starArtist() || '' };
      },
      match: function (m) { if (PV !== pv) return; pvpStop(true); close2(); netBegin(m); },
      none: function () { if (PV !== pv) return; pvpStop(true); show('いま対戦を待っている人がいませんでした。少し時間をおいて、もう一度さがしてみてください。留守番ライブなら、すぐ遊べます。', true); }
    });
  }
  function pvpStop(keep) { if (!PV) return; clearInterval(PV.tick); if (!keep && PV.h) PV.h.cancel(); PV = null; }
  function netSeed(mid) { var h = 2166136261, i, t = String(mid); for (i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }      // 文字 → 32ビットの数（FNV-1a）
  function netBegin(m) {
    var s = m.setup, side = m.side, mp, op;
    try { mp = JSON.parse(s['d' + side]); op = JSON.parse(s['d' + (1 - side)]); } catch (e) { toast('相手とつながりませんでした', 'もう一度さがしてください'); return; }
    var me = deckFrom(mp), od = deckFrom(op), fx = (s.fx || []).map(function (i) { return window.STAGE_FX[i]; });
    if (!me || !od || fx.length !== 3 || fx.some(function (f) { return !f; })) { toast('相手とつながりませんでした', 'もう一度さがしてください'); return; }
    var P = E.deckPower(me), p = E.deckPower(od);
    var o = { name: nm12(op.n), deck: od, power: p, label: '対人', tier: p > P ? 'up' : (p < P ? 'down' : 'same'), venue: R.venue[s.v] ? s.v : 'fes', place: s.pl || '', online: true, uid: String(s['u' + (1 - side)] || ''), crown: +op.c || 0, seen: [] };
    if (view !== 'vs') nav('vs');
    // 12/24 必殺技: 両方のデッキに「必殺技あり」の印（sk）がある時だけ動かす。抽選の種は試合の番号から作る（両方の端末で同じ）。片方が古い版なら、その試合は必殺技なし
    var seed = (R.skill.on && mp.sk && op.sk && m.mid) ? netSeed(m.mid) : false;
    startBattle(o, { me: me, fx: fx, star: s.star || null, side: side, mid: m.mid, seed: seed });
  }
  // ----- 人と対戦: 試合の最中 -----
  // 1手ずつ置き場に書く（m/<試合>/mv/<自分の側>/<ターン>）。両方そろったら、どちらの端末も同じ決まりでめくる
  // 自分の持ち時間は1手60秒（過ぎたら、おまかせで出す）。相手の合図が25秒とだえた／手が85秒来ない／相手がやめた → こちらの勝ち
  function netStart() {
    var n = B.net, me0 = B;
    n.api = Online.joinMatch({ mid: n.mid, side: n.side }, { onData: function (d) { if (B === me0 && !n.stopped) netData(d); } });
    n.seenHb = Date.now(); n.lastHb = null;
    n.tick = setInterval(function () { if (B === me0 && !n.stopped) netTick(); }, 1000);
    n.unload = function () { if (B === me0 && !B.st.over) Online.endNow(n.api, { w: 1 - n.side, why: 'leave' }); };
    window.addEventListener('pagehide', n.unload);
    netTurnStart();
  }
  function netTurnStart() { var n = B.net; n.mvN = (n.mvN || 0) + 1; n.deadline = Date.now() + (n.mvN === 1 ? 30000 : 20000);      /* 12/06 夕方 内田さん「一番初め30秒で相手を確認して、その後は20秒とか15秒ぐらいで指す」 */ n.waitSince = 0; }
  function netClock() {
    var n = B && B.net; if (!n) return '';
    if (B.wait) return '⏳ 相手を待っています';
    return '⏱ のこり ' + Math.max(0, Math.ceil((n.deadline - Date.now()) / 1000)) + ' 秒';
  }
  function netTick() {
    var n = B.net, e = $('nTm'); if (B.st.over) return;
    if (e) { e.textContent = netClock(); e.classList.toggle('hot', !B.wait && n.deadline - Date.now() < 11000); }
    if (Date.now() - n.seenHb > 25000) return (n.api && n.api.myOk && Date.now() - n.api.myOk() > 15000) ? netLose('cut') : netWin('left');      // 12/25: 自分の合図も届いていない＝切れたのは自分
    if (B.wait && n.waitSince && Date.now() - n.waitSince > 45000) return netWin('slow');
    if (!B.busy && Date.now() > n.deadline) { omakase(); go(); }      // 時間切れ: おまかせで出す
  }
  function netData(d) {
    var n = B.net, hb = d.hb && d.hb[1 - n.side];
    if (hb !== undefined && hb !== n.lastHb) { n.lastHb = hb; n.seenHb = Date.now(); }
    if (d.end && !B.st.over && d.end.w === n.side) return netWin('left');
    netCheck();
  }
  function netGo() {
    var n = B.net, mm = { i: B.sel.i, s: B.sel.s }, tn = B.st.turn;
    B.busy = true; B.wait = true; n.myMv = mm; n.myTurn = tn; n.waitSince = Date.now();
    n.api.move(tn, mm).catch(function () { return n.api.move(tn, mm); }).catch(function () { /* 届かない時は、相手の側で時間切れになる */ });
    renderBattle();
    netCheck();
  }
  function netCheck() {
    var n = B.net; if (!B.wait || !n.myMv) return;
    var d = n.api.data(), mv = d.mv && d.mv[1 - n.side], cm = mv && mv[n.myTurn];
    if (!cm || typeof cm.i !== 'number' || typeof cm.s !== 'number') return;
    if (!B.st.hands[1][cm.i] || E.legalStages(B.st, 1).indexOf(cm.s) < 0) return netWin('left');      // 決まりに合わない手（こわれた手）は、相手の負け
    var mm = n.myMv; n.myMv = null;
    playTurn(mm, { i: cm.i, s: cm.s });
  }
  function netWin(why) {
    var st = B.st; if (st.over) return;
    netStop(); st.over = true; st.winner = 0; B.leave = why; B.busy = false; B.wait = false;
    showResult();
  }
  function netLose(why) {      // 12/25: 自分の通信が切れた時。相手の側では「合図がとだえた＝勝ち」になるので、こちらは負けにそろえる（前は、切れた側も勝ちになっていた）
    var st = B.st; if (st.over) return;
    netStop(); st.over = true; st.winner = 1; B.leave = why; B.busy = false; B.wait = false;
    showResult();
  }
  function netStop() {
    var n = B && B.net; if (!n || n.stopped) return; n.stopped = true;
    clearInterval(n.tick); window.removeEventListener('pagehide', n.unload);
    if (n.api) n.api.close(n.side === 0 ? 60000 : 0);      // 試合の記録は、待っていた側が1分後に消す
  }

  // ================= 遊び方 =================
  // 遊び方の4つの段: できたものに印が付く。押すとその画面へ移る。12/05 夜 内田さん「何ももらえないなら、パックの面は今日のミッションだけにして、これは遊び方の中に組みこめばいい」→ 遊び方の面の頭に出す
  function stepsHtml() {
    var d = S.data, games = d.rec.win + d.rec.lose + d.rec.draw, dk = S.deck();
    var stp = function (no, ok, to, t, body, go) {
      return '<div' + (to ? ' data-a="nav" data-v="' + to + '"' : '') + (ok ? ' class="dn"' : '') + '><i' + (ok ? ' class="ok">✓' : '>' + no) + '</i><span><b>' + t + (ok ? '<small>できた</small>' : (go ? '<small class="go">' + go + ' ›</small>' : '')) + '</b>' + body + '</span></div>';
    };
    return '<div class="pn steps big">' +
      stp(1, d.opened > 0, '', '名曲を集めよう', 'パックを開けると、あの頃のヒット曲がカードになって出てきます。', '') +
      stp(2, dk.cards.length >= R.deckSize, 'deck', '推しの5枚でデッキを組もう', '「おまかせ」で自動でも組めます。いちばん好きな1枚を「推し」に決めると、その札が強くなります（推し活）。', 'デッキへ') +
      stp(3, games > 0, 'vs', 'フェスで対戦', '昼・夕方・夜の3つのステージに札を出して、2つ取った方の勝ち。勝つとカードがもらえます。', '対戦へ') +
      stp(4, E.deckBonds(dk).length > 0, 'deck', '絆をそろえよう', '同じ歌手・同じ年の札をデッキに入れると「絆」ができて、人気が上がります。5枚ぜんぶ同じ歌手なら「推しの5枚」。', 'デッキへ') + '</div>';
  }
  var HOWM = 'easy';      // 遊び方の面の見せ方: easy = かんたん／detail = くわしく
  // 遊び方に足した説明（12/24 内田さん「遊び方の詳しいところにも、必殺技とかいろいろ細かく書いたやつを入れてあげて。簡単な方にも簡単に説明を、わかりやすく」）
  //   数字は RULES から出す（数字を変えた時に、ここも同じになる）。必殺技の所は、試し版（?sk=1）の時だけ出す。
  //   英語にする時に1文ずつ当てるので、1つの文の中に太字などの飾りを入れていない（js/i18n.js の「12/24 遊び方」）
  function howNewEasy() {
    return '<h3 class="ezh">遊んでいると出てくる物</h3><ul class="ezt w6">' +
      '<li><b>会場ランク</b><span>対戦するとファンが増えて、ライブの会場が大きくなっていきます（全部で' + R.rank.length + '）。</span></li>' +
      '<li><b>メダル</b><span>対戦に勝った時と、会場が上がった時にもらえます。「交換所」で、好きなカードと交換できます。</span></li>' +
      (R.pick && R.pick.on ? '<li><b>ごほうび</b><span>対戦に勝つと、袋が2つ出ます。好きな方を1つえらぶと、カードが1枚もらえます。</span></li>' : '') +
      '<li><b>今日の1問</b><span>パックの面に、毎日1問のクイズが出ます。答えると、メダルがもらえます。</span></li>' +
      '<li><b>歌詞カード</b><span>カードを押して大きく開くと、下に「歌詞カードを表示する」のボタンが出ます。</span></li>' +
      (R.skill.on ? '<li><b>必殺技</b><span>強いカード（SR より上）を出すと、ときどき必殺技が出て、人気の合計が変わります。押すボタンはありません。</span></li>' : '') + '</ul>';
  }
  function howNewDetail() {
    var M = R.medal, K = R.skill, L = window.LYRICS, site = L ? L.jp.name : '歌詞サイト', caps = [], md = 0, mn = 1e9, mx = 0, i;
    for (i = 1; i < R.rank.length; i++) {
      if (R.rank[i].cap > R.rank[i - 1].cap) caps.push('<span>' + esc(R.rank[i].place) + '</span> → <b>' + R.rank[i].cap + '</b>');
      if (!md && R.rank[i].medal) md = i + 1;
      if (R.rank[i].medal) { mn = Math.min(mn, R.rank[i].medal); mx = Math.max(mx, R.rank[i].medal); }
    }
    var pc = function (r) { return '<b>' + r + '</b> ' + K.att[r][0][0] + '% → ' + K.att[r][3][0] + '%'; };
    return '<div class="pn"><h3>会場ランクとファン</h3><p>・対戦するとファンが増えます。勝つと多く、負け・引き分けでも少し増えます。強い相手に勝つほど多く増えます。<br>' +
        '・ファンが決まった数になると、会場が1つ上がります。会場は全部で ' + R.rank.length + ' あります。<br>' +
        '・会場が上がるたびに、パックが1つもらえます。会場によっては、毎日のパックの数・勝ちのごほうびの回数・推しの歌手の出やすさも増えます。<br>' +
        '・デッキの重さの上限は ' + R.rank[0].cap + ' から始まり、会場が上がると増えます：<br>　' + caps.join('　／　') +
        (md === 2 ? '<br>・会場が上がるたびに、メダルももらえます（' + fmtN(mn) + '〜' + fmtN(mx) + ' 枚。大きい会場ほど多い）。' : (md ? '<br>・会場ランク ' + md + ' から上（海外の会場）では、上がるたびにメダルももらえます。' : '')) + '</p></div>' +
      '<div class="pn"><h3>メダルと交換所</h3><p>・対戦に勝つと、メダルがもらえます（人との対戦は、負け・引き分けでももらえます）。会場が上がった時にも、もらえます。<br>' +
        '・下の「交換所」で、好きなカードと交換できます。SSSR は ' + fmtN(M.price.SSSR) + ' 枚、SSR は ' + fmtN(M.price.SSR) + ' 枚です。<br>' +
        '・毎週の新カードは、NEW の ' + M.newDays + ' 日が終わってから交換できます。季節の限定カードは交換できません。<br>' +
        '・すでに持っているカードと交換すると、重ねが1つ進みます（最大まで重ねたカードは交換できません）。' + howBoost() + '</p>' +
        '<p style="margin:8px 0 0"><button class="btn sm" data-a="shHow">🏅 メダルのもらい方（枚数の表）</button></p></div>' +
      (R.pick && R.pick.on ? '<div class="pn"><h3>勝った時のごほうび（2つの袋）</h3><p>・対戦に勝つと、ごほうびの袋が2つ出ます。1つえらぶと、中のカードが1枚もらえます（1日にもらえる回数は、会場で決まります）。<br>' +
        '・「💗 あなた好み」は、推しの歌手か、いちばん多く持っている年代のカードが出やすい袋です。「🌏 いろいろ」は、全部のカードから出ます。<br>' +
        '・レア度（SR・SSR・SSSR）の出やすさは、どちらの袋も同じです。えらばなかった袋の中身も、その場で見られます。<br>' +
        '・えらばずに次へ進んだ時は、「あなた好み」の袋のカードが届きます。負けた時の残念賞は、袋は1つです。</p></div>' : '') +
      '<div class="pn"><h3>今日の1問（毎日のクイズ）</h3><p>・パックの面の「🎵 今日の1問」を押すと、曲名と歌手名が出ます。その曲が何年の歌かを、3つの年から1つえらびます。<br>' +
        '・正解で、メダルが ' + M.quiz.ok + ' 枚もらえます。外れても、参加賞の ' + M.quiz.ng + ' 枚がもらえます。<br>' +
        '・答えた後に、正解の年と、その曲のカード・紹介が出ます。<br>' +
        '・答えられるのは1日1回です。問題は毎日かわります（その日は、みんな同じ問題です）。</p></div>' +
      '<div class="pn"><h3>歌詞カード</h3><p>・カードを押して大きく開くと、カードの下に「歌詞カードを表示する」のボタンが出ます。<br>' +
        '・押すと、歌詞サイト「' + esc(site) + '」の、その曲のページ（曲によっては検索の一覧）が、新しいタブで開きます。<br>' +
        '・歌詞の権利を守るため、ゲームの中には歌詞を入れていません。<br>' +
        '・対戦中は出ません（結果が出た後は出ます）。洋楽は、歌詞のページがある曲にだけ出ます。</p></div>' +
      (!K.on ? '' : '<div class="pn"><h3>必殺技</h3><p>・SR・SSR・SSSR のカードに、1つずつ付いています。カードの表の赤い字が、技の名前と効き目です。<br>' +
        '・押すボタンはありません。カードをステージに出して、めくられた時に抽選します。当たると演出が出て、人気の合計が変わります（演出は、押すと飛ばせます）。<br>' +
        '・上げる技：そのカードを出したステージの、自分の合計が上がります。<br>' +
        '・下げる技：そのステージの、相手の合計を下げます（0より下にはなりません）。<br>' +
        '・うばう技：そのステージで、相手の合計からうばって、自分の合計に足します。<br>' +
        '・守りの技：そのステージに相手の「下げる・うばう」が来た時に抽選して、よける・半分にする・はね返す、のどれかをします（カードごとに決まっています）。<br>' +
        '・出る割合（同じカードを 1枚 → 4枚 持っている時）：<br>　' + pc('SR') + '　／　' + pc('SSR') + '　／　' + pc('SSSR') + '　／　<b>守りの技</b> ' + K.def[0] + '% → ' + K.def[3] + '%<br>' +
        '・同じカードを重ねるほど、出やすく・強くなります。1つのステージで出るのは、1人1回までです。<br>' +
        '・SSSR には、その歌だけの専用の名前が付いています。カードを大きく開くと、下に、そのカードの必殺技のくわしい数字が出ます。<br>' +
        '・人と対戦する時も、両方の画面で同じ結果になります（相手が古い版のままの時は、その試合だけ必殺技なしになります）。</p></div>');
  }
  function renderHow() {
    var k = C.kindIcon;
    // 12/05 夜 内田さん「遊び方は2種類。すごく簡単な方（字を大きく）と、いまの細かい方。押して選ぶ」→ はじめは「かんたん」
    var easy = '<div class="pn hwe"><h3>このゲームは、これだけです</h3><ol class="ez">' +
      '<li><i>1</i><div><b>パックを開ける</b><span>なつかしい曲が、カードになって出てきます。</span></div><button class="btn sm" data-a="nav" data-v="pack">パックへ ›</button></li>' +
      '<li><i>2</i><div><b>「おまかせで組む」を押す</b><span>5枚のデッキが、自動でできます。</span></div><button class="btn sm" data-a="nav" data-v="deck">デッキへ ›</button></li>' +
      '<li><i>3</i><div><b>対戦で「おまかせ」→「決定」を5回</b><span>3つのステージのうち、2つ取った方の勝ち。勝っても負けても、カードが1枚もらえます（それぞれ1日3回まで）。</span></div><button class="btn sm" data-a="nav" data-v="vs">対戦へ ›</button></li>' +
      '<li><i>4</i><div><b>出たカードを押して、曲を聴く</b><span>カードを押すと裏返って、その曲を少し聴けます。「なつかしいな」と思えたら、それがこのゲームのいちばんの楽しみです。</span></div><button class="btn sm" data-a="nav" data-v="zukan">図鑑へ ›</button></li>' +
      '</ol><h3 class="ezh">下のボタンの意味</h3><ul class="ezt">' +
      '<li><b>パック</b><span>カードを引く所。</span></li><li><b>デッキ</b><span>対戦に使う5枚を決める所。</span></li><li><b>対戦</b><span>相手を選んで戦う所。</span></li>' +
      '<li><b>図鑑</b><span>集めたカードを見て、曲を聴く所（集めるのが好きな人向け）。</span></li><li><b>交換所</b><span>対戦でためたメダルを、好きなカードと交換する所。</span></li></ul>' + howNewEasy() + '<p class="ezn">「絆」（いっしょに出すと強くなる札の組み合わせ）の一覧は、デッキの面の上のボタンから見られます（もっと勝ちたい人向け）。</p>' +
      '<p class="ezn" style="text-align:center"><button class="btn pri" data-a="cardGuide" style="font-size:18px">🃏 カードの見方（図で見る）</button></p><p class="ezn"><b>パック・デッキ・対戦の3つだけで遊べます。</b>使わない物は、使わなくて大丈夫です。</p><p class="ezn">むずかしい決まりは、知らなくても遊べます。もっと知りたくなったら、上の「くわしく」を押してください。</p></div>';
    main.innerHTML = '<div class="how md-' + HOWM + '"><h1 class="t">遊び方</h1>' +
      '<div class="hwt"><button class="' + (HOWM === 'easy' ? 'on' : '') + '" data-a="howMode" data-v="easy">🔰 かんたん<small>これだけ読めば遊べます</small></button><button class="' + (HOWM === 'detail' ? 'on' : '') + '" data-a="howMode" data-v="detail">📖 くわしく<small>決まりをぜんぶ読みたい人へ</small></button></div>' +
      easy + '<div class="hwd"><p style="display:flex;gap:10px;flex-wrap:wrap;margin:0 0 10px"><button class="btn pri" data-a="cardGuide">🃏 カードの見方（図で見る）</button><button class="btn" data-a="bondList">🔗 絆の一覧（ぜんぶ見る）</button></p>' + stepsHtml() +
      '<div class="pn easy"><h3>いちばんかんたんな遊び方</h3><p><b>ぜんぶ「おまかせ」で遊べます。</b><br>① デッキの画面で「おまかせで組む」<br>② 対戦で「おまかせ」→「決定」を5回くり返す<br>これだけです。ぜんぶおまかせでも、同じ強さの相手には10回のうち6〜7回ほど、少し下の相手には8〜9回ほど勝てます。</p><p>同じ相手・同じデッキでも、ステージのお題が毎回変わるので、勝ち負けも変わります。<b>負けても、もう1回どうぞ。</b>同じ相手に3回続けて負けたら、相手を変えるか、デッキを直すのがおすすめです。</p></div>' +
      '<div class="pn"><h3>相手のことが分かる所</h3><p>・<b>相手を選ぶ面</b>：わくの色が強さです（青＝ふつうにやれば勝てる／黄＝なかなか勝てない／赤＝相当がんばらないと勝てない）。相手のデッキは5枚のうち3枚が見えます。下の「ここを押すと…」を押すと、その3枚をくわしく見られます。対戦は「対戦を申し込む」のボタンで始まります。<br>・<b>対戦の間</b>：上に相手の手札が並びます。分かっている3枚は表、あとの2枚は裏のままです。その横の「相手の札の言葉」は、相手の札の歌手・年・称号です。<b>金色で「×2」と出ている言葉は、同じステージにそろうと絆になります</b>（相手の人気が上がります）。相手が札を出すと、その分は消えます。</p></div>' +
      '<div class="pn"><h3>プレゼント</h3><p>パックの5枚目が、決まった人気以上になります。<br>・<b>はじめてのパック</b>：SSR 以上が1枚と、Fabas のカード（SR）が1枚<br>・<b>遊んだ日数</b>（休んでも減りません）：3日目に SR 以上、7日目に SSSR、そのあとは7日ごとに SSR 以上、30日ごとに SSSR<br>・<b>初めて開ける種類のパック</b>：SSR 以上が1枚（1日に1回まで）<br>・<b>10パックごと</b>：SSR 以上が1枚<br>・<b>プレゼントコード</b>：SNS などで配っているコードを、パックの面の「🎁 プレゼントコードを入れる」に入れると、パックの券・カード・メダルがもらえます（1つのコードは1回まで）</p></div>' +
      '<div class="pn"><h3>パックの種類</h3><p>・<b>年代のパック</b>（〜70年代・80年代…・洋楽）：その年代の札だけが出ます。好きな年代をねらえて、同じ札が重なりやすく、同じ歌手や同じ年の絆を作りやすいです。<br>・<b>ミックス</b>：ぜんぶの年代から出ます。<b>SR・SSR・SSSR が少し出やすい</b>です（SSR 以上が出る割合は、ほかのパックの約1.25倍）。図鑑を広く集めたい時に向きます。<br>・パックの名前の下の数字は「持っている札の数／そのパックの札の数」です。<br>・<b>年代のパックに、ちがう年の曲が入っていることがあります。</b>札は<b>歌手ごと</b>に、その歌手がいちばん活躍した年代のパックへまとめて入れているためです（たとえば 80年代のパックの松任谷由実には、1994年の「春よ、来い」も入っています）。同じ歌手の札を1つのパックで集められます。</p></div>' +
      '<div class="pn"><h3>1. 勝ち方</h3><p>ステージは3つ（昼の部・夕方の部・夜の部）。毎ターン、札を1枚ずつ同時に出します。<b>人気の合計が多い方がそのステージを取り、2つ取った方の勝ち</b>です。</p></div>' +
      '<div class="pn"><h3>勝ち負けの決まり方（くわしく）</h3><p>・ステージを<b>2つ取った方の勝ち</b>です。<br>・引き分けのステージがあって、<b>取った数が同じ</b>（1対1 など）の時は、<b>3つのステージの人気の合計が多い方の勝ち</b>です。昼が引き分け・夕方を取られても、夜を取って合計で上回れば勝てます。<br>・<b>相手が先に2つ取った</b>時は、負けが決まります。のこりの札は自動で出して、すぐ結果へ進みます（負けた時にもらえるファンと参加のカードは、取ったステージの数では変わりません）。<br>・<b>こちらが先に2つ取った</b>時は、最後まで続きます。3つとも取ると「完全勝利（3タテ）」で、ファンが' + R.fansSweep + '倍になり、ごほうびのカードも良くなります。</p></div>' +
      '<div class="pn"><h3>2. 決着の順番</h3>' + flowHtml(null) + '<p>3つのステージは、同じ会場の「昼・夕方・夜」の出番です。はじめからどこへでも出せます。最後の1枚は、かならず夜の部に出ます。会場（ライブハウス・ホール・野外フェス・スタジアム）は、相手で変わります。</p></div>' +
      '<div class="pn"><h3>3. 印の相性（ぶつかり）</h3>' + kindBlock(220) + '</div>' +
      '<div class="pn"><h3>札の見方</h3><p>左上の丸＝重さ（デッキ5枚の合計は' + R.cap + 'まで）。右上の大きい数字＝人気（強さ）。「昭和の名曲」のパックの札は、人気が' + R.boost + '倍です。その横の印＝種類。下の白い箱＝その札の特性。</p></div>' +
      '<div class="pn"><h3>知らなくても遊べるもの</h3><p><b>特性</b>・<b>絆</b>（同じ歌手や同じ年の札を同じステージに出す）・<b>ステージの効き目</b>は、ゲームが自動で足し算します。数字が動いた理由は、ステージの「うちわけ」を押すと見られます。迷ったら「おまかせ」を押してください。</p></div>' +
      '<div class="pn"><h3>「おまかせ」の使い方</h3><p><b>デッキの画面</b>：「おまかせで組む」を押すと、いちばん強い組み合わせが入ります。<b>もう1回押すと次のおすすめ</b>（同じ歌手や同じ年の絆でそろえた形・ちがう札で組んだ形）に変わり、押すたびに順番に出ます。気に入った所で止めて「このデッキで対戦へ」。<b>残したい札</b>は、デッキの札を押して「推し」（主役の1枚・軽いデッキだと人気が上がる）か「固定」にすると、おまかせで入れ替わりません（合わせて4枚まで）。<br><b>対戦の画面</b>：「おまかせ」を押すと、出す札と置き場所を選んでくれます。よければ「決定」。自分で選び直すこともできます。</p></div>' +
      '<div class="pn"><h3>重さ</h3><p>札の左上の丸の数字が重さです（N は1・R は2・SR は3・SSR は4・SSSR は5）。デッキ5枚の合計を' + R.cap + 'までにします。強い札ほど重いので、強い札ばかりは入れられません。</p></div>' +
      '<div class="pn"><h3>推しと重ね</h3><p>デッキが上限より軽い時は、「推し」に決めた1枚がその分だけ強くなります。同じ札がまた出ると自動で重なり、3回まで少しずつ強くなります。</p></div>' + howNewDetail() + '<div class="pn about"><h3>このゲームについて</h3>' + (window.I18N ? I18N.btn() : '') + '<p>非公式のファンメイドです。無料・広告なし。記録は、この端末の中だけに残ります。<br>曲名・歌手名は、曲を紹介するために載せています。曲の試聴は Apple Music のプレーヤーで、曲とジャケットの権利は、それぞれの権利者にあります。<br>このゲームの音楽・効果音・絵・データを取り出して、ゲームの外で使うことはできません。</p>' +
      '<p class="mu" style="margin:8px 0 0;font-size:12.5px">効果音の一部：効果音ラボ／そのほかの音と対戦の音楽、絵は、このゲームのために作ったものです。</p></div></div></div>';
  }

  // ================= メダル交換所（12/23）=================
  // 内田さん「図鑑とデッキの間ぐらいのところ…メダル交換所みたいな感じで…そこで選んで、交換する」「S3 つと SSR まででいい。SR は多分欲しいとは思わない…数があるから、名前検索も入れといた方がいい」
  //   置く物: SSSR と SSR だけ。季節の限定カードは置かない（CARDS に入っていない）。毎週の新カードは NEW の14日が終わってから（wkOn の間は置かない）。
  //   持っている札を選ぶと「重ね」になる。最大まで重ねた札は交換できない。値段は RULES.medal.price。
  var SH = { rar: 'SSSR', q: '', set: '', own: '', n: 96, z: 0.4 };
  // さがす言葉をそろえる（ひらがな・カタカナ、全角・半角、大文字・小文字を区別しない。空白と記号は無視）。アルバムの「曲名・歌手名でさがす」と同じ決まり
  function qKey(t) {
    t = String(t || ''); try { t = t.normalize('NFKC'); } catch (e) { /* 古いブラウザは、そのまま */ }
    return t.toLowerCase().replace(/[\u30a1-\u30f6]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0x60); }).replace(/[\s\u3000・'’`´"“”\-‐－―〜~!！?？.,、。()（）&＆]/g, '');
  }
  var QK = {};
  function qOf(d) { return QK[d.id] || (QK[d.id] = qKey(d.title + ' ' + d.artist + ' ' + E.act(d))); }
  function shopOk(c) { return !!c && (c.rar === 'SSSR' || c.rar === 'SSR') && !c.sea && !wkOn(c) && !!R.medal.price[c.rar]; }
  function shopList() {
    var q = qKey(SH.q);
    return CARDS.filter(function (c) {
      if (c.rar !== SH.rar || !shopOk(c)) return false;
      if (SH.set && c.set !== SH.set) return false;
      if (SH.own === 'y' && !S.has(c.id)) return false;
      if (SH.own === 'n' && S.has(c.id)) return false;
      return !q || qOf(c).indexOf(q) >= 0;
    });
  }
  function shCard(c) {
    var own = S.has(c.id), st = S.stack(c.id), price = R.medal.price[c.rar], left = medalLeft(), full = own && st >= 3;
    var tag = full ? '<span class="shx full">重ね最大</span>' : (left >= price ? '<span class="shx ok">' + (own ? '重ねられます' : '交換できます') + '</span>' : '<span class="shx ng">あと ' + fmtN(price - left) + ' 枚</span>');
    return '<div class="gc shc' + (full ? ' full' : '') + '" data-a="shPick" data-v="' + c.id + '">' + (own ? '<span class="shown">持っている' + (st ? '・重ね' + st : '') + '</span>' : '') +
      C.front(c, own ? ownOf(c.id) : {}, { pile: false }).replace('class="card ', 'style="zoom:' + SH.z.toFixed(3) + '" class="card ') + tag + '</div>';
  }
  function shopGrid() {
    var l = shopList(); SH.list = l; SH.n = Math.min(l.length, Math.max(96, SH.n || 96));
    if (!l.length) return '<p class="note" style="margin:10px 0">当てはまる札がありません。さがす言葉や、しぼりこみを変えてみてください。</p>';
    return '<p class="mu" style="margin:0 0 8px">' + l.length + ' 枚　札を押すと、交換の確認が開きます。</p><div class="grid" id="shgrid">' + l.slice(0, SH.n).map(shCard).join('') + '</div>' +
      (l.length > SH.n ? '<div class="row" style="justify-content:center;margin:14px 0"><button class="btn" data-a="shMore">つづきを見る（あと ' + (l.length - SH.n) + ' 枚）</button></div>' : '');
  }
  function renderShop() {
    var cols = W() >= 520 ? 4 : 3, pr = R.medal.price, left = medalLeft(); SH.z = ((W() - 24 - (cols - 1) * 8) / cols - 2) / 260;
    var h = '<h1 class="t">メダル交換所　<small class="mu">メダルを、好きな SSSR・SSR と交換</small></h1>' +
      '<div class="pn shtop"><span class="shm">🏅 メダル <b>' + fmtN(left) + '</b> 枚</span><button class="btn sm" data-a="shHow">メダルのもらい方</button></div>' +
      '<div class="fl shrar" style="align-items:center"><button data-a="shRar" data-v="SSSR"' + (SH.rar === 'SSSR' ? ' class="on"' : '') + '>SSSR<small>🏅 ' + fmtN(pr.SSSR) + ' 枚</small></button><button data-a="shRar" data-v="SSR"' + (SH.rar === 'SSR' ? ' class="on"' : '') + '>SSR<small>🏅 ' + fmtN(pr.SSR) + ' 枚</small></button></div>' +
      '<input id="shQ" class="shq" placeholder="曲名・歌手名でさがす" value="' + esc(SH.q) + '">' +
      '<div class="fl" style="align-items:center"><span class="flb">年代</span><button data-a="shSet" data-v=""' + (SH.set ? '' : ' class="on"') + '>ぜんぶ</button>' + PACKS.filter(function (p) { return p.ready && !p.mix; }).map(function (p) { return '<button data-a="shSet" data-v="' + p.id + '"' + (SH.set === p.id ? ' class="on"' : '') + '>' + esc(p.short) + '</button>'; }).join('') + '</div>' +
      '<div class="fl" style="align-items:center"><span class="flb">持ち物</span>' + [['', 'ぜんぶ'], ['n', '持っていない'], ['y', '持っている']].map(function (x) { return '<button data-a="shOwn" data-v="' + x[0] + '"' + (SH.own === x[0] ? ' class="on"' : '') + '>' + x[1] + '</button>'; }).join('') + '</div>' +
      '<div id="shBody">' + shopGrid() + '</div>' +
      '<p class="mu" style="margin:14px 0 0;font-size:12.5px">持っている札を選ぶと「重ね」になります（最大まで重ねた札は交換できません）。季節の限定カードは交換できません。毎週の新カードは、NEW の印が消えてから（14日後）並びます。</p>';
    main.innerHTML = h;
  }
  document.addEventListener('input', function (e) { if (e.target && e.target.id === 'shQ') { SH.q = e.target.value; e.target.setAttribute('value', SH.q); SH.n = 96; $('shBody').innerHTML = shopGrid(); } });
  // メダルのもらい方（枚数は RULES.medal から出す＝数字を変えた時に、ここも同じになる）
  function showMedalHow() {
    var M = R.medal, m = medalRec(), bs = medalBoost(), x = bs ? bs.mul : 1;      // x = 強化月間の倍（ふだんは 1）
    var row = function (a, b, c) { return '<tr><td>' + a + '</td><td><b>' + b + '</b></td><td>' + c + '</td></tr>'; };
    var h = '<button class="x" data-a="close2">✕</button><div class="bd"><h3 style="font-size:20px;margin-top:0">🏅 メダルのもらい方</h3><p class="mu" style="margin:0 0 10px">対戦に勝つと、メダルがもらえます。ためたメダルは、交換所で好きな SSSR・SSR と交換できます。</p>' + (bs ? boostLine().replace(' data-a="shHow"', '') + '<p class="mu" style="margin:0 0 10px">下の表は、' + bs.mul + '倍になった後の枚数です。</p>' : '') + '<table class="mdt"><tr><th>対戦</th><th>勝つと</th><th>決まり</th></tr>' +
      row('コンピューター（下・同じ強さ）', M.cpu.same * x + ' 枚', '今日のごほうびの回数の中だけ') + row('コンピューター（少し上）', M.cpu.up * x + ' 枚', '同じ') + row('コンピューター（強敵）', M.cpu.boss * x + ' 枚', '同じ') +
      row('留守番デッキに挑む', M.away * x + ' 枚', '1日 ' + M.awayMax + ' 勝分まで（今日 ' + (m.away || 0) + '）') + row('自分の留守番デッキが勝つ', '1勝 ' + M.home * x + ' 枚', '1日 ' + M.homeMax * x + ' 枚まで（今日 ' + (m.home || 0) * x + '）') +
      row('対人（リアルタイム）', M.pvpWin * x + ' 枚', '負け・引き分けでも ' + M.pvpLose * x + ' 枚。同じ相手は1日 ' + M.pvpSame + ' 試合まで') + '</table>' +
      '<p class="mu" style="margin:10px 0 0">3タテ（3つとも取る）は ' + M.sweep + ' 倍。ごほうびをもらい終わった後の「練習」の試合では、メダルは出ません。会場が上がった時にも、メダルがもらえます。' + (bs ? '<br>会場のメダルは、強化月間でも同じ枚数です。' : '') + '</p>' +
      '<p class="mu" style="margin:8px 0 0">パックの面の「今日の1問」は、正解で ' + M.quiz.ok + ' 枚、外れても ' + M.quiz.ng + ' 枚です（1日1回）。</p>' +
      '<p class="mu" style="margin:8px 0 0">これまでにもらった合計 <b>' + fmtN(m.got || 0) + '</b> 枚／交換に使った合計 <b>' + fmtN(m.used || 0) + '</b> 枚</p>' + ((m.used || 0) > (m.got || 0) ? '<p class="mu" style="margin:6px 0 0">2台で同じ時に交換した分があるので、あと ' + fmtN(m.used - m.got) + ' 枚ぶんは、これからもらうメダルから引かれます。</p>' : '') + '<button class="btn wide" data-a="close2" style="margin-top:12px">✕ とじる</button></div>';
    ov2.className = 'ov'; ov2.innerHTML = h; ov2.hidden = false; ov2.scrollTop = 0;
  }
  // 交換の確認（札・値段・交換のあとの残り・重ねになるか）
  function shopConfirm(id) {
    var c = defOf(id); if (!shopOk(c)) return;
    var own = S.has(id), st = S.stack(id), price = R.medal.price[c.rar], left = medalLeft(), full = own && st >= 3, ok = !full && left >= price;
    var z = Math.max(0.5, Math.min(1.2, (W() - 60) / 260, (window.innerHeight - 380) / 372));
    var h = '<button class="x" data-a="close2">✕</button><div class="bd shcf"><h3 style="font-size:20px;margin:0 0 8px">🏅 メダルと交換</h3><div class="shcc" style="zoom:' + z.toFixed(3) + '">' + C.front(c, own ? ownOf(id) : {}) + '</div>' +
      '<p class="shcn"><b>' + esc(c.title) + '</b><small>' + esc(c.artist) + '　' + c.rar + '</small></p>' +
      '<p class="shcp">🏅 <b>' + fmtN(price) + '</b> 枚<span>いま ' + fmtN(left) + ' 枚' + (ok ? ' → 交換のあと ' + fmtN(left - price) + ' 枚' : '') + '</span></p>' +
      (full ? '<p class="note">この札は、もう最大まで重ねています。交換できません。</p>' : (own ? '<p class="note">持っている札なので「重ね」になります（重ね ' + st + ' → ' + (st + 1) + '）。重ねるほど、札が強くなります。</p>' : '')) +
      (!full && left < price ? '<p class="note">メダルが あと <b>' + fmtN(price - left) + '</b> 枚 足りません。対戦に勝つと、メダルがもらえます。</p>' : '') +
      '<div class="row" style="justify-content:center;margin-top:12px">' + (ok ? '<button class="btn pri" data-a="shBuy" data-v="' + id + '">交換する</button>' : '') + '<button class="btn" data-a="close2">' + (ok ? 'やめる' : '✕ とじる') + '</button></div>' +
      '<p style="margin:10px 0 0"><button class="btn sm" data-a="shLook" data-v="' + id + '">🔍 この曲の紹介（裏）を見る</button></p></div>';
    ov2.className = 'ov'; ov2.innerHTML = h; ov2.hidden = false; ov2.scrollTop = 0;
  }
  // 交換する: メダルを使う → 札を渡す → 記録 → 演出。押し直しで2回使わないよう、確かめてから使う
  function shopBuy(id) {
    var c = defOf(id); if (!shopOk(c)) return;
    if (S.has(id) && S.stack(id) >= 3) return;
    var price = R.medal.price[c.rar]; if (!medalUse(price)) return;
    var gv = S.give(id); S.save(); header();
    var z = Math.max(0.5, Math.min(1.35, (W() - 50) / 260, (window.innerHeight - 300) / 372));
    var h = '<div class="bd shdone"><p class="shdt fpop">🎉 交換しました！</p><div class="shdc" style="zoom:' + z.toFixed(3) + '">' + C.front(c, ownOf(id)) + '</div>' +
      '<p class="shcn"><b>' + esc(c.title) + '</b><small>' + (gv.isNew ? '図鑑に入りました。デッキにも入れられます。' : '重ね ' + gv.stack + ' になりました。') + '</small></p>' +
      '<p class="shcp">🏅 のこり <b>' + fmtN(medalLeft()) + '</b> 枚</p><div class="row" style="justify-content:center;margin-top:12px"><button class="btn pri" data-a="shDone">つづけて見る</button><button class="btn" data-a="shToDeck">デッキへ</button></div></div>';
    ov2.className = 'ov shfx r-' + c.rar.toLowerCase(); ov2.innerHTML = h; ov2.hidden = false; ov2.scrollTop = 0;
    Snd.play('exchange'); Snd.play('rare', ORDER.indexOf(c.rar), 450);
  }

  // ================= 共通 =================
  // 王冠と名前の1組（上の欄のまん中と、せまい画面のパックの面の上に出す）
  function meHtml(px) {
    var r = R.rank[curRank()];
    return crownSvg(crownLv(), px) + '<span><b>' + esc(myName()) + '</b>' + (curTitle() ? '<em class="ttlb">🌏 ' + curTitle() + '</em>' : '') + rankBadge() + '<small>会場ランク ' + (curRank() + 1) + '／' + R.rank.length + '　' + esc(r.place) + '　' + S.data.rec.win + '勝</small><small class="hmd">🏅 メダル <b>' + fmtN(medalLeft()) + '</b> 枚</small></span>';      // 12/23 メダルの枚数を上の自分の箱にも出す
  }
  // 最初の画面（パックの面）の後ろに、いまの会場の絵をうっすら大きく出す（12/05 内田さん「自分がどのランクにいるかが分かるように」）
  function homeBg() {
    var b = $('hbg'); if (!b) { b = document.createElement('div'); b.id = 'hbg'; b.className = 'hbg'; document.body.appendChild(b); }
    var i = curRank(), r = R.rank[i], key = i + '|' + r.place;
    if (b.getAttribute('data-k') !== key) { b.setAttribute('data-k', key); b.innerHTML = Venue.pic(Venue.picOf[r.place] || 'base', i).replace('preserveAspectRatio="xMidYMid slice"', 'preserveAspectRatio="xMidYMid meet"') + '<i></i><b class="hbgn">🏟 あなたの今の会場<br><span>' + esc(r.place) + '</span><small>会場ランク ' + (i + 1) + '／' + R.rank.length + '</small></b>'; }      // 12/05 夕方: 絵の全体が見える大きさで置く（広げすぎて、どこの会場か分からなかった）
    b.classList.toggle('on', view === 'pack' && !B);
  }
  function header() {
    var lv = crownLv(), hk = $('hkw');
    if (hk && !hk.firstChild) hk.innerHTML = kindWheel(46, 'hd') + '<small>矢印の先の<br>印に強い</small>';      // 印の相性の図（東西南北の形）。押すと大きい図
    var hm = $('hme'); if (hm) hm.innerHTML = meHtml(60);      // 上のまん中: 王冠・名前・会場ランク・勝った数（押すと自分のページ）
    homeBg();
    // 12/05 夜 内田さん「まん中の名前を押した中身と、右はしの図鑑を押した中身が同じ」→ 右はしの「図鑑」は、図鑑の面を開く（自分のページは、まん中の名前だけ）。王冠もまん中だけにした
    $('hdZ').innerHTML = '<span data-a="nav" data-v="zukan" style="cursor:pointer">📖 <i class="zkw">図鑑 </i><b>' + S.count() + '</b>／' + CARDS.length + '</span>';
    if (S.data.crown === undefined) { S.data.crown = lv; return; }                 // 前からの記録は、いまの王冠から始める（知らせは出さない）
    if (lv > S.data.crown) { S.data.crown = lv; S.save(); Snd.play('rankup'); toast('👑 ' + CROWN[lv - 1][1] + ' になりました', '集めた札が ' + CROWN[lv - 1][0] + ' 種類をこえました。上の王冠を押すと見られます'); }
  }
  function nav(v) {
    view = v;
    if (!S.data.awayNote && (v === 'deck' || v === 'vs')) {      // 12/10 夜: 「作戦3は留守番デッキになりました」を1回だけ（札が入っていなかった人には出さない）
      var a3 = S.slots()[AWAY]; S.data.awayNote = 1; S.save();
      if (a3 && a3.ids && a3.ids.length) setTimeout(showAwayNote, 300);
    }
    misNote();
    Array.prototype.forEach.call(document.querySelectorAll('.nav button'), function (b) { b.classList.toggle('on', b.getAttribute('data-v') === v); });
    ({ pack: renderPack, zukan: renderZukan, shop: renderShop, deck: renderDeck, vs: renderVs, how: renderHow })[v]();
    header(); window.scrollTo(0, 0); homeBgm();
    if (v === 'pack') setTimeout(preRoll, 300);      // パックの面を出したら、次のパックの中身を先に決めて先読み
  }
  // 最初の画面（パックの面）の音楽。対戦の間・ほかの面・札の裏（試し聞きの枠）が出ている間は止める
  //   12/05 夜: 図鑑・絆の一覧・デッキ・パックを開けている間にも、その面の音楽を流す。試し聞きの枠が「見えている」間だけ止める（まとめの面の、まだ裏にしていない札の枠は数えない）
  function homeBgm() {
    var vis = Array.prototype.some.call(document.querySelectorAll('iframe[src]:not(.warm)'), function (f) { return f.getClientRects().length && getComputedStyle(f).visibility !== 'hidden'; }), sc = '';
    if (!B && !vis) {
      if (!ov2.hidden && ov2.querySelector('.bnd')) sc = 'bond';
      else if (!ov.hidden) sc = OP ? 'open' : '';
      else sc = { pack: 'home', zukan: 'zukan', deck: 'deck', vs: 'home', how: 'home' }[view] || '';      // 12/06 昼 内田さん「対戦の相手を選ぶ所・遊び方で音楽が流れていない。決めていないならパックと同じ音楽で」→ 両方ともパックの面と同じ曲
    }
    Snd.scene(sc);
  }
  setInterval(homeBgm, 1000);
  // スマホの振動（音を切っている時は鳴らさない。対応していない端末では何もしない）
  function buzz(p) { try { if (Snd.on && navigator.vibrate) navigator.vibrate(p); } catch (e) {} }
  var toastEl = null;
  function toast(a, b, html, at, keep) {
    if (toastEl && !keep) toastEl.remove();
    toastEl = document.createElement('div'); toastEl.className = 'toast';
    toastEl.innerHTML = (html ? a : esc(a)) + (b ? '<small>' + esc(b) + '</small>' : '');
    document.body.appendChild(toastEl);
    // そのステージの箱のまん中に出す（昼の部の知らせは昼の部の上に）。画面からはみ出さないように、左右と上下を止める
    var box = (at === undefined || at === null) ? null : document.querySelector('.stages .stg.s' + at);
    if (box) {
      toastEl.className = 'toast at';      // 先に大きさの決まりを当ててから測る（後から当てると、右の列で幅がつぶれて1文字ずつ折り返していた）
      var r = box.getBoundingClientRect(), w = toastEl.offsetWidth, hh = toastEl.offsetHeight, vw = window.innerWidth, vh = window.innerHeight;
      var x = Math.max(w / 2 + 6, Math.min(vw - w / 2 - 6, r.left + r.width / 2)), y = Math.max(hh / 2 + 6, Math.min(vh - hh / 2 - 6, r.top + r.height * 0.2));      // 箱の上の方（お題のあたり）に出す。まん中だと、点数と出した札がかくれる
      toastEl.className = 'toast at'; toastEl.style.left = x + 'px'; toastEl.style.top = y + 'px';
      box.classList.add('tping'); setTimeout(function () { box.classList.remove('tping'); }, 1700);
    }
    var el = toastEl; setTimeout(function () { el.remove(); if (toastEl === el) toastEl = null; }, 1700);
  }
  function close2() { OV2B = []; ov2.hidden = true; ov2.innerHTML = ''; ov2.className = 'ov'; }
  // 12/06 夜 内田さん「ベストアルバムの札を大きくして、とじるを押すと図鑑に飛ぶ」→ 札を大きく開く前の画面（自分のページ・ランキングの人のページ・絆の一覧など）を覚えておき、
  //   「✕」「とじる」・外側を押した時は、そこへ戻す（前は重ねた画面を全部消していたので、下の図鑑などが出ていた）
  var OV2B = [];
  function cardOver() {
    if (ov2.hidden || !ov2.innerHTML) { OV2B = []; return; }                 // 何も開いていない所から札を開いた時は、戻る先なし
    if (ov2.querySelector('#bigflip, .cardov')) return;                      // 札の上から札を開いた時は、いちばん最初の画面へ戻す
    OV2B.push({ h: ov2.innerHTML, c: ov2.className, s: ov2.scrollTop }); if (OV2B.length > 4) OV2B.shift();
  }
  function closeBack() {
    var b = OV2B.pop();
    if (!b) { close2(); return; }
    ov2.className = b.c; ov2.innerHTML = b.h; ov2.hidden = false; ov2.scrollTop = b.s;
  }

  var ACT = {
    nav: function (v) { nav(v); },
    open: openPack, tear: tear, next: nextPull, skip: skipPull, sssqSkip: function () { if (SSQ) { if (SSQ.r && SSQ.r.seq !== 2 && Snd.fxStop) Snd.fxStop(); SSQ.end(); } },
    again: function () { openPack(); },
    close: function () { ov.hidden = true; ov.innerHTML = ''; OP = null; nav(view); },
    closeTo: function (v) { ov.hidden = true; ov.innerHTML = ''; OP = null; nav(v); },
    autoGo: function () { autoDeck(); ov.hidden = true; ov.innerHTML = ''; OP = null; nav('vs'); toast('デッキを組みました', '「デッキ」でいつでも組み直せます'); },
    card: function (v) { cardOver(); showCard(v); },
    wkOpen: function () { showWeekly(); },
    wkCard: function (v) { cardOver(); showCard(v, 'back', true); },      // 新カードの窓から: まだ持っていなくても裏を見せる。とじると窓へ戻る
    wkSide: function () { flipAll(WKV, '.wkr .two', '.wkflip'); },
    seaOpen: function (v) { showSeason(v); },
    seaCard: function (v) { cardOver(); showCard(v, 'back', true); },     // 限定カードの窓から: 持っていなくても裏を見せる
    seaSide: function () { flipAll(SEAV, '.sear .two', '.seaflip'); },
    seaGo: function () { close2(); nav('pack'); window.scrollTo(0, 0); },
    wkGo: function (v) { if (v) { S.data.pack = v; S.save(); } close2(); nav('pack'); window.scrollTo(0, 0); setTimeout(preRoll, 300); },
    song: function (v) { cardOver(); showCard(v, 'back'); },
    cardBack: function (v) { showCard(v); },      // 絆の一覧の「← カードに戻る」: 戻る先は増やさない（とじると、札を開く前の画面へ）
    flip: function (v, el) { var f = el.querySelector('.flip'); if (!f) return; f.classList.toggle('on'); },      // 12/05 夜: 裏の面でも、札を押せば表に戻る（前は裏では動かず、音だけ鳴っていた。再生の枠の中は Apple の物なので、押してもここには来ない）
    close2: function () { closeBack(); },
    lyric: function (v) { showLyric(v); }, lyricX: function () { var p = document.getElementById('lyrp'); if (p) { p.hidden = true; p.innerHTML = ''; } },
    kindHelp: function () { ov2.className = 'ov'; ov2.innerHTML = '<button class="x" data-a="close2">✕</button><div class="bd how bth"><h3 style="font-size:20px;margin-top:0">印の相性</h3>' + kindBlock(250) + '<button class="btn wide" data-a="close2" style="margin-top:12px">✕ とじる</button></div>'; ov2.hidden = false; },
    btHelp: function () { ov2.className = 'ov'; ov2.innerHTML = '<button class="x" data-a="close2">✕</button><div class="bd how bth"><h3 style="font-size:20px;margin-top:0">見方</h3>' + helpLeft() + helpRight() + '<button class="btn wide" data-a="close2" style="margin-top:12px">✕ とじる</button></div>'; ov2.hidden = false; },
    bondList: showBonds, bondOf: showBondOf, cardGuide: showCardGuide, deckBacks: showDeckBacks,
    sumside: function () {
      if (!OP) return; OP.side = OP.side === 'back' ? 'front' : 'back';
      var tw = ov.querySelectorAll('.sum .two'), sb = ov.querySelector('.sumflip'); if (!tw.length) { showSum(); return; }
      for (var i = 0; i < tw.length; i++) tw[i].classList.toggle('bk', OP.side === 'back');
      if (sb) sb.textContent = OP.side === 'back' ? 'ぜんぶ表にする' : 'ぜんぶ裏にする';
    },
    luside: function () { LU.side = LU.side === 'back' ? 'front' : 'back'; LU.keepY = ov.scrollTop; showLineup(); },
    infoFlip: function (v) { var a = v.split('|'); showInfo(a[0], a[1]); },
    zside: zside,
    zkind: function (v) { ZK.kind = ZK.kind === v ? '' : v; renderZukan(); },
    zopen: function () { ZK.open = !ZK.open; renderZukan(); },
    zclear: function () { ZK.kind = ''; ZK.rar = ''; ZK.act = ''; renderZukan(); },
    zactPick: function () { showActPick(); },
    zact: function (v) { ZK.act = v; close2(); renderZukan(); window.scrollTo(0, 0); },
    zset: function (v) { ZK.set = v; ZK.act = ''; renderZukan(); },
    zmore: function () { zMore(); },
    ladder: function () { showLadder(); },
    // 12/23 メダル交換所
    shRar: function (v) { SH.rar = v === 'SSR' ? 'SSR' : 'SSSR'; SH.n = 96; renderShop(); },
    shSet: function (v) { SH.set = v || ''; SH.n = 96; renderShop(); },
    shOwn: function (v) { SH.own = v || ''; SH.n = 96; renderShop(); },
    shMore: function () { SH.n = (SH.n || 96) + 96; var y = window.scrollY; $('shBody').innerHTML = shopGrid(); window.scrollTo(0, y); },
    shHow: function () { showMedalHow(); },
    shPick: function (v) { shopConfirm(v); },
    shBuy: function (v) { shopBuy(v); },
    shLook: function (v) { showCard(v, 'back', true); },
    shDone: function () { close2(); if (view === 'shop') { var y = window.scrollY; renderShop(); window.scrollTo(0, y); } },
    shToDeck: function () { close2(); nav('deck'); },
    // 会場の道のりで会場を押す → その行の下に、大きい絵と特典を開く（もう一度押すと閉じる）。12/05 夕方 内田さん「押すと大きく見えるように。効果も絵も、このままだと見えない」
    ladBig: function (v) {
      var k = +v, row = ov2.querySelector('.ldr .lr[data-v="' + k + '"]'), r = R.rank[k], old = row.querySelector('.lbig'), f = S.data.fans || 0, i = curRank();
      Array.prototype.forEach.call(ov2.querySelectorAll('.lbig'), function (e) { e.parentNode.classList.remove('open'); e.parentNode.removeChild(e); });
      if (old || !row) return;
      var pk = perkList(k), d = document.createElement('div'); d.className = 'lbig';
      d.innerHTML = vPic(r, 560) + '<div class="lbt"><b>' + (k + 1) + '. ' + vLab(r.venue, r.place) + '</b>' + (r.gone ? '<i class="gone">昔の会場（今はありません）</i>' : '') + '<p>' + esc(r.memo) + '</p>' +
        '<p class="lst">' + (k <= i ? (k === i ? '✓ いまのあなたの会場です' : '✓ もう通った会場です') : 'ファン <b>' + r.fans + '</b> 人で上がれます（あと <b>' + (r.fans - f) + '</b> 人）') + '</p>' +
        (pk.length ? '<ul>' + pk.map(function (x) { return '<li>★ ' + x + '</li>'; }).join('') + '</ul>' : '') +
        '<p class="lnow">この会場での決まり：デッキの重さの上限 <b>' + r.cap + '</b>　毎日のパック <b>' + r.packs + '</b>つ　勝ちのごほうび 1日 <b>' + r.reward + '</b>回' + (k > 0 ? '<br>上がった時にパック +1' : '') + '</p></div>';
      row.appendChild(d); row.classList.add('open');
      if (d.scrollIntoView) d.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    },
    dslot: function (v) { S.useSlot(+v); REC.label = ''; nav(view); },
    // 留守番デッキの「隠す」: 押した札を隠し、前から隠していた2枚のうち古い方を表に戻す（隠すのはいつも2枚・推しは隠せない）
    hideTog: function (v) {
      var d = S.data.deck, cur = hideIds(S.deck(), d.hide);
      if (cur.indexOf(v) >= 0) { toast('隠す札は2枚です', 'ほかの札の「隠す」を押すと、入れかわります'); return; }
      cur.shift(); cur.push(v); d.hide = cur; S.save(); renderDeck();
    },
    awayEdit: function () { close2(); S.useSlot(AWAY); REC.label = ''; nav('deck'); window.scrollTo(0, 0); },
    prof: function () { showProf(); },
    syncOpen: function () { showSync(); },
    syncMake: function () { syncGo(SYNC_NEW); },
    syncJoin: function () { var e = $('syIn'); syncGo(e ? e.value : ''); },
    syncNow: function () { showSync('そろえています…'); Sync.now('button').then(function (r) { showSync(r === 'error' ? 'いまは置き場に届きません。電波がもどったら自動でそろえます。' : '✓ そろえました。'); }); },
    syncLeave: function () { Sync.leave(); showSync('この端末では、そろえるのをやめました（記録はこの端末に残っています）。'); },
    nameSave: function () { var e = $('nmIn'); S.data.name = e ? String(e.value).replace(/\s+/g, ' ').trim().slice(0, 12) : ''; S.save(); close2(); nav(view); },
    psel: function (v) { S.data.pack = v; S.save(); ZK.set = null; renderPack(); setTimeout(preRoll, 300); },
    lineup: showLineup,
    oshiPick: showOshiPick,
    oshiSet: function (v) { S.data.oshiAct = v || null; S.save(); close2(); renderPack(); if (v) toast('推しの歌手を決めました', v + ' の札が出やすくなります'); },
    info: function (v) { showInfo(v); },
    flipBtn: function () { var f = document.querySelector('#bigflip .flip'); if (f) f.classList.toggle('on'); },
    zrar: function (v) { ZK.rar = ZK.rar === v ? '' : v; renderZukan(); },
    auto: function () { var r = nextRec(); if (r === 'heavy') toast('固定した札が重くて組めません', '固定を1枚やめるか、軽い札に替えてください'); else if (r) renderDeck(); else toast('札が5枚ありません', '先にパックを開けてください'); },
    keep: function (v) { toggleKeep(v); },
    own: function (v) { toggleOwn(v); },
    slot: function (v) { slotSheet(v); },
    oshi: function (v) { S.data.deck.oshi = S.data.deck.oshi === v ? null : v; S.save(); close2(); renderDeck(); },
    remove: function (v) { close2(); toggleOwn(v); },
    pick: pickSheet, pickAdd: function (v) { pickAdd(v); }, clearDeck: clearDeck,
    fight: function (v) { v = String(v); if (!ov2.hidden) close2(); if (v.charAt(0) === 'p') pvpChallenge(oppRef(v)); else startBattle(v); },
    ofYes: function () { offerYes(); },
    ofNo: function () { offerNo(); },
    chCancel: function () { chCancel(); },
    myCodeCopy: function () { var c = INV.code; if (!c) return; var ok = function () { toast('紹介コードをコピーしました', c); }; if (navigator.clipboard) navigator.clipboard.writeText(c).then(ok, ok); else ok(); },
    rankOpen: function (v) { rankOpen(v); },
    rankWho: function (v) { rankWho(v); },
    albumOpen: albumOpen, apTog: apTog, apSave: apSave,
    bioSave: function () {
      var e = $('bioIn'), raw = e ? String(e.value).replace(/\s+/g, ' ').trim().slice(0, 40) : '';
      if (raw && !bio40(raw)) { toast('入れられない文字があります', 'リンク・メールアドレス・電話番号は入れられません'); return; }
      S.data.bio = raw; S.save(); if (netOn()) rankPush(true);
      toast(raw ? '紹介文を決めました' : '紹介文を消しました', raw ? 'ランキングで、あなたのページを開いた人に見えます' : ''); showProf();
    },
    apRar: function (v) { AP.r = v || ''; AP.n = 120; albumDraw(true); },
    apMore: function () { AP.n += 120; $('apBody').innerHTML = albumGrid(); },
    apClear: function () { AP.sel = albumAuto().slice(0, 12).map(function (d) { return d.id; }); AP.auto = true; albumDraw(); },
    apSide: function (v) { AP.side = v === 'back' ? 'back' : 'front'; albumDraw(true); },
    albCard: function (v) { cardOver(); showCard(v); var r = ov2.querySelector('#bigflip + .row'); if (r) r.insertAdjacentHTML('beforeend', '<button class="btn albout" data-a="albOut" data-v="' + v + '">💿 ベストアルバムから外す</button>'); },      // 自分のページのベストアルバムの札だけ、外すボタンを出す
    albOut: function (v) { albOut(v); },
    alSide: alSide, apSlot: apSlot, apPick: apPick, apSide2: apSide2,
    apChX: function () { var c = ov2.querySelector('.apch'); if (c) c.remove(); },
    apMore2: function () { AP.n2 += 120; $('apChB').innerHTML = apChoose(); },
    albSlot: function () { albumOpen(); apSlot(); },
    shareRes: function () { shareRes(); },
    resSend: function () { resSend(); },
    codeOpen: function () { codeOpen(); },
    fbOpen: function () { fbOpen(); },
    fbSend: function () { fbSend(); },
    codeUse: function () { codeUse(); },
    invite: function () { invite(); },
    invCopy: function () { invCopy(); },
    invAgain: function () { INV.done = INV.off = INV.hold = false; INV.msg = ''; INV.t0 = null; INV.t = Date.now(); awake(); close2(); if (view === 'vs' && !B) { renderVs(); lobbyLoop(); } },
    invOff: function () { INV.off = true; close2(); if (view === 'vs' && !B) renderVs(); },
    invShare: function () { invShare(); },      // "0"〜"3" = コンピューター／"g0" など = 留守番ライブ
    oppInfo: function (v) { showOppInfo(v); },      // 12/10 夜: 文字のまま渡す（"g0" など留守番・対人の相手を数に直すと開かなかった）
    reroll: function () { VS.opps = null; VS.ghosts = null; VS.offi = null; renderVs(); },
    hand: function (v) { pickHand(+v); },
    stage: function (v) { pickStage(+v); },
    omakase: omakase, go: go,
    bd: function (v) { breakdown(+v); },
    quit: function () { if (B.st.over || confirm(T(B.net ? 'この試合をやめますか？（やめると、相手の勝ちになります）' : 'この試合をやめますか？'))) { if (B.net && !B.st.over) { B.net.api.end({ w: 1 - B.net.side, why: 'quit' }); netStop(); } endBattle('vs'); } },
    pvp: function () { pvpStart(); },
    pvpCancel: function () { pvpStop(); close2(); },
    pvpGhost: function () { pvpStop(); close2(); var e = document.querySelector('.ghl'); if (e && e.scrollIntoView) e.scrollIntoView({ block: 'center', behavior: 'smooth' }); },
    ghostMore: function () { VS.ghosts = null; VS.gkey = ''; netAfterVs(true); },
    rematch: function () { endBattle('vs'); },
    rwPick: function (v) { rwPick(v); },
    quizOpen: function () { quizOpen(); },
    quizPick: function (v) { quizPick(v); },
    endTo: function (v) { endBattle(v); },
    tReward: function () { S.data.reward.left = R.rewardPerDay; S.data.reward.lose = R.rewardPerDay; S.save(); toast('ごほうびの回数を戻しました', '次の試合から、またカードがもらえます'); if (view === 'vs' && !B) renderVs(); },
    tPacks: function () { S.data.packs.left += 5; S.save(); renderPack(); },
    tFans: function () { var up = addFans(250); S.save(); nav(view); toast(up ? '会場ランクが上がりました' : 'ファン+250', 'いま ' + S.data.fans + ' 人・' + R.rank[curRank()].place); },
    tutNext: tutNextPart,
    tutQuit: function () { tutFinish(); tutStop(); },      // 12/25: 「案内をやめる」＝二度と出ない
    tStart: function (v) { if ((v === '1') !== Snd.on) Snd.toggle(); sndBtn(); var t = $('ttl0'); if (t) { t.classList.add('out'); setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 420); } homeBgm(); },
    lang: function () { if (window.I18N) I18N.toggle(); },      // 言葉の切りかえ（English / 日本語）。選んだ方を覚えて読み直す
    aboutTog: function () { S.data.aboutOff = !(S.data.aboutOff === true); S.save(); renderPack(); var e = document.querySelector('.about2'); if (e && e.scrollIntoView) e.scrollIntoView({ block: 'center' }); },      // いちばん下の「完全無料」の説明の ON／OFF（はじめは ON）
    ownTog: function () { S.data.ownOpen = !(S.data.ownOpen === true); S.save(); renderDeck(); var e = $('ownh'); if (e && e.scrollIntoView) e.scrollIntoView({ block: 'start' }); },
    resMore: function (v, el) { var m = ov.querySelector('.rmore'); if (!m) return; m.hidden = !m.hidden; if (el) el.textContent = m.hidden ? '▼ くわしく見る（ステージごとの点数・相手のデッキ）' : '▲ とじる'; if (!m.hidden && m.scrollIntoView) m.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); },
    howMode: function (v) { HOWM = v === 'detail' ? 'detail' : 'easy'; renderHow(); window.scrollTo(0, 0); },
    sideTog: function () { S.data.sideOn = !(S.data.sideOn === true); S.save(); renderBattle(); },
    exTog: function () { S.data.noEx = !S.data.noEx; S.save(); renderDeck(); },
    capOk: function () { S.data.capSeen = R.cap; S.save(); renderDeck(); },
    capAuto: function () { S.data.capSeen = R.cap; S.save(); ACT.auto(); },
    snd: function () { volPanel(!$('volp')); },
    sndOn: function () { Snd.toggle(); sndBtn(); volPanel(true); },
    vol: function (v) { if (!Snd.on) Snd.toggle(); Snd.setVol(+v); sndBtn(); volPanel(true); Snd.play('stageWin', null, 120); },
    volX: function () { volPanel(false); },
    skSkip: function () { if (Snd.fxStop) Snd.fxStop(); if (B && B.skipStep) B.skipStep(); },      // 12/23 必殺技の演出は、押せば飛ばせる
    fxShort: function () { S.data.fxShort = !S.data.fxShort; S.save(); volPanel(true); },      // 「演出を短く」の設定（覚える）
    tAll: function () { CARDS.forEach(function (c) { if (!S.has(c.id)) S.give(c.id); }); S.save(); nav(view); toast('全部の札を1枚ずつ入れました'); },
    tReset: function () { if (confirm(T('記録を消して、最初からやり直しますか？'))) { S.reset(); VS.opps = null; nav('pack'); } },
    tTrial: function () { if (trialSeed(true)) { VS.opps = null; nav('deck'); toast('お試しデッキを入れ直しました', 'デッキ3つ・ファン 2,500人から'); } }
  };
  // 押した時に鳴らす音（'' = ここでは鳴らさない＝動きの中で別の音を鳴らす）
  var SND = { nav: 'tab', hand: 'pick', stage: 'pick', go: '', open: 'tap', tear: 'tear', next: '', skip: '', sssqSkip: '', flip: 'flip', sumside: 'flip', luside: 'flip', zside: 'flip', infoFlip: 'flip', deckBacks: 'flip',
    close: 'back', close2: 'back', closeTo: 'back', quit: 'back', snd: '', card: 'card', wkOpen: '', wkCard: 'flip', info: 'card', song: 'card', fight: 'tab', omakase: 'pick',
    // 内田さん 12/10「パックを選ぶと音が鳴って、引いたと勘違いした・音はいらない」→ パックの種類を選ぶ時は鳴らさない。
    //   左の欄・帯・窓のボタンも、パックを開ける音（tap・rare）に聞こえないよう、窓を開く音（flip）だけにする
    psel: '', seaOpen: '', hideTog: 'pick', seaCard: 'flip', wkSide: 'flip', seaSide: 'flip', seaGo: 'back' };
  function sndBtn() { var b = $('sndB'); if (b) { b.textContent = Snd.on ? '🔊 音 ' + Snd.vol : '🔇 音'; b.classList.toggle('off', !Snd.on); } }
  // 音の大きさを選ぶ小さい箱（上の「音」を押すと出る。1〜10 を押して選ぶ。選んだ大きさは覚える）
  function volPanel(show) {
    var p = $('volp'); if (p) p.parentNode.removeChild(p);
    if (!show) return;
    var h = '<div class="vh"><b>音の大きさ</b><button class="x2" data-a="volX">✕</button></div><div class="vn">';
    for (var i = 1; i <= 10; i++) h += '<button data-a="vol" data-v="' + i + '" class="' + (Snd.on && i <= Snd.vol ? 'on' : '') + (Snd.on && i === Snd.vol ? ' cur' : '') + '" style="--h:' + (30 + i * 7) + '%"><i></i>' + i + '</button>';
    h += '</div><div class="vf"><button class="btn sm" data-a="vol" data-v="' + Math.max(1, Snd.vol - 1) + '">－ 小さく</button><button class="btn sm" data-a="vol" data-v="' + Math.min(10, Snd.vol + 1) + '">＋ 大きく</button><button class="btn sm' + (Snd.on ? '' : ' pri') + '" data-a="sndOn">' + (Snd.on ? '🔇 音を消す' : '🔊 音を出す') + '</button></div>' +
      '<div class="vf vfx"><button class="btn sm' + (S.data.fxShort ? ' pri' : '') + '" data-a="fxShort">' + (S.data.fxShort ? '✅ 演出を短くしています' : '⏩ 演出を短くする') + '</button></div>' +
      '<p>数字を押すと、その大きさで鳴ります。選んだ大きさは、次に開いた時もそのままです。<br><b>6 がふつう</b>です（曲の試し聞き＝Apple Music の音と、同じくらいの大きさ）。試し聞きの音そのものは、ここでは変わりません。</p>';
    p = document.createElement('div'); p.id = 'volp'; p.className = 'volp'; p.innerHTML = h; document.body.appendChild(p);
  }
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (t.closest && t.closest('[data-act="link"]')) return;                 // 外へのリンクはそのまま開く
    var mv = t.closest && t.closest('[data-act="mv"]');
    if (mv) { e.preventDefault(); e.stopPropagation(); openMV(mv.getAttribute('data-yt')); return; }
    var el = t.closest && t.closest('[data-a]');
    if (!el) { if (t === ov2) closeBack(); return; }
    if (el.disabled) return;
    var an = el.getAttribute('data-a'), f = ACT[an];
    if (f && SND[an] !== '') Snd.play(SND[an] || 'tap');
    if (f) f(el.getAttribute('data-v'), el);
    tutClick(an);      // 12/25: 道案内を次の段へ
  });

  // ================= 必殺技の見本の面（12/24 内田さん「各種の必殺技を見たい。見るにはカードが要るから、見せてほしい」）=================
  //   アドレスに ?test=1&sk=1&waza=1 を付けて、この PC のファイル（file:）で開いた時だけ効く（お試しデッキ trial=1 と同じ守り方）。公開した物では何もしない。
  //   札を集めなくても、全部の技の演出を1つずつ押して見られる。演出そのものは対戦と同じ skillFx／skillDur／skillFxEnd を使う（札の記録は変えない）
  function wazaOn() { return /[?&]waza=1(&|$)/.test(location.search) && isLocalTest() && R.skill.on; }
  var WZ = { side: 0, end: null };      // side: 0 = 自分が出した時／1 = 相手が出した時。end: 演出中だけ入る「すぐ終える」
  var WZ_TYPES = [
    ['up', '自分を上げる', 'この札を出したステージの、自分の合計が上がります。'],
    ['team', '仲間ごと上げる', 'ファンみんなで盛り上げて、自分の合計が上がります。'],
    ['down', '相手を下げる', 'このステージの、相手の合計を下げます。'],
    ['steal', 'うばう', '相手の合計からうばって、自分の合計に足します。'],
    ['guard', '守り', '相手の「下げる・うばう」が来た時に出ます（相手の技 → こちらの守り の順）。']
  ];
  var WZ_GUARD = { dodge: 'よける', block: '半分にする', reflect: 'はね返す' };
  // 技 id の、レア度の段 ri（0=SR・1=SSR・2=SSSR）の sk を作る。段の名前が出るよう、重ねも同じ段（★の数 = ri+1）にする。
  //   本物の札があればそれを使う。無い時（SSSR は全部の札が専用の名前を持つ）は、その場だけの札を作って、すぐ消す
  function wazaTierSk(id, ri) {
    var K = R.skill, rar = K.rars[ri], def = CARDS.filter(function (c) { return c.rar === rar && R.skillId(c) === id && !K.own[c.orig || c.id]; })[0], sk;
    if (def) return E.skillOf(def, ri);
    K.own.__waza = { base: id, name: K.moves[id].names[ri] };
    sk = E.skillOf({ id: '__waza', rar: rar }, ri); sk.own = false; delete K.own.__waza;
    return sk;
  }
  // 対戦（E.skills）が作る物と同じ形にする。守りの技は「相手の技を受けた時」の形（攻めの技 + guard）
  function wazaEvent(sk) {
    var g = null, side = WZ.side, v;
    if (sk.type === 'guard') {
      g = { side: WZ.side, sk: sk }; side = 1 - WZ.side;
      sk = wazaTierSk('yaji', g.sk.rar === 'SSSR' ? 2 : (g.sk.rar === 'SSR' ? 1 : 0));      // 受ける相手の技は「ヤジ」（下げる技）
    }
    v = sk.v;
    if (g && g.sk.g === 'dodge') v = 0; else if (g && g.sk.g === 'block') v = Math.floor(v * R.skill.blockRate);
    return { type: 'skill', side: side, s: 1, sk: sk, guard: g, eff: [], v: v };
  }
  function wazaPlay(v) {
    if (WZ.end) return;
    var a = v.split(':'), sk = a[0] === 't' ? wazaTierSk(a[1], +a[2]) : E.skillOf(defOf(a[1]), 3);      // 専用の技は、最大まで重ねた形（虹）
    var e = wazaEvent(sk), box = $('wz'), top = box.scrollTop, tm;
    close2(); box.hidden = true;
    bt.innerHTML = ''; bt.hidden = false;      // 演出は対戦の面（#bt）の上に出る作りなので、何も置かない面を黒っぽい地として敷く
    WZ.end = function () {
      clearTimeout(tm); WZ.end = null;
      skillFxEnd(e); bt.hidden = true; box.hidden = false; box.scrollTop = top;
    };
    skillFx(e);
    tm = setTimeout(WZ.end, skillDur(e));
  }
  function wazaHtml() {
    var K = R.skill, h = '<div class="wzb"><h2>必殺技の見本</h2><p class="mu">見たい技を押すと、対戦の時と同じ演出が出ます</p>' +
      '<button class="btn wide" data-a="wzClose">✕ とじる</button><div class="wzsd">' +
      ['自分が出した時', '相手が出した時'].map(function (t, i) { return '<button class="btn sm' + (WZ.side === i ? ' pri' : '') + '" data-a="wzSide" data-v="' + i + '" aria-pressed="' + (WZ.side === i) + '">' + t + '</button>'; }).join('') + '</div>';
    h += '<h3>技の種類（' + Object.keys(K.moves).length + '種）</h3>';
    WZ_TYPES.forEach(function (t) {
      h += '<h4 class="t-' + t[0] + '">' + t[1] + '</h4><p class="wzd">' + t[2] + '</p>';
      Object.keys(K.moves).forEach(function (id) {
        var m = K.moves[id]; if (m.type !== t[0]) return;
        if (m.g) h += '<p class="wzg">' + WZ_GUARD[m.g] + '</p>';
        h += '<div class="wzr">' + m.names.map(function (n, i) {      // 名前が空の段は出さない（列の位置はそろえる）
          return n ? '<button class="btn wzt" data-a="wzPlay" data-v="t:' + id + ':' + i + '"><small>' + C.STARS[i] + '</small>' + esc(n) + '</button>' : '<i></i>';
        }).join('') + '</div>';
      });
    });
    var own = Object.keys(K.own).filter(function (id) { return defOf(id); });
    h += '<h3>その札だけの技（専用の名前・' + own.length + '枚）</h3><div class="wzo">' + own.map(function (id) {
      var d = defOf(id);
      return '<button class="btn" data-a="wzPlay" data-v="o:' + id + '"><small>' + esc(d.title) + (d.fabas ? '' : '／' + esc(d.artist)) + '</small>' + esc(K.own[id].name) + '</button>';
    }).join('') + '</div><button class="btn wide" data-a="wzClose">✕ とじる</button></div>';
    return h;
  }
  function wazaInit() {
    var box = document.createElement('div'); box.id = 'wz'; box.className = 'ov wz'; box.innerHTML = wazaHtml(); document.body.appendChild(box);
    ACT.wzPlay = wazaPlay; SND.wzPlay = '';      // 押した音は鳴らさない（技の音とまざらないように）
    ACT.wzSide = function (v) { var top = box.scrollTop; WZ.side = +v; box.innerHTML = wazaHtml(); box.scrollTop = top; };
    ACT.wzClose = function () { box.hidden = true; }; SND.wzClose = 'back';
    var skip0 = ACT.skSkip;      // 演出の途中で画面を押したら、すぐ終わって見本の面に戻る
    ACT.skSkip = function () { if (!WZ.end) return skip0(); if (Snd.fxStop) Snd.fxStop(); WZ.end(); };
    var ids = Object.keys(R.skill.moves);      // 対戦の始めと同じように、動画と音を先に用意する
    if (!isStill()) ids.forEach(function (id) { fxLoad(id, 'sk_' + id); });
    if (Snd.fxWarm) Snd.fxWarm(ids.map(function (id) { return 'sk_' + id; }));
  }

  // 最初の画面（ロゴと「はじめる」）。自動の確かめ（navigator.webdriver）の時は出さない。?title=1 を付けると必ず出る
  function isLocalTest() { return isTest() && (location.protocol === 'file:' || !!navigator.webdriver); }      // 12/24: この PC のファイルで開いた時だけ（公開した https の物では、?test=1 を付けても効かない）
  function isTest() { return !!navigator.webdriver || (/[?&]test=1/.test(location.search) && (location.protocol === 'file:' || /^(localhost$|127\.|192\.168\.|10\.)/.test(location.hostname))); }      // 12/25: 公開の住所では ?test=1 を付けても効かない（前は、付けるだけで札・ファン・パックが取り放題だった）。この PC のファイル・家の中のアドレス・自動の確かめでは今までどおり      // 試作用の物を出すか（公開の物では出さない）
  if (isLocalTest()) window.__codeTest = function (code, def) { CODES[fnv('oshifes:' + codeNorm(code))] = def; };      // 確かめ用: その場だけの合言葉を足す（公開した https の物では作られない）
  // 確かめ用: ?test=1&seapull=100 で、季節の間はパックの3枚目が必ず限定カードになる（公開の画面では効かない）
  (function () { var m = isTest() && /[?&]seapull=(\d+)/.exec(location.search); if (m) R.seasonPull = Math.min(100, +m[1]); })();
  function titleScreen() {
    var force = location.search.indexOf('title=1') >= 0;
    if ((navigator.webdriver && !force) || location.search.indexOf('still') >= 0) return;
    // 12/05 夕方 内田さん「初めてでない人は、いつものカードを引く面から始めた方がいい」→ 札を1枚でも持っている人には出さない（音は、最初に画面を押した時から鳴る）
    // 12/05 夜 内田さん「大変なら、初めからカードを引く面を最初の画面にしてもいい・任せます」→ 最初の画面は出さない（絵のキエルちゃんが本物と違うため）。?title=1 を付けた時だけ見られる。絵は img/title_*.jpg に残してある
    // 12/06 昼: 絵を作り直した（本物のキエルちゃん＋歌手12人＝自作の架空の人・実在の人に似せない）ので、はじめての人（札を1枚も持っていない人）にだけ、また出す
    //   （内田さん「最初の絵がないとあれなんじゃないの」「ソングバトラーズのイメージで、見たらやりたくなる絵に」）。2回目からはいつものカードを引く面から
    if (!force && Object.keys(S.data.owned || {}).length) return;
    var t = document.createElement('div'); t.id = 'ttl0'; t.className = 'ttl0 kv';
    // 12/06 昼: 絵は outputs/hit_song_cards/title_art/build.py で作る（PixAI の自作の歌手＋本物のキエルちゃん＋本物の札）。
    // 12/05 夕方: 最初の画面は、歌手たちが大集合する絵（Gemini で作った自作の絵・ロゴも絵の中）。横長の画面は title_yoko・縦長は title_tate（内田さん「キエルちゃん1人では弱い。いろんな人をバーンと。今すぐ押したくなる画面に」）
    t.innerHTML = '<i class="tbg"></i><picture class="tfg"><source media="(orientation:portrait)" srcset="img/title_tate.jpg"><img alt="推しフェス おはこカードバトル" src="img/title_yoko.jpg"></picture>' +
      '<div class="tbt"><button class="btn pri tgo" data-a="tStart" data-v="1">▶ はじめる<small>音楽が流れます</small></button><button class="btn sm tmu" data-a="tStart" data-v="0">音を出さずに はじめる</button>' + (window.I18N ? I18N.btn() : '') + '</div>';
    document.body.appendChild(t);
  }
  // ---- お試しデッキ（12/24 内田さん「初めっからなので、必殺技とかが出やすいデッキをちょっと組んでほしい。それでお試し版をやってみたい」）----
  //   アドレスに ?test=1&sk=1&trial=1 を付けて、この PC のファイル（file:）で開いた時だけ効く。公開した物では何もしない（isLocalTest）。
  //   やる事: ファンを 2,500 人（日本武道館＝重さの上限16）に／必殺技つきの札を最大まで重ねて持たせる（SSSR 55%・SSR 50%・SR 30%）／デッキ3つを入れる／パックを10に。
  //   1回だけ入れる（記録に trial の印）。入れ直しは、パックの面の下の「試作用: お試しデッキを入れ直す」。
  //   デッキはどれも重さ16。攻めの技（上げる・仲間ごと・下げる・うばう）はめくった時に抽選で出る。守りは、相手の「下げる・うばう」が来た時だけ出る
  var TRIAL = {
    fans: 2500,
    decks: [
      ['90b-001', 'shob-002', 'shod-007', 'sho-006'],      // 1: 攻めの4種（SSSR 下げる・SSR うばう・SR 自分を上げる・SR 仲間ごと上げる）＋N
      ['sho-001', '00b-001', 'sho-009'],                    // 2: SSSR 2枚（うばう・仲間ごと上げる）＋SR 下げる＋R＋N
      ['00a-002', 'shoc-002', 'sho-005', 'sho-008']        // 3: 守りの3種（SSSR はね返す・SSR 受ける・SR よける）＋SR 自分を上げる＋N
    ],
    extra: ['80f-001', 'ww-018', '80c-001', '90d-001', '90f-001', 'sho-003', 'shoe-005', 'shod-005', 'sho-002', 'sho-010', 'shob-011']      // 入れ替え用（どれも必殺技つき）
  };
  function trialSeed(force) {
    if (!isLocalTest()) return false;
    var d = S.data; if (d.trial && !force) return false;
    var used = {}, fill = { N: CARDS.filter(function (c) { return c.rar === 'N'; }), R: CARDS.filter(function (c) { return c.rar === 'R'; }) };
    function max(id) { if (!defOf(id)) return; if (!d.owned[id]) S.give(id); d.owned[id].n = 4; }      // 4枚＝最大まで重ねた形
    function next(rar) { var c = fill[rar].filter(function (x) { return !used[x.id]; })[0]; used[c.id] = 1; if (!d.owned[c.id]) S.give(c.id); return c.id; }
    TRIAL.decks.concat([TRIAL.extra]).forEach(function (ids) { ids.forEach(max); });
    d.fans = Math.max(d.fans || 0, TRIAL.fans); applyRank();
    d.decks = TRIAL.decks.map(function (ids) {
      var a = ids.filter(defOf), w = a.reduce(function (t, id) { return t + R.weight[defOf(id).rar]; }, 0);
      while (a.length < 5) { var r = (R.cap - w) - (5 - a.length - 1) >= R.weight.R ? 'R' : 'N', id = next(r); a.push(id); w += R.weight[r]; }      // 残りの重さに入る札で5枚にする
      return { ids: a, oshi: a[0], keep: [], hide: [] };
    });
    d.deckNo = 0; d.deck = d.decks[0]; d.capSeen = R.cap;
    d.packs.left = Math.max(d.packs.left, 10); d.trial = 1; S.save();
    return true;
  }
  // 会場のメダルの受け取りもれを渡す（12/24）: はじめの会場（2〜30番目）にもメダルを付けたので、その前から遊んでいた人が通りすぎた会場の分を、開いた時に1回だけまとめて渡す。
  //   記録 d.rkm = メダルを渡し終わった会場の番号（0 始まり。上がった時に addFans が進める）。この印が無い記録（＝この決まりより前の記録）だけが対象。印がある記録には何もしない（2回渡さない）
  function rankMedalCatch(wait) {
    var d = S.data, cur = curRank(), sum = 0, r;
    if (d.rkm !== undefined) return;
    for (r = 1; r <= cur; r++) sum += R.rank[r].medal || 0;
    d.rkm = cur;
    if (sum) { medalAdd(sum, 'rank'); setTimeout(function () { toast('🏅 メダル ' + fmtN(sum) + ' 枚', 'これまでに上がった会場の分を、まとめて受け取りました', false, 0, true); }, wait || 1800); }
    S.save();
  }
  // ================= 初めての人の道案内（12/25 内田さん「初めての人はチュートリアル。まずはここポチ、みたいな」）=================
  //   読ませる説明ではなく、押す所を1つずつ指す（言葉は1行）。指す枠と指は飾り（pointer-events:none）なので、押す所は今までどおり押せる。
  //   次の段は「何を押したか」ではなく「いま出ている面と記録」から決める（tutTarget）＝指した所と別の所を押されても、その面に合った段へ移るか、静かに待つ。
  //   記録: S.data.tut = { c: 札の裏を案内した, a: おまかせを押した }／S.data.tutDone = 1（終わった・やめた・前から遊んでいる人）
  var TUT = { on: false, el: null, timer: 0, key: '', msg: null, t: 0, part: 0, size: '', end: 0 };      // part = 札の裏の中の順番（0 曲・1 歌詞・2 とじる）／end = 最後の言葉を出している間
  function tutSave() { if (!(window.Sync && window.Sync.on)) S.save(); }      // 記録をそろえている端末では、開いただけで「新しい記録」にしない（次の保存の時に一緒に残る）
  function tutGames() { var r = S.data.rec; return r.win + r.lose + r.draw; }
  // 開いた時に1回: 出すかどうかを決める
  function tutInit() {
    var test = isTest(), d = S.data;
    if (test && !/[?&]tut=1(&|$)/.test(location.search)) return;      // 自動の確かめ（前からある点検の道具）は、?tut=1 を付けた時だけ
    if (C.REC || /[?&]rec=1(&|$)/.test(location.search) || INV.u || d.tutDone) return;      // 配信・録画用と、招待で来た人には出さない
    if (!d.tut) {
      if (d.opened || tutGames()) { d.tutDone = 1; tutSave(); return; }      // 前から遊んでいる人は、すぐ「済み」
      d.tut = {}; tutSave();
    }
    tutStart();
  }
  function tutStart() {
    var e = document.createElement('div'); e.id = 'tut';
    e.innerHTML = '<i class="tut-ring" hidden></i><div class="tut-tip" hidden><span class="tut-hand">👆</span><div class="tut-box"><p class="tut-msg"></p><button class="btn sm pri tut-next" data-a="tutNext">つぎへ ›</button></div></div><button class="tut-quit" data-a="tutQuit" hidden>案内をやめる</button>';
    document.body.appendChild(e);
    TUT.on = true; TUT.el = e; TUT.key = ''; TUT.msg = null; TUT.part = 0; TUT.size = ''; TUT.node = null; TUT.end = 0;
    TUT.timer = setInterval(tutTick, 150);      // 画面の回転・巻き・描き直しを追いかける
    document.addEventListener('pointerdown', tutPress, true);
    tutTick();
  }
  function tutStop() {
    clearInterval(TUT.timer); TUT.on = false; TUT.end = 0;
    document.removeEventListener('pointerdown', tutPress, true);
    if (TUT.el && TUT.el.parentNode) TUT.el.parentNode.removeChild(TUT.el);
    TUT.el = null;
  }
  function tutFinish() { S.data.tutDone = 1; delete S.data.tut; S.save(); }
  // ボタンが押された後（document の click から）
  function tutClick(an) {
    if (!TUT.on) return;
    if ((an === 'auto' || an === 'autoGo' || an === 'capAuto') && S.data.tut && S.deck().cards.length === R.deckSize) S.data.tut.a = 1, S.save();
    setTimeout(tutTick, 30);
  }
  function tutPress() { if (TUT.end && Date.now() - TUT.end > 300) tutStop(); }      // 最後の言葉は、どこを押しても消える（ボタンでない所でも）
  function tutNextPart() { TUT.part++; tutTick(); }
  // いまの面で指す所を1つ決める。null = 静かに待つ。返す物 = { key, el, msg, next: 「つぎへ」を出す }
  function tutTarget() {
    var st = S.data.tut || (S.data.tut = {}), q = function (s, root) { return (root || document).querySelector(s); };
    var at = function (key, el, msg, next) { return el ? { key: key, el: el, msg: msg, next: !!next } : null; };
    var nav2 = function (v, msg) { return at('nav-' + v, q('.nav button[data-v=' + v + ']'), msg); };
    var lyr = q('#lyrp');
    if ($('ttl0') || $('sssq') || (lyr && !lyr.hidden) || $('volp')) return null;
    if (!ov2.hidden) {
      if (B && q('.tutfg', ov2)) return B && { key: 'guide', el: q('.btn[data-a=close2]', ov2), msg: '「はじめる」を押そう', low: true };      // 言葉は下に（上は読んでほしい決まり）
      var big = q('#bigflip', ov2);
      if (!big || !OP || st.c) return null;
      // 札を大きく開いた面: 裏返す → 曲 → 歌詞 → とじる
      var on = !!q('.flip.on', big), amp = q('.card.bkf .amp', big), lb = q('.cdrow [data-a=lyric], .cdrow a.lyr', ov2);
      if (!on && TUT.part === 0) return at('flip', q('.cdrow [data-a=flipBtn]', ov2), '「裏返す」を押すと、曲の紹介が出ます');
      if (TUT.part === 0 && !amp) TUT.part = 1;
      if (TUT.part === 1 && !lb) TUT.part = 2;
      if (TUT.part === 0) return at('amp', amp, 'ここで曲が聴けます（Apple Music）', true);
      if (TUT.part === 1) return at('lyric', lb, 'ここで歌詞が見られます', true);
      TUT.seen = 1;
      return at('cardx', q('.cdrow [data-a=close2]', ov2), '「とじる」を押そう');
    }
    if (TUT.seen) { TUT.seen = 0; st.c = 1; S.save(); }      // 札の裏を最後まで案内して、とじた
    TUT.part = 0;
    if (B) {
      if (ov.hidden) {
        if (tutGames()) return null;      // 2戦目からは指さない
        var go0 = q('button[data-a=go]:not([disabled])', bt), om = q('button[data-a=omakase]:not([disabled])', bt), first = B.st.turn <= 1;
        if (go0) return at('go', go0, first ? '「決定」を押して、札を出そう' : '');
        return at('omakase', om, first ? '「おまかせ」を押すと、札と置き場所が決まります' : '');
      }
      if (!q('.result', ov)) return null;
      if (q('.rwpk2 .rwb:not([disabled])', ov)) return at('bag', q('.rwpk2 .rwbs', ov), '袋を1つえらぼう');
      if (q('.rwtop.pkwait', ov)) return null;      // 袋が開いている途中
      return at('topack', q('.rbar [data-a=endTo][data-v=pack]', ov), '「パックへ」を押そう');
    }
    if (!ov.hidden) {
      if (q('.open-stage[data-a=next]', ov)) return at('reveal', q('.rvinfo .cnt', ov), OP && OP.i === 0 ? '画面を押すと、次の札が出ます' : '');      // 言葉は1枚目だけ（札の下の印を隠さない）
      if (!q('.sum', ov)) return null;
      // 2026-12-30: 初戦までに押す回数が多かった（約27回）ので、札の裏の案内は必ず通る道から外し、まとめの面の近道をじかに指す。札を押せば今までどおり裏返せて、裏の案内も出る
      var near = q('button[data-a=autoGo]', ov);      // デッキがもう5枚の人には無い → 下の「デッキを組む」
      if (near) return at('autogo', near, (window.I18N && I18N.lang) === 'en' ? 'Tap here to line up 5 cards and battle\nTap a card to read its back' : 'ここを押すと、5枚そろって対戦へ\n札を押すと裏が読めます');      // 英語はここに直接書く（i18n.js の言いかえ表には無い言葉のため）
      return at('todeck', q('.sum2 [data-a=closeTo][data-v=deck]', ov), '「デッキを組む」を押そう');
    }
    // ふだんの面（パック・図鑑・デッキ・対戦 …）
    if (tutGames()) return view === 'pack' ? at('end', q('.btn[data-a=open]', main), S.data.packs.left > 0 ? 'もう1パック開けられます。案内はここまで。あとは自由に遊んでね' : '案内はここまで。あとは自由に遊んでね') : nav2('pack', '下の「パック」を押そう');
    if (!S.data.opened) return view === 'pack' ? at('open', q('.btn[data-a=open]', main), 'まずはここを押して、パックを開けよう') : nav2('pack', '下の「パック」を押そう');
    var full = S.deck().cards.length === R.deckSize;
    if (view === 'vs') {
      var cpu = function (s) { return Array.prototype.filter.call(main.querySelectorAll(s), function (b) { return /^\d+$/.test(b.getAttribute('data-v')); })[0]; };      // 留守番・対人の相手は指さない（コンピューターだけ）
      var opp = cpu('.opp.t-same [data-a=fight]') || cpu('.opp.t-down [data-a=fight]');      // 同じ強さの相手（はじめての1パックで勝率67%。tests/tut_winrate.py）
      return opp ? at('fight', opp, 'まずはこの相手と戦ってみよう') : nav2('deck', '下の「デッキ」を押そう');
    }
    if (view === 'deck' && (!st.a || !full)) return at('auto', q('[data-a=auto]', main), 'おまかせを押すと、5枚が並びます');
    return st.a && full ? nav2('vs', '下の「対戦」を押そう') : nav2('deck', '下の「デッキ」を押そう');
  }
  function tutTick() {
    if (!TUT.on) return;
    if (S.data.tutDone && !TUT.end) { tutStop(); return; }      // ほかの端末で済んでいた（記録をそろえた）
    var e = TUT.el, ring = e.firstChild, tip = e.children[1], quit = e.children[2], g = TUT.end ? null : tutTarget();
    if (TUT.end) {
      var eb = main.querySelector('.btn[data-a=open]');
      if (Date.now() - TUT.end > 12000 || view !== 'pack' || !ov.hidden || !ov2.hidden || B || !eb) { tutStop(); return; }
      g = { key: 'end', el: eb, msg: TUT.endMsg, next: false };
    }
    quit.hidden = !!TUT.end || !!$('ttl0');
    if (!g || !g.el.getClientRects().length) { ring.hidden = tip.hidden = true; TUT.key = ''; tutQuitPlace(quit, null); return; }
    var fresh = g.key !== TUT.key;
    if (fresh) TUT.key = g.key;
    if (fresh || (g.el !== TUT.node && !g.el.closest('.nav, .rbar, .dock'))) { TUT.node = g.el; TUT.t = Date.now(); }      // 段が変わった時と、押す所が描き直された時（相手の入れ替えなど）
    var size = window.innerWidth + 'x' + window.innerHeight;
    if (size !== TUT.size) { TUT.size = size; TUT.t = Date.now(); }      // 画面を回した時も、もう一度見える所まで送る
    if (Date.now() - TUT.t < 1200) tutShow(g.el);      // 段が変わった直後だけ、押す所が見える所まで送る（その後は、遊ぶ人の巻きに逆らわない）
    if (g.key === 'end' && !TUT.end) { TUT.end = Date.now(); TUT.endMsg = g.msg; tutFinish(); quit.hidden = true; }      // 最後の言葉を出した時点で「済み」
    var r = g.el.getBoundingClientRect(), vw = document.documentElement.clientWidth, vh = window.innerHeight, P = 5;
    ring.hidden = false;
    ring.style.cssText = 'left:' + (r.left - P) + 'px;top:' + (r.top - P) + 'px;width:' + (r.width + P * 2) + 'px;height:' + (r.height + P * 2) + 'px';
    var box = tip.children[1], msg = box.firstChild, hand = tip.firstChild;
    if (TUT.msg !== g.msg) { TUT.msg = g.msg; msg.textContent = g.msg; }      // 変わった時だけ書く（英語の置きかえと取り合わないように）
    box.hidden = !g.msg; box.lastChild.hidden = !g.next;
    tip.hidden = false; tip.style.left = '0px'; tip.style.top = '0px';
    var tw = tip.offsetWidth, th = tip.offsetHeight, above = r.top - th - 10 >= 4, below = r.bottom + th + 10 <= vh - 4;
    if (g.low && below) above = false;
    var up = above || !below;      // 指は、言葉が上なら下向き・下なら上向き
    var x = Math.max(8, Math.min(vw - tw - 8, r.left + r.width / 2 - tw / 2)), y = above ? r.top - th - 8 : (below ? r.bottom + 8 : Math.max(4, Math.min(vh - th - 4, r.top + 8)));
    y = Math.max(4, Math.min(vh - th - 4, y));      // 押す所が画面の外へ巻かれても、言葉は端に残して指で向きを示す
    tip.className = 'tut-tip' + (up ? ' up' : ' down');
    hand.textContent = up ? '👇' : '👆';
    hand.style.marginLeft = Math.max(0, Math.min(tw - 40, r.left + r.width / 2 - x - 20)) + 'px';
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
    tutQuitPlace(quit, r);
  }
  // 押す所が、画面の外や下の帯（下の5つのボタン・結果の面の帯）に隠れていたら、見える所まで送る
  function tutShow(el) {
    if (el.closest('.nav, .rbar, .dock')) return;
    var r = el.getBoundingClientRect(), top = 4, bot = window.innerHeight - 4, f;
    if (!ov2.hidden) { /* 重ねた面は画面ぜんたい */ }
    else if (!ov.hidden) { f = ov.querySelector('.rbar'); if (f) bot = f.getBoundingClientRect().top - 4; }
    else if (!B) { f = document.querySelector('.hd'); if (f) top = Math.max(top, f.getBoundingClientRect().bottom); f = document.querySelector('.nav'); if (f) bot = f.getBoundingClientRect().top - 4; }
    if (r.top < top || r.bottom > bot) el.scrollIntoView({ block: 'center' });
  }
  // 「案内をやめる」は、押す物にかぶらない所を選んで出す（上の端・下の端にいて空いていれば動かさない）
  function tutQuitPlace(q, r) {
    if (q.hidden) return;
    var vw = document.documentElement.clientWidth, vh = window.innerHeight, w = q.offsetWidth, h = q.offsetHeight, nv = document.querySelector('.nav'), low = vh - h - 4;
    if (nv && ov.hidden && ov2.hidden && !B) low = nv.getBoundingClientRect().top - h - 4;
    var tb = TUT.el.children[1], tr = tb.hidden ? null : tb.getBoundingClientRect();
    var over = function (x, y, o) { return o && x < o.right + 6 && x + w > o.left - 6 && y < o.bottom + 6 && y + h > o.top - 6; };
    var busy = function (x, y) {      // その点で、いちばん上に見えているのが押す物か
      var n = document.elementsFromPoint(x, y).filter(function (e) { return !TUT.el.contains(e); })[0], b = n && n.closest && n.closest('button, a, input, iframe, [data-a]');
      if (!b) return false;
      var br = b.getBoundingClientRect(); return br.width * br.height < vw * vh * 0.2;      // 画面ぜんたいの「押すと次へ」の面は、数えない
    };
    var free = function (x, y) {      // 10px おきに調べる（小さい ✕ を見落とさないように）
      if (x < 0 || y < 0 || y + h > vh || over(x, y, r) || over(x, y, tr)) return false;
      var xs = [w - 1], ys = [1, h / 2, h - 1];
      for (var dx = 1; dx < w - 1; dx += 10) xs.push(dx);
      return !xs.some(function (px) { return ys.some(function (py) { return busy(x + px, y + py); }); });
    };
    var was = parseFloat(q.style.top);
    if (q.style.left && (was === 2 || was === low) && free(parseFloat(q.style.left), was)) return;
    var cols = [(vw - w) / 2, 4, vw - w - 4], rows = [2, low], best = null;
    for (var y = 30; y < low; y += 24) rows.push(y);
    for (var a = 0; !best && a < rows.length; a++) for (var c = 0; !best && c < 3; c++) { var x = cols[a < 2 ? c : (c + 1) % 3]; if (free(x, rows[a])) best = [x, rows[a]]; }      // 途中の高さでは、まん中より左右の端を先に
    if (!best) best = [cols[0], 2];
    q.style.left = best[0] + 'px'; q.style.top = best[1] + 'px';
  }

  function init() {
    main = $('main'); ov = $('ov'); ov2 = $('ov2'); bt = $('bt');
    $('defs').innerHTML = C.defs;
    S.load();
    if (window.Sync) { Sync.onChange = syncChanged; Sync.start(); }      // 合言葉が入っている端末だけ、開いた時にそろえる
    sndBtn();
    if (S.data.fans === undefined) S.data.fans = 0;
    var trialNew = /[?&]trial=1/.test(location.search) && trialSeed(false);      // お試しデッキ（この PC のファイルで開いた時だけ）
    applyRank();
    rankMedalCatch(trialNew ? 5200 : 1800);      // 会場のメダルの受け取りもれ（前から遊んでいた人の分）
    stampCheck();
    rwPickFlush(2200);      // 12/24 2択をえらぶ前に閉じていた時は、ここで渡す
    if (location.search.indexOf('still') >= 0) document.body.classList.add('still');
    var bgm = /[?&]bg=(\d)/.exec(location.search); if (bgm) document.body.classList.add('bg' + bgm[1]);
    nav('pack');
    if (wazaOn()) wazaInit(); else titleScreen();      // 見本の面（waza=1）の時は、最初の絵は出さない
    if (!wazaOn()) tutInit();      // 12/25: 初めての人の道案内
    if (trialNew) setTimeout(function () { toast('お試しデッキを入れました', 'デッキの面に3つあります。必殺技は対戦でめくった時に出ます', false, 0, true); }, 1200);
    setTimeout(fbCheck, 2500);      // ご意見箱のお礼が届いていれば受け取る（最初の画面はふだん出ないので、開いた時に見る）
    setTimeout(mtStart, 1500);      // 効き目メーター（どの入口から来たかを、名前なしで1回だけ書く）
    var rs; window.addEventListener('resize', function () { clearTimeout(rs); rs = setTimeout(function () { if (B) renderBattle(); else if (ov.hidden) nav(view); }, 150); });
  }
  window.App = { toast: toast, vsOpps: function () { if (!VS.opps) makeOpps(); return VS.opps; }, myDeck: function () { return S.deck(); }, crown: crownSvg, logo: logoSvg, pack: packSvg, nav: nav, S: S, battle: function () { return B; }, init: init, demoReward: demoReward, demoStackReward: function (rar, k) { var c = CARDS.filter(function (x) { return x.rar === rar; })[0]; ov.innerHTML = '<div class="result"><div class="big w">勝ち！</div>' + rewardHtml(c.id, { stack: k, isNew: false, over: false }, true, 2) + '</div>'; ov.hidden = false; }, demoSum: demoSum, opps: function () { return VS.opps; },
    // 確かめ用（留守番デッキの見え方）: 置き場を読まずに、留守番の相手を1人置く／試合をその場で終える。遊ぶ人の画面からは呼ばれない（?test=1 か自動の確かめの時だけ効く）
    fakeGhost: function (p) {
      if (!isTest()) return false; var d = deckFrom(p); if (!d) return false;
      var P = E.deckPower(S.deck()), pw = E.deckPower(d), v = RK(+p.k || 0);
      VS.ghosts = [{ name: nm12(p.n), deck: d, power: pw, label: pw > P ? '自分より上' : (pw < P ? '自分より下' : '同じ強さ'), ai: { k: 12, loose: 0.32 }, tier: pw > P ? 'up' : (pw < P ? 'down' : 'same'), venue: v.venue, place: v.place, ghost: 'TESTUID', crown: +p.c || 0, gw: 0, gl: 0, hide: p.h }];
      VS.gt = Date.now(); return true;
    },
    endNow: function () { if (!isTest() || !B) return; var st = B.st; st.over = true; st.winner = 0; B.busy = false; showResult(); },
    awayPayload: function () { var d = awayDeck(); return deckPayload(d, awayHide(d)); },
    // 確かめ用（tools/weekly_check.py）: 次に開けるパックの5枚を決める（今週の新カードが出た時の表示を見るため）。遊ぶ人の画面からは呼ばれない
    forceNext: function (ids) { NEXT = { key: nextKey(), ids: ids.slice(0, R.packSize), g: null }; },
    // 確かめ用（tools/wk_sim.py）: 新カードの出やすい期間に packs パック開けた時、各レア度の新カードを1枚以上持てる割合。
    //   2枚目の入れかえ（rollWk）は本物をそのまま回す。setId を渡すと、そのパックの「ふつうの確率」（normPct）でも出る分を足す。札はもらわない（記録は変えない）
    wkSim: function (runs, packs, setId) {
      var cur = wkCur(), out = { SR: 0, SSR: 0, SSSR: 0, any: 0, cards: cur.map(function (c) { return c.id + ':' + c.rar; }) };
      for (var r = 0; r < runs; r++) {
        var have = {};
        for (var p = 0; p < packs; p++) {
          var id = rollWk([]); if (id) have[defOf(id).rar] = 1;
          if (setId) cur.forEach(function (c) { if ((setId === 'mix' || setId === c.set) && Math.random() * 100 < normPct(c, setId)) have[c.rar] = 1; });
        }
        ['SR', 'SSR', 'SSSR'].forEach(function (k) { if (have[k]) out[k]++; });
        if (have.SR || have.SSR || have.SSSR) out.any++;
      }
      ['SR', 'SSR', 'SSSR', 'any'].forEach(function (k) { out[k] = Math.round(out[k] / runs * 1000) / 10; });
      return out;
    } };
  function boot() { if (window.OshiClock && window.OshiClock.ready) window.OshiClock.ready(init); else init(); }      // 12/25: 前に遊んだ端末では、正しい時刻を確かめてから始める（長くても1.5秒。js/clock.js）
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
