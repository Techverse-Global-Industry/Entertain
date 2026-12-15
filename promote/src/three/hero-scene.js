import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { BokehPass } from "three/examples/jsm/postprocessing/BokehPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { SMAAPass } from "three/examples/jsm/postprocessing/SMAAPass.js";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { fontsReady, loadImage, phoneScreenTexture, softDot, ticketTextures } from "./textures.js";

gsap.registerPlugin(ScrollTrigger);

/*
  "The lights go down" — a filmed scroll story in four acts.
  The page is the theatre: the flyer drops in on a wire as the spotlight flickers
  on. On scroll the house lights dim onto a polished stage, the camera moves like
  a film camera, the flyer letter-folds into a ticket, a real QR code prints, the
  stub tears and flies into a phone that lights up with the business's app.
*/

const W = 1.6,
  H = 2.0,
  FLOOR_Y = -1.5;

/* ---------------------------------------------------------------- shaders */
const foldGlsl = /* glsl */ `
  uniform float uTime, uSway, uFoldTop, uFoldBottom, uH;
  vec3 foldP(vec3 p) {
    float c1 = uH / 6.0, c0 = -uH / 6.0;
    float t = uFoldTop * 3.11, b = uFoldBottom * 3.13;
    if (p.y > c1) { float d = p.y - c1; p.y = c1 + d * cos(t); p.z += d * sin(t) + 0.014 * uFoldTop; }
    else if (p.y < c0) { float d = c0 - p.y; p.y = c0 - d * cos(b); p.z += d * sin(b) + 0.007 * uFoldBottom; }
    float sway = uSway * (1.0 - max(uFoldTop, uFoldBottom));
    p.z += sin(uTime * 1.3 + p.y * 2.2 + p.x * 0.8) * 0.03 * sway;
    p.x += sin(uTime * 0.8 + p.y * 1.4) * 0.012 * sway;
    return p;
  }
  vec3 foldN(vec3 p) {
    float c1 = uH / 6.0, c0 = -uH / 6.0;
    float t = uFoldTop * 3.11, b = uFoldBottom * 3.13;
    if (p.y > c1) return vec3(0.0, -sin(t), cos(t));
    if (p.y < c0) return vec3(0.0, sin(b), cos(b));
    return vec3(0.0, 0.0, 1.0);
  }
`;

/** Physically lit paper that folds (and casts a matching shadow). */
function foldingPaper(map, uniforms, paper) {
  const injectVertex = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${foldGlsl}`)
      .replace(
        "#include <beginnormal_vertex>",
        `vec3 objectNormal = foldN(position);\n#ifdef USE_TANGENT\nvec3 objectTangent = vec3(tangent.xyz);\n#endif`,
      )
      .replace("#include <begin_vertex>", "vec3 transformed = foldP(position);");
  };
  const material = new THREE.MeshStandardMaterial({ map, roughness: 0.82, metalness: 0, side: THREE.DoubleSide });
  material.onBeforeCompile = (shader) => {
    injectVertex(shader);
    shader.uniforms.uPaper = { value: paper };
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec3 uPaper;")
      .replace("#include <map_fragment>", "#include <map_fragment>\nif (!gl_FrontFacing) diffuseColor.rgb = uPaper;");
  };
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  depth.onBeforeCompile = injectVertex;
  return { material, depth };
}

/** Ticket paper: blank until a print head sweeps across, with a glowing ink line. */
function ticketPaper(blank, printed, uniforms, paper) {
  const material = new THREE.MeshStandardMaterial({ map: printed, roughness: 0.78, side: THREE.DoubleSide, alphaTest: 0.5 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, { uBlank: { value: blank }, uPaper: { value: paper } });
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        uniform sampler2D uBlank; uniform float uPrint; uniform vec3 uInk, uPaper;
        float hash12(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }`,
      )
      .replace(
        "#include <map_fragment>",
        `vec4 blankC = texture2D(uBlank, vMapUv);
        vec4 printC = texture2D(map, vMapUv);
        float edge = vMapUv.x + (hash12(floor(vMapUv * vec2(90.0, 14.0))) - 0.5) * 0.03;
        float head = uPrint * 1.08;
        float inked = 1.0 - smoothstep(head - 0.02, head, edge);
        diffuseColor *= mix(blankC, printC, inked);
        if (!gl_FrontFacing) diffuseColor.rgb = uPaper;
        float printGlow = exp(-abs(edge - head) * 70.0) * step(0.001, uPrint) * (1.0 - step(0.999, uPrint));`,
      )
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += uInk * printGlow * 4.0;");
  };
  return material;
}

const beamShader = {
  vertex: /* glsl */ `
    varying float vH; varying float vRim;
    void main() {
      vH = uv.y;
      vec3 n = normalize(normalMatrix * normal);
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      vRim = abs(dot(n, normalize(-mv.xyz)));
      gl_Position = projectionMatrix * mv;
    }`,
  fragment: /* glsl */ `
    uniform float uIntensity; uniform vec3 uColor;
    varying float vH; varying float vRim;
    void main() {
      float a = pow(vRim, 2.0) * pow(vH, 1.4) * uIntensity;
      gl_FragColor = vec4(uColor * a, a);
    }`,
};

/** Grain, vignette and a touch of lens fringing — the "shot on film" finish. */
const FilmShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uGrain: { value: 0.01 },
    uVignette: { value: 0 },
    uAberration: { value: 0 },
  },
  vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse; uniform float uTime, uGrain, uVignette, uAberration;
    varying vec2 vUv;
    float rand(vec2 co) { return fract(sin(dot(co, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      vec2 d = vUv - 0.5;
      float r = dot(d, d);
      vec2 off = d * uAberration * r;
      vec4 c = vec4(texture2D(tDiffuse, vUv + off).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - off).b, 1.0);
      c.rgb *= 1.0 - uVignette * smoothstep(0.08, 0.7, r * 2.2);
      c.rgb += (rand(vUv * vec2(1931.0, 1087.0) + fract(uTime * 7.31)) - 0.5) * uGrain;
      gl_FragColor = c;
    }`,
};

const reflectorShader = {
  name: "StageFloor",
  uniforms: {
    color: { value: null },
    tDiffuse: { value: null },
    textureMatrix: { value: null },
    uOpacity: { value: 0 },
  },
  vertexShader: /* glsl */ `
    uniform mat4 textureMatrix;
    varying vec4 vUv; varying vec2 vPos;
    void main() {
      vUv = textureMatrix * vec4(position, 1.0);
      vPos = position.xy;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: /* glsl */ `
    uniform vec3 color; uniform sampler2D tDiffuse; uniform float uOpacity;
    varying vec4 vUv; varying vec2 vPos;
    void main() {
      vec4 base = texture2DProj(tDiffuse, vUv);
      float fade = 1.0 - smoothstep(0.6, 4.2, length(vPos * vec2(0.8, 1.2)));
      gl_FragColor = vec4(base.rgb * color, uOpacity * fade);
    }`,
};

/* ------------------------------------------------------------ the scene */
/**
 * @param {HTMLElement} host
 * @param {object} o
 * @param {HTMLElement} o.section        the pinned section
 * @param {object} o.business            featured business (name, tagline, accent, avatar, slug, flyer)
 * @param {"high"|"mid"} o.tier
 * @param {boolean} o.wide               copy sits left of the stage (desktop) or above it (phones)
 * @param {string} o.paper               page colour the stage starts from
 * @param {(tl: gsap.core.Timeline) => void} o.extendTimeline
 * @param {number} o.headerOffset
 * @param {() => void} o.onReady
 */
export async function createHeroScene(host, o) {
  const { section, business = {}, tier = "mid", wide = true, paper = "#f6f0e6", extendTimeline, headerOffset = 72, onReady } = o;
  const high = tier === "high";
  await fontsReady();

  /* renderer + post */
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
  let dpr = Math.min(window.devicePixelRatio, high || !wide ? 1.5 : 1.25);
  renderer.setPixelRatio(dpr);
  renderer.toneMapping = THREE.NoToneMapping; // keeps the page colour exact where the stage meets the page
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.domElement.setAttribute("aria-hidden", "true");
  renderer.domElement.className = "block h-full w-full";
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const paperColor = new THREE.Color(paper),
    stageColor = new THREE.Color("#070605"),
    bg = paperColor.clone();
  scene.background = bg;
  scene.fog = new THREE.Fog(bg.clone(), 9, 19);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);

  // (bloom needs a single-sampled buffer, so edges are smoothed by SMAA/FXAA at the end instead of MSAA)
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bokeh = high ? new BokehPass(scene, camera, { focus: 6, aperture: 0.00018, maxblur: 0.007 }) : null;
  if (bokeh) composer.addPass(bokeh);
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0, 0.65, 0.82);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const film = new ShaderPass(FilmShader); // after colour conversion, so grain is even across shadows
  composer.addPass(film);
  if (high) composer.addPass(new SMAAPass()); // phones already render at high pixel density

  /* uniforms shared by the paper */
  const foldUniforms = {
    uTime: { value: 0 },
    uSway: { value: 1 },
    uFoldTop: { value: 0 },
    uFoldBottom: { value: 0 },
    uH: { value: H },
  };
  const printUniforms = { uPrint: { value: 0 }, uInk: { value: new THREE.Color("#ff8a4c") } };
  const paperBack = new THREE.Color("#efe4d2");

  /* stage + lights */
  const stage = new THREE.Group();
  scene.add(stage);
  const ambient = new THREE.AmbientLight("#fff4e6", 0.9);
  scene.add(ambient);
  const rim = new THREE.DirectionalLight("#a9aef0", 0.25);
  rim.position.set(3, 1.5, -3);
  scene.add(rim);
  const spot = new THREE.SpotLight("#ffd7a8", 0.4, 0, 0.6, 0.6, 0);
  spot.position.set(-1.6, 4.6, 1.6);
  spot.target.position.set(-0.15, -0.1, 0.1);
  spot.castShadow = true;
  spot.shadow.mapSize.setScalar(high ? 2048 : 1024);
  spot.shadow.bias = -0.0004;
  spot.shadow.normalBias = 0.02;
  spot.shadow.radius = 4;
  spot.shadow.camera.near = 1;
  spot.shadow.camera.far = 14;
  scene.add(spot, spot.target);

  /* Act 1 — the flyer, hung on a wire */
  const flyerImage = await loadImage(business.flyer || "/media/henry-soiree.jpeg");
  const flyerMap = new THREE.Texture(flyerImage || undefined);
  flyerMap.colorSpace = THREE.SRGBColorSpace;
  flyerMap.anisotropy = 8;
  flyerMap.needsUpdate = true;
  const flyerMat = foldingPaper(flyerMap, foldUniforms, paperBack);
  const flyer = new THREE.Mesh(new THREE.PlaneGeometry(W, H, 24, 90), flyerMat.material);
  flyer.customDepthMaterial = flyerMat.depth;
  flyer.castShadow = true;
  const hanger = new THREE.Group(); // drops in on the wire
  hanger.add(flyer);
  const wireMat = new THREE.MeshBasicMaterial({ color: "#3b322b", transparent: true, opacity: 0.85 });
  const clipMat = new THREE.MeshStandardMaterial({ color: "#2a241f", metalness: 0.7, roughness: 0.3 });
  for (const x of [-W * 0.32, W * 0.32]) {
    const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 6, 6), wireMat);
    wire.position.set(x, H / 2 + 3, -0.01);
    hanger.add(wire);
    const clip = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.05, 0.03), clipMat);
    clip.position.set(x, H / 2 - 0.01, 0.012);
    hanger.add(clip);
  }
  stage.add(hanger);

  /* Acts 2–3 — the ticket (main part + stub on a hinge) */
  const tickets = ticketTextures({ url: `${window.location.origin}/p/${business.slug || "mchenry"}`, name: business.name || "MC Henry" });
  tickets.blank.colorSpace = tickets.printed.colorSpace = THREE.SRGBColorSpace;
  const TH = H / 3,
    mainW = W * tickets.perforation,
    stubW = W - mainW;
  const pieceGeometry = (width, u0, u1) => {
    const g = new THREE.PlaneGeometry(width, TH, 8, 2);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, u0 + uv.getX(i) * (u1 - u0));
    return g;
  };
  const ticketMat = ticketPaper(tickets.blank, tickets.printed, printUniforms, paperBack);
  const ticket = new THREE.Group();
  const ticketMain = new THREE.Mesh(pieceGeometry(mainW, 0, tickets.perforation), ticketMat);
  ticketMain.position.x = -W / 2 + mainW / 2;
  const stubPivot = new THREE.Group();
  stubPivot.position.x = -W / 2 + mainW;
  const ticketStub = new THREE.Mesh(pieceGeometry(stubW, tickets.perforation, 1), ticketMat);
  ticketStub.position.x = stubW / 2;
  const ticketDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide, map: tickets.blank, alphaTest: 0.5 });
  for (const m of [ticketMain, ticketStub]) {
    m.castShadow = true;
    m.customDepthMaterial = ticketDepth;
  }
  stubPivot.add(ticketStub);
  ticket.add(ticketMain, stubPivot);
  ticket.visible = false;
  stage.add(ticket);

  /* Act 4 — the phone */
  const phone = new THREE.Group();
  const body = new THREE.Mesh(
    new RoundedBoxGeometry(0.98, 2.02, 0.1, 6, 0.13),
    new THREE.MeshStandardMaterial({ color: "#1b1714", metalness: 0.6, roughness: 0.3 }),
  );
  body.castShadow = true;
  const screenTex = await phoneScreenTexture({
    name: business.name || "MC Henry",
    tagline: business.tagline || "Fine Boy Wey Mumu",
    accent: business.accent || "#c5f36b",
    avatar: business.avatar || "/media/henry-identity.jpeg",
  });
  const screenMat = new THREE.MeshBasicMaterial({ map: screenTex, color: new THREE.Color(0.04, 0.04, 0.04) });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 1.9), screenMat);
  screen.position.z = 0.052;
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 3.8),
    new THREE.MeshBasicMaterial({ map: softDot("197,243,107"), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }),
  );
  glow.position.z = -0.25;
  const screenLight = new THREE.PointLight(business.accent || "#c5f36b", 0, 3, 1.4); // the screen lights the phone's edges
  screenLight.position.set(0, 0, 0.6);
  phone.add(glow, body, screen, screenLight);
  phone.visible = false;
  stage.add(phone);

  /* the polished stage floor (a mirror on strong devices) with real shadows */
  const floorGroup = new THREE.Group();
  floorGroup.position.y = FLOOR_Y;
  const glossy = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 12),
    new THREE.MeshStandardMaterial({ color: "#0d0a08", roughness: 0.32, metalness: 0.15, transparent: true, opacity: 0, depthWrite: false }),
  );
  glossy.rotation.x = -Math.PI / 2;
  floorGroup.add(glossy);
  let reflector = null;
  if (high) {
    reflector = new Reflector(new THREE.PlaneGeometry(10, 7), {
      shader: reflectorShader,
      color: 0x8a7d72,
      textureWidth: 1024,
      textureHeight: 1024,
      multisample: 0,
    });
    reflector.material.transparent = true;
    reflector.material.depthWrite = false;
    reflector.rotation.x = -Math.PI / 2;
    reflector.position.y = 0.001;
    floorGroup.add(reflector);
  }
  const shadowFloor = new THREE.Mesh(new THREE.PlaneGeometry(16, 12), new THREE.ShadowMaterial({ opacity: 0, transparent: true, depthWrite: false }));
  shadowFloor.rotation.x = -Math.PI / 2;
  shadowFloor.position.y = 0.003;
  shadowFloor.receiveShadow = true;
  floorGroup.add(shadowFloor);
  scene.add(floorGroup);

  /* the beam you can see, and dust drifting through it */
  const beamDir = spot.target.position.clone().sub(spot.position).normalize();
  const beamLen = spot.position.distanceTo(spot.target.position) + 1.4;
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 1.9, beamLen, 64, 1, true),
    new THREE.ShaderMaterial({
      uniforms: { uIntensity: { value: 0 }, uColor: { value: new THREE.Color("#ffcf9a") } },
      vertexShader: beamShader.vertex,
      fragmentShader: beamShader.fragment,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    }),
  );
  beam.position.copy(spot.position).addScaledVector(beamDir, beamLen / 2);
  beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), beamDir);
  scene.add(beam);
  const DUST = high ? 700 : 380;
  const dustPos = new Float32Array(DUST * 3),
    dustSeed = new Float32Array(DUST);
  for (let i = 0; i < DUST; i++) {
    const t = Math.random(),
      r = Math.sqrt(Math.random()) * (0.1 + 1.6 * t),
      a = Math.random() * Math.PI * 2;
    const p = spot.position.clone().addScaledVector(beamDir, t * beamLen);
    dustPos.set([p.x + Math.cos(a) * r, p.y + Math.sin(a) * r * 0.4, p.z + Math.sin(a) * r], i * 3);
    dustSeed[i] = Math.random() * 100;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({ size: 0.03, map: softDot(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }),
  );
  scene.add(dust);

  /* layout: the story happens around the origin; a lens shift frames it beside or below the copy */
  const TICKET_AT = new THREE.Vector3(0.15, 0.3, 0.25),
    PHONE_AT = new THREE.Vector3(wide ? 1.45 : 0.85, wide ? -0.4 : -0.55, 0.6);
  const zoom = wide ? 1 : 1.45;
  const resize = () => {
    const w = host.clientWidth,
      h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    bloom.resolution.set(w / (high ? 2 : 3), h / (high ? 2 : 3));
    camera.aspect = w / h;
    if (wide) camera.setViewOffset(w, h, -w * 0.17, 0, w, h);
    else camera.setViewOffset(w, h, 0, -h * 0.2, w, h);
    camera.updateProjectionMatrix();
  };

  /* story state, all driven by GSAP */
  const state = { dark: wide ? 0 : 1, foldBottom: 0, foldTop: 0, ticket: 0, print: 0, tear: 0, phoneIn: 0, fly: 0, screen: 0, exit: 0 };
  const intro = { drop: 0, light: 0 };
  // camera keyframes: [position, look-at target]
  const K = [
    [[0, 0.15, 7.4], [0, 0.0, 0]], // rest
    [[-0.5, -0.95, 5.6], [0, 0.25, 0]], // from the crowd, looking up
    [[-2.0, 0.35, 5.4], [0, 0, 0]], // orbit the fold
    [[-0.6, 0.65, 4.4], [0.15, 0.3, 0.25]], // close on the printing ticket
    [[0.6, 0.45, 4.8], [0.6, 0.05, 0.4]], // follow the stub
    [[1.1, 0.15, 4.6], [1.35, -0.35, 0.6]], // the phone lights up
    [[0.3, 0.25, 6.8], [0.45, -0.05, 0.2]], // pull back
  ];
  const camTo = (i) => ({ px: K[i][0][0], py: K[i][0][1], pz: K[i][0][2], tx: K[i][1][0], ty: K[i][1][1], tz: K[i][1][2] });
  const cam = camTo(0);

  const screenWorld = new THREE.Vector3(),
    stubStart = new THREE.Vector3(),
    stubEnd = new THREE.Vector3();
  let phoneBaseY = 0;
  function apply() {
    const d = state.dark;
    bg.copy(paperColor).lerp(stageColor, d);
    scene.fog.color.copy(bg);
    // house lights vs the spotlight (with the intro's flicker)
    ambient.intensity = THREE.MathUtils.lerp(1.12, 0.14, d) * (0.3 + 0.7 * intro.light);
    spot.intensity = THREE.MathUtils.lerp(0.32, 2.8, d) * intro.light;
    rim.intensity = THREE.MathUtils.lerp(0.2, 2.4, d);
    beam.material.uniforms.uIntensity.value = (0.06 + d * 0.62) * intro.light;
    dust.material.opacity = (0.12 + d * 0.88) * intro.light;
    glossy.material.opacity = d * 0.96;
    if (reflector) reflector.material.uniforms.uOpacity.value = d * 0.55;
    shadowFloor.material.opacity = d * 0.55 * intro.light;
    bloom.strength = 0.06 + d * 0.75;
    bloom.threshold = THREE.MathUtils.lerp(0.97, 0.72, d);
    film.uniforms.uVignette.value = d * 0.75;
    film.uniforms.uAberration.value = d * 0.012;
    film.uniforms.uGrain.value = 0.012 + d * 0.022;

    hanger.position.y = (1 - intro.drop) * 3.4;
    foldUniforms.uFoldBottom.value = state.foldBottom;
    foldUniforms.uFoldTop.value = state.foldTop;
    wireMat.opacity = 0.85 * (1 - Math.min(1, state.foldBottom * 2));

    const folded = state.ticket > 0;
    hanger.visible = !folded;
    ticket.visible = folded;
    ticket.position.set(TICKET_AT.x * state.ticket, TICKET_AT.y * state.ticket, 0.016 + TICKET_AT.z * state.ticket);
    ticket.rotation.set(-0.1 * state.ticket, -0.2 * (1 - state.ticket) + 0.12 * state.ticket, -0.05 * state.ticket);
    printUniforms.uPrint.value = state.print;
    // once the stub is on its way, the rest of the ticket flutters down onto the stage floor
    const e = state.exit;
    const floorLocal = FLOOR_Y - TICKET_AT.y + 0.012;
    ticketMain.position.set(-W / 2 + mainW / 2 + e * 0.35 + Math.sin(e * Math.PI * 2) * 0.18, THREE.MathUtils.lerp(0, floorLocal, e), -e * 1.1);
    ticketMain.rotation.set(-e * (Math.PI / 2 - 0.1) + Math.sin(e * Math.PI * 3) * 0.25 * (1 - e), e * 0.5, Math.sin(e * Math.PI * 2) * 0.3 * (1 - e));

    phone.visible = state.phoneIn > 0.001;
    const rise = 1 - state.phoneIn;
    phoneBaseY = PHONE_AT.y - rise * 3.4;
    phone.position.set(PHONE_AT.x, phoneBaseY, PHONE_AT.z);
    phone.rotation.set(0.12 * rise, -0.35 - rise * 0.6, 0.06);
    screenMat.color.setScalar(0.04 + 1.3 * state.screen);
    glow.material.opacity = state.screen * 0.5;
    screenLight.intensity = state.screen * 2.2;

    stubPivot.rotation.y = -state.tear * 0.5;
    stubPivot.rotation.z = state.tear * 0.12;
    const f = state.fly;
    if (f > 0) {
      stage.updateMatrixWorld(true);
      screen.getWorldPosition(screenWorld);
      stubEnd.copy(stubPivot.worldToLocal(screenWorld.clone()));
      stubStart.set(stubW / 2, 0, 0);
      ticketStub.position.lerpVectors(stubStart, stubEnd, f);
      ticketStub.position.y += Math.sin(f * Math.PI) * 0.9;
      ticketStub.position.z += Math.sin(f * Math.PI) * 0.6;
      ticketStub.rotation.set(f * 0.25, -f * Math.PI * 2, f * 0.15);
      ticketStub.scale.setScalar(1 - f * 0.72);
      ticketStub.visible = f < 0.985;
    } else {
      ticketStub.position.set(stubW / 2, 0, 0);
      ticketStub.rotation.set(0, 0, 0);
      ticketStub.scale.setScalar(1);
      ticketStub.visible = true;
    }
  }

  /* the scroll story */
  const tl = gsap.timeline({
    defaults: { ease: "none" },
    onUpdate: apply,
    scrollTrigger: {
      trigger: section,
      start: () => `top top+=${headerOffset}`,
      end: () => `+=${Math.round(window.innerHeight * 3.2)}`,
      pin: true,
      scrub: 1,
      anticipatePin: 1,
    },
  });
  const camEase = "power2.inOut";
  if (wide) tl.to(state, { dark: 1, duration: 1, ease: "power1.inOut" }, 1);
  tl.to(cam, { ...camTo(1), duration: 1.4, ease: camEase }, 0.9)
    .to(state, { foldBottom: 1, duration: 0.8, ease: "power2.inOut" }, 2.7)
    .to(state, { foldTop: 1, duration: 0.8, ease: "power2.inOut" }, 3.3)
    .to(cam, { ...camTo(2), duration: 1.5, ease: camEase }, 2.4)
    .to(state, { ticket: 1, duration: 0.6, ease: "power2.out" }, 4.1)
    .to(cam, { ...camTo(3), duration: 1.3, ease: camEase }, 4.0)
    .to(state, { print: 1, duration: 1.2 }, 5.0)
    .to(state, { tear: 1, duration: 0.7, ease: "power2.in" }, 6.4)
    .to(cam, { ...camTo(4), duration: 1.1, ease: camEase }, 6.3)
    .to(state, { phoneIn: 1, duration: 1, ease: "power3.out" }, 7.0)
    .to(state, { fly: 1, duration: 1.4, ease: "power2.inOut" }, 7.4)
    .to(state, { exit: 1, duration: 1.6, ease: "power1.in" }, 7.6)
    .to(cam, { ...camTo(5), duration: 1.3, ease: camEase }, 7.5)
    .to(state, { screen: 1, duration: 0.6, ease: "power2.out" }, 8.7)
    .to(cam, { ...camTo(6), duration: 1.1, ease: camEase }, 9.0)
    .to({}, { duration: 0.4 }, 10.1);
  extendTimeline?.(tl);

  /* the lights-up intro: the rig flickers on, the flyer drops in on its wire */
  let introPlayed = false;
  const playIntro = () => {
    if (introPlayed) return;
    introPlayed = true;
    gsap
      .timeline({ onUpdate: apply })
      .to(intro, {
        keyframes: [
          { light: 0.85, duration: 0.07 },
          { light: 0.08, duration: 0.09 },
          { light: 0.7, duration: 0.06 },
          { light: 0.15, duration: 0.14 },
          { light: 1, duration: 0.18 },
        ],
      })
      .to(intro, { drop: 1, duration: 1.7, ease: "elastic.out(1, 0.42)" }, 0.18);
  };

  /* pointer parallax, adaptive quality and the render loop */
  const pointer = { x: 0, y: 0 },
    look = { x: 0, y: 0 };
  const onPointer = (e) => {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
  };
  window.addEventListener("pointermove", onPointer, { passive: true });

  // if frames drop, step down: depth of field, then the mirror, then bloom size, then resolution
  const downgrades = [
    bokeh && (() => (bokeh.enabled = false)),
    reflector && (() => (reflector.visible = false)),
    () => bloom.resolution.multiplyScalar(0.5),
    () => {
      dpr = Math.max(1, dpr - 0.5);
      renderer.setPixelRatio(dpr);
      resize();
    },
  ].filter(Boolean);
  let frames = 0,
    frameTime = 0,
    last = performance.now(),
    level = 0;

  let visible = true,
    frame = 0;
  const timer = new THREE.Timer();
  const target = new THREE.Vector3();
  const loop = (now) => {
    frame = requestAnimationFrame(loop);
    if (!visible || document.hidden) {
      last = now;
      return;
    }
    timer.update(now);
    const t = timer.getElapsed();
    foldUniforms.uTime.value = t;
    film.uniforms.uTime.value = t;
    look.x += (pointer.x - look.x) * 0.045;
    look.y += (pointer.y - look.y) * 0.045;
    camera.position.set(cam.px * (wide ? 1 : 0.6) + look.x * 0.35, cam.py - look.y * 0.18, cam.pz * zoom);
    target.set(cam.tx, cam.ty, cam.tz);
    camera.lookAt(target);
    if (bokeh) bokeh.uniforms.focus.value = camera.position.distanceTo(target);
    hanger.rotation.z = Math.sin(t * 0.6) * 0.018 * (1 - state.foldTop);
    phone.position.y = phoneBaseY + Math.sin(t * 1.4) * 0.03 * state.phoneIn;
    const pos = dust.geometry.attributes.position;
    for (let i = 0; i < DUST; i++) {
      pos.array[i * 3 + 1] += Math.sin(t * 0.4 + dustSeed[i]) * 0.0007 + 0.0004;
      pos.array[i * 3] += Math.cos(t * 0.3 + dustSeed[i]) * 0.0005;
    }
    pos.needsUpdate = true;
    composer.render();
    // adaptive quality: below ~50 fps over a second steps down one level
    frameTime += now - last;
    last = now;
    if (++frames === 60) {
      if (frameTime / frames > 20 && level < downgrades.length) downgrades[level++]();
      frames = 0;
      frameTime = 0;
    }
  };
  const io = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      if (visible) playIntro();
    },
    { rootMargin: "60px" },
  );
  io.observe(host);
  let lastSize = "";
  const ro = new ResizeObserver(() => {
    const size = `${host.clientWidth}x${host.clientHeight}`;
    if (size === lastSize) return;
    const first = !lastSize;
    lastSize = size;
    resize();
    if (!first) ScrollTrigger.refresh();
  });
  ro.observe(host);
  // devtools hook (Three.js inspectors look for window.scene); only in explicit 3D test mode
  if (new URLSearchParams(window.location.search).get("3d") === "on")
    Object.assign(window, { scene, __hero: { renderer, camera, composer, state, intro, bloom, film } });
  resize();
  apply();
  composer.render();
  frame = requestAnimationFrame(loop);
  onReady?.();

  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("pointermove", onPointer);
    io.disconnect();
    ro.disconnect();
    tl.scrollTrigger?.kill();
    tl.kill();
    gsap.killTweensOf(intro);
    scene.traverse((obj) => {
      obj.geometry?.dispose?.();
      const m = obj.material;
      if (m) {
        m.map?.dispose?.();
        m.dispose?.();
      }
    });
    reflector?.dispose?.();
    composer.dispose?.();
    renderer.dispose();
    renderer.domElement.remove();
  };
}
