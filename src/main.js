import './styles/main.css';
import { PRESETS, G } from './physics/constants.js';
import { advance, diagnostics3D } from './physics/integrator.js';
import { resolveCollisions } from './physics/collisions.js';
import { createScene } from './render/scene.js';
import { createBodyData, createBodyRenderer, massFromRadius, radiusFromMass } from './render/bodies.js';
import { createInteraction } from './render/interaction.js';
import { createInspector } from './ui/inspector.js';
import { createBodyTable } from './ui/table.js';
import { bindControls } from './ui/controls.js';

const wrap = document.getElementById('viewport-wrap');
const sceneContext = createScene(document.getElementById('gl-canvas'), wrap);
const app = {
  bodies: [], selectedId: null, simTime: 0, sceneScale: 1e-6,
  running: true, collisionMode: 'merge', baseline: null, tableDirty: true,
  focusedBodyId: null, renderScale: 1, bodyCount: 0, colorIndex: 0, lastTime: performance.now(),
  logLines: [], toastTimer: null
};

app.getSelectedBody = () => app.bodies.find(body => body.id === app.selectedId) || null;
app.invalidateBaseline = () => { app.baseline = null; };
app.logMsg = message => {
  app.logLines.push(message); if (app.logLines.length > 4) app.logLines.shift();
  document.getElementById('log').textContent = app.logLines.join('\n');
};
app.showToast = message => {
  const toast = document.getElementById('toast'); toast.textContent = message; toast.classList.add('show');
  clearTimeout(app.toastTimer); app.toastTimer = setTimeout(() => toast.classList.remove('show'), 3800);
};

const visuals = createBodyRenderer(sceneContext, message => app.showToast(message));
let controls;
let table;
let inspector;

app.updateSelectionHint = () => {
  const body = app.getSelectedBody();
  document.getElementById('hud-grab').textContent = body ? `Selected: ${body.name} (Esc or click empty space to unselect)` : 'Click a body to select, or drag to move in 3D';
};
app.selectBody = id => {
  app.selectedId = id;
  if (!id) app.focusedBodyId = null;
  const selected = app.getSelectedBody();
  if (selected) controls?.setSelectedScale(selected);
  inspector?.render(); app.tableDirty = true; app.updateSelectionHint();
};
app.getTargetBody = () => app.bodies.find(body => body.id === document.getElementById('assetTarget').value) || app.getSelectedBody() || app.bodies[0];
app.removeBody = body => {
  visuals.remove(body);
  app.bodies = app.bodies.filter(item => item !== body);
  if (app.focusedBodyId === body.id) app.focusedBodyId = null;
  if (app.selectedId === body.id) app.selectBody(app.bodies[0]?.id ?? null);
  app.tableDirty = true; app.invalidateBaseline();
};
app.onEdit = (body, key, value) => {
  if (key === 'name') body.name = value.trim() || body.name;
  else {
    body[key] = value;
    if (key === 'm') body.r = radiusFromMass(body.m);
    if (key === 'r') body.m = massFromRadius(body.r);
    if (key === 'm' || key === 'r') {
      body.baseRadius = body.r;
      body.visualScale = 1;
    }
    if (['x', 'y', 'z'].includes(key)) body.trail = [];
  }
  app.invalidateBaseline();
  if (key === 'name') {
    app.tableDirty = true;
    inspector?.render();
  } else {
    inspector?.refresh();
    table?.refresh();
  }
};
app.refreshInspector = () => inspector?.render();
app.focusBody = body => {
  app.focusedBodyId = body.id;
  sceneContext.focus(new sceneContext.THREE.Vector3(body.x * app.sceneScale, body.z * app.sceneScale, -body.y * app.sceneScale), Math.max(.06, body.r * body.renderScale * app.sceneScale));
};
app.addBody = () => {
  app.bodyCount++;
  let body;
  if (!app.bodies.length) body = createBodyData('Planet', 5.972e24, 0, 0, 0, 0, 0, 0, app.colorIndex++, 'earth');
  else {
    const reference = app.bodies.reduce((largest, current) => current.m > largest.m ? current : largest);
    const mass = 1e22;
    const provisionalRadius = radiusFromMass(mass);
    const distance = (reference.r + provisionalRadius) * (1.2 + .15 * Math.random());
    const angle = Math.random() * Math.PI * 2, inclination = (Math.random() - .5) * .7;
    const speed = Math.sqrt(G * (reference.m + mass) / distance);
    const rx = distance * Math.cos(angle), ry = distance * Math.sin(angle) * Math.cos(inclination), rz = distance * Math.sin(angle) * Math.sin(inclination);
    const vx = -speed * Math.sin(angle), vy = speed * Math.cos(angle) * Math.cos(inclination), vz = speed * Math.cos(angle) * Math.sin(inclination);
    body = createBodyData(`Body ${app.bodyCount}`, mass, reference.x + rx, reference.y + ry, reference.z + rz, reference.vx + vx, reference.vy + vy, reference.vz + vz, app.colorIndex++, 'moon');
  }
  body.renderScale = app.renderScale;
  app.bodies.push(body); visuals.attach(body); app.selectBody(body.id); app.invalidateBaseline(); app.showToast(`Added ${body.name}`);
};
app.loadPreset = key => {
  const preset = PRESETS[key];
  app.bodies.forEach(visuals.remove); app.bodies = []; app.colorIndex = 0; app.bodyCount = 0;
  app.focusedBodyId = null;
  app.sceneScale = 120 / preset.view;
  app.renderScale = 10 ** (preset.size || 0);
  app.bodies = preset.bodies.map(([name, mass, x, y, z, vx, vy, vz, surface]) => {
    const body = createBodyData(name, mass, x * 1e3, y * 1e3, z * 1e3, vx * 1e3, vy * 1e3, vz * 1e3, app.colorIndex++, surface);
    visuals.attach(body); return body;
  });
  visuals.setDebrisField(key, app.bodies);
  app.bodyCount = app.bodies.length; app.simTime = 0; app.invalidateBaseline();
  controls.setWarpValue(preset.warp); document.getElementById('hmax').value = preset.hmax;
  app.bodies.forEach(body => { body.renderScale = app.renderScale; });
  document.getElementById('size').value = 0;
  sceneContext.controls.target.set(0, 0, 0); sceneContext.camera.position.set(0, 145, 215);
  controls.setBaseZoom(sceneContext.camera.position.distanceTo(sceneContext.controls.target));
  controls.setPresetKey(key); app.selectBody(app.bodies[0]?.id ?? null);
  app.logLines = [`Loaded preset: ${preset.label}`]; document.getElementById('log').textContent = app.logLines[0];
  app.tableDirty = true;
};
app.fitView = () => {
  const points = app.bodies.map(body => new sceneContext.THREE.Vector3(body.x * app.sceneScale, body.z * app.sceneScale, -body.y * app.sceneScale));
  const distance = sceneContext.fit(points); if (distance) controls.setBaseZoom(distance);
};

app.setRunning = running => controls.setRunning(running);
app.togglePlayback = () => controls.togglePlayback();
app.changeWarp = direction => controls.changeWarp(direction);
app.zoomBy = factor => controls.zoomBy(factor);

table = createBodyTable({
  getBodies: () => app.bodies,
  getSelectedId: () => app.selectedId,
  selectBody: app.selectBody,
  removeBody: app.removeBody,
  onEdit: app.onEdit,
  onFocus: app.focusBody
});
inspector = createInspector({
  getSelected: app.getSelectedBody,
  onEdit: app.onEdit,
  onFocus: app.focusBody,
  onUnselect: () => app.selectBody(null),
  onDelete: app.removeBody
});
controls = bindControls(app, visuals, sceneContext);
const interaction = createInteraction(sceneContext, app);
app.refreshInputs = () => { table.refresh(); inspector.refresh(); };

function formatTime(seconds) {
  if (seconds < 7200) return `${(seconds / 60).toFixed(1)} min`;
  if (seconds < 172800) return `${(seconds / 3600).toFixed(2)} h`;
  if (seconds < 6.4e7) return `${(seconds / 86400).toFixed(2)} days`;
  return `${(seconds / 3.156e7).toFixed(3)} years`;
}
function updateStats() {
  const current = diagnostics3D(app.bodies);
  if (!app.baseline) app.baseline = current;
  const drift = (value, initial) => initial === 0 ? '-' : `${(((value - initial) / Math.abs(initial)) * 100).toFixed(5)} %`;
  document.getElementById('stats').textContent =
    `time        ${formatTime(app.simTime)}\n` +
    `bodies      ${app.bodies.length}\n` +
    `energy      ${current.E.toExponential(4)} J    drift ${drift(current.E, app.baseline.E)}\n` +
    `ang. mom.   ${current.L.toExponential(4)}       drift ${drift(current.L, app.baseline.L)}\n` +
    `|momentum|  ${current.p.toExponential(4)}`;
}
function updateScaleBar() {
  const distance = sceneContext.camera.position.distanceTo(sceneContext.controls.target);
  const height = 2 * distance * Math.tan(sceneContext.THREE.MathUtils.degToRad(sceneContext.camera.fov / 2));
  const metersPerPixel = height / (wrap.clientHeight || 600) / app.sceneScale;
  const targetMeters = 110 * metersPerPixel;
  if (!(targetMeters > 0) || !Number.isFinite(targetMeters)) return;
  const power = 10 ** Math.floor(Math.log10(targetMeters));
  const ratio = targetMeters / power;
  const niceMeters = power * (ratio >= 5 ? 5 : ratio >= 2 ? 2 : 1);
  document.getElementById('scale-bar').style.width = `${Math.max(24, Math.round(niceMeters / metersPerPixel))}px`;
  document.getElementById('scale-label').textContent = `${(niceMeters / 1e3).toLocaleString()} km`;
}

let frame = 0;
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min((now - app.lastTime) / 1000, .05); app.lastTime = now;
  let elapsedTime = 0;
  if (app.running && app.bodies.length) {
    const elapsed = advance(app.bodies, dt * controls.warp, controls.hmax, () => resolveCollisions(
      app.bodies, app.collisionMode, radiusFromMass, (larger, smaller) => {
        visuals.remove(smaller);
        if (app.focusedBodyId === smaller.id) app.focusedBodyId = larger.id;
        if (app.selectedId === smaller.id) app.selectBody(larger.id);
        app.logMsg(`${smaller.name} merged into ${larger.name}`); app.invalidateBaseline(); app.tableDirty = true;
      }
    ));
    elapsedTime = elapsed;
    app.simTime += elapsed;
  }
  if (app.tableDirty) { table.render(); inspector.render(); app.tableDirty = false; }
  sceneContext.controls.update();
  interaction.updateMovement(dt);
  const focusedBody = app.bodies.find(body => body.id === app.focusedBodyId);
  if (focusedBody) {
    const position = new sceneContext.THREE.Vector3(
      focusedBody.x * app.sceneScale,
      focusedBody.z * app.sceneScale,
      -focusedBody.y * app.sceneScale
    );
    const cameraOffset = sceneContext.camera.position.clone().sub(sceneContext.controls.target);
    sceneContext.controls.target.copy(position);
    sceneContext.camera.position.copy(position).add(cameraOffset);
  } else if (document.getElementById('follow').checked && app.bodies.length) {
    let total = 0, x = 0, y = 0, z = 0;
    for (const body of app.bodies) { total += body.m; x += body.m * body.x; y += body.m * body.y; z += body.m * body.z; }
    if (total) {
      const center = new sceneContext.THREE.Vector3(x / total * app.sceneScale, z / total * app.sceneScale, -y / total * app.sceneScale);
      const delta = center.clone().sub(sceneContext.controls.target); sceneContext.controls.target.copy(center); sceneContext.camera.position.add(delta);
    }
  }
  visuals.update(app.bodies, app.running ? dt : 0, app.sceneScale, elapsedTime);
  if (frame % 6 === 0) app.refreshInputs();
  if (frame % 8 === 0) {
    updateStats(); updateScaleBar(); document.getElementById('hud-time').textContent = `t = ${formatTime(app.simTime)}`;
  }
  frame++;
  controls.syncZoom(); sceneContext.renderer.render(sceneContext.scene, sceneContext.camera);
}

app.loadPreset('sat3d');
requestAnimationFrame(animate);
