import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';

const PRICES = { brick: 1800, cement: 55000, sand: 140000 };
const el = id => document.getElementById(id);

function setRole(role) {
  document.body.classList.toggle('user-mode', role === 'user');
  el('roleBadge').textContent = role === 'master' ? '👷 Ustamiz rejimi' : '🧑 Oddiy odam rejimi';
  el('roleModal').style.display = 'none';
}
el('chooseMaster').onclick = () => setRole('master');
el('chooseUser').onclick = () => setRole('user');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1b2436);
scene.fog = new THREE.FogExp2(0x1b2436, 0.006);

const camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.1, 400);
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 1.15);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1d6, 1.6);
sun.position.set(28, 45, 25);
scene.add(sun);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(340, 340),
  new THREE.MeshStandardMaterial({ color: 0x1f3a29, roughness: 0.95 })
);
ground.rotation.x = -Math.PI / 2;
scene.add(ground);

const building = new THREE.Group();
scene.add(building);

let isEvening = true;
let mode = 'orbit'; // 'orbit' | 'plan' | 'walk'
let orbitYaw = 0.2, orbitPitch = 0.42, orbitDist = 44;
let walkPos = new THREE.Vector3(0, 1.65, 8);
let walkYaw = 0, walkPitch = 0;

function applyLighting() {
  if (isEvening) {
    scene.background = new THREE.Color(0x171f30);
    scene.fog.color.setHex(0x171f30);
    hemi.intensity = 0.9;
    sun.intensity = 0.95;
    el('btnTime').textContent = '☀️ Kunduzgi';
  } else {
    scene.background = new THREE.Color(0x93c5fd);
    scene.fog.color.setHex(0x93c5fd);
    hemi.intensity = 1.5;
    sun.intensity = 2.1;
    el('btnTime').textContent = '🌙 Kechki';
  }
}
applyLighting();

function syncFloorsDropdown() {
  const floors = Math.max(1, Math.min(12, parseInt(el('floors').value) || 1));
  const cur = Math.min(floors, parseInt(el('activeFloor').value) || 1);
  el('activeFloor').innerHTML = Array.from({ length: floors }, (_, i) =>
    `<option value="${i + 1}" ${i + 1 === cur ? 'selected' : ''}>${i + 1}-qavat</option>`
  ).join('');
  return floors;
}

function addStairs(parent, x, y0, z, H, trimMat) {
  const steps = 14;
  const stepH = H / steps;
  const stepD = 0.34;
  for (let i = 0; i < steps; i++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(1.3, stepH * 0.65, stepD), trimMat);
    step.position.set(x, y0 + (i + 0.5) * stepH, z - i * stepD);
    parent.add(step);
  }
}

function drawPlan2D(L, W, rooms, floors, activeFloor) {
  const c = el('planCanvas');
  c.width = innerWidth;
  c.height = innerHeight;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, c.width, c.height);

  const pad = 90;
  const scale = Math.min((c.width - pad * 2) / L, (c.height - pad * 2) / W);
  const ox = (c.width - L * scale) / 2;
  const oy = (c.height - W * scale) / 2;

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText(`2D Chizma — ${activeFloor}-qavat (jami ${floors} qavat) | ${L}m × ${W}m`, ox, oy - 24);

  ctx.lineWidth = 6;
  ctx.strokeStyle = '#111827';
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(ox, oy, L * scale, W * scale);
  ctx.strokeRect(ox, oy, L * scale, W * scale);

  const cols = Math.max(2, Math.ceil(rooms / 2));
  const cw = (L * scale) / cols;
  const ch = (W * scale) / 2;
  const labels = ['Mehmonxona', 'Xoll', 'Oshxona', 'Yotoqxona', 'Yotoqxona', 'S/U', 'Bolalar', 'Kabinet'];

  ctx.lineWidth = 3;
  ctx.font = '13px sans-serif';
  ctx.fillStyle = '#1e293b';
  for (let r = 0; r < 2; r++) {
    for (let col = 0; col < cols; col++) {
      const idx = r * cols + col;
      if (idx >= rooms) continue;
      const rx = ox + col * cw;
      const ry = oy + r * ch;
      ctx.strokeRect(rx, ry, cw, ch);
      ctx.fillText(labels[idx] || `${idx + 1}-xona`, rx + 10, ry + 24);
    }
  }

  // Zina belgisi
  ctx.fillStyle = '#2563eb';
  ctx.fillRect(ox + L * scale * 0.52, oy + ch * 0.55, cw * 0.45, ch * 0.4);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('ZINA ↑', ox + L * scale * 0.56, oy + ch * 0.78);
}

function buildScene() {
  const floors = syncFloorsDropdown();
  const activeFloor = parseInt(el('activeFloor').value) || 1;
  const rooms = parseInt(el('rooms').value) || 6;
  const L = Math.max(8, parseFloat(el('len').value) || 18);
  const W = Math.max(6, parseFloat(el('wid').value) || 14);
  const H = Math.max(2.7, parseFloat(el('hei').value) || 3.5);
  const yardD = Math.max(2, parseFloat(el('yardDepth').value) || 10);
  const thickG = parseFloat(el('thick').value) || 1.5;
  const waste = 1 + (Math.max(0, parseFloat(el('waste').value) || 0) / 100);

  const wallMat = new THREE.MeshStandardMaterial({ color: el('wallColor').value, roughness: 0.72 });
  const roofMat = new THREE.MeshStandardMaterial({ color: el('roofColor').value, roughness: 0.55 });
  const trimMat = new THREE.MeshStandardMaterial({ color: el('trimColor').value, roughness: 0.45 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: isEvening ? 0xfbbf24 : 0x1e293b,
    emissive: isEvening ? 0xd97706 : 0x000000,
    emissiveIntensity: isEvening ? 0.6 : 0
  });
  const wallT = thickG === 0.5 ? 0.15 : thickG === 1 ? 0.25 : 0.38;

  building.clear();
  const houseCenterZ = -yardD / 2;

  // Kirish zinapoyasi
  for (let s = 0; s < 4; s++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.22, 0.65), trimMat);
    step.position.set(0, s * 0.22 + 0.11, houseCenterZ + W / 2 + 2.8 - s * 0.45);
    building.add(step);
  }

  for (let f = 0; f < floors; f++) {
    const y0 = f * H;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(L, 0.25, W), new THREE.MeshStandardMaterial({ color: 0xd6c7b2 }));
    slab.position.set(0, y0 + 0.125, houseCenterZ);
    building.add(slab);

    const backW = new THREE.Mesh(new THREE.BoxGeometry(L, H, wallT), wallMat);
    backW.position.set(0, y0 + H / 2, houseCenterZ - W / 2);
    const leftW = new THREE.Mesh(new THREE.BoxGeometry(wallT, H, W), wallMat);
    leftW.position.set(-L / 2, y0 + H / 2, houseCenterZ);
    const rightW = new THREE.Mesh(new THREE.BoxGeometry(wallT, H, W), wallMat);
    rightW.position.set(L / 2, y0 + H / 2, houseCenterZ);

    const doorGap = 2.6;
    const seg = (L - doorGap) / 2;
    const fL = new THREE.Mesh(new THREE.BoxGeometry(seg, H, wallT), wallMat);
    fL.position.set(-(doorGap / 2 + seg / 2), y0 + H / 2, houseCenterZ + W / 2);
    const fR = new THREE.Mesh(new THREE.BoxGeometry(seg, H, wallT), wallMat);
    fR.position.set(doorGap / 2 + seg / 2, y0 + H / 2, houseCenterZ + W / 2);
    building.add(backW, leftW, rightW, fL, fR);

    // Ustunlar va qora romli derazalar
    [-2.1, 2.1].forEach(x => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, H, 16), wallMat);
      col.position.set(x, y0 + H / 2, houseCenterZ + W / 2 + 1.0);
      building.add(col);
    });
    [-L * 0.3, L * 0.3].forEach(x => {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.2, 0.2), trimMat);
      frame.position.set(x, y0 + 1.9, houseCenterZ + W / 2 + 0.08);
      const pane = new THREE.Mesh(new THREE.BoxGeometry(2.9, 1.9, 0.22), glassMat);
      pane.position.set(x, y0 + 1.9, houseCenterZ + W / 2 + 0.09);
      building.add(frame, pane);
    });

    // Qavatlararo zina
    if (f < floors - 1) {
      addStairs(building, L * 0.22, y0 + 0.25, houseCenterZ + 1.5, H, trimMat);
    }
  }

  const topY = floors * H;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(L, W) * 0.72, 3.3, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.set(0, topY + 1.65, houseCenterZ);
  building.add(roof);

  // Smeta
  const perim = 2 * (L + W);
  const innerArea = (rooms - 1) * (W * 0.6) * H * floors;
  const totalArea = perim * H * floors + innerArea;
  const coeff = thickG === 0.5 ? 51 : thickG === 1 ? 102 : 153;
  const bricks = Math.ceil(totalArea * coeff * waste);
  const mortarM3 = totalArea * wallT * 0.24;
  const cementBags = Math.ceil((mortarM3 * 320) / 50);
  const sandM3 = Number((mortarM3 * 1.1).toFixed(2));
  const totalCost = Math.round(bricks * PRICES.brick + cementBags * PRICES.cement + sandM3 * PRICES.sand);

  el('stArea').textContent = `${totalArea.toFixed(1)} m²`;
  el('stBrick').textContent = `${bricks.toLocaleString()} dona`;
  el('stCement').textContent = `${cementBags} qop`;
  el('stSand').textContent = `${sandM3} m³`;
  el('stTotal').textContent = `${totalCost.toLocaleString()} so‘m`;

  drawPlan2D(L, W, rooms, floors, activeFloor);
}

buildScene();
['bType','rooms','len','wid','hei','floors','yardDepth','wallColor','roofColor','trimColor','thick','waste','activeFloor'].forEach(id => {
  el(id).addEventListener('input', buildScene);
});

const joyWrap = el('joyWrap');
function setMode(m) {
  mode = m;
  el('btnOrbit').classList.toggle('active', m === 'orbit');
  el('btnPlan').classList.toggle('active', m === 'plan');
  el('btnWalk').classList.toggle('active', m === 'walk');
  el('planCanvas').classList.toggle('hidden', m !== 'plan');
  joyWrap.style.display = m === 'walk' ? 'block' : 'none';
}
el('btnOrbit').onclick = () => setMode('orbit');
el('btnPlan').onclick = () => setMode('plan');
el('btnWalk').onclick = () => {
  const f = parseInt(el('activeFloor').value) || 1;
  const H = parseFloat(el('hei').value) || 3.5;
  const yardD = parseFloat(el('yardDepth').value) || 10;
  walkPos.set(0, (f - 1) * H + 1.65, -yardD / 2 + 2);
  setMode('walk');
};
el('tpStairs').onclick = () => {
  const f = parseInt(el('activeFloor').value) || 1;
  const H = parseFloat(el('hei').value) || 3.5;
  const L = parseFloat(el('len').value) || 18;
  const yardD = parseFloat(el('yardDepth').value) || 10;
  walkPos.set(L * 0.22, (f - 1) * H + 1.8, -yardD / 2 + 1.5);
  setMode('walk');
};
el('btnTime').onclick = () => { isEvening = !isEvening; applyLighting(); buildScene(); };
el('togglePanel').onclick = () => {
  const p = el('panel');
  p.style.display = p.style.display === 'none' ? 'block' : 'none';
};
el('btnShot').onclick = () => {
  renderer.render(scene, camera);
  const a = document.createElement('a');
  a.download = 'uy-3d-chizma.png';
  a.href = renderer.domElement.toDataURL('image/png');
  a.click();
};

const keys = {};
addEventListener('keydown', e => keys[e.code] = true);
addEventListener('keyup', e => keys[e.code] = false);

let drag = false, px = 0, py = 0;
renderer.domElement.addEventListener('pointerdown', e => { drag = true; px = e.clientX; py = e.clientY; });
addEventListener('pointerup', () => drag = false);
addEventListener('pointermove', e => {
  if (!drag) return;
  const dx = e.clientX - px, dy = e.clientY - py;
  px = e.clientX; py = e.clientY;
  if (mode === 'orbit') {
    orbitYaw -= dx * 0.008;
    orbitPitch = Math.max(0.16, Math.min(1.3, orbitPitch + dy * 0.008));
  } else if (mode === 'walk') {
    walkYaw -= dx * 0.005;
    walkPitch = Math.max(-1.2, Math.min(1.2, walkPitch - dy * 0.005));
  }
});

let joyVec = { x: 0, y: 0 }, joyActive = false;
const knob = el('joyKnob');
joyWrap.addEventListener('pointerdown', () => joyActive = true);
addEventListener('pointerup', () => { joyActive = false; joyVec = { x: 0, y: 0 }; knob.style.left = '34px'; knob.style.top = '34px'; });
addEventListener('pointermove', e => {
  if (!joyActive) return;
  const r = joyWrap.getBoundingClientRect();
  let dx = e.clientX - (r.left + r.width / 2);
  let dy = e.clientY - (r.top + r.height / 2);
  const maxR = 34, d = Math.hypot(dx, dy);
  if (d > maxR) { dx = (dx / d) * maxR; dy = (dy / d) * maxR; }
  knob.style.left = (34 + dx) + 'px'; knob.style.top = (34 + dy) + 'px';
  joyVec.x = dx / maxR; joyVec.y = dy / maxR;
});

const clock = new THREE.Clock();
function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(clock.getDelta(), 0.05);
  if (mode === 'orbit') {
    const floors = parseInt(el('floors').value) || 1;
    const H = parseFloat(el('hei').value) || 3.5;
    const dist = Math.max(orbitDist, floors * H * 1.6 + 18);
    camera.position.set(
      dist * Math.sin(orbitYaw) * Math.cos(orbitPitch),
      floors * H * 0.4 + dist * Math.sin(orbitPitch),
      dist * Math.cos(orbitYaw) * Math.cos(orbitPitch)
    );
    camera.lookAt(0, floors * H * 0.35, 0);
  } else if (mode === 'walk') {
    const sp = 7 * dt;
    const fwd = new THREE.Vector3(-Math.sin(walkYaw), 0, -Math.cos(walkYaw));
    const rgt = new THREE.Vector3(Math.cos(walkYaw), 0, -Math.sin(walkYaw));
    let mf = -joyVec.y, mr = joyVec.x;
    if (keys['KeyW'] || keys['ArrowUp']) mf += 1;
    if (keys['KeyS'] || keys['ArrowDown']) mf -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) mr += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) mr -= 1;
    walkPos.addScaledVector(fwd, mf * sp);
    walkPos.addScaledVector(rgt, mr * sp);
    if (keys['KeyE']) walkPos.y += 4 * dt;
    if (keys['KeyQ']) walkPos.y = Math.max(1.65, walkPos.y - 4 * dt);
    camera.position.copy(walkPos);
    camera.quaternion.setFromEuler(new THREE.Euler(walkPitch, walkYaw, 0, 'YXZ'));
  }
  if (mode !== 'plan') renderer.render(scene, camera);
}
loop();

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  if (mode === 'plan') buildScene();
});
