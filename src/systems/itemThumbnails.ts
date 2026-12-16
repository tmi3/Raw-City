/**
 * Procedural high-detail item image generator.
 * Produces cached PNG data URLs so Inventory cards, Shop shelves, Item Details,
 * and Collection/Purchase Notifications share the exact same visual illustration.
 */
const cache = new Map<string, string>();

function makeCtx(): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 160;
  return [c, c.getContext('2d')!];
}

function drawBackdrop(ctx: CanvasRenderingContext2D, accent: string): void {
  const bg = ctx.createRadialGradient(80, 68, 10, 80, 80, 92);
  bg.addColorStop(0, accent);
  bg.addColorStop(1, '#14110e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 160, 160);

  ctx.strokeStyle = 'rgba(245, 240, 232, 0.08)';
  ctx.lineWidth = 2;
  ctx.strokeRect(4, 4, 152, 152);
}

function drawHoodie(
  ctx: CanvasRenderingContext2D,
  mainColor: string,
  trimColor: string,
  quilted: boolean,
): void {
  ctx.fillStyle = trimColor;
  ctx.beginPath();
  ctx.ellipse(80, 38, 28, 22, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = mainColor;
  ctx.beginPath();
  ctx.moveTo(46, 50);
  ctx.lineTo(22, 102);
  ctx.lineTo(36, 110);
  ctx.lineTo(54, 72);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(114, 50);
  ctx.lineTo(138, 102);
  ctx.lineTo(124, 110);
  ctx.lineTo(106, 72);
  ctx.closePath();
  ctx.fill();

  const grad = ctx.createLinearGradient(44, 42, 116, 128);
  grad.addColorStop(0, mainColor);
  grad.addColorStop(0.55, mainColor);
  grad.addColorStop(1, '#0d0e10');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(46, 48);
  ctx.quadraticCurveTo(80, 38, 114, 48);
  ctx.lineTo(110, 126);
  ctx.lineTo(50, 126);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = quilted ? 'rgba(212, 163, 89, 0.35)' : 'rgba(255, 255, 255, 0.09)';
  ctx.lineWidth = 1.5;
  for (let y = 66; y <= 106; y += 16) {
    ctx.beginPath();
    ctx.moveTo(54, y);
    ctx.quadraticCurveTo(80, y + 5, 106, y);
    ctx.stroke();
  }

  ctx.fillStyle = trimColor;
  ctx.fillRect(50, 118, 60, 10);
  ctx.fillRect(21, 102, 15, 8);
  ctx.fillRect(124, 102, 15, 8);

  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.moveTo(60, 96);
  ctx.lineTo(100, 96);
  ctx.lineTo(103, 114);
  ctx.lineTo(57, 114);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#d4cbbd';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(73, 52);
  ctx.lineTo(71, 76);
  ctx.moveTo(87, 52);
  ctx.lineTo(89, 76);
  ctx.stroke();
}

function drawGuardianHoodie(ctx: CanvasRenderingContext2D): void {
  drawHoodie(ctx, '#12151d', '#0b0d12', false);

  // Subtle cyan aura behind shoulders
  const aura = ctx.createRadialGradient(80, 66, 8, 80, 66, 56);
  aura.addColorStop(0, 'rgba(46, 232, 255, 0.25)');
  aura.addColorStop(1, 'rgba(46, 232, 255, 0)');
  ctx.fillStyle = aura;
  ctx.fillRect(16, 20, 128, 115);

  // Glowing cyan shoulder & sleeve trim lines
  ctx.strokeStyle = '#3de8ff';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(47, 50);
  ctx.lineTo(25, 99);
  ctx.moveTo(113, 50);
  ctx.lineTo(135, 99);
  ctx.moveTo(50, 117);
  ctx.lineTo(110, 117);
  ctx.stroke();

  // Silver collar clasp & zipper
  ctx.strokeStyle = '#b4c5d8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(80, 50);
  ctx.lineTo(80, 117);
  ctx.stroke();

  // Glowing Guardian sigil
  ctx.strokeStyle = '#5ef2ff';
  ctx.fillStyle = 'rgba(61, 232, 255, 0.28)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(80, 63);
  ctx.lineTo(90, 74);
  ctx.lineTo(80, 90);
  ctx.lineTo(70, 74);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawGuardianHunterHoodie(ctx: CanvasRenderingContext2D): void {
  drawHoodie(ctx, '#0f121a', '#090b10', false);

  // Electric blue aura
  const aura = ctx.createRadialGradient(80, 68, 8, 80, 68, 58);
  aura.addColorStop(0, 'rgba(56, 178, 255, 0.34)');
  aura.addColorStop(1, 'rgba(43, 130, 246, 0)');
  ctx.fillStyle = aura;
  ctx.fillRect(14, 18, 132, 118);

  // Bright blue energy shoulder, sleeve & hem lines
  ctx.strokeStyle = '#4ec4ff';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(47, 50);
  ctx.lineTo(25, 99);
  ctx.moveTo(113, 50);
  ctx.lineTo(135, 99);
  ctx.moveTo(50, 117);
  ctx.lineTo(110, 117);
  ctx.moveTo(54, 56);
  ctx.lineTo(80, 68);
  ctx.lineTo(106, 56);
  ctx.stroke();

  // Silver zipper & collar clasps
  ctx.strokeStyle = '#d4e0ee';
  ctx.lineWidth = 2.3;
  ctx.beginPath();
  ctx.moveTo(80, 50);
  ctx.lineTo(80, 117);
  ctx.stroke();

  ctx.fillStyle = '#d4e0ee';
  ctx.fillRect(67, 50, 7, 4);
  ctx.fillRect(86, 50, 7, 4);

  // Glowing Guardian symbol
  ctx.strokeStyle = '#7cd8ff';
  ctx.fillStyle = 'rgba(53, 168, 255, 0.32)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(80, 78, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#8ee4ff';
  ctx.beginPath();
  ctx.moveTo(80, 69);
  ctx.lineTo(86, 78);
  ctx.lineTo(80, 87);
  ctx.lineTo(74, 78);
  ctx.closePath();
  ctx.fill();

  // Subtle electric lightning spark accents
  ctx.strokeStyle = '#9be8ff';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(30, 54);
  ctx.lineTo(36, 61);
  ctx.lineTo(31, 66);
  ctx.lineTo(38, 74);
  ctx.moveTo(130, 54);
  ctx.lineTo(124, 61);
  ctx.lineTo(129, 66);
  ctx.lineTo(122, 74);
  ctx.stroke();
}

function drawGuardianSlayerSword(ctx: CanvasRenderingContext2D): void {
  const aura = ctx.createRadialGradient(80, 72, 6, 80, 72, 62);
  aura.addColorStop(0, 'rgba(62, 184, 255, 0.4)');
  aura.addColorStop(1, 'rgba(43, 138, 255, 0)');
  ctx.fillStyle = aura;
  ctx.fillRect(8, 8, 144, 144);

  drawSword(ctx, '#47b8ff', '#101520', '#d0dceb', false);

  // Overlay luminous blue energy blade core & edge glow along 45deg blade axis
  ctx.save();
  ctx.translate(80, 80);
  ctx.rotate(Math.PI * 0.25);

  ctx.strokeStyle = '#7ce0ff';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(0, 10);
  ctx.lineTo(0, -56);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(72, 196, 255, 0.75)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-6, 8);
  ctx.lineTo(-4, -42);
  ctx.lineTo(0, -58);
  ctx.lineTo(4, -42);
  ctx.lineTo(6, 8);
  ctx.stroke();

  ctx.fillStyle = '#7ce0ff';
  ctx.beginPath();
  ctx.arc(0, 17.5, 4.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawProHoodie(ctx: CanvasRenderingContext2D): void {
  drawHoodie(ctx, '#161114', '#2c140e', false);

  const aura = ctx.createRadialGradient(80, 72, 10, 80, 72, 60);
  aura.addColorStop(0, 'rgba(255, 115, 29, 0.38)');
  aura.addColorStop(0.6, 'rgba(255, 58, 12, 0.16)');
  aura.addColorStop(1, 'rgba(255, 46, 0, 0)');
  ctx.fillStyle = aura;
  ctx.fillRect(10, 14, 140, 130);

  ctx.strokeStyle = '#ff7b29';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(47, 50);
  ctx.lineTo(25, 99);
  ctx.moveTo(113, 50);
  ctx.lineTo(135, 99);
  ctx.moveTo(50, 117);
  ctx.lineTo(110, 117);
  ctx.stroke();

  ctx.strokeStyle = '#ffbe55';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(80, 50);
  ctx.lineTo(80, 117);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 102, 24, 0.36)';
  ctx.strokeStyle = '#ffb84d';
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.moveTo(80, 62);
  ctx.lineTo(90, 75);
  ctx.lineTo(80, 91);
  ctx.lineTo(70, 75);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawBrooksSword(ctx: CanvasRenderingContext2D): void {
  const aura = ctx.createRadialGradient(80, 72, 6, 80, 72, 64);
  aura.addColorStop(0, 'rgba(255, 120, 24, 0.48)');
  aura.addColorStop(0.6, 'rgba(255, 42, 0, 0.22)');
  aura.addColorStop(1, 'rgba(255, 30, 0, 0)');
  ctx.fillStyle = aura;
  ctx.fillRect(6, 6, 148, 148);

  drawSword(ctx, '#ff7729', '#241312', '#d46b27', false);

  ctx.save();
  ctx.translate(80, 80);
  ctx.rotate(Math.PI * 0.25);

  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 10);
  ctx.lineTo(0, -56);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 92, 16, 0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-7, 8);
  ctx.quadraticCurveTo(-11, -18, -5, -42);
  ctx.lineTo(0, -61);
  ctx.lineTo(5, -42);
  ctx.quadraticCurveTo(11, -18, 7, 8);
  ctx.stroke();

  ctx.fillStyle = '#ff9a2e';
  for (const [ex, ey] of [
    [-11, -12],
    [12, -26],
    [-9, -38],
    [9, -48],
  ]) {
    ctx.beginPath();
    ctx.arc(ex, ey, 2.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawGuardianCrown(ctx: CanvasRenderingContext2D): void {
  // Subtle azure aura
  const aura = ctx.createRadialGradient(80, 82, 8, 80, 82, 62);
  aura.addColorStop(0, 'rgba(46, 232, 255, 0.32)');
  aura.addColorStop(1, 'rgba(46, 232, 255, 0)');
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, 160, 160);

  // Crown base
  const metalGrad = ctx.createLinearGradient(34, 48, 126, 120);
  metalGrad.addColorStop(0, '#c6d2e0');
  metalGrad.addColorStop(0.5, '#596779');
  metalGrad.addColorStop(1, '#262d38');
  ctx.fillStyle = metalGrad;

  ctx.beginPath();
  ctx.moveTo(34, 110);
  ctx.lineTo(28, 62);
  ctx.lineTo(52, 80);
  ctx.lineTo(66, 46);
  ctx.lineTo(80, 72);
  ctx.lineTo(94, 46);
  ctx.lineTo(108, 80);
  ctx.lineTo(132, 62);
  ctx.lineTo(126, 110);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#3de8ff';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(35, 102);
  ctx.lineTo(125, 102);
  ctx.stroke();

  // Central cyan Guardian gem
  ctx.fillStyle = '#5ef2ff';
  ctx.beginPath();
  ctx.moveTo(80, 76);
  ctx.lineTo(89, 88);
  ctx.lineTo(80, 99);
  ctx.lineTo(71, 88);
  ctx.closePath();
  ctx.fill();
}

function drawShirt(
  ctx: CanvasRenderingContext2D,
  mainColor: string,
  collarColor: string,
): void {
  // Sleeves
  ctx.fillStyle = mainColor;
  ctx.beginPath();
  ctx.moveTo(46, 44);
  ctx.lineTo(24, 80);
  ctx.lineTo(38, 90);
  ctx.lineTo(52, 68);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(114, 44);
  ctx.lineTo(136, 80);
  ctx.lineTo(122, 90);
  ctx.lineTo(108, 68);
  ctx.closePath();
  ctx.fill();

  // Shirt torso
  const g = ctx.createLinearGradient(50, 40, 110, 128);
  g.addColorStop(0, mainColor);
  g.addColorStop(1, '#1b1916');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(46, 44);
  ctx.lineTo(66, 36);
  ctx.lineTo(94, 36);
  ctx.lineTo(114, 44);
  ctx.lineTo(108, 126);
  ctx.lineTo(52, 126);
  ctx.closePath();
  ctx.fill();

  // Collar V + buttons
  ctx.fillStyle = collarColor;
  ctx.beginPath();
  ctx.moveTo(64, 36);
  ctx.lineTo(80, 56);
  ctx.lineTo(96, 36);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  for (let y = 62; y <= 104; y += 14) {
    ctx.beginPath();
    ctx.arc(80, y, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPants(
  ctx: CanvasRenderingContext2D,
  mainColor: string,
  beltColor: string,
): void {
  // Waistband
  ctx.fillStyle = beltColor;
  ctx.fillRect(46, 28, 68, 11);

  // Left & Right legs
  const g = ctx.createLinearGradient(46, 38, 114, 134);
  g.addColorStop(0, mainColor);
  g.addColorStop(1, '#121110');
  ctx.fillStyle = g;

  ctx.beginPath();
  ctx.moveTo(46, 38);
  ctx.lineTo(114, 38);
  ctx.lineTo(118, 134);
  ctx.lineTo(88, 134);
  ctx.lineTo(80, 74);
  ctx.lineTo(72, 134);
  ctx.lineTo(42, 134);
  ctx.closePath();
  ctx.fill();

  // Pocket seams
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(50, 48);
  ctx.quadraticCurveTo(56, 60, 48, 68);
  ctx.moveTo(110, 48);
  ctx.quadraticCurveTo(104, 60, 112, 68);
  ctx.stroke();
}

function drawShoes(
  ctx: CanvasRenderingContext2D,
  upperColor: string,
  soleColor: string,
  accentColor: string,
): void {
  // Back shoe
  ctx.save();
  ctx.translate(-8, -10);
  ctx.fillStyle = upperColor;
  ctx.beginPath();
  ctx.moveTo(46, 54);
  ctx.lineTo(76, 54);
  ctx.lineTo(84, 86);
  ctx.lineTo(124, 96);
  ctx.quadraticCurveTo(132, 108, 118, 112);
  ctx.lineTo(44, 112);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = soleColor;
  ctx.fillRect(43, 110, 82, 8);
  ctx.restore();

  // Front shoe
  ctx.save();
  ctx.translate(4, 12);
  ctx.fillStyle = upperColor;
  ctx.beginPath();
  ctx.moveTo(42, 54);
  ctx.lineTo(74, 54);
  ctx.lineTo(82, 86);
  ctx.lineTo(124, 96);
  ctx.quadraticCurveTo(132, 108, 118, 112);
  ctx.lineTo(40, 112);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = accentColor;
  ctx.fillRect(42, 56, 32, 8);
  ctx.fillStyle = soleColor;
  ctx.fillRect(39, 110, 86, 9);
  ctx.restore();
}

function drawSword(
  ctx: CanvasRenderingContext2D,
  bladeLight: string,
  bladeDark: string,
  guardColor: string,
  curved: boolean,
): void {
  ctx.save();
  ctx.translate(80, 80);
  ctx.rotate(Math.PI * 0.25);

  const bladeGrad = ctx.createLinearGradient(-8, -68, 8, 22);
  bladeGrad.addColorStop(0, '#ffffff');
  bladeGrad.addColorStop(0.4, bladeLight);
  bladeGrad.addColorStop(1, bladeDark);
  ctx.fillStyle = bladeGrad;

  ctx.beginPath();
  if (curved) {
    ctx.moveTo(-5, 16);
    ctx.quadraticCurveTo(-11, -24, 0, -68);
    ctx.quadraticCurveTo(4, -22, 6, 16);
  } else {
    ctx.moveTo(-6, 16);
    ctx.lineTo(-5, -52);
    ctx.lineTo(0, -68);
    ctx.lineTo(5, -52);
    ctx.lineTo(6, 16);
  }
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(20, 24, 28, 0.45)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, 12);
  ctx.lineTo(0, -46);
  ctx.stroke();

  ctx.fillStyle = guardColor;
  ctx.beginPath();
  ctx.roundRect(-20, 14, 40, 7, 3);
  ctx.fill();

  ctx.fillStyle = '#4b301f';
  ctx.fillRect(-4, 21, 8, 26);
  ctx.strokeStyle = '#24160d';
  ctx.lineWidth = 1.5;
  for (let y = 26; y <= 42; y += 5) {
    ctx.beginPath();
    ctx.moveTo(-4, y);
    ctx.lineTo(4, y);
    ctx.stroke();
  }

  ctx.fillStyle = guardColor;
  ctx.beginPath();
  ctx.arc(0, 51, 6.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawFoodPlate(
  ctx: CanvasRenderingContext2D,
  kind: 'shawarma' | 'kebab' | 'falafel' | 'kunafa' | 'tea' | 'qamar',
): void {
  if (kind === 'tea' || kind === 'qamar') {
    const isTea = kind === 'tea';
    // Saucer
    ctx.fillStyle = '#d4cbb8';
    ctx.beginPath();
    ctx.ellipse(80, 122, 42, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Glass / Cup
    ctx.fillStyle = isTea ? 'rgba(215, 240, 235, 0.28)' : 'rgba(255, 235, 200, 0.25)';
    ctx.beginPath();
    ctx.moveTo(56, 52);
    ctx.lineTo(104, 52);
    ctx.lineTo(96, 118);
    ctx.lineTo(64, 118);
    ctx.closePath();
    ctx.fill();

    // Liquid
    ctx.fillStyle = isTea ? '#b54c1e' : '#e68c28';
    ctx.beginPath();
    ctx.moveTo(58, 66);
    ctx.lineTo(102, 66);
    ctx.lineTo(95, 115);
    ctx.lineTo(65, 115);
    ctx.closePath();
    ctx.fill();

    // Mint leaf or apricot highlight
    ctx.fillStyle = isTea ? '#50a65a' : '#ffd275';
    ctx.beginPath();
    ctx.ellipse(76, 64, 9, 4, -0.3, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  // Ceramic plate
  ctx.fillStyle = '#ddd4c4';
  ctx.beginPath();
  ctx.ellipse(80, 96, 54, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c4b8a4';
  ctx.beginPath();
  ctx.ellipse(80, 96, 42, 24, 0, 0, Math.PI * 2);
  ctx.fill();

  if (kind === 'shawarma') {
    ctx.save();
    ctx.translate(80, 90);
    ctx.rotate(-0.22);
    ctx.fillStyle = '#e0be83';
    ctx.beginPath();
    ctx.roundRect(-36, -15, 72, 30, 12);
    ctx.fill();
    ctx.strokeStyle = '#9b6b34';
    ctx.lineWidth = 3;
    for (let x = -22; x <= 22; x += 14) {
      ctx.beginPath();
      ctx.moveTo(x, -12);
      ctx.lineTo(x + 5, 12);
      ctx.stroke();
    }
    ctx.restore();
  } else if (kind === 'kebab') {
    ctx.fillStyle = '#73311d';
    for (const dy of [-10, 2, 14]) {
      ctx.beginPath();
      ctx.roundRect(48, 80 + dy, 64, 9, 4);
      ctx.fill();
    }
    // Grilled tomato & parsley
    ctx.fillStyle = '#cc3f2b';
    ctx.beginPath();
    ctx.arc(58, 76, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4e9146';
    ctx.beginPath();
    ctx.arc(102, 78, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'falafel') {
    ctx.fillStyle = '#e2cf9f';
    ctx.beginPath();
    ctx.ellipse(80, 96, 26, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6f4e28';
    for (const [fx, fy] of [[60, 86], [80, 82], [100, 88], [68, 102], [92, 102]]) {
      ctx.beginPath();
      ctx.arc(fx, fy, 7.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Kunafa
    ctx.fillStyle = '#df9836';
    ctx.beginPath();
    ctx.roundRect(48, 76, 64, 34, 8);
    ctx.fill();
    ctx.fillStyle = '#7ab855';
    for (const px of [62, 74, 86, 98]) {
      ctx.beginPath();
      ctx.arc(px, 84, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawTonic(ctx: CanvasRenderingContext2D): void {
  const g = ctx.createLinearGradient(56, 56, 104, 132);
  g.addColorStop(0, '#2a6b4e');
  g.addColorStop(0.5, '#3b9b6f');
  g.addColorStop(1, '#184430');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(80, 98, 30, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(220, 240, 230, 0.35)';
  ctx.fillRect(71, 46, 18, 26);
  ctx.fillStyle = '#9b6c3e';
  ctx.fillRect(70, 34, 20, 14);

  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(80, 98, 22, Math.PI * 1.1, Math.PI * 1.48);
  ctx.stroke();

  ctx.fillStyle = '#d4a359';
  ctx.fillRect(66, 92, 28, 12);
}

function drawWhetstone(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.translate(80, 82);
  ctx.rotate(-0.32);
  const g = ctx.createLinearGradient(-42, -16, 42, 18);
  g.addColorStop(0, '#cbb999');
  g.addColorStop(0.5, '#9f8f74');
  g.addColorStop(1, '#685b47');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(-42, -18, 84, 36, 6);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-36, -12);
  ctx.lineTo(36, -12);
  ctx.stroke();
  ctx.restore();
}

function drawSilkThread(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = '#5c3c22';
  ctx.fillRect(54, 38, 52, 12);
  ctx.fillRect(54, 110, 52, 12);

  const g = ctx.createLinearGradient(58, 50, 102, 110);
  g.addColorStop(0, '#f2cf88');
  g.addColorStop(0.5, '#cfa04c');
  g.addColorStop(1, '#8c6422');
  ctx.fillStyle = g;
  ctx.fillRect(58, 50, 44, 60);

  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1.5;
  for (let y = 56; y <= 104; y += 6) {
    ctx.beginPath();
    ctx.moveTo(58, y);
    ctx.lineTo(102, y);
    ctx.stroke();
  }
}

function drawShadowShards(ctx: CanvasRenderingContext2D): void {
  const glow = ctx.createRadialGradient(80, 82, 8, 80, 82, 56);
  glow.addColorStop(0, 'rgba(168, 85, 247, 0.45)');
  glow.addColorStop(0.55, 'rgba(56, 189, 248, 0.2)');
  glow.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(16, 20, 128, 128);

  const drawCrystal = (cx: number, cy: number, w: number, h: number, tilt: number, c1: string, c2: string) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(tilt);
    const g = ctx.createLinearGradient(-w, -h, w, h);
    g.addColorStop(0, c1);
    g.addColorStop(1, c2);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, -h);
    ctx.lineTo(w, -h * 0.15);
    ctx.lineTo(w * 0.72, h * 0.85);
    ctx.lineTo(0, h);
    ctx.lineTo(-w * 0.72, h * 0.85);
    ctx.lineTo(-w, -h * 0.15);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  };

  drawCrystal(54, 90, 14, 30, -0.35, '#a855f7', '#3b0764');
  drawCrystal(106, 92, 13, 28, 0.38, '#38bdf8', '#1e3a8a');
  drawCrystal(80, 78, 19, 44, 0.04, '#e9d5ff', '#7e22ce');
}

export function getItemImageUrl(itemId: string): string {
  const existing = cache.get(itemId);
  if (existing) return existing;

  if (itemId === 'gojo-shadow-m-rank') return getShadowImageUrl('m-rank-gojo', 'M+', 0x38bdf8);
  if (itemId === 'muzan-shadow-k-plus') return getShadowImageUrl('muzan-guard', 'K+', 0xe11d48);
  if (itemId === 'ragna-shadow-m-plus') return getShadowImageUrl('ragna-boss', 'M+', 0xf43f5e);
  if (itemId === 'toji-shadow') return getShadowImageUrl('toji-boss', 'K', 0xe11d48);
  if (itemId === 'sasuke-shadow-k-plus') return getShadowImageUrl('sasuke-boss', 'K', 0x38bdf8);
  if (itemId === 'k-plus-shadow') return getShadowImageUrl('k-plus-boss', 'K+', 0xf43f5e);
  if (itemId === 'elemental-monster-shadow') return getShadowImageUrl('elemental-monster', 'S', 0x38bdf8);
  if (itemId === 'astral-titan-shadow') return getShadowImageUrl('astral-titan', 'K', 0xa855f7);
  if (itemId === 'darkness-king-shadow' || itemId.startsWith('darkness-king-shadow-')) {
    return getShadowImageUrl('darkness-king', 'SS', 0xa855f7);
  }
  if (itemId === 'varkon-shadow' || itemId.startsWith('varkon-shadow-')) {
    return getShadowImageUrl('varkon-boss', 'S', 0xa855f7);
  }
  if (itemId.startsWith('shadow-war-boss-destruction')) {
    return getShadowImageUrl('war-boss-destruction', 'S', 0xff5a1f);
  }
  if (itemId.startsWith('shadow-war-boss-hunter')) {
    return getShadowImageUrl('war-boss-hunter', 'S', 0xf43f5e);
  }
  if (itemId.startsWith('shadow-war-boss-darkness')) {
    return getShadowImageUrl('war-boss-darkness', 'S', 0xa855f7);
  }
  if (itemId.startsWith('shadow-giant-')) {
    return getShadowImageUrl(itemId, 'S', 0x8b5cf6);
  }
  if (itemId.startsWith('shadow-enemy-')) {
    return getShadowImageUrl(itemId, 'S', 0x6366f1);
  }
  if (itemId === 'shadow-citadel-boss-50' || itemId.startsWith('shadow-citadel-boss-50-')) {
    return getShadowImageUrl('citadel-boss-50', 'N', 0x22d3ee);
  }
  if (itemId.startsWith('shadow-citadel-mob-f4')) {
    const mRank =
      itemId.includes('f49') ? 'N' : itemId.includes('f47') || itemId.includes('f48') ? 'M++' : itemId.includes('f44') || itemId.includes('f45') || itemId.includes('f46') ? 'M+' : 'M';
    const accent = mRank === 'N' ? 0x22d3ee : mRank === 'M++' ? 0xfbbf24 : mRank === 'M+' ? 0xf43f5e : 0xc084fc;
    return getShadowImageUrl(itemId.replace(/^shadow-/, ''), mRank, accent);
  }

  const [canvas, ctx] = makeCtx();

  switch (itemId) {
    case 'basic-hoodie':
      drawBackdrop(ctx, '#2a2824');
      drawHoodie(ctx, '#24262b', '#141518', false);
      break;
    case 'aleppo-hoodie':
      drawBackdrop(ctx, '#2b342e');
      drawHoodie(ctx, '#2d3a34', '#1a221e', true);
      break;
    case 'damascus-royal-hoodie':
      drawBackdrop(ctx, '#3e1e22');
      drawHoodie(ctx, '#6b272e', '#b68b44', true);
      break;
    case 'citadel-warden-hoodie':
      drawBackdrop(ctx, '#1e2736');
      drawHoodie(ctx, '#2f3a4d', '#d4a359', true);
      break;
    case 'guardian-hoodie':
      drawBackdrop(ctx, '#0b2533');
      drawGuardianHoodie(ctx);
      break;
    case 'pro-hoodie':
      drawBackdrop(ctx, '#3a180d');
      drawProHoodie(ctx);
      break;
    case 'guardian-hunter-hoodie':
      drawBackdrop(ctx, '#111d30');
      drawGuardianHunterHoodie(ctx);
      break;
    case 'guardian-slayer-sword':
      drawBackdrop(ctx, '#0f1d33');
      drawGuardianSlayerSword(ctx);
      break;
    case 'brooks-sword':
      drawBackdrop(ctx, '#3b160c');
      drawBrooksSword(ctx);
      break;
    case 'guardian-sword':
      drawBackdrop(ctx, '#0d2636');
      drawSword(ctx, '#8af0ff', '#2a4154', '#9aa8ba', false);
      break;
    case 'guardian-crown':
      drawBackdrop(ctx, '#102736');
      drawGuardianCrown(ctx);
      break;
    case 'linen-damascus-shirt':
      drawBackdrop(ctx, '#363024');
      drawShirt(ctx, '#e2d7c2', '#cbbca0');
      break;
    case 'indigo-artisan-shirt':
      drawBackdrop(ctx, '#1c2b3d');
      drawShirt(ctx, '#2b4970', '#d4a359');
      break;
    case 'silk-emperor-tunic':
      drawBackdrop(ctx, '#3d2c1b');
      drawShirt(ctx, '#9f7539', '#f2cf88');
      break;
    case 'cotton-cargo-pants':
      drawBackdrop(ctx, '#352e25');
      drawPants(ctx, '#8b7b63', '#422a1b');
      break;
    case 'olive-traveler-pants':
      drawBackdrop(ctx, '#263125');
      drawPants(ctx, '#47553c', '#2e2418');
      break;
    case 'reinforced-obsidian-pants':
      drawBackdrop(ctx, '#222429');
      drawPants(ctx, '#23262d', '#b88d44');
      break;
    case 'leather-souq-boots':
      drawBackdrop(ctx, '#34241a');
      drawShoes(ctx, '#6e4326', '#1c1816', '#8d5936');
      break;
    case 'swift-runner-shoes':
      drawBackdrop(ctx, '#1b3136');
      drawShoes(ctx, '#2d6870', '#e5dec9', '#d4a359');
      break;
    case 'citadel-greaves-boots':
      drawBackdrop(ctx, '#2e261d');
      drawShoes(ctx, '#2a2a2e', '#141416', '#d4a359');
      break;
    case 'damascus-shawarma':
      drawBackdrop(ctx, '#3a2717');
      drawFoodPlate(ctx, 'shawarma');
      break;
    case 'aleppo-kebab':
      drawBackdrop(ctx, '#3c1f19');
      drawFoodPlate(ctx, 'kebab');
      break;
    case 'falafel-plate':
      drawBackdrop(ctx, '#26321f');
      drawFoodPlate(ctx, 'falafel');
      break;
    case 'kunafa-nabulsia':
      drawBackdrop(ctx, '#3b2914');
      drawFoodPlate(ctx, 'kunafa');
      break;
    case 'jasmine-tea':
      drawBackdrop(ctx, '#292c1e');
      drawFoodPlate(ctx, 'tea');
      break;
    case 'qamar-al-din':
      drawBackdrop(ctx, '#3d2415');
      drawFoodPlate(ctx, 'qamar');
      break;
    case 'basic-sword':
      drawBackdrop(ctx, '#2d2b28');
      drawSword(ctx, '#cfd4da', '#7c828a', '#6b7075', false);
      break;
    case 'damascus-sword':
      drawBackdrop(ctx, '#1e3540');
      drawSword(ctx, '#9be0eb', '#3b7382', '#d4a359', false);
      break;
    case 'citadel-sabre':
      drawBackdrop(ctx, '#3e2918');
      drawSword(ctx, '#ffe2a6', '#b8822e', '#e5b85c', true);
      break;
    case 'citadel-rusted-blade':
      drawBackdrop(ctx, '#262120');
      drawSword(ctx, '#a89f99', '#6e5244', '#785a4a', false);
      break;
    case 'citadel-iron-dagger':
      drawBackdrop(ctx, '#1c2633');
      drawSword(ctx, '#cbd5e1', '#475569', '#94a3b8', false);
      break;
    case 'citadel-guard-sabre':
      drawBackdrop(ctx, '#1e2c3d');
      drawSword(ctx, '#e2e8f0', '#64748b', '#38bdf8', true);
      break;
    case 'citadel-amethyst-katana':
      drawBackdrop(ctx, '#2b1345');
      drawSword(ctx, '#e9d5ff', '#7e22ce', '#c084fc', true);
      break;
    case 'citadel-crimson-greatsword':
      drawBackdrop(ctx, '#380b18');
      drawSword(ctx, '#fecdd3', '#9f1239', '#fbbf24', true);
      break;
    case 'citadel-sss-sovereign-sword': {
      drawBackdrop(ctx, '#2c1042');
      const aura = ctx.createRadialGradient(80, 74, 8, 80, 74, 62);
      aura.addColorStop(0, 'rgba(250, 204, 21, 0.55)');
      aura.addColorStop(0.55, 'rgba(192, 132, 252, 0.25)');
      aura.addColorStop(1, 'rgba(88, 28, 135, 0)');
      ctx.fillStyle = aura;
      ctx.fillRect(8, 8, 144, 144);
      drawSword(ctx, '#fef08a', '#b45309', '#facc15', true);
      ctx.fillStyle = '#581c87';
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(102, 118, 44, 22, 6);
      ctx.fill();
      ctx.stroke();
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fef08a';
      ctx.fillText('SSS', 124, 129);
      break;
    }
    case 'citadel-titan-cleaver':
      drawBackdrop(ctx, '#26132b');
      drawSword(ctx, '#f1f5f9', '#64748b', '#e879f9', true);
      break;
    case 'citadel-founding-greatsword': {
      drawBackdrop(ctx, '#33080f');
      const aura = ctx.createRadialGradient(80, 74, 8, 80, 74, 62);
      aura.addColorStop(0, 'rgba(244, 63, 94, 0.58)');
      aura.addColorStop(0.55, 'rgba(250, 204, 21, 0.28)');
      aura.addColorStop(1, 'rgba(127, 29, 29, 0)');
      ctx.fillStyle = aura;
      ctx.fillRect(8, 8, 144, 144);
      drawSword(ctx, '#fecdd3', '#881337', '#fbbf24', true);
      break;
    }
    case 'citadel-eclipse-sovereign-sword': {
      drawBackdrop(ctx, '#09091f');
      const aura = ctx.createRadialGradient(80, 74, 6, 80, 74, 66);
      aura.addColorStop(0, 'rgba(34, 211, 238, 0.56)');
      aura.addColorStop(0.55, 'rgba(168, 85, 247, 0.34)');
      aura.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = aura;
      ctx.fillRect(8, 8, 144, 144);
      drawSword(ctx, '#67e8f9', '#4c1d95', '#facc15', true);
      break;
    }
    case 'jasmine-tonic':
      drawBackdrop(ctx, '#1b3528');
      drawTonic(ctx);
      break;
    case 'aleppo-whetstone':
      drawBackdrop(ctx, '#332b20');
      drawWhetstone(ctx);
      break;
    case 'shadow-shard': {
      drawBackdrop(ctx, '#281347');
      const sg = ctx.createLinearGradient(60, 26, 102, 134);
      sg.addColorStop(0, '#c4b5fd');
      sg.addColorStop(0.5, '#9333ea');
      sg.addColorStop(1, '#38bdf8');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.moveTo(80, 22);
      ctx.lineTo(114, 68);
      ctx.lineTo(94, 134);
      ctx.lineTo(64, 136);
      ctx.lineTo(46, 74);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#e9d5ff';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(80, 22);
      ctx.lineTo(78, 134);
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      break;
    }
    case 'war-boss-destruction-mace': {
      drawBackdrop(ctx, '#2b120b');
      const aura = ctx.createRadialGradient(84, 58, 6, 84, 58, 56);
      aura.addColorStop(0, 'rgba(255, 108, 28, 0.55)');
      aura.addColorStop(1, 'rgba(255, 45, 0, 0)');
      ctx.fillStyle = aura;
      ctx.fillRect(10, 10, 140, 140);
      ctx.save();
      ctx.translate(80, 80);
      ctx.rotate(Math.PI * 0.25);
      ctx.fillStyle = '#2c292b';
      ctx.fillRect(-4, -18, 8, 68);
      ctx.fillStyle = '#ff6a1a';
      ctx.beginPath();
      ctx.arc(0, -32, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1b191c';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();
      break;
    }
    case 'war-boss-hunter-scythe': {
      drawBackdrop(ctx, '#280d14');
      const aura = ctx.createRadialGradient(80, 72, 6, 80, 72, 56);
      aura.addColorStop(0, 'rgba(244, 63, 94, 0.45)');
      aura.addColorStop(1, 'rgba(220, 38, 38, 0)');
      ctx.fillStyle = aura;
      ctx.fillRect(10, 10, 140, 140);
      ctx.save();
      ctx.translate(82, 82);
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(-8, -10, 34, -Math.PI * 0.72, Math.PI * 0.25);
      ctx.stroke();
      ctx.strokeStyle = '#1f232c';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(16, -24);
      ctx.lineTo(-18, 42);
      ctx.stroke();
      ctx.restore();
      break;
    }
    case 'war-boss-darkness-blade': {
      drawBackdrop(ctx, '#1c0f2e');
      const aura = ctx.createRadialGradient(80, 72, 6, 80, 72, 62);
      aura.addColorStop(0, 'rgba(168, 85, 247, 0.5)');
      aura.addColorStop(1, 'rgba(126, 34, 206, 0)');
      ctx.fillStyle = aura;
      ctx.fillRect(8, 8, 144, 144);
      drawSword(ctx, '#c084fc', '#161124', '#9333ea', false);
      break;
    }
    case 'darkness-king-sword': {
      drawBackdrop(ctx, '#180824');
      const purpleAura = ctx.createRadialGradient(92, 66, 6, 92, 66, 64);
      purpleAura.addColorStop(0, 'rgba(168, 85, 247, 0.62)');
      purpleAura.addColorStop(1, 'rgba(126, 34, 206, 0)');
      ctx.fillStyle = purpleAura;
      ctx.fillRect(6, 6, 148, 148);
      const redAura = ctx.createRadialGradient(64, 88, 6, 64, 88, 56);
      redAura.addColorStop(0, 'rgba(255, 28, 68, 0.56)');
      redAura.addColorStop(1, 'rgba(220, 38, 38, 0)');
      ctx.fillStyle = redAura;
      ctx.fillRect(6, 6, 148, 148);
      drawSword(ctx, '#140f1d', '#09070d', '#a855f7', false);
      ctx.strokeStyle = '#ff2244';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(92, 30);
      ctx.lineTo(54, 108);
      ctx.stroke();
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(98, 36);
      ctx.lineTo(62, 114);
      ctx.stroke();
      break;
    }
    case 'odo-sword': {
      drawBackdrop(ctx, '#1b0f0a');
      const goldAura = ctx.createRadialGradient(88, 62, 6, 88, 62, 68);
      goldAura.addColorStop(0, 'rgba(251, 191, 36, 0.72)');
      goldAura.addColorStop(0.55, 'rgba(245, 158, 11, 0.28)');
      goldAura.addColorStop(1, 'rgba(217, 119, 6, 0)');
      ctx.fillStyle = goldAura;
      ctx.fillRect(6, 6, 148, 148);
      const crimsonAura = ctx.createRadialGradient(62, 92, 6, 62, 92, 58);
      crimsonAura.addColorStop(0, 'rgba(239, 68, 68, 0.55)');
      crimsonAura.addColorStop(1, 'rgba(185, 28, 28, 0)');
      ctx.fillStyle = crimsonAura;
      ctx.fillRect(6, 6, 148, 148);
      drawSword(ctx, '#18141c', '#0b090e', '#f59e0b', false);
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(96, 26);
      ctx.lineTo(52, 110);
      ctx.stroke();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(101, 32);
      ctx.lineTo(59, 116);
      ctx.stroke();
      ctx.fillStyle = '#fef3c7';
      for (const [sx, sy, sr] of [
        [46, 44, 2.2],
        [112, 54, 2.6],
        [104, 102, 1.9],
        [66, 36, 1.8],
      ]) {
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'void-destroyer-sword': {
      drawBackdrop(ctx, '#090312');
      const outerVoid = ctx.createRadialGradient(80, 76, 8, 80, 76, 72);
      outerVoid.addColorStop(0, 'rgba(168, 85, 247, 0.78)');
      outerVoid.addColorStop(0.45, 'rgba(107, 33, 168, 0.42)');
      outerVoid.addColorStop(0.8, 'rgba(24, 5, 42, 0.25)');
      outerVoid.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = outerVoid;
      ctx.fillRect(4, 4, 152, 152);
      // Dark flame wisps
      ctx.fillStyle = 'rgba(17, 5, 32, 0.85)';
      for (const [fx, fy, fr] of [
        [68, 52, 15],
        [96, 44, 13],
        [56, 86, 14],
        [104, 78, 12],
      ]) {
        ctx.beginPath();
        ctx.arc(fx, fy, fr, 0, Math.PI * 2);
        ctx.fill();
      }
      // Pitch-black obsidian blade with deep violet guard
      drawSword(ctx, '#0a070f', '#030206', '#7e22ce', false);
      // Glowing purple energy spine
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.moveTo(98, 24);
      ctx.lineTo(50, 112);
      ctx.stroke();
      // Crackling electric violet lightning arcs
      ctx.strokeStyle = '#f0abfc';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(106, 30);
      ctx.lineTo(86, 42);
      ctx.lineTo(96, 56);
      ctx.lineTo(70, 72);
      ctx.lineTo(80, 86);
      ctx.lineTo(52, 108);
      ctx.stroke();
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(84, 24);
      ctx.lineTo(76, 48);
      ctx.lineTo(62, 58);
      ctx.lineTo(66, 82);
      ctx.lineTo(44, 98);
      ctx.stroke();
      // Void lightning sparks
      ctx.fillStyle = '#fae8ff';
      for (const [sx, sy, sr] of [
        [44, 46, 2.3],
        [114, 48, 2.7],
        [110, 96, 2.0],
        [58, 30, 1.9],
        [90, 108, 2.2],
      ]) {
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'darkness-king-hoodie': {
      drawBackdrop(ctx, '#180a26');
      const aura = ctx.createRadialGradient(80, 78, 8, 80, 78, 64);
      aura.addColorStop(0, 'rgba(168, 85, 247, 0.55)');
      aura.addColorStop(0.6, 'rgba(225, 29, 72, 0.26)');
      aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = aura;
      ctx.fillRect(6, 6, 148, 148);
      drawHoodie(ctx, '#120d1c', '#a855f7', true);
      ctx.fillStyle = '#ff2048';
      ctx.beginPath();
      ctx.arc(88, 72, 4.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'sharingan-eye': {
      drawBackdrop(ctx, '#280709');
      const outerGlow = ctx.createRadialGradient(80, 80, 12, 80, 80, 68);
      outerGlow.addColorStop(0, 'rgba(220, 38, 38, 0.45)');
      outerGlow.addColorStop(0.65, 'rgba(127, 29, 29, 0.2)');
      outerGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = outerGlow;
      ctx.fillRect(6, 6, 148, 148);

      // Subtle sclera curve framing
      ctx.fillStyle = '#f3efef';
      ctx.beginPath();
      ctx.ellipse(80, 80, 56, 40, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#110b0c';
      ctx.lineWidth = 4;
      ctx.stroke();

      // Dark crimson outer iris limbus & vivid crimson iris (matches reference asset)
      ctx.fillStyle = '#531312';
      ctx.beginPath();
      ctx.arc(80, 80, 38, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#b9241e';
      ctx.beginPath();
      ctx.arc(80, 80, 31, 0, Math.PI * 2);
      ctx.fill();

      // Fine radial iris striation ticks
      ctx.strokeStyle = 'rgba(24, 6, 6, 0.55)';
      ctx.lineWidth = 1.25;
      for (let i = 0; i < 42; i++) {
        const ang = (i / 42) * Math.PI * 2;
        const r1 = 23 + (i % 3) * 1.4;
        const r2 = 30.5;
        ctx.beginPath();
        ctx.moveTo(80 + Math.cos(ang) * r1, 80 + Math.sin(ang) * r1);
        ctx.lineTo(80 + Math.cos(ang) * r2, 80 + Math.sin(ang) * r2);
        ctx.stroke();
      }

      // Tomoe ring & 3 teardrop tomoe
      ctx.strokeStyle = 'rgba(18, 6, 6, 0.45)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(80, 80, 21.5, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#0a0708';
      for (let t = 0; t < 3; t++) {
        const a = -Math.PI / 2 + (t * Math.PI * 2) / 3;
        const tx = 80 + Math.cos(a) * 21.5;
        const ty = 80 + Math.sin(a) * 21.5;
        ctx.save();
        ctx.translate(tx, ty);
        ctx.rotate(a + Math.PI / 2);
        ctx.beginPath();
        ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-4.8, 0);
        ctx.quadraticCurveTo(-8.2, 7.5, -1.2, 9.8);
        ctx.quadraticCurveTo(-2.5, 4.5, 2.2, 2.4);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Central black pupil
      ctx.fillStyle = '#070506';
      ctx.beginPath();
      ctx.arc(80, 80, 10.5, 0, Math.PI * 2);
      ctx.fill();

      // Thick outer black ring
      ctx.strokeStyle = '#090607';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(80, 80, 38, 0, Math.PI * 2);
      ctx.stroke();

      // White specular eye gleam
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(57, 89, 5.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'sasuke-sword': {
      drawBackdrop(ctx, '#0b192e');
      const chidoriAura = ctx.createRadialGradient(84, 66, 6, 84, 66, 66);
      chidoriAura.addColorStop(0, 'rgba(56, 189, 248, 0.56)');
      chidoriAura.addColorStop(0.55, 'rgba(37, 99, 235, 0.25)');
      chidoriAura.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = chidoriAura;
      ctx.fillRect(6, 6, 148, 148);

      // Straight black-hilted Kusanagi katana
      ctx.save();
      ctx.translate(80, 80);
      ctx.rotate(Math.PI * 0.25);
      const bladeGrad = ctx.createLinearGradient(-4, -72, 4, 16);
      bladeGrad.addColorStop(0, '#ffffff');
      bladeGrad.addColorStop(0.5, '#cbd5e1');
      bladeGrad.addColorStop(1, '#475569');
      ctx.fillStyle = bladeGrad;
      ctx.beginPath();
      ctx.moveTo(-4, 14);
      ctx.lineTo(-4, -56);
      ctx.lineTo(1, -72);
      ctx.lineTo(4, -54);
      ctx.lineTo(4, 14);
      ctx.closePath();
      ctx.fill();

      // Silver collar + black cylindrical guardless handle
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(-5, 13, 10, 4);
      ctx.fillStyle = '#111318';
      ctx.fillRect(-4.5, 17, 9, 34);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, 10);
      ctx.lineTo(0, -64);
      ctx.stroke();
      ctx.restore();

      // Chidori blue lightning arcs
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(104, 34);
      ctx.lineTo(90, 48);
      ctx.lineTo(98, 58);
      ctx.lineTo(74, 74);
      ctx.lineTo(82, 86);
      ctx.lineTo(54, 104);
      ctx.stroke();
      break;
    }
    case 'katana-sword': {
      drawBackdrop(ctx, '#1b2735');
      ctx.save();
      ctx.translate(80, 82);
      ctx.rotate(Math.PI * 0.24);
      const bladeGrad = ctx.createLinearGradient(-4, -72, 4, 18);
      bladeGrad.addColorStop(0, '#ffffff');
      bladeGrad.addColorStop(0.55, '#cbd5e1');
      bladeGrad.addColorStop(1, '#64748b');
      ctx.fillStyle = bladeGrad;
      ctx.beginPath();
      ctx.moveTo(-3.5, 16);
      ctx.quadraticCurveTo(-7, -28, -2, -70);
      ctx.lineTo(4.5, -56);
      ctx.quadraticCurveTo(1, -24, 3.5, 16);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#d4a348';
      ctx.fillRect(-13, 14, 26, 4.5);
      ctx.fillStyle = '#18181b';
      ctx.fillRect(-4.5, 18.5, 9, 32);
      ctx.strokeStyle = '#d4a348';
      ctx.lineWidth = 1.4;
      for (let y = 22; y <= 46; y += 6) {
        ctx.beginPath();
        ctx.moveTo(-4, y);
        ctx.lineTo(4, y + 3);
        ctx.stroke();
      }
      ctx.restore();
      break;
    }
    case 'shadow-sword': {
      drawBackdrop(ctx, '#1f1035');
      const aura = ctx.createRadialGradient(80, 74, 8, 80, 74, 68);
      aura.addColorStop(0, 'rgba(168, 85, 247, 0.55)');
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura;
      ctx.fillRect(4, 4, 152, 152);
      ctx.save();
      ctx.translate(80, 82);
      ctx.rotate(Math.PI * 0.24);
      ctx.fillStyle = '#120d1d';
      ctx.beginPath();
      ctx.moveTo(-7, 16);
      ctx.lineTo(-5.5, -48);
      ctx.lineTo(0, -72);
      ctx.lineTo(5.5, -48);
      ctx.lineTo(7, 16);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#a855f7';
      ctx.fillRect(-1.5, -50, 3, 62);
      ctx.fillStyle = '#1e1b2e';
      ctx.fillRect(-18, 14, 36, 5);
      ctx.fillStyle = '#111018';
      ctx.fillRect(-4.5, 19, 9, 30);
      ctx.restore();
      break;
    }
    case 'darkness-sword': {
      drawBackdrop(ctx, '#2b0b16');
      const aura = ctx.createRadialGradient(80, 76, 8, 80, 76, 70);
      aura.addColorStop(0, 'rgba(239, 68, 68, 0.5)');
      aura.addColorStop(0.55, 'rgba(147, 51, 234, 0.3)');
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura;
      ctx.fillRect(4, 4, 152, 152);
      ctx.save();
      ctx.translate(80, 82);
      ctx.rotate(Math.PI * 0.24);
      ctx.fillStyle = '#0c0910';
      ctx.beginPath();
      ctx.moveTo(-9.5, 16);
      ctx.lineTo(-8, -50);
      ctx.lineTo(0, -74);
      ctx.lineTo(8, -50);
      ctx.lineTo(9.5, 16);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-2.2, -52, 4.4, 62);
      ctx.fillStyle = '#1f1624';
      ctx.fillRect(-22, 14, 44, 6);
      ctx.fillStyle = '#2c181d';
      ctx.fillRect(-5, 20, 10, 30);
      ctx.restore();
      break;
    }
    case 'infinity-sword': {
      drawBackdrop(ctx, '#092436');
      const aura = ctx.createRadialGradient(80, 78, 8, 80, 78, 72);
      aura.addColorStop(0, 'rgba(34, 211, 238, 0.62)');
      aura.addColorStop(0.6, 'rgba(168, 85, 247, 0.28)');
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura;
      ctx.fillRect(4, 4, 152, 152);
      ctx.save();
      ctx.translate(80, 82);
      ctx.rotate(Math.PI * 0.24);
      // Infinity ring behind guard
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 15, 16, 0, Math.PI * 2);
      ctx.stroke();
      const grad = ctx.createLinearGradient(-8, -74, 8, 16);
      grad.addColorStop(0, '#ecfeff');
      grad.addColorStop(0.5, '#67e8f9');
      grad.addColorStop(1, '#6366f1');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-8, 16);
      ctx.lineTo(-6.5, -52);
      ctx.lineTo(0, -76);
      ctx.lineTo(6.5, -52);
      ctx.lineTo(8, 16);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(-20, 13, 40, 5.5);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-4.5, 18.5, 9, 30);
      ctx.restore();
      break;
    }
    case 'iron-chain-sword': {
      drawBackdrop(ctx, '#1e222b');
      // Curved chain path leading from handle bottom-left to heavy spiked iron head top-right
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 3.2;
      const pts: Array<[number, number]> = [
        [36, 126],
        [44, 114],
        [52, 102],
        [58, 88],
        [66, 76],
        [78, 66],
        [92, 58],
        [106, 48],
      ];
      for (let i = 0; i < pts.length; i++) {
        const [lx, ly] = pts[i];
        ctx.beginPath();
        ctx.ellipse(lx, ly, 7.5, 4.5, -0.75 + (i % 2) * 0.35, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Handle at bottom-left
      ctx.save();
      ctx.translate(32, 130);
      ctx.rotate(Math.PI * 0.25);
      ctx.fillStyle = '#3f2a1d';
      ctx.fillRect(-4.5, -14, 9, 26);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(-7, -16, 14, 5);
      ctx.restore();
      // Spiked iron flail head top-right
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      for (let s = 0; s < 8; s++) {
        const a = (s * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(114 + Math.cos(a - 0.18) * 14, 42 + Math.sin(a - 0.18) * 14);
        ctx.lineTo(114 + Math.cos(a) * 26, 42 + Math.sin(a) * 26);
        ctx.lineTo(114 + Math.cos(a + 0.18) * 14, 42 + Math.sin(a + 0.18) * 14);
        ctx.closePath();
        ctx.fillStyle = '#cbd5e1';
        ctx.fill();
      }
      const ballGrad = ctx.createRadialGradient(109, 37, 3, 114, 42, 18);
      ballGrad.addColorStop(0, '#94a3b8');
      ballGrad.addColorStop(0.55, '#475569');
      ballGrad.addColorStop(1, '#1e293b');
      ctx.fillStyle = ballGrad;
      ctx.beginPath();
      ctx.arc(114, 42, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#94a3b8';
      ctx.stroke();
      break;
    }
    case 'dimension-cutter-sword': {
      drawBackdrop(ctx, '#110b29');
      const riftGlow = ctx.createRadialGradient(80, 78, 8, 80, 78, 72);
      riftGlow.addColorStop(0, 'rgba(34, 211, 238, 0.55)');
      riftGlow.addColorStop(0.5, 'rgba(217, 70, 239, 0.35)');
      riftGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = riftGlow;
      ctx.fillRect(4, 4, 152, 152);
      // Spatial split background slash
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(22, 134);
      ctx.lineTo(138, 22);
      ctx.stroke();
      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(28, 138);
      ctx.lineTo(142, 28);
      ctx.stroke();
      ctx.save();
      ctx.translate(80, 82);
      ctx.rotate(Math.PI * 0.24);
      ctx.fillStyle = '#090814';
      ctx.beginPath();
      ctx.moveTo(-9, 16);
      ctx.lineTo(-7.5, -54);
      ctx.lineTo(0, -78);
      ctx.lineTo(7.5, -54);
      ctx.lineTo(9, 16);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#e879f9';
      ctx.fillRect(-1.8, -56, 3.6, 66);
      ctx.fillStyle = '#1e1b38';
      ctx.fillRect(-23, 13, 46, 6);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-5, 19, 10, 30);
      ctx.restore();
      break;
    }
    case 'katana-hoodie':
      drawBackdrop(ctx, '#2a221c');
      drawHoodie(ctx, '#1b1922', '#d4a359', true);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(64, 92);
      ctx.lineTo(98, 58);
      ctx.stroke();
      break;
    case 'shadow-hoodie':
      drawBackdrop(ctx, '#24143b');
      drawHoodie(ctx, '#110b1d', '#7c3aed', false);
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(66, 62, 28, 28);
      break;
    case 'darkness-hoodie':
      drawBackdrop(ctx, '#2e0d3a');
      drawHoodie(ctx, '#090710', '#d946ef', false);
      ctx.fillStyle = '#e879f9';
      ctx.beginPath();
      ctx.arc(80, 74, 8, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'infinity-hoodie':
      drawBackdrop(ctx, '#0e2d42');
      drawHoodie(ctx, '#0d182b', '#38bdf8', false);
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(73, 74, 7, 0, Math.PI * 2);
      ctx.arc(87, 74, 7, 0, Math.PI * 2);
      ctx.stroke();
      break;
    case 'iron-chain-hoodie':
      drawBackdrop(ctx, '#2e2418');
      drawHoodie(ctx, '#1c1917', '#94a3b8', true);
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(74, 74, 6, 0, Math.PI * 2);
      ctx.arc(86, 74, 6, 0, Math.PI * 2);
      ctx.stroke();
      break;
    case 'dimension-cutter-hoodie':
      drawBackdrop(ctx, '#0f2f3c');
      drawHoodie(ctx, '#0a1020', '#22d3ee', false);
      ctx.strokeStyle = '#67e8f9';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(62, 62);
      ctx.lineTo(98, 86);
      ctx.moveTo(98, 62);
      ctx.lineTo(62, 86);
      ctx.stroke();
      break;
    case 'elemental-sword': {
      drawBackdrop(ctx, '#08263b');
      ctx.save();
      ctx.translate(80, 80);
      ctx.rotate(-Math.PI / 5);
      const bGrad = ctx.createLinearGradient(-8, -60, 8, 18);
      bGrad.addColorStop(0, '#67e8f9');
      bGrad.addColorStop(0.5, '#0ea5e9');
      bGrad.addColorStop(1, '#1e293b');
      ctx.fillStyle = bGrad;
      ctx.beginPath();
      ctx.moveTo(0, -64);
      ctx.lineTo(13, -18);
      ctx.lineTo(10, 16);
      ctx.lineTo(-10, 16);
      ctx.lineTo(-13, -18);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(-2.5, -52, 5, 64);
      ctx.fillStyle = '#d4a348';
      ctx.fillRect(-16, 16, 32, 6);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-4, 22, 8, 28);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-16, -40);
      ctx.lineTo(10, -20);
      ctx.lineTo(-12, -2);
      ctx.lineTo(14, 10);
      ctx.stroke();
      ctx.restore();
      break;
    }
    case 'sasuke-developed-sword': {
      drawBackdrop(ctx, '#2d1245');
      ctx.save();
      ctx.translate(80, 80);
      ctx.rotate(-Math.PI / 4);
      const bladeGrad = ctx.createLinearGradient(-4, -56, 4, 20);
      bladeGrad.addColorStop(0, '#f5d0fe');
      bladeGrad.addColorStop(0.5, '#c084fc');
      bladeGrad.addColorStop(1, '#312e81');
      ctx.fillStyle = bladeGrad;
      ctx.fillRect(-3.5, -56, 7, 74);
      ctx.fillStyle = '#0f0a1a';
      ctx.fillRect(-13, 18, 26, 6);
      ctx.fillStyle = '#1e1b4b';
      ctx.fillRect(-4, 24, 8, 26);
      ctx.strokeStyle = '#60a5fa';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-14, -42);
      ctx.lineTo(8, -22);
      ctx.lineTo(-10, -4);
      ctx.lineTo(12, 10);
      ctx.stroke();
      ctx.restore();
      break;
    }
    case 'rinnegan-eye': {
      drawBackdrop(ctx, '#2a1647');
      const rg = ctx.createRadialGradient(80, 80, 4, 80, 80, 46);
      rg.addColorStop(0, '#f3e8ff');
      rg.addColorStop(0.45, '#a855f7');
      rg.addColorStop(1, '#4c1d95');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(80, 80, 44, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1e1035';
      ctx.lineWidth = 2;
      for (const r of [11, 20, 29, 38]) {
        ctx.beginPath();
        ctx.arc(80, 80, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#0f0720';
      ctx.beginPath();
      ctx.arc(80, 80, 4.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'ragna-sword': {
      drawBackdrop(ctx, '#290710');
      ctx.save();
      ctx.translate(80, 80);
      ctx.rotate(-Math.PI / 5);
      // Colossal cracked obsidian greatsword blade
      ctx.fillStyle = '#18181f';
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -64);
      ctx.lineTo(17, -26);
      ctx.lineTo(14, 15);
      ctx.lineTo(-14, 15);
      ctx.lineTo(-17, -26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Glowing crimson crack veins
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(-2.5, -52, 5, 62);
      ctx.strokeStyle = '#fb7185';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(0, -32);
      ctx.lineTo(11, -22);
      ctx.moveTo(0, -14);
      ctx.lineTo(-10, -5);
      ctx.moveTo(0, 2);
      ctx.lineTo(9, 10);
      ctx.stroke();
      // Spiked black cross-guard & chain pommel
      ctx.fillStyle = '#27272f';
      ctx.fillRect(-20, 14, 40, 7);
      ctx.fillStyle = '#14111a';
      ctx.fillRect(-4, 21, 8, 25);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 50, 7.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      break;
    }
    case 'ragna-token': {
      drawBackdrop(ctx, '#430f1e');
      const tg = ctx.createRadialGradient(80, 80, 6, 80, 80, 48);
      tg.addColorStop(0, '#fef08a');
      tg.addColorStop(0.5, '#f43f5e');
      tg.addColorStop(1, '#4c0519');
      ctx.fillStyle = tg;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i - Math.PI / 6;
        const x = 80 + Math.cos(a) * 44;
        const y = 80 + Math.sin(a) * 44;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 30px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('×2', 80, 82);
      break;
    }
    case 'toji-cursed-sword': {
      drawBackdrop(ctx, '#2b0d14');
      ctx.save();
      ctx.translate(80, 80);
      ctx.rotate(-Math.PI / 5);
      // Crimson speed aura
      const sAura = ctx.createRadialGradient(0, -14, 4, 0, -14, 58);
      sAura.addColorStop(0, 'rgba(225, 29, 72, 0.36)');
      sAura.addColorStop(0.5, 'rgba(56, 189, 248, 0.22)');
      sAura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sAura;
      ctx.fillRect(-60, -70, 120, 130);

      // Inverted Spear of Heaven serrated forked blade
      ctx.fillStyle = '#c2cddb';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(4, -64);
      ctx.lineTo(14, -36);
      ctx.lineTo(11, -10);
      ctx.lineTo(18, 6);
      ctx.lineTo(11, 14);
      ctx.lineTo(-11, 14);
      ctx.lineTo(-19, 3);
      ctx.lineTo(-10, -10);
      ctx.lineTo(-17, -26);
      ctx.lineTo(-7, -42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Luminous blue curse-nullification slot
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(-2.8, -36, 5.6, 36);

      // Brass habaki collar, dark circular tsuba, wrapped grip & chain ring
      ctx.fillStyle = '#d9a94e';
      ctx.fillRect(-9, 13, 18, 4.5);
      ctx.fillStyle = '#18181f';
      ctx.fillRect(-16, 17, 32, 6);
      ctx.fillStyle = '#111318';
      ctx.fillRect(-3.8, 23, 7.6, 23);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 51, 6.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      break;
    }
    case 'toji-hoodie': {
      drawBackdrop(ctx, '#260c13');
      drawHoodie(ctx, '#11131a', '#2b1325', false);
      const tAura = ctx.createRadialGradient(80, 70, 6, 80, 70, 56);
      tAura.addColorStop(0, 'rgba(225, 29, 72, 0.35)');
      tAura.addColorStop(1, 'rgba(225, 29, 72, 0)');
      ctx.fillStyle = tAura;
      ctx.fillRect(14, 18, 132, 118);

      // Crimson shoulder trim + diagonal Inventory Curse silhouette sash
      ctx.strokeStyle = '#fb7185';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(47, 50);
      ctx.lineTo(25, 99);
      ctx.moveTo(113, 50);
      ctx.lineTo(135, 99);
      ctx.moveTo(50, 117);
      ctx.lineTo(110, 117);
      ctx.stroke();

      ctx.strokeStyle = '#3f2c4e';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(52, 54);
      ctx.quadraticCurveTo(80, 76, 106, 102);
      ctx.stroke();
      break;
    }
    case 'coins-boost-2x-10m': {
      drawBackdrop(ctx, '#332108');
      const cg = ctx.createRadialGradient(80, 80, 6, 80, 80, 50);
      cg.addColorStop(0, '#fef08a');
      cg.addColorStop(0.55, '#eab308');
      cg.addColorStop(1, '#713f12');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(80, 80, 44, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3.5;
      ctx.stroke();
      ctx.fillStyle = '#422006';
      ctx.font = 'bold 28px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('×2', 80, 72);
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText('COINS · 10m', 80, 102);
      break;
    }
    case 'xp-boost-2x-10m': {
      drawBackdrop(ctx, '#200c36');
      const xg = ctx.createRadialGradient(80, 80, 6, 80, 80, 50);
      xg.addColorStop(0, '#f3e8ff');
      xg.addColorStop(0.5, '#a855f7');
      xg.addColorStop(1, '#3b0764');
      ctx.fillStyle = xg;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i - Math.PI / 6;
        const x = 80 + Math.cos(a) * 44;
        const y = 80 + Math.sin(a) * 44;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#d8b4fe';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 26px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('×2 XP', 80, 74);
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText('10 MIN', 80, 102);
      break;
    }
    case 's-rank-chest-rare': {
      drawBackdrop(ctx, '#2b0912');
      // Chest base
      ctx.fillStyle = '#5c1421';
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(30, 52, 100, 72, 10);
      ctx.fill();
      ctx.stroke();
      // Lid seam & gold bands
      ctx.fillStyle = '#7f1d1d';
      ctx.fillRect(30, 52, 100, 26);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(46, 52, 10, 72);
      ctx.fillRect(104, 52, 10, 72);
      ctx.fillRect(30, 76, 100, 6);
      // Crimson S-RANK clasp
      ctx.fillStyle = '#e11d48';
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(80, 80, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('S', 80, 81);
      break;
    }
    case 'muzan-token': {
      drawBackdrop(ctx, '#33060f');
      const aura = ctx.createRadialGradient(80, 80, 8, 80, 80, 56);
      aura.addColorStop(0, 'rgba(244, 63, 94, 0.55)');
      aura.addColorStop(0.65, 'rgba(136, 19, 55, 0.25)');
      aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = aura;
      ctx.fillRect(10, 10, 140, 140);

      // Crimson octagon blood crest medallion
      ctx.fillStyle = '#18060c';
      ctx.strokeStyle = '#fb7185';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI / 4) * i + Math.PI / 8;
        const x = 80 + Math.cos(a) * 44;
        const y = 80 + Math.sin(a) * 44;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#e11d48';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(80, 80, 31, 0, Math.PI * 2);
      ctx.stroke();

      // Demonic slit eye emblem inside coin
      ctx.fillStyle = '#ffe4e6';
      ctx.beginPath();
      ctx.ellipse(80, 74, 18, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#9f1239';
      ctx.beginPath();
      ctx.ellipse(80, 74, 4, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fecdd3';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('MUZAN TOKEN', 80, 104);
      break;
    }
    case 'muzan-twin-blades': {
      drawBackdrop(ctx, '#2b0510');
      const aura = ctx.createRadialGradient(80, 78, 8, 80, 78, 62);
      aura.addColorStop(0, 'rgba(225, 29, 72, 0.42)');
      aura.addColorStop(1, 'rgba(225, 29, 72, 0)');
      ctx.fillStyle = aura;
      ctx.fillRect(10, 10, 140, 140);

      // Twin crossed crimson-obsidian demon blades
      for (const dir of [-1, 1] as const) {
        ctx.save();
        ctx.translate(80, 82);
        ctx.rotate(dir * 0.56);
        // Hilt
        ctx.fillStyle = '#18181b';
        ctx.fillRect(-3.5, 22, 7, 26);
        // Crimson blood guard
        ctx.fillStyle = '#e11d48';
        ctx.fillRect(-13, 17, 26, 6);
        // Dark steel spine
        ctx.fillStyle = '#111118';
        ctx.beginPath();
        ctx.moveTo(-5, 17);
        ctx.lineTo(-4, -46);
        ctx.lineTo(0, -60);
        ctx.lineTo(6, -42);
        ctx.lineTo(5, 17);
        ctx.closePath();
        ctx.fill();
        // Glowing blood edge + jagged vein core
        ctx.strokeStyle = '#fb7185';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(0, 16);
        ctx.lineTo(0, -56);
        ctx.stroke();
        ctx.strokeStyle = '#ffe4e6';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(4, 15);
        ctx.lineTo(4, -44);
        ctx.lineTo(0, -58);
        ctx.stroke();
        ctx.restore();
      }
      break;
    }
    case 'totsuka-sword': {
      drawBackdrop(ctx, '#2a0609');
      const aura = ctx.createRadialGradient(80, 74, 8, 80, 76, 66);
      aura.addColorStop(0, 'rgba(251, 146, 60, 0.55)');
      aura.addColorStop(0.55, 'rgba(220, 38, 38, 0.3)');
      aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = aura;
      ctx.fillRect(8, 8, 144, 144);

      ctx.save();
      ctx.translate(80, 82);
      ctx.rotate(0.48);

      // Golden sake sealing gourd at hilt
      ctx.fillStyle = '#d97706';
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 38, 11, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, 21, 8, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#b91c1c';
      ctx.fillRect(-10, 27, 20, 4);

      // Sealing ring guard
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 12, 13, 0, Math.PI * 2);
      ctx.stroke();

      // Ethereal crimson-amber flame blade
      ctx.fillStyle = '#ef4444';
      ctx.shadowColor = '#f97316';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.moveTo(-6, 10);
      ctx.quadraticCurveTo(-18, -14, -10, -34);
      ctx.quadraticCurveTo(-16, -50, 0, -66);
      ctx.quadraticCurveTo(14, -48, 9, -28);
      ctx.quadraticCurveTo(16, -12, 6, 10);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.moveTo(-2.5, 9);
      ctx.quadraticCurveTo(-7, -24, 0, -56);
      ctx.quadraticCurveTo(7, -24, 2.5, 9);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.restore();
      break;
    }
    case 'itachi-shadow-m-plus': {
      return getShadowImageUrl('itachi-boss', 'M+', 0xdc2626);
    }
    case 'gojo-sword': {
      drawBackdrop(ctx, '#0b1e3b');
      const aura = ctx.createRadialGradient(80, 74, 8, 80, 76, 66);
      aura.addColorStop(0, 'rgba(56, 189, 248, 0.58)');
      aura.addColorStop(0.55, 'rgba(139, 92, 246, 0.34)');
      aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = aura;
      ctx.fillRect(8, 8, 144, 144);

      ctx.save();
      ctx.translate(80, 82);
      ctx.rotate(0.48);

      // Six-Eyes cyan pommel crystal & obsidian-wrapped hilt
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-4.5, 16, 9, 28);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.6;
      for (let wy = 20; wy <= 40; wy += 6) {
        ctx.beginPath();
        ctx.moveTo(-4.5, wy);
        ctx.lineTo(4.5, wy);
        ctx.stroke();
      }
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(0, 46, 4.5, 0, Math.PI * 2);
      ctx.fill();

      // Limitless halo ring guard
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(-13, 12, 26, 5);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 14, 14, 0, Math.PI * 2);
      ctx.stroke();

      // Luminous Limitless blade (silver edge + cyan core + violet aura edge)
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 14;
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.moveTo(-5.5, 11);
      ctx.lineTo(-4.2, -46);
      ctx.quadraticCurveTo(-2, -62, 2, -72);
      ctx.quadraticCurveTo(6, -50, 5.5, 11);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(-1.8, -58, 3.6, 68);
      ctx.fillStyle = '#a855f7';
      ctx.fillRect(3.2, -52, 2, 60);
      ctx.shadowBlur = 0;

      // Floating Hollow-Purple & Azure sparks
      ctx.fillStyle = '#7dd3fc';
      ctx.beginPath();
      ctx.arc(-14, -24, 2.8, 0, Math.PI * 2);
      ctx.arc(14, -38, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c084fc';
      ctx.beginPath();
      ctx.arc(15, -10, 2.8, 0, Math.PI * 2);
      ctx.arc(-12, -48, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      break;
    }
    case 'gojo-manga-outfit': {
      drawBackdrop(ctx, '#122645');
      // Limitless cyan & violet aura
      const aura = ctx.createRadialGradient(80, 68, 8, 80, 74, 66);
      aura.addColorStop(0, 'rgba(56, 189, 248, 0.5)');
      aura.addColorStop(0.55, 'rgba(139, 92, 246, 0.25)');
      aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = aura;
      ctx.fillRect(8, 8, 144, 144);

      // Loose pale-grey hakama pants & black waist sash
      ctx.fillStyle = '#cfd4dc';
      ctx.beginPath();
      ctx.moveTo(54, 102);
      ctx.lineTo(106, 102);
      ctx.lineTo(116, 142);
      ctx.lineTo(84, 142);
      ctx.lineTo(80, 118);
      ctx.lineTo(76, 142);
      ctx.lineTo(44, 142);
      ctx.closePath();
      ctx.fill();

      // Tight black Sukuna-fight short-sleeve shirt & bare arms
      ctx.fillStyle = '#e0b89c';
      ctx.fillRect(36, 70, 14, 34);
      ctx.fillRect(110, 70, 14, 34);

      ctx.fillStyle = '#14161b';
      ctx.beginPath();
      ctx.moveTo(46, 60);
      ctx.quadraticCurveTo(80, 52, 114, 60);
      ctx.lineTo(118, 80);
      ctx.lineTo(104, 82);
      ctx.lineTo(102, 104);
      ctx.lineTo(58, 104);
      ctx.lineTo(56, 82);
      ctx.lineTo(42, 80);
      ctx.closePath();
      ctx.fill();

      // Tied black hakama waist sash bow & ribbon tails
      ctx.fillStyle = '#0c0e13';
      ctx.fillRect(54, 101, 52, 7);
      ctx.beginPath();
      ctx.ellipse(73, 104, 6, 3.2, -0.3, 0, Math.PI * 2);
      ctx.ellipse(87, 104, 6, 3.2, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(76, 106);
      ctx.lineTo(68, 126);
      ctx.lineTo(74, 128);
      ctx.lineTo(80, 108);
      ctx.lineTo(86, 128);
      ctx.lineTo(92, 126);
      ctx.lineTo(84, 106);
      ctx.closePath();
      ctx.fill();

      // Uncovered face + neck + luminous sky-blue Six Eyes
      ctx.fillStyle = '#eacbb4';
      ctx.fillRect(72, 49, 16, 12);
      ctx.beginPath();
      ctx.arc(80, 38, 17, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#38bdf8';
      ctx.shadowColor = '#7dd3fc';
      ctx.shadowBlur = 9;
      ctx.beginPath();
      ctx.ellipse(73, 40, 3.8, 2.4, 0, 0, Math.PI * 2);
      ctx.ellipse(87, 40, 3.8, 2.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Upper lashes & confident smirk
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(68.5, 37.8);
      ctx.lineTo(77.5, 38.2);
      ctx.moveTo(82.5, 38.2);
      ctx.lineTo(91.5, 37.8);
      ctx.moveTo(75.5, 48.2);
      ctx.quadraticCurveTo(80.5, 50.2, 85, 47.4);
      ctx.stroke();

      // Spiky white Gojo hair
      ctx.fillStyle = '#f3f6fc';
      ctx.beginPath();
      ctx.moveTo(55, 36);
      ctx.lineTo(62, 19);
      ctx.lineTo(72, 24);
      ctx.lineTo(80, 12);
      ctx.lineTo(88, 24);
      ctx.lineTo(99, 18);
      ctx.lineTo(105, 36);
      ctx.lineTo(95, 31);
      ctx.lineTo(86, 37);
      ctx.lineTo(80, 29);
      ctx.lineTo(74, 37);
      ctx.lineTo(65, 31);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'weak-e-hoodie':
      drawBackdrop(ctx, '#1e242c');
      drawHoodie(ctx, '#475569', '#334155', false);
      break;
    case 'weak-e-sword':
      drawBackdrop(ctx, '#1c2128');
      drawSword(ctx, '#94a3b8', '#64748b', '#475569', false);
      break;
    case 'exclusive-royal-hoodie':
      drawBackdrop(ctx, '#240b3d');
      drawHoodie(ctx, '#2e1065', '#f59e0b', true);
      break;
    case 'upgrade-token': {
      drawBackdrop(ctx, '#26143b');
      const g = ctx.createRadialGradient(80, 74, 8, 80, 76, 56);
      g.addColorStop(0, 'rgba(251, 191, 36, 0.5)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(10, 10, 140, 140);
      ctx.fillStyle = '#f59e0b';
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(80, 80, 38, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#451a03';
      ctx.beginPath();
      ctx.moveTo(80, 52);
      ctx.lineTo(100, 76);
      ctx.lineTo(89, 76);
      ctx.lineTo(89, 104);
      ctx.lineTo(71, 104);
      ctx.lineTo(71, 76);
      ctx.lineTo(60, 76);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'lucky-box-k':
    case 'lucky-box-sss': {
      const isK = itemId === 'lucky-box-k';
      drawBackdrop(ctx, isK ? '#2d0a24' : '#1b1136');
      ctx.fillStyle = isK ? '#be123c' : '#7c3aed';
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 4;
      ctx.fillRect(36, 52, 88, 66);
      ctx.strokeRect(36, 52, 88, 66);
      ctx.fillStyle = isK ? '#9f1239' : '#6d28d9';
      ctx.fillRect(30, 38, 100, 22);
      ctx.strokeRect(30, 38, 100, 22);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(72, 38, 16, 80);
      ctx.font = 'bold 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fef08a';
      ctx.fillText(isK ? 'K' : 'SSS', 80, 96);
      break;
    }
    case 'citadel-mat-sword-t1':
    case 'citadel-mat-sword-t2':
    case 'citadel-mat-sword-t3': {
      const tier = itemId.endsWith('t3') ? 3 : itemId.endsWith('t2') ? 2 : 1;
      const accent = tier === 3 ? '#f43f5e' : tier === 2 ? '#c084fc' : '#38bdf8';
      drawBackdrop(ctx, tier === 3 ? '#2c0918' : tier === 2 ? '#1e0e33' : '#0f2238');
      ctx.fillStyle = accent;
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(80, 24);
      ctx.lineTo(106, 68);
      ctx.lineTo(94, 128);
      ctx.lineTo(66, 128);
      ctx.lineTo(54, 68);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`T${tier}`, 80, 86);
      break;
    }
    case 'citadel-mat-shadow-t1':
    case 'citadel-mat-shadow-t2':
    case 'citadel-mat-shadow-t3': {
      const tier = itemId.endsWith('t3') ? 3 : itemId.endsWith('t2') ? 2 : 1;
      const accent = tier === 3 ? '#ef4444' : tier === 2 ? '#a855f7' : '#6366f1';
      drawBackdrop(ctx, '#0d071b');
      const g = ctx.createRadialGradient(80, 80, 8, 80, 80, 56);
      g.addColorStop(0, accent);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(10, 10, 140, 140);
      ctx.strokeStyle = '#e9d5ff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(80, 80, 32, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(80, 80, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`ظل ${tier}`, 80, 85);
      break;
    }
    case 'citadel-mat-armor-t1':
    case 'citadel-mat-armor-t2':
    case 'citadel-mat-armor-t3': {
      const tier = itemId.endsWith('t3') ? 3 : itemId.endsWith('t2') ? 2 : 1;
      const accent = tier === 3 ? '#a855f7' : tier === 2 ? '#f43f5e' : '#94a3b8';
      drawBackdrop(ctx, '#161322');
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = accent;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(42, 42);
      ctx.lineTo(118, 42);
      ctx.lineTo(110, 96);
      ctx.lineTo(80, 128);
      ctx.lineTo(50, 96);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`درع ${tier}`, 80, 86);
      break;
    }
    case 'citadel-mat-skill-t1':
    case 'citadel-mat-skill-t2':
    case 'citadel-mat-skill-t3': {
      const tier = itemId.endsWith('t3') ? 3 : itemId.endsWith('t2') ? 2 : 1;
      const accent = tier === 3 ? '#facc15' : tier === 2 ? '#22d3ee' : '#34d399';
      drawBackdrop(ctx, '#0c1c28');
      ctx.strokeStyle = accent;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(80, 80, 38, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(80, 80);
      ctx.lineTo(80, 52);
      ctx.moveTo(80, 80);
      ctx.lineTo(100, 92);
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`CDR ${tier}`, 80, 134);
      break;
    }
    case 'citadel-chest-rare':
    case 'citadel-chest-epic':
    case 'citadel-chest-legendary':
    case 'citadel-chest-secret':
    case 'citadel-sasuke-chest':
    case 'citadel-chest-eclipse-50': {
      const isSasuke = itemId === 'citadel-sasuke-chest';
      const isEclipse50 = itemId === 'citadel-chest-eclipse-50';
      const isSecret = itemId === 'citadel-chest-secret';
      const isLeg = itemId === 'citadel-chest-legendary';
      const isEpic = itemId === 'citadel-chest-epic';
      drawBackdrop(
        ctx,
        isEclipse50 ? '#071c26' : isSasuke ? '#2b0612' : isSecret ? '#180624' : isLeg ? '#261708' : isEpic ? '#1c0e33' : '#0f2338',
      );
      const bodyColor = isEclipse50
        ? '#0e7490'
        : isSasuke
          ? '#991b1b'
          : isSecret
            ? '#4c1d95'
            : isLeg
              ? '#b45309'
              : isEpic
                ? '#6d28d9'
                : '#1d4ed8';
      const trimColor = isEclipse50 ? '#67e8f9' : isSasuke ? '#f87171' : isSecret ? '#f472b6' : '#facc15';
      ctx.fillStyle = bodyColor;
      ctx.strokeStyle = trimColor;
      ctx.lineWidth = 3.5;
      ctx.fillRect(32, 54, 96, 66);
      ctx.strokeRect(32, 54, 96, 66);
      ctx.fillRect(26, 38, 108, 22);
      ctx.strokeRect(26, 38, 108, 22);
      ctx.fillStyle = trimColor;
      ctx.fillRect(72, 38, 16, 82);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        isEclipse50 ? 'ECLIPSE' : isSasuke ? 'SASUKE' : isSecret ? 'SECRET' : isLeg ? 'LEGEND' : isEpic ? 'EPIC' : 'RARE',
        80,
        98,
      );
      break;
    }
    case 'citadel-artifact-abyssal-heart':
    case 'citadel-artifact-susanoo-fragment':
    case 'citadel-artifact-uchiha-crest': {
      const isUchiha = itemId === 'citadel-artifact-uchiha-crest';
      const isSusanoo = itemId === 'citadel-artifact-susanoo-fragment';
      drawBackdrop(ctx, isUchiha ? '#280710' : isSusanoo ? '#1e0b36' : '#0f1c2e');
      const color = isUchiha ? '#ef4444' : isSusanoo ? '#c084fc' : '#38bdf8';
      ctx.fillStyle = color;
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(80, 26);
      ctx.lineTo(120, 80);
      ctx.lineTo(80, 134);
      ctx.lineTo(40, 80);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#090710';
      ctx.beginPath();
      ctx.arc(80, 80, 14, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'damascus-silk':
    default:
      drawBackdrop(ctx, '#382c1a');
      drawSilkThread(ctx);
      break;
  }

  const url = canvas.toDataURL('image/png');
  cache.set(itemId, url);
  return url;
}

export function getShadowImageUrl(sourceId: string, rank: string, accentHex: number): string {
  const key = `shadow:${sourceId}:${rank}`;
  const cached = cache.get(key);
  if (cached) return cached;

  if (typeof document === 'undefined') return '';
  const [canvas, ctx] = makeCtx();
  const hex = `#${accentHex.toString(16).padStart(6, '0')}`;

  // Dark abyssal purple-black backdrop
  const bg = ctx.createRadialGradient(80, 74, 8, 80, 80, 96);
  bg.addColorStop(0, `${hex}66`);
  bg.addColorStop(0.55, '#190f2b');
  bg.addColorStop(1, '#08060e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 160, 160);

  ctx.strokeStyle = 'rgba(168, 85, 247, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(4, 4, 152, 152);

  // Outer glowing shadow summoning seal
  ctx.strokeStyle = hex;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(80, 82, 52, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(233, 213, 255, 0.32)';
  ctx.lineWidth = 1.2;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.arc(80, 82, 43, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Shadow warrior or Susanoo skull silhouette
  if (sourceId === 'itachi-boss') {
    // Dark crimson chakra aura + ivory-gold Susanoo skull silhouette matching reference art
    ctx.fillStyle = 'rgba(220, 38, 38, 0.34)';
    ctx.beginPath();
    ctx.moveTo(30, 134);
    ctx.quadraticCurveTo(42, 34, 80, 18);
    ctx.quadraticCurveTo(118, 34, 130, 134);
    ctx.closePath();
    ctx.fill();

    // Ivory skeletal cranium + jaw & collarbones
    ctx.fillStyle = '#f5e1b8';
    ctx.strokeStyle = '#991b1b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(80, 56, 22, Math.PI, 0, false);
    ctx.lineTo(100, 74);
    ctx.lineTo(92, 86);
    ctx.lineTo(68, 86);
    ctx.lineTo(60, 74);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Ribcage shoulders
    ctx.strokeStyle = '#f3d8a0';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(48, 92);
    ctx.quadraticCurveTo(80, 82, 112, 92);
    ctx.moveTo(52, 106);
    ctx.quadraticCurveTo(80, 98, 108, 106);
    ctx.stroke();

    // Hollow crimson eye sockets + Akatsuki cloak figure at center
    ctx.fillStyle = '#b91c1c';
    ctx.shadowColor = '#ef4444';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.ellipse(72, 60, 5.2, 4.2, -0.1, 0, Math.PI * 2);
    ctx.ellipse(88, 60, 5.2, 4.2, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Itachi cloaked silhouette below skull
    ctx.fillStyle = '#111116';
    ctx.beginPath();
    ctx.moveTo(64, 134);
    ctx.lineTo(69, 98);
    ctx.lineTo(80, 92);
    ctx.lineTo(91, 98);
    ctx.lineTo(96, 134);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(76, 114, 2.4, 0, Math.PI * 2);
    ctx.arc(85, 122, 2.4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#090710';
    ctx.beginPath();
    ctx.moveTo(46, 134);
    ctx.lineTo(56, 78);
    ctx.lineTo(48, 66);
    ctx.lineTo(66, 56);
    ctx.lineTo(68, 42);
    ctx.lineTo(80, 32);
    ctx.lineTo(92, 42);
    ctx.lineTo(94, 56);
    ctx.lineTo(112, 66);
    ctx.lineTo(104, 78);
    ctx.lineTo(114, 134);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = hex;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Glowing twin eyes
    ctx.fillStyle =
      sourceId === 'm-rank-gojo'
        ? '#38bdf8'
        : sourceId === 'itachi-boss'
          ? '#ef4444'
          : sourceId === 'muzan-guard' || sourceId === 'k-plus-boss'
            ? '#fb7185'
            : sourceId === 'toji-boss'
              ? '#e11d48'
              : sourceId === 'ragna-boss'
                ? '#fb7185'
                : sourceId === 'sasuke-boss' || sourceId === 'citadel-boss-30'
                  ? '#ef4444'
                  : sourceId === 'citadel-boss-40'
                    ? '#f43f5e'
                    : sourceId === 'citadel-boss-50' || sourceId.startsWith('citadel-mob-f4')
                      ? '#22d3ee'
                      : sourceId === 'elemental-monster'
                        ? '#38bdf8'
                        : '#e9d5ff';
    ctx.shadowColor = hex;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.ellipse(73, 51, 4.5, 2.3, -0.15, 0, Math.PI * 2);
    ctx.ellipse(87, 51, 4.5, 2.3, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  // Rank crest badge at top-right
  ctx.fillStyle = 'rgba(13, 8, 24, 0.92)';
  ctx.strokeStyle = hex;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(108, 12, 38, 24, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#f8f6ff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(rank, 127, 25);

  const url = canvas.toDataURL('image/png');
  cache.set(key, url);
  return url;
}
