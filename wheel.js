// --- CANVAS RENDERING & CONFETTI ENGINE (60FPS) ---
const canvas = document.getElementById('wheelCanvas');
const ctx = canvas.getContext('2d');
let particles = [];

let wheelScale = 1; // ปรับขนาดตัวอักษรตามขนาดวงล้อ (มือถือ/แท็บเล็ต/จอใหญ่)
const THEME_GLOW = { neon: '#38bdf8', vinyl: '#f59e0b', radar: '#10b981' };

function setupCanvasResize() {
  const wrapper = document.getElementById('canvasWrapper');
  const resize = () => {
    const rect = wrapper.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return;
    const dpr = window.devicePixelRatio || 1;
    const w = Math.round(rect.width * dpr);
    const h = Math.round(rect.height * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener('resize', resize);
  // จับการเปลี่ยนขนาดจริงของกรอบ (Tailwind CDN โหลดช้า / โหมดเวที / หมุนจอมือถือ)
  if (window.ResizeObserver) new ResizeObserver(resize).observe(wrapper);
}

// hl = { slice, glow (0..1), color } — ไฮไลต์ช่องที่เข็มชี้ตอนใกล้หยุด
function drawWheelLayer(slices, radius, innerHoleRadius, rotationAngle, isInnerLayer = false, hl = null) {
  if (!slices || slices.length === 0) return;

  ctx.save();
  ctx.rotate(rotationAngle);

  slices.forEach((slice) => {
    // Draw Slice Wedge
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, radius, slice.startAngle, slice.endAngle);
    ctx.closePath();
    ctx.fillStyle = slice.color;
    ctx.fill();

    // Slice Divider Line
    ctx.lineWidth = state.theme === 'radar' ? 1.5 : 2;
    ctx.strokeStyle = state.theme === 'radar' ? 'rgba(16, 185, 129, 0.65)' : 'rgba(15, 23, 42, 0.55)';
    ctx.stroke();

    // Vinyl Groove Texture Overlay
    if (state.theme === 'vinyl') {
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.85, slice.startAngle, slice.endAngle);
      ctx.strokeStyle = 'rgba(0,0,0,0.18)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Draw Label Text (ปรับขนาดตามพื้นที่จริง ไม่ให้ล้นขอบ/ทับกัน)
    const midAngle = slice.startAngle + slice.arcAngle / 2;
    const textRadius = isInnerLayer ? radius * 0.72 : (state.layerMode === 'dual' ? radius * 0.77 : radius * 0.64);
    const availLen = isInnerLayer
      ? radius * 0.5
      : (state.layerMode === 'dual' ? radius * 0.46 - 24 : radius * 0.72 - 28);
    const arcLen = slice.arcAngle * textRadius;
    const baseFont = (isInnerLayer ? 12 : (slices.length > 16 ? 11 : 15)) * wheelScale;
    let fontSize = Math.min(baseFont, arcLen * 0.7);

    if (fontSize >= 7 && availLen > 20) {
      ctx.save();
      ctx.rotate(midAngle);
      ctx.translate(textRadius, 0);

      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = 'rgba(0,0,0,0.75)';
      ctx.shadowBlur = 4;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const minFont = Math.max(7, (isInnerLayer ? 8 : 9) * Math.min(1, wheelScale));
      let text = slice.label;
      ctx.font = `700 ${fontSize}px 'Anuphan', sans-serif`;
      while (fontSize > minFont && ctx.measureText(text).width > availLen) {
        fontSize -= 1;
        ctx.font = `700 ${fontSize}px 'Anuphan', sans-serif`;
      }
      if (ctx.measureText(text).width > availLen) {
        let t = text;
        while (t.length > 1 && ctx.measureText(t + '…').width > availLen) t = t.slice(0, -1);
        text = t + '…';
      }
      ctx.fillText(text, 0, 0);
      ctx.restore();
    }

    // Outer Rim Peg Dot
    ctx.save();
    ctx.rotate(slice.startAngle);
    ctx.beginPath();
    ctx.arc(radius - 6, 0, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();
  });

  // Near-stop glow: ช่องที่เข็มชี้เรืองแสง/กระพริบเบาๆ (วาดทีหลังสุดเพื่อไม่ให้ช่องข้างๆ ทับ)
  if (hl && hl.slice && hl.glow > 0.02) {
    const s = hl.slice;
    const pulse = 0.65 + 0.35 * Math.sin(performance.now() / 90);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, radius, s.startAngle, s.endAngle);
    ctx.closePath();
    ctx.fillStyle = `rgba(255,255,255,${0.18 * hl.glow * pulse})`;
    ctx.fill();
    ctx.shadowColor = hl.color;
    ctx.shadowBlur = 8 + 26 * hl.glow * pulse;
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = hl.color;
    ctx.stroke();
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

function drawStage(width, height) {
  ctx.clearRect(0, 0, width, height);
  const cx = width / 2;
  const cy = height / 2;
  const maxRadius = Math.min(cx, cy) - Math.max(14, Math.min(24, Math.min(cx, cy) * 0.1));
  wheelScale = Math.max(0.65, Math.min(1.35, maxRadius / 236));

  ctx.save();
  ctx.translate(cx, cy);

  // Outer Decorative Bezel Ring
  ctx.beginPath();
  ctx.arc(0, 0, maxRadius + 8, 0, Math.PI * 2);
  ctx.fillStyle = state.theme === 'vinyl' ? '#291a12' : (state.theme === 'radar' ? '#042f2e' : '#0f172a');
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = THEME_GLOW[state.theme] || '#38bdf8';
  ctx.stroke();

  const glow = physics.glow || 0;

  // 1. Draw Outer Wheel
  drawWheelLayer(outerSlices, maxRadius, 0, physics.outerAngle, false, {
    slice: glow > 0.02 ? getSliceAtPointer(outerSlices, physics.outerAngle) : null,
    glow,
    color: THEME_GLOW[state.theme] || '#38bdf8'
  });

  // 2. If Dual Mode, Draw Concentric Inner Wheel
  if (state.layerMode === 'dual') {
    const innerRadius = maxRadius * 0.54;

    // Divider Ring between Outer and Inner
    ctx.beginPath();
    ctx.arc(0, 0, innerRadius + 4, 0, Math.PI * 2);
    ctx.fillStyle = '#090d16';
    ctx.fill();

    drawWheelLayer(innerSlices, innerRadius, 0, physics.innerAngle, true, {
      slice: glow > 0.02 ? getSliceAtPointer(innerSlices, physics.innerAngle) : null,
      glow,
      color: '#fbbf24'
    });

    // Inner Wheel Mini Pointer Triangle at Top of Inner Ring
    ctx.save();
    ctx.translate(0, -innerRadius - 2);
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.lineTo(-8, -4);
    ctx.lineTo(8, -4);
    ctx.closePath();
    ctx.fillStyle = '#fbbf24';
    ctx.fill();
    ctx.restore();
  }

  // Radar Grid Overlay if Radar Theme
  if (state.theme === 'radar') {
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.25)';
    ctx.lineWidth = 1;
    [0.33, 0.66, 1].forEach(ratio => {
      ctx.beginPath();
      ctx.arc(0, 0, maxRadius * ratio, 0, Math.PI * 2);
      ctx.stroke();
    });
  }

  // 3. Draw Top Spring-Loaded Physical Pointer Needle
  ctx.save();
  ctx.translate(0, -maxRadius - 12);
  ctx.rotate(physics.flapperAngle);

  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.moveTo(0, 26);
  ctx.lineTo(-14, -4);
  ctx.lineTo(14, -4);
  ctx.closePath();
  ctx.fillStyle = '#f43f5e';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  ctx.restore();

  ctx.restore();

  // 4. Render Confetti Particles
  updateAndDrawConfetti(width, height);
}

function spawnConfetti() {
  const colors = ['#38bdf8', '#f43f5e', '#fbbf24', '#10b981', '#a855f7', '#ffffff'];
  for (let i = 0; i < 85; i++) {
    particles.push({
      x: canvas.clientWidth / 2,
      y: canvas.clientHeight / 2,
      vx: (Math.random() - 0.5) * 14,
      vy: (Math.random() - 0.7) * 15,
      size: 4 + Math.random() * 5,
      color: colors[Math.floor(Math.random() * colors.length)],
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.25,
      life: 1.0
    });
  }
}

function updateAndDrawConfetti(w, h) {
  // ปรับตามเวลาจริง เพื่อให้จอ 120/144Hz ไม่เร็วกว่าจอ 60Hz
  const s = physics.frameScale || 1;
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * s;
    p.y += p.vy * s;
    p.vy += 0.35 * s; // gravity
    p.rot += p.vRot * s;
    p.life -= 0.014 * s;

    if (p.life <= 0 || p.y > h + 20) {
      particles.splice(i, 1);
      continue;
    }

    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.color;
    ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
    ctx.restore();
  }
}
