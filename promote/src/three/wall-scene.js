import * as THREE from "three";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { fontsReady, wallBackTexture, wallPanelTexture } from "./textures.js";

gsap.registerPlugin(ScrollTrigger);

/*
  "Walk inside the flyer wall": the camera stands inside a ring of real flyers.
  Drag to turn the ring (with inertia); hovering lifts a flyer toward you and
  flips it to show who they are; a click flies the camera into it and opens
  that talent's website.
*/

const COLS = 14,
  ROWS = 2,
  RADIUS = 5.2,
  PANEL_W = 1.5,
  PANEL_H = 1.875,
  ROW_GAP = 0.16;

const panelVertex = /* glsl */ `
  uniform float uRadius;
  varying vec2 vUv;
  varying float vDepth;
  void main() {
    vUv = uv;
    // bend each flat panel onto the ring so the wall reads as one curved surface
    vec3 p = position;
    float a = p.x / uRadius;
    p.x = sin(a) * uRadius;
    p.z += uRadius - cos(a) * uRadius;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vDepth = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;
const panelFragment = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uHover, uDim, uOpacity;
  uniform vec3 uFog;
  varying vec2 vUv;
  varying float vDepth;
  void main() {
    vec3 col = texture2D(uMap, vUv).rgb;
    // rounded corners
    vec2 q = abs(vUv - 0.5) * vec2(1.0, 1.25) - vec2(0.47, 0.595);
    float corner = length(max(q, 0.0)) - 0.03;
    if (corner > 0.0) discard;
    col *= mix(1.0, 0.72, uDim);
    col += vec3(1.0, 0.55, 0.25) * uHover * 0.08;
    // depth fog toward the page colour so the ring dissolves at its edges
    float fog = smoothstep(4.0, 10.5, vDepth);
    col = mix(col, uFog, fog * 0.92);
    gl_FragColor = vec4(col, uOpacity);
  }
`;

/**
 * @param {HTMLElement} host
 * @param {{ items: Array<{image?: string, title: string, subtitle?: string, href: string, invitation?: boolean, accent?: string}>,
 *           fog: string, onOpen: (href: string) => void, onReady?: () => void, onHover?: (item|null) => void }} opts
 */
export async function createWallScene(host, { items, fog = "#f6f0e6", onOpen, onReady, onHover }) {
  await fontsReady();
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.setAttribute("aria-hidden", "true");
  renderer.domElement.className = "block h-full w-full touch-pan-y";
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 40);
  camera.position.set(0, 0.05, 0.6);
  const ring = new THREE.Group();
  scene.add(ring);

  const fogColor = new THREE.Color(fog);
  const textureCache = new Map();
  const panels = [],
    cards = [];
  const panelGeometry = new THREE.PlaneGeometry(PANEL_W, PANEL_H, 16, 1);
  const total = COLS * ROWS;
  for (let i = 0; i < total; i++) {
    const row = i % ROWS,
      col = Math.floor(i / ROWS);
    const item = items[i % items.length];
    const key = item.image || item.title;
    if (!textureCache.has(key)) textureCache.set(key, wallPanelTexture(item));
    const makeMaterial = () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uMap: { value: null },
          uRadius: { value: RADIUS },
          uHover: { value: 0 },
          uDim: { value: 0 },
          uOpacity: { value: 0 },
          uFog: { value: fogColor },
        },
        vertexShader: panelVertex,
        fragmentShader: panelFragment,
        transparent: true,
        side: THREE.FrontSide,
      });
    const front = new THREE.Mesh(panelGeometry, makeMaterial()),
      back = new THREE.Mesh(panelGeometry, makeMaterial());
    back.rotation.y = Math.PI;
    back.position.z = -0.004;
    const card = new THREE.Group(); // flips on hover
    card.add(front, back);
    const angle = (col / COLS) * Math.PI * 2 + (row ? Math.PI / COLS : 0);
    const holder = new THREE.Group();
    holder.rotation.y = angle;
    card.position.set(0, (row ? -1 : 1) * (PANEL_H / 2 + ROW_GAP / 2), -RADIUS);
    holder.add(card);
    ring.add(holder);
    card.userData = { item, lift: 0, flip: 0, faces: [front, back] };
    front.userData.card = back.userData.card = card;
    panels.push(front, back);
    cards.push(card);
    const backKey = "back:" + key;
    if (!textureCache.has(backKey)) textureCache.set(backKey, Promise.resolve(wallBackTexture(item)));
    textureCache.get(key).then((tex) => {
      front.material.uniforms.uMap.value = tex;
      gsap.to(front.material.uniforms.uOpacity, { value: 1, duration: 0.9, delay: 0.02 * i, ease: "power2.out" });
    });
    textureCache.get(backKey).then((tex) => {
      back.material.uniforms.uMap.value = tex;
      back.material.uniforms.uOpacity.value = 1;
    });
  }
  await Promise.all(textureCache.values());

  /* --- sizing --- */
  const el = renderer.domElement;
  const resize = () => {
    const w = host.clientWidth,
      h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = camera.aspect < 1 ? 68 : 52;
    camera.updateProjectionMatrix();
  };
  resize();

  const raycaster = new THREE.Raycaster(),
    pointerNdc = new THREE.Vector2(9, 9);
  const toNdc = (e) => {
    const r = el.getBoundingClientRect();
    return new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  };

  /* --- drag with inertia, gentle drift when idle, a nudge from page scroll --- */
  const spin = { angle: 0, velocity: 0 };
  let dragging = false,
    lastX = 0,
    lastT = 0,
    moved = 0,
    idle = 0.0011;
  const down = (e) => {
    dragging = true;
    moved = 0;
    lastX = e.clientX;
    lastT = performance.now();
    el.setPointerCapture?.(e.pointerId);
    host.dataset.dragging = "true";
    gsap.killTweensOf(spin);
  };
  const move = (e) => {
    pointerNdc.copy(toNdc(e));
    if (!dragging) return;
    const dx = e.clientX - lastX,
      now = performance.now();
    moved += Math.abs(dx);
    spin.angle += dx * 0.0042;
    spin.velocity = (dx * 0.0042) / Math.max(1, now - lastT) * 16;
    lastX = e.clientX;
    lastT = now;
  };
  const up = () => {
    if (!dragging) return;
    dragging = false;
    delete host.dataset.dragging;
    // inertia: let the ring glide to a stop
    gsap.to(spin, { angle: spin.angle + spin.velocity * 22, duration: 1.6, ease: "power3.out" });
    spin.velocity = 0;
  };
  el.addEventListener("pointerdown", down);
  el.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
  el.addEventListener("pointerleave", () => {
    pointerNdc.set(9, 9);
  });

  const scrollNudge = { value: 0 };
  const st = ScrollTrigger.create({
    trigger: host,
    start: "top bottom",
    end: "bottom top",
    scrub: 1,
    onUpdate: (self) => (scrollNudge.value = self.progress * 1.4),
  });

  /* --- hover + open --- */
  let hovered = null,
    opening = false;
  const setHover = (mesh) => {
    const card = mesh ? mesh.userData.card : null;
    if (hovered === card) return;
    if (hovered) {
      gsap.to(hovered.userData, { lift: 0, flip: 0, duration: 0.7, ease: "power3.inOut" });
      hovered.userData.faces.forEach((f) => gsap.to(f.material.uniforms.uHover, { value: 0, duration: 0.4 }));
    }
    hovered = card;
    el.style.cursor = card ? "pointer" : "grab";
    cards.forEach((c) =>
      c.userData.faces.forEach((f) => gsap.to(f.material.uniforms.uDim, { value: card && c !== card ? 1 : 0, duration: 0.5 })),
    );
    if (card) {
      gsap.to(card.userData, { lift: 1, flip: 1, duration: 0.85, ease: "back.out(1.3)" });
      card.userData.faces.forEach((f) => gsap.to(f.material.uniforms.uHover, { value: 1, duration: 0.4 }));
    }
    onHover?.(card ? card.userData.item : null);
  };
  const click = (e) => {
    if (moved > 6 || opening) return;
    // taps on touch screens arrive without a hover, so find the flyer here
    raycaster.setFromCamera(toNdc(e), camera);
    const picked = raycaster.intersectObjects(panels, false)[0]?.object;
    if (!picked) return;
    opening = true;
    setHover(picked);
    const item = picked.userData.card.userData.item;
    const target = new THREE.Vector3();
    picked.getWorldPosition(target);
    const look = { x: camera.position.x, y: camera.position.y, z: camera.position.z };
    const dir = target.clone().sub(camera.position).normalize();
    const end = target.clone().addScaledVector(dir, -1.15);
    gsap.timeline({ onComplete: () => onOpen(item.href) })
      .to(look, {
        x: end.x,
        y: end.y,
        z: end.z,
        duration: 0.9,
        ease: "power3.inOut",
        onUpdate: () => {
          camera.position.set(look.x, look.y, look.z);
          camera.lookAt(target);
        },
      })
      .to(camera, { fov: 30, duration: 0.9, ease: "power3.inOut", onUpdate: () => camera.updateProjectionMatrix() }, 0);
  };
  el.addEventListener("click", click);

  /* --- render only while on screen --- */
  let visible = false,
    frame = 0;
  const io = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting), { rootMargin: "120px" });
  io.observe(host);
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  const timer = new THREE.Timer();
  const loop = (now) => {
    frame = requestAnimationFrame(loop);
    if (!visible || document.hidden) return;
    timer.update(now);
    const t = timer.getElapsed();
    if (!dragging && !hovered && !opening) spin.angle += idle;
    ring.rotation.y = spin.angle + scrollNudge.value;
    if (!opening) {
      camera.position.x = Math.sin(t * 0.25) * 0.08;
      camera.lookAt(0, 0, -RADIUS);
      raycaster.setFromCamera(pointerNdc, camera);
      const hit = dragging ? null : raycaster.intersectObjects(panels, false)[0]?.object || null;
      setHover(hit && hit.userData.card.userData.faces[0].material.uniforms.uOpacity.value > 0.5 ? hit : null);
    }
    for (const c of cards) {
      c.position.z = -RADIUS + c.userData.lift * 0.6;
      c.rotation.y = c.userData.flip * Math.PI;
      c.scale.setScalar(1 + c.userData.lift * 0.05);
    }
    renderer.render(scene, camera);
  };
  el.style.cursor = "grab";
  loop();
  onReady?.();

  return () => {
    cancelAnimationFrame(frame);
    io.disconnect();
    ro.disconnect();
    st.kill();
    window.removeEventListener("pointerup", up);
    gsap.killTweensOf(spin);
    panelGeometry.dispose();
    for (const p of panels) p.material.dispose();
    for (const c of cards) gsap.killTweensOf(c.userData);
    textureCache.forEach((promise) => promise.then((tex) => tex.dispose()));
    renderer.dispose();
    renderer.domElement.remove();
  };
}
