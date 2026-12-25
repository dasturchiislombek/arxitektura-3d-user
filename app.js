import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';

let prices = { brick: 1800, cement: 55000, sand: 140000 };

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x070b14);
scene.fog = new THREE.FogExp2(0x070b14, 0.012);

const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.1, 260);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xe2e8f0, 0x1e293b, 1.15));
const sun = new THREE.DirectionalLight(0xffffff, 1.45);
sun.position.set(18, 32, 16);
sun.castShadow = true;
scene.add(sun);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(180, 180),
  new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const grid = new THREE.GridHelper(120, 60, 0x334155, 0x1e293b);
grid.position.y = 0.02;
scene.add(grid);

const building = new THREE.Group();
scene.add(building);

let mode = 'orbit';
let orbitYaw = 0.75, orbitPitch = 0.42, orbitDist = 28;
let walkPos = new THREE.Vector3(0, 1.65, 3);
let walkYaw = 0, walkPitch = 0;

const el = id => document.getElementById(id);

function calcAndRender() {
  building.clear();
  const type = el('bType').value;
  const floors = Math.max(1, Math.min(12, parseInt(el('floors').value) || 1));
  const L = Math.max(6, parseFloat(el('len').value) || 16);
  const W = Math.max(5, parseFloat(el('wid').value) || 8);
  const H = Math.max(2.6, parseFloat(el('hei').value) || 3.4);
  const thickG = parseFloat(el('thick').value) || 1.5;

  const wallMat = new THREE.MeshStandardMaterial({ color: el('wallColor').value, roughness: 0.75 });
  const roofMat = new THREE.MeshStandardMaterial({ color: el('roofColor').value, transparent: true, opacity: 0.42, roughness: 0.5 });
  const floorMat = new THREE.MeshStandardMaterial({ color: el('floorColor').value, roughness: 0.6 });
  const sofaMat = new THREE.MeshStandardMaterial({ color: el('sofaColor').value, roughness: 0.8 });
  const wallT = thickG === 0.5 ? 0.15 : thickG === 1 ? 0.25 : 0.38;

  for (let f = 0; f < floors; f++) {
    const yBase = f * H;

    const slab = new THREE.Mesh(new THREE.BoxGeometry(L, 0.22, W), floorMat);
    slab.position.set(0, yBase + 0.11, 0);
    slab.castShadow = true; slab.receiveShadow = true;
    building.add(slab);

    const backW = new THREE.Mesh(new THREE.BoxGeometry(L, H, wallT), wallMat);
    backW.position.set(0, yBase + H / 2, -W / 2);
    const leftW = new THREE.Mesh(new THREE.BoxGeometry(wallT, H, W), wallMat);
    leftW.position.set(-L / 2, yBase + H / 2, 0);
    const rightW = new THREE.Mesh(new THREE.BoxGeometry(wallT, H, W), wallMat);
    rightW.position.set(L / 2, yBase + H / 2, 0);

    const doorGap = 1.5;
    const seg = (L - doorGap) / 2;
    const fL = new THREE.Mesh(new THREE.BoxGeometry(seg, H, wallT), wallMat);
    fL.position.set(-(doorGap / 2 + seg / 2), yBase + H / 2, W / 2);
    const fR = new THREE.Mesh(new THREE.BoxGeometry(seg, H, wallT), wallMat);
    fR.position.set(doorGap / 2 + seg / 2, yBase + H / 2, W / 2);
    building.add(backW, leftW, rightW, fL, fR);

    const d1 = new THREE.Mesh(new THREE.BoxGeometry(wallT, H, W * 0.62), wallMat);
    d1.position.set(-L * 0.18, yBase + H / 2, -W * 0.18);
    const d2 = new THREE.Mesh(new THREE.BoxGeometry(wallT, H, W * 0.62), wallMat);
    d2.position.set(L * 0.18, yBase + H / 2, W * 0.18);
    building.add(d1, d2);

    const sofa = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.85, 1.0), sofaMat);
    sofa.position.set(-L * 0.34, yBase + 0.65, W * 0.22);
    const table = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.45, 0.75), new THREE.MeshStandardMaterial({ color: 0x78350f }));
    table.position.set(-L * 0.34, yBase + 0.45, 0);
    building.add(sofa, table);
  }

  const topY = floors * H;
  if (type === 'house' && floors === 1) {
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(L, W) * 0.73, 2.8, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.set(0, topY + 1.4, 0);
    building.add(roof);
  } else {
    const cap = new THREE.Mesh(new THREE.BoxGeometry(L + 0.4, 0.35, W + 0.4), roofMat);
    cap.position.set(0, topY + 0.18, 0);
    building.add(cap);
  }

  const perim = 2 * (L + W);
  const area = perim * H * floors;
  const coeff = thickG === 0.5 ? 51 : thickG === 1 ? 102 : 153;
  const bricks = Math.ceil(area * coeff * 1.05);
  const mortarM3 = area * wallT * 0.24;
  const cementBags = Math.ceil((mortarM3 * 320) / 50);
  const sandM3 = Number((mortarM3 * 1.1).toFixed(2));
  const totalSum = bricks * prices.brick + cementBags * prices.cement + Math.round(sandM3 * prices.sand);

  el('stArea').textContent = `${area.toFixed(1)} m²`;
  el('stBrick').textContent = `${bricks.toLocaleString()} dona`;
  el('stCement').textContent = `${cementBags} qop`;
  el('stSand').textContent = `${sandM3} m³`;
  el('stTotal').textContent = `${totalSum.toLocaleString()} so‘m`;
}

calcAndRender();
['bType','floors','len','wid','hei','thick','wallColor','roofColor','sofaColor','floorColor'].forEach(id => {
  el(id).addEventListener('input', calcAndRender);
});

el('btnSync').onclick = async () => {
  const url = el('sbUrl').value.trim().replace(/\/+$/, '');
  const key = el('sbKey').value.trim();
  if (!url || !key) return alert('Supabase URL va Anon Key kiriting!');
  try {
    const res = await fetch(`${url}/rest/v1/materials?select=code,price`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` }
    });
    const rows = await res.json();
    rows.forEach(r => { if (prices[r.code] !== undefined) prices[r.code] = Number(r.price); });
    el('dbStatus').textContent = 'Supabase: Ulangan ✅';
    calcAndRender();
  } catch {
    alert('Ulanib bo‘lmadi — URL/Key yoki RLS sozlamasini tekshiring.');
  }
};

const joyWrap = el('joyWrap');
function setMode(m) {
  mode = m;
  el('btnOrbit').classList.toggle('active', m === 'orbit');
  el('btnWalk').classList.toggle('active', m === 'walk');
  joyWrap.style.display = m === 'walk' ? 'block' : 'none';
}
el('btnOrbit').onclick = () => setMode('orbit');
el('btnWalk').onclick = () => { walkPos.set(0, 1.65, 3); walkYaw = 0; walkPitch = 0; setMode('walk'); };
el('tpHall').onclick = () => { walkPos.set(-(parseFloat(el('len').value)||16)*0.34, 1.65, 1.1); setMode('walk'); };
el('tpKitchen').onclick = () => { walkPos.set((parseFloat(el('len').value)||16)*0.32, 1.65, -0.4); setMode('walk'); };
el('tpBed').onclick = () => { walkPos.set(0, 1.65, -(parseFloat(el('wid').value)||8)*0.22); setMode('walk'); };
el('togglePanel').onclick = () => {
  const p = el('panel');
  p.style.display = p.style.display === 'none' ? 'block' : 'none';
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
    orbitPitch = Math.max(0.15, Math.min(1.4, orbitPitch + dy * 0.008));
  } else {
    walkYaw -= dx * 0.005;
    walkPitch = Math.max(-1.2, Math.min(1.2, walkPitch - dy * 0.005));
  }
});

let joyVec = { x: 0, y: 0 }, joyActive = false;
const knob = el('joyKnob');
joyWrap.addEventListener('pointerdown', () => joyActive = true);
addEventListener('pointerup', () => { joyActive = false; joyVec = { x: 0, y: 0 }; knob.style.left = '35px'; knob.style.top = '35px'; });
addEventListener('pointermove', e => {
  if (!joyActive) return;
  const r = joyWrap.getBoundingClientRect();
  let dx = e.clientX - (r.left + r.width / 2);
  let dy = e.clientY - (r.top + r.height / 2);
  const maxR = 35, d = Math.hypot(dx, dy);
  if (d > maxR) { dx = (dx / d) * maxR; dy = (dy / d) * maxR; }
  knob.style.left = (35 + dx) + 'px'; knob.style.top = (35 + dy) + 'px';
  joyVec.x = dx / maxR; joyVec.y = dy / maxR;
});

const clock = new THREE.Clock();
function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(clock.getDelta(), 0.05);
  if (mode === 'orbit') {
    const floors = parseInt(el('floors').value) || 1;
    const targetY = floors * 1.6;
    camera.position.set(
      orbitDist * Math.sin(orbitYaw) * Math.cos(orbitPitch),
      targetY + orbitDist * Math.sin(orbitPitch),
      orbitDist * Math.cos(orbitYaw) * Math.cos(orbitPitch)
    );
    camera.lookAt(0, targetY, 0);
  } else {
    const sp = 6 * dt;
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
