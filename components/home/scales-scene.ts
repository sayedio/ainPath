import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/**
 * The balance on the home page. The wrong parcel lands and tips it, then the buyer's own pictures
 * land one by one on the other side and bring it level. Plays once, then only sways.
 */

export interface ScalesScene {
  setDark(dark: boolean): void;
  setRunning(on: boolean): void;
  dispose(): void;
}

const PROOF = ["/samples/order.png", "/samples/rejected.png", "/samples/chat-address-bn.png"];
const PIVOT = 4.02;
const ARM = 1.95;
/** Seconds: when the parcel and each picture touch their pan. */
const PARCEL_AT = 1.5;
const PROOF_AT = [3.6, 4.5, 5.4];
const TILT = 0.2;
const END = 9;

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const seg = (t: number, from: number, length: number) => clamp((t - from) / length);
const easeOut = (x: number) => 1 - (1 - x) ** 3;

const PALETTE = {
  dark: { back: "#0f1216", ground: "#10161c", fog: 0.036, env: 0.55, sky: 0.45, key: 360, fill: 46, path: "#62c79b", dust: 0.5 },
  light: { back: "#fcfaf6", ground: "#f3eee4", fog: 0.035, env: 0.8, sky: 1.25, key: 210, fill: 10, path: "#1d6b4f", dust: 0 },
};

function canvasTexture(width: number, height: number, draw: (g: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d")!);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** Cardboard with a courier label, in the page's own typeface. */
function cardboard(font: string) {
  return canvasTexture(512, 512, (g) => {
    g.fillStyle = "#b98a57";
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4000; i++) {
      g.fillStyle = `rgba(${Math.random() > 0.5 ? "70,40,15" : "255,225,180"},${Math.random() * 0.08})`;
      g.fillRect(Math.random() * 512, Math.random() * 512, Math.random() * 26, 1);
    }
    g.fillStyle = "#f7f2e8";
    g.fillRect(64, 130, 384, 240);
    g.fillStyle = "#1b2026";
    g.font = `500 38px ${font}`;
    g.fillText("Aster X1 Lite", 92, 188);
    g.font = `600 78px ${font}`;
    g.fillText("Blue", 92, 268);
    for (let x = 92, i = 0; x < 410; i++) {
      const bar = 2 + ((i * 5) % 8);
      g.fillRect(x, 298, bar, 48);
      x += bar + 3 + ((i * 3) % 5);
    }
  });
}

function buildScales() {
  const root = new THREE.Group();
  const brass = new THREE.MeshStandardMaterial({ color: "#c8923f", metalness: 1, roughness: 0.26, envMapIntensity: 1.5 });
  const wood = new THREE.MeshStandardMaterial({ color: "#4a2417", roughness: 0.35, metalness: 0.1 });
  const solid = (geometry: THREE.BufferGeometry, material: THREE.Material = brass) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  };
  const turned = (points: number[][], material?: THREE.Material) =>
    solid(new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), 64), material);

  root.add(turned([[0, 0], [1.25, 0], [1.3, 0.06], [1.3, 0.2], [1.2, 0.26], [1.12, 0.3], [1.1, 0.38], [1, 0.44], [0, 0.44]], wood));
  root.add(turned([
    [0, 0.44], [0.62, 0.44], [0.64, 0.5], [0.5, 0.56], [0.3, 0.62], [0.2, 0.74], [0.15, 0.95], [0.13, 1.1], [0.19, 1.16], [0.19, 1.22],
    [0.11, 1.3], [0.095, 2.2], [0.085, 3.5], [0.16, 3.58], [0.17, 3.66], [0.1, 3.74], [0.09, 4], [0, 4],
  ]));

  const beam = new THREE.Group();
  beam.position.y = PIVOT;
  root.add(beam);
  beam.add(solid(new THREE.SphereGeometry(0.2, 32, 24)));
  const finial = turned([[0, 0], [0.1, 0], [0.07, 0.1], [0.13, 0.2], [0.13, 0.28], [0.05, 0.38], [0.03, 0.5], [0, 0.56]]);
  finial.position.y = 0.16;
  beam.add(finial);
  for (const side of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3(
      [[0.12, 0], [0.5, 0.13], [0.9, 0.16], [1.3, 0.04], [1.65, 0.02], [ARM, 0.14]].map(([x, y]) => new THREE.Vector3(side * x, y, 0)),
    );
    const along = 60, around = 12;
    const arm = new THREE.TubeGeometry(curve, along, 0.075, around);
    const p = arm.attributes.position;
    const c = new THREE.Vector3();
    // Thick at the pivot, thin at the tip.
    for (let i = 0; i <= along; i++) {
      curve.getPointAt(i / along, c);
      const k = 1.15 - 0.55 * (i / along);
      for (let j = 0; j <= around; j++) {
        const q = i * (around + 1) + j;
        p.setXYZ(q, c.x + (p.getX(q) - c.x) * k, c.y + (p.getY(q) - c.y) * k * 1.35, p.getZ(q) * k * 0.7);
      }
    }
    arm.computeVertexNormals();
    beam.add(solid(arm));
    const curl = solid(new THREE.TorusGeometry(0.12, 0.032, 12, 32, 5));
    curl.position.set(side * 0.52, -0.02, 0);
    const tip = solid(new THREE.SphereGeometry(0.085, 20, 16));
    tip.position.set(side * ARM, 0.14, 0);
    beam.add(curl, tip);
  }

  const drop = 1.75, reach = 0.72, links = 26;
  const link = new THREE.TorusGeometry(0.036, 0.0115, 6, 12);
  const pans = [-1, 1].map(() => {
    const pan = new THREE.Group();
    const chains = new THREE.InstancedMesh(link, brass, links * 3);
    const o = new THREE.Object3D();
    for (let n = 0; n < 3; n++) {
      const a = (n * Math.PI * 2) / 3 + Math.PI / 6;
      const to = new THREE.Vector3(Math.cos(a) * reach, -drop, Math.sin(a) * reach);
      const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().normalize());
      for (let i = 0; i < links; i++) {
        o.position.copy(to).multiplyScalar((i + 0.5) / links);
        o.quaternion.copy(turn);
        o.rotateY(i % 2 ? Math.PI / 2 : 0);
        o.scale.set(1, (to.length() / links / 0.072) * 1.25, 1);
        o.updateMatrix();
        chains.setMatrixAt(n * links + i, o.matrix);
      }
    }
    chains.castShadow = true;
    const dish = turned([[0, -0.2], [0.3, -0.18], [0.55, -0.1], [0.7, 0], [0.76, 0.02], [0.76, 0.05], [0.69, 0.04], [0.54, -0.06], [0.3, -0.14], [0, -0.155]]);
    dish.position.y = -drop;
    const load = new THREE.Group();
    load.position.y = -drop - 0.14;
    pan.add(chains, dish, load);
    root.add(pan);
    return { pan, load };
  });

  const tilt = (angle: number, t: number) => {
    beam.rotation.z = angle;
    pans.forEach(({ pan }, i) => {
      const side = i ? 1 : -1;
      pan.position.set(side * ARM * Math.cos(angle) - 0.14 * Math.sin(angle), PIVOT + side * ARM * Math.sin(angle) + 0.06, 0);
      pan.rotation.set(Math.sin(t * 0.9 + i * 2) * 0.014, 0, Math.sin(t * 1.1 + i) * 0.018);
    });
  };
  return { root, tilt, left: pans[0].load, right: pans[1].load };
}

/** Each landing sets the beam swinging towards its new rest, like a damped spring. */
function beamAngle(t: number) {
  const step = TILT / PROOF_AT.length;
  const settle = (at: number) => (t < at ? 0 : 1 - Math.exp(-2.1 * (t - at)) * Math.cos(4.4 * (t - at)));
  return TILT * settle(PARCEL_AT) - PROOF_AT.reduce((sum, at) => sum + step * settle(at), 0);
}

export function createScales(canvas: HTMLCanvasElement, options: { dark: boolean; still: boolean; font: string; onReady: () => void }): ScalesScene {
  // A computer that would have to draw this without a graphics chip gets the photo instead.
  const context = canvas.getContext("webgl2", { antialias: true, alpha: false, failIfMajorPerformanceCaveat: true, powerPreference: "high-performance" });
  const names = context?.getExtension("WEBGL_debug_renderer_info");
  // Some browsers hand out a drawing made by the processor anyway. It would slow the whole page.
  if (!context || (names && /swiftshader|llvmpipe|softpipe|basic render/i.test(String(context.getParameter(names.UNMASKED_RENDERER_WEBGL)))))
    throw new Error("No graphics chip for the 3D scales");

  const renderer = new THREE.WebGLRenderer({ canvas, context, antialias: true });
  let ratio = Math.min(window.devicePixelRatio || 1, 1.75);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const fog = new THREE.FogExp2("#000", 0.03);
  scene.fog = fog;
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 120);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = pmrem.fromScene(room, 0.03);
  scene.environment = environment.texture;
  room.dispose();
  pmrem.dispose();

  const sky = new THREE.HemisphereLight("#cfe6dc", "#1a130c", 0.5);
  const key = new THREE.SpotLight("#ffe9c8", 400, 40, 0.62, 0.7, 1.7);
  key.position.set(-5.5, 12, 9);
  key.target.position.set(0, 1.6, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.0006;
  key.shadow.radius = 5;
  key.shadow.camera.near = 4;
  key.shadow.camera.far = 30;
  const fill = new THREE.PointLight("#62c79b", 70, 24, 1.8);
  fill.position.set(4.5, 4.2, -5);
  scene.add(sky, key, key.target, fill);

  const groundMaterial = new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0.1, envMapIntensity: 0.12 });
  const ground = new THREE.Mesh(new THREE.CircleGeometry(70, 48), groundMaterial);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // The path the name AinPath promises: it comes out of the dark, passes under the balance and goes on.
  const route = new THREE.CatmullRomCurve3([[7, 0, 14], [2.4, 0, 6], [0, 0, 0], [-3.4, 0, -7], [1, 0, -16], [9, 0, -30]].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const strip: number[] = [], uv: number[] = [], faces: number[] = [];
  const pieces = 240;
  for (let i = 0; i <= pieces; i++) {
    const p = route.getPointAt(i / pieces), d = route.getTangentAt(i / pieces);
    strip.push(p.x + d.z * 0.42, 0.012, p.z - d.x * 0.42, p.x - d.z * 0.42, 0.012, p.z + d.x * 0.42);
    uv.push(i / pieces, 0, i / pieces, 1);
    if (i < pieces) faces.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
  }
  const pathShape = new THREE.BufferGeometry();
  pathShape.setAttribute("position", new THREE.Float32BufferAttribute(strip, 3));
  pathShape.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  pathShape.setIndex(faces);
  const pathMaterial = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { t: { value: 0 }, c: { value: new THREE.Color() } },
    vertexShader: "varying vec2 u; varying float d; void main(){ u = uv; vec4 e = modelViewMatrix * vec4(position, 1.); d = -e.z; gl_Position = projectionMatrix * e; }",
    fragmentShader: `uniform float t; uniform vec3 c; varying vec2 u; varying float d;
      void main(){
        float e = abs(u.y - .5) * 2.;
        float edge = smoothstep(.8, .9, e) * (1. - smoothstep(.97, 1., e));
        float core = (1. - smoothstep(0., .9, e)) * .16;
        float pulse = smoothstep(.72, 1., fract(u.x * 7. - t * .16)) * (1. - e) * .8;
        gl_FragColor = vec4(c, (edge * .8 + core + pulse) * exp(-d * d * .0016));
        #include <colorspace_fragment>
      }`,
  });
  scene.add(new THREE.Mesh(pathShape, pathMaterial));

  const motes = new Float32Array(360 * 3).map((_, i) => (i % 3 === 1 ? Math.random() * 8 + 0.3 : (Math.random() - 0.5) * 22));
  const dustShape = new THREE.BufferGeometry();
  dustShape.setAttribute("position", new THREE.BufferAttribute(motes, 3));
  const dustMaterial = new THREE.PointsMaterial({ color: "#bfe6d4", size: 0.035, transparent: true, depthWrite: false });
  const dust = new THREE.Points(dustShape, dustMaterial);
  scene.add(dust);

  const scales = buildScales();
  scene.add(scales.root);

  const parcel = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.62, 0.76), new THREE.MeshStandardMaterial({ map: cardboard(options.font), color: "#c4c0ba", roughness: 0.9, envMapIntensity: 0.4 }));
  parcel.rotation.y = 0.42;
  parcel.castShadow = true;
  scales.left.add(parcel);

  const loader = new THREE.TextureLoader();
  const edge = new THREE.MeshStandardMaterial({ color: "#a79f8e", roughness: 0.7 });
  const proof = PROOF.map((url, i) => {
    const map = loader.load(url, (texture) => {
      // The top of the picture, where its heading is.
      const image = texture.image as HTMLImageElement;
      texture.repeat.y = Math.min(1, ((0.86 / 0.6) * image.width) / image.height);
      texture.offset.y = 1 - texture.repeat.y;
      if (options.still) draw();
    });
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    const face = new THREE.MeshStandardMaterial({ map, color: "#c9c9c9", roughness: 0.8, envMapIntensity: 0.3 });
    const card = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.86, 0.022), [edge, edge, edge, edge, face, edge]);
    card.castShadow = true;
    card.position.set(-0.2 + i * 0.2, 0, -0.16 + i * 0.16);
    card.rotation.set(-0.13, 0.22, 0.09 - i * 0.09);
    scales.right.add(card);
    return card;
  });

  let width = 0, height = 0, above = false;
  const resize = () => {
    const box = canvas.parentElement!.getBoundingClientRect();
    if (!box.width || !box.height) return;
    width = box.width;
    height = box.height;
    above = window.innerWidth < 1024;
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // The balance stands clear of the words: right of them on a wide screen, above them on a phone or tablet.
    if (above) camera.setViewOffset(width, height, 0, -height * 0.045, width, height);
    else camera.setViewOffset(width, height, -width * (width < 1280 ? 0.27 : 0.225), -height * 0.02, width, height);
    if (!frame) draw();
  };

  let elapsed = options.still ? END + 10 : 0;
  let aimX = 0, aimY = 0, atX = 0, atY = 0;
  const onPointer = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    aimX = e.clientX / window.innerWidth - 0.5;
    aimY = e.clientY / window.innerHeight - 0.5;
  };

  function draw() {
    if (!width) return;
    const t = elapsed;
    scales.root.rotation.y = -0.3 - 1.1 * (1 - easeOut(seg(t, 0, 3))) + Math.sin(t * 0.25) * 0.05 + atX * 0.22;
    scales.tilt(beamAngle(t) + (options.still ? 0 : Math.sin(t * 0.8) * 0.01), t);
    const falling = (at: number) => { const k = seg(t, at - 0.55, 0.55); return (1 - k * k) * 3.4; };
    parcel.visible = t > PARCEL_AT - 0.55;
    parcel.position.y = 0.33 + falling(PARCEL_AT);
    proof.forEach((card, i) => {
      card.visible = t > PROOF_AT[i] - 0.55;
      card.position.y = 0.42 + falling(PROOF_AT[i]);
    });
    pathMaterial.uniforms.t.value = t;
    dust.position.y = Math.sin(t * 0.15) * 0.3;
    // Far enough back that both pans fit, whatever the shape of the window.
    const back = above ? Math.max(11.6, 11.4 / camera.aspect) : Math.max(11, (width < 1280 ? 20.5 : 17.5) / camera.aspect);
    camera.position.set(0.4 + atX * 0.9, 2.9 - atY * 0.5, back);
    camera.lookAt(0, 2.3, 0);
    renderer.render(scene, camera);
  }

  let frame = 0, last = 0, slow = 0, count = 0, running = false, stopped = false;
  const loop = (now: number) => {
    frame = requestAnimationFrame(loop);
    const dt = (now - last) / 1000;
    last = now;
    elapsed += Math.min(dt, 0.05);
    atX += (aimX - atX) * 0.05;
    atY += (aimY - atY) * 0.05;
    // On a slower laptop: fewer pixels first, then no shadows, then no movement.
    if (dt < 0.5) slow += dt;
    if (++count === 45) {
      if (slow / count > 0.028) {
        if (ratio > 0.8) {
          ratio = Math.max(0.8, ratio * 0.8);
          renderer.setPixelRatio(ratio);
          renderer.setSize(width, height, false);
        } else if (key.castShadow) key.castShadow = false;
        else if (slow / count > 0.05) {
          // Still too slow: show the balance level and leave the computer to the rest of the page.
          stopped = true;
          api.setRunning(false);
          elapsed = END;
        }
      }
      slow = count = 0;
    }
    draw();
  };

  const observer = new ResizeObserver(resize);
  observer.observe(canvas.parentElement!);

  const api: ScalesScene = {
    setDark(dark) {
      const p = dark ? PALETTE.dark : PALETTE.light;
      scene.background = new THREE.Color(p.back);
      fog.color.set(p.back);
      fog.density = p.fog;
      scene.environmentIntensity = p.env;
      sky.intensity = p.sky;
      key.intensity = p.key;
      fill.intensity = p.fill;
      groundMaterial.color.set(p.ground);
      pathMaterial.uniforms.c.value.set(p.path);
      dustMaterial.opacity = p.dust;
      dust.visible = p.dust > 0;
      if (!frame) draw();
    },
    setRunning(on) {
      if (options.still || (on && stopped) || on === running) return;
      running = on;
      cancelAnimationFrame(frame);
      frame = 0;
      if (!on) return;
      last = performance.now();
      frame = requestAnimationFrame(loop);
    },
    dispose() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("pointermove", onPointer);
      scene.traverse((o) => {
        if (!(o instanceof THREE.Mesh || o instanceof THREE.Points)) return;
        o.geometry.dispose();
        for (const m of [o.material].flat()) {
          (m as THREE.MeshStandardMaterial).map?.dispose();
          m.dispose();
        }
      });
      environment.dispose();
      renderer.dispose();
    },
  };
  window.addEventListener("pointermove", onPointer, { passive: true });
  api.setDark(options.dark);
  resize();
  options.onReady();
  return api;
}
