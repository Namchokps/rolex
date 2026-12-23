import * as THREE from 'three';

export interface WatchMaterials {
  polishedSteel: THREE.MeshStandardMaterial;
  brushedSteel: THREE.MeshStandardMaterial;
  caseBackRing: THREE.MeshStandardMaterial;
  champagneGold: THREE.MeshStandardMaterial;
  champagneGoldMatte: THREE.MeshStandardMaterial;
  brassGear: THREE.MeshStandardMaterial;
  roseGear: THREE.MeshStandardMaterial;
  steelGear: THREE.MeshStandardMaterial;
  cotesDeGeneve: THREE.MeshStandardMaterial;
  perlage: THREE.MeshStandardMaterial;
  darkBridge: THREE.MeshStandardMaterial;
  dial: THREE.MeshStandardMaterial;
  leather: THREE.MeshStandardMaterial;
  leatherStitch: THREE.MeshStandardMaterial;
  sapphire: THREE.MeshPhysicalMaterial;
  sapphireBack: THREE.MeshPhysicalMaterial;
  ruby: THREE.MeshPhysicalMaterial;
  bluedSteel: THREE.MeshStandardMaterial;
  diamond: THREE.MeshPhysicalMaterial;
  dispose: () => void;
}

/** Generate a realistic studio photography HDRI with gradient softboxes & negative fill */
export function createStudioEnvironment(renderer: THREE.WebGLRenderer): {
  envMap: THREE.Texture;
  dispose: () => void;
} {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x030504);

  const makeSoftboxTexture = (innerHex: string, midHex: string) => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(128, 128, 12, 128, 128, 128);
    g.addColorStop(0.0, innerHex);
    g.addColorStop(0.55, midHex);
    g.addColorStop(1.0, '#000000');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };

  const textures: THREE.CanvasTexture[] = [];
  const addSoftbox = (
    w: number,
    h: number,
    innerHex: string,
    midHex: string,
    intensity: number,
    pos: [number, number, number],
    lookAt: [number, number, number]
  ) => {
    const tex = makeSoftboxTexture(innerHex, midHex);
    textures.push(tex);
    const geo = new THREE.PlaneGeometry(w, h);
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      color: new THREE.Color(intensity, intensity, intensity),
      side: THREE.DoubleSide,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(...pos);
    mesh.lookAt(...lookAt);
    envScene.add(mesh);
  };

  // Classic horology photography rig: large feathered softboxes + black negative fill
  // 1. Primary warm daylight overhead softbox (5000K)
  addSoftbox(14, 7, '#fffaf0', '#e6d8bd', 3.4, [3.2, 8.8, 4.2], [0, 0, 0]);
  // 2. Crisp neutral-cool side strip (creates sleek vertical specular roll on bezel)
  addSoftbox(11, 2.8, '#f5f8ff', '#b8cbe6', 3.1, [-7.2, 4.8, 4.6], [0, 0, 0]);
  // 3. Soft warm fill card on right
  addSoftbox(7, 10, '#fff4df', '#b89f74', 1.9, [9.2, 1.8, -1.8], [0, 0, 0]);
  // 4. Subtle cool rim behind watch to separate silhouette from dark background
  addSoftbox(12, 4.5, '#eef3ff', '#9cb0cf', 2.2, [-2.5, 4.5, -9.2], [0, 0, 0]);
  // 5. Overhead diffused ring (gives crisp sapphire dome reflection)
  const ringGeo = new THREE.RingGeometry(4.4, 5.05, 72);
  const ringMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0xfff9ee).multiplyScalar(1.5),
    side: THREE.DoubleSide,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.position.set(0, 9.6, 0);
  ring.rotation.x = Math.PI / 2;
  envScene.add(ring);

  // 6. Soft neutral floor bounce card (keeps undersides of lugs/bracelet natural)
  addSoftbox(14, 7, '#4f483e', '#1a1a18', 1.25, [0, -7.8, 3.6], [0, 0, 0]);

  const renderTarget = pmrem.fromScene(envScene, 0.025);
  pmrem.dispose();

  textures.forEach((t) => t.dispose());
  envScene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      if (obj.material instanceof THREE.Material) obj.material.dispose();
    }
  });

  return {
    envMap: renderTarget.texture,
    dispose: () => renderTarget.dispose(),
  };
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function createBrushedMetalTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#c8c8cc';
  ctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y++) {
    const v = 175 + Math.floor(Math.random() * 55);
    ctx.strokeStyle = `rgba(${v},${v},${v + 2},0.45)`;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

function createCotesDeGeneveTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  const stripeCount = 12;
  const stripeW = 512 / stripeCount;

  for (let i = 0; i < stripeCount; i++) {
    const x = i * stripeW;
    const grad = ctx.createLinearGradient(x, 0, x + stripeW, 0);
    grad.addColorStop(0.0, '#7c7e84');
    grad.addColorStop(0.12, '#b6b8be');
    grad.addColorStop(0.45, '#d8dadf');
    grad.addColorStop(0.82, '#9a9da5');
    grad.addColorStop(1.0, '#6c6e75');
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, stripeW, 512);

    // Curved micro-brushing inside each Geneva stripe
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    for (let y = -40; y < 560; y += 6) {
      ctx.beginPath();
      ctx.arc(x + stripeW * 0.5, y, stripeW * 0.72, 0.25 * Math.PI, 0.75 * Math.PI);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPerlageTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#9b9da3';
  ctx.fillRect(0, 0, 512, 512);

  const step = 34;
  for (let row = -1; row < 18; row++) {
    for (let col = -1; col < 18; col++) {
      const cx = col * step + (row % 2 === 0 ? 0 : step * 0.5);
      const cy = row * (step * 0.72);
      const rad = ctx.createRadialGradient(cx, cy, 2, cx, cy, step * 0.62);
      rad.addColorStop(0, '#cfd2d8');
      rad.addColorStop(0.55, '#92959d');
      rad.addColorStop(0.85, '#b8bbc2');
      rad.addColorStop(1, 'rgba(110,112,118,0)');
      ctx.fillStyle = rad;
      ctx.beginPath();
      ctx.arc(cx, cy, step * 0.62, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createDialTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1024, 1024);
  const c = 512;

  // Iconic Day-Date 40 deep olive-emerald sunburst dial (amazing in yellow gold & Christmas!)
  const bg = ctx.createRadialGradient(c, c, 20, c, c, 512);
  bg.addColorStop(0.0, '#174f38');
  bg.addColorStop(0.45, '#0c3323');
  bg.addColorStop(0.86, '#061d14');
  bg.addColorStop(1.0, '#03110b');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 1024);

  // Vivid radial sunburst sheen streaks
  ctx.save();
  ctx.translate(c, c);
  for (let i = 0; i < 360; i++) {
    const a = (i * Math.PI) / 180;
    const wave = Math.pow(Math.sin(a * 2 + 0.6), 2) * 0.14 + (i % 3 === 0 ? 0.028 : 0.008);
    ctx.strokeStyle = `rgba(244, 212, 132, ${wave.toFixed(3)})`;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 18, Math.sin(a) * 18);
    ctx.lineTo(Math.cos(a) * 510, Math.sin(a) * 510);
    ctx.stroke();
  }
  ctx.restore();

  // Outer minute railroad track
  ctx.strokeStyle = 'rgba(244, 212, 132, 0.72)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(c, c, 466, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(c, c, 444, 0, Math.PI * 2);
  ctx.stroke();

  for (let m = 0; m < 60; m++) {
    const a = (m / 60) * Math.PI * 2 - Math.PI / 2;
    const isHour = m % 5 === 0;
    const rIn = isHour ? 428 : 444;
    const rOut = 466;
    ctx.strokeStyle = isHour ? 'rgba(250, 222, 146, 0.96)' : 'rgba(242, 206, 122, 0.58)';
    ctx.lineWidth = isHour ? 3.4 : 1.7;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a) * rIn, c + Math.sin(a) * rIn);
    ctx.lineTo(c + Math.cos(a) * rOut, c + Math.sin(a) * rOut);
    ctx.stroke();
  }

  // Iconic curved Day-Date day aperture at 12 o'clock
  ctx.save();
  ctx.beginPath();
  ctx.arc(c, c + 120, 396, -Math.PI * 0.635, -Math.PI * 0.365, false);
  ctx.arc(c, c + 120, 336, -Math.PI * 0.365, -Math.PI * 0.635, true);
  ctx.closePath();
  ctx.fillStyle = '#faf6ec';
  ctx.fill();
  ctx.strokeStyle = '#ecc568';
  ctx.lineWidth = 5;
  ctx.stroke();

  // Crisp arched weekday text
  ctx.fillStyle = '#111613';
  ctx.font = '700 26px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const dayText = 'WEDNESDAY';
  for (let i = 0; i < dayText.length; i++) {
    const frac = (i - (dayText.length - 1) / 2) * 0.068;
    const a = -Math.PI / 2 + frac;
    ctx.save();
    ctx.translate(c + Math.cos(a) * 366, c + 120 + Math.sin(a) * 366);
    ctx.rotate(a + Math.PI / 2);
    ctx.fillText(dayText[i], 0, 0);
    ctx.restore();
  }
  ctx.restore();

  // Date window at 3 o'clock — white wheel with bold black "25" (Christmas Day!)
  const dx = c + 252;
  const dy = c;
  ctx.fillStyle = '#faf6ec';
  ctx.fillRect(dx - 44, dy - 34, 88, 68);
  ctx.strokeStyle = '#ecc568';
  ctx.lineWidth = 5;
  ctx.strokeRect(dx - 44, dy - 34, 88, 68);
  ctx.fillStyle = '#111613';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 38px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('25', dx, dy + 2);

  // Minute numerals every 5 minutes
  ctx.fillStyle = 'rgba(248, 222, 148, 0.72)';
  ctx.font = '600 18px "Plus Jakarta Sans", "Inter", sans-serif';
  for (let m = 5; m <= 60; m += 5) {
    if (m === 60) continue;
    const a = (m / 60) * Math.PI * 2 - Math.PI / 2;
    ctx.fillText(String(m).padStart(2, '0'), c + Math.cos(a) * 484, c + Math.sin(a) * 484);
  }

  // Small sub-seconds ring decoration at 6 o'clock
  const subY = c + 205;
  ctx.strokeStyle = 'rgba(244, 212, 132, 0.62)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(c, subY, 94, 0, Math.PI * 2);
  ctx.stroke();
  for (let s = 0; s < 60; s++) {
    const a = (s / 60) * Math.PI * 2 - Math.PI / 2;
    const major = s % 5 === 0;
    ctx.strokeStyle = major ? 'rgba(250, 222, 146, 0.85)' : 'rgba(242, 206, 122, 0.38)';
    ctx.lineWidth = major ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a) * (major ? 78 : 85), subY + Math.sin(a) * (major ? 78 : 85));
    ctx.lineTo(c + Math.cos(a) * 92, subY + Math.sin(a) * 92);
    ctx.stroke();
  }

  // Typography — OASIS DAY-DATE 40
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#f5d276';
  ctx.font = '700 46px "Plus Jakarta Sans", "Inter", sans-serif';
  ctx.fillText('O A S I S', c, c - 138);

  ctx.fillStyle = 'rgba(246, 218, 146, 0.86)';
  ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('DAY-DATE 40', c, c - 108);

  ctx.fillStyle = 'rgba(242, 206, 122, 0.72)';
  ctx.font = '500 15px "Plus Jakarta Sans", "Inter", sans-serif';
  ctx.fillText('SUPERLATIVE CHRONOMETER', c, c + 344);
  ctx.fillText('OFFICIALLY CERTIFIED', c, c + 368);

  ctx.fillStyle = 'rgba(242, 206, 122, 0.56)';
  ctx.font = '500 13px "Inter", sans-serif';
  ctx.fillText('SWISS   MADE', c, c + 412);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCaseBackEngravingTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1024, 1024);
  const c = 512;
  ctx.fillStyle = '#a8aab2';
  ctx.fillRect(0, 0, 1024, 1024);

  // Fine circular brushing
  for (let r = 340; r < 512; r += 2) {
    const shade = 158 + Math.floor(Math.sin(r * 0.45) * 14 + Math.random() * 14);
    ctx.strokeStyle = `rgb(${shade},${shade},${shade + 4})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(c, c, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Circular engraved lettering
  const drawArcText = (text: string, radius: number, startAngle: number, step: number) => {
    ctx.save();
    ctx.font = '500 22px "Inter", sans-serif';
    ctx.fillStyle = '#3d3f45';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < text.length; i++) {
      const a = startAngle + i * step;
      ctx.save();
      ctx.translate(c + Math.cos(a) * radius, c + Math.sin(a) * radius);
      ctx.rotate(a + Math.PI / 2);
      ctx.fillText(text[i], 0, 0);
      ctx.restore();
    }
    ctx.restore();
  };

  drawArcText('OASIS GENÈVE  ·  CALIBRE O-1', 428, -Math.PI * 0.85, 0.068);
  drawArcText('SAPPHIRE CRYSTAL  ·  5 ATM  ·  001/100', 428, Math.PI * 0.12, 0.056);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createAlligatorTextures(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const [albedoC, aCtx] = makeCanvas(512, 512);
  const [bumpC, bCtx] = makeCanvas(512, 512);

  aCtx.fillStyle = '#121215';
  aCtx.fillRect(0, 0, 512, 512);
  bCtx.fillStyle = '#151515';
  bCtx.fillRect(0, 0, 512, 512);

  // Draw organic rounded alligator scale grid
  let y = 8;
  while (y < 512) {
    const rowH = 30 + (Math.sin(y * 0.04) * 6 + 6);
    let x = 6;
    while (x < 512) {
      const cellW = 48 + Math.cos(x * 0.03 + y * 0.02) * 14;
      const gx = x + 3;
      const gy = y + 3;
      const gw = cellW - 6;
      const gh = rowH - 6;

      // Subtle dark charcoal scale
      const g = aCtx.createRadialGradient(
        gx + gw * 0.5,
        gy + gh * 0.5,
        2,
        gx + gw * 0.5,
        gy + gh * 0.5,
        Math.max(gw, gh) * 0.7
      );
      g.addColorStop(0, '#1f1f24');
      g.addColorStop(1, '#111114');
      aCtx.fillStyle = g;
      aCtx.beginPath();
      aCtx.roundRect(gx, gy, gw, gh, 7);
      aCtx.fill();

      // Bump height
      const bg = bCtx.createRadialGradient(
        gx + gw * 0.5,
        gy + gh * 0.5,
        2,
        gx + gw * 0.5,
        gy + gh * 0.5,
        Math.max(gw, gh) * 0.7
      );
      bg.addColorStop(0, '#e8e8e8');
      bg.addColorStop(0.75, '#b8b8b8');
      bg.addColorStop(1, '#262626');
      bCtx.fillStyle = bg;
      bCtx.beginPath();
      bCtx.roundRect(gx, gy, gw, gh, 7);
      bCtx.fill();

      x += cellW;
    }
    y += rowH;
  }

  const map = new THREE.CanvasTexture(albedoC);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bumpC);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;

  return { map, bumpMap };
}

export function createWatchMaterials(): WatchMaterials {
  const brushedTex = createBrushedMetalTexture();
  const cotesTex = createCotesDeGeneveTexture();
  const perlageTex = createPerlageTexture();
  const dialTex = createDialTexture();
  const caseBackTex = createCaseBackEngravingTexture();
  const alligator = createAlligatorTextures();

  const polishedSteel = new THREE.MeshStandardMaterial({
    color: 0xe6e8ee,
    metalness: 1.0,
    roughness: 0.11,
    envMapIntensity: 1.45,
  });

  const brushedSteel = new THREE.MeshStandardMaterial({
    color: 0xd0d3da,
    metalness: 0.96,
    roughness: 0.28,
    roughnessMap: brushedTex,
    bumpMap: brushedTex,
    bumpScale: 0.008,
    envMapIntensity: 1.25,
  });

  const caseBackRing = new THREE.MeshStandardMaterial({
    color: 0xd8dbe2,
    map: caseBackTex,
    metalness: 0.95,
    roughness: 0.24,
    envMapIntensity: 1.2,
  });

  // Rich physically-calibrated 18k Yellow Gold (realistic warmth without oversaturation)
  const champagneGold = new THREE.MeshStandardMaterial({
    color: 0xe6bf68,
    metalness: 1.0,
    roughness: 0.14,
    envMapIntensity: 1.35,
  });

  const champagneGoldMatte = new THREE.MeshStandardMaterial({
    color: 0xd8b15a,
    metalness: 0.98,
    roughness: 0.3,
    roughnessMap: brushedTex,
    bumpMap: brushedTex,
    bumpScale: 0.006,
    envMapIntensity: 1.15,
  });

  const brassGear = new THREE.MeshStandardMaterial({
    color: 0xd5b06e,
    metalness: 0.98,
    roughness: 0.22,
    envMapIntensity: 1.35,
  });

  const roseGear = new THREE.MeshStandardMaterial({
    color: 0xd09a68,
    metalness: 0.98,
    roughness: 0.2,
    envMapIntensity: 1.35,
  });

  const steelGear = new THREE.MeshStandardMaterial({
    color: 0xd8dce4,
    metalness: 1.0,
    roughness: 0.18,
    envMapIntensity: 1.4,
  });

  const cotesDeGeneve = new THREE.MeshStandardMaterial({
    color: 0xc8cbd2,
    map: cotesTex,
    metalness: 0.92,
    roughness: 0.28,
    bumpMap: cotesTex,
    bumpScale: 0.012,
    envMapIntensity: 1.2,
  });

  const perlage = new THREE.MeshStandardMaterial({
    color: 0xbac0ca,
    map: perlageTex,
    metalness: 0.9,
    roughness: 0.32,
    bumpMap: perlageTex,
    bumpScale: 0.008,
    envMapIntensity: 1.1,
  });

  const darkBridge = new THREE.MeshStandardMaterial({
    color: 0x26282f,
    metalness: 0.85,
    roughness: 0.36,
    envMapIntensity: 1.0,
  });

  const dial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: dialTex,
    metalness: 0.45,
    roughness: 0.36,
    envMapIntensity: 0.9,
  });

  const leather = new THREE.MeshStandardMaterial({
    color: 0x1a1a1d,
    map: alligator.map,
    bumpMap: alligator.bumpMap,
    bumpScale: 0.025,
    metalness: 0.05,
    roughness: 0.72,
    envMapIntensity: 0.45,
  });

  const leatherStitch = new THREE.MeshStandardMaterial({
    color: 0xc8a972,
    metalness: 0.1,
    roughness: 0.65,
  });

  const sapphire = new THREE.MeshPhysicalMaterial({
    color: 0xf8fbff,
    transparent: true,
    opacity: 0.14,
    metalness: 0.02,
    roughness: 0.025,
    ior: 1.77,
    reflectivity: 1.0,
    specularIntensity: 1.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.018,
    iridescence: 0.32,
    iridescenceIOR: 1.38,
    envMapIntensity: 2.35,
    depthWrite: false,
  });

  const sapphireBack = new THREE.MeshPhysicalMaterial({
    color: 0xf5f9ff,
    transparent: true,
    opacity: 0.12,
    metalness: 0.02,
    roughness: 0.03,
    ior: 1.77,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    iridescence: 0.24,
    iridescenceIOR: 1.38,
    envMapIntensity: 1.95,
    depthWrite: false,
  });

  const ruby = new THREE.MeshPhysicalMaterial({
    color: 0xc41c4a,
    emissive: 0x3a0414,
    emissiveIntensity: 0.45,
    metalness: 0.1,
    roughness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.8,
  });

  const bluedSteel = new THREE.MeshStandardMaterial({
    color: 0x264b8c,
    metalness: 0.94,
    roughness: 0.18,
    envMapIntensity: 1.45,
  });

  // Physically-based diamond material (real 2.417 IOR + optical fire dispersion, no fake glow)
  const diamond = new THREE.MeshPhysicalMaterial({
    color: 0xf8fbff,
    emissive: 0x000000,
    emissiveIntensity: 0.0,
    metalness: 0.08,
    roughness: 0.01,
    ior: 2.417,
    reflectivity: 1.0,
    specularIntensity: 1.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.008,
    iridescence: 0.68,
    iridescenceIOR: 2.2,
    envMapIntensity: 3.8,
    flatShading: true,
  });

  const textures = [
    brushedTex,
    cotesTex,
    perlageTex,
    dialTex,
    caseBackTex,
    alligator.map,
    alligator.bumpMap,
  ];
  const materials = [
    polishedSteel,
    brushedSteel,
    caseBackRing,
    champagneGold,
    champagneGoldMatte,
    brassGear,
    roseGear,
    steelGear,
    cotesDeGeneve,
    perlage,
    darkBridge,
    dial,
    leather,
    leatherStitch,
    sapphire,
    sapphireBack,
    ruby,
    bluedSteel,
    diamond,
  ];

  return {
    polishedSteel,
    brushedSteel,
    caseBackRing,
    champagneGold,
    champagneGoldMatte,
    brassGear,
    roseGear,
    steelGear,
    cotesDeGeneve,
    perlage,
    darkBridge,
    dial,
    leather,
    leatherStitch,
    sapphire,
    sapphireBack,
    ruby,
    bluedSteel,
    diamond,
    dispose: () => {
      textures.forEach((t) => t.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
