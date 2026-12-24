/* 歌詞ボタンのつなぎ先（2026-12-23）。行き先を替える時は、このファイルだけ直す。
   決まり（upgrade_spec_2026-12-23.md の 7）:
   ・歌詞そのものはゲームに入れない（1番だけでも入れない）。許諾を取っている歌詞サイトを、新しいタブで開くだけ。枠で埋め込まない・写さない。
   ・日本の歌 = 曲のページの番号を持っている札は、そのページを直接開く。持っていない札は、曲名と歌手名で検索した一覧を開く（一覧から1回押す）。
   ・洋楽 = 曲のページがあると確かめた札にだけボタンを出す（番号の無い札には出さない）。
   ・Fabas の曲（作詞・作曲 うっちーP 本人）だけ、ゲームの中の面で歌詞を出す。fabas に入っている曲だけ。内田さんが全文を確かめてから入れる。
   つなぎ先を選んだ理由（12/23 に9つのサイトを同じ20曲・スマホとパソコンの幅で比べた = upgrade_work/lyrics_sites/compare.md）:
   プチリリ = JASRAC・NexTone の許諾番号の表示がある／開いてすぐ歌詞が読める（広告は下の細い帯だけ）／日本10曲・洋楽10曲すべてにページがあった。
   予備 = 歌ネット（https://www.uta-net.com/search/?Keyword={title}&Aselect=2&Bselect=3 ・スマホで全画面の広告が出たページがあった）。 */
(function (root) {
  'use strict';
  var L = {
    jp: { name: 'プチリリ', song: 'https://petitlyrics.com/lyrics/{id}', search: 'https://petitlyrics.com/search_lyrics?title={title}&artist={artist}' },
    ww: { name: 'プチリリ', song: 'https://petitlyrics.com/lyrics/{id}', search: '' },      // search が空 = 番号の無い札にはボタンを出さない
    // 曲のページの番号（札の番号 → サイトの番号）。12/23: SSSR の61枚ぜんぶと SSR の7枚。サイトの検索の一覧で、曲名と歌手名が合う行から拾った（サイト自身の投稿「PetitLyrics」を優先＝消えにくい）。
    //   拾い方と結果 = upgrade_work/lyrics_sites/（find_ids.py・id_candidates.json・ids_confirmed.json）。増やす時は、少しずつ（1件ごとに5秒あける。まとめて大量に取りに行かない）
    /*IDS-START*/
    ids: {
      '00a-001': '35833', '00a-002': '3304865', '00a-004': '2907405', '00b-001': '1178580', '00b-007': '3445347', '00c-001': '2817402',
      '00d-001': '184003', '00e-001': '36649', '00f-001': '2580530', '00g-001': '1015204', '00h-001': '1175001', '00i-001': '15020',
      '00j-001': '3521180', '00k-001': '3068122', '00l-001': '928569', '00m-001': '21750', '80a-001': '63590', '80b-001': '1186617',
      '80c-001': '1171599', '80d-001': '1173416', '80e-001': '1175774', '80f-001': '1189276', '80g-001': '1208281', '80h-001': '938849',
      '90a-001': '1176036', '90b-001': '1212865', '90b-002': '2416241', '90d-001': '1175417', '90e-001': '2311768', '90f-001': '1168259',
      '90g-001': '1168624', '90h-001': '1191797', 'sho-001': '1170701', 'sho-003': '1153373', 'shob-001': '1200379', 'shoc-001': '1200386',
      'shod-001': '1177426', 'shoe-001': '1212018', 'shof-001': '1541450', 'shog-001': '1192821', 'ww-001': '255619', 'ww-003': '1101077',
      'ww-013': '1161021', 'ww-016': '1186294', 'ww-018': '1176694', 'wwb-001': '2554555', 'wwb-002': '1201876', 'wwb-014': '1200894',
      'wwb-022': '1161054', 'wwb-023': '1017917', 'wwb-024': '136842', 'wwb-028': '118850', 'wwc-001': '120016', 'wwc-022': '1176064',
      'wwd-001': '1167810', 'wwe-001': '147909', 'wwe-005': '1296234', 'wwf-001': '3578233', 'wwg-001': '2784307', 'wwh-001': '2411671',
      'wwi-001': '3124362', 'wwj-001': '1203397', 'wwk-001': '2714930', 'wwk-002': '3265333', 'wwl-001': '113625', 'wwm-001': '1193275',
      'wwn-001': '1126908', 'wwn-024': '1169478'
    },
    /*IDS-END*/
    fabas: {}      // Fabas の歌詞（札の番号 → { text: '…', credit: '作詞・作曲 うっちーP' }）。空の間は、Fabas の札にボタンを出さない
  };
  var byId = null;
  function base(def) {      // 季節の札は、元の札で見る
    if (!def.orig) return def;
    if (!byId) { byId = {}; (root.CARDS || []).forEach(function (c) { byId[c.id] = c; }); }
    return byId[def.orig] || def;
  }
  L.isWW = function (def) { var b = base(def); return b.set === 'ww' || b.set === 'ww2'; };
  // 検索に使う曲名・歌手名。サイトの検索は「一部が合えば当たる」ので、書き方がずれやすい所（かっこ・波線の副題／2組目の歌手）の手前までを使う
  L.qTitle = function (t) { var m = String(t || '').trim().split(/\s*[\(（〜～]/)[0].trim(); return m.length >= 2 ? m : String(t || '').trim(); };
  L.qArtist = function (a) { var m = String(a || '').trim().split(/\s+feat\.?\s|\s+with\s|\s*[&＆×、\/]\s*/i)[0].trim(); return m.length >= 2 ? m : String(a || '').trim(); };
  // その札の歌詞の行き先。{ kind: 'song'（曲のページ）| 'search'（検索の一覧）| 'own'（ゲームの中）, url, site } か null（ボタンを出さない）
  L.of = function (def) {
    if (!def) return null;
    var b = base(def), id = L.ids[b.id], cf;
    if (b.fabas) return L.fabas[b.id] ? { kind: 'own', id: b.id } : null;
    cf = L.isWW(def) ? L.ww : L.jp;
    if (id) return { kind: 'song', url: cf.song.replace('{id}', id), site: cf.name };
    if (!cf.search) return null;
    return { kind: 'search', url: cf.search.replace('{title}', encodeURIComponent(L.qTitle(b.title))).replace('{artist}', encodeURIComponent(L.qArtist(b.artist))), site: cf.name };
  };
  root.LYRICS = L;
})(this);
