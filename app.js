/**
 * app.js
 * ============================================================
 * Main Three.js application.
 * Initialises the renderer, scene, camera, lighting, and
 * OrbitControls. Wires raycasting for body-part selection.
 *
 * Depends on: THREE (global), BodyModel, UIController
 * ============================================================
 */

class App {

  constructor() {
    // Canvas & container
    this.canvas    = document.getElementById('threeCanvas');
    this.container = document.getElementById('canvasWrap');

    // Three.js core objects
    this.renderer  = null;
    this.scene     = null;
    this.camera    = null;
    this.controls  = null;

    // Model
    this.bodyModel     = null;
    this.currentGender = 'male';

    // Interaction state
    this.raycaster   = new THREE.Raycaster();
    this.mouse       = new THREE.Vector2();
    this.hoveredMesh = null;
    this._hintHidden = false;

    // Visual extras
    this._gridLines  = null;

    this._init();
    this._setupLights();
    this._addFloorGrid();
    this._buildBody('male');
    this._bindEvents();
    this._animate();
  }

  // ── Initialisation ─────────────────────────────────────

  _init() {
    const W = this.container.clientWidth;
    const H = this.container.clientHeight;

    /* Renderer */
    this.renderer = new THREE.WebGLRenderer({
      canvas:    this.canvas,
      antialias: true,
      alpha:     true,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(W, H);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type    = THREE.PCFSoftShadowMap;
    this.renderer.outputEncoding    = THREE.sRGBEncoding;
    this.renderer.toneMapping       = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.2;

    /* Scene */
    this.scene = new THREE.Scene();
    // No scene background — CSS handles it; THREE renders onto transparent canvas

    /* Camera */
    this.camera = new THREE.PerspectiveCamera(42, W / H, 0.05, 200);
    this.camera.position.set(0, 0.8, 4.8);

    /* Orbit Controls */
    this.controls = new THREE.OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping  = true;
    this.controls.dampingFactor  = 0.08;
    this.controls.minDistance    = 1.8;
    this.controls.maxDistance    = 9;
    this.controls.target.set(0, 0.6, 0);
    this.controls.update();
  }

  // ── Lights ─────────────────────────────────────────────

  _setupLights() {
    /* Ambient — fills shadows softly */
    const ambient = new THREE.AmbientLight(0xffffff, 0.38);
    this.scene.add(ambient);

    /* Main key light — top-right */
    const key = new THREE.DirectionalLight(0xffffff, 0.85);
    key.position.set(2, 5, 3);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 0.5;
    key.shadow.camera.far  = 20;
    key.shadow.camera.left = key.shadow.camera.bottom = -3;
    key.shadow.camera.right = key.shadow.camera.top   =  3;
    this.scene.add(key);

    /* Fill light — left side, cool blue */
    const fill = new THREE.DirectionalLight(0x88aaff, 0.35);
    fill.position.set(-3, 1, -2);
    this.scene.add(fill);

    /* Rim / back light — cyan tint */
    const rim = new THREE.DirectionalLight(0x00c8ff, 0.25);
    rim.position.set(0, -2, -4);
    this.scene.add(rim);

    /* Subtle bottom fill */
    const bottom = new THREE.DirectionalLight(0x334466, 0.20);
    bottom.position.set(0, -4, 2);
    this.scene.add(bottom);
  }

  // ── Floor Grid ─────────────────────────────────────────

  _addFloorGrid() {
    /* Semi-transparent grid lines at foot level */
    const grid = new THREE.GridHelper(5, 12, 0x1a3a5a, 0x0f2233);
    grid.position.y = -0.85;
    grid.material.transparent = true;
    grid.material.opacity = 0.55;
    this.scene.add(grid);
    this._gridLines = grid;

    /* Glowing floor circle */
    const circleGeo = new THREE.CircleGeometry(0.6, 40);
    const circleMat = new THREE.MeshBasicMaterial({
      color: 0x00c8ff, transparent: true, opacity: 0.06, side: THREE.DoubleSide
    });
    const circle = new THREE.Mesh(circleGeo, circleMat);
    circle.rotation.x = -Math.PI / 2;
    circle.position.y = -0.848;
    this.scene.add(circle);

    /* Ring outline */
    const ringGeo = new THREE.RingGeometry(0.58, 0.62, 48);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x00c8ff, transparent: true, opacity: 0.25, side: THREE.DoubleSide
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -0.847;
    this.scene.add(ring);
  }

  // ── Body Model ─────────────────────────────────────────

  _buildBody(gender) {
    if (this.bodyModel) this.bodyModel.dispose();
    this.bodyModel     = new BodyModel(this.scene, gender);
    this.currentGender = gender;
  }

  // ── Event Listeners ────────────────────────────────────

  _bindEvents() {
    window.addEventListener('resize', () => this._onResize());
    this.canvas.addEventListener('click',     e => this._onClick(e));
    this.canvas.addEventListener('mousemove', e => this._onMouseMove(e));
  }

  _ndc(event) {
    const rect = this.canvas.getBoundingClientRect();
    this.mouse.x =  ((event.clientX - rect.left) / rect.width)  * 2 - 1;
    this.mouse.y = -((event.clientY - rect.top)  / rect.height) * 2 + 1;
  }

  _getHits() {
    this.raycaster.setFromCamera(this.mouse, this.camera);
    return this.raycaster.intersectObjects(this.bodyModel.getMeshes());
  }

  _onClick(e) {
    this._ndc(e);
    const hits = this._getHits();

    if (hits.length > 0) {
      const mesh = hits[0].object;
      this.bodyModel.selectPart(mesh);

      if (window.uiCtrl) window.uiCtrl.onPartSelected(mesh.name);

      // Hide canvas hint on first interaction
      if (!this._hintHidden) {
        document.getElementById('canvasHint').classList.add('hidden');
        this._hintHidden = true;
      }
    } else {
      // Click on empty space: deselect
      this.bodyModel.selectPart(null);
      if (window.uiCtrl) window.uiCtrl.onPartDeselected();
    }
  }

  _onMouseMove(e) {
    this._ndc(e);
    const hits = this._getHits();

    if (hits.length > 0) {
      const mesh = hits[0].object;
      if (mesh !== this.hoveredMesh) {
        this.hoveredMesh = mesh;
        this.bodyModel.hoverPart(mesh);
      }
      this.canvas.style.cursor = 'pointer';
    } else {
      if (this.hoveredMesh) {
        this.bodyModel.hoverPart(null);
        this.hoveredMesh = null;
      }
      this.canvas.style.cursor = 'default';
    }
  }

  _onResize() {
    const W = this.container.clientWidth;
    const H = this.container.clientHeight;
    this.camera.aspect = W / H;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(W, H);
  }

  // ── Render Loop ────────────────────────────────────────

  _animate() {
    requestAnimationFrame(() => this._animate());
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  // ── Public API ─────────────────────────────────────────

  /** Switch body model gender */
  switchGender(gender) {
    this._buildBody(gender);
    if (window.uiCtrl) window.uiCtrl.onPartDeselected();
    // Re-apply heatmaps from recorded symptoms
    if (window.uiCtrl) {
      window.uiCtrl.symptoms.forEach(s => {
        this.bodyModel.updateHeatmap(s.bodyPart, s.severity);
      });
    }
  }

  /** Full application reset */
  reset() {
    this._buildBody(this.currentGender);
    this._hintHidden = false;
    document.getElementById('canvasHint').classList.remove('hidden');
    if (window.uiCtrl) window.uiCtrl.reset();
  }
}

// ── Bootstrap ───────────────────────────────────────────────
window.addEventListener('load', () => {
  // Small delay ensures CSS layout is stable before reading dimensions
  setTimeout(() => {
    const app        = new App();
    window.uiCtrl    = new UIController(app);
    window.app       = app;
  }, 80);
});
