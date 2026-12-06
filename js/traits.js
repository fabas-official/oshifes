/* 特性・十八番・ステージ（お題）の名前と説明文。数字は rules.js から読む。
   説明文の中の {v} は効き目の数字、[heart] などは種類の印に置きかわる。 */
(function (root) {
  'use strict';

  // when: play=出した時に決まる / always=ステージが終わるまでずっと見る / end=ステージが終わる時
  root.TRAITS = {
    hatsubutai:  { name: '初舞台',     when: 'play',   text: '1ターン目に出すと人気+{v}' },
    sakinori:    { name: '先乗り',     when: 'play',   text: 'だれもいないステージに出すと人気+{v}' },
    jiwajiwa:    { name: 'じわじわ',   when: 'always', text: '出したあと毎ターン人気+{v}' },
    tabidachi:   { name: '旅立ち',     when: 'play',   text: '最後のターンに出すと人気+{v}' },
    tokiwokoete: { name: '時をこえて', when: 'play',   text: '負けているステージに出すと人気+{v}' },
    duet:        { name: 'デュエット', when: 'always', text: '同じステージに仲間がいると人気+{v}' },
    hitori:      { name: 'ひとり舞台', when: 'always', text: 'ステージに自分1枚だけなら人気+{v}' },
    ouen:        { name: '声援',       when: 'always', text: '同じステージの仲間ぜんぶ人気+{v}' },
    loud:        { name: '大音量',     when: 'play',   text: 'ぶつかった相手の札の人気−{v}' },
    tori:        { name: 'トリ',       when: 'play',   text: '夜の部に出すと人気+{v}' },
    ichiban:     { name: '一番手',     when: 'play',   text: '昼の部に出すと人気+{v}' },
    // 十八番
    oh_taisho:   { oh: 1, name: '大賞の夜',         when: 'end',    text: 'このステージが同点なら自分の勝ち。人気+{v}' },
    oh_gassho:   { oh: 1, name: '最後の合唱',       when: 'always', text: 'このステージの仲間ぜんぶ人気+{v}' },
    oh_gyakuten: { oh: 1, name: '逆転の一曲',       when: 'play',   text: 'ステージを先に取られていたら人気+{v}' },
    oh_encore:   { oh: 1, name: 'アンコール',       when: 'end',    text: '負けたまま終わりそうな時、人気+{v}' },
    oh_makoto:   { oh: 1, name: '嘘から出たまこと', when: 'play',   text: 'ぶつかって相性で負けた時、逆に人気+{v}' },
    oh_natsu:    { oh: 1, name: '同期の星',         when: 'always', text: '場にある同じ年の自分の札1枚ごとに人気+{v}' },
    oh_kaigai:   { oh: 1, name: '海をこえて',       when: 'play',   text: '夕方・夜の部に出すと人気+{v}' }
  };

  // ステージの効き目（お題）。毎試合、3つのステージに1つずつ付く。
  root.STAGE_FX = [
    { key: 'k_heart', type: 'kind', kind: 'heart', name: 'ラブソング特集',   text: '[heart] の札は人気+{v}' },
    { key: 'k_drop',  type: 'kind', kind: 'drop',  name: '泣ける歌特集',     text: '[drop] の札は人気+{v}' },
    { key: 'k_mega',  type: 'kind', kind: 'mega',  name: '応援歌特集',       text: '[mega] の札は人気+{v}' },
    { key: 'k_flame', type: 'kind', kind: 'flame', name: 'ダンスフロア',     text: '[flame] の札は人気+{v}' },
    { key: 'w_tv',    type: 'word', word: '主題歌', name: 'テレビの歌番組',  text: '「主題歌」の札は人気+{v}' },
    { key: 'w_kohaku',type: 'word', word: '紅白',   name: '大みそかの舞台',  text: '「紅白」の札は人気+{v}' },
    { key: 'light',   type: 'light',  name: '新人コーナー',   text: 'N と R の札は人気+{v}' },
    { key: 'heavy',   type: 'heavy',  name: '大物ゲスト',     text: '重さ3以上の札は人気+{v}' },
    { key: 'era_a',   type: 'era', from: 0,    to: 1989, name: 'なつかしの名曲', text: '1989年までの札は人気+{v}' },
    { key: 'era_b',   type: 'era', from: 1990, to: 2009, name: 'CD の黄金時代',  text: '1990〜2009年の札は人気+{v}' },
    { key: 'era_c',   type: 'era', from: 2010, to: 2099, name: '最新ヒット',     text: '2010年からの札は人気+{v}' },
    { key: 'most',    type: 'most',   name: '満員御礼',       text: '札の枚数が多い方に+{v}' },
    { key: 'solo',    type: 'solo',   name: 'ソロステージ',   text: '1枚だけ置いた方に+{v}' },
    { key: 'variety', type: 'variety',name: '世代をこえて',   text: '年がちがう札1枚ごとに+{v}' },
    { key: 'bond2x',  type: 'bond2x', name: 'きずなの広場',   text: 'このステージの絆は{v}倍' }
  ];

  root.STAGE_NAMES = ['昼の部', '夕方の部', '夜の部'];
  root.KIND_NAMES = { heart: 'ハート', drop: 'しずく', mega: 'メガホン', flame: '炎' };
})(typeof window !== 'undefined' ? window : globalThis);
