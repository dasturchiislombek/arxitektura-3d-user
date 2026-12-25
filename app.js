import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';

const PRICES = { brick: 1800, cement: 55000, sand: 140000, yardPerM2: 120000 };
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

const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 1.1);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1d6, 1.6);
sun.position.set(28, 45, 25);
sun.castShadow = true;
scene.add(sun);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(340, 340),
  new THREE.MeshStandardMaterial({ color: 0x1f3a29, roughness: 0.95 })
);
ground.rotation.x = -Math.PI / 2;
scene.add(ground);

const road = new THREE.Mesh(
  new THREE.BoxGeometry(140, 0.06, 7),
  new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.35, metalness: 0.25 })
);
road.position.set(0, 0.03, 28);
scene.add(road);

const building = new THREE.Group();
scene.add(building);

let isEvening = true;
let mode = 'orbit';
let orbitYaw = 0.22, orbitPitch = 0.52, orbitDist = 42;
let walkPos = new THREE.Vector3(0, 1.65, 10);
let walkYaw = 0, walkPitch = 0;

function applyLighting() {
  if (isEvening) {
    scene.background = new THREE.Color(0x171f30);
    scene.fog.color.setHex(0x171f30);
    hemi.intensity = 0.85;
    sun.intensity = 0.9;
    sun.color.setHex(0xffc999);
    el('btnTime').textContent = '☀️ Kunduzgi yorug‘lik';
  } else {
    scene.background = new THREE.Color(0x93c5fd);
    scene.fog.color.setHex(0x93c5fd);
    hemi.intensity = 1.45;
    sun.intensity = 2.0;
    sun.color.setHex(0xffffff);
    el('btnTime').textContent = '🌙 Kechki yorug‘lik';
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

function addColumn(parent, x, y, z, h, mat) {
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.25, 0.7), mat);
  base.position.set(x, y - h / 2 + 0.125, z);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, h - 0.5, 16), mat);
  shaft.position.set(x, y, z);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.25, 0.76), mat);
  cap.position.set(x, y + h / 2 - 0.125, z);
  parent.add(base, shaft, cap);
}

function buildScene() {
  const floors = syncFloorsDropdown();
  const rooms = parseInt(el('rooms').value) || 8;
  const L = Math.max(8, parseFloat(el('len').value) || 20);
  const W = Math.max(6, parseFloat(el('wid').value) || 12);
  const H = Math.max(2.7, parseFloat(el('hei').value) || 3.5);
  const yardD = Math.max(2, parseFloat(el('yardDepth').value) || 10);
  const thickG = parseFloat(el('thick').value) || 1.5;
  const waste = 1 + (Math.max(0, parseFloat(el('waste').value) || 0) / 100);

  const wallMat = new THREE.MeshStandardMaterial({ color: el('wallColor').value, roughness: 0.72 });
  const roofMat = new THREE.MeshStandardMaterial({ color: el('roofColor').value, roughness: 0.55 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
  const sofaMat = new THREE.MeshStandardMaterial({ color: el('sofaColor').value, roughness: 0.85 });
  const winMat = new THREE.MeshStandardMaterial({
    color: isEvening ? 0xfbbf24 : 0x1e293b,
    emissive: isEvening ? 0xd97706 : 0x000000,
    emissiveIntensity: isEvening ? 0.65 : 0,
    roughness: 0.2
  });
  const wallT = thickG === 0.5 ? 0.15 : thickG === 1 ? 0.25 : 0.38;

  building.clear();

  const plotZ = W + yardD;
  const houseCenterZ = -yardD / 2;

  const yardFloor = new THREE.Mesh(
    new THREE.BoxGeometry(L + 1.2, 0.12, plotZ + 1.2),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 })
  );
  yardFloor.position.set(0, 0.06, 0);
  building.add(yardFloor);

  const path = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.16, yardD + 2),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.7 })
  );
  path.position.set(0, 0.09, W / 2 + yardD / 2 - 0.5);
  building.add(path);

  const carport = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.18, 6.2), roofMat);
  carport.position.set(-L * 0.34, 3.0, W / 2 + yardD * 0.38);
  carport.rotation.x = 0.12;
  building.add(carport);
  [-L * 0.34 - 2.5, -L * 0.34 + 2.5].forEach(px => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.9, 0.22), new THREE.MeshStandardMaterial({ color: 0x5c3a21 }));
    post.position.set(px, 1.45, W / 2 + yardD * 0.38 + 2.6);
    building.add(post);
  });

  const fenceH = 2.8;
  const fenceZ = plotZ / 2;
  const gateW = 3.2;
  const segW = (L - gateW) / 2;

  const fLeft = new THREE.Mesh(new THREE.BoxGeometry(segW, fenceH, 0.35), wallMat);
  fLeft.position.set(-(gateW / 2 + segW / 2), fenceH / 2, fenceZ);
  const fRight = new THREE.Mesh(new THREE.BoxGeometry(segW, fenceH, 0.35), wallMat);
  fRight.position.set(gateW / 2 + segW / 2, fenceH / 2, fenceZ);
  const fCap = new THREE.Mesh(new THREE.BoxGeometry(L + 0.5, 0.24, 0.5), roofMat);
  fCap.position.set(0, fenceH + 0.12, fenceZ);
  building.add(fLeft, fRight, fCap);

  [-L / 2, -gateW / 2, gateW / 2, L / 2].forEach(x => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.75, fenceH + 0.45, 0.75), trimMat);
    pillar.position.set(x, (fenceH + 0.45) / 2, fenceZ);
    building.add(pillar);
  });

  [-L / 2, L / 2].forEach(x => {
    const sideFence = new THREE.Mesh(new THREE.BoxGeometry(0.35, fenceH, plotZ), wallMat);
    sideFence.position.set(x, fenceH / 2, 0);
    building.add(sideFence);
  });

  for (let f = 0; f < floors; f++) {
    const y0 = f * H;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(L - 0.6, 0.24, W), new THREE.MeshStandardMaterial({ color: 0xd6c7b2 }));
    slab.position.set(0, y0 + 0.12, houseCenterZ);
    building.add(slab);

    const backW = new THREE.Mesh(new THREE.BoxGeometry(L - 0.6, H, wallT), wallMat);
    backW.position.set(0, y0 + H / 2, houseCenterZ - W / 2);
    const leftW = new THREE.Mesh(new THREE.BoxGeometry(wallT, H, W), wallMat);
    leftW.position.set(-(L - 0.6) / 2, y0 + H / 2, houseCenterZ);
    const rightW = new THREE.Mesh(new THREE.BoxGeometry(wallT, H, W), wallMat);
    rightW.position.set((L - 0.6) / 2, y0 + H / 2, houseCenterZ);

    const doorGap = 2.4;
    const seg = ((L - 0.6) - doorGap) / 2;
    const fL = new THREE.Mesh(new THREE.BoxGeometry(seg, H, wallT), wallMat);
    fL.position.set(-(doorGap / 2 + seg / 2), y0 + H / 2, houseCenterZ + W / 2);
    const fR = new THREE.Mesh(new THREE.BoxGeometry(seg, H, wallT), wallMat);
    fR.position.set(doorGap / 2 + seg / 2, y0 + H / 2, houseCenterZ + W / 2);
    building.add(backW, leftW, rightW, fL, fR);

    addColumn(building, -2.0, y0 + H / 2, houseCenterZ + W / 2 + 1.1, H, trimMat);
    addColumn(building, 2.0, y0 + H / 2, houseCenterZ + W / 2 + 1.1, H, trimMat);

    [-L * 0.28, L * 0.28].forEach(x => {
      const win = new THREE.Mesh(new THREE.BoxGeometry(3.0, 2.0, 0.16), winMat);
      win.position.set(x, y0 + 1.9, houseCenterZ + W / 2 + 0.08);
      building.add(win);
    });

    const cols = Math.max(1, Math.ceil(rooms / 2));
    for (let c = 1; c < cols; c++) {
      const xPos = -(L - 0.6) / 2 + ((L - 0.6) / cols) * c;
      const div = new THREE.Mesh(new THREE.BoxGeometry(0.16, H, W * 0.85), wallMat);
      div.position.set(xPos, y0 + H / 2, houseCenterZ);
      building.add(div);
    }

    const sofa = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.85, 1.0), sofaMat);
    sofa.position.set(0, y0 + 0.65, houseCenterZ);
    building.add(sofa);
  }

  const topY = floors * H;
  if (el('bType').value === 'house') {
    const mainRoof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(L, W) * 0.68, 3.2, 4), roofMat);
    mainRoof.rotation.y = Math.PI / 4;
    mainRoof.position.set(0, topY + 1.6, houseCenterZ);
    const porchRoof = new THREE.Mesh(new THREE.ConeGeometry(4.4, 2.1, 4), trimMat);
    porchRoof.rotation.y = Math.PI / 4;
    porchRoof.position.set(0, topY + 1.05, houseCenterZ + W / 2 + 0.8);
    building.add(mainRoof, porchRoof);
  } else {
    const cap = new THREE.Mesh(new THREE.BoxGeometry(L + 0.4, 0.45, W + 0.4), roofMat);
    cap.position.set(0, topY + 0.22, houseCenterZ);
    building.add(cap);
  }

  const perim = 2 * (L + W);
  const innerArea = (rooms - 1) * (W * 0.6) * H * floors;
  const fenceArea = 2 * (L + plotZ) * fenceH;
  const totalArea = perim * H * floors + innerArea + fenceArea;
  const coeff = thickG === 0.5 ? 51 : thickG === 1 ? 102 : 153;
  const bricks = Math.ceil(totalArea * coeff * waste);
  const mortarM3 = totalArea * wallT * 0.24;
  const cementBags = Math.ceil((mortarM3 * 320) / 50);
  const sandM3 = Number((mortarM3 * 1.1).toFixed(2));
  const yardArea = Math.round(L * yardD);
  const totalCost = Math.round(
    bricks * PRICES.brick +
    cementBags * PRICES.cement +
    sandM3 * PRICES.sand +
    yardArea * PRICES.yardPerM2
  );

  el('stArea').textContent = `${totalArea.toFixed(1)} m²`;
  el('stBrick').textContent = `${bricks.toLocaleString()} dona`;
  el('stCement').textContent = `${cementBags} qop`;
  el('stSand').textContent = `${sandM3} m³`;
  el('stYard').textContent = `${yardArea} m²`;
  el('stTotal').textContent = `${totalCost.toLocaleString()} so‘m`;
}

buildScene();
['bType','rooms','len','wid','hei','floors','yardDepth','wallColor','roofColor','sofaColor','thick','waste'].forEach(id => {
  el(id).addEventListener('input', buildScene);
});

el('btnTime').onclick = () => {
  isEvening = !isEvening;
  applyLighting();
  buildScene();
};

function enterFloor(floorNum) {
  const H = Math.max(2.7, parseFloat(el('hei').value) || 3.5);
  const yardD = Math.max(2, parseFloat(el('yardDepth').value) || 10);
  const W = Math.max(6, parseFloat(el('wid').value) || 12);
  walkPos.set(0, (floorNum - 1) * H + 1.65, -yardD / 2 + W / 2 - 1.5);
  walkYaw = 0; walkPitch = 0;
  setMode('walk');
}

const joyWrap = el('joyWrap');
function setMode(m) {
  mode = m;
  el('btnOrbit').classList.toggle('active', m === 'orbit');
  el('btnWalk').classList.toggle('active', m === 'walk');
  joyWrap.style.display = m === 'walk' ? 'block' : 'none';
}
el('btnOrbit').onclick = () => setMode('orbit');
el('btnWalk').onclick = () => enterFloor(parseInt(el('activeFloor').value) || 1);
el('tpInside').onclick = () => enterFloor(parseInt(el('activeFloor').value) || 1);

el('togglePanel').onclick = () => {
  const p = el('panel');
  p.style.display = p.style.display === 'none' ? 'block' : 'none';
};

el('btnShot').onclick = () => {
  renderer.render(scene, camera);
  const a = document.createElement('a');
  a.download = 'uy-3d-korinish.png';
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
    orbitPitch = Math.max(0.18, Math.min(1.32, orbitPitch + dy * 0.008));
  } else {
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
  } else {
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
    camera.position.copy(walkPos);
    camera.quaternion.setFromEuler(new THREE.Euler(walkPitch, walkYaw, 0, 'YXZ'));
  }
  renderer.render(scene, camera);
}
loop();

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
