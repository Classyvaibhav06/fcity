import React, { useEffect, useRef } from "react";

const COLORS = [
  "#FFD166",
  "#F6BD60",
  "#D4AF37",
  "#E63946",
  "#FFFFFF",
  "#06D6A0",
  "#4CC9F0",
  "#FF70A6",
];

const rand = (min, max) => Math.random() * (max - min) + min;
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

function createBurstParticles(originX, originY, side, width, height) {
  const particles = [];
  const scale = Math.min(1.15, Math.max(0.7, width / 900));

  // Direction: left cannon fires up-right (-72deg to -18deg), right cannon fires up-left (-162deg to -108deg)
  const minAngle = side === "left" ? -Math.PI * 0.44 : -Math.PI * 0.88;
  const maxAngle = side === "left" ? -Math.PI * 0.12 : -Math.PI * 0.56;

  // 1. Confetti pieces (55 per side)
  for (let i = 0; i < 55; i++) {
    const angle = rand(minAngle, maxAngle);
    const speed = rand(12, 29) * scale;
    particles.push({
      kind: "piece",
      shape: pick(["rect", "circle", "triangle"]),
      x: originX,
      y: originY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      gravity: rand(0.24, 0.36),
      drag: rand(0.952, 0.968),
      size: rand(6, 11),
      color: pick(COLORS),
      rotation: rand(0, Math.PI * 2),
      rotationSpeed: rand(-0.22, 0.22),
      tilt: rand(0, Math.PI * 2),
      tiltSpeed: rand(0.08, 0.18),
      wobblePhase: rand(0, Math.PI * 2),
      alpha: 1,
      fadeStart: rand(0.62, 0.8),
      age: 0,
      maxAge: rand(135, 195),
    });
  }

  // 2. Curly ribbon streamers (16 per side)
  for (let i = 0; i < 16; i++) {
    const angle = rand(minAngle, maxAngle);
    const speed = rand(14, 27) * scale;
    particles.push({
      kind: "ribbon",
      x: originX,
      y: originY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      gravity: rand(0.18, 0.28),
      drag: rand(0.948, 0.964),
      color: pick(COLORS),
      lineWidth: rand(2.5, 4),
      length: rand(26, 46),
      curlFreq: rand(0.22, 0.36),
      curlAmp: rand(4, 8),
      phase: rand(0, Math.PI * 2),
      spin: rand(-0.08, 0.08),
      angleOffset: Math.atan2(Math.sin(angle), Math.cos(angle)),
      alpha: 1,
      fadeStart: rand(0.6, 0.78),
      age: 0,
      maxAge: rand(145, 205),
    });
  }

  // 3. Thin string threads (18 per side) - iconic party popper strings
  for (let i = 0; i < 18; i++) {
    const angle = rand(minAngle, maxAngle);
    const speed = rand(13, 30) * scale;
    particles.push({
      kind: "thread",
      x: originX,
      y: originY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      gravity: rand(0.16, 0.26),
      drag: rand(0.945, 0.962),
      color: pick(COLORS),
      lineWidth: rand(1.3, 2.0),
      length: rand(38, 68),
      curlFreq: rand(0.18, 0.32),
      curlAmp: rand(5, 11),
      phase: rand(0, Math.PI * 2),
      spin: rand(-0.06, 0.06),
      angleOffset: angle,
      alpha: 1,
      fadeStart: rand(0.58, 0.78),
      age: 0,
      maxAge: rand(150, 210),
    });
  }

  // Keep viewport height reference handy for early cull if below screen
  particles.viewportHeight = height;
  return particles;
}

/**
 * Dual left & right instant party popper burst with confetti pieces, curly ribbons, and string threads.
 */
export default function PartyPopperConfetti({ triggerKey, onComplete }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const originY = Math.round(height * 0.68);
    const particles = [
      ...createBurstParticles(0, originY, "left", width, height),
      ...createBurstParticles(width, originY, "right", width, height),
    ];

    let rafId = 0;

    const tick = () => {
      ctx.clearRect(0, 0, width, height);
      let aliveCount = 0;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.age += 1;
        const life = p.age / p.maxAge;
        if (life >= 1 || p.y > height + 90) continue;

        aliveCount++;

        // Physics: high initial pop velocity quickly damped by air drag, then gentle drift
        p.vx *= p.drag;
        p.vy = p.vy * p.drag + p.gravity;
        p.x += p.vx + Math.sin(p.age * 0.08 + (p.wobblePhase || p.phase || 0)) * 0.45;
        p.y += p.vy;

        p.alpha = life > p.fadeStart ? Math.max(0, 1 - (life - p.fadeStart) / (1 - p.fadeStart)) : 1;

        ctx.save();
        ctx.globalAlpha = p.alpha;

        if (p.kind === "piece") {
          p.rotation += p.rotationSpeed;
          p.tilt += p.tiltSpeed;
          const scaleY = Math.cos(p.tilt);

          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.scale(1, Math.abs(scaleY) < 0.15 ? 0.15 : scaleY);
          ctx.fillStyle = p.color;

          if (p.shape === "rect") {
            ctx.fillRect(-p.size / 2, -p.size * 0.32, p.size, p.size * 0.64);
          } else if (p.shape === "circle") {
            ctx.beginPath();
            ctx.arc(0, 0, p.size * 0.42, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.beginPath();
            ctx.moveTo(0, -p.size * 0.5);
            ctx.lineTo(p.size * 0.5, p.size * 0.45);
            ctx.lineTo(-p.size * 0.5, p.size * 0.45);
            ctx.closePath();
            ctx.fill();
          }
        } else {
          // Draw wavy ribbon or curly string thread trailing behind its head
          p.phase += 0.16;
          p.angleOffset += p.spin;
          const heading = Math.atan2(p.vy, p.vx);
          const drawAngle = heading * 0.65 + p.angleOffset * 0.35;

          ctx.translate(p.x, p.y);
          ctx.rotate(drawAngle);
          ctx.strokeStyle = p.color;
          ctx.lineWidth = p.lineWidth;
          ctx.lineCap = "round";
          ctx.lineJoin = "round";

          ctx.beginPath();
          const segments = p.kind === "thread" ? 14 : 10;
          const step = p.length / segments;
          for (let s = 0; s <= segments; s++) {
            const dist = -s * step;
            const wave = Math.sin(s * p.curlFreq * Math.PI + p.phase) * p.curlAmp * (s / segments);
            if (s === 0) ctx.moveTo(dist, wave);
            else ctx.lineTo(dist, wave);
          }
          ctx.stroke();
        }

        ctx.restore();
      }

      if (aliveCount > 0) {
        rafId = requestAnimationFrame(tick);
      } else if (onComplete) {
        onComplete();
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [triggerKey, onComplete]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 5,
        pointerEvents: "none",
      }}
    />
  );
}
