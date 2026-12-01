import test from 'node:test';
import assert from 'node:assert/strict';
import { PLANETS } from '../src/data.js';
import { TAU, advanceAngle, orbitPosition, spinSpeed, visualRadius } from '../src/orbits.js';

const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);

test('восемь планет с уникальными идентификаторами', () => {
  assert.equal(PLANETS.length, 8);
  assert.equal(new Set(PLANETS.map((p) => p.id)).size, 8);
});

test('орбиты и периоды строго возрастают от Меркурия к Нептуну', () => {
  for (let i = 1; i < PLANETS.length; i += 1) {
    assert.ok(PLANETS[i].orbitRadius > PLANETS[i - 1].orbitRadius);
    assert.ok(PLANETS[i].period > PLANETS[i - 1].period);
    assert.ok(PLANETS[i].distance > PLANETS[i - 1].distance);
  }
});

test('четверть периода даёт поворот на 90 градусов', () => {
  close(advanceAngle(0, 365.2 / 4, 365.2), Math.PI / 2);
});

test('угол остаётся в диапазоне [0, 2π)', () => {
  const angle = advanceAngle(6, 1000, 88);
  assert.ok(angle >= 0 && angle < TAU);
  assert.ok(advanceAngle(0, -1, 88) > 0);
});

test('точка орбиты лежит на окружности в плоскости XZ', () => {
  for (const angle of [0, 1, 2.5, 4, 6]) {
    const { x, y, z } = orbitPosition(angle, 19);
    assert.equal(y, 0);
    close(Math.hypot(x, z), 19);
  }
});

test('визуальный радиус сохраняет порядок диаметров', () => {
  const byDiameter = [...PLANETS].sort((a, b) => a.diameter - b.diameter);
  const radii = byDiameter.map((p) => visualRadius(p.diameter));
  assert.deepEqual(radii, [...radii].sort((a, b) => a - b));
  close(visualRadius(12756), 1);
});

test('соседние планеты и кольцо Сатурна не пересекаются', () => {
  const extent = (p) => visualRadius(p.diameter) * (p.ring ? 2.25 : 1);
  for (let i = 1; i < PLANETS.length; i += 1) {
    const gap = PLANETS[i].orbitRadius - PLANETS[i - 1].orbitRadius;
    assert.ok(gap > extent(PLANETS[i]) + extent(PLANETS[i - 1]), PLANETS[i].name);
  }
});

test('скорость вращения положительна и ограничена', () => {
  for (const p of PLANETS) {
    const speed = spinSpeed(p.rotation);
    assert.ok(speed > 0 && speed <= 1.25);
  }
});
