/**
 * Procedural cached thumbnail generator for Military Armory weapons, gear, missiles,
 * defense systems, and expandable base facilities.
 */

const militaryThumbCache = new Map<string, string>();

function makeThumbCanvas(): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 160;
  return [canvas, canvas.getContext('2d')!];
}

function drawTacticalBackdrop(ctx: CanvasRenderingContext2D, accentHex: string): void {
  const grad = ctx.createRadialGradient(80, 74, 12, 80, 80, 96);
  grad.addColorStop(0, `${accentHex}44`);
  grad.addColorStop(0.65, '#0f172a');
  grad.addColorStop(1, '#050811');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 160, 160);

  // Subtle tactical grid lines
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
  ctx.lineWidth = 1;
  for (let p = 20; p < 160; p += 20) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 160);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(160, p);
    ctx.stroke();
  }

  ctx.strokeStyle = `${accentHex}66`;
  ctx.lineWidth = 2;
  ctx.strokeRect(5, 5, 150, 150);
}

function drawWeaponIllustration(ctx: CanvasRenderingContext2D, id: string, accent: string): void {
  ctx.save();
  ctx.translate(80, 82);
  ctx.rotate(-0.34);

  // Rifle receiver
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(-52, -11, 86, 18);
  // Barrel
  ctx.fillStyle = '#475569';
  ctx.fillRect(34, -7, 30, 7);
  // Energy coil / rail accent
  ctx.fillStyle = accent;
  if (id === 'plasma-lance') {
    ctx.fillRect(-10, -14, 52, 5);
    ctx.beginPath();
    ctx.moveTo(64, -4);
    ctx.lineTo(80, -4);
    ctx.lineTo(64, 3);
    ctx.closePath();
    ctx.fill();
  } else if (id === 'heavy-railgun') {
    ctx.fillRect(10, -12, 48, 3);
    ctx.fillRect(10, 2, 48, 3);
  } else if (id === 'pulse-rifle') {
    ctx.fillRect(-4, -9, 36, 4);
  } else {
    ctx.fillRect(-20, -9, 18, 4);
  }
  // Stock & grip & magazine
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-66, -7, 16, 16);
  ctx.fillRect(-26, 7, 11, 20);
  ctx.fillRect(4, 7, 13, 22);
  // Scope
  ctx.fillStyle = '#334155';
  ctx.fillRect(-18, -21, 28, 8);
  ctx.fillStyle = accent;
  ctx.fillRect(-14, -19, 6, 4);

  ctx.restore();
}

function drawGearIllustration(ctx: CanvasRenderingContext2D, id: string, accent: string): void {
  // Armored chest rig / helmet silhouette
  ctx.fillStyle = id === 'titan-exo' ? '#334155' : '#1e293b';
  ctx.beginPath();
  ctx.moveTo(48, 46);
  ctx.lineTo(112, 46);
  ctx.lineTo(124, 74);
  ctx.lineTo(110, 128);
  ctx.lineTo(50, 128);
  ctx.lineTo(36, 74);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Tactical plates
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(54, 58, 52, 26);
  ctx.fillRect(56, 90, 22, 28);
  ctx.fillRect(82, 90, 22, 28);

  // Core reactor / chest badge
  ctx.fillStyle = accent;
  if (id === 'titan-exo') {
    ctx.beginPath();
    ctx.arc(80, 71, 9, 0, Math.PI * 2);
    ctx.fill();
    // Shoulder pauldrons
    ctx.fillRect(30, 50, 16, 20);
    ctx.fillRect(114, 50, 16, 20);
  } else {
    ctx.fillRect(68, 67, 24, 6);
  }

  // Helmet top badge
  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.arc(80, 34, 15, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = accent;
  ctx.fillRect(69, 30, 22, 5);
}

function drawMissileIllustration(ctx: CanvasRenderingContext2D, id: string, accent: string): void {
  const count = id === 'plasma-swarm' ? 3 : 1;
  for (let i = 0; i < count; i++) {
    ctx.save();
    const ox = count === 3 ? (i - 1) * 26 : 0;
    const oy = count === 3 ? Math.abs(i - 1) * 8 : 0;
    ctx.translate(80 + ox, 84 + oy);
    ctx.rotate(-0.55);

    // Thrust flame
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(-42, -7);
    ctx.lineTo(-64, 0);
    ctx.lineTo(-42, 7);
    ctx.closePath();
    ctx.fill();

    // Fins
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(-36, -9);
    ctx.lineTo(-46, -20);
    ctx.lineTo(-24, -9);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-36, 9);
    ctx.lineTo(-46, 20);
    ctx.lineTo(-24, 9);
    ctx.closePath();
    ctx.fill();

    // Missile fuselage
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(-38, -9, 64, 18);
    ctx.fillStyle = accent;
    ctx.fillRect(-10, -9, 12, 18);

    // Nose cone
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(26, -10);
    ctx.lineTo(54, 0);
    ctx.lineTo(26, 10);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }
}

function drawDefenseIllustration(ctx: CanvasRenderingContext2D, id: string, accent: string): void {
  if (id === 'aegis-shield-grid') {
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(80, 32);
    ctx.lineTo(122, 48);
    ctx.quadraticCurveTo(120, 102, 80, 130);
    ctx.quadraticCurveTo(40, 102, 38, 48);
    ctx.closePath();
    ctx.fillStyle = `${accent}33`;
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(80, 78, 18, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    // Turret / SAM pedestal
    ctx.fillStyle = '#334155';
    ctx.fillRect(46, 104, 68, 22);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(54, 68, 52, 38);
    ctx.fillStyle = accent;
    ctx.fillRect(62, 76, 36, 8);
    // Twin barrels / launch tubes
    ctx.fillStyle = '#64748b';
    ctx.save();
    ctx.translate(84, 68);
    ctx.rotate(-0.45);
    ctx.fillRect(-6, -18, 46, 10);
    ctx.fillRect(-6, -2, 46, 10);
    ctx.restore();
  }
}

function drawFacilityIllustration(ctx: CanvasRenderingContext2D, id: string, accent: string): void {
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(34, 92, 92, 36);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(34, 92, 92, 36);

  if (id === 'radar-array') {
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(80, 62, 26, Math.PI * 0.95, Math.PI * 1.95);
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.fillRect(77, 62, 6, 30);
  } else if (id === 'field-hospital') {
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(72, 46, 16, 38);
    ctx.fillRect(61, 57, 38, 16);
  } else if (id === 'drone-helipad') {
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(80, 72, 28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(68, 56, 6, 32);
    ctx.fillRect(86, 56, 6, 32);
    ctx.fillRect(68, 69, 24, 6);
  } else if (id === 'bunker-shelter') {
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.arc(80, 92, 36, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.fillRect(68, 72, 24, 20);
  } else {
    // Munitions workshop gears / anvil
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(80, 64, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(80, 64, 8, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function getMilitaryItemThumbnail(
  kind: 'weapon' | 'gear' | 'missile' | 'defense' | 'facility',
  id: string,
): string {
  const key = `${kind}:${id}`;
  const existing = militaryThumbCache.get(key);
  if (existing) return existing;

  const accentById: Record<string, string> = {
    'carbine-mk1': '#94a3b8',
    'pulse-rifle': '#38bdf8',
    'heavy-railgun': '#f59e0b',
    'plasma-lance': '#f43f5e',
    'kevlar-vest': '#94a3b8',
    'tactical-rig': '#0ea5e9',
    'titan-exo': '#f59e0b',
    'viper-tac': '#f97316',
    'bunker-buster': '#ef4444',
    'iron-interceptor': '#38bdf8',
    'plasma-swarm': '#e879f9',
    'astral-orbital': '#facc15',
    'auto-turret-mk1': '#38bdf8',
    'sam-interceptor': '#22d3ee',
    'aegis-shield-grid': '#10b981',
    'radar-array': '#38bdf8',
    'field-hospital': '#f43f5e',
    'munitions-workshop': '#f59e0b',
    'drone-helipad': '#22d3ee',
    'bunker-shelter': '#10b981',
  };
  const accent = accentById[id] ?? '#38bdf8';
  const [canvas, ctx] = makeThumbCanvas();
  drawTacticalBackdrop(ctx, accent);

  if (kind === 'weapon') drawWeaponIllustration(ctx, id, accent);
  else if (kind === 'gear') drawGearIllustration(ctx, id, accent);
  else if (kind === 'missile') drawMissileIllustration(ctx, id, accent);
  else if (kind === 'defense') drawDefenseIllustration(ctx, id, accent);
  else drawFacilityIllustration(ctx, id, accent);

  const url = canvas.toDataURL('image/png');
  militaryThumbCache.set(key, url);
  return url;
}
