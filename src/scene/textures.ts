import * as THREE from 'three';

export interface ProceduralTextureSet {
  leatherMap: THREE.CanvasTexture;
  leatherBump: THREE.CanvasTexture;
  stoneMap: THREE.CanvasTexture;
  stoneBump: THREE.CanvasTexture;
  mosaicFloorMap: THREE.CanvasTexture;
  grassMap: THREE.CanvasTexture;
  grassBump: THREE.CanvasTexture;
  pageEdgeMap: THREE.CanvasTexture;
  pageSpreadLeftMap: THREE.CanvasTexture;
  pageSpreadRightMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  glowSpriteMap: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not initialize 2D canvas context');
  return [canvas, ctx];
}

function pseudoNoise(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = anisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

function drawArabesquePetal(
  ctx: CanvasRenderingContext2D,
  radius: number,
  width: number,
  color: string,
  lineWidth = 2.5
) {
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  ctx.moveTo(0, -radius * 0.28);
  ctx.bezierCurveTo(width, -radius * 0.55, width * 0.65, -radius * 0.88, 0, -radius);
  ctx.bezierCurveTo(-width * 0.65, -radius * 0.88, -width, -radius * 0.55, 0, -radius * 0.28);
  ctx.stroke();
}

function createLeatherMaps(anisotropy: number): {
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const size = 1024;
  const [c, ctx] = makeCanvas(size, size);
  const [bc, bctx] = makeCanvas(size, size);
  const rand = pseudoNoise(1429);

  // Matte charcoal obsidian heirloom leather base matching #161616 editorial canvas
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#141413');
  grad.addColorStop(0.5, '#22211f');
  grad.addColorStop(1, '#121211');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  // Fine tactile pebble grain
  for (let i = 0; i < 18000; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 0.8 + rand() * 2.1;
    const shade = rand() > 0.5 ? 236 : 8;
    ctx.fillStyle = `rgba(${shade}, ${shade > 20 ? 229 : 8}, ${shade > 20 ? 213 : 8}, ${0.02 + rand() * 0.036})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    const bv = Math.floor(95 + rand() * 65);
    bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bctx.beginPath();
    bctx.arc(x, y, r, 0, Math.PI * 2);
    bctx.fill();
  }

  // Spine recess shading
  const spineShade = ctx.createLinearGradient(0, 0, 145, 0);
  spineShade.addColorStop(0, 'rgba(6, 6, 6, 0.72)');
  spineShade.addColorStop(1, 'rgba(6, 6, 6, 0)');
  ctx.fillStyle = spineShade;
  ctx.fillRect(0, 0, 145, size);

  // Triple hairline bone-ivory borders
  const drawFrame = (context: CanvasRenderingContext2D, color: string, width: number, pad: number) => {
    context.strokeStyle = color;
    context.lineWidth = width;
    context.strokeRect(pad, pad, size - pad * 2, size - pad * 2);
  };
  drawFrame(ctx, '#ece5d5', 7, 62);
  drawFrame(ctx, 'rgba(236, 229, 213, 0.58)', 2.2, 82);
  drawFrame(ctx, 'rgba(236, 229, 213, 0.34)', 1.5, 96);
  drawFrame(bctx, '#383838', 9, 62);
  drawFrame(bctx, '#505050', 3, 82);

  // Four interlocking square-knot / arabesque corners in bone ivory
  const corners: Array<[number, number, number]> = [
    [98, 98, 0],
    [size - 98, 98, Math.PI / 2],
    [size - 98, size - 98, Math.PI],
    [98, size - 98, -Math.PI / 2],
  ];
  for (const [cx, cy, rot] of corners) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.strokeStyle = '#ece5d5';
    ctx.lineWidth = 2.6;
    ctx.strokeRect(0, 0, 74, 74);
    ctx.strokeRect(48, 48, 42, 42);
    ctx.beginPath();
    ctx.moveTo(0, 128);
    ctx.bezierCurveTo(18, 64, 64, 18, 128, 0);
    ctx.stroke();

    ctx.fillStyle = '#ece5d5';
    ctx.beginPath();
    ctx.arc(32, 32, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Grand central arabesque mandala rosette
  const midX = size * 0.51;
  const midY = size * 0.49;
  ctx.save();
  ctx.translate(midX, midY);
  bctx.save();
  bctx.translate(midX, midY);

  // 16 outer celestial filigree petals in crisp bone ivory
  for (let i = 0; i < 16; i++) {
    ctx.save();
    ctx.rotate((i / 16) * Math.PI * 2);
    drawArabesquePetal(ctx, 255, 42, i % 2 === 0 ? '#ece5d5' : 'rgba(236, 229, 213, 0.5)', i % 2 === 0 ? 2.6 : 1.6);
    ctx.restore();

    bctx.save();
    bctx.rotate((i / 16) * Math.PI * 2);
    drawArabesquePetal(bctx, 255, 42, '#404040', 3.5);
    bctx.restore();
  }

  // Inner concentric bone rings
  ctx.fillStyle = '#141413';
  ctx.beginPath();
  ctx.arc(0, 0, 172, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#ece5d5';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 172, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(236, 229, 213, 0.55)';
  ctx.lineWidth = 1.8;
  ctx.setLineDash([6, 8]);
  ctx.beginPath();
  ctx.arc(0, 0, 152, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Editorial bone-ivory monogram
  ctx.fillStyle = '#ece5d5';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 104px Georgia, serif';
  ctx.fillText('DA', 0, -18);

  ctx.fillStyle = '#dfd8c7';
  ctx.font = '600 28px Georgia, serif';
  ctx.fillText('DANERO ARAMA', 0, 68);

  ctx.fillStyle = 'rgba(236, 229, 213, 0.7)';
  ctx.font = '400 17px monospace';
  ctx.fillText('CHRONICLE · MMXXVI', 0, 106);

  bctx.fillStyle = '#2d2d2d';
  bctx.textAlign = 'center';
  bctx.textBaseline = 'middle';
  bctx.font = '700 104px Georgia, serif';
  bctx.fillText('DA', 0, -18);

  ctx.restore();
  bctx.restore();

  // Horizontal filigree rules above & below medallion
  ctx.strokeStyle = 'rgba(236, 229, 213, 0.52)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(210, 165);
  ctx.lineTo(830, 165);
  ctx.moveTo(210, 845);
  ctx.lineTo(830, 845);
  ctx.stroke();

  ctx.fillStyle = 'rgba(236, 229, 213, 0.8)';
  ctx.textAlign = 'center';
  ctx.font = 'italic 26px Georgia, serif';
  ctx.fillText('Full-Stack Developer', midX, 892);

  return {
    map: finalizeTexture(c, true, anisotropy),
    bump: finalizeTexture(bc, false, anisotropy),
  };
}

function createStoneMaps(anisotropy: number): {
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const size = 512;
  const [c, ctx] = makeCanvas(size, size);
  const [bc, bctx] = makeCanvas(size, size);
  const rand = pseudoNoise(9871);

  ctx.fillStyle = '#5a5751';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 2) {
    const alpha = 0.045 + rand() * 0.075;
    ctx.fillStyle = rand() > 0.5 ? '#757169' : '#3a3834';
    ctx.globalAlpha = alpha;
    ctx.fillRect(0, y, size, 1 + rand() * 3);
    const bv = Math.floor(105 + rand() * 48);
    bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bctx.fillRect(0, y, size, 1 + rand() * 2);
  }
  ctx.globalAlpha = 1;

  for (let i = 0; i < 2800; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 1 + rand() * 4;
    const h = 1 + rand() * 2;
    ctx.fillStyle =
      rand() > 0.84 ? 'rgba(236, 229, 213, 0.08)' : `rgba(22, 22, 20, ${0.09 + rand() * 0.14})`;
    ctx.fillRect(x, y, w, h);

    const bv = Math.floor(50 + rand() * 120);
    bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bctx.fillRect(x, y, w, h);
  }

  return {
    map: finalizeTexture(c, true, anisotropy, 2, 2),
    bump: finalizeTexture(bc, false, anisotropy, 2, 2),
  };
}

function createMosaicFloorMap(anisotropy: number): THREE.CanvasTexture {
  const size = 1024;
  const [c, ctx] = makeCanvas(size, size);
  const cx = size / 2;
  const cy = size / 2;

  // Ash-charcoal architectural marble mosaic with bone-ivory geometric rings
  const grad = ctx.createRadialGradient(cx, cy, 40, cx, cy, size * 0.5);
  grad.addColorStop(0, '#3e3d3a');
  grad.addColorStop(0.55, '#2b2a28');
  grad.addColorStop(1, '#1d1d1b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.save();
  ctx.translate(cx, cy);

  // Concentric inlaid bone-ivory & dark carved stone rings
  const rings = [465, 435, 360, 342, 250, 232];
  rings.forEach((r, idx) => {
    ctx.strokeStyle = idx % 2 === 0 ? 'rgba(236, 229, 213, 0.72)' : 'rgba(236, 229, 213, 0.25)';
    ctx.lineWidth = idx === 0 || idx === 2 ? 6 : 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  });

  // 16-pointed celestial star mosaic radiating outward
  for (let i = 0; i < 16; i++) {
    ctx.save();
    ctx.rotate((i / 16) * Math.PI * 2);
    drawArabesquePetal(ctx, 428, 52, i % 2 === 0 ? 'rgba(236, 229, 213, 0.58)' : 'rgba(236, 229, 213, 0.2)', 2.5);
    ctx.strokeStyle = 'rgba(236, 229, 213, 0.34)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -230);
    ctx.lineTo(0, -435);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
  return finalizeTexture(c, true, anisotropy);
}

function createGrassMaps(anisotropy: number): {
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const size = 512;
  const [c, ctx] = makeCanvas(size, size);
  const [bc, bctx] = makeCanvas(size, size);
  const rand = pseudoNoise(5531);

  // Monochrome nocturnal charcoal-stone garden ground matching #161616
  ctx.fillStyle = '#1b1b1a';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#787878';
  bctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 480; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 10 + rand() * 38;
    const palette = ['#161615', '#21211f', '#282724', '#131312'];
    ctx.fillStyle = palette[Math.floor(rand() * palette.length)];
    ctx.globalAlpha = 0.28 + rand() * 0.24;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  for (let i = 0; i < 7200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 3 + rand() * 8;
    const angle = (rand() - 0.5) * 1.4;
    ctx.strokeStyle = rand() > 0.35 ? 'rgba(68, 67, 62, 0.34)' : 'rgba(130, 126, 114, 0.2)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.sin(angle) * len, y - Math.cos(angle) * len);
    ctx.stroke();

    const bv = Math.floor(95 + rand() * 85);
    bctx.strokeStyle = `rgb(${bv},${bv},${bv})`;
    bctx.beginPath();
    bctx.moveTo(x, y);
    bctx.lineTo(x + Math.sin(angle) * len, y - Math.cos(angle) * len);
    bctx.stroke();
  }

  return {
    map: finalizeTexture(c, true, anisotropy, 12, 12),
    bump: finalizeTexture(bc, false, anisotropy, 12, 12),
  };
}

function createPageEdgeMap(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  const rand = pseudoNoise(3321);
  ctx.fillStyle = '#dcd5c5';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    const shade = 205 + Math.floor(rand() * 34);
    ctx.fillStyle = `rgb(${shade}, ${shade - 4}, ${shade - 12})`;
    ctx.fillRect(0, y, 256, 1);
  }
  return finalizeTexture(c, true, anisotropy);
}

function createOpenPageMap(side: 'left' | 'right', anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 700);
  const grad = ctx.createLinearGradient(side === 'left' ? 512 : 0, 0, side === 'left' ? 0 : 512, 0);
  grad.addColorStop(0, '#fffef9');
  grad.addColorStop(0.32, '#f2ecde');
  grad.addColorStop(1, '#dfd8c7');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 700);

  const gx = side === 'left' ? 512 : 0;
  const glow = ctx.createRadialGradient(gx, 350, 10, gx, 350, 410);
  glow.addColorStop(0, 'rgba(255, 253, 246, 0.96)');
  glow.addColorStop(0.55, 'rgba(236, 229, 213, 0.4)');
  glow.addColorStop(1, 'rgba(236, 229, 213, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 512, 700);

  // Archival charcoal double hairline page border
  ctx.strokeStyle = 'rgba(28, 28, 26, 0.55)';
  ctx.lineWidth = 2.6;
  ctx.strokeRect(34, 38, 444, 624);
  ctx.lineWidth = 1.1;
  ctx.strokeRect(46, 50, 420, 600);

  ctx.save();
  ctx.translate(256, 350);
  for (let i = 0; i < 8; i++) {
    ctx.save();
    ctx.rotate((i / 8) * Math.PI * 2);
    drawArabesquePetal(ctx, 118, 22, 'rgba(28, 28, 26, 0.24)', 1.5);
    ctx.restore();
  }
  ctx.restore();

  ctx.fillStyle = 'rgba(22, 22, 20, 0.72)';
  ctx.textAlign = 'center';
  if (side === 'left') {
    ctx.save();
    ctx.translate(256, 350);
    ctx.rotate(Math.PI);
    ctx.font = '600 28px Georgia, serif';
    ctx.fillText('The Deck', 0, -200);
    ctx.font = 'italic 18px Georgia, serif';
    ctx.fillStyle = 'rgba(42, 40, 36, 0.7)';
    ctx.fillText('React · Next.js · TypeScript', 0, -162);
    ctx.restore();
  } else {
    ctx.font = '600 32px Georgia, serif';
    ctx.fillText('Danero Arama', 256, 152);
    ctx.font = 'italic 20px Georgia, serif';
    ctx.fillStyle = 'rgba(42, 40, 36, 0.7)';
    ctx.fillText('Chronicle · MMXXVI', 256, 192);
  }

  return finalizeTexture(c, true, anisotropy);
}

function createContactShadowMap(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  const grad = ctx.createRadialGradient(128, 128, 8, 128, 128, 120);
  grad.addColorStop(0, 'rgba(4, 4, 4, 0.85)');
  grad.addColorStop(0.5, 'rgba(4, 4, 4, 0.4)');
  grad.addColorStop(1, 'rgba(4, 4, 4, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function createGlowSpriteMap(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255, 254, 248, 1)');
  grad.addColorStop(0.28, 'rgba(236, 229, 213, 0.85)');
  grad.addColorStop(0.65, 'rgba(204, 196, 178, 0.24)');
  grad.addColorStop(1, 'rgba(204, 196, 178, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(renderer: THREE.WebGLRenderer): ProceduralTextureSet {
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const leather = createLeatherMaps(anisotropy);
  const stone = createStoneMaps(anisotropy);
  const mosaicFloorMap = createMosaicFloorMap(anisotropy);
  const grass = createGrassMaps(anisotropy);
  const pageEdgeMap = createPageEdgeMap(anisotropy);
  const pageSpreadLeftMap = createOpenPageMap('left', anisotropy);
  const pageSpreadRightMap = createOpenPageMap('right', anisotropy);
  const contactShadowMap = createContactShadowMap();
  const glowSpriteMap = createGlowSpriteMap();

  const all: THREE.Texture[] = [
    leather.map,
    leather.bump,
    stone.map,
    stone.bump,
    mosaicFloorMap,
    grass.map,
    grass.bump,
    pageEdgeMap,
    pageSpreadLeftMap,
    pageSpreadRightMap,
    contactShadowMap,
    glowSpriteMap,
  ];

  return {
    leatherMap: leather.map,
    leatherBump: leather.bump,
    stoneMap: stone.map,
    stoneBump: stone.bump,
    mosaicFloorMap,
    grassMap: grass.map,
    grassBump: grass.bump,
    pageEdgeMap,
    pageSpreadLeftMap,
    pageSpreadRightMap,
    contactShadowMap,
    glowSpriteMap,
    dispose: () => {
      for (const tex of all) {
        tex.dispose();
      }
    },
  };
}
