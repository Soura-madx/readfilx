// Tiny dependency-free confetti / coin-shower engine (canvas).
let canvas = null;
let ctx = null;
let parts = [];
let raf = 0;
let W = 0;
let H = 0;

const reduced = () =>
  typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const rand = (a, b) => a + Math.random() * (b - a);

const PALETTES = {
  register: ['#5b5bf0', '#8b5cf6', '#22d3ee', '#f472b6', '#fbbf24', '#34d399'],
  fee: ['#fbbf24', '#f59e0b', '#fde68a', '#fcd34d', '#10b981'],
  demo: ['#0ea5e9', '#38bdf8', '#a5f3fc', '#818cf8', '#f0abfc'],
  shift: ['#f59e0b', '#fb923c', '#fde68a', '#fb7185'],
  connected: ['#25d366', '#34d399', '#86efac', '#ffffff'],
};

function resize() {
  if (!canvas) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth;
  H = window.innerHeight;
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function ensure() {
  if (canvas) return;
  canvas = document.createElement('canvas');
  Object.assign(canvas.style, {
    position: 'fixed',
    inset: '0',
    width: '100%',
    height: '100%',
    pointerEvents: 'none',
    zIndex: '10001',
  });
  document.body.appendChild(canvas);
  ctx = canvas.getContext('2d');
  resize();
  window.addEventListener('resize', resize);
}

function emit({ x, y, n, a0, a1, s0, s1, colors, coins }) {
  for (let i = 0; i < n; i++) {
    const a = rand(a0, a1);
    const sp = rand(s0, s1);
    const isCoin = coins && Math.random() < 0.45;
    parts.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      rot: rand(0, Math.PI * 2),
      vr: rand(-0.3, 0.3),
      size: isCoin ? rand(9, 14) : rand(5, 10),
      color: colors[(Math.random() * colors.length) | 0],
      shape: isCoin ? 'coin' : Math.random() < 0.3 ? 'dot' : 'rect',
      flip: rand(0, Math.PI * 2),
      life: 0,
      max: rand(90, 150),
    });
  }
}

function draw(p) {
  const fade = p.life > p.max * 0.75 ? 1 - (p.life - p.max * 0.75) / (p.max * 0.25) : 1;
  ctx.save();
  ctx.globalAlpha = Math.max(0, fade);
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rot);
  if (p.shape === 'coin') {
    const sx = Math.abs(Math.cos(p.flip)); // fake 3D coin flip
    ctx.scale(Math.max(sx, 0.12), 1);
    ctx.beginPath();
    ctx.arc(0, 0, p.size, 0, Math.PI * 2);
    ctx.fillStyle = '#f59e0b';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, p.size * 0.78, 0, Math.PI * 2);
    ctx.fillStyle = '#fde68a';
    ctx.fill();
    ctx.fillStyle = '#b45309';
    ctx.font = `bold ${Math.round(p.size)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('₹', 0, 1);
  } else if (p.shape === 'dot') {
    ctx.beginPath();
    ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
    ctx.fillStyle = p.color;
    ctx.fill();
  } else {
    ctx.fillStyle = p.color;
    ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.6);
  }
  ctx.restore();
}

function loop() {
  ctx.clearRect(0, 0, W, H);
  parts = parts.filter((p) => p.life < p.max && p.y < H + 40);
  for (const p of parts) {
    p.life++;
    p.vx *= 0.992;
    p.vy = p.vy * 0.992 + 0.34;
    p.x += p.vx;
    p.y += p.vy;
    p.rot += p.vr;
    p.flip += 0.18;
    draw(p);
  }
  if (parts.length) raf = requestAnimationFrame(loop);
  else {
    raf = 0;
    ctx.clearRect(0, 0, W, H);
  }
}

export function burst(kind = 'register') {
  if (typeof document === 'undefined' || reduced()) return;
  const colors = PALETTES[kind];
  if (!colors) return; // e.g. no confetti for quiet events
  ensure();
  const coins = kind === 'fee';
  const cx = W / 2;
  const cy = H * 0.42;

  emit({ x: cx, y: cy, n: coins ? 60 : 90, a0: -Math.PI * 0.95, a1: -Math.PI * 0.05, s0: 6, s1: 15, colors, coins });
  // two side cannons
  setTimeout(() => {
    emit({ x: 0, y: H * 0.9, n: 40, a0: -Math.PI * 0.45, a1: -Math.PI * 0.2, s0: 12, s1: 21, colors, coins });
    emit({ x: W, y: H * 0.9, n: 40, a0: -Math.PI * 0.8, a1: -Math.PI * 0.55, s0: 12, s1: 21, colors, coins });
    if (!raf) raf = requestAnimationFrame(loop);
  }, 140);

  if (!raf) raf = requestAnimationFrame(loop);
}
