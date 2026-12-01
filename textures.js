// Процедурные текстуры: изображения не загружаются из сети, а рисуются на <canvas>.
import { CanvasTexture, SRGBColorSpace } from 'three';

function hash(x, y, z) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

const lerp = (a, b, t) => a + (b - a) * t;
const fade = (t) => t * t * (3 - 2 * t);

// Трёхмерный value noise: выборка по точке сферы не даёт шва на меридиане.
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const u = fade(x - xi), v = fade(y - yi), w = fade(z - zi);
  const c = (dx, dy, dz) => hash(xi + dx, yi + dy, zi + dz);
  return lerp(
    lerp(lerp(c(0, 0, 0), c(1, 0, 0), u), lerp(c(0, 1, 0), c(1, 1, 0), u), v),
    lerp(lerp(c(0, 0, 1), c(1, 0, 1), u), lerp(c(0, 1, 1), c(1, 1, 1), u), v),
    w,
  );
}

function fbm(x, y, z, octaves = 4) {
  let sum = 0, amplitude = 0.5;
  for (let i = 0; i < octaves; i += 1) {
    sum += amplitude * noise(x, y, z);
    x *= 2; y *= 2; z *= 2;
    amplitude *= 0.5;
  }
  return sum / (1 - Math.pow(0.5, octaves));
}

const hexToRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((value, i) => lerp(value, b[i], t));
const clamp01 = (t) => Math.min(1, Math.max(0, t));

function gradient(colors, t) {
  const s = clamp01(t) * (colors.length - 1);
  const i = Math.min(colors.length - 2, Math.floor(s));
  return mix(colors[i], colors[i + 1], s - i);
}

function toTexture(canvas) {
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function createCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

/** Равнопромежуточная (equirectangular) текстура поверхности. */
export function createSurfaceTexture({ palette, style }, width = 512) {
  const height = width / 2;
  const canvas = createCanvas(width, height);
  const context = canvas.getContext('2d');
  const image = context.createImageData(width, height);
  const colors = palette.map(hexToRgb);

  for (let py = 0; py < height; py += 1) {
    const theta = (py / height) * Math.PI;
    for (let px = 0; px < width; px += 1) {
      const phi = (px / width) * Math.PI * 2;
      const x = Math.sin(theta) * Math.cos(phi);
      const y = Math.cos(theta);
      const z = Math.sin(theta) * Math.sin(phi);
      const n = fbm(x * 3 + 7, y * 3 + 7, z * 3 + 7, 5);
      let rgb;

      if (style === 'bands') {
        rgb = gradient(colors, 0.5 + 0.5 * Math.sin(y * 18 + n * 5));
      } else if (style === 'smooth') {
        rgb = gradient(colors, 0.45 + 0.2 * Math.sin(y * 6 + n * 2) + (n - 0.5) * 0.4);
      } else if (style === 'clouds') {
        rgb = gradient(colors, fbm(x * 2 + n * 3, y * 6, z * 2 + n * 3) * 1.8 - 0.4);
      } else if (style === 'earth') {
        rgb = n > 0.53
          ? mix(colors[2], [150, 128, 84], clamp01((n - 0.58) * 8))
          : mix(colors[0], colors[1], clamp01((n - 0.3) * 4));
        const cloud = clamp01((fbm(x * 5 + 31, y * 8, z * 5 + 31) - 0.55) * 4);
        rgb = mix(rgb, [255, 255, 255], Math.max(cloud * 0.8, clamp01((Math.abs(y) - 0.88) * 14)));
      } else if (style === 'sun') {
        rgb = gradient(colors, fbm(x * 9, y * 9, z * 9) * 2.2 - 0.6);
      } else {
        rgb = gradient(colors, (n - 0.5) * 2.2 + 0.5 + (noise(x * 24, y * 24, z * 24) - 0.5) * 0.35);
      }

      const offset = (py * width + px) * 4;
      image.data[offset] = rgb[0];
      image.data[offset + 1] = rgb[1];
      image.data[offset + 2] = rgb[2];
      image.data[offset + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  return toTexture(canvas);
}

/** Полосы колец Сатурна: ось X текстуры соответствует радиальному направлению. */
export function createRingTexture() {
  const canvas = createCanvas(256, 4);
  const context = canvas.getContext('2d');
  for (let x = 0; x < 256; x += 1) {
    const gap = x > 160 && x < 176;
    const alpha = gap ? 0.08 : 0.35 + 0.6 * fbm(x * 0.12, 0.5, 0.5, 3);
    context.fillStyle = `rgba(214, 192, 150, ${alpha.toFixed(3)})`;
    context.fillRect(x, 0, 1, 4);
  }
  return toTexture(canvas);
}

/** Мягкое свечение вокруг Солнца (используется спрайтом). */
export function createGlowTexture() {
  const canvas = createCanvas(256, 256);
  const context = canvas.getContext('2d');
  const radial = context.createRadialGradient(128, 128, 20, 128, 128, 128);
  radial.addColorStop(0, 'rgba(255, 214, 120, 0.9)');
  radial.addColorStop(0.35, 'rgba(255, 150, 40, 0.35)');
  radial.addColorStop(1, 'rgba(255, 120, 0, 0)');
  context.fillStyle = radial;
  context.fillRect(0, 0, 256, 256);
  return toTexture(canvas);
}
