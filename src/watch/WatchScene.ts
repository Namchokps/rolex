import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { BokehPass } from 'three/examples/jsm/postprocessing/BokehPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { PART_COUNT, WATCH_PARTS } from '../data/parts';
import { createStudioEnvironment, createWatchMaterials, WatchMaterials } from './materials';
import { buildWatchRig, WatchRig } from './geometry';

export interface SceneCallbacks {
  onActivePartChange: (index: number | null, phase: 'hero' | 'part' | 'finale') => void;
  onReassembleClick: () => void;
  onFpsUpdate?: (fps: number) => void;
}

/** Smooth cubic ease-in-out */
function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/** Smooth settle with tiny mechanical click overshoot */
function easeBackSettle(t: number): number {
  const c1 = 1.15;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

export class WatchScene {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private composer: EffectComposer | null = null;
  private bokehPass: BokehPass | null = null;
  private env: { envMap: THREE.Texture; dispose: () => void };
  private materials: WatchMaterials;
  private rig: WatchRig;
  private spotlight: THREE.SpotLight;
  private goldPulseRing: THREE.Mesh;
  private particles: THREE.Points;

  private baseLayerY: Record<string, number> = {};
  private targetProgress = 0;
  private smoothProgress = 0;
  private activePartIndex: number | null = null;
  private activePhase: 'hero' | 'part' | 'finale' = 'hero';
  private clickFired = false;
  private clickPulse = 0;

  private isMobile = false;
  private reducedMotion = false;
  private pointer = new THREE.Vector2(0, 0);
  private smoothPointer = new THREE.Vector2(0, 0);

  private camPosCurrent = new THREE.Vector3(0, 2.8, 7.6);
  private camLookCurrent = new THREE.Vector3(0, 0, 0);
  private desiredCamPos = new THREE.Vector3();
  private desiredLook = new THREE.Vector3();

  private rafId: number | null = null;
  private clock = new THREE.Clock();
  private elapsed = 0;
  private callbacks: SceneCallbacks;
  private destroyed = false;

  constructor(container: HTMLElement, callbacks: SceneCallbacks, reducedMotion = false) {
    this.container = container;
    this.callbacks = callbacks;
    this.reducedMotion = reducedMotion;
    this.isMobile = window.innerWidth < 768;

    // Renderer tuned for silky 60fps physically-based photography look
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.5 : 2));
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = !this.isMobile;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    // Scene — deep midnight Christmas pine atmosphere
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x040d09);
    this.scene.fog = new THREE.FogExp2(0x040d09, 0.038);

    // Camera
    this.camera = new THREE.PerspectiveCamera(
      this.isMobile ? 42 : 34,
      container.clientWidth / Math.max(container.clientHeight, 1),
      0.1,
      60
    );
    this.camera.position.copy(this.camPosCurrent);

    // Studio HDRI reflections
    this.env = createStudioEnvironment(this.renderer);
    this.scene.environment = this.env.envMap;

    // Lighting — soft studio spotlight + champagne/silver rim lights
    // Physically balanced studio lighting (neutral Kelvin so 18k gold stays authentic!)
    const ambient = new THREE.AmbientLight(0x181c1a, 0.35);
    this.scene.add(ambient);

    // Key studio softbox spotlight with crisp soft shadows
    this.spotlight = new THREE.SpotLight(0xfff4e0, 62, 28, Math.PI * 0.3, 0.78, 1.4);
    this.spotlight.position.set(3.4, 7.6, 5.4);
    this.spotlight.castShadow = !this.isMobile;
    this.spotlight.shadow.mapSize.set(2048, 2048);
    this.spotlight.shadow.bias = -0.0003;
    this.spotlight.shadow.normalBias = 0.025;
    this.spotlight.shadow.radius = 3.5;
    this.scene.add(this.spotlight);
    this.scene.add(this.spotlight.target);

    // Neutral cool rim light (carves silhouette cleanly without tinting gold)
    const coolRim = new THREE.DirectionalLight(0xdce8fa, 1.15);
    coolRim.position.set(-5.8, 4.5, -4.8);
    this.scene.add(coolRim);

    // Subtle warm bounce rim light
    const warmRim = new THREE.DirectionalLight(0xf5dfbe, 0.78);
    warmRim.position.set(5.8, -2.0, 3.2);
    this.scene.add(warmRim);

    // Soft underside fill so case back & lower bracelet catch natural light
    const underFill = new THREE.PointLight(0xd6c7ad, 9, 16, 1.8);
    underFill.position.set(0, -5.2, 2.4);
    this.scene.add(underFill);

    // Build Watch Materials & Geometry
    this.materials = createWatchMaterials();
    this.rig = buildWatchRig(this.materials);
    // Enable physically grounded self-shadowing (skipping transparent sapphire glass)
    this.rig.root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        const mat = obj.material as THREE.Material;
        if (!mat.transparent) {
          obj.castShadow = true;
          obj.receiveShadow = true;
        }
      }
    });
    this.scene.add(this.rig.root);

    // Save assembled Y positions for each layer
    WATCH_PARTS.forEach((p) => {
      this.baseLayerY[p.id] = this.rig.layers[p.id].position.y;
    });
    this.baseLayerY.caseMiddle = this.rig.layers.caseMiddle.position.y;

    // Subtle champagne-gold click shockwave ring for finale reassembly
    const pulseGeo = new THREE.RingGeometry(1.56, 1.62, 96);
    const pulseMat = new THREE.MeshBasicMaterial({
      color: 0xe6c88e,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.goldPulseRing = new THREE.Mesh(pulseGeo, pulseMat);
    this.goldPulseRing.rotation.x = Math.PI / 2;
    this.goldPulseRing.position.y = 0.02;
    this.scene.add(this.goldPulseRing);

    // Gentle falling Christmas snowflakes in 3D space
    const dustCount = this.isMobile ? 95 : 190;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPos[i * 3] = (Math.random() - 0.5) * 16;
      dustPos[i * 3 + 1] = (Math.random() - 0.5) * 14;
      dustPos[i * 3 + 2] = (Math.random() - 0.5) * 12;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    const dustMat = new THREE.PointsMaterial({
      color: 0xf7fbff,
      size: 0.048,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    });
    this.particles = new THREE.Points(dustGeo, dustMat);
    this.scene.add(this.particles);

    // Post-processing: shallow depth-of-field bokeh on desktop (full motion only)
    this.setupPostProcessing();

    // Events
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('pointermove', this.handlePointerMove, { passive: true });

    // Start animation loop
    this.clock.start();
    this.tick();
  }

  private setupPostProcessing() {
    if (this.isMobile || this.reducedMotion) {
      this.composer = null;
      this.bokehPass = null;
      return;
    }
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;

    const composer = new EffectComposer(this.renderer);
    composer.setSize(width, height);
    composer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));

    const renderPass = new RenderPass(this.scene, this.camera);
    composer.addPass(renderPass);

    const bokehPass = new BokehPass(this.scene, this.camera, {
      focus: 6.5,
      aperture: 0.00028,
      maxblur: 0.0042,
    });
    composer.addPass(bokehPass);

    const outputPass = new OutputPass();
    composer.addPass(outputPass);

    this.composer = composer;
    this.bokehPass = bokehPass;
  }

  public setReducedMotion(reduced: boolean) {
    if (this.reducedMotion === reduced) return;
    this.reducedMotion = reduced;
    if (reduced) {
      this.composer = null;
      this.bokehPass = null;
    } else {
      this.setupPostProcessing();
    }
  }

  public setScrollProgress(progress: number) {
    this.targetProgress = THREE.MathUtils.clamp(progress, 0, 1);
  }

  private handlePointerMove = (e: PointerEvent) => {
    if (this.isMobile || this.reducedMotion) return;
    this.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    this.pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
  };

  private handleResize = () => {
    if (this.destroyed) return;
    const width = this.container.clientWidth;
    const height = Math.max(this.container.clientHeight, 1);
    const wasMobile = this.isMobile;
    this.isMobile = window.innerWidth < 768;

    this.camera.aspect = width / height;
    this.camera.fov = this.isMobile ? 42 : 34;
    this.camera.updateProjectionMatrix();

    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.5 : 2));
    this.renderer.setSize(width, height);

    if (wasMobile !== this.isMobile) {
      this.setupPostProcessing();
    } else if (this.composer) {
      this.composer.setSize(width, height);
    }
  };

  private updateMechanicalTick(dt: number, elapsed: number) {
    const motionScale = this.reducedMotion ? 0.15 : 1.0;

    // Gears keep ticking & rotating smoothly even while exploded
    for (const gear of this.rig.animated.gears) {
      gear.obj.rotation.y += gear.speed * dt * motionScale;
    }

    // Balance wheel 4 Hz oscillation (28,800 vph visual rhythm)
    const freq = 4.0 * Math.PI * 2;
    const osc = Math.sin(elapsed * freq);
    this.rig.animated.balanceAssembly.rotation.y = osc * 1.18 * motionScale;

    // Breathing spiral hairspring
    const breath = 1.0 + osc * 0.048 * motionScale;
    this.rig.animated.hairspring.scale.set(breath, 1, breath);

    // Pallet fork crisp tick-tock
    this.rig.animated.palletFork.rotation.y = Math.sign(osc) * 0.16 * motionScale;

    // Mainspring barrel slow continuous unwinding + subtle coil breathing
    this.rig.animated.barrelDrum.rotation.y += 0.075 * dt * motionScale;
    const coilBreath = 1.0 + Math.sin(elapsed * 1.4) * 0.015 * motionScale;
    this.rig.animated.mainspringCoil.scale.set(coilBreath, 1, coilBreath);

    // Rotor gentle organic swing
    this.rig.animated.rotorSwing.rotation.y =
      Math.sin(elapsed * 0.55) * 0.65 + Math.sin(elapsed * 0.23) * 0.35;

    // Hands: smooth sweeping seconds hand (28,800 vph feel) + sub-seconds hand
    const secSpeed = (Math.PI * 2) / 60;
    this.rig.animated.secondHand.rotation.y -= secSpeed * dt * (this.reducedMotion ? 0.5 : 1.0);
    this.rig.animated.subSecondHand.rotation.y -= secSpeed * dt * (this.reducedMotion ? 0.5 : 1.0);
    this.rig.animated.minuteHand.rotation.y -= (secSpeed / 60) * dt;
    this.rig.animated.hourHand.rotation.y -= (secSpeed / 720) * dt;

    // Gentle falling Christmas snowfall animation
    if (!this.reducedMotion) {
      const posAttr = this.particles.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < posAttr.count; i++) {
        let y = posAttr.getY(i) - dt * (0.42 + (i % 5) * 0.08);
        let x = posAttr.getX(i) + Math.sin(elapsed * 0.7 + i) * dt * 0.14;
        if (y < -6.8) {
          y = 7.2;
          x = (Math.random() - 0.5) * 16;
        }
        posAttr.setXY(i, x, y);
      }
      posAttr.needsUpdate = true;
      this.particles.rotation.y = Math.sin(elapsed * 0.08) * 0.08;
    }
  }

  private updateScrollChoreography(dt: number) {
    // Smoothly damp scroll progress
    const dampSpeed = this.reducedMotion ? 16 : 6.5;
    this.smoothProgress = THREE.MathUtils.damp(
      this.smoothProgress,
      this.targetProgress,
      dampSpeed,
      dt
    );
    const p = this.smoothProgress;

    const HERO_END = 0.085;
    const FINALE_START = 0.885;
    const PART_SPAN = (FINALE_START - HERO_END) / PART_COUNT;

    let explodeFactor = 0;
    let nextPhase: 'hero' | 'part' | 'finale' = 'hero';
    let nextPart: number | null = null;
    let focusDistance = 7.2;

    if (p < HERO_END) {
      // ── HERO: Assembled watch rotating gently under soft studio spotlight
      nextPhase = 'hero';
      nextPart = null;
      this.clickFired = false;
      const heroT = p / HERO_END;
      explodeFactor = easeInOutCubic(Math.max(0, (heroT - 0.55) / 0.45)) * 0.12;

      // Tilt watch elegantly toward viewer in hero
      this.rig.root.rotation.x = THREE.MathUtils.damp(this.rig.root.rotation.x, 1.02, 4.5, dt);
      this.rig.root.rotation.z = THREE.MathUtils.damp(this.rig.root.rotation.z, -0.14, 4.5, dt);
      const slowSpin = this.reducedMotion ? -0.18 : Math.sin(this.elapsed * 0.24) * 0.36;
      this.rig.root.rotation.y = THREE.MathUtils.damp(this.rig.root.rotation.y, slowSpin, 3.0, dt);

      this.desiredCamPos.set(
        this.isMobile ? 0.0 : 0.25,
        this.isMobile ? 0.45 : 0.35,
        this.isMobile ? 6.8 : 5.45
      );
      this.desiredLook.set(0, this.isMobile ? 0.25 : -0.1, 0);
      focusDistance = this.desiredCamPos.length();
    } else if (p < FINALE_START) {
      // ── EXPLODED CHAPTERS: Pause cleanly on each component
      nextPhase = 'part';
      this.clickFired = false;
      const rawIdx = (p - HERO_END) / PART_SPAN;
      const idx = THREE.MathUtils.clamp(Math.floor(rawIdx), 0, PART_COUNT - 1);
      const localT = rawIdx - idx;
      nextPart = idx;

      // Open explosion smoothly during the first part of scroll
      explodeFactor = THREE.MathUtils.clamp(easeInOutCubic(Math.min((p - HERO_END) / 0.09, 1)), 0, 1);

      // Stand the watch closer to level so vertical Y explosion reads clearly like a sculpture
      this.rig.root.rotation.x = THREE.MathUtils.damp(this.rig.root.rotation.x, 0.06, 4.2, dt);
      this.rig.root.rotation.z = THREE.MathUtils.damp(this.rig.root.rotation.z, 0.0, 4.2, dt);
      const subtleTurn = this.reducedMotion ? 0 : Math.sin(this.elapsed * 0.16) * 0.08;
      this.rig.root.rotation.y = THREE.MathUtils.damp(this.rig.root.rotation.y, subtleTurn, 3.0, dt);

      const part = WATCH_PARTS[idx];
      const nextP = WATCH_PARTS[Math.min(idx + 1, PART_COUNT - 1)];

      // Hold camera steady in the middle of each chapter (0.18..0.82), blend smoothly at edges
      let blend = 0;
      if (localT > 0.80 && idx < PART_COUNT - 1) {
        blend = easeInOutCubic((localT - 0.80) / 0.20);
      }

      const targetY = THREE.MathUtils.lerp(part.explodedY, nextP.explodedY, blend);
      const off = this.isMobile ? part.mobileCamOffset : part.camOffset;
      const nextOff = this.isMobile ? nextP.mobileCamOffset : nextP.camOffset;

      const ox = THREE.MathUtils.lerp(off[0], nextOff[0], blend);
      const oy = THREE.MathUtils.lerp(off[1], nextOff[1], blend);
      const oz = THREE.MathUtils.lerp(off[2], nextOff[2], blend);

      const lx = THREE.MathUtils.lerp(part.lookOffset[0], nextP.lookOffset[0], blend);
      const ly = THREE.MathUtils.lerp(part.lookOffset[1], nextP.lookOffset[1], blend);
      const lz = THREE.MathUtils.lerp(part.lookOffset[2], nextP.lookOffset[2], blend);

      this.desiredLook.set(lx, targetY + ly, lz);
      this.desiredCamPos.set(ox, targetY + oy, oz);
      focusDistance = this.desiredCamPos.distanceTo(this.desiredLook) + part.focusBias;
    } else {
      // ── FINALE: Smooth reassembly back into the complete watch with a crisp click
      nextPhase = 'finale';
      nextPart = null;
      const ft = THREE.MathUtils.clamp((p - FINALE_START) / (1 - FINALE_START), 0, 1);

      // Reassemble completes by ft = 0.72 with a subtle click settle
      const reassembleT = THREE.MathUtils.clamp(ft / 0.72, 0, 1);
      explodeFactor = 1 - Math.min(1.03, easeBackSettle(reassembleT));
      if (reassembleT > 0.88) {
        explodeFactor = THREE.MathUtils.lerp(explodeFactor, 0, (reassembleT - 0.88) / 0.12);
      }

      if (reassembleT >= 0.92 && !this.clickFired) {
        this.clickFired = true;
        this.clickPulse = 1.0;
        this.callbacks.onReassembleClick();
      }

      // Return to proud hero angle with gentle sheen rotation
      this.rig.root.rotation.x = THREE.MathUtils.damp(this.rig.root.rotation.x, 0.96, 4.0, dt);
      this.rig.root.rotation.z = THREE.MathUtils.damp(this.rig.root.rotation.z, 0.12, 4.0, dt);
      const finalSpin = this.reducedMotion ? 0.18 : 0.25 + Math.sin(this.elapsed * 0.22) * 0.22;
      this.rig.root.rotation.y = THREE.MathUtils.damp(this.rig.root.rotation.y, finalSpin, 3.0, dt);

      this.desiredCamPos.set(
        this.isMobile ? 0.0 : -0.25,
        this.isMobile ? 0.5 : 0.45,
        this.isMobile ? 6.8 : 5.3
      );
      this.desiredLook.set(0, -0.05, 0);
      focusDistance = this.desiredCamPos.length();
    }

    // Apply vertical explosion offsets to every layer
    for (const part of WATCH_PARTS) {
      const layer = this.rig.layers[part.id];
      const base = this.baseLayerY[part.id] ?? 0;
      layer.position.y = THREE.MathUtils.lerp(base, part.explodedY, explodeFactor);
    }
    // Keep case middle subtly hovering near the movement plate
    this.rig.layers.caseMiddle.position.y = THREE.MathUtils.lerp(
      this.baseLayerY.caseMiddle,
      -0.38,
      explodeFactor
    );

    // Subtle pointer parallax on desktop
    this.smoothPointer.lerp(this.pointer, Math.min(1, dt * 4));
    const px = this.isMobile || this.reducedMotion ? 0 : this.smoothPointer.x * 0.26;
    const py = this.isMobile || this.reducedMotion ? 0 : -this.smoothPointer.y * 0.16;

    const camDamp = this.reducedMotion ? 12 : 4.5;
    this.camPosCurrent.x = THREE.MathUtils.damp(this.camPosCurrent.x, this.desiredCamPos.x + px, camDamp, dt);
    this.camPosCurrent.y = THREE.MathUtils.damp(this.camPosCurrent.y, this.desiredCamPos.y + py, camDamp, dt);
    this.camPosCurrent.z = THREE.MathUtils.damp(this.camPosCurrent.z, this.desiredCamPos.z, camDamp, dt);

    this.camLookCurrent.x = THREE.MathUtils.damp(this.camLookCurrent.x, this.desiredLook.x, camDamp, dt);
    this.camLookCurrent.y = THREE.MathUtils.damp(this.camLookCurrent.y, this.desiredLook.y, camDamp, dt);
    this.camLookCurrent.z = THREE.MathUtils.damp(this.camLookCurrent.z, this.desiredLook.z, camDamp, dt);

    this.camera.position.copy(this.camPosCurrent);
    this.camera.lookAt(this.camLookCurrent);

    // Follow active layer softly with the studio spotlight
    this.spotlight.target.position.lerp(this.camLookCurrent, Math.min(1, dt * 4));
    this.spotlight.position.y = THREE.MathUtils.damp(
      this.spotlight.position.y,
      this.camLookCurrent.y + 6.5,
      3.5,
      dt
    );

    // Update shallow depth-of-field bokeh focus distance
    if (this.bokehPass) {
      const uniforms = this.bokehPass.uniforms as Record<string, { value: number }>;
      uniforms.focus.value = THREE.MathUtils.damp(uniforms.focus.value, focusDistance, 5.0, dt);
      // Gentler natural macro lens DoF (keeps details razor-sharp while softening background)
      const targetAperture = nextPhase === 'part' ? 0.0002 : 0.00009;
      uniforms.aperture.value = THREE.MathUtils.damp(uniforms.aperture.value, targetAperture, 4.0, dt);
    }

    // Gold click pulse animation on reassembly
    if (this.clickPulse > 0.001) {
      this.clickPulse = Math.max(0, this.clickPulse - dt * 1.45);
      const t = 1 - this.clickPulse;
      const scale = 1.0 + easeInOutCubic(t) * 0.95;
      this.goldPulseRing.scale.set(scale, scale, 1);
      this.goldPulseRing.rotation.copy(this.rig.root.rotation);
      this.goldPulseRing.rotation.x += Math.PI / 2;
      (this.goldPulseRing.material as THREE.MeshBasicMaterial).opacity =
        this.clickPulse * 0.72;
    } else {
      (this.goldPulseRing.material as THREE.MeshBasicMaterial).opacity = 0;
    }

    // Notify React only when active chapter or phase actually changes
    if (nextPart !== this.activePartIndex || nextPhase !== this.activePhase) {
      this.activePartIndex = nextPart;
      this.activePhase = nextPhase;
      this.callbacks.onActivePartChange(nextPart, nextPhase);
    }
  }

  private tick = () => {
    if (this.destroyed) return;
    this.rafId = requestAnimationFrame(this.tick);

    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.elapsed += dt;

    this.updateMechanicalTick(dt, this.elapsed);
    this.updateScrollChoreography(dt);

    if (this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  };

  public dispose() {
    this.destroyed = true;
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('pointermove', this.handlePointerMove);

    this.goldPulseRing.geometry.dispose();
    (this.goldPulseRing.material as THREE.Material).dispose();
    this.particles.geometry.dispose();
    (this.particles.material as THREE.Material).dispose();

    this.rig.dispose();
    this.materials.dispose();
    this.env.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
