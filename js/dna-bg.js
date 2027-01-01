/**
 * EVOLUT — Animação leve em Canvas 2D
 * Renderiza dupla hélice de DNA em azul ciano neon, anéis aromáticos hexagonais
 * dourados e partículas atômicas suaves com baixo consumo de CPU (60fps).
 */

export function initDnaBackground(canvas) {
  if (!canvas) return () => {};

  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let rafId = null;
  let resizeTimer = null;
  let isPaused = document.hidden;

  let particles = [];
  let molecules = [];

  function randomBetween(min, max) {
    return min + Math.random() * (max - min);
  }

  function buildSceneEntities() {
    const isCompact = width < 640;
    const particleCount = isCompact ? 22 : 42;
    const moleculeCount = isCompact ? 3 : 5;

    particles = Array.from({ length: particleCount }, () => {
      const isGold = Math.random() < 0.45;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        vx: randomBetween(-0.18, 0.18),
        vy: randomBetween(-0.22, -0.06),
        radius: randomBetween(1.1, 2.4),
        alpha: randomBetween(0.22, 0.62),
        color: isGold ? '#FFE082' : '#00E5FF',
      };
    });

    molecules = Array.from({ length: moleculeCount }, (_, index) => {
      const baseRadius = isCompact ? randomBetween(24, 38) : randomBetween(30, 52);
      const laneX =
        index % 2 === 0
          ? randomBetween(width * 0.04, width * 0.28)
          : randomBetween(width * 0.72, width * 0.96);

      return {
        x: laneX,
        y: ((index + 0.5) / moleculeCount) * height,
        vx: randomBetween(-0.1, 0.1),
        vy: randomBetween(-0.12, 0.12),
        angle: randomBetween(0, Math.PI * 2),
        spin: randomBetween(-0.0022, 0.0022),
        radius: baseRadius,
        hasSecondRing: index % 2 === 0,
        alpha: isCompact ? 0.16 : 0.24,
      };
    });
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildSceneEntities();

    if (prefersReducedMotion) {
      drawFrame(0);
    }
  }

  function drawHexRing(cx, cy, r, alpha) {
    const points = [];
    for (let i = 0; i < 6; i += 1) {
      const a = (Math.PI / 3) * i;
      points.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
    }

    ctx.beginPath();
    points.forEach((p, idx) => {
      if (idx === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.closePath();
    ctx.strokeStyle = `rgba(245, 176, 65, ${alpha})`;
    ctx.lineWidth = 1.25;
    ctx.stroke();

    // Ligações internas aromáticas sutis
    ctx.beginPath();
    for (let i = 0; i < 6; i += 2) {
      const p1 = points[i];
      const p2 = points[(i + 1) % 6];
      const mx1 = cx + (p1.x - cx) * 0.78;
      const my1 = cy + (p1.y - cy) * 0.78;
      const mx2 = cx + (p2.x - cx) * 0.78;
      const my2 = cy + (p2.y - cy) * 0.78;
      ctx.moveTo(mx1, my1);
      ctx.lineTo(mx2, my2);
    }
    ctx.strokeStyle = `rgba(255, 224, 130, ${alpha * 0.65})`;
    ctx.lineWidth = 1;
    ctx.stroke();

    // Nós atômicos nos vértices
    points.forEach((p, idx) => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, idx % 2 === 0 ? 2.6 : 1.9, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 224, 130, ${Math.min(alpha * 2.1, 0.75)})`;
      ctx.fill();
    });
  }

  function drawDnaHelix(time) {
    const isCompact = width < 640;
    const step = isCompact ? 28 : 30;
    const amplitude = isCompact ? 34 : 58;
    const baseCenterX = isCompact ? width * 0.84 : width * 0.88;
    const tilt = isCompact ? -0.08 : -0.14;
    const frequency = 0.014;
    const phase = time * 0.0011;

    const strandA = [];
    const strandB = [];

    for (let y = -40; y <= height + 40; y += step) {
      const wave = y * frequency + phase;
      const driftX = (y - height * 0.5) * tilt;
      const sinVal = Math.sin(wave);
      const cosVal = Math.cos(wave);

      strandA.push({
        x: baseCenterX + driftX + sinVal * amplitude,
        y,
        z: cosVal,
      });

      strandB.push({
        x: baseCenterX + driftX - sinVal * amplitude,
        y,
        z: -cosVal,
      });
    }

    // Degraus (pares de bases)
    for (let i = 0; i < strandA.length; i += 1) {
      const a = strandA[i];
      const b = strandB[i];
      const depthAlpha = 0.06 + ((a.z + 1) * 0.5) * 0.14;

      const rungGrad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
      rungGrad.addColorStop(0, `rgba(0, 229, 255, ${depthAlpha})`);
      rungGrad.addColorStop(0.5, `rgba(0, 168, 255, ${depthAlpha * 0.7})`);
      rungGrad.addColorStop(1, `rgba(245, 176, 65, ${depthAlpha * 0.9})`);

      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.strokeStyle = rungGrad;
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }

    // Cadeia 1 (azul ciano neon)
    ctx.beginPath();
    strandA.forEach((p, idx) => {
      if (idx === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.strokeStyle = 'rgba(0, 229, 255, 0.24)';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Cadeia 2 (azul elétrico)
    ctx.beginPath();
    strandB.forEach((p, idx) => {
      if (idx === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.strokeStyle = 'rgba(0, 102, 255, 0.26)';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Nós luminosos ao longo das cadeias
    for (let i = 0; i < strandA.length; i += 2) {
      const a = strandA[i];
      const b = strandB[i];
      const radiusA = 1.8 + ((a.z + 1) * 0.5) * 1.4;
      const radiusB = 1.8 + ((b.z + 1) * 0.5) * 1.4;

      ctx.beginPath();
      ctx.arc(a.x, a.y, radiusA, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(0, 229, 255, ${0.22 + ((a.z + 1) * 0.5) * 0.3})`;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(b.x, b.y, radiusB, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 224, 130, ${0.14 + ((b.z + 1) * 0.5) * 0.24})`;
      ctx.fill();
    }
  }

  function updateEntities() {
    particles.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;

      if (p.y < -10) {
        p.y = height + 10;
        p.x = Math.random() * width;
      }
      if (p.x < -10) p.x = width + 10;
      if (p.x > width + 10) p.x = -10;
    });

    molecules.forEach((m) => {
      m.x += m.vx;
      m.y += m.vy;
      m.angle += m.spin;

      if (m.x < -80) m.x = width + 80;
      if (m.x > width + 80) m.x = -80;
      if (m.y < -80) m.y = height + 80;
      if (m.y > height + 80) m.y = -80;
    });
  }

  function drawFrame(time) {
    ctx.clearRect(0, 0, width, height);

    // 1. Dupla hélice de DNA
    drawDnaHelix(time);

    // 2. Estruturas moleculares hexagonais douradas
    molecules.forEach((m) => {
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(m.angle);
      drawHexRing(0, 0, m.radius, m.alpha);
      if (m.hasSecondRing) {
        drawHexRing(m.radius * 1.5, m.radius * 0.86, m.radius * 0.92, m.alpha * 0.85);
      }
      ctx.restore();
    });

    // 3. Partículas atômicas flutuantes
    particles.forEach((p) => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  function loop(time) {
    if (isPaused || prefersReducedMotion) return;
    updateEntities();
    drawFrame(time);
    rafId = window.requestAnimationFrame(loop);
  }

  function handleResize() {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(resize, 120);
  }

  function handleVisibilityChange() {
    isPaused = document.hidden;
    if (isPaused && rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    } else if (!isPaused && !prefersReducedMotion && rafId === null) {
      rafId = window.requestAnimationFrame(loop);
    }
  }

  resize();
  if (!prefersReducedMotion) {
    rafId = window.requestAnimationFrame(loop);
  }

  window.addEventListener('resize', handleResize);
  document.addEventListener('visibilitychange', handleVisibilityChange);

  return () => {
    if (rafId !== null) window.cancelAnimationFrame(rafId);
    window.clearTimeout(resizeTimer);
    window.removeEventListener('resize', handleResize);
    document.removeEventListener('visibilitychange', handleVisibilityChange);
  };
}
