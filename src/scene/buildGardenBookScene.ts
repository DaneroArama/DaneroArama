import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { computeDampedValue, computeJourneyState, type JourneyState } from './choreography';
import { createProceduralTextures, type ProceduralTextureSet } from './textures';

export interface SceneCallbacks {
  onStateChange?: (state: JourneyState) => void;
  onWebGLFailed?: () => void;
}

export interface GardenSceneOptions {
  container: HTMLElement;
  getTargetProgress: () => number;
  getReducedMotion: () => boolean;
  callbacks?: SceneCallbacks;
}

const _camPosTarget = new THREE.Vector3();
const _camLookTarget = new THREE.Vector3();
const _currentLook = new THREE.Vector3(-0.35, 1.05, 0);
const _dummy = new THREE.Object3D();
const _tempColor = new THREE.Color();
const _skyBase = new THREE.Color('#161616');
const _skyRadiant = new THREE.Color('#ece5d5');
const _skyWorking = new THREE.Color();

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export class GardenBookScene {
  private readonly container: HTMLElement;
  private readonly getTargetProgress: () => number;
  private readonly getReducedMotion: () => boolean;
  private readonly callbacks?: SceneCallbacks;
  private readonly isSoftwareGl: boolean;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private textures!: ProceduralTextureSet;
  private envTarget: THREE.WebGLRenderTarget | null = null;

  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private bookCoreLight!: THREE.PointLight;
  private bookGlowMesh!: THREE.Mesh;
  private bookGlowMat!: THREE.MeshBasicMaterial;
  private rayCones: THREE.Mesh[] = [];
  private rayMat!: THREE.ShaderMaterial;

  private coverPivot!: THREE.Group;
  private claspPivot!: THREE.Group;
  private fanningPages: THREE.Mesh[] = [];
  private treeCanopies: { group: THREE.Group; phase: number; baseRotZ: number }[] = [];
  private fireflies!: THREE.Points;
  private fireflyBase!: Float32Array;
  private fireflySeeds!: Float32Array;
  private burstParticles!: THREE.Points;
  private burstSeeds!: Float32Array;
  private burstMat!: THREE.PointsMaterial;

  private disposed = false;
  private frameId = 0;
  private isTimeoutFrame = false;
  private lastTime = 0;
  private elapsed = 0;
  private currentProgress = 0;
  private pointerX = 0;
  private pointerY = 0;
  private smoothPointerX = 0;
  private smoothPointerY = 0;
  private lastNotifiedKey = '';
  private paused = false;
  private contextLost = false;
  private isMobile = false;

  private resizeObserver: ResizeObserver | null = null;
  private cleanupFns: Array<() => void> = [];

  constructor(options: GardenSceneOptions) {
    this.container = options.container;
    this.getTargetProgress = options.getTargetProgress;
    this.getReducedMotion = options.getReducedMotion;
    this.callbacks = options.callbacks;
    this.isSoftwareGl = detectSoftwareGl();
  }

  public init(): boolean {
    try {
      this.isMobile = window.innerWidth < 768;
      this.renderer = new THREE.WebGLRenderer({
        antialias: !this.isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.08;
      this.renderer.setPixelRatio(
        this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.5 : 2)
      );
      this.renderer.shadowMap.enabled = !this.isSoftwareGl;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      const width = Math.max(1, this.container.clientWidth || window.innerWidth);
      const height = Math.max(1, this.container.clientHeight || window.innerHeight);
      this.renderer.setSize(width, height, false);
      this.renderer.domElement.style.width = '100%';
      this.renderer.domElement.style.height = '100%';
      this.renderer.domElement.style.display = 'block';
      this.renderer.domElement.setAttribute('data-testid', 'garden-book-canvas');
      this.container.appendChild(this.renderer.domElement);

      this.scene = new THREE.Scene();
      this.scene.background = _skyBase.clone();
      this.scene.fog = new THREE.FogExp2('#161616', 0.044);

      this.camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 140);

      // Studio-grade environment reflection on every device
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      this.envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
      this.scene.environment = this.envTarget.texture;
      this.scene.environmentIntensity = 0.52;
      pmrem.dispose();

      this.textures = createProceduralTextures(this.renderer);

      this.buildLighting();
      this.buildSkyBackdrop();
      this.buildTerrainAndPath();
      this.buildPlinth();
      this.buildHeroBook();
      this.buildGardenPropsAndFoliage();
      this.buildParticles();

      this.currentProgress = this.getTargetProgress();
      const initialState = computeJourneyState(this.currentProgress, this.isMobile);
      this.applyJourneyState(initialState, true);
      this.callbacks?.onStateChange?.(initialState);

      if (!this.isSoftwareGl) {
        this.renderer.compile(this.scene, this.camera);
      }

      this.bindEvents();
      this.lastTime = performance.now();
      this.scheduleNextFrame();
      return true;
    } catch {
      this.callbacks?.onWebGLFailed?.();
      return false;
    }
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
  }

  private buildLighting(): void {
    // Cool ash sky / deep charcoal ground fill
    this.hemiLight = new THREE.HemisphereLight('#c8c3b8', '#1a1a18', 0.78);
    this.scene.add(this.hemiLight);

    // Crisp moonlit bone-ivory directional key light with tight shadow frustum
    this.sunLight = new THREE.DirectionalLight('#f2ecde', 2.45);
    this.sunLight.position.set(7.5, 11.5, 5.2);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.width = 1024;
    this.sunLight.shadow.mapSize.height = 1024;
    this.sunLight.shadow.camera.near = 1;
    this.sunLight.shadow.camera.far = 32;
    const d = 11;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.025;
    this.scene.add(this.sunLight);

    // Silver rim backlight carving crisp charcoal tree & arch silhouettes
    const rimLight = new THREE.DirectionalLight('#dfd8c8', 0.85);
    rimLight.position.set(-7, 5.5, -9);
    this.scene.add(rimLight);

    // Intense bone-white point light seated inside the open book gutter
    this.bookCoreLight = new THREE.PointLight('#fffaf0', 0, 16, 1.45);
    this.bookCoreLight.position.set(0, 1.48, 0.04);
    this.scene.add(this.bookCoreLight);
  }

  private buildSkyBackdrop(): void {
    // Matte charcoal nocturnal sky dome with misty ash-bone horizon halo
    const skyGeo = new THREE.SphereGeometry(68, 28, 18);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTop: { value: new THREE.Color('#0e0e0e') },
        uMid: { value: new THREE.Color('#191918') },
        uHorizon: { value: new THREE.Color('#47453f') },
        uSunDir: { value: new THREE.Vector3(0.42, 0.34, -0.84).normalize() },
        uBright: { value: 1.0 },
      },
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uTop;
        uniform vec3 uMid;
        uniform vec3 uHorizon;
        uniform vec3 uSunDir;
        uniform float uBright;
        varying vec3 vWorldDir;
        void main() {
          float h = clamp(vWorldDir.y, 0.0, 1.0);
          vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.32, h));
          col = mix(col, uTop, smoothstep(0.24, 0.85, h));
          float horizonMist = exp(-abs(vWorldDir.y) * 7.5);
          col += vec3(0.56, 0.54, 0.49) * horizonMist * 0.18;
          float sunGlow = pow(max(dot(vWorldDir, uSunDir), 0.0), 10.0);
          col += vec3(0.92, 0.89, 0.82) * sunGlow * 0.42;
          gl_FragColor = vec4(col * uBright, 1.0);
        }
      `,
    });
    const skyDome = new THREE.Mesh(skyGeo, skyMat);
    skyDome.name = 'skyDome';
    this.scene.add(skyDome);
  }

  private buildTerrainAndPath(): void {
    // Broad gently rolling garden clearing fading seamlessly into fog
    const groundGeo = new THREE.PlaneGeometry(96, 96, 36, 36);
    groundGeo.rotateX(-Math.PI / 2);
    const pos = groundGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const dist = Math.hypot(x, z);
      const clearingFlat = THREE.MathUtils.smoothstep(dist, 3.2, 11.5);
      const mound =
        (Math.sin(x * 0.16) * Math.cos(z * 0.18) * 0.65 + Math.sin(dist * 0.25) * 0.3) *
        clearingFlat;
      pos.setY(i, Math.max(0, mound + clearingFlat * 0.35));
    }
    groundGeo.computeVertexNormals();

    const groundMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.textures.grassMap,
      bumpMap: this.textures.grassBump,
      bumpScale: 0.08,
      roughness: 0.94,
      metalness: 0.0,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.receiveShadow = true;
    this.scene.add(ground);

    // Circular inlaid brass arabesque mosaic stone apron surrounding the central altar
    const apronMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.textures.mosaicFloorMap,
      bumpMap: this.textures.stoneBump,
      bumpScale: 0.035,
      roughness: 0.72,
      metalness: 0.14,
    });
    const stoneTrimMat = new THREE.MeshStandardMaterial({
      color: 0x6f6b63,
      map: this.textures.stoneMap,
      bumpMap: this.textures.stoneBump,
      bumpScale: 0.04,
      roughness: 0.84,
      metalness: 0.05,
    });
    const bronzeRimMat = new THREE.MeshStandardMaterial({
      color: '#ded7c7',
      roughness: 0.28,
      metalness: 0.88,
    });

    const apron = new THREE.Mesh(
      new THREE.CylinderGeometry(2.72, 2.9, 0.09, 48),
      [stoneTrimMat, apronMat, stoneTrimMat]
    );
    apron.position.y = 0.025;
    apron.receiveShadow = true;
    this.scene.add(apron);

    // Raised sculpted brass outer curb ring around the mosaic apron
    const apronRim = new THREE.Mesh(new THREE.TorusGeometry(2.72, 0.038, 12, 64), bronzeRimMat);
    apronRim.rotation.x = Math.PI / 2;
    apronRim.position.y = 0.072;
    this.scene.add(apronRim);

    // Curved stepping stone path leading into the sanctuary clearing
    const stonePts = [
      { x: 0.15, z: 3.2, r: 0.44, ry: 0.2 },
      { x: 0.55, z: 4.05, r: 0.42, ry: 0.7 },
      { x: 0.96, z: 4.95, r: 0.46, ry: -0.4 },
      { x: 1.52, z: 5.88, r: 0.42, ry: 0.9 },
      { x: 2.15, z: 6.84, r: 0.48, ry: 0.1 },
    ];
    const stepGeo = new THREE.CylinderGeometry(1, 1.06, 0.09, 14);
    for (const s of stonePts) {
      const m = new THREE.Mesh(stepGeo, stoneTrimMat);
      m.scale.set(s.r, 1, s.r * 0.8);
      m.position.set(s.x, 0.025, s.z);
      m.rotation.y = s.ry;
      m.receiveShadow = true;
      this.scene.add(m);
    }

    // Soft radial contact shadow under pedestal
    const shadowDisc = new THREE.Mesh(
      new THREE.CircleGeometry(1.72, 32),
      new THREE.MeshBasicMaterial({
        map: this.textures.contactShadowMap,
        transparent: true,
        depthWrite: false,
        opacity: 0.52,
      })
    );
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.y = 0.064;
    this.scene.add(shadowDisc);
  }

  private buildPlinth(): void {
    const plinth = new THREE.Group();
    plinth.name = 'stonePlinth';

    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0x7b776e,
      map: this.textures.stoneMap,
      bumpMap: this.textures.stoneBump,
      bumpScale: 0.035,
      roughness: 0.8,
      metalness: 0.04,
    });

    const brassTrimMat = new THREE.MeshStandardMaterial({
      color: '#dfd8c8',
      roughness: 0.26,
      metalness: 0.88,
    });

    // Base plinth step (high-segment octagonal-beveled base)
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.24, 0.18, 24), stoneMat);
    base.position.y = 0.14;
    base.castShadow = true;
    base.receiveShadow = true;
    plinth.add(base);

    const baseRing = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.022, 12, 48), brassTrimMat);
    baseRing.rotation.x = Math.PI / 2;
    baseRing.position.y = 0.22;
    plinth.add(baseRing);

    // Molded pedestal collar via high-resolution LatheGeometry
    const lathePts = [
      new THREE.Vector2(0.86, 0.22),
      new THREE.Vector2(0.78, 0.29),
      new THREE.Vector2(0.64, 0.36),
      new THREE.Vector2(0.56, 0.62),
      new THREE.Vector2(0.6, 0.82),
      new THREE.Vector2(0.76, 0.9),
      new THREE.Vector2(0.98, 0.97),
      new THREE.Vector2(1.04, 1.03),
      new THREE.Vector2(0.0, 1.03),
    ];
    const shaftGeo = new THREE.LatheGeometry(lathePts, 32);
    const shaft = new THREE.Mesh(shaftGeo, stoneMat);
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    plinth.add(shaft);

    // 12 vertical sculpted flutes carved around the pedestal shaft
    const fluteGeo = new THREE.CylinderGeometry(0.048, 0.056, 0.5, 10);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const flute = new THREE.Mesh(fluteGeo, stoneMat);
      flute.position.set(Math.cos(a) * 0.56, 0.59, Math.sin(a) * 0.56);
      plinth.add(flute);
    }

    // Double brass inlaid collar rings
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.63, 0.022, 14, 48), brassTrimMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.82;
    const lowerRing = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.018, 12, 48), brassTrimMat);
    lowerRing.rotation.x = Math.PI / 2;
    lowerRing.position.y = 0.36;
    plinth.add(ring, lowerRing);

    // Top flat stone lectern slab (book rests flush on y = 1.12)
    const tableShape = new THREE.Shape();
    const w = 1.08;
    const h = 0.8;
    const r = 0.1;
    tableShape.moveTo(-w + r, -h);
    tableShape.lineTo(w - r, -h);
    tableShape.quadraticCurveTo(w, -h, w, -h + r);
    tableShape.lineTo(w, h - r);
    tableShape.quadraticCurveTo(w, h, w - r, h);
    tableShape.lineTo(-w + r, h);
    tableShape.quadraticCurveTo(-w, h, -w, h - r);
    tableShape.lineTo(-w, -h + r);
    tableShape.quadraticCurveTo(-w, -h, -w + r, -h);

    const tableGeo = new THREE.ExtrudeGeometry(tableShape, {
      depth: 0.09,
      bevelEnabled: true,
      bevelThickness: 0.026,
      bevelSize: 0.026,
      bevelSegments: 4,
      curveSegments: 12,
    });
    tableGeo.rotateX(Math.PI / 2);
    const table = new THREE.Mesh(tableGeo, stoneMat);
    table.position.y = 1.12;
    table.castShadow = true;
    table.receiveShadow = true;
    plinth.add(table);

    // Sculpted brass finial studs at all four lectern corners
    const studGeo = new THREE.SphereGeometry(0.032, 12, 10);
    const collarGeo = new THREE.CylinderGeometry(0.038, 0.044, 0.022, 12);
    const studPos = [
      [-0.95, 1.148, -0.68],
      [0.95, 1.148, -0.68],
      [-0.95, 1.148, 0.68],
      [0.95, 1.148, 0.68],
    ];
    for (const [x, y, z] of studPos) {
      const collar = new THREE.Mesh(collarGeo, brassTrimMat);
      collar.position.set(x, y, z);
      const stud = new THREE.Mesh(studGeo, brassTrimMat);
      stud.position.set(x, y + 0.024, z);
      plinth.add(collar, stud);
    }

    // Two grand curved ash-stone & silver-bone archways echoing the poster triptych arches
    const archMat = new THREE.MeshStandardMaterial({
      color: '#4f4c46',
      map: this.textures.stoneMap,
      roughness: 0.86,
      metalness: 0.05,
    });
    const lanternGlowMat = new THREE.MeshStandardMaterial({
      color: '#f7f3e8',
      emissive: new THREE.Color('#ece5d5'),
      emissiveIntensity: 1.35,
      roughness: 0.18,
    });
    const archCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.65, 0, 0),
      new THREE.Vector3(-2.45, 2.35, 0),
      new THREE.Vector3(-1.35, 3.85, 0),
      new THREE.Vector3(0, 4.55, 0),
      new THREE.Vector3(1.35, 3.85, 0),
      new THREE.Vector3(2.45, 2.35, 0),
      new THREE.Vector3(2.65, 0, 0),
    ]);
    const archSpecs = [
      { z: -3.2, ry: 0, s: 1.05 },
      { z: -5.4, ry: 0, s: 1.28 },
    ];
    for (const spec of archSpecs) {
      const archGroup = new THREE.Group();
      archGroup.position.set(0, 0, spec.z);
      archGroup.rotation.y = spec.ry;
      archGroup.scale.setScalar(spec.s);

      const archMesh = new THREE.Mesh(new THREE.TubeGeometry(archCurve, 36, 0.18, 12, false), archMat);
      archMesh.castShadow = true;
      archMesh.receiveShadow = true;
      archGroup.add(archMesh);

      const innerTrim = new THREE.Mesh(new THREE.TubeGeometry(archCurve, 36, 0.04, 8, false), brassTrimMat);
      innerTrim.scale.set(0.93, 0.94, 1);
      archGroup.add(innerTrim);

      // Keystone brass arabesque halo medallion
      const keyRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.028, 10, 32), brassTrimMat);
      keyRing.position.set(0, 4.18, 0.08);
      archGroup.add(keyRing);

      const lanternOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 1), lanternGlowMat);
      lanternOrb.position.set(0, 3.68, 0.06);
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 6), brassTrimMat);
      chain.position.set(0, 3.93, 0.06);
      archGroup.add(chain, lanternOrb);

      this.scene.add(archGroup);
    }

    this.scene.add(plinth);
  }

  private buildHeroBook(): void {
    const book = new THREE.Group();
    book.name = 'heirloomBook';
    // Rests flush atop stone plinth slab (top face ~1.145)
    book.position.set(0, 1.146, 0);

    const bw = 1.06; // width along X
    const bd = 1.38; // height/depth along Z
    const spineX = -bw / 2;
    const baseThick = 0.045;
    const pageThick = 0.165;

    const leatherMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.textures.leatherMap,
      bumpMap: this.textures.leatherBump,
      bumpScale: 0.025,
      roughness: 0.68,
      metalness: 0.06,
    });

    const plainLeatherMat = new THREE.MeshStandardMaterial({
      color: '#1b1a19',
      bumpMap: this.textures.leatherBump,
      bumpScale: 0.02,
      roughness: 0.74,
      metalness: 0.05,
    });

    const brassMat = new THREE.MeshStandardMaterial({
      color: '#ece5d5',
      roughness: 0.24,
      metalness: 0.9,
    });

    const pageEdgeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.textures.pageEdgeMap,
      roughness: 0.85,
      metalness: 0.06,
    });

    const leftSpreadMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.textures.pageSpreadLeftMap,
      emissive: new THREE.Color('#ece5d5'),
      emissiveIntensity: 0.12,
      roughness: 0.88,
    });

    const rightSpreadMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.textures.pageSpreadRightMap,
      emissive: new THREE.Color('#f7f2e5'),
      emissiveIntensity: 0.16,
      roughness: 0.88,
    });

    // Contact shadow right under the book
    const bookShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(bw * 1.32, bd * 1.24),
      new THREE.MeshBasicMaterial({
        map: this.textures.contactShadowMap,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      })
    );
    bookShadow.rotation.x = -Math.PI / 2;
    bookShadow.position.set(0.02, 0.002, 0.02);
    book.add(bookShadow);

    // Back hardcover board
    const backBoard = new THREE.Mesh(new THREE.BoxGeometry(bw, baseThick, bd), plainLeatherMat);
    backBoard.position.set(0, baseThick / 2, 0);
    backBoard.castShadow = true;
    backBoard.receiveShadow = true;
    book.add(backBoard);

    // High-segment curved leather spine barrel with 7 raised ornate binding ribs
    const spine = new THREE.Mesh(
      new THREE.CylinderGeometry(0.132, 0.132, bd, 32, 1, false, Math.PI, Math.PI),
      plainLeatherMat
    );
    spine.rotation.x = Math.PI / 2;
    spine.position.set(spineX + 0.008, baseThick + pageThick / 2, 0);
    spine.castShadow = true;
    book.add(spine);

    const ribGeo = new THREE.TorusGeometry(0.137, 0.013, 12, 28, Math.PI);
    for (let i = -3; i <= 3; i++) {
      const rib = new THREE.Mesh(ribGeo, brassMat);
      rib.rotation.z = Math.PI / 2;
      rib.rotation.y = Math.PI / 2;
      rib.position.set(spineX + 0.008, baseThick + pageThick / 2, i * 0.18);
      book.add(rib);
    }

    // Thick gilded right-hand page block
    const rightPages = new THREE.Mesh(
      new THREE.BoxGeometry(bw - 0.06, pageThick, bd - 0.07),
      [
        pageEdgeMat,
        pageEdgeMat,
        rightSpreadMat,
        pageEdgeMat,
        pageEdgeMat,
        pageEdgeMat,
      ]
    );
    rightPages.position.set(0.005, baseThick + pageThick / 2, 0);
    rightPages.castShadow = true;
    rightPages.receiveShadow = true;
    book.add(rightPages);

    // Bone-ivory archival silk ribbon bookmark peeking from bottom page edge
    const ribbonMat = new THREE.MeshStandardMaterial({
      color: '#d8d0be',
      roughness: 0.86,
      metalness: 0.04,
    });
    const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.01, 0.48), ribbonMat);
    ribbon.position.set(-0.08, baseThick + 0.04, bd * 0.5 + 0.12);
    ribbon.rotation.x = 0.08;
    book.add(ribbon);

    // Articulated front cover hinged along the left spine edge (pivot at spineX)
    this.coverPivot = new THREE.Group();
    this.coverPivot.name = 'frontCoverPivot';
    this.coverPivot.position.set(spineX, baseThick + pageThick, 0);

    const coverBoard = new THREE.Mesh(
      new THREE.BoxGeometry(bw, baseThick, bd),
      [
        plainLeatherMat,
        plainLeatherMat,
        leatherMat,
        leftSpreadMat,
        plainLeatherMat,
        plainLeatherMat,
      ]
    );
    coverBoard.position.set(bw / 2, baseThick / 2, 0);
    coverBoard.castShadow = true;
    coverBoard.receiveShadow = true;
    this.coverPivot.add(coverBoard);

    // Inner resting left page bed glued to the inside of the front cover
    const innerBed = new THREE.Mesh(
      new THREE.BoxGeometry(bw - 0.08, 0.025, bd - 0.08),
      leftSpreadMat
    );
    innerBed.position.set(bw / 2 + 0.01, -0.014, 0);
    this.coverPivot.add(innerBed);

    // Raised 3D brass arabesque medallion ring & 12 sculpted filigree lotus petals atop cover
    const medallionRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.011, 12, 48), brassMat);
    medallionRing.rotation.x = Math.PI / 2;
    medallionRing.position.set(bw * 0.51, baseThick + 0.008, -0.01);
    this.coverPivot.add(medallionRing);

    const petalBossGeo = new THREE.OctahedronGeometry(0.026, 0);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const boss = new THREE.Mesh(petalBossGeo, brassMat);
      boss.scale.set(0.75, 0.35, 1.85);
      boss.position.set(
        bw * 0.51 + Math.cos(a) * 0.275,
        baseThick + 0.008,
        -0.01 + Math.sin(a) * 0.275
      );
      boss.rotation.y = -a + Math.PI / 2;
      this.coverPivot.add(boss);
    }

    // 4 sculpted brushed-silver corner protectors with bone-ivory cabochon studs
    const jewelMat = new THREE.MeshStandardMaterial({
      color: '#f5efe2',
      emissive: new THREE.Color('#d6ceb8'),
      emissiveIntensity: 0.38,
      roughness: 0.16,
      metalness: 0.22,
    });
    const cornerGeo = new THREE.BoxGeometry(0.118, 0.052, 0.118);
    const jewelGeo = new THREE.SphereGeometry(0.022, 12, 10);
    const cornerCoords = [
      [bw - 0.056, baseThick / 2 + 0.001, bd / 2 - 0.056],
      [bw - 0.056, baseThick / 2 + 0.001, -bd / 2 + 0.056],
      [0.062, baseThick / 2 + 0.001, bd / 2 - 0.056],
      [0.062, baseThick / 2 + 0.001, -bd / 2 + 0.056],
    ];
    for (const [cx, cy, cz] of cornerCoords) {
      const cap = new THREE.Mesh(cornerGeo, brassMat);
      cap.position.set(cx, cy, cz);
      const jewel = new THREE.Mesh(jewelGeo, jewelMat);
      jewel.scale.set(1, 0.58, 1);
      jewel.position.set(cx, baseThick + 0.005, cz);
      this.coverPivot.add(cap, jewel);
    }

    // Slim brass lock plate on the front fore-edge
    const lockPlate = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.054, 0.2), brassMat);
    lockPlate.position.set(bw - 0.018, baseThick / 2 + 0.002, 0);
    this.coverPivot.add(lockPlate);

    // Articulated hinged brass clasp strap mounted flush to the fore-edge
    this.claspPivot = new THREE.Group();
    this.claspPivot.position.set(bw / 2 + 0.004, baseThick + pageThick * 0.35, 0);
    const claspStrap = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.155, 0.11), brassMat);
    claspStrap.position.set(0.006, 0.04, 0);
    this.claspPivot.add(claspStrap);
    book.add(this.claspPivot);

    book.add(this.coverPivot);

    // 9 High-segment curved fanning parchment leaves arching gracefully when opened
    const leafGeo = new THREE.PlaneGeometry(bw - 0.11, bd - 0.12, 16, 4);
    leafGeo.translate((bw - 0.11) / 2, 0, 0);
    leafGeo.rotateX(-Math.PI / 2);
    const leafPos = leafGeo.attributes.position as THREE.BufferAttribute;
    for (let v = 0; v < leafPos.count; v++) {
      const lx = leafPos.getX(v);
      const t = THREE.MathUtils.clamp(lx / (bw - 0.11), 0, 1);
      // Gentle physical parchment arch bowing away from the spine
      leafPos.setY(v, Math.sin(t * Math.PI) * 0.052);
    }
    leafGeo.computeVertexNormals();

    const leafMat = new THREE.MeshStandardMaterial({
      color: '#f5efe2',
      emissive: new THREE.Color('#ece5d5'),
      emissiveIntensity: 0.26,
      roughness: 0.84,
      side: THREE.DoubleSide,
    });
    for (let i = 0; i < 9; i++) {
      const leaf = new THREE.Mesh(leafGeo, leafMat);
      leaf.position.set(spineX + 0.04, baseThick + pageThick - 0.016 + i * 0.0022, 0);
      leaf.visible = false;
      book.add(leaf);
      this.fanningPages.push(leaf);
    }

    // Soft radial bone-white core glow nestled cleanly inside the open spine
    this.bookGlowMat = new THREE.MeshBasicMaterial({
      color: '#fffef9',
      map: this.textures.glowSpriteMap,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.bookGlowMesh = new THREE.Mesh(new THREE.PlaneGeometry(bw * 1.15, bd * 1.08), this.bookGlowMat);
    this.bookGlowMesh.rotation.x = -Math.PI / 2;
    this.bookGlowMesh.position.set(-0.08, baseThick + pageThick + 0.036, 0);
    book.add(this.bookGlowMesh);

    // Volumetric soft bone-ivory light shaft cones fanning upward from the open book
    this.rayMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uOpacity: { value: 0 },
        uColorInner: { value: new THREE.Color('#fffef8') },
        uColorOuter: { value: new THREE.Color('#d8d0be') },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormalView;
        varying vec3 vViewPos;
        void main() {
          vUv = uv;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mvPos.xyz;
          vNormalView = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform float uOpacity;
        uniform vec3 uColorInner;
        uniform vec3 uColorOuter;
        varying vec2 vUv;
        varying vec3 vNormalView;
        varying vec3 vViewPos;
        void main() {
          float verticalFade = pow(1.0 - vUv.y, 1.6) * smoothstep(0.0, 0.2, vUv.y);
          float fresnel = pow(abs(dot(normalize(vNormalView), normalize(vViewPos))), 1.75);
          float softPulse = 0.8 + 0.2 * sin(vUv.x * 12.566);
          vec3 col = mix(uColorInner, uColorOuter, vUv.y);
          gl_FragColor = vec4(col, verticalFade * fresnel * softPulse * uOpacity);
        }
      `,
    });

    const shaftSpecs = [
      { rt: 1.9, rb: 0.48, h: 4.8, y: 2.55, opScale: 0.4 },
      { rt: 1.15, rb: 0.28, h: 4.1, y: 2.2, opScale: 0.6 },
      { rt: 2.75, rb: 0.78, h: 5.2, y: 2.75, opScale: 0.25 },
    ];
    for (const s of shaftSpecs) {
      const cone = new THREE.Mesh(
        new THREE.CylinderGeometry(s.rt, s.rb, s.h, 24, 1, true),
        this.rayMat
      );
      cone.position.set(0, s.y, 0);
      book.add(cone);
      this.rayCones.push(cone);
    }

    this.scene.add(book);
  }

  private buildGardenPropsAndFoliage(): void {
    const rand = seededRandom(4217);

    const barkMat = new THREE.MeshStandardMaterial({
      color: '#181716',
      roughness: 0.94,
      metalness: 0.0,
    });
    const canopyDark = new THREE.MeshStandardMaterial({
      color: '#1b1c1b',
      roughness: 0.88,
      metalness: 0.0,
    });
    const canopyMid = new THREE.MeshStandardMaterial({
      color: '#2a2a28',
      roughness: 0.84,
      metalness: 0.0,
    });
    const canopyGold = new THREE.MeshStandardMaterial({
      color: '#3f3d38',
      roughness: 0.8,
      metalness: 0.0,
    });

    const treeSpecs = [
      { x: -5.8, z: -3.2, s: 1.25 },
      { x: -4.2, z: -6.8, s: 1.45 },
      { x: 0.8, z: -7.5, s: 1.38 },
      { x: 5.6, z: -5.4, s: 1.3 },
      { x: 7.4, z: -0.9, s: 1.15 },
      { x: -7.6, z: 2.4, s: 1.18 },
      { x: 6.8, z: 4.9, s: 1.1 },
      { x: -4.6, z: 6.2, s: 1.05 },
    ];

    // Smooth high-polygon organically sculpted foliage puff geometry
    const puffGeo = new THREE.SphereGeometry(1.08, 20, 14);
    const pAttr = puffGeo.attributes.position as THREE.BufferAttribute;
    for (let v = 0; v < pAttr.count; v++) {
      const vx = pAttr.getX(v);
      const vy = pAttr.getY(v);
      const vz = pAttr.getZ(v);
      const wobble = 1 + 0.12 * Math.sin(vx * 3.1 + vz * 2.7) * Math.cos(vy * 2.8);
      pAttr.setXYZ(v, vx * wobble, vy * wobble, vz * wobble);
    }
    puffGeo.computeVertexNormals();

    for (let idx = 0; idx < treeSpecs.length; idx++) {
      const spec = treeSpecs[idx];
      const tree = new THREE.Group();
      tree.position.set(spec.x, 0, spec.z);
      tree.scale.setScalar(spec.s);

      // Sculpted curved trunk using high-segment TubeGeometry
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3((rand() - 0.5) * 0.42, 1.5, (rand() - 0.5) * 0.42),
        new THREE.Vector3((rand() - 0.5) * 0.65, 3.2, (rand() - 0.5) * 0.55),
      ]);
      const trunk = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.25, 12, false), barkMat);
      trunk.castShadow = true;
      trunk.receiveShadow = true;
      tree.add(trunk);

      // Three secondary forked curving limbs reaching into the canopy
      for (let b = 0; b < 3; b++) {
        const ba = (b / 3) * Math.PI * 2 + rand() * 0.6;
        const limbCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 2.0 + b * 0.25, 0),
          new THREE.Vector3(Math.cos(ba) * 0.62, 2.75, Math.sin(ba) * 0.62),
          new THREE.Vector3(Math.cos(ba) * 1.15, 3.35, Math.sin(ba) * 1.15),
        ]);
        const limb = new THREE.Mesh(new THREE.TubeGeometry(limbCurve, 10, 0.09, 8, false), barkMat);
        limb.castShadow = true;
        tree.add(limb);
      }

      // Flared root buttresses grounded at y = 0
      const rootGeo = new THREE.ConeGeometry(0.18, 0.72, 10);
      for (let r = 0; r < 4; r++) {
        const angle = (r / 4) * Math.PI * 2 + rand();
        const root = new THREE.Mesh(rootGeo, barkMat);
        root.position.set(Math.cos(angle) * 0.28, 0.16, Math.sin(angle) * 0.28);
        root.rotation.z = Math.cos(angle) * 0.42;
        root.rotation.x = -Math.sin(angle) * 0.42;
        tree.add(root);
      }

      // Layered multi-tone botanical canopy
      const canopyGroup = new THREE.Group();
      canopyGroup.position.set(0, 3.3, 0);
      const mats = [canopyDark, canopyMid, canopyGold];
      const puffOffsets = [
        [0, 0.3, 0, 1.38],
        [-0.9, -0.1, 0.4, 1.02],
        [0.9, 0.05, -0.35, 1.06],
        [0.15, 0.9, 0.2, 0.94],
        [-0.35, -0.15, -0.8, 0.96],
        [0.45, 0.25, 0.85, 0.82],
      ];
      for (let p = 0; p < puffOffsets.length; p++) {
        const [px, py, pz, ps] = puffOffsets[p];
        const puff = new THREE.Mesh(puffGeo, mats[p % mats.length]);
        puff.position.set(px, py, pz);
        puff.scale.set(ps, ps * 0.76, ps);
        puff.castShadow = true;
        puff.receiveShadow = true;
        canopyGroup.add(puff);
      }

      tree.add(canopyGroup);
      this.treeCanopies.push({
        group: canopyGroup,
        phase: idx * 1.17,
        baseRotZ: (rand() - 0.5) * 0.04,
      });
      this.scene.add(tree);
    }

    // Lush low garden shrubs softening the clearing perimeter and apron edges
    const shrubCount = 26;
    const shrubGeo = new THREE.SphereGeometry(0.45, 10, 8);
    const shrubMat = new THREE.MeshStandardMaterial({
      color: '#292927',
      roughness: 0.88,
      metalness: 0.0,
    });
    const shrubs = new THREE.InstancedMesh(shrubGeo, shrubMat, shrubCount);
    for (let i = 0; i < shrubCount; i++) {
      const a = (i / shrubCount) * Math.PI * 2 + (rand() - 0.5) * 0.24;
      const r = i % 3 === 0 ? 2.85 + rand() * 0.6 : 4.2 + rand() * 3.8;
      let sx = Math.cos(a) * r;
      let sz = Math.sin(a) * r;
      // Keep the stepping-stone approach path wide open
      if (sz > 2.2 && Math.abs(sx - 0.85) < 1.55) {
        sx += sx >= 0.85 ? 1.8 : -1.8;
      }
      _dummy.position.set(sx, 0.14, sz);
      const scale = i % 3 === 0 ? 0.55 + rand() * 0.3 : 0.8 + rand() * 0.65;
      _dummy.scale.set(scale * 1.25, scale * 0.62, scale * 1.15);
      _dummy.rotation.set(0, rand() * Math.PI * 2, 0);
      _dummy.updateMatrix();
      shrubs.setMatrixAt(i, _dummy.matrix);
      _tempColor.setHSL(0.11, 0.04, 0.14 + rand() * 0.11);
      shrubs.setColorAt(i, _tempColor);
    }
    shrubs.instanceMatrix.needsUpdate = true;
    if (shrubs.instanceColor) shrubs.instanceColor.needsUpdate = true;
    shrubs.computeBoundingSphere();
    this.scene.add(shrubs);

    // Two low carved stone garden lanterns flanking the clearing path
    const lanternPositions = [
      [-2.35, 2.15],
      [2.55, 1.9],
    ];
    const stoneMat = new THREE.MeshStandardMaterial({
      color: '#6b675f',
      map: this.textures.stoneMap,
      roughness: 0.85,
    });
    const warmGlassMat = new THREE.MeshStandardMaterial({
      color: '#f5efe2',
      emissive: new THREE.Color('#ece5d5'),
      emissiveIntensity: 0.95,
      roughness: 0.22,
    });

    for (const [lx, lz] of lanternPositions) {
      const lantern = new THREE.Group();
      lantern.position.set(lx, 0, lz);
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.29, 0.16, 6), stoneMat);
      foot.position.y = 0.08;
      foot.castShadow = true;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.44, 6), stoneMat);
      post.position.y = 0.38;
      post.castShadow = true;
      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.22, 6), warmGlassMat);
      core.position.y = 0.71;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.22, 6), stoneMat);
      cap.position.y = 0.93;
      cap.castShadow = true;
      lantern.add(foot, post, core, cap);
      this.scene.add(lantern);
    }

    // Instanced mossy boulders around the clearing
    const rockCount = 22;
    const rockGeo = new THREE.DodecahedronGeometry(0.4, 1);
    const rockMat = new THREE.MeshStandardMaterial({
      color: '#4e4c47',
      roughness: 0.92,
      metalness: 0.02,
    });
    const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
    for (let i = 0; i < rockCount; i++) {
      const angle = (i / rockCount) * Math.PI * 2 + (rand() - 0.5) * 0.3;
      const radius = 3.2 + rand() * 5.8;
      const rx = Math.cos(angle) * radius;
      const rz = Math.sin(angle) * radius;
      if (rz > 2.2 && Math.abs(rx - 0.8) < 1.3) {
        _dummy.position.set(rx + 2.6, 0.06, rz);
      } else {
        _dummy.position.set(rx, 0.06, rz);
      }
      _dummy.rotation.set(rand() * 0.6, rand() * Math.PI * 2, rand() * 0.5);
      const sx = 0.6 + rand() * 1.05;
      _dummy.scale.set(sx, sx * (0.42 + rand() * 0.3), sx * (0.75 + rand() * 0.35));
      _dummy.updateMatrix();
      rocks.setMatrixAt(i, _dummy.matrix);
      _tempColor.setHSL(0.1, 0.04, 0.22 + rand() * 0.14);
      rocks.setColorAt(i, _tempColor);
    }
    rocks.instanceMatrix.needsUpdate = true;
    if (rocks.instanceColor) rocks.instanceColor.needsUpdate = true;
    rocks.computeBoundingSphere();
    this.scene.add(rocks);

    // Instanced angled grass blade tufts (soft fanning blades, not stiff vertical spikes)
    const grassCount = 260;
    const bladeGeo = new THREE.PlaneGeometry(0.09, 0.34, 1, 2);
    bladeGeo.translate(0, 0.17, 0);
    const bladeMat = new THREE.MeshStandardMaterial({
      color: '#34332f',
      roughness: 0.9,
      metalness: 0.0,
      side: THREE.DoubleSide,
    });
    const grassMesh = new THREE.InstancedMesh(bladeGeo, bladeMat, grassCount);
    for (let i = 0; i < grassCount; i++) {
      const a = rand() * Math.PI * 2;
      const r = 2.75 + Math.pow(rand(), 0.72) * 8.2;
      _dummy.position.set(Math.cos(a) * r, -0.02, Math.sin(a) * r);
      _dummy.rotation.set(0.28 + rand() * 0.35, rand() * Math.PI * 2, (rand() - 0.5) * 0.3);
      const s = 0.65 + rand() * 0.75;
      _dummy.scale.set(s, s * (0.7 + rand() * 0.55), s);
      _dummy.updateMatrix();
      grassMesh.setMatrixAt(i, _dummy.matrix);
      _tempColor.setHSL(0.11, 0.05, 0.16 + rand() * 0.12);
      grassMesh.setColorAt(i, _tempColor);
    }
    grassMesh.instanceMatrix.needsUpdate = true;
    if (grassMesh.instanceColor) grassMesh.instanceColor.needsUpdate = true;
    grassMesh.computeBoundingSphere();
    this.scene.add(grassMesh);

    // Delicate bone-ivory & ash wildflower buds nestled near the grass
    const flowerCount = 56;
    const flowerGeo = new THREE.SphereGeometry(0.042, 7, 6);
    const flowerMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.7,
      emissive: new THREE.Color('#282520'),
      emissiveIntensity: 0.25,
    });
    const flowers = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCount);
    for (let i = 0; i < flowerCount; i++) {
      const a = rand() * Math.PI * 2;
      const r = 2.85 + rand() * 4.8;
      _dummy.position.set(Math.cos(a) * r, 0.1 + rand() * 0.09, Math.sin(a) * r);
      _dummy.scale.set(1.2, 0.65, 1.2);
      _dummy.rotation.set(0, rand() * Math.PI, 0);
      _dummy.updateMatrix();
      flowers.setMatrixAt(i, _dummy.matrix);
      _tempColor.set(rand() > 0.42 ? '#ece5d5' : '#afa798');
      flowers.setColorAt(i, _tempColor);
    }
    flowers.instanceMatrix.needsUpdate = true;
    if (flowers.instanceColor) flowers.instanceColor.needsUpdate = true;
    flowers.computeBoundingSphere();
    this.scene.add(flowers);
  }

  private buildParticles(): void {
    const rand = seededRandom(8891);

    // Ambient floating bone-white fireflies/motes across the dark garden
    const count = 90;
    const positions = new Float32Array(count * 3);
    this.fireflyBase = new Float32Array(count * 3);
    this.fireflySeeds = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const a = rand() * Math.PI * 2;
      const r = 0.8 + rand() * 7.2;
      const x = Math.cos(a) * r;
      const y = 0.7 + rand() * 3.8;
      const z = Math.sin(a) * r;
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      this.fireflyBase[i * 3] = x;
      this.fireflyBase[i * 3 + 1] = y;
      this.fireflyBase[i * 3 + 2] = z;
      this.fireflySeeds[i] = rand() * Math.PI * 2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: '#f2ecde',
      size: 0.16,
      map: this.textures.glowSpriteMap,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.fireflies = new THREE.Points(geo, mat);
    this.scene.add(this.fireflies);

    // Rising stream of luminous bone-white motes pouring upward from the opening book
    const burstCount = 72;
    const burstPos = new Float32Array(burstCount * 3);
    this.burstSeeds = new Float32Array(burstCount * 3);
    for (let i = 0; i < burstCount; i++) {
      this.burstSeeds[i * 3] = (rand() - 0.5) * 0.9; // x offset
      this.burstSeeds[i * 3 + 1] = rand(); // vertical cycle offset
      this.burstSeeds[i * 3 + 2] = (rand() - 0.5) * 1.1; // z offset
    }
    const burstGeo = new THREE.BufferGeometry();
    burstGeo.setAttribute('position', new THREE.BufferAttribute(burstPos, 3));
    this.burstMat = new THREE.PointsMaterial({
      color: '#fffef8',
      size: 0.24,
      map: this.textures.glowSpriteMap,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.burstParticles = new THREE.Points(burstGeo, this.burstMat);
    this.scene.add(this.burstParticles);
  }

  private applyJourneyState(state: JourneyState, snap = false): void {
    // Smooth subtle pointer parallax during garden/overhead beats
    const parallaxFactor = (1 - THREE.MathUtils.smoothstep(state.progress, 0.55, 0.82)) * 0.28;
    _camPosTarget.set(
      state.cameraPos.x + this.smoothPointerX * parallaxFactor,
      state.cameraPos.y - this.smoothPointerY * parallaxFactor * 0.45,
      state.cameraPos.z
    );
    _camLookTarget.set(state.cameraTarget.x, state.cameraTarget.y, state.cameraTarget.z);

    if (snap) {
      this.camera.position.copy(_camPosTarget);
      _currentLook.copy(_camLookTarget);
      this.camera.fov = state.cameraFov;
      this.camera.updateProjectionMatrix();
    } else {
      this.camera.position.copy(_camPosTarget);
      _currentLook.copy(_camLookTarget);
      if (Math.abs(this.camera.fov - state.cameraFov) > 0.05) {
        this.camera.fov = state.cameraFov;
        this.camera.updateProjectionMatrix();
      }
    }
    this.camera.lookAt(_currentLook);

    // Book clasp unlatches smoothly, then cover rotates around left spine
    this.claspPivot.rotation.z = -state.claspOpen * 1.15;
    this.coverPivot.rotation.z = state.coverAngle;

    // Inner parchment leaves stay tucked beneath closed cover, then fan smoothly when opened
    const leafShow = state.coverAngle > 0.16 && state.pageFan > 0.01;
    for (let i = 0; i < this.fanningPages.length; i++) {
      const leaf = this.fanningPages[i];
      leaf.visible = leafShow;
      if (leafShow) {
        const fanFrac = (i + 1) / (this.fanningPages.length + 1);
        const lift = state.pageFan * fanFrac * (Math.PI * 0.82);
        leaf.scale.y = Math.min(1, state.pageFan * 1.4);
        leaf.rotation.z = lift + Math.sin(this.elapsed * 2.1 + i * 0.7) * 0.015 * state.pageFan;
      }
    }

    // Radiant light eruption inside the pages
    this.bookCoreLight.intensity = state.lightIntensity;
    this.bookGlowMat.opacity = Math.min(1, state.rayOpacity * 1.15);
    this.rayMat.uniforms.uOpacity.value = state.rayOpacity * 0.48;
    this.burstMat.opacity = Math.min(1, state.rayOpacity * 1.1);

    // Sky & horizon warm brightness lift as the book illuminates the garden
    const bFactor = THREE.MathUtils.clamp((state.skyBrightness - 1) / 0.38, 0, 1);
    _skyWorking.copy(_skyBase).lerp(_skyRadiant, bFactor * 0.72);
    this.scene.background = _skyWorking;
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.copy(_skyWorking);
      this.scene.fog.density = THREE.MathUtils.lerp(0.036, 0.022, bFactor);
    }
    const skyDome = this.scene.getObjectByName('skyDome') as THREE.Mesh | undefined;
    if (skyDome && skyDome.material instanceof THREE.ShaderMaterial) {
      skyDome.material.uniforms.uBright.value = state.skyBrightness;
    }

    // Tone mapping exposure climbs organically during peak radiance flood
    this.renderer.toneMappingExposure = 1.08 + state.whiteoutOpacity * 0.55;
  }

  private updateAmbientMotion(dt: number, state: JourneyState): void {
    if (this.paused || this.getReducedMotion()) return;
    this.elapsed += dt;

    // Gentle breeze in the garden tree canopies
    for (const c of this.treeCanopies) {
      c.group.rotation.z = c.baseRotZ + Math.sin(this.elapsed * 0.65 + c.phase) * 0.025;
      c.group.rotation.x = Math.cos(this.elapsed * 0.48 + c.phase) * 0.015;
    }

    // Drifting ambient golden fireflies
    const fPos = this.fireflies.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < this.fireflySeeds.length; i++) {
      const s = this.fireflySeeds[i];
      const bx = this.fireflyBase[i * 3];
      const by = this.fireflyBase[i * 3 + 1];
      const bz = this.fireflyBase[i * 3 + 2];
      fPos.setXYZ(
        i,
        bx + Math.sin(this.elapsed * 0.55 + s) * 0.35,
        by + Math.sin(this.elapsed * 0.8 + s * 1.4) * 0.28,
        bz + Math.cos(this.elapsed * 0.45 + s * 0.8) * 0.35
      );
    }
    fPos.needsUpdate = true;

    // Rising stream of golden light motes when book opens
    if (state.rayOpacity > 0.02) {
      const bPos = this.burstParticles.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < this.burstSeeds.length / 3; i++) {
        const sx = this.burstSeeds[i * 3];
        const offset = this.burstSeeds[i * 3 + 1];
        const sz = this.burstSeeds[i * 3 + 2];
        const cycle = (this.elapsed * 0.42 + offset) % 1;
        const spread = 1 + cycle * 2.2;
        bPos.setXYZ(
          i,
          sx * spread + Math.sin(this.elapsed * 1.8 + i) * 0.14,
          1.34 + cycle * 4.4,
          sz * spread + Math.cos(this.elapsed * 1.6 + i) * 0.14
        );
      }
      bPos.needsUpdate = true;
    }
  }

  private renderTick = (): void => {
    if (this.disposed || this.contextLost) return;

    const now = performance.now();
    const rawDt = Math.max(0.001, (now - this.lastTime) / 1000);
    const dt = Math.min(this.isSoftwareGl ? 0.18 : 0.05, rawDt);
    this.lastTime = now;

    const target = this.getTargetProgress();
    if (this.getReducedMotion()) {
      this.currentProgress = target;
      this.smoothPointerX = 0;
      this.smoothPointerY = 0;
    } else if (this.isSoftwareGl) {
      this.currentProgress = this.currentProgress + (target - this.currentProgress) * (1 - Math.exp(-10 * dt));
      this.smoothPointerX = computeDampedValue(this.smoothPointerX, this.pointerX, 5.5, dt);
      this.smoothPointerY = computeDampedValue(this.smoothPointerY, this.pointerY, 5.5, dt);
    } else {
      this.currentProgress = computeDampedValue(this.currentProgress, target, 7.2, dt);
      this.smoothPointerX = computeDampedValue(this.smoothPointerX, this.pointerX, 4.5, dt);
      this.smoothPointerY = computeDampedValue(this.smoothPointerY, this.pointerY, 4.5, dt);
    }

    const state = computeJourneyState(this.currentProgress, this.isMobile);
    this.updateAmbientMotion(dt, state);
    this.applyJourneyState(state, false);

    // Notify React only when discrete visual state shifts meaningfully
    const notifyKey = `${state.beat}|${state.isDarkHeader ? 1 : 0}|${Math.round(
      state.progress * 200
    )}`;
    if (notifyKey !== this.lastNotifiedKey) {
      this.lastNotifiedKey = notifyKey;
      this.callbacks?.onStateChange?.(state);
    }

    this.renderer.render(this.scene, this.camera);
    this.scheduleNextFrame();
  };

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      // Software-WebGL fence pacing so headless Chromium never starves UI/screenshots
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync && gl.getSyncParameter ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : null;
        if (sync && status === gl.UNSIGNALED) {
          this.isTimeoutFrame = true;
          this.frameId = window.setTimeout(poll, 8);
        } else {
          if (sync) gl.deleteSync(sync);
          this.isTimeoutFrame = true;
          this.frameId = window.setTimeout(this.renderTick, 85);
        }
      };
      this.isTimeoutFrame = true;
      this.frameId = window.setTimeout(poll, 8);
    } else {
      this.isTimeoutFrame = false;
      this.frameId = requestAnimationFrame(this.renderTick);
    }
  }

  private bindEvents(): void {
    const onResize = () => {
      if (this.disposed) return;
      this.isMobile = window.innerWidth < 768;
      const width = Math.max(1, this.container.clientWidth || window.innerWidth);
      const height = Math.max(1, this.container.clientHeight || window.innerHeight);
      this.camera.aspect = width / height;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(width, height, false);
      this.renderer.setPixelRatio(
        this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.5 : 2)
      );
    };

    const onPointerMove = (e: PointerEvent) => {
      this.pointerX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      this.pointerY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      this.contextLost = true;
    };

    const onContextRestored = () => {
      this.contextLost = false;
      this.lastTime = performance.now();
      this.scheduleNextFrame();
    };

    window.addEventListener('resize', onResize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    this.renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(onResize);
      this.resizeObserver.observe(this.container);
    }

    this.cleanupFns.push(() => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      this.renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      this.renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
    });
  }

  public dispose(): void {
    this.disposed = true;
    if (this.isTimeoutFrame) {
      window.clearTimeout(this.frameId);
    } else {
      cancelAnimationFrame(this.frameId);
    }
    this.resizeObserver?.disconnect();
    for (const fn of this.cleanupFns) fn();
    this.cleanupFns = [];

    if (this.scene) {
      this.scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Points || obj instanceof THREE.InstancedMesh) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material?.dispose();
          }
        }
      });
    }
    this.envTarget?.dispose();
    this.textures?.dispose();
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer.domElement.remove();
    }
  }
}
