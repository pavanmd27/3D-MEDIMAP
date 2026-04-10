/**
 * bodyModel.js
 * ============================================================
 * Constructs a stylized geometric human body from Three.js
 * primitives (spheres, cylinders, boxes).
 *
 * Male vs Female differences:
 *  - Male:   wider shoulders, narrower hips, slightly taller
 *  - Female: narrower shoulders, wider hips, slightly shorter
 *
 * Each body part is a named Mesh, enabling raycasting.
 * ============================================================
 */

class BodyModel {

  /**
   * @param {THREE.Scene} scene - The Three.js scene to add the body to
   * @param {string} gender - 'male' | 'female'
   */
  constructor(scene, gender = 'male') {
    this.scene    = scene;
    this.gender   = gender;
    this.group    = new THREE.Group();
    this.parts    = [];          // Array of { mesh, name, baseMat }
    this.heatmap  = {};          // name → THREE.Color (symptom color)
    this.selected = null;        // Currently selected mesh

    this._build();
    scene.add(this.group);
  }

  // ── Body Color Scheme ──────────────────────────────────
  get baseColor()   { return this.gender === 'male' ? 0x5b8fa8 : 0x8b7fb8; }
  get bodyRoughness(){ return 0.7; }
  get bodyMetal()   { return 0.05; }

  // ── Helpers ────────────────────────────────────────────
  _mat() {
    return new THREE.MeshStandardMaterial({
      color:     this.baseColor,
      roughness: this.bodyRoughness,
      metalness: this.bodyMetal,
      flatShading: false,
    });
  }

  _add(geometry, name, x, y, z, rotX = 0, rotZ = 0) {
    const mat  = this._mat();
    const mesh = new THREE.Mesh(geometry, mat);

    mesh.name = name;
    mesh.position.set(x, y, z);
    if (rotX !== 0) mesh.rotation.x = rotX;
    if (rotZ !== 0) mesh.rotation.z = rotZ;
    mesh.castShadow    = true;
    mesh.receiveShadow = true;

    this.group.add(mesh);
    this.parts.push({ mesh, name, baseMat: mat });
    return mesh;
  }

  // ── Build Model ────────────────────────────────────────
  _build() {
    const male = this.gender === 'male';

    // Body proportion constants
    const sw  = male ? 0.80 : 0.65;  // shoulder width (half, each side)
    const hw  = male ? 0.58 : 0.70;  // hip width (half, each side)
    const tw  = male ? 0.38 : 0.30;  // torso depth (Z)
    const scl = male ? 1.00 : 0.95;  // overall scale

    // apply gender scale to group
    this.group.scale.set(scl, scl, scl);

    /* ── HEAD ── */
    const headGeo = new THREE.SphereGeometry(0.27, 20, 20);
    this._add(headGeo, 'Head', 0, 1.85, 0);

    /* ── NECK ── */
    const neckGeo = new THREE.CylinderGeometry(0.10, 0.12, 0.24, 14);
    this._add(neckGeo, 'Neck', 0, 1.57, 0);

    /* ── CHEST ── */
    const chestW = male ? 0.80 : 0.66;
    const chestH = male ? 0.52 : 0.50;
    const chestGeo = new THREE.BoxGeometry(chestW, chestH, tw);
    this._add(chestGeo, 'Chest', 0, 1.20, 0);

    /* ── ABDOMEN ── */
    const abdW = male ? 0.68 : 0.58;
    const abdGeo = new THREE.BoxGeometry(abdW, 0.36, tw * 0.92);
    this._add(abdGeo, 'Abdomen', 0, 0.80, 0);

    /* ── PELVIS ── */
    const pelW = male ? 0.62 : 0.74;
    const pelGeo = new THREE.BoxGeometry(pelW, 0.30, tw * 0.90);
    this._add(pelGeo, 'Pelvis', 0, 0.49, 0);

    /* ── SHOULDERS ── */
    const shX   = (chestW / 2) + 0.07;
    const shY   = 1.33;
    const shGeo = new THREE.SphereGeometry(0.15, 14, 14);
    this._add(shGeo.clone(), 'Left Shoulder',  -shX, shY, 0);
    this._add(shGeo.clone(), 'Right Shoulder',  shX, shY, 0);

    /* ── UPPER ARMS ── */
    // Tilted slightly outward
    const uaX   = shX + 0.10;
    const uaY   = 1.00;
    const uaGeo = new THREE.CylinderGeometry(0.090, 0.082, 0.46, 12);
    const tiltZ = 0.18; // radians tilt
    this._add(uaGeo.clone(), 'Left Upper Arm',  -uaX, uaY, 0,  0, -tiltZ);
    this._add(uaGeo.clone(), 'Right Upper Arm',  uaX, uaY, 0,  0,  tiltZ);

    /* ── ELBOWS ── */
    const elX   = uaX + 0.04;
    const elY   = 0.69;
    const elGeo = new THREE.SphereGeometry(0.09, 12, 12);
    this._add(elGeo.clone(), 'Left Elbow',  -elX, elY, 0);
    this._add(elGeo.clone(), 'Right Elbow',  elX, elY, 0);

    /* ── FOREARMS ── */
    const faX   = elX + 0.04;
    const faY   = 0.43;
    const faGeo = new THREE.CylinderGeometry(0.072, 0.065, 0.40, 12);
    this._add(faGeo.clone(), 'Left Forearm',  -faX, faY, 0,  0, -tiltZ * 0.6);
    this._add(faGeo.clone(), 'Right Forearm',  faX, faY, 0,  0,  tiltZ * 0.6);

    /* ── HANDS ── */
    const hX   = faX + 0.02;
    const hY   = 0.16;
    const hGeo = new THREE.BoxGeometry(0.12, 0.19, 0.06);
    this._add(hGeo.clone(), 'Left Hand',  -hX, hY, 0);
    this._add(hGeo.clone(), 'Right Hand',  hX, hY, 0);

    /* ── UPPER LEGS (Thighs) ── */
    const tX   = hw * 0.42;
    const tY   = 0.12;
    const tGeo = new THREE.CylinderGeometry(0.130, 0.110, 0.50, 12);
    this._add(tGeo.clone(), 'Left Thigh',  -tX, tY, 0);
    this._add(tGeo.clone(), 'Right Thigh',  tX, tY, 0);

    /* ── KNEES ── */
    const kY   = -0.15;
    const kGeo = new THREE.SphereGeometry(0.10, 12, 12);
    this._add(kGeo.clone(), 'Left Knee',  -tX, kY, 0);
    this._add(kGeo.clone(), 'Right Knee',  tX, kY, 0);

    /* ── LOWER LEGS (Shins) ── */
    const sY   = -0.42;
    const sGeo = new THREE.CylinderGeometry(0.092, 0.080, 0.48, 12);
    this._add(sGeo.clone(), 'Left Shin',  -tX, sY, 0);
    this._add(sGeo.clone(), 'Right Shin',  tX, sY, 0);

    /* ── FEET ── */
    const fY   = -0.73;
    const fGeo = new THREE.BoxGeometry(0.165, 0.10, 0.32);
    this._add(fGeo.clone(), 'Left Foot',  -tX, fY, 0.05);
    this._add(fGeo.clone(), 'Right Foot',  tX, fY, 0.05);
  }

  // ── Public API ─────────────────────────────────────────

  /** Returns all meshes for raycasting */
  getMeshes() {
    return this.parts.map(p => p.mesh);
  }

  /** Find a part record by mesh or name */
  _find(meshOrName) {
    if (typeof meshOrName === 'string')
      return this.parts.find(p => p.name === meshOrName);
    return this.parts.find(p => p.mesh === meshOrName);
  }

  /** Apply the correct color to a part (considering heatmap / selected state) */
  _applyColor(part) {
    if (!part) return;
    const { mesh, name, baseMat } = part;

    if (mesh === this.selected) {
      // Selected: bright cyan
      baseMat.color.setHex(0x00c8ff);
      baseMat.emissive.setHex(0x004466);
      baseMat.emissiveIntensity = 0.55;
    } else if (this.heatmap[name]) {
      // Has symptom heatmap color
      baseMat.color.set(this.heatmap[name]);
      baseMat.emissive.setHex(0x111111);
      baseMat.emissiveIntensity = 0.15;
    } else {
      // Default body color
      baseMat.color.setHex(this.baseColor);
      baseMat.emissive.setHex(0x000000);
      baseMat.emissiveIntensity = 0;
    }
  }

  /**
   * Select a body part (by mesh or null to deselect all).
   * Returns the previously selected part name.
   */
  selectPart(mesh) {
    const prev = this.selected;
    this.selected = mesh;

    // Re-color the previous selection
    if (prev) this._applyColor(this._find(prev));

    // Color the new selection
    if (mesh) this._applyColor(this._find(mesh));

    return prev ? prev.name : null;
  }

  /**
   * Apply hover highlight to a mesh (without changing selection).
   */
  hoverPart(mesh) {
    this.parts.forEach(part => {
      if (part.mesh === this.selected) return; // Don't override selection
      if (part.mesh === mesh) {
        part.baseMat.color.setHex(0x99ddff);
        part.baseMat.emissive.setHex(0x112233);
        part.baseMat.emissiveIntensity = 0.3;
      } else {
        this._applyColor(part); // restore correct color
      }
    });
  }

  /**
   * Update the heatmap color for a named body part based on severity.
   * @param {string} partName
   * @param {string} severity - 'mild' | 'moderate' | 'severe'
   */
  updateHeatmap(partName, severity) {
    const HEAT_COLORS = {
      mild:     0xffd740,  // yellow
      moderate: 0xff9100,  // orange
      severe:   0xff1744,  // red
    };
    const color = HEAT_COLORS[severity.toLowerCase()] || 0xffd740;
    this.heatmap[partName] = color;

    const part = this._find(partName);
    if (part && part.mesh !== this.selected) {
      this._applyColor(part);
    }
  }

  /**
   * Remove heatmap color from a body part (returns to base color).
   */
  removeHeatmap(partName) {
    delete this.heatmap[partName];
    const part = this._find(partName);
    if (part) this._applyColor(part);
  }

  /** Clear all heatmap colors */
  clearHeatmap() {
    this.heatmap = {};
    this.parts.forEach(p => this._applyColor(p));
  }

  /** Clean up scene objects and dispose GPU resources */
  dispose() {
    this.scene.remove(this.group);
    this.parts.forEach(({ mesh }) => {
      mesh.geometry.dispose();
      mesh.material.dispose();
    });
    this.parts = [];
  }
}
