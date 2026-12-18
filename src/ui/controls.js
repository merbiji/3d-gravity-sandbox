import { PRESETS } from '../physics/constants.js';
import { massFromRadius } from '../render/bodies.js';

export function bindControls(app, visuals, sceneContext) {
  const preset = document.getElementById('preset');
  const warpInput = document.getElementById('warp');
  const warpText = document.getElementById('warpTxt');
  const zoomInput = document.getElementById('zoom');
  const zoomText = document.getElementById('zoomTxt');
  const sizeInput = document.getElementById('size');
  const sizeText = document.getElementById('sizeTxt');
  let warp = 1;
  let baseZoomDistance = 260;
  let syncingZoom = false;

  for (const [key, config] of Object.entries(PRESETS)) preset.add(new Option(config.label, key));
  function setWarp() {
    warp = 10 ** Number.parseFloat(warpInput.value);
    warpText.textContent = `${warp < 10 ? warp.toFixed(1) : Math.round(warp).toLocaleString()}x real time`;
  }
  function changeWarp(direction) {
    warpInput.value = Math.max(0, Math.min(7.2, Number.parseFloat(warpInput.value) + direction * .25));
    setWarp();
  }
  function sliderToDistance(value) {
    const normalized = Number.parseFloat(value);
    return Math.max(0.01, Math.min(50000, baseZoomDistance * 10 ** ((50 - normalized) / 25)));
  }
  function distanceToSlider(distance) {
    return Math.max(0, Math.min(100, 50 - 25 * Math.log10(Math.max(distance / baseZoomDistance, 1e-6))));
  }
  function setCameraDistance(distance) {
    const direction = sceneContext.camera.position.clone().sub(sceneContext.controls.target);
    if (direction.lengthSq() < 1e-8) direction.set(0, .5, 1);
    sceneContext.camera.position.copy(sceneContext.controls.target).addScaledVector(direction.normalize(), distance);
    updateZoom(distance);
  }
  function updateZoom(distance) {
    const magnitude = baseZoomDistance / Math.max(distance, .01);
    zoomText.textContent = `${magnitude >= 10 ? magnitude.toFixed(0) : magnitude.toFixed(1)}x`;
  }
  function syncZoom() {
    if (syncingZoom) return;
    const distance = sceneContext.camera.position.distanceTo(sceneContext.controls.target);
    zoomInput.value = distanceToSlider(distance).toFixed(2); updateZoom(distance);
  }
  function setBaseZoom(distance) { if (distance > 0) baseZoomDistance = distance; syncZoom(); }
  function setSelectedScale() {
    const body = app.getSelectedBody();
    if (!body) { sizeText.textContent = 'Select a body'; return; }
    body.visualScale = 10 ** Number.parseFloat(sizeInput.value);
    body.r = body.baseRadius * body.visualScale;
    body.m = massFromRadius(body.r);
    app.invalidateBaseline();
    app.tableDirty = true;
    app.refreshInspector?.();
    sizeText.textContent = `×${body.visualScale < 10 ? body.visualScale.toFixed(1) : Math.round(body.visualScale)}`;
  }
  function selectScale(body) {
    if (!body) { sizeText.textContent = 'Select a body'; return; }
    sizeInput.value = Math.log10(body.visualScale);
    sizeText.textContent = `×${body.visualScale < 10 ? body.visualScale.toFixed(1) : Math.round(body.visualScale)}`;
  }

  document.getElementById('slowDownBtn').addEventListener('click', () => changeWarp(-1));
  document.getElementById('speedUpBtn').addEventListener('click', () => changeWarp(1));
  warpInput.addEventListener('input', setWarp);
  zoomInput.addEventListener('input', () => {
    syncingZoom = true; setCameraDistance(sliderToDistance(zoomInput.value)); syncingZoom = false;
  });
  document.getElementById('zoomInBtn').addEventListener('click', () => { zoomInput.value = Math.min(100, Number(zoomInput.value) + 6); zoomInput.dispatchEvent(new Event('input')); });
  document.getElementById('zoomOutBtn').addEventListener('click', () => { zoomInput.value = Math.max(0, Number(zoomInput.value) - 6); zoomInput.dispatchEvent(new Event('input')); });
  sizeInput.addEventListener('input', setSelectedScale);
  document.getElementById('collide').addEventListener('change', event => { app.collisionMode = event.target.value; });
  document.getElementById('showTrajectories').addEventListener('change', event => { visuals.setTrailsVisible(event.target.checked); });
  document.getElementById('showGrid').addEventListener('change', event => { sceneContext.grid.visible = event.target.checked; });
  document.getElementById('showAxes').addEventListener('change', event => { sceneContext.axes.visible = event.target.checked; });
  preset.addEventListener('change', () => app.loadPreset(preset.value));
  document.getElementById('reset').addEventListener('click', () => app.loadPreset(preset.value));
  document.getElementById('add').addEventListener('click', app.addBody);
  document.getElementById('fit').addEventListener('click', () => app.fitView());
  document.getElementById('play').addEventListener('click', app.togglePlayback);
  document.getElementById('applyProcBtn').addEventListener('click', () => {
    const body = app.getTargetBody(); const type = document.getElementById('proceduralPreset').value;
    if (body && type) { visuals.setSurface(body, type); app.showToast(`Applied "${type}" surface to ${body.name}`); }
  });
  document.getElementById('resetMeshBtn').addEventListener('click', () => {
    const body = app.getTargetBody(); if (body) { visuals.setSurface(body, null); app.showToast(`Reset ${body.name} to default sphere`); }
  });
  function loadLocal(file, body, kind) {
    if (!file || !body) return;
    const url = URL.createObjectURL(file);
    visuals.loadAsset(url, body, kind);
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  document.getElementById('glbFile').addEventListener('change', event => { loadLocal(event.target.files[0], app.getTargetBody(), 'model'); event.target.value = ''; });
  document.getElementById('texFile').addEventListener('change', event => { loadLocal(event.target.files[0], app.getTargetBody(), 'texture'); event.target.value = ''; });
  document.getElementById('loadUrlBtn').addEventListener('click', () => {
    const url = document.getElementById('assetUrl').value.trim(); const body = app.getTargetBody();
    if (!url || !body) return;
    if (url.includes('solarsystem.nasa.gov/gltf_embed')) { app.showToast('NASA embed links are HTML pages. Download the .glb model and upload it here.'); return; }
    visuals.loadAsset(url, body, /\.glb(?:$|\?)/i.test(url) || /\.gltf(?:$|\?)/i.test(url) ? 'model' : 'texture');
  });
  document.querySelectorAll('.stepper-btns button[data-step-target]').forEach(button => {
    const input = document.getElementById(button.dataset.stepTarget);
    const direction = Number.parseInt(button.dataset.dir, 10);
    let delay, repeat;
    const step = () => {
      const value = Number.parseFloat(input.value); if (!Number.isFinite(value)) return;
      const magnitude = value === 0 ? 1 : 10 ** Math.floor(Math.log10(Math.abs(value)));
      input.value = String(Math.max(1e-6, value + direction * (value === 0 ? 1 : magnitude * .1)));
      input.dispatchEvent(new Event('change'));
    };
    const stop = () => { clearTimeout(delay); clearInterval(repeat); };
    button.addEventListener('pointerdown', event => { event.preventDefault(); step(); delay = setTimeout(() => { repeat = setInterval(step, 150); }, 400); });
    window.addEventListener('pointerup', stop); window.addEventListener('pointercancel', stop);
  });
  document.getElementById('hmax').addEventListener('change', event => { const n = Number.parseFloat(event.target.value); if (!Number.isFinite(n) || n <= 0) event.target.value = '10'; });

  setWarp();
  return {
    get warp() { return warp; },
    get hmax() { return Math.max(.01, Number.parseFloat(document.getElementById('hmax').value) || 10); },
    get presetKey() { return preset.value; },
    setPresetKey(value) { preset.value = value; },
    setWarpValue(value) { warpInput.value = value; setWarp(); },
    setSelectedScale: selectScale,
    syncZoom,
    setBaseZoom,
    zoomBy(factor) { setCameraDistance(sceneContext.camera.position.distanceTo(sceneContext.controls.target) * factor); },
    changeWarp,
    setRunning(running) { app.running = running; document.getElementById('play').textContent = running ? 'Pause' : 'Play'; },
    togglePlayback() {
      const running = !app.running;
      if (running) { warpInput.value = 0; setWarp(); }
      this.setRunning(running); app.lastTime = performance.now();
    }
  };
}
