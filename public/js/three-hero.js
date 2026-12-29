// public/js/three-hero.js
// =====================================================================
// Full-screen Three.js hero scene.
// What's in it:
//   - A central glassy icosahedron with subtle vertex distortion
//   - 6 floating geometric primitives (cube, torus, sphere, knot, octahedron, cone)
//   - 3 colored point lights (pink, cyan, lime) for the Y2K vibe
//   - Sparkle particles for depth
//   - Mouse parallax — camera drifts toward the cursor
//   - Scroll reactivity — objects spread apart and the orb scales/rotates
//
// Pure vanilla. Three.js is loaded via <script> in index.html.
// =====================================================================

(function () {
  function init() {
    const mount = document.getElementById('hero-3d');
    if (!mount) {
      console.warn('[three-hero] #hero-3d not found, skipping');
      return;
    }
    if (!window.THREE) {
      console.error('[three-hero] THREE is not defined — Three.js failed to load');
      return;
    }
    console.log('[three-hero] starting…');

  // ---------- Scene setup ----------
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(
    50,                                           // field of view
    mount.clientWidth / mount.clientHeight,        // aspect ratio
    0.1, 100                                       // near + far clipping
  );
  camera.position.set(0, 0, 6);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(mount.clientWidth, mount.clientHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  mount.appendChild(renderer.domElement);

  // ---------- Lights ----------
  // Ambient is the dim base light that hits everything equally.
  scene.add(new THREE.AmbientLight(0xffffff, 0.4));

  // Three coloured point lights for the Y2K rim glow.
  const pinkLight = new THREE.PointLight(0xff2d92, 2.5, 20);
  pinkLight.position.set(5, 5, 5);
  scene.add(pinkLight);

  const cyanLight = new THREE.PointLight(0x5af2ff, 2, 20);
  cyanLight.position.set(-5, -3, 4);
  scene.add(cyanLight);

  const limeLight = new THREE.PointLight(0xc4f53b, 1.5, 20);
  limeLight.position.set(0, 5, -5);
  scene.add(limeLight);

  // ---------- Central orb ----------
  // Icosahedron with subdivision for smoother surface, then subtly
  // distort the vertices once at construction time so it doesn't look
  // like a perfect math primitive.
  const orbGeom = new THREE.IcosahedronGeometry(1.6, 4);
  const positions = orbGeom.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    const y = positions.getY(i);
    const z = positions.getZ(i);
    // simple noise — push vertex along its own direction by a sin wave
    const noise = Math.sin(x * 3) * Math.cos(y * 3) * Math.sin(z * 3) * 0.15;
    positions.setXYZ(i, x + x * noise, y + y * noise, z + z * noise);
  }
  orbGeom.computeVertexNormals();

  const orbMat = new THREE.MeshPhongMaterial({
    color: 0x7c3aed,             // base violet
    emissive: 0xff2d92,           // glows pink in the dark areas
    emissiveIntensity: 0.4,
    shininess: 80,
    flatShading: false,
  });
  const orb = new THREE.Mesh(orbGeom, orbMat);
  scene.add(orb);

  // ---------- Floating primitives ----------
  // Each primitive has a base position, geometry, color, and small drift offsets.
  // We track them in an array so the animation loop can update them all at once.
  const primitives = [];

  function makePrimitive(geometry, color, emissive, position, scale = 1) {
    const mat = new THREE.MeshStandardMaterial({
      color,
      emissive,
      emissiveIntensity: 0.5,
      roughness: 0.25,
      metalness: 0.7,
    });
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.position.set(...position);
    mesh.scale.setScalar(scale);
    mesh.userData = {
      basePos: [...position],
      // randomise the float speed/phase so they don't move in lockstep
      floatPhase: Math.random() * Math.PI * 2,
      floatSpeed: 0.4 + Math.random() * 0.4,
      rotSpeed: { x: 0.003 + Math.random() * 0.005, y: 0.002 + Math.random() * 0.004 },
      // when scrolling, each primitive drifts a different direction
      scrollDrift: [
        (Math.random() - 0.5) * 1.2,
        (Math.random() - 0.5) * 1.0,
        (Math.random() - 0.5) * 0.6,
      ],
    };
    scene.add(mesh);
    primitives.push(mesh);
  }

  makePrimitive(new THREE.TorusKnotGeometry(0.4, 0.14, 100, 16), 0xc4f53b, 0xc4f53b, [-4, 1.5, -1]);
  makePrimitive(new THREE.TorusGeometry(0.5, 0.18, 16, 48), 0xff2d92, 0xff2d92, [4, 0.8, -0.5]);
  makePrimitive(new THREE.OctahedronGeometry(0.7, 0), 0x5af2ff, 0x5af2ff, [3, -2.2, 0.5]);
  makePrimitive(new THREE.BoxGeometry(1, 1, 1), 0xa855f7, 0x7c3aed, [-3.5, -1.8, 0.3]);
  makePrimitive(new THREE.SphereGeometry(0.5, 32, 32), 0xff7ac6, 0xff2d92, [-2, 2.8, 0.5], 0.7);
  makePrimitive(new THREE.ConeGeometry(0.5, 0.9, 6), 0xc4f53b, 0xc4f53b, [2.5, 2.5, 0], 0.8);

  // ---------- Sparkle particles ----------
  // BufferGeometry with random points = simplest way to add depth/atmosphere.
  function makeSparkles(count, spread, color, size) {
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * spread;        // x
      positions[i * 3 + 1] = (Math.random() - 0.5) * spread * 0.7; // y
      positions[i * 3 + 2] = (Math.random() - 0.5) * spread * 0.7; // z
    }
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color, size,
      transparent: true, opacity: 0.8,
      sizeAttenuation: true,
    });
    return new THREE.Points(geom, mat);
  }
  const sparklesLime = makeSparkles(120, 16, 0xc4f53b, 0.04);
  const sparklesPink = makeSparkles(60, 14, 0xff2d92, 0.06);
  scene.add(sparklesLime);
  scene.add(sparklesPink);

  // ---------- State for mouse + scroll ----------
  // We don't move the camera/objects directly off the mouse. We store a
  // *target* and lerp toward it each frame so motion feels heavy and smooth.
  const mouse = { x: 0, y: 0 };
  let scrollY = 0; // 0 at top, 1 when hero is fully scrolled past

  mount.addEventListener('mousemove', (e) => {
    const r = mount.getBoundingClientRect();
    mouse.x = ((e.clientX - r.left) / r.width - 0.5) * 2;   // -1..1
    mouse.y = -((e.clientY - r.top) / r.height - 0.5) * 2;  // -1..1
  });

  function onScroll() {
    const heroEl = document.querySelector('.hero');
    if (!heroEl) return;
    const r = heroEl.getBoundingClientRect();
    // 0 when hero just enters viewport, 1 when its bottom hits viewport top
    scrollY = Math.min(1, Math.max(0, -r.top / r.height));
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // ---------- Resize handler ----------
  function onResize() {
    const w = mount.clientWidth;
    const h = mount.clientHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }
  window.addEventListener('resize', onResize);

  // ---------- Animation loop ----------
  let time = 0;
  let running = true;

  // Pause when the hero is offscreen — saves 30%+ CPU
  const heroSection = document.querySelector('.hero');
  if (heroSection) {
    const io = new IntersectionObserver(([entry]) => {
      running = entry.isIntersecting;
      if (running) requestAnimationFrame(animate); // restart loop
    }, { threshold: 0 });
    io.observe(heroSection);
  }

  function animate() {
    if (!running) return;
    time += 0.01;

    // --- Central orb: rotate slowly + scale with scroll ---
    orb.rotation.y = time * 0.3 + scrollY * 1.5;
    orb.rotation.x = Math.sin(time * 0.4) * 0.15 - scrollY * 0.5;
    orb.position.y = Math.sin(time * 0.5) * 0.15 - scrollY * 1.2;
    const targetScale = 1 + scrollY * 0.5;
    orb.scale.setScalar(targetScale);

    // --- Each primitive: float + rotate + drift outward on scroll ---
    primitives.forEach((m) => {
      const { basePos, floatPhase, floatSpeed, rotSpeed, scrollDrift } = m.userData;
      m.rotation.x += rotSpeed.x;
      m.rotation.y += rotSpeed.y;
      m.position.x = basePos[0] + scrollDrift[0] * scrollY;
      m.position.y = basePos[1] + Math.sin(time * floatSpeed + floatPhase) * 0.25 + scrollDrift[1] * scrollY;
      m.position.z = basePos[2] + scrollDrift[2] * scrollY;
    });

    // --- Sparkles: gently rotate as a whole for parallax ---
    sparklesLime.rotation.y = time * 0.05;
    sparklesPink.rotation.y = -time * 0.04;

    // --- Camera: lerp toward the mouse target. The 0.04 controls "weight." ---
    camera.position.x += (mouse.x * 0.8 - camera.position.x) * 0.04;
    camera.position.y += (mouse.y * 0.5 - camera.position.y) * 0.04;
    camera.lookAt(0, 0, 0);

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
