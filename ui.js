// Связь HTML-интерфейса с приложением. Все обработчики снимаются через AbortController.
import { PLANETS, SUN } from './data.js';

const $ = (id) => document.getElementById(id);
const format = (value) => value.toLocaleString('ru-RU');

export function planetFacts(data) {
  if (data.id === SUN.id) return data.facts;
  return [
    ['Диаметр', `${format(data.diameter)} км`],
    ['Расстояние от Солнца', `${format(data.distance)} млн км`],
    ['Период обращения', `${format(data.period)} сут`],
    ['Период вращения', `${format(Math.abs(data.rotation))} ч${data.rotation < 0 ? ' (обратное)' : ''}`],
    ['Наклон оси', `${format(data.tilt)}°`],
    ['Средняя температура', `${format(data.temperature)} °C`],
    ['Известные спутники', format(data.moons)],
  ];
}

export function createUI(handlers) {
  const abort = new AbortController();
  const { signal } = abort;
  const on = (target, type, listener) => target.addEventListener(type, listener, { signal });
  const list = $('planet-list');

  for (const body of [SUN, ...PLANETS]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.id = body.id;
    button.textContent = body.name;
    button.style.setProperty('--dot', body.color ?? body.palette[1]);
    on(button, 'click', () => handlers.select(body.id));
    list.append(button);
  }

  const showSpeed = () => { $('speed-value').textContent = `×${$('speed').value}`; };

  on($('btn-play'), 'click', () => handlers.setRunning(true));
  on($('btn-pause'), 'click', () => handlers.setRunning(false));
  on($('btn-reset'), 'click', () => handlers.reset());
  on($('btn-measure'), 'click', () => handlers.measure());
  on($('info-close'), 'click', () => handlers.select(null));
  on($('speed'), 'input', () => { showSpeed(); handlers.setSpeed(Number($('speed').value)); });
  on($('toggle-orbits'), 'change', (event) => handlers.setOrbits(event.target.checked));
  on($('toggle-labels'), 'change', (event) => handlers.setLabels(event.target.checked));
  on($('toggle-stats'), 'change', (event) => handlers.setStats(event.target.checked));
  on(window, 'keydown', (event) => {
    if (event.target.closest?.('button, input')) return;
    if (event.code === 'Space') { event.preventDefault(); handlers.toggleRunning(); }
    if (event.code === 'KeyR') handlers.reset();
    if (event.code === 'Escape') handlers.select(null);
  });
  showSpeed();

  return {
    showBody(data) {
      $('info').hidden = !data;
      for (const button of list.children) {
        button.setAttribute('aria-pressed', String(button.dataset.id === data?.id));
      }
      if (!data) return;
      $('info-name').textContent = data.name;
      $('info-description').textContent = data.description;
      $('info-table').replaceChildren(
        ...planetFacts(data).flatMap(([term, value]) => {
          const dt = document.createElement('dt');
          const dd = document.createElement('dd');
          dt.textContent = term;
          dd.textContent = value;
          return [dt, dd];
        }),
      );
    },
    setRunning(running) {
      $('btn-play').setAttribute('aria-pressed', String(running));
      $('btn-pause').setAttribute('aria-pressed', String(!running));
    },
    setTime(days) { $('sim-time').textContent = `${format(Math.floor(days))} сут`; },
    setMeasure(text) { $('measure-result').textContent = text; },
    showError(message) { $('error').textContent = message; $('error').hidden = false; },
    disable() {
      abort.abort();
      document.querySelectorAll('#app button, #app input').forEach((el) => { el.disabled = true; });
    },
    dispose() { abort.abort(); list.replaceChildren(); },
  };
}
