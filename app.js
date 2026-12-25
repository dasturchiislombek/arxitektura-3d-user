import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';

const PRICES = { brick: 1800, cement: 55000, sand: 140000, yardPerM2: 120000 };
const el = id => document.getElementById(id);

// Rol tanlash
function setRole(role) {
  document.body.classList.toggle('user-mode', role === 'user');
  el('roleBadge').textContent = role === 'master' ? '👷 Ustamiz rejimi' : '🧑 Oddiy odam rejimi';
  el('roleModal').style.display = 'none';
}
el('chooseMaster').onclick = () => setRole('master');
el('chooseUser').onclick = () => setRole('user');

// 3D Sahna
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b1220);
scene.fog = new THREE.FogExp2(0x0b1220, 0.008);

const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 320);
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xf8fafc, 0x1e293b, 1.3));
const sun = new THREE.DirectionalLight(0xffffff, 1.6);
sun.position.set(25, 42, 22);
sun.castShadow = true;
scene.add(sun);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(260, 260),
  new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.95 })
);
ground.rotation.x = -Math.PI / 2;
scene.add(ground);

const building = new THREE.Group();
scene.add(building);

let mode = 'orbit';
let orbitYaw = 0.65, orbitPitch = 0.36, orbitDist = 34;
let walkPos = new THREE.Vector3(0, 1.65, 4);
let walkYaw = 0, walkPitch = 0;

function syncFloorsDropdown() {
  const floors = Math.max(1, Math.min(12, parseInt(el('floors').value) || 1));
  const cur = Math.min(floors, parseInt(el('activeFloor').value) || 1);
  el('activeFloor').innerHTML = Array.from({ length: floors }, (_, i) =>
    `<option value="${i + 1}" ${i + 1 === cur ? 'selected' : ''}>${i + 1}-qavat</option>`
  ).join('');
  return floors;
}

function buildHouse() {
  const floors = syncFloorsDropdown();
  const rooms = parseInt(el('rooms').value) || 4;
  const L = Math.max(6, parseFloat(el('len').value) || 16);
  const W = Math.max(5, parseFloat(el('wid').value) || 10);
  const H = Math.max(2.6, parseFloat(el('hei').value) || 3.4);
  const yard = Math.max(0, parseFloat(el('yard').value) || 0);
  const thickG = parseFloat(el('thick').value) || 1.5;
  const waste = 1 + (Math.max(0, parseFloat(el('waste').value) || 0) / 100);

  const wallMat = new THREE.MeshStandardMaterial({ color: el('wallColor').value, roughness: 0.72 });
  const roofMat = new THREE.MeshStandardMaterial({ color: el('roofColor').value, roughness: 0.55 });
  const sofaMat = new THREE.MeshStandardMaterial({ color: el('sofaColor').value, roughness: 0.8 });
  const colMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.5, roughness: 0.15 });
  const wallT = thickG === 0.5 ? 0.15 : thickG === 1 ? 0.25 : 0.38;

  building.clear();

  // Hovli / Ag'rat maydoni (vizual)
  if (yard > 0) {
    const yardW = Math.min(40, Math.max(4, yard / L));
    const yardMesh = new THREE.Mesh(
      new THREE.BoxGeometry(L + 2, 0.08, yardW),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9 })
    );
    yardMesh.position.set(0, 0.04, W / 2 + yardW / 2);
    building.add(yardMesh);
  }

  for (let f = 0; f < floors; f++) {
    const y0 = f * H;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(L, 0.24, W), new THREE.MeshStandardMaterial({ color: 0xd6c7b2 }));
    slab.position.set(0, y0 + 0.12, 0);
    building.add(slab);

    // Tashqi devorlar
    const backW = new THREE.Mesh(new THREE.BoxGeometry(L, H, wallT), wallMat);
    backW.position.set(0, y0 + H / 2, -W / 2);
    const leftW = new THREE.Mesh(new THREE.BoxGeometry(wallT, H, W), wallMat);
    leftW.position.set(-L / 2, y0 + H / 2, 0);
    const rightW = new THREE.Mesh(new THREE.BoxGeometry(wallT, H, W), wallMat);
    rightW.position.set(L / 2, y0 + H / 2, 0);

    const doorGap = 2.0;
    const seg = (L - doorGap) / 2;
    const fL = new THREE.Mesh(new THREE.BoxGeometry(seg, H, wallT), wallMat);
    fL.position.set(-(doorGap / 2 + seg / 2), y0 + H / 2, W / 2);
    const fR = new THREE.Mesh(new THREE.BoxGeometry(seg, H, wallT), wallMat);
    fR.position.set(doorGap / 2 + seg / 2, y0 + H / 2, W / 2);
    building.add(backW, leftW, rightW, fL, fR);

    // Klassik ustunlar (rasmdagidek)
    [-2.2, 2.2].forEach(x => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, H, 16), colMat);
      col.position.set(x, y0 + H / 2, W / 2 + 0.55);
      building.add(col);
    });

    // Keng derazalar
    [-L * 0.3, L * 0.3].forEach(x => {
      const win = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.8, 0.14), glassMat);
      win.position.set(x, y0 + 1.8, W / 2 + 0.08);
      building.add(win);
    });

    // Xonalar soniga qarab ichki bo'linmalar va mebel
    const cols = Math.max(1, Math.ceil(rooms / 2));
    for (let c = 1; c < cols; c++) {
      const xPos = -L / 2 + (L / cols) * c;
      const div = new THREE.Mesh(new THREE.BoxGeometry(0.16, H, W * 0.85), wallMat);
      div.position.set(xPos, y0 + H / 2, 0);
      building.add(div);
    }

    const sofa = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.85, 1.0), sofaMat);
    sofa.position.set(0, y0 + 0.65, 0);
    building.add(sofa);
  }

  // Tom
  const topY = floors * H;
  if (el('bType').value === 'house' && floors === 1) {
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(L, W) * 0.72, 2.7, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.set(0, topY + 1.35, 0);
    building.add(roof);
  } else {
    const cap = new THREE.Mesh(new THREE.BoxGeometry(L + 0.5, 0.4, W + 0.5), roofMat);
    cap.position.set(0, topY + 0.2, 0);
    building.add(cap);
  }

  // Smeta (100% formula + zaxira)
  const perim = 2 * (L + W);
  const innerWallsArea = (rooms - 1) * (W * 0.6) * H * floors;
  const totalArea = (perim * H * floors) + innerWallsArea;
  const coeff = thickG === 0.5 ? 51 : thickG === 1 ? 102 : 153;
  const bricks = Math.ceil(totalArea * coeff * waste);
  const mortarM3 = totalArea * wallT * 0.24;
  const cementBags = Math.ceil((mortarM3 * 320) / 50);
  const sandM3 = Number((mortarM3 * 1.1).toFixed(2));
  const totalCost =
    bricks * PRICES.brick +
    cementBags * PRICES.cement +
    Math.round(sandM3 * PRICES.sand) +
    Math.round(yard * PRICES.yardPerM2);

  el('stArea').textContent = `${totalArea.toFixed(1)} m²`;
  el('stBrick').textContent = `${bricks.toLocaleString()} dona`;
  el('stCement').textContent = `${cementBags} qop`;
  el('stSand').textContent = `${sandM3} m³`;
  el('stYard').textContent = `${yard} m²`;
  el('stTotal').textContent = `${totalCost.toLocaleString()} so‘m`;
}

buildHouse();
['bType','rooms','len','wid','hei','floors','yard','wallColor','roofColor','sofaColor','thick','waste'].forEach(id => {
  el(id).addEventListener('input', buildHouse);
});

// Qavatga kirish
function enterFloor(floorNum) {
  const H = Math.max(2.6, parseFloat(el('hei').value) || 3.4);
  const y = (floorNum - 1) * H + 1.65;
  walkPos.set(0, y, 2.5);
  walkYaw = 0;
  walkPitch = 0;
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

// 3D rasm (PNG) yuklab olish
el('btnShot').onclick = () => {
  renderer.render(scene, camera);
  const a = document.createElement('a');
  a.download = 'uy-3d-rasm.png';
  a.href = renderer.domElement.toDataURL('image/png');
  a.click();
};

// Boshqaruv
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
    orbitPitch = Math.max(0.15, Math.min(1.35, orbitPitch + dy * 0.008));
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
    const H = parseFloat(el('hei').value) || 3.4;
    const targetY = (floors * H) * 0.45;
    const dist = Math.max(orbitDist, floors * H * 1.45);
    camera.position.set(
      dist * Math.sin(orbitYaw) * Math.cos(orbitPitch),
      targetY + dist * Math.sin(orbitPitch),
      dist * Math.cos(orbitYaw) * Math.cos(orbitPitch)
    );
    camera.lookAt(0, targetY, 0);
  } else {
    const sp = 6.5 * dt;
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
