// public/js/three-code-planet.js
// =====================================================================
// An interactive 3D "code planet" — a violet sphere surrounded by
// floating code-symbol sprites distributed evenly across an outer
// orbital sphere using a Fibonacci spiral. Drag to rotate.
//
// Mounts inside #code-planet-mount (a square aspect-ratio div).
// =====================================================================

(function () {
  function init() {
    const mount = document.getElementById('code-planet-mount');
    if (!mount) {
      console.warn('[code-planet] #code-planet-mount not found, skipping');
      return;
    }
    if (!window.THREE) {
      console.error('[code-planet] THREE is not defined');
      return;
    }
    console.log('[code-planet] starting…');

  // ---------- Scene ----------
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.z = 6;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(mount.clientWidth, mount.clientHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  mount.appendChild(renderer.domElement);

  // ---------- Lights ----------
  scene.add(new THREE.AmbientLight(0xffffff, 0.5));
  const lights = [
    [0xff2d92, [5, 5, 5]],
    [0x5af2ff, [-5, 0, 2]],
    [0xc4f53b, [0, -5, 3]],
  ];
  lights.forEach(([color, pos]) => {
    const l = new THREE.PointLight(color, 1.8, 20);
    l.position.set(...pos);
    scene.add(l);
  });

  // ---------- Central planet ----------
  const planet = new THREE.Mesh(
    new THREE.SphereGeometry(1.6, 64, 64),
    new THREE.MeshStandardMaterial({
      color: 0x1a0b2e,
      emissive: 0x7c3aed,
      emissiveIntensity: 0.3,
      roughness: 0.3,
      metalness: 0.7,
    })
  );
  scene.add(planet);

  // Outer wireframe halo for extra structure
  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(2.4, 24, 24),
    new THREE.MeshBasicMaterial({
      color: 0xa855f7,
      wireframe: true,
      transparent: true,
      opacity: 0.15,
    })
  );
  scene.add(halo);

  // ---------- Floating code symbols ----------
  // We make each symbol as a CanvasTexture (drawing the character on a 2D canvas
  // and turning that canvas into a texture). This avoids loading a 3D font and
  // works in pure vanilla Three.js with no extra dependencies.
  const symbols = ['{', '}', '<', '>', '/', '=', ';', '0', '1', '*', '+', '#', '?', '!', '&', '$'];
  const colors = ['#c4f53b', '#ff2d92', '#5af2ff', '#a855f7', '#fef9ff'];

  function makeSymbolSprite(char, colorHex) {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = colorHex;
    ctx.font = 'bold 96px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(char, size / 2, size / 2);

    const texture = new THREE.CanvasTexture(canvas);
    const material = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,    // sprites layer correctly without z-fighting
    });
    const sprite = new THREE.Sprite(material);
    sprite.scale.setScalar(0.45);
    return sprite;
  }

  // Distribute N points evenly on a sphere using the Fibonacci spiral
  // (most uniform distribution for any N without doing actual sphere packing).
  function fibonacciSphere(count, radius) {
    const points = [];
    const phi = Math.PI * (Math.sqrt(5) - 1);
    for (let i = 0; i < count; i++) {
      const y = 1 - (i / (count - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      const theta = phi * i;
      points.push([
        Math.cos(theta) * r * radius,
        y * radius,
        Math.sin(theta) * r * radius,
      ]);
    }
    return points;
  }

  // Build a group so we can rotate all symbols together
  const symbolGroup = new THREE.Group();
  scene.add(symbolGroup);

  const positions = fibonacciSphere(50, 2.4);
  positions.forEach((pos, i) => {
    const char = symbols[i % symbols.length];
    const color = colors[i % colors.length];
    const sprite = makeSymbolSprite(char, color);
    sprite.position.set(...pos);
    sprite.userData = {
      basePos: [...pos],
      // small individual float
      phase: Math.random() * Math.PI * 2,
      speed: 0.5 + Math.random() * 0.5,
    };
    symbolGroup.add(sprite);
  });

  // ---------- Drag-to-rotate (custom orbit, no OrbitControls dependency) ----------
  // OrbitControls is a separate file. To keep deps to one CDN, we hand-roll a
  // simple drag rotation that's perfectly fine for this use case.
  let dragging = false;
  let lastX = 0, lastY = 0;
  let rotVel = { x: 0, y: 0 };

  function onPointerDown(e) {
    dragging = true;
    lastX = e.clientX || (e.touches && e.touches[0].clientX) || 0;
    lastY = e.clientY || (e.touches && e.touches[0].clientY) || 0;
  }
  function onPointerMove(e) {
    if (!dragging) return;
    const x = e.clientX || (e.touches && e.touches[0].clientX) || lastX;
    const y = e.clientY || (e.touches && e.touches[0].clientY) || lastY;
    const dx = x - lastX;
    const dy = y - lastY;
    rotVel.y = dx * 0.005;
    rotVel.x = dy * 0.005;
    lastX = x; lastY = y;
  }
  function onPointerUp() { dragging = false; }

  renderer.domElement.style.cursor = 'grab';
  renderer.domElement.addEventListener('mousedown', (e) => {
    onPointerDown(e); renderer.domElement.style.cursor = 'grabbing';
  });
  window.addEventListener('mousemove', onPointerMove);
  window.addEventListener('mouseup', () => {
    onPointerUp(); renderer.domElement.style.cursor = 'grab';
  });
  renderer.domElement.addEventListener('touchstart', onPointerDown, { passive: true });
  window.addEventListener('touchmove', onPointerMove, { passive: true });
  window.addEventListener('touchend', onPointerUp);

  // ---------- Resize ----------
  function onResize() {
    const size = mount.clientWidth;
    renderer.setSize(size, size);
    camera.aspect = 1;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', onResize);
  // Use ResizeObserver if available — handles container resize too
  if (window.ResizeObserver) {
    new ResizeObserver(onResize).observe(mount);
  }

  // ---------- Animation loop ----------
  let time = 0;
  let running = true;

  // Pause when offscreen
  const io = new IntersectionObserver(([entry]) => {
    running = entry.isIntersecting;
    if (running) requestAnimationFrame(animate);
  }, { threshold: 0 });
  io.observe(mount);

  function animate() {
    if (!running) return;
    time += 0.01;

    // Apply rotation velocity, then dampen so it slows down naturally
    symbolGroup.rotation.y += rotVel.y + 0.002;          // constant slow drift
    symbolGroup.rotation.x += rotVel.x;
    rotVel.x *= 0.92;
    rotVel.y *= 0.92;
    if (Math.abs(rotVel.y) < 0.0005) rotVel.y = 0;

    // Halo + planet very slow auto-rotate
    planet.rotation.y += 0.0015;
    halo.rotation.y -= 0.001;
    halo.rotation.x = Math.sin(time * 0.3) * 0.1;

    // Each symbol bobs slightly along its radial direction
    symbolGroup.children.forEach((sprite) => {
      const { basePos, phase, speed } = sprite.userData;
      const pulse = 1 + Math.sin(time * speed + phase) * 0.04;
      sprite.position.set(basePos[0] * pulse, basePos[1] * pulse, basePos[2] * pulse);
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
