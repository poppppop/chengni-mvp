// 人設盲區詞庫：只用正面或反差萌中性詞（嘴賤但唔傷人，汲取 NGL／Gas 教訓）
// k = 對應陪伴派，用嚟計「朋友眼中你係邊一派」

export const WORDS = [
  // 陪食派傾向
  { w: '好笑', k: 'eat' },
  { w: '識食', k: 'eat' },
  { w: '搞氣氛', k: 'eat' },
  { w: '慷慨', k: 'eat' },
  { w: '隨和', k: 'eat' },
  { w: '有義氣', k: 'eat' },
  { w: '睇落兇其實好軟', k: 'eat' },
  { w: '口講減肥手拎珍奶', k: 'eat' },
  { w: '成日話好窮但去日本', k: 'eat' },
  { w: '笑點低過地平線', k: 'eat' },
  // 留白派傾向
  { w: '冷靜', k: 'space' },
  { w: '低調', k: 'space' },
  { w: '獨立', k: 'space' },
  { w: '有底線', k: 'space' },
  { w: '識聽人講', k: 'space' },
  { w: '外冷內熱', k: 'space' },
  { w: '表面 chill 內心戲多', k: 'space' },
  { w: '表面社恐內心八婆', k: 'space' },
  { w: '覆 msg 睇心情', k: 'space' },
  { w: '遲到界 KOL', k: 'space' },
  // 軍師派傾向
  { w: '有主見', k: 'advice' },
  { w: '好有 plan', k: 'advice' },
  { w: '實際', k: 'advice' },
  { w: '反應快', k: 'advice' },
  { w: '靠得住', k: 'advice' },
  { w: '直率', k: 'advice' },
  { w: '準時', k: 'advice' },
  { w: '好有品味', k: 'advice' },
  { w: '扮工天花板', k: 'advice' },
  { w: '嘴賤心軟', k: 'advice' },
  // 捧場派傾向
  { w: '細心', k: 'cheer' },
  { w: '溫柔', k: 'cheer' },
  { w: '浪漫', k: 'cheer' },
  { w: '有創意', k: 'cheer' },
  { w: '識打扮', k: 'cheer' },
  { w: '勇敢', k: 'cheer' },
  { w: '識安慰人', k: 'cheer' },
  { w: '口硬心軟', k: 'cheer' },
  { w: '古靈精怪', k: 'cheer' },
  { w: '戀愛腦潛力股', k: 'cheer' },
  { w: '其實好易氹', k: 'cheer' },
];

export const JOHARI_TITLES = {
  eat: '開心果飯腳',
  space: '高冷安心樹窿',
  advice: '毒舌人肉 Google',
  cheer: '口硬心軟暖爐',
};

export const PICK_COUNT = 5;
