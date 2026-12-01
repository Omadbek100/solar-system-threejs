// Физические характеристики: NASA NSSDC Planetary Fact Sheet (обновление 13.11.2026).
// Число спутников: NASA Space Place (обновление 31.07.2026).
// orbitRadius — условный радиус орбиты в единицах сцены (не в масштабе).
export const SUN = Object.freeze({
  id: 'sun',
  name: 'Солнце',
  radius: 5,
  color: '#ffb52e',
  description: 'Звезда в центре системы и единственный источник направленного света в модели.',
  facts: [
    ['Тип', 'жёлтый карлик (G2V)'],
    ['Роль в сцене', 'точечный источник света PointLight'],
  ],
});

export const PLANETS = Object.freeze([
  {
    id: 'mercury', name: 'Меркурий', orbitRadius: 10, diameter: 4879, distance: 57.9,
    period: 88.0, rotation: 1407.6, tilt: 0.034, temperature: 167, moons: 0,
    palette: ['#5d5650', '#8f867c', '#bdb3a7'], style: 'rocky',
    description: 'Самая маленькая и самая близкая к Солнцу планета.',
  },
  {
    id: 'venus', name: 'Венера', orbitRadius: 14, diameter: 12104, distance: 108.2,
    period: 224.7, rotation: -5832.5, tilt: 177.4, temperature: 464, moons: 0,
    palette: ['#b7833f', '#dcae63', '#f2d79b'], style: 'clouds',
    description: 'Планета с плотной атмосферой и обратным направлением вращения.',
  },
  {
    id: 'earth', name: 'Земля', orbitRadius: 19, diameter: 12756, distance: 149.6,
    period: 365.2, rotation: 23.9, tilt: 23.4, temperature: 15, moons: 1,
    palette: ['#123c7c', '#1f6fc0', '#3e8e4c'], style: 'earth',
    description: 'Наша планета: океаны жидкой воды, континенты и облака.',
  },
  {
    id: 'mars', name: 'Марс', orbitRadius: 24, diameter: 6792, distance: 228.0,
    period: 687.0, rotation: 24.6, tilt: 25.2, temperature: -65, moons: 2,
    palette: ['#7a2f1c', '#b6532f', '#d98a5c'], style: 'rocky',
    description: '«Красная планета»: цвет поверхности обусловлен оксидами железа.',
  },
  {
    id: 'jupiter', name: 'Юпитер', orbitRadius: 34, diameter: 142984, distance: 778.5,
    period: 4331, rotation: 9.9, tilt: 3.1, temperature: -110, moons: 115,
    palette: ['#8c6242', '#c9a27a', '#eee0c8'], style: 'bands',
    description: 'Крупнейшая планета, газовый гигант с полосатой атмосферой.',
  },
  {
    id: 'saturn', name: 'Сатурн', orbitRadius: 45, diameter: 120536, distance: 1432.0,
    period: 10747, rotation: 10.7, tilt: 26.7, temperature: -140, moons: 293,
    palette: ['#a88a58', '#d6bd85', '#f0e2b6'], style: 'bands', ring: true,
    description: 'Газовый гигант, известный развитой системой колец.',
  },
  {
    id: 'uranus', name: 'Уран', orbitRadius: 55, diameter: 51118, distance: 2867.0,
    period: 30589, rotation: -17.2, tilt: 97.8, temperature: -195, moons: 29,
    palette: ['#6fb9c4', '#93d5db', '#c0eced'], style: 'smooth',
    description: 'Ледяной гигант, ось которого наклонена почти на 98°.',
  },
  {
    id: 'neptune', name: 'Нептун', orbitRadius: 64, diameter: 49528, distance: 4515.0,
    period: 59800, rotation: 16.1, tilt: 28.3, temperature: -200, moons: 16,
    palette: ['#233f9e', '#3763d0', '#6f9bf0'], style: 'smooth',
    description: 'Самая далёкая из восьми планет, ледяной гигант синего цвета.',
  },
]);
