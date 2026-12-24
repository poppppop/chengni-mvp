// 生成 1080×1920 分享卡（微信朋友圈／小紅書／IG Story）—— 附原創潮玩貼紙插畫 ＋ 真實可掃描二維碼！
import { stickerAssetUrl, stickerDataUri } from './data/stickers.js';
import { tText } from './zh.js';
import { drawQr } from './qr.js';

const FONT = '"Noto Sans TC","PingFang HK","PingFang TC","Microsoft JhengHei","Heiti TC",system-ui,sans-serif';
const INK = '#1B1B1F';
const PAPER = '#FFF9EF';
const W = 1080;
const H = 1920;

const font = (px, w = 700) => `${w} ${px}px ${FONT}`;

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (!src.startsWith('data:')) img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

async function loadStickerImage(id) {
  try {
    return await loadImage(stickerAssetUrl(id));
  } catch {
    return await loadImage(stickerDataUri(id));
  }
}

function rrect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function box(ctx, x, y, w, h, r, fill, shadow = 16, line = 8) {
  ctx.fillStyle = INK;
  rrect(ctx, x + shadow, y + shadow, w, h, r);
  ctx.fill();
  ctx.fillStyle = fill;
  rrect(ctx, x, y, w, h, r);
  ctx.fill();
  ctx.lineWidth = line;
  ctx.strokeStyle = INK;
  ctx.stroke();
}

function wrapLines(ctx, text, maxW) {
  const out = [];
  let line = '';
  for (const ch of [...text]) {
    const t = line + ch;
    if (ctx.measureText(t).width > maxW && line) { out.push(line); line = ch; } else line = t;
  }
  if (line) out.push(line);
  return out;
}

function textBlock(ctx, text, x, y, maxW, lh, maxLines = 4) {
  const ls = wrapLines(ctx, text, maxW).slice(0, maxLines);
  ls.forEach((l, i) => ctx.fillText(l, x, y + i * lh));
  return ls.length * lh;
}

function dots(ctx, color) {
  ctx.fillStyle = color;
  for (let y = 40, row = 0; y < H; y += 80, row++) {
    for (let x = (row % 2) * 40 + 40; x < W; x += 80) {
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function chip(ctx, text, cx, y, fill) {
  ctx.font = font(46, 800);
  const w = ctx.measureText(text).width + 70;
  box(ctx, cx - w / 2, y, w, 84, 42, fill, 8, 6);
  ctx.fillStyle = INK;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, y + 44);
  ctx.textBaseline = 'alphabetic';
}

function canvas(bg) {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  dots(ctx, 'rgba(255,255,255,.2)');
  ctx.textAlign = 'center';
  return { c, ctx };
}

function footer(ctx, sub, qrUrl = '', simplified = false) {
  const tr = (s) => tText(s, simplified);
  const safeUrl = qrUrl && qrUrl.length <= 320 ? qrUrl : (qrUrl ? qrUrl.split('#')[0] : '');
  if (safeUrl) {
    // 左側品牌與提示 + 右側真實可掃描二維碼（微信朋友圈長按即識別！）
    ctx.textAlign = 'left';
    ctx.fillStyle = INK;
    ctx.font = font(60, 900);
    ctx.fillText(tr('撐你。'), 96, 1775);
    ctx.font = font(34, 700);
    ctx.fillText(sub, 96, 1830);
    ctx.font = font(28, 700);
    ctx.fillStyle = '#333';
    ctx.fillText(simplified ? '微信长按识别二维码 · 3秒直接来猜' : '長按識別二維碼 · 3秒直接嚟估', 96, 1875);

    const qs = 192, qx = W - 96 - qs, qy = 1698;
    box(ctx, qx - 10, qy - 10, qs + 20, qs + 20, 22, '#FFFFFF', 8, 6);
    drawQr(ctx, safeUrl, qx, qy, qs);
    ctx.textAlign = 'center';
    return;
  }
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.font = font(64, 900);
  ctx.fillText(tr('撐你。'), W / 2, 1770);
  ctx.font = font(40, 600);
  ctx.fillText(sub, W / 2, 1840);
}

export async function characterCardCanvas(ch, type, energy, who, simplified = false, qrUrl = '') {
  const tr = (s) => tText(s, simplified);
  const { c, ctx } = canvas(type.color);
  ctx.fillStyle = INK;
  ctx.font = font(56, 800);
  ctx.fillText(tr(`${who} 今日係`), W / 2, 175);

  box(ctx, 90, 240, W - 180, 1400, 64, PAPER);

  try {
    const img = await loadStickerImage(ch.id);
    ctx.drawImage(img, W / 2 - 220, 290, 440, 440);
  } catch {
    ctx.font = '260px sans-serif';
    ctx.fillText(ch.emoji, W / 2, 540);
  }

  ctx.fillStyle = INK;
  ctx.font = font(100, 900);
  ctx.fillText(tr(ch.displayName || ch.name), W / 2, 835);

  chip(ctx, tr(type.label), W / 2 - 165, 895, type.color);
  chip(ctx, tr(energy.label), W / 2 + 165, 895, '#FFD23F');

  const bx = W / 2 - 200, by = 1025, bw = 400, bh = 86;
  ctx.lineWidth = 8;
  ctx.strokeStyle = INK;
  rrect(ctx, bx, by, bw, bh, 20);
  ctx.stroke();
  ctx.fillStyle = INK;
  rrect(ctx, bx + bw + 6, by + 23, 22, 40, 6);
  ctx.fill();
  ctx.fillStyle = energy.pct > 50 ? '#3DDC97' : energy.pct > 20 ? '#FFD23F' : '#FF5A36';
  rrect(ctx, bx + 14, by + 14, Math.max(24, (bw - 28) * energy.pct / 100), bh - 28, 10);
  ctx.fill();

  ctx.fillStyle = INK;
  ctx.font = font(48, 600);
  const used = textBlock(ctx, tr(`「${ch.displayLine || ch.line}」`), W / 2, 1235, W - 310, 68, 3);
  ctx.font = font(38, 700);
  ctx.fillStyle = '#555';
  textBlock(ctx, tr(`✅ 今日可以：${ch.need}`), W / 2, 1235 + used + 56, W - 310, 56, 2);

  footer(ctx, tr('你估中我今日係咩派未？'), qrUrl, simplified);
  return c;
}

export function johariCardCanvas({ who, n, title, typeLabel, quads }, simplified = false, qrUrl = '') {
  const tr = (s) => tText(s, simplified);
  const { c, ctx } = canvas('#B9A6FF');
  ctx.fillStyle = INK;
  ctx.font = font(72, 900);
  ctx.fillText(tr(`${who} 嘅人設盲區`), W / 2, 170);
  ctx.font = font(42, 600);
  ctx.fillText(tr(`${n} 個朋友幫我揀咗`), W / 2, 240);

  box(ctx, 90, 290, W - 180, 220, 48, '#FFD23F');
  ctx.fillStyle = INK;
  ctx.font = font(40, 700);
  ctx.fillText(tr('朋友眼中我係'), W / 2, 365);
  ctx.font = font(84, 900);
  ctx.fillText(tr(`「${title}」`), W / 2, 465);

  const cells = [[90, 570], [W / 2 + 15, 570], [90, 1130], [W / 2 + 15, 1130]];
  const cw = W / 2 - 105, chh = 510;
  quads.forEach((q, i) => {
    const [x, y] = cells[i];
    box(ctx, x, y, cw, chh, 40, q.color, 10, 6);
    ctx.textAlign = 'left';
    ctx.fillStyle = INK;
    ctx.font = font(46, 900);
    ctx.fillText(tr(q.title), x + 36, y + 76);
    ctx.font = font(30, 600);
    ctx.fillStyle = '#333';
    ctx.fillText(tr(q.sub), x + 36, y + 122);
    ctx.fillStyle = INK;
    ctx.font = font(40, 700);
    const words = q.words.length ? q.words.slice(0, 6) : ['（暫時冇）'];
    words.forEach((w, j) => {
      const lines = wrapLines(ctx, tr(`• ${w}`), cw - 72);
      ctx.fillText(lines[0], x + 36, y + 196 + j * 52);
    });
    ctx.textAlign = 'center';
  });

  footer(ctx, tr(`${typeLabel}｜你又覺得我係點嘅人？`), qrUrl, simplified);
  return c;
}

export async function wingmanCardCanvas({ target, charId, by, why, pros, warns, care, cta, endorsements = [] }, simplified = false, qrUrl = '') {
  const tr = (s) => tText(s, simplified);
  const { c, ctx } = canvas('#FF5A36');

  box(ctx, 70, 68, W - 140, 108, 28, '#FFD23F', 12, 8);
  ctx.fillStyle = INK;
  ctx.font = font(50, 900);
  ctx.fillText(tr('🚨 幫 FD 脫單・出賣朋友說明書 🚨'), W / 2, 138);

  box(ctx, 70, 212, W - 140, 1460, 56, PAPER, 16, 8);

  try {
    const img = await loadStickerImage(charId);
    ctx.drawImage(img, 114, 254, 252, 252);
  } catch { /* fallback */ }

  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = font(34, 800);
  ctx.fillText(tr(`死黨 ${by} 實名出賣`), 392, 316);
  ctx.font = font(84, 900);
  ctx.fillText(`【${target}】`, 380, 412);
  ctx.font = font(36, 700);
  ctx.fillStyle = '#FF5A36';
  textBlock(ctx, tr(`單身原因：${why}`), 392, 466, 560, 48, 2);

  box(ctx, 114, 540, W - 228, 316, 36, '#C9F2DE', 10, 6);
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = font(42, 900);
  ctx.fillText(tr('✅ 死黨實測優點（絕無誇大）'), 152, 608);
  ctx.font = font(38, 700);
  pros.slice(0, 3).forEach((p, i) => {
    const line = wrapLines(ctx, tr(`• ${p}`), W - 310)[0] || '';
    ctx.fillText(line, 156, 678 + i * 62);
  });

  box(ctx, 114, 892, W - 228, 256, 36, '#FFE7A8', 10, 6);
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = font(42, 900);
  ctx.fillText(tr('⚠️ 免責聲明（領養前須知）'), 152, 960);
  ctx.font = font(38, 700);
  warns.slice(0, 2).forEach((w, i) => {
    const line = wrapLines(ctx, tr(`• ${w}`), W - 310)[0] || '';
    ctx.fillText(line, 156, 1030 + i * 62);
  });

  const hasEndorse = endorsements.length > 0;
  box(ctx, 114, 1184, W - 228, hasEndorse ? 176 : 230, 36, '#E3DBFF', 10, 6);
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = font(40, 900);
  ctx.fillText(tr('🥣 飼養須知（點樣追到佢）'), 152, 1246);
  ctx.font = font(36, 700);
  textBlock(ctx, tr(care), 156, 1304, W - 310, 48, 2);

  if (hasEndorse) {
    const last = endorsements[endorsements.length - 1];
    box(ctx, 114, 1388, W - 228, 162, 32, '#FFFFFF', 8, 6);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FF5A36';
    ctx.font = font(32, 900);
    ctx.fillText(tr(`🗣️ 證人 ${last.from} 補刀推薦（共 ${endorsements.length} 位證人）：`), 150, 1442);
    ctx.fillStyle = INK;
    ctx.font = font(34, 700);
    textBlock(ctx, tr(`「${last.note}」`), 150, 1492, W - 300, 44, 2);
  }

  const ctaY = hasEndorse ? 1574 : 1468;
  box(ctx, 114, ctaY, W - 228, 86, 43, INK, 0, 4);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFD23F';
  ctx.font = font(38, 900);
  ctx.fillText(tr(cta), W / 2, ctaY + 56);

  footer(ctx, tr('熟人背書・絕非照騙・掃碼即領養'), qrUrl, simplified);
  return c;
}

export async function saveCanvas(cvs, filename) {
  const blob = await new Promise((r) => cvs.toBlob(r, 'image/png'));
  const mobile = window.matchMedia('(pointer: coarse)').matches;
  try {
    const file = new File([blob], filename, { type: 'image/png' });
    if (mobile && navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: '撐你' });
      return;
    }
  } catch (e) {
    if (e && e.name === 'AbortError') return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
