// public/js/three-corner.js
// =====================================================================
// Renders a small floating 3D shape inside any element with
//   <div data-corner-3d="<shape>"></div>
//
// Supported shapes: 'sphere', 'box', 'torus', 'knot', 'octa', 'cone'
// Colors are picked from the Y2K palette in rotation.
//
// Used as a small accent on inside pages (signup, login, dashboard etc.)
// without committing to a full hero scene.
// =====================================================================

(function () {
  const PALETTE = [
    { c: 0x7c3aed, e: 0xa855f7 }, // violet
    { c: 0xff2d92, e: 0xff7ac6 }, // pink
    { c: 0xc4f53b, e: 0xc4f53b }, // lime
    { c: 0x5af2ff, e: 0x5af2ff }, // cyan
  ];

  function makeGeom(shape) {
    switch (shape) {
      case 'box':    return new THREE.BoxGeometry(1, 1, 1);
      case 'torus':  return new THREE.TorusGeometry(0.6, 0.2, 16, 48);
      case 'knot':   return new THREE.TorusKnotGeometry(0.5, 0.15, 100, 16);
      case 'octa':   return new THREE.OctahedronGeometry(0.8, 0);
      case 'cone':   return new THREE.ConeGeometry(0.6, 1.0, 6);
      case 'sphere':
      default:       return new THREE.SphereGeometry(0.7, 32, 32);
    }
  }

  function init() {
    if (!window.THREE) return;
    const mounts = document.querySelectorAll('[data-corner-3d]');
    if (mounts.length === 0) return;

    mounts.forEach((mount, idx) => mountScene(mount, idx));
  }

  function mountScene(mount, idx) {
    const shape = mount.dataset.corner3d || 'sphere';
    const palette = PALETTE[idx % PALETTE.length];

    const w = mount.clientWidth;
    const h = mount.clientHeight;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
    camera.position.z = 4;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    mount.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.5));
    const lp = new THREE.PointLight(0xff2d92, 1.8, 15); lp.position.set(3, 3, 3); scene.add(lp);
    const lc = new THREE.PointLight(0x5af2ff, 1.2, 15); lc.position.set(-3, -2, 2); scene.add(lc);

    const mesh = new THREE.Mesh(
      makeGeom(shape),
      new THREE.MeshStandardMaterial({
        color: palette.c,
        emissive: palette.e,
        emissiveIntensity: 0.4,
        roughness: 0.25,
        metalness: 0.7,
      })
    );
    scene.add(mesh);

    // Mouse parallax inside this small canvas
    let mx = 0, my = 0;
    mount.addEventListener('mousemove', (e) => {
      const r = mount.getBoundingClientRect();
      mx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      my = -((e.clientY - r.top) / r.height - 0.5) * 2;
    });
    mount.addEventListener('mouseleave', () => { mx = 0; my = 0; });

    function onResize() {
      const W = mount.clientWidth;
      const H = mount.clientHeight;
      renderer.setSize(W, H);
      camera.aspect = W / H;
      camera.updateProjectionMatrix();
    }
    window.addEventListener('resize', onResize);
    if (window.ResizeObserver) new ResizeObserver(onResize).observe(mount);

    let running = true;
    const io = new IntersectionObserver(([e]) => {
      running = e.isIntersecting;
      if (running) requestAnimationFrame(animate);
    }, { threshold: 0 });
    io.observe(mount);

    let time = 0;
    function animate() {
      if (!running) return;
      time += 0.01;
      mesh.rotation.x += 0.005;
      mesh.rotation.y += 0.008;
      mesh.position.y = Math.sin(time * 0.7) * 0.15;

      // Tilt the camera slightly toward the mouse
      camera.position.x += (mx * 0.6 - camera.position.x) * 0.05;
      camera.position.y += (my * 0.4 - camera.position.y) * 0.05;
      camera.lookAt(0, 0, 0);

      renderer.render(scene, camera);
      requestAnimationFrame(animate);
    }
    requestAnimationFrame(animate);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
