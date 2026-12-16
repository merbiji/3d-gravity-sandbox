import { formatNumber } from './table.js';

const FIELDS = [
  ['m', 1, 'Mass', 'kg', true], ['r', 1e3, 'Radius', 'km', true],
  ['x', 1e3, 'x', 'km', false], ['y', 1e3, 'y', 'km', false], ['z', 1e3, 'z', 'km', false],
  ['vx', 1e3, 'vx', 'km/s', false], ['vy', 1e3, 'vy', 'km/s', false], ['vz', 1e3, 'vz', 'km/s', false]
];

export function createInspector({ getSelected, onEdit, onFocus, onUnselect, onDelete }) {
  const grid = document.getElementById('inspectorGrid');
  const nameInput = document.getElementById('inspName');
  const badgeName = document.getElementById('selectedName');
  const dot = document.getElementById('selectedDot');
  const focusButton = document.getElementById('focusSelectedBtn');
  const unselectButton = document.getElementById('unselectBtn');
  const deleteButton = document.getElementById('deleteSelectedBtn');

  function render() {
    const body = getSelected(); grid.replaceChildren();
    const disabled = !body;
    nameInput.disabled = disabled; focusButton.disabled = disabled; unselectButton.disabled = disabled; deleteButton.disabled = disabled;
    if (!body) { badgeName.textContent = 'None'; dot.style.background = '#555'; nameInput.value = ''; return; }
    badgeName.textContent = body.name; dot.style.background = body.color; nameInput.value = body.name;
    for (const [key, unit, label, unitText, positive] of FIELDS) {
      const box = document.createElement('div'); box.className = 'field-box';
      const caption = document.createElement('label'); caption.innerHTML = `<span>${label}</span><span>${unitText}</span>`;
      const stepper = document.createElement('div'); stepper.className = 'stepper';
      const input = document.createElement('input'); input.type = 'text'; input.value = formatNumber(body[key] / unit);
      input.dataset.positiveOnly = String(positive);
      const commit = () => {
        const current = getSelected(); const value = Number.parseFloat(input.value);
        if (!current) return;
        if (!Number.isFinite(value) || (positive && value <= 0)) { input.value = formatNumber(current[key] / unit); return; }
        onEdit(current, key, value * unit);
      };
      input.addEventListener('change', commit);
      const buttonGroup = document.createElement('span'); buttonGroup.className = 'stepper-btns';
      for (const [direction, glyph] of [[1, '&#9650;'], [-1, '&#9660;']]) {
        const button = document.createElement('button'); button.type = 'button'; button.innerHTML = glyph;
        button.title = `${direction > 0 ? 'Increase' : 'Decrease'} ${label}`;
        const step = () => {
          const value = Number.parseFloat(input.value); const step = value === 0 ? 1 : 10 ** Math.floor(Math.log10(Math.abs(value))) * .1;
          input.value = formatNumber(Math.max(positive ? 1e-6 : -Infinity, value + direction * step)); commit();
        };
        let delay, repeat;
        const stop = () => { clearTimeout(delay); clearInterval(repeat); };
        button.addEventListener('pointerdown', event => {
          event.preventDefault(); button.setPointerCapture(event.pointerId); step();
          delay = setTimeout(() => { repeat = setInterval(step, 150); }, 450);
        });
        button.addEventListener('pointerleave', stop);
        button.addEventListener('pointercancel', stop);
        button.addEventListener('pointerup', stop);
        buttonGroup.append(button);
      }
      stepper.append(input, buttonGroup); box.append(caption, stepper); grid.append(box);
    }
  }
  function refresh() {
    const body = getSelected(); if (!body) return;
    grid.querySelectorAll('.field-box').forEach((box, index) => {
      const input = box.querySelector('input'); const [key, unit] = FIELDS[index];
      if (input && document.activeElement !== input) input.value = formatNumber(body[key] / unit);
    });
  }
  nameInput.addEventListener('change', () => { const body = getSelected(); if (body) onEdit(body, 'name', nameInput.value.trim() || body.name); });
  focusButton.addEventListener('click', () => { const body = getSelected(); if (body) onFocus(body); });
  unselectButton.addEventListener('click', onUnselect);
  deleteButton.addEventListener('click', () => { const body = getSelected(); if (body) onDelete(body); });
  return { render, refresh };
}
