// Построение объектов сцены: Солнце, планеты, орбиты, звёзды, подписи.
import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { PLANETS, SUN } from './data.js';
import { TAU, advanceAngle, orbitPosition, spinSpeed, visualRadius } from './orbits.js';
import { createGlowTexture, createRingTexture, createSurfaceTexture } from './textures.js';

function createLabel(body, height, onSelect) {
  const element = document.createElement('button');
  element.type = 'button';
  element.className = 'label';
  element.textContent = body.name;
  element.addEventListener('click', () => onSelect(body.id));
  const label = new CSS2DObject(element);
  label.position.set(0, height, 0);
  return label;
}

function createOrbitLine(radius, segments = 256) {
  const points = [];
  for (let i = 0; i < segments; i += 1) {
    const { x, y, z } = orbitPosition((i / segments) * TAU, radius);
    points.push(new THREE.Vector3(x, y, z));
  }
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const material = new THREE.LineBasicMaterial({ color: 0x6d86c9, transparent: true, opacity: 0.35 });
  return new THREE.LineLoop(geometry, material);
}

function createRing(radius) {
  const inner = radius * 1.35;
  const outer = radius * 2.25;
  const geometry = new THREE.RingGeometry(inner, outer, 96);
  // Переназначаем UV: u растёт от внутреннего края кольца к внешнему.
  const position = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  const vertex = new THREE.Vector3();
  for (let i = 0; i < position.count; i += 1) {
    vertex.fromBufferAttribute(position, i);
    uv.setXY(i, (vertex.length() - inner) / (outer - inner), 0.5);
  }
  const material = new THREE.MeshBasicMaterial({
    map: createRingTexture(), side: THREE.DoubleSide, transparent: true, depthWrite: false,
  });
  const ring = new THREE.Mesh(geometry, material);
  ring.rotation.x = -Math.PI / 2; // из плоскости XY в экваториальную плоскость XZ
  return ring;
}

function createStars(count = 3500) {
  const positions = new Float32Array(count * 3);
  const point = new THREE.Vector3();
  for (let i = 0; i < count; i += 1) {
    point.randomDirection().multiplyScalar(500 + Math.random() * 400);
    point.toArray(positions, i * 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({ color: 0xffffff, size: 1.4, sizeAttenuation: false });
  return new THREE.Points(geometry, material);
}

export function createSolarSystem(scene, onSelect) {
  const bodies = new Map();
  const pickable = [];
  const labels = [];
  const orbits = new THREE.Group();
  // Одна геометрия единичной сферы на все тела: меняется только масштаб.
  const sphere = new THREE.SphereGeometry(1, 48, 32);
  const hitMaterial = new THREE.MeshBasicMaterial({ visible: false });

  scene.add(createStars(), orbits);
  scene.add(new THREE.AmbientLight(0xffffff, 0.35));
  // decay = 0: без затухания с расстоянием, чтобы дальние планеты оставались видимыми.
  scene.add(new THREE.PointLight(0xfff2d8, 3, 0, 0));

  const sunMesh = new THREE.Mesh(
    sphere,
    new THREE.MeshBasicMaterial({
      map: createSurfaceTexture({ palette: ['#ff6a00', '#ffb52e', '#fff1a8'], style: 'sun' }),
    }),
  );
  sunMesh.scale.setScalar(SUN.radius);
  sunMesh.userData.id = SUN.id;
  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createGlowTexture(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true,
    }),
  );
  glow.scale.setScalar(SUN.radius * 4.6);
  const sunLabel = createLabel(SUN, SUN.radius + 1.2, onSelect);
  const sunGroup = new THREE.Group();
  sunGroup.add(sunMesh, glow, sunLabel);
  scene.add(sunGroup);
  pickable.push(sunMesh);
  labels.push(sunLabel);
  bodies.set(SUN.id, { data: SUN, group: sunGroup, mesh: sunMesh, radius: SUN.radius });

  PLANETS.forEach((data, index) => {
    const radius = visualRadius(data.diameter);
    const group = new THREE.Group(); // орбитальное положение
    const tilt = new THREE.Group(); // наклон оси
    tilt.rotation.z = THREE.MathUtils.degToRad(data.tilt);

    const mesh = new THREE.Mesh(
      sphere,
      new THREE.MeshStandardMaterial({ map: createSurfaceTexture(data), roughness: 0.9, metalness: 0 }),
    );
    mesh.scale.setScalar(radius);
    mesh.userData.id = data.id;
    tilt.add(mesh);
    if (data.ring) tilt.add(createRing(radius));

    // Невидимая увеличенная сфера облегчает выбор маленьких планет.
    const hit = new THREE.Mesh(sphere, hitMaterial);
    hit.scale.setScalar(Math.max(radius * 1.6, 1.4));
    hit.userData.id = data.id;

    const label = createLabel(data, radius + 1, onSelect);
    group.add(tilt, hit, label);
    scene.add(group);
    orbits.add(createOrbitLine(data.orbitRadius));
    pickable.push(hit);
    labels.push(label);

    const angle = (index * 2.4) % TAU; // условное начальное расположение
    group.position.copy(orbitPosition(angle, data.orbitRadius));
    bodies.set(data.id, { data, group, mesh, radius, angle });
  });

  function update(dtSeconds, dtDays, speedFactor) {
    for (const body of bodies.values()) {
      if (body.data.id === SUN.id) {
        body.mesh.rotation.y += dtSeconds * 0.05 * speedFactor;
        continue;
      }
      body.angle = advanceAngle(body.angle, dtDays, body.data.period);
      body.group.position.copy(orbitPosition(body.angle, body.data.orbitRadius));
      body.mesh.rotation.y += spinSpeed(body.data.rotation) * dtSeconds * speedFactor;
    }
  }

  function setLabelsVisible(visible) {
    labels.forEach((label) => { label.visible = visible; });
  }

  /** Освобождение видеопамяти: геометрии, материалы и текстуры не удаляются сборщиком мусора. */
  function dispose() {
    const resources = new Set([hitMaterial]);
    scene.traverse((object) => {
      if (object.geometry && !object.isSprite) resources.add(object.geometry);
      if (object.material) {
        resources.add(object.material);
        if (object.material.map) resources.add(object.material.map);
      }
    });
    resources.forEach((resource) => resource.dispose());
    labels.forEach((label) => label.element.remove());
    scene.clear();
  }

  return { bodies, pickable, orbits, update, setLabelsVisible, dispose };
}
