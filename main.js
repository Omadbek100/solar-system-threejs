// Точка входа: рендерер, камера, управление, цикл анимации.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import Stats from 'three/addons/libs/stats.module.js';
import { DAYS_PER_SECOND } from './orbits.js';
import { createSolarSystem } from './solarSystem.js';
import { createUI } from './ui.js';

const HOME = new THREE.Vector3(0, 62, 105);
const FOCUS_SECONDS = 1.2;
const MEASURE_SECONDS = 10;

function createApp() {
  const container = document.getElementById('scene');
  const state = {
    running: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    speed: 1, days: 0, selected: null, focusTime: 0, measure: null,
  };

  const ui = createUI({
    select: (id) => select(id),
    setRunning: (value) => setRunning(value),
    toggleRunning: () => setRunning(!state.running),
    reset: () => resetCamera(),
    setSpeed: (value) => { state.speed = value; },
    setOrbits: (value) => { if (system) system.orbits.visible = value; },
    setLabels: (value) => system?.setLabelsVisible(value),
    setStats: (value) => { if (stats) stats.dom.style.display = value ? 'block' : 'none'; },
    measure: () => startMeasure(),
  });

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch (error) {
    ui.showError('Не удалось инициализировать WebGL 2. Обновите браузер или включите аппаратное ускорение.');
    ui.disable(); // сцены и камеры нет — управление должно быть недоступно
    console.warn(error);
    return { dispose: () => ui.dispose() };
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x03040c);
  container.append(renderer.domElement);

  const labelRenderer = new CSS2DRenderer();
  labelRenderer.domElement.className = 'label-layer';
  container.append(labelRenderer.domElement);

  const stats = new Stats();
  stats.dom.style.display = 'none';
  stats.dom.classList.add('stats');
  document.body.append(stats.dom);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 2000);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.minDistance = 4;
  controls.maxDistance = 320;

  const system = createSolarSystem(scene, (id) => select(id));

  function select(id) {
    state.selected = id ? system?.bodies.get(id) ?? null : null;
    state.focusTime = 0;
    ui.showBody(state.selected?.data ?? null);
  }

  function setRunning(value) {
    state.running = value;
    ui.setRunning(value);
  }

  function resetCamera() {
    select(null);
    // На узких (портретных) экранах камера отодвигается дальше.
    const factor = Math.min(2.4, Math.max(1, 1.2 / camera.aspect));
    camera.position.copy(HOME).multiplyScalar(factor);
    controls.target.set(0, 0, 0);
    controls.update();
  }

  function resize() {
    const width = container.clientWidth;
    const height = container.clientHeight;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    labelRenderer.setSize(width, height);
  }

  // Выбор объекта лучом (raycasting). Перетаскивание камеры не считается щелчком.
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let pressed = null;

  function pick(event) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    return raycaster.intersectObjects(system.pickable, false)[0]?.object.userData.id ?? null;
  }
  const onPointerDown = (event) => {
    pressed = event.isPrimary && event.button === 0 ? { x: event.clientX, y: event.clientY } : null;
  };
  const onPointerUp = (event) => {
    if (!pressed) return;
    const moved = Math.hypot(event.clientX - pressed.x, event.clientY - pressed.y);
    pressed = null;
    if (moved > 6) return;
    const id = pick(event);
    if (id) select(id);
  };

  // Плавный перелёт к выбранному телу и последующее слежение за ним.
  const target = new THREE.Vector3();
  const offset = new THREE.Vector3();
  function followSelected(dt) {
    if (!state.selected) return;
    state.selected.group.getWorldPosition(target);
    offset.subVectors(camera.position, controls.target);
    if (state.focusTime < FOCUS_SECONDS) {
      state.focusTime += dt;
      const k = 1 - Math.exp(-5 * dt);
      const distance = Math.max(8, state.selected.radius * 6);
      controls.target.lerp(target, k);
      offset.setLength(THREE.MathUtils.lerp(offset.length(), distance, k));
    } else {
      controls.target.copy(target);
    }
    camera.position.copy(controls.target).add(offset);
  }

  function startMeasure() {
    state.measure = { time: 0, frames: 0 };
    ui.setMeasure('Измерение… не переключайте вкладку.');
  }

  function updateMeasure(dt) {
    const m = state.measure;
    if (!m) return;
    m.time += dt;
    m.frames += 1;
    if (m.time < MEASURE_SECONDS) return;
    const { calls, triangles } = renderer.info.render;
    const { geometries, textures } = renderer.info.memory;
    const size = renderer.getDrawingBufferSize(new THREE.Vector2());
    ui.setMeasure(
      `Средний FPS: ${(m.frames / m.time).toFixed(1)}; draw calls: ${calls}; `
      + `треугольников: ${triangles}; геометрий: ${geometries}; текстур: ${textures}; `
      + `буфер: ${size.x}×${size.y}`,
    );
    state.measure = null;
  }

  const timer = new THREE.Timer();
  timer.connect(document); // Page Visibility API: без скачка времени после фоновой вкладки

  function animate(timestamp) {
    timer.update(timestamp);
    const dt = Math.min(timer.getDelta(), 0.1);
    if (state.running) {
      const dtDays = dt * DAYS_PER_SECOND * state.speed;
      state.days += dtDays;
      system.update(dt, dtDays, state.speed);
      ui.setTime(state.days);
    }
    followSelected(dt);
    controls.update(dt);
    renderer.render(scene, camera);
    labelRenderer.render(scene, camera);
    updateMeasure(timer.getDelta());
    stats.update();
  }

  const observer = new ResizeObserver(resize);
  observer.observe(container);
  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointerup', onPointerUp);
  resize();
  resetCamera();
  setRunning(state.running);
  renderer.setAnimationLoop(animate);

  function dispose() {
    renderer.setAnimationLoop(null);
    observer.disconnect();
    renderer.domElement.removeEventListener('pointerdown', onPointerDown);
    renderer.domElement.removeEventListener('pointerup', onPointerUp);
    timer.dispose();
    controls.dispose();
    ui.dispose();
    system.dispose();
    renderer.dispose();
    renderer.domElement.remove();
    labelRenderer.domElement.remove();
    stats.dom.remove();
  }

  return { dispose };
}

const app = createApp();

// При горячей замене модулей (Vite HMR) освобождаем ресурсы предыдущего экземпляра.
if (import.meta.hot) {
  import.meta.hot.dispose(() => app.dispose());
}
