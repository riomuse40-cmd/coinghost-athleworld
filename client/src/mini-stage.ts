// Shared stage dressing for the eleven published plaza
// games (2026-12-21 visual pass): one controlled finish
// layer so every game reads as a lit stage instead of
// flat shapes on a flat field — a soft top light, a
// vignette that deepens the corners, a ground shadow
// band, a double inner frame with corner diamonds in
// the game's accent colour, and drifting star dust.
// Pure canvas paths, no images. パフォーマンス draws
// nothing at all (flat shapes, big text, white field);
// 軽量 draws only the frame and the ground band (two
// cheap fills, no gradient, no dust) so light settings
// stay light. きれいMAX resolution is untouched: this
// layer only paints inside the existing canvas.

const vignetteCache = new WeakMap<
  CanvasRenderingContext2D,
  { w: number; h: number; grad: CanvasGradient }
>();

function vignette(
  ctx: CanvasRenderingContext2D, w: number, h: number,
): CanvasGradient {
  const hit = vignetteCache.get(ctx);
  if (hit && hit.w === w && hit.h === h) return hit.grad;
  const grad = ctx.createRadialGradient(
    w / 2, h * 0.42, Math.min(w, h) * 0.34,
    w / 2, h * 0.5, Math.max(w, h) * 0.78,
  );
  grad.addColorStop(0, "rgba(0,0,0,0)");
  grad.addColorStop(0.72, "rgba(4,8,20,0.10)");
  grad.addColorStop(1, "rgba(4,8,20,0.34)");
  vignetteCache.set(ctx, { w, h, grad });
  return grad;
}

// Finish pass, called at the very end of each game's
// draw (after entities, particles and popups). Accent
// is the game's own colour so the frame belongs to the
// stage; nowMs drives the slow dust drift.
export function stageFinish(
  ctx: CanvasRenderingContext2D,
  w: number, h: number,
  perf: boolean, light: boolean,
  accent: string, nowMs: number,
): void {
  if (perf) return;
  ctx.save();
  if (!light) {
    // top light: a soft beam widening from the top edge
    const beam = ctx.createLinearGradient(0, 0, 0, h * 0.62);
    beam.addColorStop(0, "rgba(255,248,225,0.13)");
    beam.addColorStop(1, "rgba(255,248,225,0)");
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(w * 0.30, 0);
    ctx.lineTo(w * 0.70, 0);
    ctx.lineTo(w * 0.94, h * 0.62);
    ctx.lineTo(w * 0.06, h * 0.62);
    ctx.closePath();
    ctx.fill();
    // star dust drifting slowly upward, deterministic
    ctx.fillStyle = "rgba(255,248,225,0.5)";
    for (let i = 0; i < 26; i++) {
      const x = (i * 173 + 41) % w;
      const y = h - ((i * 97 + nowMs * 0.008 * (1 + (i % 3))) % h);
      ctx.globalAlpha = 0.16 + (i % 4) * 0.09;
      ctx.beginPath();
      ctx.arc(x, y, i % 6 === 0 ? 2.1 : 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // vignette deepens the corners
    ctx.fillStyle = vignette(ctx, w, h);
    ctx.fillRect(0, 0, w, h);
  }
  // ground shadow band along the bottom edge
  ctx.fillStyle = light ? "rgba(4,8,20,0.10)" : "rgba(4,8,20,0.20)";
  ctx.fillRect(0, h - 10, w, 10);
  ctx.fillStyle = light ? "rgba(4,8,20,0.05)" : "rgba(4,8,20,0.10)";
  ctx.fillRect(0, h - 22, w, 12);
  // double inner frame in the stage accent
  ctx.strokeStyle = accent;
  ctx.globalAlpha = light ? 0.35 : 0.55;
  ctx.lineWidth = 3;
  ctx.strokeRect(3, 3, w - 6, h - 6);
  ctx.globalAlpha = light ? 0.18 : 0.28;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(9, 9, w - 18, h - 18);
  ctx.globalAlpha = 1;
  if (!light) {
    // corner diamonds
    ctx.fillStyle = accent;
    for (const [cx, cy] of [[3, 3], [w - 3, 3], [3, h - 3], [w - 3, h - 3]] as const) {
      ctx.beginPath();
      ctx.moveTo(cx, cy - 7);
      ctx.lineTo(cx + 7, cy);
      ctx.lineTo(cx, cy + 7);
      ctx.lineTo(cx - 7, cy);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

// Soft contact shadow under a body, so fighters, balls
// and mallets sit on the stage instead of floating.
export function stageShadow(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, rx: number,
  perf: boolean,
): void {
  if (perf) return;
  ctx.save();
  ctx.fillStyle = "rgba(4,8,20,0.28)";
  ctx.beginPath();
  ctx.ellipse(x, y, rx, Math.max(3, rx * 0.24), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(4,8,20,0.16)";
  ctx.beginPath();
  ctx.ellipse(x, y, rx * 1.45, Math.max(4, rx * 0.34), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Hit / success ring: an expanding ring with eight
// sparks, age01 from 0 (just landed) to 1 (gone).
// Deterministic angles, no allocation per spark.
export function stageHitRing(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, age01: number,
  color: string, perf: boolean,
): void {
  if (perf || age01 < 0 || age01 >= 1) return;
  const r = 10 + age01 * 44;
  ctx.save();
  ctx.globalAlpha = (1 - age01) * 0.9;
  ctx.strokeStyle = color;
  ctx.lineWidth = 3.5 - age01 * 2;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 2.5;
  ctx.lineCap = "round";
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.4;
    const r0 = r + 4;
    const r1 = r + 4 + (1 - age01) * 13;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0);
    ctx.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1);
    ctx.stroke();
  }
  ctx.restore();
}
