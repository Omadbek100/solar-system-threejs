// Чистые математические функции (без зависимости от Three.js) — покрыты тестами.
export const TAU = Math.PI * 2;
export const DAYS_PER_SECOND = 10; // при скорости ×1: 1 с = 10 земных суток

/** Новый орбитальный угол после dtDays модельных суток (результат в [0, 2π)). */
export function advanceAngle(angle, dtDays, periodDays) {
  const next = (angle + (TAU * dtDays) / periodDays) % TAU;
  return next < 0 ? next + TAU : next;
}

/** Точка круговой орбиты в плоскости XZ; обход против часовой стрелки, если смотреть с +Y. */
export function orbitPosition(angle, radius) {
  return { x: radius * Math.cos(angle), y: 0, z: -radius * Math.sin(angle) };
}

/** Визуальный радиус: степенное сжатие реального диаметра (Земля = 1). */
export function visualRadius(diameterKm) {
  return Math.pow(diameterKm / 12756, 0.45);
}

/**
 * Условная скорость собственного вращения, рад/с (не в масштабе орбитального времени).
 * Знак не учитывается: обратное вращение задаётся наклоном оси больше 90°.
 */
export function spinSpeed(rotationHours) {
  return 0.5 * Math.min(2.5, Math.max(0.05, 24 / Math.abs(rotationHours)));
}
