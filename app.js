import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const PRICES = { brick: 1800, cement: 55000, sand: 140000 };
const el = id => document.getElementById(id);

const STAGE_NAMES = {
  1: '1/5 — 2D CAD Chizma',
  2: '2/5 — Karkas va Ustunlar',
  3: '3/5 — Plitalar va Zina',
  4: '4/5 — Devor, Garaj va Hovli',
  5: '5/5 — Ichki Dizayn va Render'
};

const ROOM_LABELS = ['Oshxona', 'Mehmonxona', 'Yotoqxona', 'Bolalar/Ish'];

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x93c5fd);
scene.fog = new THREE.FogExp2(0x93c5fd, 0.004);

const camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.1, 400);
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.domElement.id = 'threeCanvas';
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 1.4);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffedd5, 1.9);
sun.position.set(28, 45, 25);
scene.add(sun);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(340, 340),
  new THREE.MeshStandardMaterial({ color: 0x1f3a2e, roughness: 0.95 })
);
ground.rotation.x = -Math.PI / 2;
scene.add(ground);

function makeWallTexture(baseHex) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(0,0,0,0.14)';
  ctx.lineWidth = 3;
  for (let y = 0; y < 256; y += 64) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke();
    for (let x = 0; x < 256; x += 64) {
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 64); ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}

function makeBlueprintTexture(L, W, rooms) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0f2942';
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = 'rgba(96, 165, 250, 0.25)';
  for (let i = 0; i <= 512; i += 32) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 512); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(512, i); ctx.stroke();
  }
  ctx.strokeStyle = '#60a5fa';
  ctx.lineWidth = 8;
  ctx.strokeRect(40, 40, 432, 432);
  const cw = 432 / rooms;
  ctx.lineWidth = 4;
  for (let i = 1; i < rooms; i++) {
    ctx.beginPath(); ctx.moveTo(40 + i * cw, 40); ctx.lineTo(40 + i * cw, 472); ctx.stroke();
  }
  ctx.fillStyle = '#93c5fd';
  ctx.font = 'bold 26px monospace';
  ctx.fillText(`${L}m x ${W}m`, 190, 240);
  return new THREE.CanvasTexture(c);
}

function draw2DPlan(L, W, rooms, yardD, hasPool, hasGarage) {
  const canvas = el('planCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const cw = canvas.width, ch = canvas.height;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, cw, ch);

  const pad = 28;
  const houseH = (ch - pad * 2) * 0.62;
  const yardH = (ch - pad * 2) * 0.34;
  const bx = pad, by = pad;
  const bw = cw - pad * 2;

  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 4;
  ctx.strokeRect(bx, by, bw, houseH);

  const rw = bw / rooms;
  ctx.font = 'bold 12px Segoe UI, sans-serif';
  ctx.textAlign = 'center';
  for (let r = 0; r < rooms; r++) {
    const rx = bx + r * rw;
    if (r > 0) {
      ctx.beginPath();
      ctx.moveTo(rx, by);
      ctx.lineTo(rx, by + houseH);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(rx + 2, by + 2, rw - 4, houseH - 4);
    ctx.fillStyle = '#0f172a';
    ctx.fillText(ROOM_LABELS[r % ROOM_LABELS.length], rx + rw / 2, by + houseH * 0.45);
    ctx.fillStyle = '#64748b';
    ctx.font = '10px monospace';
    ctx.fillText(`${(L / rooms).toFixed(1)}×${W.toFixed(0)}m`, rx + rw / 2, by + houseH * 0.58);
    ctx.font = 'bold 12px Segoe UI, sans-serif';
  }

  const yy = by + houseH + 8;
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2;
  ctx.strokeRect(bx, yy, bw, yardH);

  // Maysazor
  ctx.fillStyle = '#bbf7d0';
  ctx.fillRect(bx + 12, yy + 12, bw * 0.28, yardH - 24);
  ctx.fillStyle = '#166534';
  ctx.fillText('Maysazor', bx + 12 + bw * 0.14, yy + yardH / 2 + 4);

  // Basseyn
  if (hasPool) {
    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(bx + bw * 0.34, yy + 12, bw * 0.30, yardH - 24);
    ctx.strokeStyle = '#0284c7';
    ctx.strokeRect(bx + bw * 0.34, yy + 12, bw * 0.30, yardH - 24);
    ctx.fillStyle = '#0369a1';
    ctx.fillText('Basseyn', bx + bw * 0.49, yy + yardH / 2 + 4);
  }

  // Garaj
  if (hasGarage) {
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(bx + bw * 0.68, yy + 12, bw * 0.28, yardH - 24);
    ctx.strokeStyle = '#334155';
    ctx.strokeRect(bx + bw * 0.68, yy + 12, bw * 0.28, yardH - 24);
    ctx.fillStyle = '#0f172a';
    ctx.fillText('Garaj', bx + bw * 0.82, yy + yardH / 2 + 4);
  }

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 11px monospace';
  ctx.fillText(`${L}m × (${W}m uy + ${yardD}m hovli)`, cw / 2, 16);
}

const gBlueprint = new THREE.Group();
const gColumns = new THREE.Group();
const gSlabs = new THREE.Group();
const gWalls = new THREE.Group();
const gRoof = new THREE.Group();
const gDetails = new THREE.Group();
const gYard = new THREE.Group();
scene.add(gBlueprint, gColumns, gSlabs, gWalls, gRoof, gDetails, gYard);

let isEvening = false;
let currentStage = 5;
let animTimer = null;
let mode = 'orbit';
let orbitYaw = 0.35, orbitPitch = 0.42, orbitDist = 36;
let walkPos = new THREE.Vector3(0, 1.85, 8);
let walkYaw = 0, walkPitch = 0;

function applyLighting() {
  if (isEvening) {
    scene.background = new THREE.Color(0x0b1220);
    scene.fog.color.setHex(0x0b1220);
    hemi.intensity = 0.72;
    sun.intensity = 0.65;
    el('btnTime').textContent = 'Kunduzgi';
  } else {
    scene.background = new THREE.Color(0x93c5fd);
    scene.fog.color.setHex(0x93c5fd);
    hemi.intensity = 1.45;
    sun.intensity = 1.95;
    el('btnTime').textContent = 'Kechki';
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

function addEntranceDoor(parent, x, y0, zFront, H, trimMat) {
  const doorH = Math.min(2.4, H * 0.72);
  const doorW = 1.65;
  const frame = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.35, doorH + 0.25, 0.26), trimMat);
  frame.position.set(x, y0 + doorH / 2 + 0.1, zFront + 0.08);
  const leaf = new THREE.Mesh(
    new THREE.BoxGeometry(doorW, doorH, 0.18),
    new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.65 })
  );
  leaf.position.set(x, y0 + doorH / 2, zFront + 0.12);
  const handle = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.38, 0.12),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.7, roughness: 0.25 })
  );
  handle.position.set(x + 0.52, y0 + doorH * 0.45, zFront + 0.24);
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(doorW + 1.4, 0.14, 1.3), trimMat);
  canopy.position.set(x, y0 + doorH + 0.35, zFront + 0.6);
  parent.add(frame, leaf, handle, canopy);
}

// Har xil shakldagi va rangli oynalar
function addWindow(parent, wx, wy, zFront, shape, winHex, trimMat) {
  const lightOn = isEvening && currentStage >= 5;
  const glassMat = new THREE.MeshStandardMaterial({
    color: lightOn ? 0xfbbf24 : new THREE.Color(winHex),
    emissive: lightOn ? 0xd97706 : 0x000000,
    emissiveIntensity: lightOn ? 0.7 : 0,
    roughness: 0.2,
    metalness: 0.35
  });

  if (shape === 'round') {
    const f = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.22, 24), trimMat);
    f.rotation.x = Math.PI / 2;
    f.position.set(wx, wy, zFront + 0.08);
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.24, 24), glassMat);
    p.rotation.x = Math.PI / 2;
    p.position.set(wx, wy, zFront + 0.09);
    parent.add(f, p);
  } else if (shape === 'arch') {
    const fRect = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.2, 0.22), trimMat);
    fRect.position.set(wx, wy - 0.3, zFront + 0.08);
    const pRect = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.05, 0.24), glassMat);
    pRect.position.set(wx, wy - 0.3, zFront + 0.09);
    const fTop = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.22, 20, 1, false, 0, Math.PI), trimMat);
    fTop.rotation.x = Math.PI / 2;
    fTop.rotation.z = -Math.PI / 2;
    fTop.position.set(wx, wy + 0.3, zFront + 0.08);
    const pTop = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.24, 20, 1, false, 0, Math.PI), glassMat);
    pTop.rotation.x = Math.PI / 2;
    pTop.rotation.z = -Math.PI / 2;
    pTop.position.set(wx, wy + 0.3, zFront + 0.09);
    parent.add(fRect, pRect, fTop, pTop);
  } else if (shape === 'wide') {
    const f = new THREE.Mesh(new THREE.BoxGeometry(3.0, 2.0, 0.22), trimMat);
    f.position.set(wx, wy, zFront + 0.08);
    const p = new THREE.Mesh(new THREE.BoxGeometry(2.75, 1.75, 0.24), glassMat);
    p.position.set(wx, wy, zFront + 0.09);
    parent.add(f, p);
  } else {
    const f = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.7, 0.22), trimMat);
    f.position.set(wx, wy, zFront + 0.08);
    const p = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.45, 0.24), glassMat);
    p.position.set(wx, wy, zFront + 0.09);
    parent.add(f, p);
  }
}

function addRoomInterior(parent, kind, cx, y0, cz, roomW, roomD, H) {
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c4a2d, roughness: 0.7 });
  const darkWood = new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.65 });
  const fabricMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 });
  const bedMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.8 });
  const rugMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.9 });
  const counterMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.4 });
  const stoveMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.3 });

  const rug = new THREE.Mesh(new THREE.BoxGeometry(roomW * 0.62, 0.03, roomD * 0.5), rugMat);
  rug.position.set(cx, y0 + 0.28, cz);
  parent.add(rug);

  if (kind === 'kitchen') {
    const counter = new THREE.Mesh(new THREE.BoxGeometry(roomW * 0.78, 0.88, 0.65), counterMat);
    counter.position.set(cx, y0 + 0.7, cz - roomD * 0.32);
    const stove = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.9, 0.65), stoveMat);
    stove.position.set(cx + roomW * 0.22, y0 + 0.71, cz - roomD * 0.3);
    const fridge = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.95, 0.75), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.4, roughness: 0.3 }));
    fridge.position.set(cx - roomW * 0.35, y0 + 1.24, cz - roomD * 0.28);
    const table = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.75, 0.85), woodMat);
    table.position.set(cx, y0 + 0.64, cz + 0.5);
    parent.add(counter, stove, fridge, table);
  } else if (kind === 'living') {
    const sofa = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.82, 0.9), fabricMat);
    sofa.position.set(cx, y0 + 0.67, cz + roomD * 0.22);
    const coffeeTable = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.42, 0.7), woodMat);
    coffeeTable.position.set(cx, y0 + 0.48, cz - 0.2);
    const tvStand = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.55, 0.45), darkWood);
    tvStand.position.set(cx, y0 + 0.54, cz - roomD * 0.35);
    const tv = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.95, 0.08), stoveMat);
    tv.position.set(cx, y0 + 1.4, cz - roomD * 0.35);
    parent.add(sofa, coffeeTable, tvStand, tv);
  } else if (kind === 'bedroom') {
    const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.45, 2.2), darkWood);
    bedFrame.position.set(cx, y0 + 0.5, cz - 0.2);
    const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.26, 2.05), bedMat);
    mattress.position.set(cx, y0 + 0.84, cz - 0.2);
    const wardrobe = new THREE.Mesh(new THREE.BoxGeometry(1.8, Math.min(2.3, H * 0.7), 0.6), woodMat);
    wardrobe.position.set(cx + roomW * 0.3, y0 + 1.3, cz + roomD * 0.3);
    parent.add(bedFrame, mattress, wardrobe);
  } else {
    const desk = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.76, 0.72), woodMat);
    desk.position.set(cx - 0.4, y0 + 0.64, cz - roomD * 0.25);
    const chair = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.5, 0.55), fabricMat);
    chair.position.set(cx - 0.4, y0 + 0.52, cz + 0.25);
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.8, 0.38), darkWood);
    shelf.position.set(cx + roomW * 0.28, y0 + 1.15, cz + roomD * 0.25);
    parent.add(desk, chair, shelf);
  }
}

function buildRoof(type, L, W, topY, z0, roofMat) {
  gRoof.clear();
  if (type === 'dome') {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(Math.max(L, W) * 0.46, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2),
      roofMat
    );
    dome.scale.set(L / Math.max(L, W), 0.85, W / Math.max(L, W));
    dome.position.set(0, topY, z0);
    gRoof.add(dome);
  } else if (type === 'gable') {
    const shape = new THREE.Shape();
    shape.moveTo(-W / 2 - 0.4, 0);
    shape.lineTo(0, 3.2);
    shape.lineTo(W / 2 + 0.4, 0);
    shape.closePath();
    const geom = new THREE.ExtrudeGeometry(shape, { depth: L + 0.8, bevelEnabled: false });
    geom.center();
    const mesh = new THREE.Mesh(geom, roofMat);
    mesh.rotation.y = Math.PI / 2;
    mesh.position.set(0, topY + 1.5, z0);
    gRoof.add(mesh);
  } else if (type === 'flat') {
    const flat = new THREE.Mesh(new THREE.BoxGeometry(L + 0.5, 0.45, W + 0.5), roofMat);
    flat.position.set(0, topY + 0.22, z0);
    gRoof.add(flat);
  } else {
    const hip = new THREE.Mesh(new THREE.ConeGeometry(Math.max(L, W) * 0.72, 3.2, 4), roofMat);
    hip.rotation.y = Math.PI / 4;
    hip.position.set(0, topY + 1.6, z0);
    gRoof.add(hip);
  }
}

function buildYard(L, W, yardD, zFront, hasPool, hasGarage, wallHex, trimMat) {
  gYard.clear();
  const paving = new THREE.Mesh(
    new THREE.BoxGeometry(L + 2, 0.08, yardD),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 })
  );
  paving.position.set(0, 0.04, zFront + yardD / 2);
  gYard.add(paving);

  const lawn = new THREE.Mesh(
    new THREE.BoxGeometry(L * 0.28, 0.12, yardD * 0.65),
    new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.9 })
  );
  lawn.position.set(-L * 0.3, 0.06, zFront + yardD * 0.52);
  gYard.add(lawn);

  if (hasPool) {
    const border = new THREE.Mesh(
      new THREE.BoxGeometry(L * 0.3, 0.22, yardD * 0.55),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 })
    );
    border.position.set(0, 0.1, zFront + yardD * 0.52);
    const water = new THREE.Mesh(
      new THREE.BoxGeometry(L * 0.26, 0.25, yardD * 0.48),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.15, metalness: 0.2 })
    );
    water.position.set(0, 0.11, zFront + yardD * 0.52);
    gYard.add(border, water);
  }

  // Garaj va mashina
  if (hasGarage) {
    const gx = L * 0.36;
    const gz = zFront + yardD * 0.48;
    const garageBody = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 2.7, 5.4),
      new THREE.MeshStandardMaterial({ color: wallHex, roughness: 0.7 })
    );
    garageBody.position.set(gx, 1.35, gz);
    const gDoor = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 2.1, 0.12),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5, roughness: 0.4 })
    );
    gDoor.position.set(gx, 1.05, gz + 2.72);
    const gRoof = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.22, 5.7), trimMat);
    gRoof.position.set(gx, 2.75, gz);

    // Kichik 3D mashina (garaj yonida)
    const carBody = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 0.65, 3.6),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.6, roughness: 0.25 })
    );
    carBody.position.set(gx, 0.65, gz + 4.4);
    const carTop = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.55, 1.9),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.2 })
    );
    carTop.position.set(gx, 1.2, gz + 4.2);

    gYard.add(garageBody, gDoor, gRoof, carBody, carTop);
  }

  // Hovli devori
  const fenceMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.8 });
  const leftF = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1.4, yardD), fenceMat);
  leftF.position.set(-L / 2 - 0.9, 0.7, zFront + yardD / 2);
  const rightF = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1.4, yardD), fenceMat);
  rightF.position.set(L / 2 + 0.9, 0.7, zFront + yardD / 2);
  gYard.add(leftF, rightF);

  // Bog' chirog'i
  const lampPost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.6), trimMat);
  lampPost.position.set(-L * 0.42, 1.3, zFront + yardD - 0.8);
  const lampBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.22),
    new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: isEvening ? 0xfacc15 : 0x000000, emissiveIntensity: isEvening ? 1.2 : 0 })
  );
  lampBulb.position.set(-L * 0.42, 2.65, zFront + yardD - 0.8);
  gYard.add(lampPost, lampBulb);
}

function buildScene() {
  try {
    const floors = syncFloorsDropdown();
    const rooms = Math.max(3, parseInt(el('rooms').value) || 4);
    const L = Math.max(8, parseFloat(el('len').value) || 18);
    const W = Math.max(6, parseFloat(el('wid').value) || 12);
    const H = Math.max(2.7, parseFloat(el('hei').value) || 3.5);
    const yardD = Math.max(2, parseFloat(el('yardDepth').value) || 10);
    const thickG = parseFloat(el('thick').value) || 1.5;
    const waste = 1 + (Math.max(0, parseFloat(el('waste').value) || 0) / 100);
    const hasPool = el('hasPool').value === 'yes';
    const hasGarage = el('hasGarage').value === 'yes';
    const roofType = el('roofType').value;
    const winShape = el('winShape').value;
    const winHex = el('winColor').value;

    [gBlueprint, gColumns, gSlabs, gWalls, gRoof, gDetails, gYard].forEach(g => g.clear());

    const wallHex = el('wallColor').value;
    const wallMat = new THREE.MeshStandardMaterial({
      map: currentStage >= 5 ? makeWallTexture(wallHex) : null,
      color: currentStage >= 5 ? 0xffffff : wallHex,
      roughness: 0.72
    });
    const innerWallMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.85 });
    const slabMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 });
    const colMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.5 });
    const trimMat = new THREE.MeshStandardMaterial({ color: el('trimColor').value, roughness: 0.4 });
    const roofMat = new THREE.MeshStandardMaterial({ color: el('roofColor').value, roughness: 0.5 });
    const wallT = thickG === 0.5 ? 0.15 : thickG === 1 ? 0.25 : 0.38;
    const z0 = -yardD / 2;
    const zFront = z0 + W / 2;
    const roomOrder = ['kitchen', 'living', 'bedroom', 'study'];

    const bp = new THREE.Mesh(
      new THREE.PlaneGeometry(L + 1.5, W + 1.5),
      new THREE.MeshBasicMaterial({ map: makeBlueprintTexture(L, W, rooms) })
    );
    bp.rotation.x = -Math.PI / 2;
    bp.position.set(0, 0.04, z0);
    gBlueprint.add(bp);

    for (let f = 0; f < floors; f++) {
      const y0 = f * H;

      [-L / 2, 0, L / 2].forEach(cx => {
        [z0 - W / 2, zFront].forEach(cz => {
          const col = new THREE.Mesh(new THREE.BoxGeometry(0.45, H, 0.45), colMat);
          col.position.set(cx, y0 + H / 2, cz);
          gColumns.add(col);
        });
      });

      const slab = new THREE.Mesh(new THREE.BoxGeometry(L + 0.3, 0.26, W + 0.3), slabMat);
      slab.position.set(0, y0 + 0.13, z0);
      gSlabs.add(slab);

      const backW = new THREE.Mesh(new THREE.BoxGeometry(L, H, wallT), wallMat);
      backW.position.set(0, y0 + H / 2, z0 - W / 2);
      const leftW = new THREE.Mesh(new THREE.BoxGeometry(wallT, H, W), wallMat);
      leftW.position.set(-L / 2, y0 + H / 2, z0);
      const rightW = new THREE.Mesh(new THREE.BoxGeometry(wallT, H, W), wallMat);
      rightW.position.set(L / 2, y0 + H / 2, z0);
      const frontW = new THREE.Mesh(new THREE.BoxGeometry(L, H, wallT), wallMat);
      frontW.position.set(0, y0 + H / 2, zFront);
      gWalls.add(backW, leftW, rightW, frontW);

      if (f === 0) addEntranceDoor(gWalls, 0, y0, zFront, H, trimMat);

      const roomW = L / rooms;
      for (let r = 0; r < rooms; r++) {
        const rCenterX = -L / 2 + (r + 0.5) * roomW;
        if (r > 0) {
          const partWall = new THREE.Mesh(new THREE.BoxGeometry(0.16, H * 0.92, W * 0.92), innerWallMat);
          partWall.position.set(rCenterX - roomW / 2, y0 + 0.26 + (H * 0.92) / 2, z0);
          gWalls.add(partWall);
        }
        if (currentStage >= 5) {
          addRoomInterior(gDetails, roomOrder[r % roomOrder.length], rCenterX, y0, z0, roomW, W * 0.85, H);
        }
      }

      const cols = Math.max(3, Math.floor(L / 4.2));
      for (let i = 0; i < cols; i++) {
        const wx = -L / 2 + 2.1 + i * ((L - 4.2) / Math.max(1, cols - 1));
        if (f === 0 && Math.abs(wx) < 2.1) continue;
        addWindow(gWalls, wx, y0 + H * 0.54, zFront, winShape, winHex, trimMat);
      }
    }

    buildRoof(roofType, L, W, floors * H, z0, roofMat);
    buildYard(L, W, yardD, zFront, hasPool, hasGarage, wallHex, trimMat);
    draw2DPlan(L, W, rooms, yardD, hasPool, hasGarage);
    updateStageVisibility();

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
  } catch (err) {
    console.error(err);
    el('stageLabel').textContent = '3D xato: ' + err.message;
  }
}

function updateStageVisibility() {
  gBlueprint.visible = currentStage >= 1;
  gColumns.visible = currentStage >= 2;
  gSlabs.visible = currentStage >= 3;
  gWalls.visible = currentStage >= 4;
  gRoof.visible = currentStage >= 5 && mode !== 'cutaway';
  gDetails.visible = currentStage >= 5;
  gYard.visible = currentStage >= 4;
  el('stageRange').value = currentStage;
  el('stageLabel').textContent = STAGE_NAMES[currentStage];
  document.querySelectorAll('.step-dot').forEach(dot => {
    dot.classList.toggle('active', Number(dot.dataset.s) <= currentStage);
  });
}

function startBuildAnimation() {
  if (animTimer) clearInterval(animTimer);
  mode = 'orbit';
  currentStage = 1;
  buildScene();
  animTimer = setInterval(() => {
    currentStage++;
    buildScene();
    if (currentStage >= 5) clearInterval(animTimer);
  }, 1000);
}

window.addEventListener('apex-role-selected', startBuildAnimation);
el('btnBuildAnim').onclick = startBuildAnimation;
el('stageRange').oninput = e => {
  if (animTimer) clearInterval(animTimer);
  currentStage = Number(e.target.value);
  buildScene();
};

buildScene();
[
  'bType','roofType','rooms','hasPool','hasGarage','winShape',
  'len','wid','hei','floors','yardDepth',
  'wallColor','roofColor','trimColor','winColor','thick','waste'
].forEach(id => {
  const node = el(id);
  if (node) node.addEventListener('input', buildScene);
});

const joyWrap = el('joyWrap');
function setMode(m) {
  mode = m;
  el('btnOrbit').classList.toggle('active', m === 'orbit');
  el('btnCutaway').classList.toggle('active', m === 'cutaway');
  el('btnWalk').classList.toggle('active', m === 'walk');
  joyWrap.style.display = m === 'walk' ? 'block' : 'none';
  if (m === 'cutaway') {
    orbitPitch = 1.28;
    orbitYaw = 0;
  } else if (m === 'orbit') {
    orbitPitch = 0.42;
  }
  updateStageVisibility();
}

el('btnOrbit').onclick = () => setMode('orbit');
el('btnCutaway').onclick = () => { currentStage = 5; buildScene(); setMode('cutaway'); };
el('btnWalk').onclick = () => {
  currentStage = 5; buildScene();
  const f = parseInt(el('activeFloor').value) || 1;
  const H = parseFloat(el('hei').value) || 3.5;
  const yardD = parseFloat(el('yardDepth').value) || 10;
  walkPos.set(0, (f - 1) * H + 1.85, -yardD / 2 + 2);
  setMode('walk');
};
el('tpStairs').onclick = el('btnWalk').onclick;
el('btnPlan2D').onclick = () => {
  const card = el('plan2DCard');
  card.style.display = card.style.display === 'none' ? 'block' : 'none';
};
el('closePlan2D').onclick = () => { el('plan2DCard').style.display = 'none'; };
el('btnTime').onclick = () => { isEvening = !isEvening; applyLighting(); buildScene(); };
el('togglePanel').onclick = () => {
  const p = el('panel');
  p.style.display = p.style.display === 'none' ? 'block' : 'none';
};
el('btnShot').onclick = () => {
  renderer.render(scene, camera);
  const a = document.createElement('a');
  a.download = 'uy-3d-render.png';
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
  if (mode === 'orbit' || mode === 'cutaway') {
    orbitYaw -= dx * 0.008;
    orbitPitch = Math.max(0.16, Math.min(1.42, orbitPitch + dy * 0.008));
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
  if (mode === 'orbit' || mode === 'cutaway') {
    const floors = parseInt(el('floors').value) || 1;
    const H = parseFloat(el('hei').value) || 3.5;
    const dist = Math.max(orbitDist, floors * H * 1.5 + 20);
    camera.position.set(
      dist * Math.sin(orbitYaw) * Math.cos(orbitPitch),
      floors * H * 0.35 + dist * Math.sin(orbitPitch),
      dist * Math.cos(orbitYaw) * Math.cos(orbitPitch)
    );
    camera.lookAt(0, floors * H * 0.25, 0);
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
    if (keys['KeyE']) walkPos.y += 4 * dt;
    if (keys['KeyQ']) walkPos.y = Math.max(1.65, walkPos.y - 4 * dt);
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
