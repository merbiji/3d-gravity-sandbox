const FIELDS = [
  ['m', 1, 'Mass', true], ['r', 1e3, 'Radius', true],
  ['x', 1e3, 'x', false], ['y', 1e3, 'y', false], ['z', 1e3, 'z', false],
  ['vx', 1e3, 'vx', false], ['vy', 1e3, 'vy', false], ['vz', 1e3, 'vz', false]
];

export function formatNumber(value) {
  if (value === 0) return '0';
  const abs = Math.abs(value);
  return abs >= 1e6 || abs < 1e-3 ? value.toExponential(4) : String(Number(value.toPrecision(6)));
}

function makeStepper(input, onStep) {
  const wrapper = document.createElement('div'); wrapper.className = 'stepper';
  const buttons = document.createElement('div'); buttons.className = 'stepper-btns';
  for (const [direction, glyph] of [[1, '&#9650;'], [-1, '&#9660;']]) {
    const button = document.createElement('button'); button.type = 'button'; button.innerHTML = glyph;
    let delay, repeat;
    const stop = () => { clearTimeout(delay); clearInterval(repeat); };
    button.addEventListener('pointerdown', event => {
      event.preventDefault();
      const value = Number.parseFloat(input.value);
      if (!Number.isFinite(value)) return;
      const magnitude = value === 0 ? 1 : 10 ** Math.floor(Math.log10(Math.abs(value)));
      let step = value === 0 ? 1 : magnitude * .1;
      if (direction < 0 && Math.abs(Math.abs(value) - magnitude) < magnitude * 1e-6) step = magnitude * .01;
      let next = value + direction * step;
      if (input.dataset.positiveOnly === 'true' && next <= 0) next = Math.max(value * .5, 1e-6);
      input.value = formatNumber(next); onStep();
      delay = setTimeout(() => { repeat = setInterval(() => { input.value = formatNumber(Number.parseFloat(input.value) + direction * step); onStep(); }, 150); }, 450);
    });
    window.addEventListener('pointerup', stop); window.addEventListener('pointercancel', stop);
    button.addEventListener('pointerleave', stop); buttons.append(button);
  }
  wrapper.append(input, buttons); return wrapper;
}

export function createBodyTable({ getBodies, getSelectedId, selectBody, removeBody, onEdit, onFocus }) {
  const tbody = document.getElementById('tbody');
  const assetTarget = document.getElementById('assetTarget');
  function render() {
    const oldTarget = assetTarget.value;
    tbody.replaceChildren(); assetTarget.replaceChildren();
    for (const body of getBodies()) {
      const option = new Option(body.name, body.id); assetTarget.add(option);
      const row = document.createElement('tr');
      row.className = `body-row${body.id === getSelectedId() ? ' selected-row' : ''}`;
      row.addEventListener('click', () => selectBody(body.id === getSelectedId() ? null : body.id));
      const dotCell = document.createElement('td');
      const dot = document.createElement('span'); dot.className = 'dot'; dot.style.background = body.color;
      dot.title = `Double-click to focus camera on ${body.name}`;
      dot.addEventListener('dblclick', event => { event.stopPropagation(); onFocus(body); });
      dotCell.append(dot); row.append(dotCell);
      const nameCell = document.createElement('td');
      const nameInput = document.createElement('input'); nameInput.type = 'text'; nameInput.className = 'name'; nameInput.value = body.name;
      nameInput.addEventListener('focus', () => selectBody(body.id));
      nameInput.addEventListener('change', () => onEdit(body, 'name', nameInput.value));
      nameCell.append(nameInput); row.append(nameCell);
      for (const [key, unit, label, positive] of FIELDS) {
        const cell = document.createElement('td');
        const input = document.createElement('input'); input.type = 'text'; input.dataset.key = key;
        input.dataset.positiveOnly = String(positive); input.value = formatNumber(body[key] / unit);
        input.addEventListener('focus', () => selectBody(body.id));
        const commit = () => {
          const value = Number.parseFloat(input.value);
          if (!Number.isFinite(value) || (positive && value <= 0)) { input.value = formatNumber(body[key] / unit); return; }
          onEdit(body, key, value * unit);
        };
        input.addEventListener('change', commit);
        const stepper = makeStepper(input, commit); stepper.querySelectorAll('button')[0].title = `Increase ${label}`;
        stepper.querySelectorAll('button')[1].title = `Decrease ${label}`;
        cell.append(stepper); row.append(cell);
      }
      const deleteCell = document.createElement('td');
      const removeButton = document.createElement('button'); removeButton.className = 'danger'; removeButton.textContent = '×';
      removeButton.title = 'Remove body'; removeButton.addEventListener('click', event => { event.stopPropagation(); removeBody(body); });
      deleteCell.append(removeButton); row.append(deleteCell); tbody.append(row);
    }
    const bodies = getBodies();
    assetTarget.value = bodies.some(body => body.id === getSelectedId()) ? getSelectedId() : (bodies.some(body => body.id === oldTarget) ? oldTarget : '');
  }
  function refresh() {
    [...tbody.rows].forEach((row, index) => {
      const body = getBodies()[index]; if (!body) return;
      row.querySelectorAll('input[data-key]').forEach(input => {
        if (document.activeElement !== input) input.value = formatNumber(body[input.dataset.key] / FIELDS.find(field => field[0] === input.dataset.key)[1]);
      });
    });
  }
  return { render, refresh };
}
