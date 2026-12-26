// The Opera mark as a live glass sculpture, the same piece as the operasolutions.tech hero: the open crescent and the
// inner O in emerald glass, lit from inside by a thin mint core, with a fine halo ring and one point of light turning
// behind it. Three.js is fetched only after the page has loaded, only on screens that show the piece, and it only
// draws while the hero is on screen and the tab is in view. Phones, reduced motion and no WebGL get the still render.
const THREE_URL = "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js";
const MINT = "#9deea0";
const SPEED = 2.2;

function crescent(THREE, r, half, gap, depth, tip) {
  const segs = 360, around = 56, pos = [], nor = [], idx = [];
  const a0 = gap, a1 = Math.PI * 2 - gap;
  for (let i = 0; i <= segs; i++) {
    const f = i / segs, a = a0 + (a1 - a0) * f;
    const t = Math.max(tip, half * Math.pow(Math.sin(Math.PI * f), 0.72));
    const cx = Math.cos(a), cy = Math.sin(a);
    for (let j = 0; j <= around; j++) {
      const p = (j / around) * Math.PI * 2, w = t * Math.cos(p);
      pos.push((r + w) * cx, (r + w) * cy, t * depth * Math.sin(p));
      const nx = depth * Math.cos(p), nz = Math.sin(p), nl = Math.hypot(nx, nz) || 1;
      nor.push((nx / nl) * cx, (nx / nl) * cy, nz / nl);
    }
  }
  for (let i = 0; i < segs; i++) for (let j = 0; j < around; j++) {
    const a = i * (around + 1) + j, b = a + around + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

function studio(THREE, renderer) {
  const room = new THREE.Scene();
  room.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color("#04110a"), side: THREE.BackSide })));
  const panel = (w, h, color, power, x, y, z) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m);
  };
  panel(9, 5, "#eafff0", 5.5, -7, 8, 9);
  panel(1.4, 16, MINT, 6, 11, 0, 3);
  panel(1.2, 14, MINT, 3.5, -12, -2, -2);
  panel(16, 3, "#2e8a4e", 2.2, 0, -10, 4);
  panel(6, 6, "#bff7c4", 1.6, 4, 6, -12);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(room, 0.035).texture;
  pmrem.dispose();
  room.traverse((o) => { o.geometry && o.geometry.dispose(); o.material && o.material.dispose(); });
  return env;
}

function createEngine(THREE, canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const env = studio(THREE, renderer);
  scene.environment = env;
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
  camera.position.set(0, 0, 9.4);

  const adds = (m) => Object.assign(m, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
  const glass = new THREE.MeshPhysicalMaterial({ color: new THREE.Color("#145f36"), metalness: 0, roughness: 0.2, transparent: true, opacity: 0.42, depthWrite: false, envMapIntensity: 0.5 });
  const shine = adds(new THREE.MeshPhysicalMaterial({ color: new THREE.Color("#000000"), metalness: 0, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03, ior: 1.5, envMapIntensity: 1.5 }));
  const shader = (frag, uniforms) => adds(new THREE.ShaderMaterial({ uniforms,
    vertexShader: "varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }",
    fragmentShader: "uniform vec3 tint; uniform float power; uniform float gain; varying vec3 vN; varying vec3 vV; void main(){ float d = abs(dot(normalize(vN), normalize(vV))); " + frag + " gl_FragColor = vec4(tint * f * gain, max(max(tint.r, tint.g), tint.b) * f * gain); }" }));
  const mint = new THREE.Color(MINT).convertSRGBToLinear();
  const rim = shader("float f = pow(1.0 - d, power);", { tint: { value: mint }, power: { value: 2.4 }, gain: { value: 0.9 } });
  const glow = shader("float f = pow(d, power);", { tint: { value: mint }, power: { value: 2.0 }, gain: { value: 0.32 } });
  const core = new THREE.MeshBasicMaterial({ color: new THREE.Color("#c9ffcc"), toneMapped: false });
  const fine = new THREE.MeshStandardMaterial({ color: new THREE.Color("#cfeed3"), metalness: 1, roughness: 0.22, envMapIntensity: 1.6 });
  const bead = new THREE.MeshBasicMaterial({ color: new THREE.Color(MINT).multiplyScalar(3) });

  const mark = new THREE.Group(); scene.add(mark);
  const cg = crescent(THREE, 1.43, 0.3, 1.05, 0.72, 0.01);
  const outer = new THREE.Group();
  outer.add(new THREE.Mesh(crescent(THREE, 1.43, 0.045, 1.1, 1, 0.003), core), new THREE.Mesh(cg, glass),
    new THREE.Mesh(crescent(THREE, 1.43, 0.17, 1.08, 1, 0.006), glow), new THREE.Mesh(cg, shine), new THREE.Mesh(cg, rim));
  outer.position.x = -0.12; mark.add(outer);
  const inner = new THREE.Group();
  const rg = new THREE.TorusGeometry(1.12, 0.14, 64, 320);
  inner.add(new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.022, 16, 320), core), new THREE.Mesh(rg, glass),
    new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.09, 24, 320), glow), new THREE.Mesh(rg, shine), new THREE.Mesh(rg, rim));
  inner.scale.set(0.84, 1, 1); inner.position.set(0.3, -0.02, 0.06); mark.add(inner);
  const haloPivot = new THREE.Group();
  const halo = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.007, 12, 480), fine);
  const spark = new THREE.Mesh(new THREE.SphereGeometry(0.03, 24, 16), bead);
  spark.position.x = 2.3; halo.add(spark); haloPivot.add(halo);
  haloPivot.rotation.set(0.32, -0.42, 0); haloPivot.position.z = -0.5; scene.add(haloPivot);

  return {
    frame(seconds, look) {
      const t = seconds * SPEED;
      mark.rotation.set(-0.06 + look.y * 0.22, -0.2 + Math.sin(t * 0.22) * 0.26 + look.x * 0.45, Math.sin(t * 0.17) * 0.035);
      mark.position.y = Math.sin(t * 0.7) * 0.07;
      inner.rotation.y = Math.sin(t * 0.31 + 1) * 0.38;
      outer.rotation.y = Math.sin(t * 0.26) * -0.12;
      halo.rotation.z = 0.7 + t * 0.12;
      renderer.render(scene, camera);
    },
    resize(w, h) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); },
  };
}

(function () {
  const wrap = document.querySelector(".hero-engine");
  if (!wrap) return;
  const canvas = wrap.querySelector("canvas");
  const still = () => wrap.setAttribute("data-mode", "still");
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !matchMedia("(min-width: 56.01rem)").matches) return still();
  if (!document.createElement("canvas").getContext("webgl2")) return still();
  let engine = null, raf = 0, visible = true;
  const t0 = performance.now();
  // The mark turns gently towards the pointer (eased, so it never snaps)
  const aim = { x: 0, y: 0 }, look = { x: 0, y: 0 };
  if (matchMedia("(hover: hover) and (pointer: fine)").matches) addEventListener("pointermove", (ev) => { aim.x = ev.clientX / innerWidth * 2 - 1; aim.y = ev.clientY / innerHeight * 2 - 1; }, { passive: true });
  const loop = () => { raf = 0; if (!engine || !visible || document.hidden) return; look.x += (aim.x - look.x) * 0.05; look.y += (aim.y - look.y) * 0.05; engine.frame((performance.now() - t0) / 1000, look); raf = requestAnimationFrame(loop); };
  const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };
  const size = () => { const r = wrap.getBoundingClientRect(); if (engine && r.width) { engine.resize(r.width, r.height); kick(); } };
  const start = async () => {
    try {
      const THREE = await import(THREE_URL);
      engine = createEngine(THREE, canvas);
      size(); engine.frame(0, look);
      new IntersectionObserver(([en]) => { visible = en.isIntersecting; kick(); }).observe(wrap);
      new ResizeObserver(size).observe(wrap);
      document.addEventListener("visibilitychange", kick);
      requestAnimationFrame(() => wrap.setAttribute("data-mode", "live"));
      kick();
    } catch (err) { still(); }
  };
  const idle = (fn) => ("requestIdleCallback" in window ? requestIdleCallback(fn, { timeout: 2500 }) : setTimeout(fn, 600));
  if (document.readyState === "complete") idle(start); else addEventListener("load", () => idle(start), { once: true });
})();
