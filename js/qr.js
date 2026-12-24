// 零依賴純 JS 標準 QR Code 生成器（ISO/IEC 18004，Byte 模式，Error Correction Level L，自動選擇 Version 1–10）
// 用於直接喺 HTML5 Canvas 1080×1920 海報右下角繪製「微信長按可識別」嘅真實二維碼！

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
})();

const gfMul = (a, b) => (a && b ? GF_EXP[GF_LOG[a] + GF_LOG[b]] : 0);

function rsPoly(ecLen) {
  let p = [1];
  for (let i = 0; i < ecLen; i++) {
    const q = new Array(p.length + 1).fill(0);
    const f = GF_EXP[i];
    for (let j = 0; j < p.length; j++) {
      q[j] ^= p[j];
      q[j + 1] ^= gfMul(p[j], f);
    }
    p = q;
  }
  return p;
}

function rsEncode(data, ecLen) {
  const gen = rsPoly(ecLen);
  const out = new Uint8Array(data.length + ecLen);
  out.set(data);
  for (let i = 0; i < data.length; i++) {
    const coef = out[i];
    if (coef) {
      for (let j = 1; j < gen.length; j++) out[i + j] ^= gfMul(gen[j], coef);
    }
  }
  return out.slice(data.length);
}

// Level L 參數表：[version, totalDataBytes, ecPerBlock, [[numBlocks, dataBytesPerBlock], ...], alignmentCenters]
const VER_L = [
  null,
  [1, 19, 7, [[1, 19]], []],
  [2, 34, 10, [[1, 34]], [6, 18]],
  [3, 55, 15, [[1, 55]], [6, 22]],
  [4, 80, 20, [[1, 80]], [6, 26]],
  [5, 108, 26, [[1, 108]], [6, 30]],
  [6, 136, 18, [[2, 68]], [6, 34]],
  [7, 156, 20, [[2, 78]], [6, 22, 38]],
  [8, 194, 24, [[2, 97]], [6, 24, 42]],
  [9, 232, 30, [[2, 116]], [6, 26, 46]],
  [10, 274, 18, [[2, 68], [2, 69]], [6, 28, 50]],
  [11, 324, 20, [[4, 81]], [6, 30, 54]],
  [12, 370, 24, [[2, 92], [2, 93]], [6, 32, 58]],
];

const VERSION_INFO = {
  7: 0x07c94, 8: 0x085bc, 9: 0x09a99, 10: 0x0a4d3, 11: 0x0bbf6, 12: 0x0c762,
};

function makeCodewords(text) {
  const bytes = new TextEncoder().encode(text);
  let spec = null;
  for (let v = 1; v < VER_L.length; v++) {
    const hdr = v >= 10 ? 3 : 2; // mode(4b) + len(8b or 16b) + terminator
    if (bytes.length + hdr <= VER_L[v][1]) { spec = VER_L[v]; break; }
  }
  if (!spec) return null;
  const [ver, totalData, ecLen, groups] = spec;

  const bits = [];
  const push = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >> i) & 1); };
  push(0b0100, 4); // Byte mode
  push(bytes.length, ver >= 10 ? 16 : 8);
  for (const b of bytes) push(b, 8);
  push(0, Math.min(4, totalData * 8 - bits.length));
  while (bits.length % 8) bits.push(0);

  const data = [];
  for (let i = 0; i < bits.length; i += 8) {
    let b = 0;
    for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
    data.push(b);
  }
  for (let i = 0; data.length < totalData; i++) data.push(i % 2 ? 0x11 : 0xec);

  const dBlocks = [];
  const eBlocks = [];
  let off = 0;
  for (const [count, len] of groups) {
    for (let i = 0; i < count; i++) {
      const blk = data.slice(off, off + len);
      off += len;
      dBlocks.push(blk);
      eBlocks.push(rsEncode(blk, ecLen));
    }
  }

  const out = [];
  const maxD = Math.max(...dBlocks.map((b) => b.length));
  for (let i = 0; i < maxD; i++) for (const b of dBlocks) if (i < b.length) out.push(b[i]);
  for (let i = 0; i < ecLen; i++) for (const b of eBlocks) out.push(b[i]);
  return { ver, codewords: out, aligns: spec[4] };
}

function formatBits(mask) {
  // Level L = 01
  const data = (0b01 << 3) | mask;
  let rem = data << 10;
  for (let i = 14; i >= 10; i--) if ((rem >> i) & 1) rem ^= 0x537 << (i - 10);
  return ((data << 10) | rem) ^ 0x5412;
}

export function qrMatrix(text) {
  const info = makeCodewords(text);
  if (!info) return null;
  const { ver, codewords, aligns } = info;
  const n = ver * 4 + 17;
  const mod = Array.from({ length: n }, () => new Int8Array(n)); // 0=empty, 1=white, 2=black
  const isFunc = Array.from({ length: n }, () => new Uint8Array(n));

  const setF = (r, c, dark) => {
    if (r >= 0 && r < n && c >= 0 && c < n) {
      mod[r][c] = dark ? 2 : 1;
      isFunc[r][c] = 1;
    }
  };

  // Finder patterns + separators
  const finder = (r0, c0) => {
    for (let dr = -1; dr <= 7; dr++) for (let dc = -1; dc <= 7; dc++) {
      const inBox = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
      const dark = inBox && (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
      setF(r0 + dr, c0 + dc, dark);
    }
  };
  finder(0, 0); finder(0, n - 7); finder(n - 7, 0);

  // Timing patterns
  for (let i = 8; i < n - 8; i++) {
    setF(6, i, i % 2 === 0);
    setF(i, 6, i % 2 === 0);
  }

  // Alignment patterns (only skip the 3 finder corners, NOT the timing line!)
  for (const r of aligns) for (const c of aligns) {
    if ((r <= 8 && c <= 8) || (r <= 8 && c >= n - 9) || (r >= n - 9 && c <= 8)) continue;
    for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) {
      setF(r + dr, c + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
    }
  }

  // Reserve format & dark module (keep timing pattern at index 6 intact!)
  for (let i = 0; i < 9; i++) {
    if (i !== 6) { setF(8, i, false); setF(i, 8, false); }
  }
  for (let i = 0; i < 8; i++) { setF(8, n - 1 - i, false); setF(n - 1 - i, 8, false); }
  setF(n - 8, 8, true);

  // Version info (v >= 7)
  if (VERSION_INFO[ver]) {
    const vbits = VERSION_INFO[ver];
    for (let i = 0; i < 18; i++) {
      const dark = Boolean((vbits >> i) & 1);
      const a = (i / 3) | 0, b = n - 11 + (i % 3);
      setF(a, b, dark);
      setF(b, a, dark);
    }
  }

  // Place data bits (zigzag) + mask 0 ((r + c) % 2 === 0)
  const mask = 0;
  let bi = 0;
  const totalBits = codewords.length * 8;
  for (let right = n - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    const upward = (((n - 1 - right) >> 1) & 1) === 0;
    for (let step = 0; step < n; step++) {
      const r = upward ? n - 1 - step : step;
      for (const c of [right, right - 1]) {
        if (isFunc[r][c]) continue;
        let bit = 0;
        if (bi < totalBits) bit = (codewords[bi >> 3] >> (7 - (bi & 7))) & 1;
        bi++;
        if ((r + c) % 2 === 0) bit ^= 1;
        mod[r][c] = bit ? 2 : 1;
      }
    }
  }

  // Write format info
  const fb = formatBits(mask);
  for (let i = 0; i <= 5; i++) setF(8, i, Boolean((fb >> (14 - i)) & 1));
  setF(8, 7, Boolean((fb >> 8) & 1));
  setF(8, 8, Boolean((fb >> 7) & 1));
  setF(7, 8, Boolean((fb >> 6) & 1));
  for (let i = 0; i <= 5; i++) setF(5 - i, 8, Boolean((fb >> (5 - i)) & 1));
  for (let i = 0; i < 8; i++) setF(8, n - 1 - i, Boolean((fb >> i) & 1));
  for (let i = 0; i < 7; i++) setF(n - 1 - i, 8, Boolean((fb >> (14 - i)) & 1));

  return mod.map((row) => Array.from(row, (v) => v === 2));
}

export function drawQr(ctx, text, x, y, size) {
  const mat = qrMatrix(text);
  if (!mat) return false;
  const n = mat.length;
  const quiet = 2;
  const cell = size / (n + quiet * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(x, y, size, size);
  ctx.fillStyle = '#1B1B1F';
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (mat[r][c]) {
        ctx.fillRect(
          x + (c + quiet) * cell,
          y + (r + quiet) * cell,
          Math.ceil(cell),
          Math.ceil(cell),
        );
      }
    }
  }
  return true;
}
