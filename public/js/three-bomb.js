// public/js/three-bomb.js
// =====================================================================
// THE BOMB MOMENT — pinned full-viewport scroll-driven scene.
// As the user scrolls through the .bomb-section, four phases play:
//   Phase 0 (0..0.25): code text types in mid-air, floating
//   Phase 1 (0.25..0.5): letters fly inward, assemble into an icosahedron
//   Phase 2 (0.5..0.75): shape explodes — particles burst outward
//   Phase 3 (0.75..1.0): particles reform into the word LEARN
//
// The section is sticky-positioned so the canvas stays put while scroll
// drives a 0..1 progress value.
// =====================================================================

(function () {
  function init() {
    const section = document.querySelector('.bomb-section');
    const mount = document.getElementById('bomb-3d');
    if (!section || !mount || !window.THREE) return;
    console.log('[bomb] starting…');

    // ---------- Scene ----------
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, mount.clientWidth / mount.clientHeight, 0.1, 100);
    camera.position.set(0, 0, 8);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    mount.appendChild(renderer.domElement);

    // ---------- Lights ----------
    scene.add(new THREE.AmbientLight(0xffffff, 0.5));
    const lp = new THREE.PointLight(0xff2d92, 2, 30); lp.position.set(6, 6, 6); scene.add(lp);
    const lc = new THREE.PointLight(0x5af2ff, 1.5, 30); lc.position.set(-6, -3, 4); scene.add(lc);
    const ll = new THREE.PointLight(0xc4f53b, 1.5, 30); ll.position.set(0, 5, -4); scene.add(ll);

    // ---------- Helpers ----------
    function lerp(a, b, t) { return a + (b - a) * t; }
    function smooth(t) { return t * t * (3 - 2 * t); } // smoothstep

    // ---------- Build "letters" using small textured planes ----------
    // We compose a string from a few code lines. Each character becomes
    // a sprite living at a target position (where it's "typed") and a
    // home position inside the assembled shape.
    const codeLines = [
      'def learn():',
      '  return code',
    ];
    const ALL_COLORS = ['#c4f53b', '#ff2d92', '#5af2ff', '#a855f7', '#fef9ff'];

    function makeLetterSprite(char, colorHex) {
      const size = 64;
      const c = document.createElement('canvas');
      c.width = c.height = size;
      const g = c.getContext('2d');
      g.fillStyle = colorHex;
      g.font = 'bold 56px "JetBrains Mono", monospace';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(char, size / 2, size / 2);
      const tex = new THREE.CanvasTexture(c);
      tex.minFilter = THREE.LinearFilter;
      const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
      const sprite = new THREE.Sprite(mat);
      sprite.scale.setScalar(0.5);
      return sprite;
    }

    // Position where each character "types in" (Phase 0)
    // Two lines of code centered horizontally
    const typeTargets = [];
    codeLines.forEach((line, lineIndex) => {
      const lineLen = line.length;
      [...line].forEach((char, charIndex) => {
        if (char === ' ') return;
        const x = (charIndex - lineLen / 2) * 0.4;
        const y = (codeLines.length / 2 - lineIndex) * 0.7 - 0.3;
        const z = 0;
        typeTargets.push({ char, pos: [x, y, z] });
      });
    });

    // Position inside an assembled icosahedron (Phase 1) — Fibonacci sphere
    // of the same length so each letter has a "home" inside the shape.
    const phi = Math.PI * (Math.sqrt(5) - 1);
    const N = typeTargets.length;
    const assembleTargets = [];
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      const theta = phi * i;
      assembleTargets.push([Math.cos(theta) * r * 1.4, y * 1.4, Math.sin(theta) * r * 1.4]);
    }

    // Position inside the word LEARN — built from a small letter pixel grid
    // For each letter, we store (col, row) coordinates that draw the shape
    // of that letter on a tiny grid. Then we sample those across the word.
    const FONT5 = {
      L: ['#....', '#....', '#....', '#....', '#####'],
      E: ['#####', '#....', '###..', '#....', '#####'],
      A: ['.###.', '#...#', '#####', '#...#', '#...#'],
      R: ['####.', '#...#', '####.', '#..#.', '#...#'],
      N: ['#...#', '##..#', '#.#.#', '#..##', '#...#'],
    };
    function buildWordPoints(word) {
      const pts = [];
      const letterW = 5, letterH = 5;
      const gap = 1;
      let xOffset = 0;
      const totalCols = word.length * letterW + (word.length - 1) * gap;
      [...word].forEach((ch) => {
        const grid = FONT5[ch];
        if (!grid) return;
        for (let row = 0; row < letterH; row++) {
          for (let col = 0; col < letterW; col++) {
            if (grid[row][col] === '#') {
              const x = (xOffset + col - totalCols / 2) * 0.32;
              const y = (letterH / 2 - row) * 0.32;
              pts.push([x, y, 0]);
            }
          }
        }
        xOffset += letterW + gap;
      });
      return pts;
    }
    const wordTargets = buildWordPoints('LEARN');

    // ---------- Create the sprites ----------
    // Each sprite carries: typed position, assemble position, explode velocity, word position.
    const group = new THREE.Group();
    scene.add(group);

    const sprites = [];
    for (let i = 0; i < N; i++) {
      const t = typeTargets[i];
      const color = ALL_COLORS[i % ALL_COLORS.length];
      const sprite = makeLetterSprite(t.char, color);
      sprite.position.set(0, 0, 0);
      sprite.material.opacity = 0;

      // Random outward velocity for the explode phase
      const vx = (Math.random() - 0.5) * 6;
      const vy = (Math.random() - 0.5) * 6;
      const vz = (Math.random() - 0.5) * 4;

      // Pick which word-target this sprite reforms into (cycle through)
      const wordIdx = i % wordTargets.length;

      sprite.userData = {
        typePos: t.pos,
        assemblePos: assembleTargets[i],
        explodeVel: [vx, vy, vz],
        wordPos: wordTargets[wordIdx],
        typeDelay: i / N,         // 0..1 for stagger during typing
      };
      group.add(sprite);
      sprites.push(sprite);
    }

    // ---------- The icosahedron shell that appears in Phase 1 ----------
    const shell = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.6, 1),
      new THREE.MeshPhongMaterial({
        color: 0x7c3aed,
        emissive: 0xff2d92,
        emissiveIntensity: 0.5,
        transparent: true,
        opacity: 0,
        wireframe: false,
        flatShading: true,
      })
    );
    scene.add(shell);

    // Wireframe halo over the shell
    const shellWire = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.7, 1),
      new THREE.MeshBasicMaterial({
        color: 0xc4f53b,
        wireframe: true,
        transparent: true,
        opacity: 0,
      })
    );
    scene.add(shellWire);

    // ---------- Resize ----------
    function onResize() {
      const w = mount.clientWidth;
      const h = mount.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    }
    window.addEventListener('resize', onResize);

    // ---------- Scroll → progress ----------
    let progress = 0;
    let smoothProgress = 0;
    function updateProgress() {
      const r = section.getBoundingClientRect();
      const total = section.offsetHeight - window.innerHeight;
      const scrolled = -r.top;
      progress = Math.max(0, Math.min(1, scrolled / total));
    }
    window.addEventListener('scroll', updateProgress, { passive: true });
    updateProgress();

    // ---------- Animation loop ----------
    let time = 0;
    let running = true;
    const io = new IntersectionObserver(([e]) => {
      running = e.isIntersecting;
      if (running) requestAnimationFrame(animate);
    }, { threshold: 0 });
    io.observe(section);

    function animate() {
      if (!running) return;
      time += 0.01;

      // Lerp progress for smooth tracking
      smoothProgress += (progress - smoothProgress) * 0.12;
      const p = smoothProgress;

      // Phase mapping: 0..0.25, 0.25..0.5, 0.5..0.75, 0.75..1
      const phase0 = Math.max(0, Math.min(1, p / 0.25));               // typing
      const phase1 = Math.max(0, Math.min(1, (p - 0.25) / 0.25));      // assemble
      const phase2 = Math.max(0, Math.min(1, (p - 0.5) / 0.25));       // explode
      const phase3 = Math.max(0, Math.min(1, (p - 0.75) / 0.25));      // word

      // ---- Sync the title text — fade phase spans in/out as p moves ----
      // Decide which "current phase" we're in (0..3) and cross-fade
      // between that phase's <span> and the next one.
      const phaseSpans = document.querySelectorAll('#bomb-title [data-phase]');
      if (phaseSpans.length === 4) {
        const currentPhase = Math.min(3, Math.floor(p * 4));
        const localProgress = (p * 4) - currentPhase; // 0..1 inside this phase
        phaseSpans.forEach((s, i) => {
          let opacity = 0;
          if (i === currentPhase) {
            // Fade out near the end of phase
            opacity = localProgress < 0.7 ? 1 : 1 - ((localProgress - 0.7) / 0.3);
          } else if (i === currentPhase - 1) {
            // Tail-end of previous phase
            opacity = 0;
          }
          s.style.opacity = opacity.toFixed(2);
        });
      }

      // Each sprite computes its current position based on phases
      sprites.forEach((s, i) => {
        const u = s.userData;
        const [tx, ty, tz] = u.typePos;
        const [ax, ay, az] = u.assemblePos;
        const [vx, vy, vz] = u.explodeVel;
        const [wx, wy, wz] = u.wordPos;

        let x, y, z, opacity;

        if (p < 0.25) {
          // Phase 0: typing — sprite appears at its typed position once
          // its individual delay has been reached.
          const t0 = smooth(Math.max(0, Math.min(1, (phase0 - u.typeDelay) * 4)));
          x = tx;
          y = ty + (1 - t0) * 0.5;  // drops into place from above
          z = tz;
          opacity = t0;
        } else if (p < 0.5) {
          // Phase 1: typed letters fly inward to their assemble positions
          const e = smooth(phase1);
          x = lerp(tx, ax, e);
          y = lerp(ty, ay, e);
          z = lerp(tz, az, e);
          opacity = 1;
        } else if (p < 0.75) {
          // Phase 2: explode outward from the shape using velocity
          const e = smooth(phase2);
          // ease-out — fast at start, slows down
          const eOut = 1 - Math.pow(1 - e, 2);
          x = ax + vx * eOut;
          y = ay + vy * eOut;
          z = az + vz * eOut;
          // fade as they fly out (so they're invisible by the time word appears)
          opacity = 1 - e;
        } else {
          // Phase 3: reform into the word LEARN
          const e = smooth(phase3);
          // Start each sprite at the explosion endpoint, lerp to word pos
          const explodeEndX = ax + vx;
          const explodeEndY = ay + vy;
          const explodeEndZ = az + vz;
          x = lerp(explodeEndX, wx, e);
          y = lerp(explodeEndY, wy, e);
          z = lerp(explodeEndZ, wz, e);
          opacity = e;
        }

        s.position.set(x, y, z);
        s.material.opacity = opacity;
      });

      // The shell appears during phase 1, peaks at phase 2 start, then fades
      let shellOpacity = 0;
      if (p < 0.5) shellOpacity = phase1 * 0.5;
      else if (p < 0.75) shellOpacity = (1 - phase2) * 0.5;
      shell.material.opacity = shellOpacity;
      shellWire.material.opacity = shellOpacity * 1.2;
      shell.rotation.y = time * 0.4;
      shell.rotation.x = time * 0.2;
      shellWire.rotation.y = -time * 0.3;
      shellWire.rotation.x = time * 0.15;
      const shellScale = lerp(0.001, 1, phase1) * (1 + phase2 * 0.4);
      shell.scale.setScalar(shellScale);
      shellWire.scale.setScalar(shellScale * 1.05);

      // Camera slow drift for cinematic feel
      camera.position.x = Math.sin(time * 0.2) * 0.4;
      camera.position.y = Math.cos(time * 0.15) * 0.2;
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
