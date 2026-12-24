// 視覺玩味動效：3D 閃卡傾斜反光 + 撒紙花（Confetti）+ 輕微震動回饋

const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function haptic(ms = 12) {
  try { navigator.vibrate?.(ms); } catch { /* Safari 唔支援 */ }
}

// 3D 閃卡傾斜＋反光（綁喺所有 .char-card）
export function attachFoil(root = document) {
  if (reduced()) return;
  root.querySelectorAll('.char-card').forEach((card) => {
    if (card.dataset.foilBound) return;
    card.dataset.foilBound = '1';
    const move = (e) => {
      const r = card.getBoundingClientRect();
      const pt = e.touches ? e.touches[0] : e;
      const px = Math.max(0, Math.min(1, (pt.clientX - r.left) / r.width));
      const py = Math.max(0, Math.min(1, (pt.clientY - r.top) / r.height));
      const rx = (0.5 - py) * 14;
      const ry = (px - 0.5) * 16;
      card.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
      card.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
      card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
      card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
      card.classList.add('tilting');
    };
    const reset = () => {
      card.style.setProperty('--rx', '0deg');
      card.style.setProperty('--ry', '0deg');
      card.classList.remove('tilting');
    };
    card.addEventListener('pointermove', move);
    card.addEventListener('pointerleave', reset);
    card.addEventListener('pointercancel', reset);
  });
}

// 撒紙花動效（純 Canvas，零依賴）
export function confetti(count = 46) {
  if (reduced()) return;
  haptic(20);
  const c = document.createElement('canvas');
  c.className = 'fx-canvas';
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  c.width = window.innerWidth * dpr;
  c.height = window.innerHeight * dpr;
  document.body.appendChild(c);
  const ctx = c.getContext('2d');
  ctx.scale(dpr, dpr);

  const colors = ['#FF5A36', '#FFD23F', '#3DDC97', '#8C9EFF', '#FF7EB6', '#1B1B1F'];
  const W = window.innerWidth;
  const H = window.innerHeight;
  const parts = Array.from({ length: count }, () => ({
    x: W * (0.2 + Math.random() * 0.6),
    y: H * 0.28 + (Math.random() - 0.5) * 60,
    vx: (Math.random() - 0.5) * 12,
    vy: -6 - Math.random() * 10,
    w: 7 + Math.random() * 7,
    h: 5 + Math.random() * 5,
    rot: Math.random() * Math.PI * 2,
    vr: (Math.random() - 0.5) * 0.25,
    color: colors[(Math.random() * colors.length) | 0],
    life: 1,
  }));

  let frame = 0;
  function tick() {
    frame++;
    ctx.clearRect(0, 0, W, H);
    let alive = 0;
    for (const p of parts) {
      p.vy += 0.35;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      p.life -= 0.014;
      if (p.life <= 0 || p.y > H + 30) continue;
      alive++;
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.strokeStyle = '#1B1B1F';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }
    if (alive > 0 && frame < 140) requestAnimationFrame(tick);
    else c.remove();
  }
  requestAnimationFrame(tick);
}
