import * as THREE from 'three';
import { WatchMaterials } from './materials';

export interface WatchRig {
  root: THREE.Group;
  layers: {
    strap: THREE.Group;
    caseBack: THREE.Group;
    rotor: THREE.Group;
    movementPlate: THREE.Group;
    gearTrain: THREE.Group;
    balanceWheel: THREE.Group;
    mainspringBarrel: THREE.Group;
    dial: THREE.Group;
    hands: THREE.Group;
    crystal: THREE.Group;
    caseMiddle: THREE.Group;
  };
  animated: {
    rotorSwing: THREE.Object3D;
    gears: Array<{ obj: THREE.Object3D; speed: number }>;
    balanceAssembly: THREE.Object3D;
    hairspring: THREE.Object3D;
    palletFork: THREE.Object3D;
    barrelDrum: THREE.Object3D;
    mainspringCoil: THREE.Object3D;
    hourHand: THREE.Object3D;
    minuteHand: THREE.Object3D;
    secondHand: THREE.Object3D;
    subSecondHand: THREE.Object3D;
  };
  dispose: () => void;
}

/** Build a precision toothed gear shape with optional spokes/cutouts */
function createGearGeometry(
  teeth: number,
  outerRadius: number,
  rootRadius: number,
  thickness: number,
  spokes = 5,
  hubRadius = rootRadius * 0.28,
  toothWidthRatio = 0.42
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;

  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * (0.5 - toothWidthRatio * 0.5) * 0.85;
    const a2 = a0 + step * (0.5 - toothWidthRatio * 0.34);
    const a3 = a0 + step * (0.5 + toothWidthRatio * 0.34);
    const a4 = a0 + step * (0.5 + toothWidthRatio * 0.5) * 1.02;

    const p0x = Math.cos(a0) * rootRadius;
    const p0y = Math.sin(a0) * rootRadius;
    if (i === 0) shape.moveTo(p0x, p0y);
    else shape.lineTo(p0x, p0y);

    shape.lineTo(Math.cos(a1) * rootRadius, Math.sin(a1) * rootRadius);
    shape.lineTo(Math.cos(a2) * outerRadius, Math.sin(a2) * outerRadius);
    shape.lineTo(Math.cos(a3) * outerRadius, Math.sin(a3) * outerRadius);
    shape.lineTo(Math.cos(a4) * rootRadius, Math.sin(a4) * rootRadius);
  }
  shape.closePath();

  // Center arbor hole
  const centerHole = new THREE.Path();
  centerHole.absarc(0, 0, Math.max(0.03, hubRadius * 0.35), 0, Math.PI * 2, true);
  shape.holes.push(centerHole);

  // Spoke window cutouts
  if (spokes > 0 && rootRadius > hubRadius + 0.08) {
    const innerR = hubRadius * 1.15;
    const outerR = rootRadius * 0.78;
    const spokeStep = (Math.PI * 2) / spokes;
    const gap = Math.min(0.24, 0.35 / spokes + 0.08);
    for (let s = 0; s < spokes; s++) {
      const start = s * spokeStep + gap;
      const end = (s + 1) * spokeStep - gap;
      if (end <= start) continue;
      const hole = new THREE.Path();
      hole.absarc(0, 0, outerR, start, end, false);
      hole.absarc(0, 0, innerR, end, start, true);
      hole.closePath();
      shape.holes.push(hole);
    }
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: thickness * 0.14,
    bevelSize: Math.min(0.008, thickness * 0.12),
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, -thickness * 0.5, 0);
  return geo;
}

/** Helper to create a ruby jewel setting (gold chaton + crimson jewel) */
function createJewel(
  radius: number,
  mats: WatchMaterials,
  pos: [number, number, number]
): THREE.Group {
  const g = new THREE.Group();
  const chaton = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 1.12, radius * 0.24, 12, 24),
    mats.champagneGold
  );
  chaton.rotation.x = Math.PI / 2;
  g.add(chaton);

  const stone = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius * 0.9, radius * 0.5, 20),
    mats.ruby
  );
  g.add(stone);

  const pivot = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.28, radius * 0.28, radius * 0.65, 12),
    mats.polishedSteel
  );
  g.add(pivot);

  g.position.set(...pos);
  return g;
}

/** Helper to create a blued steel slotted screw */
function createScrew(radius: number, mats: WatchMaterials, pos: [number, number, number]): THREE.Group {
  const g = new THREE.Group();
  const head = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, radius * 0.42, 16),
    mats.bluedSteel
  );
  g.add(head);

  const slot = new THREE.Mesh(
    new THREE.BoxGeometry(radius * 2.05, radius * 0.18, radius * 0.26),
    mats.darkBridge
  );
  slot.position.y = radius * 0.19;
  g.add(slot);

  g.position.set(...pos);
  g.rotation.y = Math.random() * Math.PI;
  return g;
}

/** Build an iced-out diamond pavé bracelet half (top or bottom) */
function buildStrapHalf(side: 1 | -1, mats: WatchMaterials): THREE.Group {
  const group = new THREE.Group();
  const segCount = 14;
  const strapWidth = 0.98;
  const pavéGeo = new THREE.OctahedronGeometry(0.056, 1);
  pavéGeo.scale(1.0, 0.58, 1.0);

  for (let i = 0; i < segCount; i++) {
    const t = i / (segCount - 1);
    const width = THREE.MathUtils.lerp(strapWidth, strapWidth * 0.8, t);
    const angle = side * (0.28 + t * 1.15);
    const z = side * (1.82 + Math.sin(t * 1.35) * 1.48);
    const y = -0.05 - (1 - Math.cos(t * 1.35)) * 1.32;

    // Iconic 3-piece rounded 18k Yellow Gold President bracelet link
    const sideWidth = width * 0.31;
    const centerWidth = width * 0.36;

    // Outer satin-brushed yellow gold semi-circular links
    [-1, 1].forEach((sx) => {
      const outerLink = new THREE.Mesh(
        new THREE.CylinderGeometry(0.088, 0.088, sideWidth, 16),
        mats.champagneGoldMatte
      );
      outerLink.rotation.z = Math.PI / 2;
      outerLink.rotation.x = angle;
      outerLink.position.set(sx * (width * 0.34), y, z);
      group.add(outerLink);
    });

    // Center mirror-polished yellow gold rounded link
    const centerLink = new THREE.Mesh(
      new THREE.CylinderGeometry(0.094, 0.094, centerWidth, 16),
      mats.champagneGold
    );
    centerLink.rotation.z = Math.PI / 2;
    centerLink.rotation.x = angle;
    centerLink.position.set(0, y, z);
    group.add(centerLink);

    // Brilliant-cut pavé diamonds set across the top of every President link
    const cols = i < 10 ? 5 : 4;
    const span = width * 0.72;
    for (let c = 0; c < cols; c++) {
      const frac = c / (cols - 1) - 0.5;
      const dx = frac * span;
      const stone = new THREE.Mesh(pavéGeo, mats.diamond);
      stone.position.set(dx, y + 0.092, z);
      stone.rotation.x = angle;
      stone.rotation.y = (i + c) * 0.4;
      group.add(stone);
    }
  }

  // Spring bar lug pin
  const pin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 1.06, 12),
    mats.polishedSteel
  );
  pin.rotation.z = Math.PI / 2;
  pin.position.set(0, -0.04, side * 1.82);
  group.add(pin);

  // Iced-out gold deployment buckle on the -1 side tip
  if (side === -1) {
    const buckleGroup = new THREE.Group();
    const frame = new THREE.Mesh(
      new THREE.TorusGeometry(0.36, 0.036, 10, 24),
      mats.champagneGold
    );
    frame.scale.set(1.05, 0.72, 1.0);
    buckleGroup.add(frame);
    const tongue = new THREE.Mesh(
      new THREE.BoxGeometry(0.036, 0.34, 0.028),
      mats.champagneGold
    );
    tongue.position.y = -0.04;
    buckleGroup.add(tongue);
    buckleGroup.position.set(0, -1.04, -3.26);
    buckleGroup.rotation.x = 0.28;
    group.add(buckleGroup);
  }

  return group;
}

/** Build the complete Aurelia Calibre I luxury watch rig */
export function buildWatchRig(mats: WatchMaterials): WatchRig {
  const root = new THREE.Group();
  const R = 1.62; // Outer case radius (~40mm scale)

  // ---------------------------------------------------------------------------
  // 1. STRAP
  // ---------------------------------------------------------------------------
  const strap = new THREE.Group();
  strap.add(buildStrapHalf(1, mats));
  strap.add(buildStrapHalf(-1, mats));
  strap.position.y = -0.08;
  root.add(strap);

  // ---------------------------------------------------------------------------
  // 2. CASE BACK (Exhibition sapphire with fluted ring)
  // ---------------------------------------------------------------------------
  const caseBack = new THREE.Group();
  const backRing = new THREE.Mesh(
    new THREE.RingGeometry(1.18, 1.54, 72),
    mats.caseBackRing
  );
  backRing.rotation.x = Math.PI / 2; // face down
  backRing.position.y = -0.04;
  caseBack.add(backRing);

  const backLip = new THREE.Mesh(
    new THREE.TorusGeometry(1.36, 0.19, 18, 72),
    mats.polishedSteel
  );
  backLip.scale.set(1, 1, 0.22);
  backLip.rotation.x = Math.PI / 2;
  caseBack.add(backLip);

  // Six screw-down grip notches
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const notch = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.055, 0.06),
      mats.darkBridge
    );
    notch.position.set(Math.cos(a) * 1.44, -0.04, Math.sin(a) * 1.44);
    notch.rotation.y = -a + Math.PI / 2;
    caseBack.add(notch);
  }

  // Flat exhibition sapphire glass
  const backGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(1.22, 1.22, 0.032, 64),
    mats.sapphireBack
  );
  caseBack.add(backGlass);
  caseBack.position.y = -0.22;
  root.add(caseBack);

  // ---------------------------------------------------------------------------
  // 3. OSCILLATING ROTOR (Skeletonized 18k champagne gold)
  // ---------------------------------------------------------------------------
  const rotor = new THREE.Group();
  const rotorSwing = new THREE.Group();
  rotor.add(rotorSwing);

  // Heavy outer semi-circular gold mass
  const rotorShape = new THREE.Shape();
  rotorShape.absarc(0, 0, 1.26, -Math.PI * 0.96, -Math.PI * 0.04, false);
  rotorShape.absarc(0, 0, 0.88, -Math.PI * 0.04, -Math.PI * 0.96, true);
  rotorShape.closePath();

  const rotorWeight = new THREE.Mesh(
    new THREE.ExtrudeGeometry(rotorShape, {
      depth: 0.085,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 3,
      curveSegments: 48,
    }),
    mats.champagneGold
  );
  rotorWeight.rotation.x = Math.PI / 2;
  rotorWeight.position.y = 0.042;
  rotorSwing.add(rotorWeight);

  // Inner Geneva-striped skeletonized arms
  const innerArc = new THREE.Shape();
  innerArc.absarc(0, 0, 0.91, -Math.PI * 0.93, -Math.PI * 0.07, false);
  innerArc.absarc(0, 0, 0.24, -Math.PI * 0.07, -Math.PI * 0.93, true);
  innerArc.closePath();

  // Three decorative cutout windows in the rotor web
  [-0.78, -0.5, -0.22].forEach((frac) => {
    const start = Math.PI * (frac - 0.095);
    const end = Math.PI * (frac + 0.095);
    const cutout = new THREE.Path();
    cutout.absarc(0, 0, 0.78, start, end, false);
    cutout.absarc(0, 0, 0.34, end, start, true);
    cutout.closePath();
    innerArc.holes.push(cutout);
  });

  const rotorWeb = new THREE.Mesh(
    new THREE.ExtrudeGeometry(innerArc, {
      depth: 0.042,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
      curveSegments: 36,
    }),
    mats.cotesDeGeneve
  );
  rotorWeb.rotation.x = Math.PI / 2;
  rotorWeb.position.y = 0.022;
  rotorSwing.add(rotorWeb);

  // Ceramic ball-bearing central hub
  const hubRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 0.085, 32),
    mats.polishedSteel
  );
  rotorSwing.add(hubRing);
  const hubCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.105, 24),
    mats.champagneGold
  );
  rotorSwing.add(hubCap);
  for (let b = 0; b < 7; b++) {
    const a = (b / 7) * Math.PI * 2;
    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.032, 12, 12),
      mats.darkBridge
    );
    ball.position.set(Math.cos(a) * 0.185, 0.035, Math.sin(a) * 0.185);
    rotorSwing.add(ball);
  }
  rotor.position.y = -0.14;
  root.add(rotor);

  // ---------------------------------------------------------------------------
  // 4. MOVEMENT PLATE & BRIDGES (Côtes de Genève + Perlage + Rubies + Screws)
  // ---------------------------------------------------------------------------
  const movementPlate = new THREE.Group();
  const basePlate = new THREE.Mesh(
    new THREE.CylinderGeometry(1.32, 1.32, 0.075, 64),
    mats.perlage
  );
  movementPlate.add(basePlate);

  // Raised Côtes de Genève main bridge (upper half)
  const bridgeShape = new THREE.Shape();
  bridgeShape.absarc(0, 0, 1.24, 0.12, Math.PI * 0.88, false);
  bridgeShape.quadraticCurveTo(-0.32, -0.02, 0.18, 0.15);
  bridgeShape.quadraticCurveTo(0.85, 0.28, 1.23, 0.15);
  bridgeShape.closePath();

  const mainBridge = new THREE.Mesh(
    new THREE.ExtrudeGeometry(bridgeShape, {
      depth: 0.06,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 2,
      curveSegments: 32,
    }),
    mats.cotesDeGeneve
  );
  mainBridge.rotation.x = -Math.PI / 2;
  mainBridge.position.y = 0.035;
  movementPlate.add(mainBridge);

  // Gold chamfered outer retainer ring
  const plateRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.31, 0.032, 14, 64),
    mats.champagneGold
  );
  plateRing.rotation.x = Math.PI / 2;
  plateRing.position.y = 0.025;
  movementPlate.add(plateRing);

  // Jewels & blued steel screws across the plate (dense Swiss multi-bridge layout)
  const jewelCoords: Array<[number, number, number, number]> = [
    [0.0, 0.082, 0.0, 0.072],
    [-0.52, 0.095, -0.42, 0.054],
    [0.45, 0.095, -0.48, 0.054],
    [-0.25, 0.095, -0.78, 0.048],
    [0.72, 0.065, 0.35, 0.05],
    [-0.76, 0.065, 0.42, 0.046],
    [-0.14, 0.065, 0.84, 0.044],
    [0.46, 0.065, 0.66, 0.042],
    [0.68, 0.065, -0.32, 0.042],
    [-0.88, 0.095, -0.68, 0.038],
    [0.16, 0.095, -0.78, 0.04],
    [0.88, 0.065, 0.22, 0.038],
    [-0.88, 0.065, -0.08, 0.038],
    [-0.58, 0.065, 0.92, 0.036],
  ];
  jewelCoords.forEach(([x, y, z, r]) => movementPlate.add(createJewel(r, mats, [x, y, z])));

  const screwCoords: Array<[number, number, number, number]> = [
    [-0.95, 0.095, -0.35, 0.046],
    [0.92, 0.095, -0.42, 0.046],
    [0.02, 0.095, -1.04, 0.046],
    [-0.86, 0.055, 0.72, 0.042],
    [0.88, 0.055, 0.68, 0.042],
    [0.24, 0.055, 0.98, 0.042],
    [-0.48, 0.055, 0.94, 0.038],
    [-0.36, 0.095, -0.18, 0.036],
    [0.28, 0.095, -0.22, 0.036],
    [0.58, 0.095, -0.82, 0.038],
    [-0.64, 0.095, -0.86, 0.036],
    [0.96, 0.055, -0.08, 0.038],
    [-1.06, 0.055, 0.22, 0.036],
    [-0.18, 0.055, 1.08, 0.036],
  ];
  screwCoords.forEach(([x, y, z, r]) => movementPlate.add(createScrew(r, mats, [x, y, z])));

  // Secondary chamfered escape bridge
  const escBridge = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.032, 0.14),
    mats.cotesDeGeneve
  );
  escBridge.position.set(0.54, 0.068, 0.62);
  escBridge.rotation.y = -0.52;
  movementPlate.add(escBridge);

  // Additional train & barrel support bridges for multi-layer depth
  const trainBridge = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.032, 0.16),
    mats.cotesDeGeneve
  );
  trainBridge.position.set(-0.56, 0.068, 0.44);
  trainBridge.rotation.y = 0.62;
  movementPlate.add(trainBridge);

  const clickSpring = new THREE.Mesh(
    new THREE.TorusGeometry(0.28, 0.012, 8, 24, Math.PI * 0.85),
    mats.bluedSteel
  );
  clickSpring.rotation.x = Math.PI / 2;
  clickSpring.position.set(-0.52, 0.112, -0.44);
  movementPlate.add(clickSpring);

  const innerTrackRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.96, 0.018, 10, 64),
    mats.champagneGold
  );
  innerTrackRing.rotation.x = Math.PI / 2;
  innerTrackRing.position.y = 0.045;
  movementPlate.add(innerTrackRing);

  movementPlate.position.y = -0.07;
  root.add(movementPlate);

  // ---------------------------------------------------------------------------
  // 5. GOING GEAR TRAIN (4 intermeshing spoked wheels + steel pinions)
  // ---------------------------------------------------------------------------
  const gearTrain = new THREE.Group();
  const gears: Array<{ obj: THREE.Object3D; speed: number }> = [];

  const addWheel = (
    teeth: number,
    outerR: number,
    rootR: number,
    thickness: number,
    spokes: number,
    mat: THREE.Material,
    pos: [number, number, number],
    speed: number
  ) => {
    const wheelGroup = new THREE.Group();
    const mesh = new THREE.Mesh(
      createGearGeometry(teeth, outerR, rootR, thickness, spokes),
      mat
    );
    wheelGroup.add(mesh);

    const pinion = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052, 0.052, thickness * 2.4, 14),
      mats.polishedSteel
    );
    wheelGroup.add(pinion);

    const jewel = createJewel(0.045, mats, [0, thickness * 1.1, 0]);
    wheelGroup.add(jewel);

    wheelGroup.position.set(...pos);
    gearTrain.add(wheelGroup);
    gears.push({ obj: wheelGroup, speed });
  };

  // Center wheel (drives minute/hour cannon pinion)
  addWheel(40, 0.56, 0.49, 0.052, 5, mats.brassGear, [0.0, 0.0, 0.0], 0.28);
  // Third wheel
  addWheel(28, 0.39, 0.33, 0.048, 5, mats.roseGear, [-0.66, 0.025, 0.42], -0.4);
  // Fourth (seconds) wheel
  addWheel(24, 0.33, 0.275, 0.046, 4, mats.brassGear, [-0.14, 0.045, 0.84], 0.62);
  // Escape wheel (fast, sleek steel)
  addWheel(15, 0.26, 0.195, 0.042, 3, mats.steelGear, [0.46, 0.035, 0.66], -1.85);
  // Winding transmission wheel
  addWheel(22, 0.32, 0.265, 0.052, 4, mats.steelGear, [0.68, -0.01, -0.32], 0.45);

  // Additional haute-horlogerie complication wheels (dense 2-tier gear train)
  addWheel(30, 0.42, 0.355, 0.044, 6, mats.champagneGold, [-0.52, -0.032, -0.58], -0.32);
  addWheel(26, 0.34, 0.285, 0.042, 5, mats.steelGear, [0.16, -0.028, -0.78], 0.54);
  addWheel(18, 0.24, 0.19, 0.04, 4, mats.roseGear, [0.88, 0.018, 0.22], -0.78);
  addWheel(20, 0.27, 0.215, 0.038, 4, mats.steelGear, [-0.88, 0.012, -0.08], 0.68);
  addWheel(16, 0.21, 0.16, 0.036, 3, mats.champagneGold, [-0.58, 0.055, 0.92], 1.15);
  addWheel(14, 0.18, 0.135, 0.034, 3, mats.roseGear, [0.22, 0.058, 0.98], -1.42);
  // Large outer skeletonized date drive ring gear
  addWheel(48, 0.98, 0.91, 0.024, 0, mats.champagneGoldMatte, [0.0, -0.052, 0.0], 0.06);

  // Winding stem & keyless clutch shaft connecting 3 o'clock crown into gear train
  const windingStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.032, 0.92, 14),
    mats.polishedSteel
  );
  windingStem.rotation.z = Math.PI / 2;
  windingStem.position.set(0.95, -0.015, 0.0);
  gearTrain.add(windingStem);

  const clutchWheel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.085, 0.095, 16),
    mats.bluedSteel
  );
  clutchWheel.rotation.z = Math.PI / 2;
  clutchWheel.position.set(0.84, -0.015, 0.0);
  gearTrain.add(clutchWheel);

  gearTrain.position.y = -0.015;
  root.add(gearTrain);

  // ---------------------------------------------------------------------------
  // 6. BALANCE WHEEL & BREATHING HAIRSPRING (4 Hz oscillation)
  // ---------------------------------------------------------------------------
  const balanceWheel = new THREE.Group();
  const balanceAnchor = new THREE.Group();
  balanceAnchor.position.set(0.58, 0.0, 0.12);
  balanceWheel.add(balanceAnchor);

  const balanceAssembly = new THREE.Group();
  balanceAnchor.add(balanceAssembly);

  // Gold balance rim
  const bRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.46, 0.044, 16, 48),
    mats.champagneGold
  );
  bRim.rotation.x = Math.PI / 2;
  balanceAssembly.add(bRim);

  // Micro timing weights along outer rim
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const wt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.026, 0.055, 10),
      mats.polishedSteel
    );
    wt.rotation.z = Math.PI / 2;
    wt.rotation.y = -a;
    wt.position.set(Math.cos(a) * 0.505, 0, Math.sin(a) * 0.505);
    balanceAssembly.add(wt);
  }

  // Three curved balance spokes
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const spoke = new THREE.Mesh(
      new THREE.BoxGeometry(0.44, 0.022, 0.036),
      mats.champagneGold
    );
    spoke.position.set(Math.cos(a) * 0.22, 0, Math.sin(a) * 0.22);
    spoke.rotation.y = -a;
    balanceAssembly.add(spoke);
  }

  // Breathing blued spiral hairspring
  const hairspringPts: THREE.Vector3[] = [];
  const turns = 6.5;
  for (let i = 0; i <= 180; i++) {
    const t = i / 180;
    const a = t * turns * Math.PI * 2;
    const r = 0.045 + t * 0.245;
    hairspringPts.push(new THREE.Vector3(Math.cos(a) * r, 0.042, Math.sin(a) * r));
  }
  const hairspringCurve = new THREE.CatmullRomCurve3(hairspringPts);
  const hairspring = new THREE.Mesh(
    new THREE.TubeGeometry(hairspringCurve, 180, 0.0085, 6, false),
    mats.bluedSteel
  );
  balanceAnchor.add(hairspring);

  // Shock-protected ruby jewel at balance center
  balanceAnchor.add(createJewel(0.068, mats, [0, 0.068, 0]));

  // Skeletonized balance cock bridge
  const bCock = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.032, 0.16),
    mats.cotesDeGeneve
  );
  bCock.position.set(0.32, 0.095, -0.06);
  bCock.rotation.y = 0.2;
  balanceAnchor.add(bCock);
  balanceAnchor.add(createScrew(0.048, mats, [0.58, 0.11, -0.12]));

  // Ticking pallet fork next to balance wheel
  const palletFork = new THREE.Group();
  const forkBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.024, 0.035),
    mats.polishedSteel
  );
  palletFork.add(forkBar);
  [-0.045, 0.045].forEach((zOff) => {
    const palletJewel = new THREE.Mesh(
      new THREE.BoxGeometry(0.048, 0.026, 0.024),
      mats.ruby
    );
    palletJewel.position.set(-0.15, 0, zOff);
    palletFork.add(palletJewel);
  });
  palletFork.position.set(-0.24, -0.02, 0.36);
  balanceAnchor.add(palletFork);

  balanceWheel.position.y = 0.03;
  root.add(balanceWheel);

  // ---------------------------------------------------------------------------
  // 7. MAINSPRING BARREL (Windowed drum revealing coiled blued mainspring)
  // ---------------------------------------------------------------------------
  const mainspringBarrel = new THREE.Group();
  const barrelAnchor = new THREE.Group();
  barrelAnchor.position.set(-0.46, 0, -0.44);
  mainspringBarrel.add(barrelAnchor);

  const barrelDrum = new THREE.Group();
  barrelAnchor.add(barrelDrum);

  // Toothed ratchet rim around barrel
  const barrelTeeth = new THREE.Mesh(
    createGearGeometry(44, 0.62, 0.56, 0.09, 0, 0.48, 0.46),
    mats.champagneGoldMatte
  );
  barrelDrum.add(barrelTeeth);

  // Recessed floor of drum
  const barrelFloor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.51, 0.51, 0.03, 40),
    mats.perlage
  );
  barrelFloor.position.y = -0.035;
  barrelDrum.add(barrelFloor);

  // Open-top rim wall
  const barrelWall = new THREE.Mesh(
    new THREE.CylinderGeometry(0.52, 0.52, 0.14, 48, 1, true),
    mats.polishedSteel
  );
  barrelWall.position.y = 0.02;
  barrelDrum.add(barrelWall);

  // Coiled blued Nivaflex mainspring inside!
  const springPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 220; i++) {
    const t = i / 220;
    const a = t * 7.5 * Math.PI * 2;
    const r = 0.12 + t * 0.35;
    springPts.push(new THREE.Vector3(Math.cos(a) * r, 0.025, Math.sin(a) * r));
  }
  const mainspringCoil = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(springPts), 220, 0.014, 6, false),
    mats.bluedSteel
  );
  barrelAnchor.add(mainspringCoil);

  // Central arbor + ratchet screw
  const arbor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.13, 24),
    mats.polishedSteel
  );
  arbor.position.y = 0.02;
  barrelAnchor.add(arbor);
  barrelAnchor.add(createScrew(0.068, mats, [0, 0.088, 0]));

  // Subtle decorative steel click bridge
  const barrelRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.515, 0.022, 12, 48),
    mats.champagneGold
  );
  barrelRing.rotation.x = Math.PI / 2;
  barrelRing.position.y = 0.088;
  barrelDrum.add(barrelRing);

  mainspringBarrel.position.y = 0.06;
  root.add(mainspringBarrel);

  // ---------------------------------------------------------------------------
  // 8. DIAL (Obsidian sunburst guilloché + applied 3D champagne gold indices)
  // ---------------------------------------------------------------------------
  const dial = new THREE.Group();
  const dialDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(1.42, 1.42, 0.048, 72),
    mats.dial
  );
  dial.add(dialDisc);

  // Applied 3D baton hour indices + glowing Super-LumiNova pips
  for (let h = 0; h < 12; h++) {
    const a = (h / 12) * Math.PI * 2 - Math.PI / 2;
    const r = 1.09;
    // Leave 3 o'clock completely clear so the framed "25" date window shows cleanly under Cyclops
    if (h === 3) {
      continue;
    }

    if (h === 0) {
      // Leave 12 o'clock completely clear for the curved Day-Date "WEDNESDAY" window
      continue;
    } else if (h === 6) {
      // Shorter marker below sub-seconds ring
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(0.042, 0.038, 0.13),
        mats.champagneGold
      );
      bar.position.set(0, 0.036, r + 0.07);
      dial.add(bar);
    } else {
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(0.044, 0.042, 0.22),
        mats.champagneGold
      );
      bar.position.set(Math.cos(a) * r, 0.038, Math.sin(a) * r);
      bar.rotation.y = -a + Math.PI / 2;
      dial.add(bar);
    }

    // Outer lume pip dot
    const pip = new THREE.Mesh(
      new THREE.SphereGeometry(0.02, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xf7f2d4 })
    );
    pip.scale.set(1, 0.45, 1);
    pip.position.set(Math.cos(a) * 1.29, 0.036, Math.sin(a) * 1.29);
    dial.add(pip);
  }

  // Raised gold bezel framing the sub-seconds ring at 6 o'clock
  const subRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.265, 0.012, 10, 48),
    mats.champagneGold
  );
  subRing.rotation.x = Math.PI / 2;
  subRing.position.set(0, 0.032, 0.565);
  dial.add(subRing);

  // Real rotating blued-steel sub-seconds hand
  const subSecondHand = new THREE.Group();
  const subNeedle = new THREE.Mesh(
    new THREE.BoxGeometry(0.012, 0.012, 0.24),
    mats.bluedSteel
  );
  subNeedle.position.set(0, 0, -0.085);
  subSecondHand.add(subNeedle);
  const subPin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.022, 0.028, 12),
    mats.champagneGold
  );
  subSecondHand.add(subPin);
  subSecondHand.position.set(0, 0.048, 0.565);
  dial.add(subSecondHand);

  // Subtle gold inner chapter flange
  const rehaut = new THREE.Mesh(
    new THREE.TorusGeometry(1.41, 0.028, 12, 72),
    mats.champagneGold
  );
  rehaut.rotation.x = Math.PI / 2;
  rehaut.position.y = 0.032;
  dial.add(rehaut);

  dial.position.y = 0.11;
  root.add(dial);

  // ---------------------------------------------------------------------------
  // 9. HANDS (Faceted Dauphine hour/minute + sweeping champagne seconds)
  // ---------------------------------------------------------------------------
  const hands = new THREE.Group();

  const createDauphineHand = (length: number, width: number, mat: THREE.Material) => {
    const shape = new THREE.Shape();
    shape.moveTo(0, -length * 0.18);
    shape.lineTo(width, 0);
    shape.lineTo(0, length);
    shape.lineTo(-width, 0);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.024,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.004,
      bevelSegments: 2,
    });
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, mat);
    return mesh;
  };

  const hourHand = new THREE.Group();
  hourHand.add(createDauphineHand(0.76, 0.068, mats.champagneGold));
  hourHand.position.y = 0.0;
  hands.add(hourHand);

  const minuteHand = new THREE.Group();
  minuteHand.add(createDauphineHand(1.12, 0.052, mats.champagneGold));
  minuteHand.position.y = 0.042;
  hands.add(minuteHand);

  const secondHand = new THREE.Group();
  const secNeedle = new THREE.Mesh(
    new THREE.BoxGeometry(0.016, 0.016, 1.48),
    mats.champagneGold
  );
  secNeedle.position.set(0, 0, -0.44);
  secondHand.add(secNeedle);
  const counterTail = new THREE.Mesh(
    new THREE.TorusGeometry(0.055, 0.012, 10, 20),
    mats.champagneGold
  );
  counterTail.rotation.x = Math.PI / 2;
  counterTail.position.set(0, 0, 0.28);
  secondHand.add(counterTail);
  secondHand.position.y = 0.082;
  hands.add(secondHand);

  // Center pin stack cap
  const pinCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.078, 0.086, 0.115, 24),
    mats.polishedSteel
  );
  pinCap.position.y = 0.042;
  hands.add(pinCap);
  const topCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.048, 0.048, 0.132, 20),
    mats.champagneGold
  );
  topCap.position.y = 0.048;
  hands.add(topCap);

  // Classic luxury "10:10" starting orientation
  hourHand.rotation.y = THREE.MathUtils.degToRad(58);
  minuteHand.rotation.y = THREE.MathUtils.degToRad(-58);
  secondHand.rotation.y = THREE.MathUtils.degToRad(24);

  hands.position.y = 0.16;
  root.add(hands);

  // ---------------------------------------------------------------------------
  // 10. SAPPHIRE CRYSTAL & POLISHED BEZEL
  // ---------------------------------------------------------------------------
  const crystal = new THREE.Group();

  // Domed sapphire glass via LatheGeometry
  const lathePts: THREE.Vector2[] = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const x = t * 1.44;
    const y = Math.cos(t * Math.PI * 0.48) * 0.19;
    lathePts.push(new THREE.Vector2(x, y));
  }
  const domeGeo = new THREE.LatheGeometry(lathePts, 72);
  const dome = new THREE.Mesh(domeGeo, mats.sapphire);
  dome.position.y = 0.025;
  crystal.add(dome);

  // Subtle 18k yellow gold fluted stepped bezel framing the sapphire crystal
  const bezel = new THREE.Mesh(
    new THREE.TorusGeometry(1.52, 0.115, 24, 72),
    mats.champagneGold
  );
  bezel.rotation.x = Math.PI / 2;
  bezel.scale.set(1, 1, 0.62);
  bezel.position.y = 0.01;
  crystal.add(bezel);

  // Iconic Day-Date 72-facet sharp fluted 18k yellow gold outer ring
  const fluteCount = 72;
  const fluteGeo = new THREE.CylinderGeometry(0.048, 0.048, 0.11, 3);
  for (let i = 0; i < fluteCount; i++) {
    const a = (i / fluteCount) * Math.PI * 2;
    const flute = new THREE.Mesh(fluteGeo, mats.champagneGold);
    flute.position.set(Math.cos(a) * 1.615, 0.005, Math.sin(a) * 1.615);
    flute.rotation.x = Math.PI / 2;
    flute.rotation.z = -a;
    crystal.add(flute);
  }

  // Iconic Day-Date Cyclops magnifying glass bubble over the 3 o'clock date window
  const cyclops = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.45),
    mats.sapphire
  );
  cyclops.scale.set(1.05, 0.42, 0.78);
  cyclops.position.set(0.68, 0.145, 0);
  crystal.add(cyclops);

  // Ultra-thin champagne gold bezel inlay ring
  const bezelInlay = new THREE.Mesh(
    new THREE.TorusGeometry(1.445, 0.018, 12, 72),
    mats.champagneGold
  );
  bezelInlay.rotation.x = Math.PI / 2;
  bezelInlay.position.y = 0.058;
  crystal.add(bezelInlay);

  // Iced-out diamond bezel: 48 brilliant-cut diamonds + gold micro-prongs
  const diamondCount = 48;
  const diamondGeo = new THREE.OctahedronGeometry(0.058, 1);
  diamondGeo.scale(1.0, 0.72, 1.0);
  const prongGeo = new THREE.SphereGeometry(0.016, 8, 8);
  const diamondRadius = 1.525;

  for (let i = 0; i < diamondCount; i++) {
    const a = (i / diamondCount) * Math.PI * 2;
    const dx = Math.cos(a) * diamondRadius;
    const dz = Math.sin(a) * diamondRadius;

    const stone = new THREE.Mesh(diamondGeo, mats.diamond);
    stone.position.set(dx, 0.058, dz);
    stone.rotation.y = -a + (i % 2) * 0.25;
    crystal.add(stone);

    // Pair of tiny champagne-gold setting prongs between stones
    const pa = a + Math.PI / diamondCount;
    [-0.044, 0.044].forEach((rOff) => {
      const prong = new THREE.Mesh(prongGeo, mats.champagneGold);
      prong.position.set(
        Math.cos(pa) * (diamondRadius + rOff),
        0.048,
        Math.sin(pa) * (diamondRadius + rOff)
      );
      crystal.add(prong);
    });
  }

  crystal.position.y = 0.255;
  root.add(crystal);

  // ---------------------------------------------------------------------------
  // CASE MIDDLE (Full 18k Yellow Gold Day-Date 40 band, sculpted lugs & crown)
  // ---------------------------------------------------------------------------
  const caseMiddle = new THREE.Group();
  const caseRing = new THREE.Mesh(
    new THREE.CylinderGeometry(R, R * 0.985, 0.42, 72, 1, true),
    mats.champagneGold
  );
  caseRing.material.side = THREE.DoubleSide;
  caseMiddle.add(caseRing);

  const innerWall = new THREE.Mesh(
    new THREE.CylinderGeometry(1.44, 1.44, 0.4, 72, 1, true),
    mats.champagneGold
  );
  innerWall.material.side = THREE.BackSide;
  caseMiddle.add(innerWall);

  // Four sculpted tapered 18k yellow gold lugs
  const lugPositions: Array<[number, number]> = [
    [-0.58, 1.62],
    [0.58, 1.62],
    [-0.58, -1.62],
    [0.58, -1.62],
  ];
  lugPositions.forEach(([lx, lz]) => {
    const side = Math.sign(lz);
    const lug = new THREE.Mesh(
      new THREE.BoxGeometry(0.25, 0.28, 0.72),
      mats.champagneGold
    );
    lug.position.set(lx, -0.05, lz + side * 0.14);
    lug.rotation.x = side * 0.22;
    lug.rotation.y = -Math.sign(lx) * side * 0.08;
    caseMiddle.add(lug);
  });

  // Fluted champagne-gold winding crown at 3 o'clock
  const crownGroup = new THREE.Group();
  const crownTube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.09, 0.18, 20),
    mats.polishedSteel
  );
  crownTube.rotation.z = Math.PI / 2;
  crownGroup.add(crownTube);

  const crownBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.20, 0.19, 0.22, 32),
    mats.champagneGold
  );
  crownBody.rotation.z = Math.PI / 2;
  crownBody.position.x = 0.16;
  crownGroup.add(crownBody);

  // Raised gold OASIS crown cap medallion
  const crownCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.115, 0.115, 0.024, 24),
    mats.polishedSteel
  );
  crownCap.rotation.z = Math.PI / 2;
  crownCap.position.x = 0.275;
  crownGroup.add(crownCap);

  // Fluted ridges around crown
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const ridge = new THREE.Mesh(
      new THREE.BoxGeometry(0.19, 0.02, 0.02),
      mats.champagneGoldMatte
    );
    ridge.position.set(0.16, Math.cos(a) * 0.198, Math.sin(a) * 0.198);
    ridge.rotation.x = -a;
    crownGroup.add(ridge);
  }
  crownGroup.position.set(R + 0.02, 0.0, 0);
  caseMiddle.add(crownGroup);

  // Sculpted crown guards flanking the winding crown
  [-0.28, 0.28].forEach((zOff) => {
    const guard = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.24, 0.12),
      mats.polishedSteel
    );
    guard.position.set(R + 0.01, -0.01, zOff);
    guard.rotation.y = Math.sign(zOff) * -0.28;
    caseMiddle.add(guard);
  });

  caseMiddle.position.y = 0.02;
  root.add(caseMiddle);

  return {
    root,
    layers: {
      strap,
      caseBack,
      rotor,
      movementPlate,
      gearTrain,
      balanceWheel,
      mainspringBarrel,
      dial,
      hands,
      crystal,
      caseMiddle,
    },
    animated: {
      rotorSwing,
      gears,
      balanceAssembly,
      hairspring,
      palletFork,
      barrelDrum,
      mainspringCoil,
      hourHand,
      minuteHand,
      secondHand,
      subSecondHand,
    },
    dispose: () => {
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
        }
      });
    },
  };
}
