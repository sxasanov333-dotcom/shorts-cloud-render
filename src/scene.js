import * as THREE from 'three';

const WIDTH = 1080;
const HEIGHT = 1920;

const canvas = document.getElementById('webgl');
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: true,
});
renderer.setPixelRatio(1);
renderer.setSize(WIDTH, HEIGHT, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

window.__webglReady = Boolean(renderer.getContext());

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x090e1c);
scene.fog = new THREE.FogExp2(0x090e1c, 0.026);

const camera = new THREE.PerspectiveCamera(48, WIDTH / HEIGHT, 0.1, 140);

const hemi = new THREE.HemisphereLight(0x5b7db8, 0x0b0f1d, 0.85);
scene.add(hemi);

const dirLight = new THREE.DirectionalLight(0xcbe2ff, 2.4);
dirLight.position.set(8, 22, 12);
dirLight.castShadow = true;
dirLight.shadow.mapSize.set(1024, 1024);
dirLight.shadow.camera.near = 2;
dirLight.shadow.camera.far = 65;
dirLight.shadow.camera.left = -14;
dirLight.shadow.camera.right = 14;
dirLight.shadow.camera.top = 22;
dirLight.shadow.camera.bottom = -12;
dirLight.shadow.bias = -0.0008;
scene.add(dirLight);

const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.3);
rimLight.position.set(-10, 12, -16);
scene.add(rimLight);

const summitBeacon = new THREE.PointLight(0xffbe3b, 260, 35, 1.6);
summitBeacon.position.set(0, 18.5, -24.5);
scene.add(summitBeacon);

const wallGlow = new THREE.PointLight(0xff3b3b, 0, 18, 1.8);
wallGlow.position.set(0, 5.2, -7.8);
scene.add(wallGlow);

const heroAura = new THREE.PointLight(0xffc947, 45, 9, 1.8);
scene.add(heroAura);

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

const steps = [
  { x: 0, y: 0.0, z: 6.0, w: 6.2, h: 0.9, d: 3.2, rim: 0x38bdf8 },
  { x: 0, y: 0.7, z: 3.2, w: 5.8, h: 0.9, d: 2.8, rim: 0x38bdf8 },
  { x: 0, y: 1.4, z: 0.6, w: 5.4, h: 0.9, d: 2.6, rim: 0x38bdf8 },
  { x: 0, y: 2.2, z: -1.9, w: 5.2, h: 1.0, d: 2.5, rim: 0x60a5fa },
  { x: 0, y: 3.1, z: -4.3, w: 5.0, h: 1.1, d: 2.4, rim: 0x818cf8 },
  { x: 0, y: 4.0, z: -6.7, w: 5.0, h: 1.1, d: 2.6, rim: 0x94a3b8 },
  { x: 0, y: 6.8, z: -10.2, w: 5.4, h: 3.9, d: 4.2, rim: 0xff4444, isWall: true },
  { x: 0, y: 8.1, z: -14.0, w: 4.8, h: 1.5, d: 3.4, rim: 0xf59e0b },
  { x: 0, y: 9.5, z: -17.3, w: 4.6, h: 1.6, d: 3.2, rim: 0xfbbf24 },
  { x: 0, y: 11.0, z: -20.5, w: 4.8, h: 1.7, d: 3.2, rim: 0xfde047 },
  { x: 0, y: 12.6, z: -24.4, w: 6.6, h: 2.2, d: 5.0, rim: 0xffe066, isSummit: true },
];

const stepGroup = new THREE.Group();
scene.add(stepGroup);

const rockMat = new THREE.MeshStandardMaterial({
  color: 0x161d31,
  roughness: 0.78,
  metalness: 0.18,
});

const wallMat = new THREE.MeshStandardMaterial({
  color: 0x221521,
  roughness: 0.65,
  metalness: 0.25,
});

let wallRimMat = null;

steps.forEach((s) => {
  const baseHeight = s.y + 4.0;
  const geo = new THREE.BoxGeometry(s.w, baseHeight, s.d);
  const mesh = new THREE.Mesh(geo, s.isWall ? wallMat : rockMat);
  mesh.position.set(s.x, s.y - baseHeight / 2, s.z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  stepGroup.add(mesh);

  const rimMat = new THREE.MeshStandardMaterial({
    color: s.rim,
    emissive: s.rim,
    emissiveIntensity: s.isSummit ? 1.8 : 0.9,
    roughness: 0.25,
  });
  if (s.isWall) wallRimMat = rimMat;

  const rimGeo = new THREE.BoxGeometry(s.w + 0.06, 0.1, s.d + 0.06);
  const rimMesh = new THREE.Mesh(rimGeo, rimMat);
  rimMesh.position.set(s.x, s.y - 0.04, s.z);
  stepGroup.add(rimMesh);
});

const beaconGeo = new THREE.CylinderGeometry(0.18, 0.55, 16, 16, 1, true);
const beaconMat = new THREE.MeshBasicMaterial({
  color: 0xffd166,
  transparent: true,
  opacity: 0.18,
  side: THREE.DoubleSide,
  depthWrite: false,
});
const beacon = new THREE.Mesh(beaconGeo, beaconMat);
beacon.position.set(0, 20.6, -24.5);
scene.add(beacon);

const pillarMat = new THREE.MeshStandardMaterial({
  color: 0x0e1528,
  roughness: 0.9,
  metalness: 0.1,
});
const pillars = [
  [-9, 2, -6, 2.5, 18, 2.5],
  [9.5, 3, -9, 2.8, 22, 2.8],
  [-11, 6, -18, 3.2, 26, 3.2],
  [10.5, 8, -21, 3.0, 28, 3.0],
  [-7.5, 10, -29, 4.0, 32, 4.0],
  [8.0, 11, -31, 4.2, 34, 4.2],
];
pillars.forEach(([x, y, z, w, h, d]) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), pillarMat);
  m.position.set(x, y - 6, z);
  stepGroup.add(m);
});

const particleCount = 260;
const pPos = new Float32Array(particleCount * 3);
for (let i = 0; i < particleCount; i++) {
  pPos[i * 3] = (Math.sin(i * 73.1) * 0.5 + 0.5) * 20 - 10;
  pPos[i * 3 + 1] = ((i * 19.7) % 20) - 1;
  pPos[i * 3 + 2] = 8 - ((i * 31.3) % 38);
}
const pGeo = new THREE.BufferGeometry();
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
const pMat = new THREE.PointsMaterial({
  color: 0x8fd3ff,
  size: 0.11,
  transparent: true,
  opacity: 0.55,
});
const particles = new THREE.Points(pGeo, pMat);
scene.add(particles);

function createStickman({ bodyColor, eyeColor, scale = 1.0, isHero = false }) {
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const mat = new THREE.MeshStandardMaterial({
    color: bodyColor,
    emissive: isHero ? bodyColor : 0x000000,
    emissiveIntensity: isHero ? 0.35 : 0.0,
    roughness: 0.35,
    metalness: 0.15,
  });
  const eyeMat = new THREE.MeshBasicMaterial({ color: eyeColor });

  const hips = new THREE.Group();
  hips.position.y = 0.82;
  root.add(hips);

  const torso = new THREE.Group();
  hips.add(torso);

  const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.62, 12), mat);
  spine.position.y = 0.31;
  spine.castShadow = true;
  torso.add(spine);

  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12), mat);
  chest.position.y = 0.6;
  chest.castShadow = true;
  torso.add(chest);

  const headGroup = new THREE.Group();
  headGroup.position.y = 0.78;
  torso.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 18, 18), mat);
  head.position.y = 0.14;
  head.castShadow = true;
  headGroup.add(head);

  const eyeGeo = new THREE.SphereGeometry(0.032, 10, 10);
  const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
  eyeL.position.set(-0.065, 0.16, -0.17);
  const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
  eyeR.position.set(0.065, 0.16, -0.17);
  headGroup.add(eyeL, eyeR);

  function makeLimb(len, rTop, rBot) {
    const pivot = new THREE.Group();
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, len, 10), mat);
    mesh.position.y = -len / 2;
    mesh.castShadow = true;
    pivot.add(mesh);
    const joint = new THREE.Mesh(new THREE.SphereGeometry(rTop * 1.05, 10, 10), mat);
    pivot.add(joint);
    return pivot;
  }

  const armL = makeLimb(0.36, 0.055, 0.048);
  armL.position.set(-0.15, 0.58, 0);
  const foreL = makeLimb(0.34, 0.048, 0.04);
  foreL.position.y = -0.36;
  armL.add(foreL);
  torso.add(armL);

  const armR = makeLimb(0.36, 0.055, 0.048);
  armR.position.set(0.15, 0.58, 0);
  const foreR = makeLimb(0.34, 0.048, 0.04);
  foreR.position.y = -0.36;
  armR.add(foreR);
  torso.add(armR);

  const thighL = makeLimb(0.42, 0.068, 0.056);
  thighL.position.set(-0.09, 0, 0);
  const shinL = makeLimb(0.40, 0.056, 0.044);
  shinL.position.y = -0.42;
  thighL.add(shinL);
  hips.add(thighL);

  const thighR = makeLimb(0.42, 0.068, 0.056);
  thighR.position.set(0.09, 0, 0);
  const shinR = makeLimb(0.40, 0.056, 0.044);
  shinR.position.y = -0.42;
  thighR.add(shinR);
  hips.add(thighR);

  return {
    root,
    hips,
    torso,
    headGroup,
    armL,
    foreL,
    armR,
    foreR,
    thighL,
    shinL,
    thighR,
    shinR,
    mat,
  };
}

function poseRun(rig, phase, intensity = 1.0, lean = 0.25) {
  const s = Math.sin(phase);
  const c = Math.cos(phase);
  rig.hips.position.y = 0.82 + Math.abs(c) * 0.08 * intensity;
  rig.torso.rotation.x = -lean;
  rig.torso.rotation.z = s * 0.05 * intensity;
  rig.headGroup.rotation.x = lean * 0.6;

  rig.thighL.rotation.x = s * 0.78 * intensity;
  rig.shinL.rotation.x = -Math.max(0, -c) * 0.9 * intensity - 0.1;
  rig.thighR.rotation.x = -s * 0.78 * intensity;
  rig.shinR.rotation.x = -Math.max(0, c) * 0.9 * intensity - 0.1;

  rig.armL.rotation.x = -s * 0.75 * intensity;
  rig.foreL.rotation.x = 0.85;
  rig.armR.rotation.x = s * 0.75 * intensity;
  rig.foreR.rotation.x = 0.85;
}

function poseSlump(rig, amount) {
  rig.hips.position.y = lerp(0.82, 0.44, amount);
  rig.torso.rotation.x = lerp(-0.1, -0.75, amount);
  rig.headGroup.rotation.x = lerp(0, -0.45, amount);
  rig.thighL.rotation.x = lerp(0, 1.05, amount);
  rig.shinL.rotation.x = lerp(0, -1.75, amount);
  rig.thighR.rotation.x = lerp(0, 0.85, amount);
  rig.shinR.rotation.x = lerp(0, -1.5, amount);
  rig.armL.rotation.x = lerp(0, 0.5, amount);
  rig.foreL.rotation.x = 0.35;
  rig.armR.rotation.x = lerp(0, 0.4, amount);
  rig.foreR.rotation.x = 0.35;
}

function poseVictory(rig, t) {
  const pulse = Math.sin(t * 7.0) * 0.05;
  rig.hips.position.y = 0.84 + Math.abs(pulse) * 0.4;
  rig.torso.rotation.x = 0.08;
  rig.headGroup.rotation.x = 0.18;
  rig.thighL.rotation.x = 0.1;
  rig.shinL.rotation.x = -0.1;
  rig.thighR.rotation.x = -0.1;
  rig.shinR.rotation.x = -0.1;
  rig.armL.rotation.x = 2.65 + pulse;
  rig.armL.rotation.z = 0.32;
  rig.foreL.rotation.x = 0.25;
  rig.armR.rotation.x = 2.65 - pulse;
  rig.armR.rotation.z = -0.32;
  rig.foreR.rotation.x = 0.25;
}

const crowdDefs = [
  { x: -1.6, zOff: 0.4, quitAt: 6.1, turnBack: false },
  { x: 1.5, zOff: 0.1, quitAt: 6.5, turnBack: true },
  { x: -0.9, zOff: -0.2, quitAt: 6.9, turnBack: false },
  { x: 0.9, zOff: -0.5, quitAt: 7.3, turnBack: true },
  { x: -1.9, zOff: -0.7, quitAt: 7.7, turnBack: false },
  { x: 1.9, zOff: -0.9, quitAt: 8.0, turnBack: true },
  { x: -0.4, zOff: -0.8, quitAt: 8.3, turnBack: false },
  { x: 0.5, zOff: -0.9, quitAt: 8.6, turnBack: true },
];

const crowd = crowdDefs.map((d) => {
  const rig = createStickman({ bodyColor: 0xc2d4ec, eyeColor: 0x67e8f9, scale: 0.95 });
  scene.add(rig.root);
  return { ...d, rig };
});

const hero = createStickman({
  bodyColor: 0xffc83d,
  eyeColor: 0xffffff,
  scale: 1.06,
  isHero: true,
});
scene.add(hero.root);

function surfaceYAtZ(z) {
  for (const s of steps) {
    const zMin = s.z - s.d / 2;
    const zMax = s.z + s.d / 2;
    if (z >= zMin - 0.15 && z <= zMax + 0.15) return s.y;
  }
  for (let i = 0; i < steps.length - 1; i++) {
    const a = steps[i];
    const b = steps[i + 1];
    if (z <= a.z && z >= b.z) {
      const f = (a.z - z) / (a.z - b.z);
      return lerp(a.y, b.y, f);
    }
  }
  return z > steps[0].z ? steps[0].y : steps[steps.length - 1].y;
}

const dayBadge = document.getElementById('dayBadge');
const activeCount = document.getElementById('activeCount');
const headline = document.getElementById('headline');
const captionPill = document.getElementById('captionPill');
const progressFill = document.getElementById('progressFill');
const subCaption = document.getElementById('subCaption');

function updateHUD(t) {
  if (t < 2.5) {
    dayBadge.textContent = 'DAY 1';
    dayBadge.className = 'day-badge';
    activeCount.textContent = '100%';
    activeCount.className = 'counter-val';
    headline.innerHTML = 'WHY <span class="accent-red">99%</span> QUIT<br />ON DAY 3';
    captionPill.textContent = 'HIGH MOTIVATION';
    subCaption.textContent = 'Everyone starts fast.';
    progressFill.className = 'progress-fill';
    progressFill.style.width = `${lerp(8, 22, t / 2.5)}%`;
  } else if (t < 5.5) {
    dayBadge.textContent = 'DAY 2';
    dayBadge.className = 'day-badge';
    activeCount.textContent = '100%';
    activeCount.className = 'counter-val';
    headline.innerHTML = 'NO <span class="accent-cyan">RESULTS</span><br />YET';
    captionPill.textContent = 'THE EXCITEMENT FADES';
    subCaption.textContent = 'It feels harder than yesterday.';
    progressFill.className = 'progress-fill';
    progressFill.style.width = `${lerp(22, 34, (t - 2.5) / 3.0)}%`;
  } else if (t < 9.0) {
    dayBadge.textContent = 'DAY 3';
    dayBadge.className = 'day-badge danger';
    const pct = Math.max(1, Math.round(lerp(100, 1, smoothstep(6.0, 8.7, t))));
    activeCount.textContent = `${pct}%`;
    activeCount.className = 'counter-val low';
    headline.innerHTML = '<span class="accent-red">99%</span> QUIT<br />RIGHT HERE';
    captionPill.textContent = 'THE WALL';
    subCaption.textContent = 'Pain without instant reward.';
    progressFill.className = 'progress-fill red';
    progressFill.style.width = '36%';
  } else if (t < 12.0) {
    dayBadge.textContent = 'THE 1%';
    dayBadge.className = 'day-badge gold';
    activeCount.textContent = '1%';
    activeCount.className = 'counter-val gold';
    headline.innerHTML = 'ONLY <span class="accent-gold">1%</span><br />KEEP GOING';
    captionPill.textContent = t < 9.5 ? 'WAIT FOR IT...' : 'BREAK THE WALL';
    subCaption.textContent = t < 9.5 ? 'One choice left.' : 'Push past Day 3.';
    progressFill.className = 'progress-fill gold';
    progressFill.style.width = `${lerp(36, 72, smoothstep(9.5, 12.0, t))}%`;
  } else {
    dayBadge.textContent = 'DAY 30';
    dayBadge.className = 'day-badge gold';
    activeCount.textContent = '1%';
    activeCount.className = 'counter-val gold';
    headline.innerHTML = 'DAY 3 IS<br /><span class="accent-gold">THE FILTER</span>';
    captionPill.textContent = t < 13.4 ? 'BREAKTHROUGH' : 'WHICH ONE ARE YOU?';
    subCaption.textContent = 'Most quit one step before it clicks.';
    progressFill.className = 'progress-fill gold';
    progressFill.style.width = `${lerp(72, 100, smoothstep(12.0, 14.2, t))}%`;
  }
}

window.renderFrame = function renderFrame(frameIdx, totalFrames = 450, fps = 30) {
  const t = frameIdx / fps;

  const arr = pGeo.attributes.position.array;
  for (let i = 0; i < particleCount; i++) {
    const baseY = ((i * 19.7) % 20) - 1;
    arr[i * 3 + 1] = ((baseY + t * 0.45) % 20) - 1;
  }
  pGeo.attributes.position.needsUpdate = true;

  const wallDanger = smoothstep(5.3, 6.2, t) * (1 - smoothstep(10.2, 11.5, t));
  wallGlow.intensity = wallDanger * (110 + 35 * Math.sin(t * 9.0));
  if (wallRimMat) {
    wallRimMat.emissiveIntensity = 0.8 + wallDanger * 2.2;
  }

  crowd.forEach((c, idx) => {
    let z;
    let y;
    let rotY = 0;
    if (t < 2.5) {
      z = lerp(6.8 + c.zOff, -1.8 + c.zOff * 0.6, smoothstep(0.0, 2.5, t));
      y = surfaceYAtZ(z);
      poseRun(c.rig, t * 11.5 + idx, 1.0, 0.28);
    } else if (t < 5.5) {
      z = lerp(-1.8 + c.zOff * 0.6, -6.2 + c.zOff * 0.45, smoothstep(2.5, 5.5, t));
      y = surfaceYAtZ(z);
      const fatigue = smoothstep(2.5, 5.5, t);
      poseRun(c.rig, t * lerp(9.0, 4.2, fatigue) + idx, lerp(0.85, 0.38, fatigue), lerp(0.25, 0.42, fatigue));
    } else if (t < c.quitAt) {
      z = -6.2 + c.zOff * 0.45;
      y = surfaceYAtZ(z);
      poseSlump(c.rig, 0.25 + 0.1 * Math.sin(t * 4 + idx));
    } else {
      const q = smoothstep(c.quitAt, c.quitAt + 0.7, t);
      if (c.turnBack) {
        rotY = Math.PI * q;
        const walkBack = Math.max(0, t - (c.quitAt + 0.45));
        z = -6.2 + c.zOff * 0.45 + walkBack * 1.45;
        y = surfaceYAtZ(z);
        poseRun(c.rig, t * 5.0 + idx, 0.5, 0.15);
      } else {
        z = -6.2 + c.zOff * 0.45;
        y = surfaceYAtZ(z);
        poseSlump(c.rig, q);
      }
    }
    c.rig.root.position.set(c.x, y, z);
    c.rig.root.rotation.y = rotY;
  });

  let hx = 0;
  let hz = 6.2;
  let hy = surfaceYAtZ(hz);

  if (t < 2.5) {
    hz = lerp(6.6, -2.0, smoothstep(0.0, 2.5, t));
    hy = surfaceYAtZ(hz);
    poseRun(hero, t * 11.8, 1.0, 0.26);
  } else if (t < 5.5) {
    hz = lerp(-2.0, -6.9, smoothstep(2.5, 5.5, t));
    hy = surfaceYAtZ(hz);
    poseRun(hero, t * 7.2, 0.75, 0.34);
  } else if (t < 9.5) {
    hz = -7.1;
    hy = surfaceYAtZ(hz);
    const ready = smoothstep(8.9, 9.45, t);
    poseSlump(hero, lerp(0.18, 0.55, ready));
    hero.headGroup.rotation.x = lerp(0.35, 0.55, ready);
  } else if (t < 11.3) {
    const j = smoothstep(9.5, 10.65, t);
    hz = lerp(-7.1, -10.2, j);
    const arc = Math.sin(j * Math.PI) * 2.1;
    const base = lerp(4.0, 6.8, j);
    hy = base + arc;
    if (j < 0.98) {
      hero.hips.position.y = 0.82;
      hero.torso.rotation.x = lerp(-0.45, -0.1, j);
      hero.thighL.rotation.x = 0.8;
      hero.shinL.rotation.x = -1.2;
      hero.thighR.rotation.x = -0.35;
      hero.shinR.rotation.x = -0.4;
      hero.armL.rotation.x = 2.1;
      hero.armR.rotation.x = 2.1;
    } else {
      poseRun(hero, t * 12.0, 1.0, 0.3);
    }
  } else if (t < 13.4) {
    const c = smoothstep(11.3, 13.4, t);
    hz = lerp(-10.2, -24.2, c);
    hy = surfaceYAtZ(hz);
    poseRun(hero, t * 13.5, 1.05, 0.3);
  } else {
    hz = -24.2;
    hy = surfaceYAtZ(hz);
    poseVictory(hero, t);
  }

  hero.root.position.set(hx, hy, hz);
  heroAura.position.set(hx, hy + 1.4, hz + 0.6);
  heroAura.intensity = t >= 9.5 ? 95 : 42;

  const camPos = new THREE.Vector3();
  const lookAt = new THREE.Vector3();

  if (t < 2.5) {
    const p = smoothstep(0.0, 2.5, t);
    camPos.set(lerp(4.6, 4.2, p), lerp(2.2, 4.3, p), lerp(10.8, 3.2, p));
    lookAt.set(0, lerp(2.0, 3.6, p), lerp(1.0, -4.5, p));
  } else if (t < 5.5) {
    const p = smoothstep(2.5, 5.5, t);
    camPos.set(lerp(4.2, -4.6, p), lerp(4.3, 5.8, p), lerp(3.2, -2.0, p));
    lookAt.set(0, lerp(3.6, 5.0, p), lerp(-4.5, -7.8, p));
  } else if (t < 9.0) {
    const p = smoothstep(5.5, 9.0, t);
    camPos.set(lerp(-4.6, 3.4, p), lerp(5.8, 5.6, p), lerp(-2.0, -2.8, p));
    lookAt.set(0, lerp(5.2, 5.8, p), lerp(-7.8, -8.8, p));
  } else if (t < 12.0) {
    const hold = smoothstep(9.0, 9.5, t);
    const climb = smoothstep(9.5, 12.0, t);
    if (t < 9.5) {
      camPos.set(lerp(3.4, 2.2, hold), lerp(5.6, 5.0, hold), lerp(-2.8, -4.5, hold));
      lookAt.set(0, lerp(5.8, 5.3, hold), lerp(-8.8, -8.2, hold));
    } else {
      camPos.set(lerp(2.2, 4.5, climb), lerp(5.0, 11.4, climb), lerp(-4.5, -13.5, climb));
      lookAt.set(0, lerp(5.3, 9.8, climb), lerp(-8.2, -16.5, climb));
    }
  } else {
    const p = smoothstep(12.0, 15.0, t);
    camPos.set(lerp(4.5, 0.0, p), lerp(11.4, 15.6, p), lerp(-13.5, -16.8, p));
    lookAt.set(0, lerp(9.8, 13.7, p), lerp(-16.5, -24.2, p));
  }

  camera.position.copy(camPos);
  camera.lookAt(lookAt);

  updateHUD(t);
  renderer.render(scene, camera);
};

window.renderFrame(0, 450, 30);
