// 撐你 · 16 個原創自嘲角色 = 4 種電量 × 4 種陪伴派
// 支援雙語氣模式：🌶️ spicy（港式串嘴賤賤版） / 🍵 chill（正常暖心版）
// 原創角色及文案，不使用 MBTI 商標、題目或類型名稱。

export const ENERGY = [
  { id: 'full', label: '滿電', pct: 100, emoji: '🔋', desc: '今日狀態好好', spicyDesc: '精神到可以通宵 9up' },
  { id: 'half', label: '半電', pct: 60, emoji: '🔋', desc: '普普通通，仲撐得住', spicyDesc: '仲頂得住，順便蛇王中' },
  { id: 'low', label: '低電', pct: 25, emoji: '🪫', desc: '有啲攰，慳住用', spicyDesc: 'Chur 爆慳電中，勿派膠' },
  { id: 'empty', label: '冇電', pct: 5, emoji: '🪫', desc: '請勿打擾，但唔好忘記我', spicyDesc: '已摺埋潛水，勿拍打' },
];

export const TYPES = [
  { id: 'eat', label: '陪食派', emoji: '🍜', motto: '唔使講道理，陪我食餐飯', spicyMotto: '唔好講經，直接約食飯', color: '#FF9F43' },
  { id: 'space', label: '留白派', emoji: '🌙', motto: '想靜一靜，但唔想你忘記我', spicyMotto: '唔好煩我，但你唔掛住我我會嬲', color: '#8C9EFF' },
  { id: 'advice', label: '軍師派', emoji: '🧠', motto: '同我諗辦法，唔好淨係話加油', spicyMotto: '幫我拆彈，淨係講加油會絕交', color: '#3DDC97' },
  { id: 'cheer', label: '捧場派', emoji: '🎉', motto: '我做到一件小事，想有人替我開心', spicyMotto: '唔使講真話，即刻吹捧我', color: '#FF7EB6' },
];

export const RESPONSES = [
  { id: 'eat', label: '一齊食飯', spicyLabel: '走！請你食飯', emoji: '🍜' },
  { id: 'call', label: '今晚打俾你', spicyLabel: '今晚打嚟呻爆', emoji: '📞' },
  { id: 'cheer', label: '替你開心', spicyLabel: '吹捧你三分鐘', emoji: '🎉' },
  { id: 'later', label: '改天再約', spicyLabel: '記住呢筆數', emoji: '📅' },
  { id: 'space', label: '俾你空間', spicyLabel: '已開靜音結界', emoji: '🌙' },
  { id: 'cat', label: 'send 你張貓相', spicyLabel: '空投救命貓相', emoji: '🐱' },
];

export const CHARACTERS = [
  // ── 陪食派 ──
  {
    id: 'eat-full', type: 'eat', energy: 'full', name: '放題戰神', spicyName: '食到回本怪', emoji: '🍢',
    line: '今日胃口同精神一樣好，邊個陪我食到收爐？',
    spicyLine: '今日戰鬥力爆燈，約我食沙律我即場反檯。',
    need: '約佢食餐勁嘅，越多人越好',
    avoid: '叫佢減肥',
    sticker: '食飽先講',
  },
  {
    id: 'eat-half', type: 'eat', energy: 'half', name: '茶記常客', spicyName: '凍檸茶走甜精', emoji: '🥪',
    line: '一碗麵一杯凍檸茶，坐低就得，唔使傾大計。',
    spicyLine: '老地方坐低食碗麵就夠，唔好問我人生規劃。',
    need: '簡單約食，唔使安排節目',
    avoid: '臨時變咗大 group 局',
    sticker: '老地方？',
  },
  {
    id: 'eat-low', type: 'eat', energy: 'low', name: '外賣海豹', spicyName: '唔洗頭唔出門怪', emoji: '🦭',
    line: '唔想出門，但想有人陪我食。Video call 對住食都算。',
    spicyLine: '約出街？要洗頭㗎喎！隔住個 mon 陪我食外賣啦。',
    need: 'Video call 一齊食，或者叫份外賣上門',
    avoid: '叫佢出嚟行街',
    sticker: '唔洗頭免談',
  },
  {
    id: 'eat-empty', type: 'eat', energy: 'empty', name: '白粥仔', spicyName: '吊命白粥怪', emoji: '🥣',
    line: '我淨係食得落白粥。你陪我飲啖湯就夠。',
    spicyLine: '個人散晒，送碗熱嘢放門口就走，我會多謝你一世。',
    need: '送碗湯或者粥，放低就走都得',
    avoid: '追問發生咩事',
    sticker: '吊緊命',
  },
  // ── 留白派 ──
  {
    id: 'space-full', type: 'space', energy: 'full', name: '獨行貓', spicyName: '社恐但要面貓', emoji: '🐈',
    line: '狀態好好，但今日想自己行。記住我就得。',
    spicyLine: '今日唔好約我，但你完全唔約我我又會覺得你唔愛我。',
    need: '留一句唔使覆嘅說話',
    avoid: '一直追問去咗邊',
    sticker: '高冷但要氹',
  },
  {
    id: 'space-half', type: 'space', energy: 'half', name: '耳筒結界', spicyName: '降噪結界大師', emoji: '🎧',
    line: '戴住耳筒唔代表唔愛你，只係今日想安靜。',
    spicyLine: '已開全宇宙降噪模式，有事請傳心，無事請退朝。',
    need: 'Send 一首歌，唔使講嘢',
    avoid: '突然打電話嚟',
    sticker: '勿擾結界中',
  },
  {
    id: 'space-low', type: 'space', energy: 'low', name: '已讀樹懶', spicyName: '意念回覆大師', emoji: '🦥',
    line: '見到你個 msg 好感動，但我覆唔到。',
    spicyLine: '我喺個腦入面已經覆咗你三百字，係隻手唔郁啫。',
    need: '講明「唔使覆」',
    avoid: '問「做咩唔覆我？」',
    sticker: '已讀＝心領',
  },
  {
    id: 'space-empty', type: 'space', energy: 'empty', name: '被竇蝸牛', spicyName: '人間蒸發蝸牛', emoji: '🐌',
    line: '收埋喺被入面。唔使搵我，俾個貼圖我知你喺度。',
    spicyLine: '已縮入被竇宣布退出人類社會，聽日睇心情再復出。',
    need: '一個貼圖、一張貓相就夠',
    avoid: '上門突襲',
    sticker: '退出人類中',
  },
  // ── 軍師派 ──
  {
    id: 'advice-full', type: 'advice', energy: 'full', name: '白板狂人', spicyName: '十個大計狂魔', emoji: '📋',
    line: '我有十個大計，需要一個人同我逐個拆。',
    spicyLine: '我個腦轉緊 200 公里，快啲嚟幫我拗贏我自己。',
    need: '陪佢 brainstorm，可以盡情挑戰佢',
    avoid: '淨係講「加油」',
    sticker: '即刻開會',
  },
  {
    id: 'advice-half', type: 'advice', energy: 'half', name: '選擇困難鴨', spicyName: '求其點都得鴨', emoji: '🦆',
    line: '兩條路都想行，幫我揀，揀錯唔怪你。',
    spicyLine: '我真係冇所謂呀，不過唔想食日本嘢韓國嘢西餐茶記。',
    need: '幫佢列優缺點，最後俾個建議',
    avoid: '答「你自己決定啦」',
    sticker: '揀錯賴你',
  },
  {
    id: 'advice-low', type: 'advice', energy: 'low', name: 'Excel 迷路人', spicyName: '計極唔啱表怪', emoji: '📉',
    line: '計極都計唔掂，我需要一個清醒嘅腦。',
    spicyLine: '個腦已經 #REF!，借你半個清醒腦幫我睇吓條數。',
    need: '陪佢將件事拆細，一步一步嚟',
    avoid: '一次過丟十個建議',
    sticker: '人腦 #REF!',
  },
  {
    id: 'advice-empty', type: 'advice', energy: 'empty', name: '腦霧企鵝', spicyName: '扮工靈魂出竅鵝', emoji: '🐧',
    line: '個腦當咗機。唔使大道理，話我知下一步做咩就得。',
    spicyLine: '肉身喺公司，靈魂喺大阪，直接講下一步叫我點做就得。',
    need: '只講一個下一步',
    avoid: '長篇大論',
    sticker: '靈魂喺大阪',
  },
  // ── 捧場派 ──
  {
    id: 'cheer-full', type: 'cheer', energy: 'full', name: '舞台燈泡', spicyName: '虛榮心爆棚泡', emoji: '💡',
    line: '今日做到件大事！需要有人大聲拍手。',
    spicyLine: '唔使講真話，即刻吹捧我，吹得越誇張我越開心！',
    need: '大聲恭喜，最好喺 group 公開讚',
    avoid: '即刻接「但係……」',
    sticker: '快啲吹捧我',
  },
  {
    id: 'cheer-half', type: 'cheer', energy: 'half', name: '小確幸倉鼠', spicyName: '求讚倉鼠仔', emoji: '🐹',
    line: '做到一件小事，好想有人知。',
    spicyLine: '做咗件細到顯微鏡先睇到嘅事，但我都要你話我勁。',
    need: '問佢具體點做到',
    avoid: '講「咁都值得講？」',
    sticker: '頒個獎俾我',
  },
  {
    id: 'cheer-low', type: 'cheer', energy: 'low', name: '撐住柴犬', spicyName: '硬撐柴犬', emoji: '🐕',
    line: '好攰，但我撐住咗。想有人話我叻。',
    spicyLine: '今日冇辭職、冇喊、冇打人，係咪值得請我飲杯嘢？',
    need: '讚佢嘅努力，唔好只睇結果',
    avoid: '同其他人比較',
    sticker: '冇打人好叻',
  },
  {
    id: 'cheer-empty', type: 'cheer', energy: 'empty', name: '爛泥起身王', spicyName: '生存已經好畀面', emoji: '🫠',
    line: '今日最大成就係起咗身。都想有人讚我。',
    spicyLine: '今日有呼吸、有刷牙、仲未發癲，請頒諾貝爾和平獎俾我。',
    need: '認真咁讚佢起咗身',
    avoid: '叫佢做多啲',
    sticker: '有呼吸就贏',
  },
];

export const getChar = (type, energy) =>
  CHARACTERS.find((c) => c.type === type && c.energy === energy);

export const charView = (ch, spicy) => ({
  ...ch,
  displayName: spicy && ch.spicyName ? ch.spicyName : ch.name,
  displayLine: spicy && ch.spicyLine ? ch.spicyLine : ch.line,
});

export const SPICY_REVEAL = {
  hit: [
    '👁️ 你係咪偷睇佢日記？準到屈機呀',
    '💍 世一默契，唔好再扮普通朋友啦',
    '🎯 估中！Firm！原來呢個世界仲有人識佢',
    '🧠 讀心術定死黨？呢鋪真係屈機',
  ],
  miss: [
    '💀 唔係呀嘛？你係咪特登派膠？',
    '🚨 絕交邊緣，唔好走數請食餐飯補飛',
    '🤡 零默契，好 Kam 呀大佬',
    '🫠 估錯晒，平時淨係潛水冇聽佢講嘢㗎',
  ],
};

export const CAT_LINES = [
  '呢隻貓代表我陪住你 🐱',
  '貓貓話：你今日已經好畀面',
  '喵（翻譯：唔使覆我，我照撐你）',
  '救命貓相已空投，請查收',
  '摸吓個貓頭，老細嘅事聽日再算',
];
