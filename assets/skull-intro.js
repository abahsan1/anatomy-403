// Homepage intro: a 3D skull on a black stage. The count shows the model loading; scrolling opens the jaw,
// the camera moves into the mouth and the stage fades to the site underneath (the intro overlaps the hero by one screen).
// Model: "Human Skull" by CDmir, CC0, opengameart.org/content/human-skull-0 (jaw split off and hinged at the condyles).
// Shown once per browser session; skipped under reduced motion or if WebGL / the module fails.
const intro = document.getElementById("skull-intro");
if (!intro) throw 0; // already removed (seen this session)
const done = () => { intro.remove(); try { sessionStorage.setItem("a403-skull", "1"); } catch (e) {} };
let seen = false; try { seen = sessionStorage.getItem("a403-skull") === "1"; } catch (e) {}
if (!intro) {} else if (seen || matchMedia("(prefers-reduced-motion: reduce)").matches) intro.remove(); else start().catch(() => intro.remove());

async function start() {
  const THREE = await import("https://esm.sh/three@0.160.0");
  const { GLTFLoader } = await import("https://esm.sh/three@0.160.0/examples/jsm/loaders/GLTFLoader.js?deps=three@0.160.0");
  const stage = intro.querySelector(".skull-stage"), cv = intro.querySelector("canvas"), pct = intro.querySelector(".skull-pct"), hint = intro.querySelector(".skull-hint");
  const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.01, 100);
  scene.add(new THREE.HemisphereLight(0xcfc4ff, 0x0b0a1a, 0.9));
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(2, 3, 4); scene.add(key);
  const rim = new THREE.DirectionalLight(0x7b4dff, 5); rim.position.set(-3, 1.5, -3); scene.add(rim);
  const rim2 = new THREE.DirectionalLight(0x5b2fd0, 3); rim2.position.set(3, -1, -2); scene.add(rim2);

  const gltf = await new Promise((res, rej) => new GLTFLoader().load("/assets/skull.glb", res,
    e => { if (e.total) pct.textContent = Math.round(e.loaded / e.total * 100) + "%"; }, rej));
  const skull = gltf.scene, jaw = skull.getObjectByName("Jaw");
  const box = new THREE.Box3().setFromObject(skull), c = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3()).length();
  skull.position.sub(c); const rig = new THREE.Group(); rig.add(skull); scene.add(rig);
  // the mouth: between the teeth, in front of the face (in rig space)
  const jb = new THREE.Box3().setFromObject(jaw), mouth = new THREE.Vector3(0, jb.min.y + 0.58 * (jb.max.y - jb.min.y), jb.max.z);
  pct.textContent = "100%"; intro.classList.add("ready");

  const fit = () => { const w = stage.clientWidth, h = stage.clientHeight; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); draw(); };
  const ease = t => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
  const span = t => (a, b) => ease((t - a) / (b - a));
  let last = -1, t0 = performance.now(), idle = 0;
  function draw() {
    const travel = intro.offsetHeight - innerHeight, p = travel > 0 ? Math.min(1, Math.max(0, scrollY / travel)) : 1, s = span(p);
    jaw.rotation.x = 0.5 * s(0.05, 0.45);
    rig.rotation.x = -0.12 * s(0.05, 0.45) + 0.03 * Math.sin(idle * 0.6);
    rig.rotation.y = 0.35 * (1 - s(0, 0.4)) + 0.05 * Math.sin(idle * 0.4);
    const d = s(0.4, 0.92), far = size * 1.25, near = 0.02;
    rig.updateMatrixWorld(); const look = new THREE.Vector3(0, 0, 0).lerp(rig.localToWorld(mouth.clone()), d);
    cam.position.set(look.x, look.y + 0.15 * (1 - d), look.z + far + (near - far) * d);
    cam.lookAt(look);
    stage.style.opacity = String(1 - s(0.82, 1));
    stage.style.pointerEvents = p > 0.9 ? "none" : "";
    hint.style.opacity = String(1 - s(0, 0.08));
    r.render(scene, cam);
    if (p >= 1 && last < 1) setTimeout(() => { if (scrollY >= travel) { const y = scrollY - travel; done(); scrollTo(0, y); } }, 50);
    last = p;
  }
  let raf = 0; const tick = now => { idle = (now - t0) / 1000; draw(); raf = intro.isConnected && !document.hidden ? requestAnimationFrame(tick) : 0; };
  addEventListener("resize", fit); fit(); raf = requestAnimationFrame(tick);
  document.addEventListener("visibilitychange", () => { if (!document.hidden && !raf && intro.isConnected) raf = requestAnimationFrame(tick); });
  intro.querySelector(".skull-skip").addEventListener("click", () => { const travel = intro.offsetHeight - innerHeight; done(); scrollTo(0, Math.max(0, scrollY - travel)); });
}
