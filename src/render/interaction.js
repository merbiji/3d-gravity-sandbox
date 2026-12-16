import * as THREE from 'three';

export function createInteraction(context, app) {
  const { renderer, camera, controls, dropLine, dropRing } = context;
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const plane = new THREE.Plane();
  const offset = new THREE.Vector3();
  const intersection = new THREE.Vector3();
  const keysDown = new Set();
  let hovered = null, grabbed = null, startHeight = 0, startPointerY = 0;
  let pointerDown = { x: 0, y: 0 };
  let wasRunning = true;

  const toScene = body => new THREE.Vector3(body.x * app.sceneScale, body.z * app.sceneScale, -body.y * app.sceneScale);
  function updatePointer(event) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
  }
  function pick(event) {
    updatePointer(event); raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(app.bodies.map(body => body.meshGroup).filter(Boolean), true);
    let object = hits[0]?.object;
    while (object && !object.userData.body) object = object.parent;
    return object?.userData.body ?? null;
  }
  function guide(position) {
    dropLine.visible = dropRing.visible = true;
    const attr = dropLine.geometry.attributes.position;
    attr.setXYZ(0, position.x, position.y, position.z); attr.setXYZ(1, position.x, 0, position.z);
    attr.needsUpdate = true; dropLine.computeLineDistances();
    dropRing.position.set(position.x, .05, position.z);
    const scale = Math.max(1.5, Math.abs(position.y) * .06 + 1.5); dropRing.scale.set(scale, scale, scale);
  }
  renderer.domElement.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    pointerDown = { x: event.clientX, y: event.clientY };
    const body = pick(event); if (!body) return;
    app.selectBody(body.id);
    grabbed = body; body.grabbed = true; controls.enabled = false;
    renderer.domElement.setPointerCapture(event.pointerId);
    if (document.getElementById('pauseWhileGrab').checked) { wasRunning = app.running; app.setRunning(false); }
    const position = toScene(body); startHeight = position.y; startPointerY = event.clientY;
    plane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), position);
    raycaster.setFromCamera(pointer, camera);
    if (raycaster.ray.intersectPlane(plane, intersection)) offset.subVectors(position, intersection); else offset.set(0, 0, 0);
    guide(position); document.getElementById('hud-grab').textContent = `Grabbed: ${body.name} (Hold Shift for vertical Z)`;
    renderer.domElement.style.cursor = 'grabbing';
  });
  renderer.domElement.addEventListener('pointermove', event => {
    if (grabbed) {
      updatePointer(event);
      const position = toScene(grabbed);
      if (event.shiftKey) {
        position.y = startHeight + (startPointerY - event.clientY) * camera.position.distanceTo(position) * .0022;
      } else {
        startHeight = position.y; startPointerY = event.clientY;
        plane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), position);
        raycaster.setFromCamera(pointer, camera);
        if (raycaster.ray.intersectPlane(plane, intersection)) { position.x = intersection.x + offset.x; position.z = intersection.z + offset.z; }
      }
      grabbed.x = position.x / app.sceneScale; grabbed.y = -position.z / app.sceneScale; grabbed.z = position.y / app.sceneScale;
      grabbed.trail = []; app.invalidateBaseline(); guide(position); app.refreshInputs(); return;
    }
    const body = pick(event);
    if (body !== hovered) {
      if (hovered?.meshGroup) hovered.meshGroup.getObjectByName('hoverHalo').material.opacity = 0;
      hovered = body;
      if (body?.meshGroup) { body.meshGroup.getObjectByName('hoverHalo').material.opacity = .35; renderer.domElement.style.cursor = 'grab'; document.getElementById('hud-grab').textContent = `Hovering: ${body.name} (Click to select / Drag to move)`; }
      else { renderer.domElement.style.cursor = 'default'; app.updateSelectionHint(); }
    }
  });
  function release(event) {
    if (!grabbed) {
      if (event.type === 'pointerup' && event.button === 0 && Math.hypot(event.clientX - pointerDown.x, event.clientY - pointerDown.y) < 5 && !pick(event) && app.selectedId) app.selectBody(null);
      return;
    }
    if (event.pointerId !== undefined) { try { renderer.domElement.releasePointerCapture(event.pointerId); } catch {} }
    if (document.getElementById('zeroVelOnDrop').checked) grabbed.vx = grabbed.vy = grabbed.vz = 0;
    grabbed.grabbed = false; grabbed = null; controls.enabled = true; dropLine.visible = dropRing.visible = false;
    app.invalidateBaseline();
    if (document.getElementById('pauseWhileGrab').checked && wasRunning) app.setRunning(true);
    renderer.domElement.style.cursor = hovered ? 'grab' : 'default'; app.updateSelectionHint();
  }
  renderer.domElement.addEventListener('pointerup', release);
  renderer.domElement.addEventListener('pointercancel', release);

  const editable = 'input,textarea,select,[contenteditable="true"]';
  window.addEventListener('keydown', event => {
    if (event.target.closest?.(editable)) return;
    const key = event.key.toLowerCase();
    if (['w', 'a', 's', 'd', 'q', 'e', 'shift'].includes(key)) { keysDown.add(key); event.preventDefault(); return; }
    if (event.repeat) return;
    if (key === '+' || key === '=') app.zoomBy(.9);
    if (key === '-' || key === '_') app.zoomBy(1.1);
    if (key === 'n') document.getElementById('add').click();
    if (key === 'x') document.getElementById('deleteSelectedBtn').click();
    if (key === 'escape' && app.selectedId) app.selectBody(null);
  });
  window.addEventListener('keyup', event => keysDown.delete(event.key.toLowerCase()));
  window.addEventListener('blur', () => keysDown.clear());
  window.addEventListener('keydown', event => {
    if (event.target.closest?.(editable)) return;
    if (event.code === 'Space') { event.preventDefault(); if (!event.repeat) app.togglePlayback(); }
    if (event.key === ']') app.changeWarp(1);
    if (event.key === '[') app.changeWarp(-1);
  });

  function updateMovement(dt) {
    if (!keysDown.size) return;
    const forward = new THREE.Vector3(); camera.getWorldDirection(forward); forward.y = 0; forward.normalize();
    const up = new THREE.Vector3(0, 1, 0);
    const right = new THREE.Vector3().crossVectors(forward, up).normalize();
    let speed = Math.max(camera.position.distanceTo(controls.target) * .6, 1);
    if (keysDown.has('shift')) speed *= 3;
    const movement = new THREE.Vector3();
    if (keysDown.has('w')) movement.add(forward); if (keysDown.has('s')) movement.sub(forward);
    if (keysDown.has('d')) movement.add(right); if (keysDown.has('a')) movement.sub(right);
    if (keysDown.has('e')) movement.add(up); if (keysDown.has('q')) movement.sub(up);
    if (movement.lengthSq()) { movement.normalize().multiplyScalar(speed * dt); camera.position.add(movement); controls.target.add(movement); }
  }
  return { updateMovement };
}
