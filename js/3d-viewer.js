/* ============================================================
   OBSIDIANA — 3D VIEWER (Babylon.js)
   Hero scene, placeholder geometry, auto-rotation,
   drag-to-rotate, scroll-to-zoom, cursor spotlight,
   WebXR / AR fallback
   ============================================================ */

(function () {
  'use strict';

  const heroCanvas = document.getElementById('hero-3d-canvas');
  if (!heroCanvas || typeof BABYLON === 'undefined') {
    // Babylon.js not loaded or canvas missing — show fallback
    showFallback();
    return;
  }

  /* ── ENGINE + SCENE ────────────────────────────────────── */
  const engine = new BABYLON.Engine(heroCanvas, true, {
    preserveDrawingBuffer: true,
    stencil: true,
    antialias: true,
  });

  const scene = new BABYLON.Scene(engine);
  scene.clearColor = new BABYLON.Color4(0, 0, 0, 0); // Transparent BG

  /* ── CAMERA ────────────────────────────────────────────── */
  // ArcRotateCamera: orbits around (0,0,0), drag to rotate, scroll to zoom
  const camera = new BABYLON.ArcRotateCamera(
    'cam',
    -Math.PI / 2,  // alpha (horizontal angle)
    Math.PI / 3.5, // beta  (vertical angle)
    5.5,           // radius (distance)
    BABYLON.Vector3.Zero(),
    scene
  );
  camera.lowerRadiusLimit  = 2.5;
  camera.upperRadiusLimit  = 10;
  camera.lowerBetaLimit    = 0.3;
  camera.upperBetaLimit    = Math.PI / 2;
  camera.attachControl(heroCanvas, true);
  camera.wheelPrecision    = 50; // Smooth scroll-to-zoom

  /* ── LIGHTING ──────────────────────────────────────────── */
  // Ambient hemisphere for base illumination
  const hemisphereLight = new BABYLON.HemisphericLight(
    'hemi',
    new BABYLON.Vector3(0, 1, 0),
    scene
  );
  hemisphereLight.intensity  = 0.4;
  hemisphereLight.groundColor = new BABYLON.Color3(0.05, 0.05, 0.08);
  hemisphereLight.diffuse     = new BABYLON.Color3(0.6, 0.5, 0.3); // Warm gold tint

  // Directional key light
  const keyLight = new BABYLON.DirectionalLight(
    'key',
    new BABYLON.Vector3(-1, -2, -1),
    scene
  );
  keyLight.intensity = 1.2;
  keyLight.diffuse   = new BABYLON.Color3(1, 0.95, 0.8);

  // Spotlight — cursor-driven (updated in mousemove handler)
  const spotlight = new BABYLON.SpotLight(
    'spot',
    new BABYLON.Vector3(0, 8, 0),
    new BABYLON.Vector3(0, -1, 0),
    Math.PI / 5,
    2,
    scene
  );
  spotlight.intensity = 2.5;
  spotlight.diffuse   = new BABYLON.Color3(0.95, 0.8, 0.35); // Gold spotlight

  /* ── HIDE LOADING INDICATOR ────────────────────────────── */
  function hideLoading() {
    const el = document.getElementById('hero-3d-loading');
    if (el) el.style.display = 'none';
  }
  // Safety: always hide after 1.5s even if something stalls
  setTimeout(hideLoading, 1500);

  /* ── LOAD OR PLACEHOLDER MESH ──────────────────────────── */
  async function loadModel() {
    const rootUrl = 'assets/models/';
    const filename = 'hero-chair.glb';

    try {
      const result = await BABYLON.SceneLoader.ImportMeshAsync(
        '', rootUrl, filename, scene
      );

      if (result && result.meshes && result.meshes.length > 0) {
        // Group all loaded meshes under a root transform node
        const modelRoot = new BABYLON.TransformNode('heroChairRoot', scene);
        
        let min = new BABYLON.Vector3(Number.MAX_VALUE, Number.MAX_VALUE, Number.MAX_VALUE);
        let max = new BABYLON.Vector3(-Number.MAX_VALUE, -Number.MAX_VALUE, -Number.MAX_VALUE);

        result.meshes.forEach(m => {
          if (!m.parent) {
            m.parent = modelRoot;
          }
          if (m.getBoundingInfo) {
            const b = m.getBoundingInfo().boundingBox;
            min = BABYLON.Vector3.Minimize(min, b.minimumWorld);
            max = BABYLON.Vector3.Maximize(max, b.maximumWorld);
          }
        });

        // Auto-scale model to fit viewer scene (~2.6 units)
        const size = max.subtract(min);
        const maxDim = Math.max(size.x, size.y, size.z);
        if (maxDim > 0) {
          const scale = 2.6 / maxDim;
          modelRoot.scaling = new BABYLON.Vector3(scale, scale, scale);
          const center = min.add(size.scale(0.5));
          modelRoot.position = new BABYLON.Vector3(
            -center.x * scale,
            -center.y * scale - 0.2,
            -center.z * scale
          );
        }
      }
    } catch (err) {
      console.warn('[Obsidiana 3D] Error loading GLB, falling back to procedural model:', err);
      buildPlaceholderFurniture();
    } finally {
      hideLoading();
    }
  }

  /**
   * Procedural luxury armchair: Sculptural obsidian velvet armchair with
   * brushed gold curved tubular frame, cylindrical bolster, and tapered brass legs.
   */
  function buildPlaceholderFurniture() {
    // Parent root for smooth rotation
    const root = new BABYLON.Mesh('chairRoot', scene);

    /* ── MATERIALS ─────────────────────────────────────────── */
    // Obsidian Velvet PBR Material
    const velvetMat = new BABYLON.PBRMaterial('velvetMat', scene);
    velvetMat.albedoColor     = new BABYLON.Color3(0.04, 0.04, 0.05);
    velvetMat.roughness       = 0.55;
    velvetMat.metallic        = 0.15;
    velvetMat.microSurface    = 0.8;
    velvetMat.useSheen        = true;
    velvetMat.sheen.isEnabled = true;
    velvetMat.sheen.intensity = 0.8;
    velvetMat.sheen.color     = new BABYLON.Color3(0.18, 0.16, 0.12);

    // Deep Obsidian Charcoal Cushion Material
    const cushionMat = new BABYLON.PBRMaterial('cushionMat', scene);
    cushionMat.albedoColor     = new BABYLON.Color3(0.06, 0.06, 0.07);
    cushionMat.roughness       = 0.65;
    cushionMat.metallic        = 0.05;
    cushionMat.useSheen        = true;
    cushionMat.sheen.isEnabled = true;
    cushionMat.sheen.intensity = 0.6;

    // Brushed Gold Brass PBR Material
    const goldMat = new BABYLON.PBRMaterial('goldMat', scene);
    goldMat.albedoColor     = new BABYLON.Color3(0.85, 0.68, 0.28);
    goldMat.roughness       = 0.22;
    goldMat.metallic        = 0.95;
    goldMat.microSurface    = 0.92;
    goldMat.reflectionColor = new BABYLON.Color3(0.95, 0.85, 0.5);

    /* ── GEOMETRY ──────────────────────────────────────────── */
    // 1. Thick luxury seat cushion (rounded cylinder)
    const seat = BABYLON.MeshBuilder.CreateCylinder('seat', {
      diameter: 2.2,
      height: 0.45,
      tessellation: 36
    }, scene);
    seat.position.y = 0.15;
    seat.material = cushionMat;

    // 2. Sculpted curved backrest (semi-tubular wrap)
    const backrest = BABYLON.MeshBuilder.CreateTorus('backrest', {
      diameter: 2.3,
      thickness: 0.55,
      tessellation: 36
    }, scene);
    backrest.position.set(0, 0.7, -0.3);
    backrest.rotation.x = Math.PI / 12;
    backrest.scaling.set(1, 0.85, 1);
    backrest.material = velvetMat;

    // 3. Central plush back pillow
    const pillow = BABYLON.MeshBuilder.CreateSphere('pillow', {
      diameterX: 1.6,
      diameterY: 0.9,
      diameterZ: 0.35,
      segments: 24
    }, scene);
    pillow.position.set(0, 0.75, -0.65);
    pillow.material = velvetMat;

    // 4. Circular Gold Base Ring (Architectural pedestal)
    const goldBaseRing = BABYLON.MeshBuilder.CreateTorus('goldBaseRing', {
      diameter: 2.0,
      thickness: 0.08,
      tessellation: 36
    }, scene);
    goldBaseRing.position.y = -0.1;
    goldBaseRing.material = goldMat;

    // 5. Angular Brass Legs (4x tapered tubular struts)
    const legCoords = [
      { x: -0.85, z: 0.7,  rotZ: -0.15, rotX: 0.15 },
      { x: 0.85,  z: 0.7,  rotZ: 0.15,  rotX: 0.15 },
      { x: -0.85, z: -0.7, rotZ: -0.15, rotX: -0.15 },
      { x: 0.85,  z: -0.7, rotZ: 0.15,  rotX: -0.15 }
    ];

    const legs = legCoords.map((coord, idx) => {
      const leg = BABYLON.MeshBuilder.CreateCylinder(`leg${idx}`, {
        diameterTop: 0.09,
        diameterBottom: 0.05,
        height: 0.8,
        tessellation: 16
      }, scene);
      leg.position.set(coord.x, -0.45, coord.z);
      leg.rotation.set(coord.rotX, 0, coord.rotZ);
      leg.material = goldMat;
      return leg;
    });

    // 6. Gold Accent Trim Band around the seat perimeter
    const goldTrim = BABYLON.MeshBuilder.CreateTorus('goldTrim', {
      diameter: 2.22,
      thickness: 0.05,
      tessellation: 36
    }, scene);
    goldTrim.position.y = 0.22;
    goldTrim.material = goldMat;

    // Attach all components to root
    [seat, backrest, pillow, goldBaseRing, goldTrim, ...legs].forEach(mesh => {
      mesh.parent = root;
    });

    root.position.y = -0.1;
    root.rotation.y = Math.PI / 6;
  }

  /* ── AUTO-ROTATION ─────────────────────────────────────── */
  let autoRotate   = true;
  let autoRotSpeed = 0.003;  // radians per frame

  scene.registerBeforeRender(() => {
    if (autoRotate) {
      camera.alpha += autoRotSpeed;
    }
  });

  // Pause auto-rotation on user interaction, resume after 4s
  heroCanvas.addEventListener('mousedown', () => { autoRotate = false; }, { passive: true });
  heroCanvas.addEventListener('mouseup',   () => {
    setTimeout(() => { autoRotate = true; }, 4000);
  }, { passive: true });

  /* ── CURSOR-DRIVEN SPOTLIGHT ───────────────────────────── */
  heroCanvas.addEventListener('mousemove', (e) => {
    const rect  = heroCanvas.getBoundingClientRect();
    const normX = (e.clientX - rect.left)  / rect.width  * 2 - 1;
    const normY = (e.clientY - rect.top)   / rect.height * 2 - 1;

    // Map cursor to spotlight position above scene
    spotlight.position.x = normX * 5;
    spotlight.position.z = normY * 3;
    spotlight.position.y = 8;
    spotlight.setDirectionToTarget(BABYLON.Vector3.Zero());
  }, { passive: true });

  /* ── WebXR / AR ────────────────────────────────────────── */
  const arBtn = document.getElementById('btn-ar');

  async function initWebXR() {
    try {
      const isARSupported = await BABYLON.WebXRSessionManager.IsSessionSupportedAsync('immersive-ar');
      if (!isARSupported) throw new Error('WebXR AR not supported');

      const xrHelper = await scene.createDefaultXRExperienceAsync({
        uiOptions: { sessionMode: 'immersive-ar' },
        optionalFeatures: true,
      });

      if (arBtn) {
        arBtn.addEventListener('click', async () => {
          await xrHelper.baseExperience.enterXRAsync('immersive-ar', 'local-floor');
        });
      }
    } catch (err) {
      // WebXR not supported — show 360° spin fallback
      console.info('[Obsidiana AR] WebXR not available — using fallback rotation.');
      if (arBtn) {
        arBtn.addEventListener('click', () => {
          // Increase spin speed for 4 seconds (360° effect)
          autoRotate   = true;
          autoRotSpeed = 0.05;
          setTimeout(() => { autoRotSpeed = 0.003; }, 4000);
          arBtn.textContent = '360° Exploring...';
          setTimeout(() => { arBtn.textContent = 'Explore in AR'; }, 4500);
        });
      }
    }
  }

  /* ── RENDER LOOP ───────────────────────────────────────── */
  engine.runRenderLoop(() => { scene.render(); });
  window.addEventListener('resize', () => { engine.resize(); }, { passive: true });

  /* ── FALLBACK (no Babylon.js) ──────────────────────────── */
  function showFallback() {
    const fallback = document.getElementById('hero-3d-fallback');
    if (fallback) fallback.style.display = 'flex';
    if (heroCanvas) heroCanvas.style.display = 'none';
  }

  /* ── KICK OFF ──────────────────────────────────────────── */
  loadModel().then(() => initWebXR());

})();
