import * as THREE from 'three';
import { COLOR_GROUP_HEX } from '../../shared/boardData';
import { BoardThemeConfig } from '../../shared/theme';
import { BoardSpace, Language } from '../../shared/types';

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines = 2): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  if (lines.length === maxLines && words.join(' ') !== lines.join(' ')) {
    let last = lines[maxLines - 1];
    while (last.length > 3 && ctx.measureText(`${last}…`).width > maxWidth) {
      last = last.slice(0, -1);
    }
    if (!last.endsWith('…')) lines[maxLines - 1] = `${last}…`;
  }
  return lines;
}

function drawGlyph(
  ctx: CanvasRenderingContext2D,
  type: BoardSpace['type'],
  cx: number,
  cy: number,
  size: number,
  accentHex: string
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.lineWidth = Math.max(3, size * 0.11);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  switch (type) {
    case 'go': {
      ctx.fillStyle = '#17B890';
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.56, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFF8EA';
      ctx.beginPath();
      ctx.moveTo(size * 0.25, 0);
      ctx.lineTo(-size * 0.26, 0);
      ctx.moveTo(-size * 0.06, -size * 0.22);
      ctx.lineTo(-size * 0.28, 0);
      ctx.lineTo(-size * 0.06, size * 0.22);
      ctx.stroke();
      break;
    }
    case 'jail': {
      ctx.strokeStyle = '#F4C76B';
      ctx.fillStyle = 'rgba(244,199,107,0.16)';
      const r = size * 0.48;
      ctx.fillRect(-r, -r, r * 2, r * 2);
      ctx.strokeRect(-r, -r, r * 2, r * 2);
      for (const offset of [-r * 0.45, 0, r * 0.45]) {
        ctx.beginPath();
        ctx.moveTo(offset, -r);
        ctx.lineTo(offset, r);
        ctx.stroke();
      }
      break;
    }
    case 'freeparking': {
      ctx.strokeStyle = '#24D6C5';
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.46, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#24D6C5';
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.16, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'gotojail': {
      ctx.fillStyle = '#FF786F';
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFF8EA';
      ctx.beginPath();
      ctx.moveTo(-size * 0.22, -size * 0.22);
      ctx.lineTo(size * 0.22, size * 0.22);
      ctx.moveTo(size * 0.22, -size * 0.22);
      ctx.lineTo(-size * 0.22, size * 0.22);
      ctx.stroke();
      break;
    }
    case 'chance': {
      ctx.fillStyle = '#6941C6';
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.48, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F4C76B';
      ctx.font = `bold ${Math.round(size * 0.72)}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', 0, 2);
      break;
    }
    case 'community': {
      ctx.fillStyle = '#24D6C5';
      ctx.beginPath();
      ctx.roundRect(-size * 0.45, -size * 0.34, size * 0.9, size * 0.68, size * 0.14);
      ctx.fill();
      ctx.strokeStyle = '#10172A';
      ctx.strokeRect(-size * 0.18, -size * 0.12, size * 0.36, size * 0.24);
      break;
    }
    case 'railroad': {
      ctx.fillStyle = '#94A3B8';
      ctx.beginPath();
      ctx.roundRect(-size * 0.36, -size * 0.4, size * 0.72, size * 0.76, size * 0.14);
      ctx.fill();
      ctx.fillStyle = '#10172A';
      ctx.fillRect(-size * 0.22, -size * 0.24, size * 0.44, size * 0.24);
      ctx.fillStyle = '#F4C76B';
      ctx.beginPath();
      ctx.arc(-size * 0.16, size * 0.18, size * 0.08, 0, Math.PI * 2);
      ctx.arc(size * 0.16, size * 0.18, size * 0.08, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'utility': {
      ctx.fillStyle = '#F4C76B';
      ctx.beginPath();
      ctx.moveTo(size * 0.08, -size * 0.48);
      ctx.lineTo(-size * 0.28, size * 0.05);
      ctx.lineTo(0, size * 0.05);
      ctx.lineTo(-size * 0.08, size * 0.48);
      ctx.lineTo(size * 0.28, -size * 0.05);
      ctx.lineTo(0, -size * 0.05);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'tax': {
      ctx.strokeStyle = '#FF786F';
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.44, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#FF786F';
      ctx.font = `bold ${Math.round(size * 0.6)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('$', 0, 2);
      break;
    }
    default: {
      ctx.fillStyle = accentHex;
      ctx.fillRect(-size * 0.2, -size * 0.2, size * 0.4, size * 0.4);
    }
  }
  ctx.restore();
}

export function createSpaceTileTexture(
  space: BoardSpace,
  language: Language,
  themeCfg: BoardThemeConfig,
  isCorner: boolean,
  anisotropy = 4
): THREE.CanvasTexture {
  const width = isCorner ? 320 : 220;
  const height = 320;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  const isLightBoard = themeCfg.id === 'ivory_marble';
  const tileBg =
    space.type === 'chance'
      ? isLightBoard
        ? '#EDE9FE'
        : '#1F1842'
      : space.type === 'community'
      ? isLightBoard
        ? '#E6FFFA'
        : '#102D3A'
      : space.type === 'go'
      ? isLightBoard
        ? '#ECFDF5'
        : '#112E2B'
      : isLightBoard
      ? themeCfg.tileLightHex
      : themeCfg.tileDarkHex;

  const textColor = isLightBoard ? '#10172A' : '#FFF8EA';
  const mutedText = isLightBoard ? '#475569' : '#CBD5E1';

  ctx.fillStyle = tileBg;
  ctx.fillRect(0, 0, width, height);

  // Subtle top highlight & outer hairline
  ctx.strokeStyle = isLightBoard ? 'rgba(16,23,42,0.18)' : 'rgba(255,248,234,0.14)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, width - 4, height - 4);

  if (space.type === 'property' && space.colorGroup) {
    const bandHex = COLOR_GROUP_HEX[space.colorGroup];
    ctx.fillStyle = bandHex;
    ctx.fillRect(4, 4, width - 8, 64);

    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(4, 4, width - 8, 12);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(4, 64, width - 8, 4);
  }

  if (isCorner) {
    drawGlyph(ctx, space.type, width / 2, 118, 86, themeCfg.accentHex);

    ctx.fillStyle = textColor;
    ctx.font = '700 28px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const lines = wrapLines(ctx, space.names[language], width - 34, 2);
    lines.forEach((line, idx) => {
      ctx.fillText(line, width / 2, 224 + idx * 32);
    });

    if (space.type === 'go') {
      ctx.fillStyle = '#17B890';
      ctx.font = '800 22px monospace';
      ctx.fillText('+$200', width / 2, 286);
    }
  } else {
    const startY = space.type === 'property' ? 116 : 92;
    if (space.type !== 'property') {
      drawGlyph(ctx, space.type, width / 2, 74, 58, themeCfg.accentHex);
    }

    ctx.fillStyle = textColor;
    ctx.font = '700 23px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const titleY = space.type === 'property' ? startY + 26 : 168;
    const lines = wrapLines(ctx, space.names[language], width - 26, 2);
    lines.forEach((line, idx) => {
      ctx.fillText(line, width / 2, titleY + idx * 28);
    });

    if (space.price || space.taxAmount) {
      ctx.fillStyle = space.taxAmount ? '#FF786F' : mutedText;
      ctx.font = '700 24px "JetBrains Mono", monospace';
      ctx.fillText(`$${space.price ?? space.taxAmount}`, width / 2, 278);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = anisotropy;
  texture.needsUpdate = true;
  return texture;
}

export function createCenterBoardTexture(
  themeCfg: BoardThemeConfig,
  anisotropy = 4
): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const isLight = themeCfg.id === 'ivory_marble';
  const grad = ctx.createRadialGradient(size / 2, size / 2, 60, size / 2, size / 2, size * 0.72);
  grad.addColorStop(0, isLight ? '#FFF8EA' : themeCfg.surfaceHex);
  grad.addColorStop(1, isLight ? '#E6DAC6' : themeCfg.centerHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle architectural grid lines
  ctx.strokeStyle = isLight ? 'rgba(16,23,42,0.06)' : 'rgba(255,248,234,0.05)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 9; i++) {
    const pos = (size / 9) * i;
    ctx.beginPath();
    ctx.moveTo(pos, 24);
    ctx.lineTo(pos, size - 24);
    ctx.moveTo(24, pos);
    ctx.lineTo(size - 24, pos);
    ctx.stroke();
  }

  // Outer gold/accent double pinstripe
  ctx.strokeStyle = themeCfg.accentHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(24, 24, size - 48, size - 48);
  ctx.lineWidth = 2;
  ctx.globalAlpha = 0.45;
  ctx.strokeRect(38, 38, size - 76, size - 76);
  ctx.globalAlpha = 1;

  // Center angled Chance & Treasury deck pads
  ctx.save();
  ctx.translate(220, size - 220);
  ctx.rotate(-0.35);
  ctx.strokeStyle = '#6941C6';
  ctx.fillStyle = 'rgba(105,65,198,0.14)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(-84, -112, 168, 224, 18);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = isLight ? '#6941C6' : '#F4C76B';
  ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FORTUNE', 0, 8);
  ctx.restore();

  ctx.save();
  ctx.translate(size - 220, 220);
  ctx.rotate(-0.35);
  ctx.strokeStyle = '#24D6C5';
  ctx.fillStyle = 'rgba(36,214,197,0.14)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(-84, -112, 168, 224, 18);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = isLight ? '#0F766E' : '#24D6C5';
  ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TREASURY', 0, 8);
  ctx.restore();

  // Center MONOPOLY ONLINE Crest
  ctx.save();
  ctx.translate(size / 2, size / 2);
  ctx.rotate(-Math.PI / 4);

  ctx.fillStyle = isLight ? '#10172A' : '#0B1120';
  ctx.strokeStyle = themeCfg.accentHex;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(-275, -72, 550, 144, 24);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFF8EA';
  ctx.font = '800 44px "Cinzel", "Plus Jakarta Sans", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('MONOPOLY', 0, -14);

  ctx.fillStyle = themeCfg.accentHex;
  ctx.font = '700 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('O N L I N E', 0, 32);
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = anisotropy;
  texture.needsUpdate = true;
  return texture;
}
