// 3D on the page (Three.js r128), in two parts:
//  1. the pieces: Staunton proportions, turned on a lathe from smooth profiles, in boxwood and ebony under lacquer
//  2. a studio: one small shared renderer that draws live 3D pieces into the page (best move, bots, game over)
// Everything pauses off screen, holds still when motion is reduced, and steps aside without WebGL.
(() => {
  const ok = !!(window.THREE && window.Chess);
  // Phones with little memory or few cores get a calm page: still 3D pictures, no animation loop, lighter drawing
  const weak = (navigator.deviceMemory || 8) <= 2 || (navigator.hardwareConcurrency || 8) <= 2 || /Android [4-7]/.test(navigator.userAgent);
  const still = weak || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  if (!ok) return;

  function setUpRenderer(r, ratio) {
    r.setPixelRatio(ratio);
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.outputEncoding = THREE.sRGBEncoding;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.05;
  }
  // Reflections: a dark room with a few soft light panels, captured once into an environment map, so the
  // lacquer catches long highlights along each piece's curves like polished wood under studio lights
  function studioEnvironment(r) {
    const pm = new THREE.PMREMGenerator(r), room = new THREE.Scene();
    room.add(new THREE.Mesh(new THREE.BoxGeometry(20, 20, 20), new THREE.MeshBasicMaterial({ color: 0x141a17, side: THREE.BackSide })));
    const panel = (w, h, color, x, y, z, ry = 0, rx = 0) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
      m.position.set(x, y, z); m.rotation.set(rx, ry, 0); room.add(m);
    };
    panel(9, 4, 0xfff1d6, -5, 6, 4, 0.9, -0.6);   // warm softbox above left
    panel(3, 9, 0xd7e6ff, 8, 2, -3, -1.3);        // cool strip to the right
    panel(10, 2, 0xffffff, 0, 9.5, -2, 0, Math.PI / 2); // ceiling light
    panel(6, 3, 0x6d5a40, 0, -3, 7, Math.PI, 0.3); // warm bounce from the table
    const env = pm.fromScene(room, 0.03).texture;
    pm.dispose();
    return env;
  }
  function addLights(scene, span) {
    scene.add(new THREE.HemisphereLight(0xf3e8d2, 0x16241e, 0.55));
    const key = new THREE.DirectionalLight(0xffe2b8, 1.25);
    key.position.set(-5, 11, 6);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 1, far: 30 });
    key.shadow.radius = 4;
    key.shadow.bias = -0.0004;
    scene.add(key);
    // a rim light from behind, so every piece is outlined even against a dark background
    const rim = new THREE.DirectionalLight(0xcfe0ff, 0.9);
    rim.position.set(4, 7, -9);
    scene.add(rim);
  }

  // ---------- 1. wood and pieces ----------
  // Wood, painted on a canvas: long wavy fibres in a darker tone over the base color
  function grain(ctx, x, y, w, h, base, fibre, vertical, seed, density = 0.9) {
    let s = seed;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.fillStyle = base; ctx.fillRect(x, y, w, h);
    const len = vertical ? h : w, across = vertical ? w : h;
    for (let i = 0; i < across * density; i++) {
      const off = rnd() * across, amp = 1 + rnd() * 3, ph = rnd() * 6.28, fr = 0.01 + rnd() * 0.02;
      ctx.strokeStyle = fibre; ctx.globalAlpha = 0.04 + rnd() * 0.16; ctx.lineWidth = 0.6 + rnd() * 1.8;
      ctx.beginPath();
      for (let t = 0; t <= len; t += 6) {
        const d = off + Math.sin(t * fr + ph) * amp + Math.sin(t * fr * 3.1 + ph) * amp * 0.3;
        vertical ? ctx.lineTo(x + d, y + t) : ctx.lineTo(x + t, y + d);
      }
      ctx.stroke();
    }
    ctx.restore();
  }
  function woodMap(base, fibre, seed, w = 256, h = 512) {
    const c = document.createElement("canvas"), ctx = c.getContext("2d");
    c.width = w; c.height = h;
    grain(ctx, 0, 0, w, h, base, fibre, true, seed, 0.55);
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  }
  const MAT = {
    w: new THREE.MeshPhysicalMaterial({ map: woodMap("#efdcb4", "#b48b57", 11), roughness: 0.34, clearcoat: 0.75, clearcoatRoughness: 0.18, envMapIntensity: 0.9 }),
    b: new THREE.MeshPhysicalMaterial({ map: woodMap("#3e281b", "#120a06", 23), roughness: 0.3, clearcoat: 0.9, clearcoatRoughness: 0.14, envMapIntensity: 1.25 }),
    felt: new THREE.MeshStandardMaterial({ color: new THREE.Color(0x163a2c).convertSRGBToLinear(), roughness: 1, envMapIntensity: 0.08 }),
  };

  // Profiles as (radius, height) control points, in squares. A tournament king is about 1.6 squares tall on a
  // base about 0.72 across, a pawn about 0.85 tall on a 0.54 base. The points are smoothed into a curve,
  // except where a sharp edge is wanted (marked with a third value), as a woodturner would leave it.
  function foot(r, h) {
    return [[0, 0, 1], [r, 0, 1], [r, h * 0.35], [r * 0.95, h * 0.7], [r * 1.0, h, 1], [r * 0.84, h * 1.3], [r * 0.74, h * 1.75, 1]];
  }
  const PROFILE = {
    p: [...foot(0.27, 0.08), [0.16, 0.24], [0.115, 0.36], [0.1, 0.44, 1], [0.165, 0.46], [0.165, 0.5, 1], [0.085, 0.53, 1], [0.07, 0.56], [0, 0.56, 1]],
    r: [...foot(0.31, 0.09), [0.215, 0.3], [0.195, 0.52], [0.19, 0.64, 1], [0.235, 0.67], [0.255, 0.72, 1], [0.255, 0.9, 1], [0.19, 0.9, 1], [0.19, 0.84, 1], [0, 0.84, 1]],
    n: [...foot(0.31, 0.09), [0.24, 0.24], [0.225, 0.3, 1], [0, 0.3, 1]],
    b: [...foot(0.29, 0.085), [0.17, 0.34], [0.12, 0.58], [0.11, 0.66, 1], [0.18, 0.68], [0.18, 0.72, 1], [0.1, 0.75, 1], [0.13, 0.82], [0.155, 0.9], [0.145, 0.98], [0.11, 1.05], [0.06, 1.1], [0.025, 1.12, 1], [0, 1.12, 1]],
    q: [...foot(0.33, 0.095), [0.19, 0.42], [0.13, 0.76], [0.12, 0.86, 1], [0.205, 0.89], [0.205, 0.93, 1], [0.12, 0.96, 1], [0.15, 1.06], [0.2, 1.17], [0.235, 1.25, 1], [0.2, 1.27], [0.13, 1.3], [0.06, 1.32], [0, 1.32, 1]],
    k: [...foot(0.35, 0.1), [0.2, 0.46], [0.14, 0.84], [0.13, 0.94, 1], [0.215, 0.97], [0.215, 1.01, 1], [0.13, 1.04, 1], [0.155, 1.14], [0.205, 1.26], [0.215, 1.3, 1], [0.15, 1.33], [0.09, 1.36], [0, 1.37, 1]],
  };
  // Smooth between sharp points with Catmull-Rom, then turn on the lathe
  function turned(pts) {
    const out = [];
    let seg = [pts[0]];
    const emit = () => {
      const v = seg.map(([r, y]) => new THREE.Vector2(r, y));
      const p = v.length > 2 ? new THREE.SplineCurve(v).getPoints((v.length - 1) * 6) : v;
      (out.length ? p.slice(1) : p).forEach((q) => out.push(q));
    };
    for (let i = 1; i < pts.length; i++) {
      seg.push(pts[i]);
      if (pts[i][2] || i === pts.length - 1) { emit(); seg = [pts[i]]; }
    }
    return new THREE.LatheGeometry(out, 72);
  }
  const GEO = {};
  for (const t in PROFILE) GEO[t] = turned(PROFILE[t]);
  const ball = (r) => new THREE.SphereGeometry(r, 36, 24);
  // The knight's head, drawn in profile and given thickness with rounded edges
  const KNIGHT_HEAD = (() => {
    const s = new THREE.Shape();
    s.moveTo(-0.2, 0.28);
    s.lineTo(0.19, 0.28);
    s.bezierCurveTo(0.17, 0.4, 0.1, 0.5, 0.12, 0.58);
    s.bezierCurveTo(0.2, 0.66, 0.32, 0.72, 0.34, 0.83);
    s.lineTo(0.33, 0.9);
    s.bezierCurveTo(0.3, 0.95, 0.22, 0.95, 0.16, 0.96);
    s.bezierCurveTo(0.1, 0.99, 0.05, 1.03, 0.045, 1.08);
    s.lineTo(0.0, 1.13);
    s.lineTo(-0.045, 1.04);
    s.bezierCurveTo(-0.17, 1.0, -0.25, 0.86, -0.245, 0.66);
    s.bezierCurveTo(-0.24, 0.5, -0.22, 0.4, -0.2, 0.28);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.13, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 6, curveSegments: 24 });
    g.translate(0, 0, -0.065);
    return g;
  })();
  const HEIGHT = { p: 0.82, r: 0.97, n: 1.13, b: 1.2, q: 1.43, k: 1.62 };
  function makePiece(type, color) {
    const g = new THREE.Group(), m = MAT[color];
    const add = (geo, y = 0, x = 0, z = 0, mat = m) => { const mesh = new THREE.Mesh(geo, mat); mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; g.add(mesh); return mesh; };
    add(GEO[type]);
    // the green felt under the base
    const felt = add(new THREE.CylinderGeometry(0.97, 0.97, 0.012, 40), 0.003, 0, 0, MAT.felt);
    felt.scale.set(PROFILE[type][1][0], 1, PROFILE[type][1][0]); felt.castShadow = false;
    if (type === "p") add(ball(0.125), 0.67);
    if (type === "b") add(ball(0.045), 1.165);
    if (type === "q") { add(ball(0.065), 1.385); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; add(ball(0.03), 1.265, Math.cos(a) * 0.215, Math.sin(a) * 0.215); } }
    if (type === "k") { add(new THREE.BoxGeometry(0.055, 0.22, 0.055), 1.47); add(new THREE.BoxGeometry(0.17, 0.05, 0.055), 1.5); }
    if (type === "r") for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const b = add(new THREE.BoxGeometry(0.075, 0.07, 0.07), 0.935, Math.cos(a) * 0.222, Math.sin(a) * 0.222);
      b.rotation.y = -a;
    }
    if (type === "n") { const h = add(KNIGHT_HEAD); h.rotation.y = color === "w" ? Math.PI / 2 : -Math.PI / 2; }
    return g;
  }

  // ---------- 2. the studio: small live 3D pieces inside the page ----------
  // One renderer draws every small scene into its own canvas on the page, only while that canvas is visible.
  const Studio = (() => {
    const SIZE = 768;
    let r;
    try { r = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch { return null; }
    setUpRenderer(r, 1);
    r.setSize(SIZE, SIZE, false);
    r.setScissorTest(true);
    const pieceScene = new THREE.Scene(), kingsScene = new THREE.Scene();
    pieceScene.environment = kingsScene.environment = studioEnvironment(r);
    addLights(pieceScene, 2); addLights(kingsScene, 3);
    for (const sc of [pieceScene, kingsScene]) {
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.ShadowMaterial({ opacity: 0.35 }));
      floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; sc.add(floor);
    }
    const cam = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
    const cache = new Map();
    const pieceFor = (type, color) => { const k = type + color; if (!cache.has(k)) cache.set(k, makePiece(type, color)); return cache.get(k); };
    let shown = null;
    const kings = { w: makePiece("k", "w"), b: makePiece("k", "b") };
    kingsScene.add(kings.w, kings.b);
    const entries = new Set();
    const io = new IntersectionObserver((list) => list.forEach((e) => { const en = e.target._s3d; if (en) { en.visible = e.isIntersecting; wake(); } }));
    let raf = 0;
    function wake() { if (!raf) raf = requestAnimationFrame(tick); }
    function draw(en, now) {
      const cw = en.el.clientWidth, ch = en.el.clientHeight;
      if (!cw || !ch) return;
      // drawn at twice the screen resolution or more, then scaled down smoothly, so small icons stay crisp
      const dpr = Math.max(2, Math.min(window.devicePixelRatio || 1, 3)), pw = Math.round(cw * dpr), ph = Math.round(ch * dpr);
      if (en.canvas.width !== pw || en.canvas.height !== ph) { en.canvas.width = pw; en.canvas.height = ph; }
      // render only as many pixels as this spot needs (small icons are cheap), up to the renderer's size
      const need = Math.min(SIZE, Math.max(pw, ph)), aspect = cw / ch;
      const vw = aspect >= 1 ? need : Math.round(need * aspect), vh = aspect >= 1 ? Math.round(need / aspect) : need;
      r.setViewport(0, 0, vw, vh); r.setScissor(0, 0, vw, vh);
      r.setClearColor(0x000000, 0); r.clear();
      cam.aspect = aspect;
      const t = (now - en.start) / 1000;
      let scene;
      if (en.kind === "piece") {
        const p = pieceFor(en.type, en.color);
        if (shown !== p) { if (shown) pieceScene.remove(shown); pieceScene.add(p); shown = p; }
        p.rotation.set(0, en.spin && !still ? t * 0.7 + en.phase : en.phase, 0);
        p.position.set(0, en.spin && !still ? Math.sin(t * 1.6) * 0.03 : 0, 0);
        const H = HEIGHT[en.type];
        cam.fov = 26;
        // small spots (avatars) frame the piece tightly so it fills the space
        const tight = cw < 100, k = tight ? 2.25 : 2.9;
        cam.position.set(0, H * (tight ? 0.8 : 0.95), H * k + (tight ? 0.35 : 0.6));
        cam.lookAt(0, H * 0.5, 0);
        scene = pieceScene;
      } else {
        // the game is over: the loser's king tips over beside the winner's; in a draw both stand
        const { loser } = en, winner = loser === "w" ? "b" : loser === "b" ? "w" : null;
        kings.w.position.set(-0.42, 0, 0); kings.b.position.set(0.42, 0, 0);
        kings.w.rotation.set(0, 0.5, 0); kings.b.rotation.set(0, -0.5, 0);
        if (loser) {
          const k = kings[loser], dir = loser === "w" ? -1 : 1;
          const fall = still ? 1 : Math.min(1, Math.max(0, (t - 0.45) / 0.9));
          const e = fall < 1 ? 1 - Math.pow(1 - fall, 3) : 1;
          const bounce = fall >= 1 && !still ? Math.max(0, Math.sin((t - 1.35) * 9) * Math.exp(-(t - 1.35) * 5) * 0.06) : 0;
          k.rotation.z = -dir * (e * 1.4 - bounce);
          k.position.x = (loser === "w" ? -0.42 : 0.42) + dir * Math.sin(e * 1.4) * 0.12;
          k.position.y = Math.sin(e * 1.4) * 0.33;
          kings[winner].rotation.y = (winner === "w" ? 0.5 : -0.5) + (still ? 0 : Math.sin(t * 0.8) * 0.15);
        }
        cam.fov = 26;
        cam.position.set(0, 1.35, 4.6);
        cam.lookAt(0, 0.7, 0);
        scene = kingsScene;
      }
      cam.updateProjectionMatrix();
      r.render(scene, cam);
      en.ctx.clearRect(0, 0, pw, ph);
      en.ctx.imageSmoothingEnabled = true; en.ctx.imageSmoothingQuality = "high";
      en.ctx.drawImage(r.domElement, 0, SIZE - vh, vw, vh, 0, 0, pw, ph);
      en.drawn = true;
    }
    function tick(now) {
      raf = 0;
      let again = false;
      for (const en of entries) {
        if (!en.el.isConnected) { entries.delete(en); io.unobserve(en.el); continue; }
        const animated = !still && (en.spin || (en.kind === "kings" && now - en.start < 2600));
        if (en.visible && (animated || !en.drawn)) { draw(en, now); if (animated) again = true; }
      }
      if (again) wake();
    }
    function mount(el, opts) {
      if (!el) return;
      let en = el._s3d;
      if (!en) {
        const canvas = document.createElement("canvas");
        canvas.className = "s3d";
        el.textContent = "";
        el.append(canvas);
        en = el._s3d = { el, canvas, ctx: canvas.getContext("2d"), visible: true, phase: 0.6 };
        entries.add(en);
        io.observe(el);
      }
      const changed = en.kind !== opts.kind || en.type !== opts.type || en.color !== opts.color || en.loser !== opts.loser || en.nonce !== opts.nonce;
      Object.assign(en, opts);
      // a light spotlight behind dark pieces, a dark one behind light pieces
      el.dataset.tone = opts.kind === "kings" ? "both" : opts.color;
      if (changed) { en.start = performance.now(); en.drawn = false; }
      el.classList.add("has3d");
      draw(en, performance.now());
      wake();
    }
    return {
      piece: (el, type, color, spin = false) => mount(el, { kind: "piece", type, color, spin }),
      kings: (el, loser) => mount(el, { kind: "kings", loser: loser || null, spin: false, nonce: performance.now() }),
    };
  })();
  if (Studio) { window.Studio3D = Studio; document.dispatchEvent(new Event("studio3d-ready")); }
})();
