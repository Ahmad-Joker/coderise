// public/js/three-scroll-journey.js
// =====================================================================
// A fixed-position canvas behind the page content. A single 3D shape
// travels diagonally across the screen as the user scrolls down,
// cross-fading between four forms along the way.
//
// Visible only on tablet/desktop. On mobile it does nothing (perf).
// =====================================================================

(function () {
  function init() {
    if (window.innerWidth < 900) return;            // skip on small screens
    if (!window.THREE) {
      console.error('[scroll-journey] THREE is not defined');
      return;
    }
    console.log('[scroll-journey] starting…');

  // ---------- Mount: a fixed full-viewport canvas behind everything ----------
  const mount = document.createElement('div');
  mount.id = 'scroll-journey';
  mount.style.cssText = `
    position: fixed; inset: 0;
    pointer-events: none;
    z-index: 1;
  `;
  document.body.appendChild(mount);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.z = 5;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  mount.appendChild(renderer.domElement);

  // ---------- Lighting ----------
  scene.add(new THREE.AmbientLight(0xffffff, 0.4));
  const l1 = new THREE.PointLight(0xff2d92, 1.5, 20);
  l1.position.set(5, 5, 5);
  scene.add(l1);
  const l2 = new THREE.PointLight(0xc4f53b, 1.2, 20);
  l2.position.set(-5, -5, 5);
  scene.add(l2);
  const l3 = new THREE.PointLight(0x5af2ff, 1, 20);
  l3.position.set(0, 0, 8);
  scene.add(l3);

  // ---------- The four forms ----------
  // Each is a separate mesh added to the same group. We cross-fade their
  // opacity and scale as scroll progress advances.
  const group = new THREE.Group();
  scene.add(group);

  function makeForm(geometry, color, emissive) {
    const mat = new THREE.MeshStandardMaterial({
      color, emissive, emissiveIntensity: 0.6,
      roughness: 0.2, metalness: 0.8,
      transparent: true, opacity: 0,
    });
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.scale.setScalar(0.001);
    group.add(mesh);
    return mesh;
  }

  const forms = [
    makeForm(new THREE.IcosahedronGeometry(1, 1),         0xc4f53b, 0xc4f53b), // form 0: lime icosa
    makeForm(new THREE.TorusKnotGeometry(0.7, 0.25, 100, 16), 0xff2d92, 0xff2d92), // form 1: pink knot
    makeForm(new THREE.OctahedronGeometry(1, 0),          0x5af2ff, 0x5af2ff),  // form 2: cyan octa
    makeForm(new THREE.SphereGeometry(1, 32, 32),         0x7c3aed, 0xa855f7),  // form 3: violet sphere
  ];

  // ---------- Resize ----------
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // ---------- Scroll-driven animation ----------
  // We sample scrollY relative to the entire scrollable height of the page.
  // p goes from 0 (top of page) to 1 (bottom of page).
  let p = 0;          // raw scroll progress
  let smoothP = 0;    // eased progress that we actually render

  function updateP() {
    const h = document.documentElement.scrollHeight - window.innerHeight;
    p = h > 0 ? Math.max(0, Math.min(1, window.scrollY / h)) : 0;
  }
  window.addEventListener('scroll', updateP, { passive: true });
  updateP();

  let time = 0;
  function animate() {
    time += 0.01;

    // Smooth p with a lerp for buttery scroll-tracking
    smoothP += (p - smoothP) * 0.08;

    // ---- Position: diagonal travel left → right with arc ----
    // We work in normalized -1..1 space then translate to world units.
    // Start far left & low, finish far right & high, peak in the middle.
    const x = -3.5 + smoothP * 7;                               // x from -3.5 to +3.5
    const y = Math.sin(smoothP * Math.PI) * 1.5 - 0.8;          // arc up then back down
    const z = -1 + Math.sin(smoothP * Math.PI * 2) * 0.5;       // small in/out wiggle on z

    group.position.set(x, y, z);
    group.rotation.z = smoothP * Math.PI * 2;                   // full spin across journey
    group.rotation.y = time * 0.4;                              // constant slow Y rotation

    // ---- Cross-fade between forms ----
    // Map p=0..1 to segment=0..4. Each form is most visible at its index.
    const segment = smoothP * 4;
    forms.forEach((mesh, i) => {
      const distance = Math.abs(segment - i);
      const visibility = Math.max(0, 1 - distance);             // 0..1
      mesh.material.opacity = visibility;
      mesh.scale.setScalar(0.001 + visibility * 1.4);
    });

    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);
  } // end init()

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
