\import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';

const PRICES = { brick: 1800, cement: 55000, sand: 140000 };
const el = id => document.getElementById(id);

const STAGE_NAMES = {
  1: '1/5 — 2D CAD Chizma',
  2: '2/5 — Karkas va Ustunlar',
  3: '3/5 — Plitalar va Zina',
  4: '4/5 — Devor, Podyezd va Balkon',
  5: '5/5 — Ichki Dizayn va Render'
};

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b1220);
scene.fog = new THREE.FogExp2(0x0b1220, 0.006);

const camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.1, 400);
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 1.0);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffd2a1, 1.5);
sun.position.set(28, 45, 25);
scene.add(sun);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(340, 340),
  new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 })
);
ground.rotation.x = -Math.PI / 2;
scene.add(ground);

function makeWallTexture(baseHex) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(0,0,0,0.16)';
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
  const cols = Math.max(2, Math.ceil(rooms / 2));
  const cw = 432 / cols;
  ctx.lineWidth = 4;
  for (let i = 1; i < cols; i++) {
    ctx.beginPath(); ctx.moveTo(40 + i * cw, 40); ctx.lineTo(40 + i * cw, 472); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(40, 256); ctx.lineTo(472, 256); ctx.stroke();
  ctx.fillStyle = '#93c5fd';
  ctx.font = 'bold 26px monospace';
  ctx.fillText(`${L}m x ${W}m`, 190, 240);
  return new THREE.CanvasTexture(c);
}

const gBlueprint = new THREE.Group();
const gColumns = new THREE.Group();
const gSlabs = new THREE.Group();
const gWalls = new THREE.Group();
const gDetails = new THREE.Group();
scene.add(gBlueprint, gColumns, gSlabs, gWalls, gDetails);

let isEvening = true;
let currentStage = 5;
let animTimer = null;
let mode = 'orbit';
let orbitYaw = 0.35, orbitPitch = 0.35, orbitDist = 38;
let walkPos = new THREE.Vector3(0, 1.65, 6);
let walkYaw = 0, walkPitch = 0;
let stairZones = []; // { xMin, xMax, zMin, zMax, yBase, H }
let floorRanges = []; // { floor, yBase, yTop }

function applyLighting() {
  if (isEvening) {
    scene.background = new THREE.Color(0x0b1220);
    scene.fog.color.setHex(0x0b1220);
    hemi.intensity = 0.78;
    sun.intensity = 0.75;
    el('btnTime').textContent = 'Kunduzgi';
  } else {
    scene.background = new THREE.Color(0x93c5fd);
    scene.fog.color.setHex(0x93c5fd);
    hemi.intensity = 1.5;
    sun.intensity = 2.0;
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

// Podyezd va zina (yurib chiqishga moslangan)
function addStairsAndLobby(parent, x, y0, zCenter, H, trimMat, slabMat, floorIndex) {
  const steps = 14;
  const stepH = H / steps;
  const stepD = 0.34;
  const zStart = zCenter + (steps * stepD) / 2;

  // Podyezd maydonchasi (kafel)
  const lobby = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 0.08, 3.2),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 })
  );
  lobby.position.set(x, y0 + 0.3, zStart + 1.2);
  parent.add(lobby);

  for (let i = 0; i < steps; i++) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(1.7, stepH * 0.75, stepD), trimMat);
    s.position.set(x, y0 + 0.26 + (i + 0.5) * stepH, zStart - i * stepD);
    parent.add(s);
  }

  // Yuqori maydoncha (landing)
  const landing = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, 1.5), slabMat);
  landing.position.set(x, y0 + 0.26 + H, zStart - steps * stepD - 0.5);
  parent.add(landing);

  stairZones.push({
    xMin: x - 1.2,
    xMax: x + 1.2,
    zMin: zStart - steps * stepD - 0.6,
    zMax: zStart + 0.6,
    yBase: y0 + 0.26,
    H: H,
    floorIndex
  });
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

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(doorW + 1.2, 0.14, 1.15), trimMat);
  canopy.position.set(x, y0 + doorH + 0.35, zFront + 0.55);

  parent.add(frame, leaf, handle, canopy);
}

function addBalcony(parent, x, y0, zFront, colorHex, trimMat) {
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.18, 1.15), trimMat);
  base.position.set(x, y0 + 0.12, zFront + 0.58);

  const railMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.75 });
  const frontRail = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.0, 0.1), railMat);
  frontRail.position.set(x, y0 + 0.68, zFront + 1.12);

  const leftRail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.0, 1.15), railMat);
  leftRail.position.set(x - 1.35, y0 + 0.68, zFront + 0.58);

  const rightRail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.0, 1.15), railMat);
  rightRail.position.set(x + 1.35, y0 + 0.68, zFront + 0.58);

  const ac = new THREE.Mesh(
    new THREE.BoxGeometry(0.65, 0.42, 0.28),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 })
  );
  ac.position.set(x + 1.65, y0 + 1.5, zFront + 0.18);

  parent.add(base, frontRail, leftRail, rightRail, ac);
}

// Xonalar ichki dizayni: 4 xona bo'lsa — 1: Oshxona, 2: Mehmonxona, 3: Yotoqxona, 4: Ish/Bolalar xonasi
function addRoomInterior(parent, kind, cx, y0, cz, roomW, roomD, H) {
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c4a2d, roughness: 0.7 });
  const darkWood = new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.65 });
  const fabricMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 });
  const bedMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.8 });
  const rugMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.9 });
  const counterMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.4 });
  const stoveMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.3 });

  // Gilam
  const rug = new THREE.Mesh(new THREE.BoxGeometry(roomW * 0.62, 0.03, roomD * 0.5), rugMat);
  rug.position.set(cx, y0 + 0.28, cz);
  parent.add(rug);

  if (kind === 'kitchen') {
    // Oshxona: stol-peshtax, plita, muzlatkich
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
    // Mehmonxona: divan, jurnal stoli, TV shkaf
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
    // Yotoqxona: krovat, tumbochka, shkaf
    const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.45, 2.2), darkWood);
    bedFrame.position.set(cx, y0 + 0.5, cz - 0.2);
    const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.26, 2.05), bedMat);
    mattress.position.set(cx, y0 + 0.84, cz - 0.2);
    const wardrobe = new THREE.Mesh(new THREE.BoxGeometry(1.8, Math.min(2.3, H * 0.7), 0.6), woodMat);
    wardrobe.position.set(cx + roomW * 0.3, y0 + 1.3, cz + roomD * 0.3);
    parent.add(bedFrame, mattress, wardrobe);
  } else {
    // 4-xona (Ish / Bolalar xonasi): yozuv stoli, stul, kitob javoni
    const desk = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.76, 0.72), woodMat);
    desk.position.set(cx - 0.4, y0 + 0.64, cz - roomD * 0.25);
    const chair = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.5, 0.55), fabricMat);
    chair.position.set(cx - 0.4, y0 + 0.52, cz + 0.25);
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.8, 0.38), darkWood);
    shelf.position.set(cx + roomW * 0.28, y0 + 1.15, cz + roomD * 0.25);
    parent.add(desk, chair, shelf);
  }
}

function buildScene() {
  try {
    const floors = syncFloorsDropdown();
    const rooms = Math.max(3, parseInt(el('rooms').value) || 4);
    const L = Math.max(8, parseFloat(el('len').value) || 18);
    const W = Math.max(6, parseFloat(el('wid').value) || 12);
    const H = Math.max(2.7, parseFloat(el('hei').value) || 3.5);
    const yardD = Math.max(2, parseFloat(el('yardDepth').value) || 8);
    const thickG = parseFloat(el('thick').value) || 1.5;
    const waste = 1 + (Math.max(0, parseFloat(el('waste').value) || 0) / 100);

    [gBlueprint, gColumns, gSlabs, gWalls, gDetails].forEach(g => g.clear());
    stairZones = [];
    floorRanges = [];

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

    const balconyPalette = [0x94a3b8, 0x84cc16, 0xd97706, 0xcbd5e1, 0x64748b];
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
      floorRanges.push({ floor: f + 1, yBase: y0, yTop: y0 + H });

      // 2. Ustunlar
      [-L / 2, 0, L / 2].forEach(cx => {
        [z0 - W / 2, zFront].forEach(cz => {
          const col = new THREE.Mesh(new THREE.BoxGeometry(0.45, H, 0.45), colMat);
          col.position.set(cx, y0 + H / 2, cz);
          gColumns.add(col);
        });
      });

      // 3. Plita, podyezd va zina
      const slab = new THREE.Mesh(new THREE.BoxGeometry(L + 0.3, 0.26, W + 0.3), slabMat);
      slab.position.set(0, y0 + 0.13, z0);
      gSlabs.add(slab);

      const stairX = -L / 2 + 2.4;
      if (f < floors - 1) {
        addStairsAndLobby(gSlabs, stairX, y0, z0, H, trimMat, slabMat, f + 1);
      }

      // 4. Tashqi devorlar
      const backW = new THREE.Mesh(new THREE.BoxGeometry(L, H, wallT), wallMat);
      backW.position.set(0, y0 + H / 2, z0 - W / 2);
      const leftW = new THREE.Mesh(new THREE.BoxGeometry(wallT, H, W), wallMat);
      leftW.position.set(-L / 2, y0 + H / 2, z0);
      const rightW = new THREE.Mesh(new THREE.BoxGeometry(wallT, H, W), wallMat);
      rightW.position.set(L / 2, y0 + H / 2, z0);
      const frontW = new THREE.Mesh(new THREE.BoxGeometry(L, H, wallT), wallMat);
      frontW.position.set(0, y0 + H / 2, zFront);
      gWalls.add(backW, leftW, rightW, frontW);

      if (f === 0) {
        addEntranceDoor(gWalls, 0, y0, zFront, H, trimMat);
      }

      // Ichki bo‘linma devorlar + har bir xonaning dizayni
      const usableL = L - 4.2;
      const roomW = usableL / rooms;
      for (let r = 0; r < rooms; r++) {
        const rCenterX = -L / 2 + 4.2 + (r + 0.5) * roomW;
        if (r > 0) {
          const partWall = new THREE.Mesh(new THREE.BoxGeometry(0.16, H * 0.92, W * 0.72), innerWallMat);
          partWall.position.set(rCenterX - roomW / 2, y0 + 0.26 + (H * 0.92) / 2, z0 - W * 0.1);
          gWalls.add(partWall);
        }
        if (currentStage >= 5) {
          const kind = roomOrder[r % roomOrder.length];
          addRoomInterior(gDetails, kind, rCenterX, y0, z0 - W * 0.1, roomW, W * 0.75, H);
        }
      }

      // Derazalar va balkonlar
      const cols = Math.max(3, Math.floor(L / 4.2));
      for (let i = 0; i < cols; i++) {
        const wx = -L / 2 + 2.1 + i * ((L - 4.2) / Math.max(1, cols - 1));
        if (f === 0 && Math.abs(wx) < 2.1) continue;

        const lightOn = isEvening && currentStage >= 5 && ((f * 7 + i * 13) % 3 !== 0);
        const glassMat = new THREE.MeshStandardMaterial({
          color: lightOn ? 0xfbbf24 : 0x1e293b,
          emissive: lightOn ? 0xd97706 : 0x000000,
          emissiveIntensity: lightOn ? 0.85 : 0
        });
        const frame = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.75, 0.2), trimMat);
        frame.position.set(wx, y0 + H * 0.54, zFront + 0.08);
        const pane = new THREE.Mesh(new THREE.BoxGeometry(1.85, 1.5, 0.22), glassMat);
        pane.position.set(wx, y0 + H * 0.54, zFront + 0.09);
        gWalls.add(frame, pane);

        if (f >= 1 && (i % 2 === 0)) {
          const bColor = balconyPalette[(f + i) % balconyPalette.length];
          addBalcony(gWalls, wx, y0, zFront, bColor, trimMat);
        }
      }
    }

    // 5. Tom va daraxtlar
    const topY = floors * H;
    if (el('bType').value === 'dom' || floors >= 3) {
      const flatRoof = new THREE.Mesh(new THREE.BoxGeometry(L + 0.5, 0.45, W + 0.5), roofMat);
      flatRoof.position.set(0, topY + 0.22, z0);
      gDetails.add(flatRoof);

      const fence = new THREE.Mesh(
        new THREE.BoxGeometry(L + 0.4, 0.7, 0.08),
        new THREE.MeshStandardMaterial({ color: 0x475569, wireframe: true })
      );
      fence.position.set(0, topY + 0.75, zFront + 0.2);
      gDetails.add(fence);
    } else {
      const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(L, W) * 0.72, 3.2, 4), roofMat);
      roof.rotation.y = Math.PI / 4;
      roof.position.set(0, topY + 1.6, z0);
      gDetails.add(roof);
    }

    [-L / 2 - 3.5, L / 2 + 3.5].forEach(tx => {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 2.2), new THREE.MeshStandardMaterial({ color: 0x5c3a21 }));
      trunk.position.set(tx, 1.1, zFront + 1.5);
      const crown = new THREE.Mesh(new THREE.ConeGeometry(1.8, 4.2, 8), new THREE.MeshStandardMaterial({ color: 0x166534 }));
      crown.position.set(tx, 3.8, zFront + 1.5);
      gDetails.add(trunk, crown);
    });

    updateStageVisibility();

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
  } catch (err) {
    console.error('buildScene xatosi:', err);
  }
}

function updateStageVisibility() {
  gBlueprint.visible = currentStage >= 1;
  gColumns.visible = currentStage >= 2;
  gSlabs.visible = currentStage >= 3;
  gWalls.visible = currentStage >= 4;
  gDetails.visible = currentStage >= 5;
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
  }, 1100);
}

window.addEventListener('apex-role-selected', startBuildAnimation);
el('btnBuildAnim').onclick = startBuildAnimation;
el('stageRange').oninput = e => {
  if (animTimer) clearInterval(animTimer);
  currentStage = Number(e.target.value);
  buildScene();
};

buildScene();
['bType','rooms','len','wid','hei','floors','yardDepth','wallColor','roofColor','trimColor','thick','waste'].forEach(id => {
  el(id).addEventListener('input', buildScene);
});

const joyWrap = el('joyWrap');
function setMode(m) {
  mode = m;
  el('btnOrbit').classList.toggle('active', m === 'orbit');
  el('btnWalk').classList.toggle('active', m === 'walk');
  joyWrap.style.display = m === 'walk' ? 'block' : 'none';
}
el('btnOrbit').onclick = () => setMode('orbit');
el('btnWalk').onclick = () => {
  currentStage = 5; buildScene();
  const f = parseInt(el('activeFloor').value) || 1;
  const H = parseFloat(el('hei').value) || 3.5;
  const L = parseFloat(el('len').value) || 18;
  const yardD = parseFloat(el('yardDepth').value) || 8;
  walkPos.set(-L / 2 + 2.4, (f - 1) * H + 1.9, -yardD / 2 + 5.5);
  setMode('walk');
};
el('btnStairsUp').onclick = () => {
  currentStage = 5; buildScene();
  const floors = parseInt(el('floors').value) || 2;
  const nextF = Math.min(floors, (parseInt(el('activeFloor').value) || 1) + 1);
  el('activeFloor').value = String(nextF);
  const H = parseFloat(el('hei').value) || 3.5;
  const L = parseFloat(el('len').value) || 18;
  const yardD = parseFloat(el('yardDepth').value) || 8;
  walkPos.set(-L / 2 + 4.8, (nextF - 1) * H + 1.9, -yardD / 2);
  setMode('walk');
};
el('tpStairs').onclick = el('btnWalk').onclick;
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
  if (mode === 'orbit') {
    orbitYaw -= dx * 0.008;
    orbitPitch = Math.max(0.16, Math.min(1.3, orbitPitch + dy * 0.008));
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

function getFloorEyeHeight(pos) {
  for (const z of stairZones) {
    if (pos.x >= z.xMin && pos.x <= z.xMax && pos.z >= z.zMin && pos.z <= z.zMax) {
      const t = Math.max(0, Math.min(1, (z.zMax - pos.z) / Math.max(0.1, z.zMax - z.zMin)));
      return z.yBase + t * z.H + 1.65;
    }
  }
  const H = parseFloat(el('hei').value) || 3.5;
  const curFloor = Math.max(0, Math.floor((pos.y - 0.5) / H));
  return curFloor * H + 1.9;
}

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

    const targetY = getFloorEyeHeight(walkPos);
    walkPos.y += (targetY - walkPos.y) * Math.min(1, dt * 10);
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
