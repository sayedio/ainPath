/**
 * The brass scale from the AinPath pitch, first slide. Every shape, material, light and movement
 * is the pitch's own, so the two look the same. The seeded random numbers must be drawn in the
 * same order too: the dust first, then the parcel's cardboard.
 */
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

const BG = "#0e1217";
const GREEN = "#62c79b";
const CAM = new THREE.Vector3(0.5, 2.7, 10.2);
const LOOK = new THREE.Vector3(0, 2.55, 0);
const FOV = 36;

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const span = (t: number, start: number, length: number) => clamp((t - start) / length);
const easeOut = (v: number) => 1 - Math.pow(1 - clamp(v), 3);
const easeBack = (v: number) => {
  const x = clamp(v) - 1;
  return 1 + 2.4 * x ** 3 + 1.4 * x ** 2;
};

function seeded() {
  let seed = 7;
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

const brass = () => new THREE.MeshStandardMaterial({ color: "#c8923f", metalness: 1, roughness: 0.26, envMapIntensity: 1.5 });

function buildScale() {
  const group = new THREE.Group();
  const metal = brass();
  const wood = new THREE.MeshStandardMaterial({ color: "#4a2417", roughness: 0.35, metalness: 0.1 });
  const turned = (profile: [number, number][], material: THREE.Material = metal) => {
    const mesh = new THREE.Mesh(new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), 64), material);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  };

  group.add(turned([[0, 0], [1.25, 0], [1.3, 0.06], [1.3, 0.2], [1.2, 0.26], [1.12, 0.3], [1.1, 0.38], [1, 0.44], [0, 0.44]], wood));
  group.add(turned([
    [0, 0.44], [0.62, 0.44], [0.64, 0.5], [0.5, 0.56], [0.3, 0.62], [0.2, 0.74], [0.15, 0.95], [0.13, 1.1], [0.19, 1.16], [0.19, 1.22],
    [0.11, 1.3], [0.095, 2.2], [0.085, 3.5], [0.16, 3.58], [0.17, 3.66], [0.1, 3.74], [0.09, 4], [0, 4],
  ]));

  const beam = new THREE.Group();
  beam.position.y = 4.02;
  group.add(beam);
  const hub = new THREE.Mesh(new THREE.SphereGeometry(0.2, 32, 24), metal);
  hub.castShadow = true;
  beam.add(hub);
  const finial = turned([[0, 0], [0.1, 0], [0.07, 0.1], [0.13, 0.2], [0.13, 0.28], [0.05, 0.38], [0.03, 0.5], [0, 0.56]]);
  finial.position.y = 0.16;
  beam.add(finial);

  const reach = 1.95;
  for (const side of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3(
      [[0.12, 0], [0.5, 0.13], [0.9, 0.16], [1.3, 0.04], [1.65, 0.02], [reach, 0.14]].map(([x, y]) => new THREE.Vector3(side * x, y, 0)),
    );
    const steps = 60;
    const geometry = new THREE.TubeGeometry(curve, steps, 0.075, 12);
    const position = geometry.attributes.position;
    const centre = new THREE.Vector3();
    // The arm gets thinner toward its end
    for (let i = 0; i <= steps; i++) {
      curve.getPointAt(i / steps, centre);
      const k = 1.15 - 0.55 * (i / steps);
      for (let j = 0; j <= 12; j++) {
        const n = i * 13 + j;
        position.setXYZ(n, centre.x + (position.getX(n) - centre.x) * k, centre.y + (position.getY(n) - centre.y) * k * 1.35, position.getZ(n) * k * 0.7);
      }
    }
    geometry.computeVertexNormals();
    const arm = new THREE.Mesh(geometry, metal);
    arm.castShadow = true;
    beam.add(arm);
    const curl = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.032, 12, 32, 5), metal);
    curl.position.set(side * 0.52, -0.02, 0);
    beam.add(curl);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.085, 20, 16), metal);
    knob.position.set(side * reach, 0.14, 0);
    beam.add(knob);
  }

  const link = new THREE.TorusGeometry(0.036, 0.0115, 6, 12);
  const drop = 1.75;
  const radius = 0.72;
  const links = 26;
  const pans = [-1, 1].map(() => {
    const pan = new THREE.Group();
    group.add(pan);
    const chain = new THREE.InstancedMesh(link, metal, links * 3);
    const dummy = new THREE.Object3D();
    let index = 0;
    for (let c = 0; c < 3; c++) {
      const angle = (c * Math.PI * 2) / 3 + Math.PI / 6;
      const end = new THREE.Vector3(Math.cos(angle) * radius, -drop, Math.sin(angle) * radius);
      const length = end.length();
      const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), end.clone().normalize());
      for (let l = 0; l < links; l++) {
        dummy.position.copy(end).multiplyScalar((l + 0.5) / links);
        dummy.quaternion.copy(turn);
        dummy.rotateY(l % 2 ? Math.PI / 2 : 0);
        dummy.scale.set(1, (length / links / 0.072) * 1.25, 1);
        dummy.updateMatrix();
        chain.setMatrixAt(index++, dummy.matrix);
      }
    }
    chain.castShadow = true;
    pan.add(chain);
    const dish = turned([[0, -0.2], [0.3, -0.18], [0.55, -0.1], [0.7, 0], [0.76, 0.02], [0.76, 0.05], [0.69, 0.04], [0.54, -0.06], [0.3, -0.14], [0, -0.155]]);
    dish.position.y = -drop;
    pan.add(dish);
    const load = new THREE.Group();
    load.position.y = -drop - 0.14;
    pan.add(load);
    return { pan, load };
  });

  const tilt = (angle: number, t: number) => {
    beam.rotation.z = angle;
    pans.forEach(({ pan }, i) => {
      const side = i ? 1 : -1;
      pan.position.set(side * reach * Math.cos(angle) - 0.14 * Math.sin(angle), 4.02 + side * reach * Math.sin(angle) + 0.06, 0);
      pan.rotation.z = Math.sin(t * 1.1 + i) * 0.018;
      pan.rotation.x = Math.sin(t * 0.9 + i * 2) * 0.014;
    });
  };
  return { group, load: pans[0].load, tilt };
}

function parcelTexture(random: () => number, serif: string, sans: string) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const g = canvas.getContext("2d")!;
  g.fillStyle = "#b98a57";
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5000; i++) {
    g.fillStyle = `rgba(${random() > 0.5 ? "70,40,15" : "255,225,180"},${random() * 0.08})`;
    g.fillRect(random() * 512, random() * 512, random() * 26, 1);
  }
  g.fillStyle = "#f7f2e8";
  g.fillRect(70, 120, 372, 250);
  g.fillStyle = "#1b2026";
  g.font = `600 34px ${sans}`;
  g.fillText("Aster X1 headphone", 92, 172);
  g.font = `600 66px ${serif}`;
  g.fillText("Lite, blue", 92, 268);
  for (let x = 92; x < 410; ) {
    const bar = 2 + random() * 7;
    g.fillRect(x, 300, bar, 48);
    x += bar + 3 + random() * 5;
  }
  g.fillStyle = "rgba(60,30,10,.25)";
  g.fillRect(0, 0, 512, 5);
  g.fillRect(0, 507, 512, 5);
  g.fillRect(0, 0, 5, 512);
  g.fillRect(507, 0, 5, 512);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** The green path that runs past the scale and into the distance. */
function buildPath() {
  // The pitch has 13 stops along it. Only the first is shown here, but the others give the path its curve.
  const stops = Array.from({ length: 13 }, (_, i) => new THREE.Vector3(Math.sin(i * 1.25) * 13, 0, -i * 46));
  const points = [new THREE.Vector3(-6, 0, 34)];
  stops.forEach((stop, i) => {
    points.push(stop.clone());
    const next = stops[i + 1];
    if (next) points.push(stop.clone().lerp(next, 0.5).add(new THREE.Vector3(i % 2 ? 5 : -5, 0, 0)));
  });
  points.push(stops[12].clone().add(new THREE.Vector3(4, 0, -60)));
  const curve = new THREE.CatmullRomCurve3(points);

  const steps = 900;
  const position: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const p = curve.getPointAt(i / steps);
    const tangent = curve.getTangentAt(i / steps);
    const dx = -tangent.z * 0.42;
    const dz = tangent.x * 0.42;
    position.push(p.x - dx, 0.012, p.z - dz, p.x + dx, 0.012, p.z + dz);
    uv.push(i / steps, 0, i / steps, 1);
    if (i < steps) index.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { t: { value: 0 }, c: { value: new THREE.Color(GREEN) } },
    vertexShader: "varying vec2 u;varying float d;void main(){u=uv;vec4 e=modelViewMatrix*vec4(position,1.);d=-e.z;gl_Position=projectionMatrix*e;}",
    fragmentShader: `uniform float t;uniform vec3 c;varying vec2 u;varying float d;void main(){
float e=abs(u.y-.5)*2.;
float edge=smoothstep(.8,.9,e)*(1.-smoothstep(.97,1.,e));
float core=(1.-smoothstep(0.,.9,e))*.16;
float f=fract(u.x*42.-t*.22);
float p=smoothstep(.72,1.,f)*(1.-e)*.9;
float fog=exp(-d*d*.00052);
gl_FragColor=vec4(c*(1.+p*.6),(edge*.85+core+p)*fog);
#include <colorspace_fragment>
}`,
  });
  return new THREE.Mesh(geometry, material);
}

export type ScaleScene = { render: (t: number) => void; start: () => void; stop: () => void; dispose: () => void };

/**
 * Draws the scale into `host`. Throws if the browser has no WebGL.
 * `wide` tells it whether the scale shares the picture with text on its left.
 */
export function createScaleScene(
  host: HTMLElement,
  { serif, sans, wide, pixelRatio }: { serif: string; sans: string; wide: () => boolean; pixelRatio?: number },
): ScaleScene {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  let ratio = pixelRatio ?? Math.min(window.devicePixelRatio || 1, 1.5);
  renderer.setPixelRatio(ratio);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const canvas = renderer.domElement;
  canvas.style.cssText = "display:block;width:100%;height:100%";
  host.append(canvas);

  const random = seeded();
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(BG);
  scene.fog = new THREE.FogExp2(BG, 0.026);
  const camera = new THREE.PerspectiveCamera(FOV, 16 / 9, 0.1, 220);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = pmrem.fromScene(room, 0.03);
  scene.environment = environment.texture;
  scene.environmentIntensity = 0.55;
  room.dispose();
  pmrem.dispose();

  scene.add(new THREE.HemisphereLight("#cfe6dc", "#1a130c", 0.55));
  const key = new THREE.SpotLight("#ffe9c8", 420, 40, 0.62, 0.7, 1.7);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -6e-4;
  key.shadow.radius = 5;
  key.shadow.camera.near = 4;
  key.shadow.camera.far = 30;
  key.position.set(-5.5, 12, 9);
  key.target.position.set(0, 1.6, 0);
  scene.add(key, key.target);
  const rim = new THREE.PointLight(GREEN, 70, 24, 1.8);
  rim.position.set(4.5, 4.2, -5);
  scene.add(rim);

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(90, 48),
    new THREE.MeshStandardMaterial({ color: "#0f151c", roughness: 0.8, metalness: 0.1, envMapIntensity: 0.12 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const path = buildPath();
  scene.add(path);

  const specks: number[] = [];
  for (let i = 0; i < 1500; i++) {
    const z = 30 - random() * 500;
    specks.push(Math.sin((-z / 46) * 1.25) * 13 + (random() - 0.5) * 46, random() * 13 + 0.3, z);
  }
  const dustGeometry = new THREE.BufferGeometry();
  dustGeometry.setAttribute("position", new THREE.Float32BufferAttribute(specks, 3));
  const dust = new THREE.Points(dustGeometry, new THREE.PointsMaterial({ color: "#bfe6d4", size: 0.045, transparent: true, opacity: 0.5, depthWrite: false }));
  scene.add(dust);

  const ring = new THREE.Mesh(new THREE.RingGeometry(1.95, 2.03, 96), new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.5 }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.02;
  scene.add(ring);

  const scale = buildScale();
  scene.add(scale.group);
  const parcelMap = parcelTexture(random, serif, sans);
  const parcel = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.5, 0.62), new THREE.MeshStandardMaterial({ map: parcelMap, roughness: 0.85 }));
  parcel.rotation.y = 0.5;
  parcel.castShadow = true;
  scale.load.add(parcel);

  const home = new THREE.Vector3();
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  let last = 0;

  const resize = () => {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Beside text the pitch's own framing is used, a little further right on very wide screens to clear the words.
    // On its own, the scale only has to fit the width and stay clear of the header.
    const beside = wide();
    const back = Math.max(beside ? 1 : 1.08, (beside ? 1.74 : 0.86) / camera.aspect);
    home.copy(CAM).sub(LOOK).multiplyScalar(back).add(LOOK);
    if (beside) camera.setViewOffset(w, h, -(w < 1536 ? 0.185 : 0.215) * w, -0.01 * h, w, h);
    else camera.setViewOffset(w, h, 0, -0.05 * h, w, h);
  };

  const render = (t: number) => {
    scale.group.rotation.y = lerp(-1.5, -0.32, easeOut(t / 3.2)) + Math.sin(t * 0.25) * 0.07;
    scale.tilt(0.21 * easeBack(span(t, 1, 2.2)) + Math.sin(t * 0.8) * 0.012, t);
    parcel.visible = t > 0.9;
    parcel.position.y = 0.27 + (1 - easeOut(span(t, 0.9, 0.7))) * 2.6;
    path.material.uniforms.t.value = t;
    dust.position.y = Math.sin(t * 0.15) * 0.3;
    pointer.sx += (pointer.x - pointer.sx) * 0.05;
    pointer.sy += (pointer.y - pointer.sy) * 0.05;
    camera.position.copy(home);
    camera.position.x += Math.sin(t * 0.22) * 0.28 + pointer.sx * 1.1;
    camera.position.y += Math.sin(t * 0.3) * 0.09 - pointer.sy * 0.5;
    camera.lookAt(LOOK);
    renderer.render(scene, camera);
  };

  let frame = 0;
  let clock = 0;
  let slowSum = 0;
  let slowCount = 0;
  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    const step = (now - last) / 1000;
    last = now;
    // A slow device gets fewer pixels first, then no shadows
    if (step > 0 && step < 0.5) {
      slowSum += step;
      if (++slowCount === 50) {
        const mean = slowSum / 50;
        slowSum = slowCount = 0;
        if (mean > 0.03 && ratio > 0.7) {
          ratio = Math.max(0.7, ratio * 0.82);
          renderer.setPixelRatio(ratio);
          resize();
        } else if (mean > 0.045 && renderer.shadowMap.enabled) {
          renderer.shadowMap.enabled = false;
          scene.traverse((o) => {
            if (o instanceof THREE.Mesh) (o.material as THREE.Material).needsUpdate = true;
          });
        }
      }
    }
    clock += clamp(step, 0, 0.1);
    render(clock);
  };

  const onPointer = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    pointer.x = e.clientX / window.innerWidth - 0.5;
    pointer.y = e.clientY / window.innerHeight - 0.5;
  };
  window.addEventListener("pointermove", onPointer, { passive: true });
  let shownAt = 0;
  const observer = new ResizeObserver(() => {
    resize();
    if (!frame) render(shownAt);
  });
  resize();
  observer.observe(host);

  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    shownAt = clock || shownAt;
  };
  return {
    render: (t) => render((shownAt = t)),
    start: () => {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    },
    stop,
    dispose: () => {
      stop();
      observer.disconnect();
      window.removeEventListener("pointermove", onPointer);
      scene.traverse((o) => {
        if (o instanceof THREE.InstancedMesh) o.dispose();
        if (o instanceof THREE.Mesh || o instanceof THREE.Points) {
          o.geometry.dispose();
          (o.material as THREE.Material).dispose();
        }
      });
      parcelMap.dispose();
      environment.dispose();
      key.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
