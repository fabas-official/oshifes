/* コンピューターの相手（キャラ）の名簿。2026-12-17 内田さん「敵の種類が少ない。最低でも10キャラぐらいいないと、いつも同じ敵と戦うことになる」
   「キャラクターに応じて攻め方を変える。速攻型・後半のステージを重視する人・あんまり考えてなくバンバン置いちゃう人」
   1人ごとに:
     id     … 覚えておくための名前（変えない）
     name   … 画面に出る名前（英語は i18n.js の辞書）
     icon   … 名前の前の絵文字
     style  … 戦い方（ai.js の AI.STYLES のキー）
     like   … 好きな札（デッキをこの中から組む。足りない・強さが届かない時は、ぜんぶの札から組む）
              y=[年の始め, 年の終わり] / k=印 / w=[言葉のどれか] / b=1 昭和の名曲 / r='light'（N・R だけ）
     line   … ひとこと（対戦の始めに出る）
     tiers  … 出てくる段（boss=強敵 / up=少し上 / same=同じ強さ / down=少し下）
   強さ（勝ちやすさ）は段で決まる。キャラは「だれが・どんな札で・どう攻めてくるか」を変えるだけ。 */
(function (root) {
  'use strict';
  var REG = ['up', 'same', 'down'];
  var LIST = [
    // ---- 強敵（6人）----
    { id: 'saburo',  name: '紅白のトリ 大御所サブロー', icon: '🎤', style: 'late',   like: { w: ['紅白'] },            line: '真打ちは、夜の部に出るもんだ',           tiers: ['boss'] },
    { id: 'pro',     name: '伝説のプロデューサー',     icon: '🎛️', style: 'steady', like: {},                         line: 'きみの手は、もう読めているよ',           tiers: ['boss'] },
    { id: 'reiko',   name: 'ミリオンの女王 レイコ',     icon: '👑', style: 'rush',   like: { w: ['ミリオン'] },        line: 'ヒットは最初の一音で決まるの',           tiers: ['boss'] },
    { id: 'goro',    name: '武道館の主 ゴロー',         icon: '🥁', style: 'focus',  like: { y: [1970, 1999] },        line: 'ねらうのは2つ。それで十分だ',            tiers: ['boss'] },
    { id: 'joe',     name: '全米チャートのジョー',      icon: '🗽', style: 'bond',   like: { w: ['洋楽'] },            line: '仲間をそろえて、一気に盛り上げるぜ',     tiers: ['boss'] },
    { id: 'madoka',  name: 'ヒットの魔術師 マドカ',     icon: '🎩', style: 'follow', like: { y: [2000, 2029] },        line: 'あなたの出した所、ぜんぶ追いかけるわ',   tiers: ['boss'] },
    // ---- ふつうの相手（16人）----
    { id: 'midori',  name: 'フェスの常連 ミドリ',       icon: '🎪', style: 'rush',   like: { k: 'flame' },             line: '昼の部から一気にいくよ！',               tiers: REG },
    { id: 'ken',     name: '夜ふかしDJ ケン',           icon: '🎧', style: 'late',   like: { w: ['洋楽'] },            line: '本番は夜から。昼はウォーミングアップさ', tiers: REG },
    { id: 'tamotsu', name: '歌番組の司会 タモツ',       icon: '📺', style: 'steady', like: { y: [1980, 1999] },        line: 'さあ、今週のランキングです！',           tiers: REG },
    { id: 'tencho',  name: 'カセット屋の店長',          icon: '📼', style: 'bond',   like: { y: [1980, 1989] },        line: '同じ年の名曲は、並べてこそ光るんだ',     tiers: REG },
    { id: 'aki',     name: 'ラジオっ子 アキ',           icon: '📻', style: 'follow', like: { w: ['ロングヒット', 'CMソング'] }, line: 'あなたが出した所、聴きに行くね',  tiers: REG },
    { id: 'band',    name: '放課後バンド部',            icon: '🎸', style: 'wild',   like: { k: 'mega' },              line: '考えるより、まず鳴らせ！',               tiers: REG },
    { id: 'okyaku',  name: 'はじめてのお客さん',        icon: '🎫', style: 'wild',   like: { r: 'light' },             line: 'どれを出せばいいのかな…えいっ！',        tiers: ['same', 'down'] },
    { id: 'yu',      name: 'カラオケ係 ユウ',           icon: '🎙️', style: 'rush',   like: { w: ['主題歌'] },          line: '1曲目からノリノリでいこう！',            tiers: REG },
    { id: 'hanauta', name: '鼻歌のおじさん',            icon: '🎶', style: 'late',   like: { b: 1 },                   line: 'ふんふふ〜ん♪ 夜になったら本気出す',     tiers: REG },
    { id: 'saki',    name: '応援うちわのサキ',          icon: '💖', style: 'focus',  like: { k: 'heart' },             line: '推しのステージだけは、絶対に取る！',     tiers: REG },
    { id: 'noriko',  name: 'レコード屋の娘 ノリコ',     icon: '💿', style: 'bond',   like: { y: [1960, 1979] },        line: '同じ歌手の曲は、同じ部にそろえるの',     tiers: REG },
    { id: 'riku',    name: 'ヘッドホン少年 リク',       icon: '🎵', style: 'follow', like: { y: [2010, 2029] },        line: 'その手、まねさせてもらうよ',             tiers: REG },
    { id: 'gensan',  name: '盆踊り名人 ゲンさん',       icon: '🏮', style: 'wild',   like: { y: [1950, 1979] },        line: '踊ったもん勝ち！ どんどん出すぞ',        tiers: REG },
    { id: 'sora',    name: '路上ライブのソラ',          icon: '🎒', style: 'focus',  like: { k: 'drop' },              line: '勝負は2つで十分。1つはあげるよ',         tiers: REG },
    { id: 'mai',     name: 'ダンス部キャプテン マイ',   icon: '💃', style: 'rush',   like: { w: ['5人組', '6人以上', '4人組'] }, line: '最初から全力ダンス！',          tiers: REG },
    { id: 'haru',    name: '合唱団のハルおばあちゃん',  icon: '🎼', style: 'steady', like: { y: [1950, 1989] },        line: 'ゆっくり、よく聴いてから置きますよ',     tiers: REG }
  ];
  // 戦い方の名前（短い札）・説明・こちらの作戦のヒント
  var STYLE = {
    steady: { tag: '🧠 堅実',       text: 'よく考えて置く。ふつうに強い打ち方',                        hint: '印の相性で差をつけよう' },
    rush:   { tag: '⚡ 速攻',       text: '強い札を早く出して、昼・夕方の部から取りに来る',            hint: '昼の部はゆずって、夕方と夜を取ろう' },
    late:   { tag: '🌙 夜にためる', text: '昼は弱い札でしのいで、強い札を夜の部までとっておく',        hint: '昼と夕方を先に取ってしまおう' },
    wild:   { tag: '💥 バンバン',   text: 'あまり考えずに、大きい札からどんどん置く',                  hint: '大きい札にぶつけず、空いたステージをねらおう' },
    focus:  { tag: '🎯 一点集中',   text: 'ステージを1つ捨てて、残りの2つに全力',                      hint: '捨てたステージを見つけたら、そこを軽い札で取ろう' },
    bond:   { tag: '🤝 絆そろえ',   text: '同じ歌手・同じ年の札を同じステージにそろえて、絆で強くなる', hint: '仲間がそろう前に、そのステージで勝負しよう' },
    follow: { tag: '👣 追いかけ',   text: 'あなたが前のターンに置いたステージへ、強い札をぶつけてくる', hint: '追ってくるので、おとりの札で空振りさせよう' }
  };
  var BY = {}; LIST.forEach(function (c) { BY[c.id] = c; });
  // その札が、キャラの好みに合うか
  function likes(c, d) {
    var l = c.like || {};
    if (l.y && !(d.year && d.year >= l.y[0] && d.year <= l.y[1])) return false;
    if (l.k && d.kind !== l.k) return false;
    if (l.w && !l.w.some(function (w) { return d.words.indexOf(w) >= 0; })) return false;
    if (l.b && !d.boost) return false;
    if (l.r === 'light' && !(d.rar === 'N' || d.rar === 'R')) return false;
    return true;
  }
  var POOLS = {};
  // キャラの好きな札の山（from = もとの山。印でそろえる相手は、その印の札だけの山）。80枚に届かない時は null（ぜんぶの札で組む）
  function poolOf(c, from, fromKey) {
    var key = c.id + '|' + fromKey;
    if (POOLS[key] !== undefined) return POOLS[key];
    var p = from.filter(function (d) { return !d.fabas && likes(c, d); });
    return (POOLS[key] = p.length >= 80 ? p : null);
  }
  // 段 t に出られるキャラを1人選ぶ。used = この並びで もう出たキャラ（同じ人を2回出さない）／recent = 前の並びに出たキャラ（なるべく続けて出さない）
  function pick(t, used, recent, rnd) {
    rnd = rnd || Math.random;
    var all = LIST.filter(function (c) { return c.tiers.indexOf(t) >= 0 && !used[c.id]; }), sty = {};
    Object.keys(used).forEach(function (id) { if (BY[id]) sty[BY[id].style] = 1; });
    // なるべく ①前の並びに出ていない ②この並びの ほかの相手と戦い方がちがう 人から選ぶ（いつも同じ相手・同じ攻め方にならないように）
    var fresh = all.filter(function (c) { return recent.indexOf(c.id) < 0; }), best = fresh.filter(function (c) { return !sty[c.style]; });
    var from = best.length ? best : (fresh.length ? fresh : all);
    return from.length ? from[Math.floor(rnd() * from.length)] : null;
  }
  root.RIVALS = { list: LIST, by: BY, style: STYLE, likes: likes, poolOf: poolOf, pick: pick };
})(typeof window !== 'undefined' ? window : globalThis);
