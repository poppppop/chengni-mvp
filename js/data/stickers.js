// 16 隻統一畫風原創 SVG 貼紙角色（Neo-Brutalism 粗黑線潮玩貼紙風）
// ViewBox 0 0 160 160，同時用於 Web 介面、Canvas IG Story 匯出、同 Flutter App

const S = 'stroke="#1B1B1F" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"';
const S3 = 'stroke="#1B1B1F" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"';

const wrap = (bg, inner) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" width="160" height="160">` +
  `<circle cx="84" cy="84" r="68" fill="#1B1B1F"/>` +
  `<circle cx="80" cy="80" r="68" fill="${bg}" ${S}/>` +
  `<circle cx="80" cy="80" r="59" fill="none" stroke="#FFF9EF" stroke-width="2.5" stroke-dasharray="6 6" opacity="0.7"/>` +
  inner +
  `</svg>`;

export const STICKERS = {
  // ── 陪食派（暖橙） ──
  'eat-full': wrap('#FF9F43', `
    <!-- 放題戰神：帶火光嘅燒賣/丸子戰士 -->
    <path d="M34 46 L42 30 L50 44 M110 44 L118 30 L126 46" fill="#FFD23F" ${S3}/>
    <line x1="28" y1="118" x2="132" y2="54" stroke="#1B1B1F" stroke-width="5" stroke-linecap="round"/>
    <circle cx="52" cy="103" r="16" fill="#FFE8C2" ${S}/>
    <circle cx="80" cy="86" r="24" fill="#FFF9EF" ${S}/>
    <circle cx="109" cy="68" r="15" fill="#FF7EB6" ${S}/>
    <!-- 星星眼 + 大笑 -->
    <path d="M70 80 L74 84 L70 88 M74 80 L70 84 L74 88" fill="none" ${S3}/>
    <path d="M86 80 L90 84 L86 88 M90 80 L86 84 L90 88" fill="none" ${S3}/>
    <path d="M72 93 Q80 103 88 93 Z" fill="#FF5A36" ${S3}/>
    <circle cx="65" cy="91" r="4" fill="#FF7EB6" opacity="0.8"/>
    <circle cx="95" cy="91" r="4" fill="#FF7EB6" opacity="0.8"/>
    <!-- 小火苗 -->
    <path d="M80 34 Q88 46 80 56 Q72 46 80 34 Z" fill="#FF5A36" ${S3}/>
  `),

  'eat-half': wrap('#FF9F43', `
    <!-- 茶記常客：凍檸茶仔 -->
    <line x1="94" y1="24" x2="86" y2="52" stroke="#FF5A36" stroke-width="6" stroke-linecap="round"/>
    <polygon points="52,50 108,50 100,126 60,126" fill="#D97B29" ${S}/>
    <polygon points="55,66 105,66 100,126 60,126" fill="#A85519" opacity="0.45"/>
    <!-- 檸檬片 -->
    <circle cx="68" cy="62" r="14" fill="#FFD23F" ${S3}/>
    <circle cx="68" cy="62" r="8" fill="#FFF4B8"/>
    <!-- 冰塊 -->
    <rect x="82" y="54" width="16" height="14" rx="3" fill="#FFF9EF" ${S3}/>
    <!-- 酷酷黑超/Chill 表情 -->
    <rect x="61" y="82" width="16" height="10" rx="3" fill="#1B1B1F"/>
    <rect x="83" y="82" width="16" height="10" rx="3" fill="#1B1B1F"/>
    <line x1="77" y1="86" x2="83" y2="86" stroke="#1B1B1F" stroke-width="3.5"/>
    <path d="M73 102 Q80 108 87 102" fill="none" ${S3}/>
    <!-- 兩隻小手 -->
    <path d="M54 92 Q40 94 42 104 M106 92 Q120 94 118 104" fill="none" ${S}/>
  `),

  'eat-low': wrap('#FF9F43', `
    <!-- 外賣海豹／唔洗頭唔出門怪 -->
    <ellipse cx="80" cy="96" rx="44" ry="32" fill="#D7DCE2" ${S}/>
    <circle cx="80" cy="68" r="28" fill="#E6E9EE" ${S}/>
    <!-- 被仔裹身 -->
    <path d="M40 98 Q80 84 120 98 L114 122 Q80 132 46 122 Z" fill="#FFF9EF" ${S}/>
    <!-- 半睜攰眼 -->
    <line x1="65" y1="64" x2="75" y2="64" ${S3}/>
    <circle cx="70" cy="67" r="2.8" fill="#1B1B1F"/>
    <line x1="85" y1="64" x2="95" y2="64" ${S3}/>
    <circle cx="90" cy="67" r="2.8" fill="#1B1B1F"/>
    <!-- 海豹鼻鬚 -->
    <ellipse cx="80" cy="74" rx="5" ry="3.5" fill="#1B1B1F"/>
    <path d="M74 79 Q80 83 86 79" fill="none" ${S3}/>
    <!-- 外賣碗 -->
    <path d="M62 100 L98 100 L92 118 L68 118 Z" fill="#FF5A36" ${S3}/>
    <path d="M68 96 Q74 88 80 96 Q86 88 92 96" fill="none" stroke="#FFD23F" stroke-width="3.5" stroke-linecap="round"/>
  `),

  'eat-empty': wrap('#FF9F43', `
    <!-- 白粥仔 -->
    <path d="M62 42 Q66 32 62 24 M80 40 Q84 28 80 20 M98 42 Q102 32 98 24" fill="none" stroke="#FFF9EF" stroke-width="3.5" stroke-linecap="round"/>
    <!-- 匙羹 -->
    <line x1="102" y1="48" x2="116" y2="74" stroke="#FFF9EF" stroke-width="7" stroke-linecap="round"/>
    <line x1="102" y1="48" x2="116" y2="74" ${S3}/>
    <!-- 碗 -->
    <path d="M36 74 L124 74 C124 114 106 126 80 126 C54 126 36 114 36 74 Z" fill="#FFF9EF" ${S}/>
    <ellipse cx="80" cy="74" rx="44" ry="11" fill="#F4EFE6" ${S}/>
    <rect x="64" y="124" width="32" height="8" rx="3" fill="#FFF9EF" ${S3}/>
    <!-- 冇電表情：一字眼＋波浪嘴 -->
    <line x1="60" y1="98" x2="70" y2="98" ${S3}/>
    <line x1="90" y1="98" x2="100" y2="98" ${S3}/>
    <path d="M73 108 Q77 104 80 108 Q83 112 87 108" fill="none" ${S3}/>
    <circle cx="56" cy="105" r="4" fill="#8C9EFF" opacity="0.6"/>
  `),

  // ── 留白派（靛紫） ──
  'space-full': wrap('#8C9EFF', `
    <!-- 獨行貓／社恐但要面貓 -->
    <path d="M114 112 Q132 92 122 68" fill="none" stroke="#1B1B1F" stroke-width="10" stroke-linecap="round"/>
    <path d="M114 112 Q132 92 122 68" fill="none" stroke="#2D2D38" stroke-width="5" stroke-linecap="round"/>
    <polygon points="50,62 56,34 74,52" fill="#2D2D38" ${S}/>
    <polygon points="110,62 104,34 86,52" fill="#2D2D38" ${S}/>
    <circle cx="80" cy="76" r="32" fill="#2D2D38" ${S}/>
    <ellipse cx="80" cy="112" rx="28" ry="20" fill="#2D2D38" ${S}/>
    <ellipse cx="80" cy="114" rx="14" ry="12" fill="#FFF9EF"/>
    <!-- 高冷黃眼 -->
    <ellipse cx="68" cy="74" rx="6" ry="5" fill="#FFD23F"/>
    <ellipse cx="92" cy="74" rx="6" ry="5" fill="#FFD23F"/>
    <circle cx="69" cy="74" r="2.2" fill="#1B1B1F"/>
    <circle cx="93" cy="74" r="2.2" fill="#1B1B1F"/>
    <path d="M75 84 L80 81 L85 84" fill="none" stroke="#FFF9EF" stroke-width="3" stroke-linecap="round"/>
    <!-- 閃光 -->
    <path d="M36 46 L40 38 L44 46 L36 46 Z" fill="#FFD23F"/>
  `),

  'space-half': wrap('#8C9EFF', `
    <!-- 耳筒結界 -->
    <path d="M40 82 A40 40 0 0 1 120 82" fill="none" stroke="#1B1B1F" stroke-width="11" stroke-linecap="round"/>
    <path d="M40 82 A40 40 0 0 1 120 82" fill="none" stroke="#FFD23F" stroke-width="5" stroke-linecap="round"/>
    <circle cx="80" cy="88" r="34" fill="#FFF9EF" ${S}/>
    <!-- 大耳罩 -->
    <rect x="30" y="70" width="18" height="34" rx="9" fill="#FFD23F" ${S}/>
    <rect x="112" y="70" width="18" height="34" rx="9" fill="#FFD23F" ${S}/>
    <!-- 閉目享受 -->
    <path d="M62 86 Q68 92 74 86" fill="none" ${S3}/>
    <path d="M86 86 Q92 92 98 86" fill="none" ${S3}/>
    <path d="M75 100 Q80 105 85 100" fill="none" ${S3}/>
    <!-- 音符 -->
    <text x="112" y="48" font-size="22" font-weight="900" fill="#FFD23F" stroke="#1B1B1F" stroke-width="1">♪</text>
    <text x="34" y="52" font-size="18" font-weight="900" fill="#3DDC97" stroke="#1B1B1F" stroke-width="1">♫</text>
  `),

  'space-low': wrap('#8C9EFF', `
    <!-- 已讀樹懶／意念回覆大師 -->
    <circle cx="80" cy="76" r="36" fill="#C49A6C" ${S}/>
    <ellipse cx="80" cy="80" rx="28" ry="22" fill="#FFF3E0"/>
    <!-- 眼罩紋 -->
    <ellipse cx="66" cy="78" rx="11" ry="8" fill="#8D6E63" transform="rotate(-12 66 78)"/>
    <ellipse cx="94" cy="78" rx="11" ry="8" fill="#8D6E63" transform="rotate(12 94 78)"/>
    <line x1="61" y1="78" x2="71" y2="78" stroke="#1B1B1F" stroke-width="3.5" stroke-linecap="round"/>
    <line x1="89" y1="78" x2="99" y2="78" stroke="#1B1B1F" stroke-width="3.5" stroke-linecap="round"/>
    <circle cx="80" cy="86" r="4" fill="#1B1B1F"/>
    <!-- 手機＋已讀藍剔 -->
    <rect x="58" y="98" width="44" height="30" rx="6" fill="#1B1B1F" ${S3}/>
    <rect x="63" y="103" width="34" height="20" rx="3" fill="#E3F2FD"/>
    <path d="M71 113 L75 117 L83 108 M78 113 L82 117 L90 108" fill="none" stroke="#2196F3" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
  `),

  'space-empty': wrap('#8C9EFF', `
    <!-- 被竇蝸牛 -->
    <circle cx="90" cy="84" r="34" fill="#FFE0EC" ${S}/>
    <path d="M90 84 m-20 0 a20 20 0 1 0 40 0 a14 14 0 1 0 -28 0 a7 7 0 1 0 14 0" fill="none" ${S3}/>
    <!-- 蝸牛身＋偷睇眼 -->
    <path d="M32 116 Q56 106 78 116 L116 116 Q126 116 122 124 L36 124 Q26 124 32 116 Z" fill="#FFF9EF" ${S}/>
    <line x1="42" y1="108" x2="36" y2="90" ${S3}/>
    <line x1="54" y1="108" x2="54" y2="88" ${S3}/>
    <circle cx="36" cy="88" r="6" fill="#FFF9EF" ${S3}/>
    <circle cx="54" cy="86" r="6" fill="#FFF9EF" ${S3}/>
    <circle cx="37" cy="89" r="2" fill="#1B1B1F"/>
    <circle cx="55" cy="87" r="2" fill="#1B1B1F"/>
    <text x="36" y="64" font-family="sans-serif" font-size="18" font-weight="900" fill="#FFF9EF" stroke="#1B1B1F" stroke-width="1">Zzz</text>
  `),

  // ── 軍師派（薄荷綠） ──
  'advice-full': wrap('#3DDC97', `
    <!-- 白板狂人 -->
    <rect x="44" y="38" width="72" height="46" rx="8" fill="#FFF9EF" ${S}/>
    <polyline points="54,72 68,58 80,64 102,48" fill="none" stroke="#FF5A36" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    <!-- 眼鏡軍師頭 -->
    <circle cx="80" cy="104" r="28" fill="#FFD23F" ${S}/>
    <circle cx="70" cy="100" r="8" fill="#FFF9EF" ${S3}/>
    <circle cx="90" cy="100" r="8" fill="#FFF9EF" ${S3}/>
    <line x1="78" y1="100" x2="82" y2="100" ${S3}/>
    <circle cx="70" cy="100" r="2.8" fill="#1B1B1F"/>
    <circle cx="90" cy="100" r="2.8" fill="#1B1B1F"/>
    <path d="M72 114 Q80 121 88 114" fill="none" ${S3}/>
  `),

  'advice-half': wrap('#3DDC97', `
    <!-- 選擇困難鴨 -->
    <circle cx="80" cy="84" r="34" fill="#FFD23F" ${S}/>
    <!-- 頭毛 -->
    <path d="M76 50 Q78 36 86 44 Q92 38 90 50" fill="none" ${S}/>
    <!-- 望左望右眼 -->
    <circle cx="67" cy="78" r="6" fill="#FFF9EF" ${S3}/>
    <circle cx="93" cy="78" r="6" fill="#FFF9EF" ${S3}/>
    <circle cx="65" cy="78" r="2.6" fill="#1B1B1F"/>
    <circle cx="95" cy="78" r="2.6" fill="#1B1B1F"/>
    <!-- 鴨嘴 -->
    <ellipse cx="80" cy="94" rx="14" ry="8" fill="#FF9F43" ${S3}/>
    <!-- A/B 問號牌 -->
    <rect x="24" y="42" width="26" height="26" rx="6" fill="#FFF9EF" ${S3}/>
    <text x="37" y="61" text-anchor="middle" font-family="sans-serif" font-size="16" font-weight="900" fill="#1B1B1F">A</text>
    <rect x="110" y="42" width="26" height="26" rx="6" fill="#FF7EB6" ${S3}/>
    <text x="123" y="61" text-anchor="middle" font-family="sans-serif" font-size="16" font-weight="900" fill="#1B1B1F">B</text>
  `),

  'advice-low': wrap('#3DDC97', `
    <!-- Excel 迷路人 -->
    <rect x="44" y="44" width="72" height="78" rx="10" fill="#FFF9EF" ${S}/>
    <rect x="44" y="44" width="72" height="18" rx="8" fill="#1D6F42" ${S}/>
    <line x1="44" y1="80" x2="116" y2="80" stroke="#DDD" stroke-width="2.5"/>
    <line x1="44" y1="100" x2="116" y2="100" stroke="#DDD" stroke-width="2.5"/>
    <line x1="80" y1="62" x2="80" y2="122" stroke="#DDD" stroke-width="2.5"/>
    <!-- 歪眼鏡＋蚊香眼 -->
    <g transform="rotate(-8 80 86)">
      <circle cx="66" cy="84" r="9" fill="#FFF9EF" ${S3}/>
      <circle cx="94" cy="84" r="9" fill="#FFF9EF" ${S3}/>
      <line x1="75" y1="84" x2="85" y2="84" ${S3}/>
      <path d="M62 84 Q66 80 70 84 M90 84 Q94 88 98 84" fill="none" ${S3}/>
    </g>
    <text x="80" y="114" text-anchor="middle" font-family="monospace" font-size="13" font-weight="900" fill="#FF5A36">#REF!</text>
  `),

  'advice-empty': wrap('#3DDC97', `
    <!-- 腦霧企鵝／扮工靈魂出竅鵝 -->
    <!-- 飄走嘅小雲/靈魂 -->
    <path d="M56 46 Q56 34 68 36 Q76 26 88 34 Q102 32 102 46 Q102 56 80 56 Q56 56 56 46 Z" fill="#FFF9EF" ${S3}/>
    <!-- 企鵝身 -->
    <ellipse cx="80" cy="96" rx="34" ry="34" fill="#2D3142" ${S}/>
    <ellipse cx="80" cy="102" rx="22" ry="24" fill="#FFF9EF"/>
    <!-- 放空眼 -->
    <circle cx="68" cy="86" r="5" fill="#FFF9EF"/>
    <circle cx="92" cy="86" r="5" fill="#FFF9EF"/>
    <circle cx="68" cy="85" r="2" fill="#1B1B1F"/>
    <circle cx="92" cy="85" r="2" fill="#1B1B1F"/>
    <polygon points="74,94 86,94 80,102" fill="#FF9F43" ${S3}/>
    <!-- Loading dots -->
    <circle cx="71" cy="45" r="2.5" fill="#1B1B1F"/>
    <circle cx="80" cy="45" r="2.5" fill="#1B1B1F"/>
    <circle cx="89" cy="45" r="2.5" fill="#1B1B1F"/>
  `),

  // ── 捧場派（泡泡糖粉） ──
  'cheer-full': wrap('#FF7EB6', `
    <!-- 舞台燈泡／虛榮心爆棚怪 -->
    <line x1="80" y1="22" x2="80" y2="32" ${S}/>
    <line x1="36" y1="42" x2="44" y2="48" ${S}/>
    <line x1="124" y1="42" x2="116" y2="48" ${S}/>
    <circle cx="80" cy="76" r="34" fill="#FFD23F" ${S}/>
    <rect x="64" y="106" width="32" height="18" rx="6" fill="#E0E0E6" ${S}/>
    <line x1="66" y1="114" x2="94" y2="114" ${S3}/>
    <!-- 開心星星臉 -->
    <path d="M64 74 Q69 68 74 74" fill="none" ${S3}/>
    <path d="M86 74 Q91 68 96 74" fill="none" ${S3}/>
    <path d="M70 84 Q80 96 90 84 Z" fill="#FF5A36" ${S3}/>
    <circle cx="59" cy="82" r="5" fill="#FF5A36" opacity="0.45"/>
    <circle cx="101" cy="82" r="5" fill="#FF5A36" opacity="0.45"/>
    <!-- 小皇冠 -->
    <polygon points="66,46 72,32 80,42 88,32 94,46" fill="#FFF9EF" ${S3}/>
  `),

  'cheer-half': wrap('#FF7EB6', `
    <!-- 小確幸倉鼠 -->
    <circle cx="52" cy="54" r="14" fill="#F7B267" ${S}/>
    <circle cx="108" cy="54" r="14" fill="#F7B267" ${S}/>
    <circle cx="80" cy="86" r="36" fill="#F7B267" ${S}/>
    <ellipse cx="80" cy="96" rx="26" ry="22" fill="#FFF9EF"/>
    <circle cx="67" cy="78" r="4" fill="#1B1B1F"/>
    <circle cx="93" cy="78" r="4" fill="#1B1B1F"/>
    <circle cx="57" cy="88" r="7" fill="#FF7EB6" opacity="0.7"/>
    <circle cx="103" cy="88" r="7" fill="#FF7EB6" opacity="0.7"/>
    <path d="M74 86 Q80 92 86 86" fill="none" ${S3}/>
    <!-- 舉起小金星 -->
    <polygon points="80,94 84,104 95,104 86,110 89,120 80,114 71,120 74,110 65,104 76,104" fill="#FFD23F" ${S3}/>
  `),

  'cheer-low': wrap('#FF7EB6', `
    <!-- 撐住柴犬 -->
    <polygon points="48,64 46,34 70,50" fill="#E69A4C" ${S}/>
    <polygon points="112,64 114,34 90,50" fill="#E69A4C" ${S}/>
    <circle cx="80" cy="84" r="34" fill="#E69A4C" ${S}/>
    <path d="M52 92 Q80 80 108 92 Q104 118 80 118 Q56 118 52 92 Z" fill="#FFF9EF"/>
    <!-- 膠布 -->
    <rect x="86" y="56" width="18" height="8" rx="3" fill="#FFF9EF" transform="rotate(20 95 60)" ${S3}/>
    <!-- 淚光＋微笑 -->
    <circle cx="67" cy="80" r="4" fill="#1B1B1F"/>
    <circle cx="93" cy="80" r="4" fill="#1B1B1F"/>
    <circle cx="65" cy="78" r="1.5" fill="#FFF"/>
    <circle cx="91" cy="78" r="1.5" fill="#FFF"/>
    <ellipse cx="80" cy="89" rx="5" ry="3.5" fill="#1B1B1F"/>
    <path d="M73 97 Q80 103 87 97" fill="none" ${S3}/>
    <!-- 汗滴 -->
    <path d="M114 72 Q120 80 114 84 Q108 80 114 72 Z" fill="#8CE6FF" ${S3}/>
  `),

  'cheer-empty': wrap('#FF7EB6', `
    <!-- 爛泥起身王／生存已經好畀面 -->
    <path d="M32 114 Q32 82 58 84 Q70 64 90 74 Q112 72 118 92 Q132 96 128 114 Q124 126 80 126 Q36 126 32 114 Z" fill="#FFD23F" ${S}/>
    <!-- 歪歪小皇冠 -->
    <polygon points="62,68 68,50 78,60 88,48 94,68" fill="#FFF9EF" transform="rotate(-10 78 60)" ${S3}/>
    <!-- 融化臉 -->
    <circle cx="66" cy="98" r="3.5" fill="#1B1B1F"/>
    <circle cx="94" cy="98" r="3.5" fill="#1B1B1F"/>
    <path d="M72 106 Q80 113 88 106" fill="none" ${S3}/>
    <circle cx="56" cy="104" r="4.5" fill="#FF5A36" opacity="0.5"/>
    <circle cx="104" cy="104" r="4.5" fill="#FF5A36" opacity="0.5"/>
  `),
};

export function stickerDataUri(id) {
  const svg = STICKERS[id] || STICKERS['eat-half'];
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function stickerAssetUrl(id) {
  const safe = STICKERS[id] ? id : 'eat-half';
  return `./img/stickers/${safe}.webp`;
}

export function stickerHtml(id, alt = '', cls = 'sticker-img') {
  const safe = STICKERS[id] ? id : 'eat-half';
  return `<img class="${cls}" src="${stickerAssetUrl(safe)}" alt="${alt}" decoding="async" loading="eager">`;
}

// 統一 Neo-Brutalist 粗黑線功能圖示（取代各平台參差不齊嘅系統 Emoji）
const UI_STROKE = 'stroke="#1B1B1F" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"';

export const UI_ICONS = {
  battery: `<svg viewBox="0 0 40 40" fill="none" aria-hidden="true">
    <rect x="6" y="12" width="24" height="17" rx="5" fill="#FFF9EF" ${UI_STROKE}/>
    <path d="M32 17v7" stroke="#1B1B1F" stroke-width="3.4" stroke-linecap="round"/>
    <rect x="9.5" y="15.5" width="9" height="10" rx="2.2" fill="#3DDC97"/>
    <path d="M21 15l-4 5.5h4.5L18.5 26" stroke="#1B1B1F" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`,
  guess: `<svg viewBox="0 0 40 40" fill="none" aria-hidden="true">
    <path d="M7 12a6 6 0 0 1 6-6h14a6 6 0 0 1 6 6v10a6 6 0 0 1-6 6H17l-6.5 5v-5A6 6 0 0 1 7 22V12Z" fill="#FFF9EF" ${UI_STROKE}/>
    <path d="M16.5 14.2a3.6 3.6 0 1 1 5.2 3.2c-1.1.6-1.7 1.2-1.7 2.4" ${UI_STROKE}/>
    <circle cx="20" cy="23.6" r="1.5" fill="#1B1B1F"/>
  </svg>`,
  johari: `<svg viewBox="0 0 40 40" fill="none" aria-hidden="true">
    <rect x="7" y="7" width="26" height="26" rx="7" fill="#FFF9EF" ${UI_STROKE}/>
    <path d="M20 7v26M7 20h26" stroke="#1B1B1F" stroke-width="2.2"/>
    <circle cx="13.5" cy="13.5" r="2.8" fill="#FFD23F" stroke="#1B1B1F" stroke-width="1.8"/>
    <circle cx="26.5" cy="26.5" r="2.8" fill="#FF7EB6" stroke="#1B1B1F" stroke-width="1.8"/>
    <path d="M24.5 13.5h4M26.5 11.5v4" stroke="#1B1B1F" stroke-width="2" stroke-linecap="round"/>
  </svg>`,
  dex: `<svg viewBox="0 0 40 40" fill="none" aria-hidden="true">
    <rect x="8" y="6" width="24" height="28" rx="5" fill="#FFF9EF" ${UI_STROKE}/>
    <path d="M14 6v28" stroke="#1B1B1F" stroke-width="2.4"/>
    <path d="M23 14.5l1.4 3 3.2.4-2.3 2.2.6 3.2-2.9-1.5-2.9 1.5.6-3.2-2.3-2.2 3.2-.4 1.4-3Z" fill="#FFD23F" stroke="#1B1B1F" stroke-width="1.9" stroke-linejoin="round"/>
  </svg>`,
  wingman: `<svg viewBox="0 0 40 40" fill="none" aria-hidden="true">
    <path d="M12 20c0-5 3.6-9 8-9s8 4 8 9v6H12v-6Z" fill="#FF5A36" ${UI_STROKE}/>
    <rect x="9" y="26" width="22" height="5" rx="2.5" fill="#FFF9EF" ${UI_STROKE}/>
    <path d="M20 5v3M9 11l2.2 2M31 11l-2.2 2M17 18.5c0-1.6 1.2-3 2.8-3" stroke="#1B1B1F" stroke-width="2.4" stroke-linecap="round"/>
  </svg>`,
  slang: `<svg viewBox="0 0 40 40" fill="none" aria-hidden="true">
    <path d="M8 16h6l8-6v20l-8-6H8a2.5 2.5 0 0 1-2.5-2.5v-3A2.5 2.5 0 0 1 8 16Z" fill="#FFD23F" ${UI_STROKE}/>
    <path d="M27 15.5a6 6 0 0 1 0 9M30.8 12a10.8 10.8 0 0 1 0 16" ${UI_STROKE}/>
  </svg>`,
  inbox: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <rect x="3" y="5" width="18" height="14" rx="3.5" fill="#FFD23F" stroke="#1B1B1F" stroke-width="2.2"/>
    <path d="M4.5 7l7.5 6 7.5-6" stroke="#1B1B1F" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`,
  menu: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M5 7h14M5 12h14M5 17h10" stroke="#1B1B1F" stroke-width="2.6" stroke-linecap="round"/>
  </svg>`,
  back: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M15 5l-7 7 7 7" stroke="#1B1B1F" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`,
};

export function uiIcon(name, cls = 'ui-icon') {
  return `<span class="${cls}">${UI_ICONS[name] || ''}</span>`;
}
