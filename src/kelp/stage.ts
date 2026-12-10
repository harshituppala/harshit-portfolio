import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { KelpMood } from "./mood";

/*
  Kelp's clifftop, in the style of the puffin colonies on the islands in
  Witless Bay: a grassy ledge over the sea, a burrow in a mound of turf,
  sea pinks along the edge and islands out in the fog.

  Everything is built from simple shapes in code. Toon shading and dark
  outlines keep it close to the ink drawing of Cape Spear on the rest of the
  page.
*/

export type Stage = {
  setMood(mood: KelpMood, beat: number): void;
  // Kelp looks towards this point on the screen (client pixels).
  lookAt(x: number, y: number): void;
  poke(): void;
  dispose(): void;
};

const INK = "#15222d";
const PAPER = "#f3f6f6";
const FACE = "#dfe5e6";
const RED = "#b3312a";
const OCHRE = "#e2ac1a";
const BILL_BASE = "#9fb0ba";
const FEET = "#d8662f";
const MOSS = "#6f8a58";
const MOSS_DARK = "#4f6a43";
const ROCK = "#8e999d";
const ROCK_DARK = "#6c787d";
const THRIFT = "#d98aa2";
const SEA = "#7f97a4";
const FOG = "#dbe2e4";
const BURROW = "#20282e";

// Where things are on the ledge. Kelp faces +z in its own frame.
const HOME = new THREE.Vector3(-0.35, 0, 0.75);
const HOME_HEADING = -0.2;
const MOUND = new THREE.Vector3(0.95, 0, -0.55);
const LEDGE_RADIUS = 1.55;

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function toonRamp() {
  const data = new Uint8Array([90, 170, 255]);
  const texture = new THREE.DataTexture(data, 3, 1, THREE.RedFormat);
  texture.minFilter = THREE.NearestFilter;
  texture.magFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
}

// Paint each vertex of a geometry with whatever colour `pick` returns for
// its position.
function paint(
  geometry: THREE.BufferGeometry,
  pick: (p: THREE.Vector3) => string,
) {
  const position = geometry.getAttribute("position");
  const colors = new Float32Array(position.count * 3);
  const p = new THREE.Vector3();
  const c = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i);
    c.set(pick(p));
    colors.set([c.r, c.g, c.b], i * 3);
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return geometry;
}

const outlineVertex = `
  uniform float thickness;
  #include <fog_pars_vertex>
  void main() {
    vec3 grown = position + normal * thickness;
    vec4 mvPosition = modelViewMatrix * vec4(grown, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

const outlineFragment = `
  uniform vec3 inkColor;
  #include <fog_pars_fragment>
  void main() {
    gl_FragColor = vec4(inkColor, 1.0);
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;

type Kit = {
  ramp: THREE.Texture;
  materials: THREE.Material[];
  geometries: THREE.BufferGeometry[];
};

function toon(kit: Kit, color = "#ffffff", vertexColors = false) {
  const material = new THREE.MeshToonMaterial({
    color,
    vertexColors,
    gradientMap: kit.ramp,
  });
  kit.materials.push(material);
  return material;
}

// The ink line round a shape: the same shape, pushed out along its normals,
// drawn from the inside in solid ink.
function outline(kit: Kit, mesh: THREE.Mesh, thickness: number) {
  const material = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      {
        thickness: { value: thickness },
        inkColor: { value: new THREE.Color(INK) },
      },
    ]),
    vertexShader: outlineVertex,
    fragmentShader: outlineFragment,
    side: THREE.BackSide,
    fog: true,
  });
  kit.materials.push(material);
  const line = new THREE.Mesh(mesh.geometry, material);
  line.raycast = () => {};
  mesh.add(line);
  return mesh;
}

function ellipsoid(
  kit: Kit,
  detail: number,
  scale: [number, number, number],
  pick: (p: THREE.Vector3) => string,
) {
  const geometry = paint(new THREE.IcosahedronGeometry(1, detail), pick);
  geometry.scale(...scale);
  kit.geometries.push(geometry);
  return geometry;
}

function bill(kit: Kit) {
  const length = 0.26;
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.12);
  shape.lineTo(0, 0.13);
  shape.quadraticCurveTo(0.12, 0.14, length, -0.03);
  shape.quadraticCurveTo(0.14, -0.09, 0, -0.12);
  let geometry: THREE.BufferGeometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.14,
    bevelEnabled: false,
    curveSegments: 6,
  });
  geometry.translate(0, 0, -0.07);
  // Narrow towards the tip, like a real puffin's bill.
  const position = geometry.getAttribute("position");
  for (let i = 0; i < position.count; i++) {
    const along = position.getX(i) / length;
    position.setZ(i, position.getZ(i) * (1 - 0.65 * along));
  }
  geometry.deleteAttribute("uv");
  geometry.deleteAttribute("normal");
  geometry = mergeVertices(geometry);
  paint(geometry, (p) => {
    const along = p.x / length;
    if (along < 0.16) return BILL_BASE;
    if (along < 0.25) return OCHRE;
    return RED;
  });
  geometry.rotateY(-Math.PI / 2);
  geometry.computeVertexNormals();
  kit.geometries.push(geometry);
  return geometry;
}

type Puffin = {
  root: THREE.Group;
  bob: THREE.Group;
  head: THREE.Group;
  wings: [THREE.Group, THREE.Group];
  eyes: THREE.Mesh[];
  note: THREE.Group;
  parts: THREE.Object3D[];
};

function makePuffin(kit: Kit, inked: boolean): Puffin {
  const root = new THREE.Group();
  const bob = new THREE.Group();
  root.add(bob);
  const ink = (mesh: THREE.Mesh, t: number) =>
    inked ? outline(kit, mesh, t) : mesh;
  const vc = toon(kit, "#ffffff", true);
  const plain = (color: string) => toon(kit, color);

  // Black back, white front, narrowing to a black collar under the chin.
  const body = ink(
    new THREE.Mesh(
      ellipsoid(kit, 3, [0.4, 0.55, 0.38], (p) =>
        p.y < -0.62 || (p.z > 0.05 + 0.5 * Math.max(0, p.y) && p.y < 0.5)
          ? PAPER
          : INK,
      ),
      vc,
    ),
    0.018,
  );
  body.position.y = 0.55;
  bob.add(body);

  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.22, 6), plain(INK));
  kit.geometries.push(tail.geometry);
  tail.position.set(0, 0.2, -0.36);
  tail.rotation.x = -2.2;
  bob.add(tail);

  const wings: THREE.Group[] = [];
  for (const side of [1, -1]) {
    const pivot = new THREE.Group();
    pivot.position.set(0.35 * side, 0.82, -0.04);
    const wing = ink(
      new THREE.Mesh(
        ellipsoid(kit, 2, [0.07, 0.34, 0.22], () => INK),
        vc,
      ),
      0.012,
    );
    wing.position.set(0.02 * side, -0.27, 0);
    pivot.add(wing);
    pivot.rotation.z = 0.1 * side;
    bob.add(pivot);
    wings.push(pivot);
  }

  const legGeometry = new THREE.CylinderGeometry(0.03, 0.035, 0.12, 6);
  const footGeometry = new THREE.ConeGeometry(0.09, 0.2, 3);
  footGeometry.rotateX(Math.PI / 2);
  footGeometry.scale(1, 0.25, 1);
  kit.geometries.push(legGeometry, footGeometry);
  for (const side of [1, -1]) {
    const leg = new THREE.Mesh(legGeometry, plain(FEET));
    leg.position.set(0.13 * side, 0.06, 0.04);
    const foot = new THREE.Mesh(footGeometry, plain(FEET));
    foot.position.set(0.14 * side, 0.012, 0.12);
    bob.add(leg, foot);
  }

  const head = new THREE.Group();
  head.position.set(0, 1.08, 0.07);
  head.rotation.order = "YXZ";
  bob.add(head);

  // Black crown and nape, pale grey face, black collar.
  const skull = ink(
    new THREE.Mesh(
      ellipsoid(kit, 3, [0.25, 0.25, 0.27], (p) =>
        p.y > 0.38 || (p.z < -0.3 && p.y > -0.35) || p.y < -0.6 ? INK : FACE,
      ),
      vc,
    ),
    0.016,
  );
  head.add(skull);

  const beak = ink(new THREE.Mesh(bill(kit), vc), 0.008);
  beak.position.set(0, -0.03, 0.2);
  head.add(beak);

  const eyeGeometry = new THREE.SphereGeometry(0.034, 10, 8);
  kit.geometries.push(eyeGeometry);
  const eyes: THREE.Mesh[] = [];
  for (const side of [1, -1]) {
    const eye = new THREE.Mesh(eyeGeometry, plain(INK));
    eye.position.set(0.19 * side, 0.055, 0.14);
    head.add(eye);
    eyes.push(eye);
  }

  // The note, held crosswise in the bill the way puffins carry fish.
  const note = new THREE.Group();
  const card = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.17, 0.012),
    plain(PAPER),
  );
  const edge = new THREE.Mesh(
    new THREE.BoxGeometry(0.02, 0.17, 0.016),
    plain(OCHRE),
  );
  edge.position.x = 0.17;
  const lineGeometry = new THREE.BoxGeometry(0.2, 0.012, 0.016);
  kit.geometries.push(card.geometry, edge.geometry, lineGeometry);
  note.add(card, edge);
  for (const y of [0.03, -0.01, -0.05]) {
    const line = new THREE.Mesh(lineGeometry, plain(BILL_BASE));
    line.position.set(-0.02, y, 0);
    note.add(line);
  }
  note.position.set(0, -0.19, 0.33);
  note.rotation.set(0.1, 0, 0.12);
  note.visible = false;
  head.add(note);

  return {
    root,
    bob,
    head,
    wings: [wings[0], wings[1]],
    eyes,
    note,
    parts: [body, skull, beak, ...wings],
  };
}

function ledgeRadius(angle: number) {
  return (
    2.25 + 0.22 * Math.sin(3 * angle + 0.6) + 0.12 * Math.cos(5 * angle + 1.3)
  );
}

function makeLedge(kit: Kit) {
  const height = 3.4;
  const geometry = new THREE.CylinderGeometry(1, 1, height, 44, 8);
  geometry.translate(0, -height / 2, 0);
  const random = mulberry32(7);
  const position = geometry.getAttribute("position");
  const normal = geometry.getAttribute("normal");
  const p = new THREE.Vector3();
  const colors = new Float32Array(position.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i);
    const angle = Math.atan2(p.z, p.x);
    const spread = Math.hypot(p.x, p.z);
    const top = normal.getY(i) > 0.5;
    const depth = -p.y / height;
    let radius = spread * ledgeRadius(angle);
    if (!top) {
      radius = ledgeRadius(angle) * (1 + 0.1 * depth);
      radius += (random() - 0.5) * 0.22 * Math.min(1, depth * 8);
    }
    if (spread > 1e-4) {
      p.x = (p.x / spread) * radius;
      p.z = (p.z / spread) * radius;
    }
    position.setXYZ(i, p.x, p.y, p.z);
    // Turf on top, a lip of darker grass, then rock.
    c.set(
      top ? MOSS : depth < 0.06 ? MOSS_DARK : random() > 0.5 ? ROCK : ROCK_DARK,
    );
    colors.set([c.r, c.g, c.b], i * 3);
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  kit.geometries.push(geometry);
  return new THREE.Mesh(geometry, toon(kit, "#ffffff", true));
}

function makeHabitat(kit: Kit, scene: THREE.Scene) {
  const random = mulberry32(42);
  const ledge = outline(kit, makeLedge(kit), 0.012);
  scene.add(ledge);

  // The mound of turf with Kelp's burrow in it.
  const mound = outline(
    kit,
    new THREE.Mesh(
      ellipsoid(kit, 3, [0.9, 0.42, 0.75], () => MOSS),
      toon(kit, "#ffffff", true),
    ),
    0.012,
  );
  mound.position.copy(MOUND);
  scene.add(mound);

  const toCamera = new THREE.Vector3(0.55, 0, 0.83).normalize();
  const entrance = MOUND.clone().addScaledVector(toCamera, 0.74);
  entrance.y = 0.16;
  const holeGeometry = new THREE.CircleGeometry(0.17, 20);
  holeGeometry.scale(1, 0.8, 1);
  kit.geometries.push(holeGeometry);
  const hole = new THREE.Mesh(
    holeGeometry,
    new THREE.MeshBasicMaterial({ color: BURROW }),
  );
  kit.materials.push(hole.material as THREE.Material);
  hole.position.copy(entrance);
  hole.lookAt(entrance.clone().add(toCamera));
  hole.rotateX(-0.35);
  scene.add(hole);

  // Grass tufts and sea pinks, mostly along the edge where puffins nest.
  const bladeGeometry = new THREE.ConeGeometry(0.025, 0.22, 4);
  bladeGeometry.translate(0, 0.11, 0);
  const stemGeometry = new THREE.CylinderGeometry(0.006, 0.006, 0.16, 4);
  stemGeometry.translate(0, 0.08, 0);
  const bloomGeometry = new THREE.IcosahedronGeometry(0.045, 1);
  kit.geometries.push(bladeGeometry, stemGeometry, bloomGeometry);
  const blades = new THREE.InstancedMesh(
    bladeGeometry,
    toon(kit, MOSS_DARK),
    260,
  );
  const stems = new THREE.InstancedMesh(stemGeometry, toon(kit, MOSS_DARK), 40);
  const blooms = new THREE.InstancedMesh(bloomGeometry, toon(kit, THRIFT), 40);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  const e = new THREE.Euler();
  const spot = (min: number) => {
    for (;;) {
      const angle = random() * Math.PI * 2;
      const r = ledgeRadius(angle) * (min + (0.96 - min) * Math.sqrt(random()));
      const at = new THREE.Vector3(Math.cos(angle) * r, 0, Math.sin(angle) * r);
      if (at.distanceTo(MOUND) > 0.75 && at.distanceTo(HOME) > 0.3) return at;
    }
  };
  for (let tuft = 0; tuft < 52; tuft++) {
    const at = spot(0.35);
    for (let b = 0; b < 5; b++) {
      e.set((random() - 0.5) * 0.7, random() * 6, (random() - 0.5) * 0.7);
      q.setFromEuler(e);
      s.setScalar(0.6 + random() * 0.7);
      m.compose(
        at.clone().add(new THREE.Vector3(random() * 0.06, 0, random() * 0.06)),
        q,
        s,
      );
      blades.setMatrixAt(tuft * 5 + b, m);
    }
  }
  for (let i = 0; i < 40; i++) {
    const at = spot(0.6);
    e.set((random() - 0.5) * 0.3, 0, (random() - 0.5) * 0.3);
    q.setFromEuler(e);
    s.set(1, 0.7 + random() * 0.6, 1);
    m.compose(at, q, s);
    stems.setMatrixAt(i, m);
    const top = new THREE.Vector3(0, 0.16 * s.y, 0).applyQuaternion(q).add(at);
    m.compose(top, q, new THREE.Vector3(1, 1, 1));
    blooms.setMatrixAt(i, m);
  }
  scene.add(blades, stems, blooms);

  // Rocks at the edge of the ledge.
  for (let i = 0; i < 6; i++) {
    const angle = 0.2 + i * 0.55 + random() * 0.3;
    const r = ledgeRadius(angle) * 0.93;
    const rock = outline(
      kit,
      new THREE.Mesh(
        ellipsoid(
          kit,
          0,
          [
            0.12 + random() * 0.14,
            0.08 + random() * 0.08,
            0.12 + random() * 0.1,
          ],
          () => ROCK,
        ),
        toon(kit, "#ffffff", true),
      ),
      0.01,
    );
    rock.position.set(Math.cos(angle) * r, 0.02, Math.sin(angle) * r);
    rock.rotation.set(random(), random() * 3, random());
    scene.add(rock);
  }

  // The sea, and islands out in the fog.
  const seaGeometry = new THREE.PlaneGeometry(60, 60, 48, 48);
  seaGeometry.rotateX(-Math.PI / 2);
  kit.geometries.push(seaGeometry);
  const sea = new THREE.Mesh(seaGeometry, toon(kit, SEA));
  sea.position.y = -2.9;
  scene.add(sea);

  for (const [x, z, w, h] of [
    [-9, -16, 5, 1.4],
    [-2, -22, 3.2, 1],
    [8, -19, 6, 1.8],
  ]) {
    const island = new THREE.Mesh(
      ellipsoid(kit, 1, [w, h, w * 0.45], () => ROCK_DARK),
      toon(kit, "#ffffff", true),
    );
    island.position.set(x, -2.9, z);
    scene.add(island);
  }

  return {
    ledge,
    sea,
    seaBase: seaGeometry.getAttribute("position").array.slice(),
  };
}

export function createStage(
  canvas: HTMLCanvasElement,
  options: { reducedMotion: boolean; onPoke: () => void },
): Stage {
  const still = options.reducedMotion;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.setClearColor(0x000000, 0);

  const kit: Kit = { ramp: toonRamp(), materials: [], geometries: [] };
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(FOG, 9, 30);
  scene.add(new THREE.HemisphereLight("#eef3f4", "#56664c", 1.6));
  // Low morning light from the east, off the water.
  const sun = new THREE.DirectionalLight("#fff6e6", 2.2);
  sun.position.set(6, 5, 4);
  scene.add(sun);

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 80);
  camera.position.set(3.1, 1.85, 5.3);
  const controls = new OrbitControls(camera, canvas);
  controls.target.set(0.15, 0.5, 0);
  controls.enableZoom = false;
  controls.enablePan = false;
  controls.enableDamping = !still;
  controls.rotateSpeed = 0.5;
  controls.minPolarAngle = 1.05;
  controls.maxPolarAngle = 1.42;
  controls.minAzimuthAngle = -0.35;
  controls.maxAzimuthAngle = 1.25;
  // On a phone a drag scrolls the page, and a tap still reaches Kelp.
  controls.touches = {};
  canvas.style.touchAction = "pan-y";
  controls.update();

  const habitat = makeHabitat(kit, scene);
  const kelp = makePuffin(kit, true);
  kelp.root.position.copy(HOME);
  kelp.root.rotation.y = HOME_HEADING;
  scene.add(kelp.root);

  const friend = makePuffin(kit, false);
  friend.root.scale.setScalar(0.5);
  friend.bob.rotation.x = 1.25;
  friend.root.visible = false;
  scene.add(friend.root);

  // Where Kelp stands to look into the burrow.
  const toCamera = new THREE.Vector3(0.55, 0, 0.83).normalize();
  const burrowStand = MOUND.clone().addScaledVector(toCamera, 1.2);
  burrowStand.y = 0;

  const state = {
    mood: "idle" as KelpMood,
    beat: -1,
    clock: 0,
    walkTo: null as THREE.Vector3 | null,
    walkPhase: 0,
    heading: HOME_HEADING,
    headingTarget: HOME_HEADING,
    faceWhenThere: HOME_HEADING as number | null,
    yaw: 0,
    pitch: 0,
    yawTarget: 0,
    pitchTarget: 0,
    lean: 0,
    leanTarget: 0,
    lookUntil: 0,
    lookPoint: null as { x: number; y: number } | null,
    hopAt: -10,
    flapAt: -10,
    shakeAt: -10,
    noteUntil: 0,
    nextBlink: 2,
    nextFidget: 5,
    fidget: null as null | {
      kind: "preen" | "stretch" | "glance";
      at: number;
      yaw: number;
    },
    friendAt: 14,
  };

  function headingTowards(target: THREE.Vector3, from: THREE.Vector3) {
    return Math.atan2(target.x - from.x, target.z - from.z);
  }

  function walk(to: THREE.Vector3, face: number | null) {
    const flat = to.clone().setY(0);
    const r = flat.length();
    if (r > LEDGE_RADIUS) flat.multiplyScalar(LEDGE_RADIUS / r);
    const fromMound = flat.clone().sub(MOUND).setY(0);
    if (fromMound.length() < 0.95) {
      flat.copy(MOUND).addScaledVector(fromMound.normalize(), 0.95).setY(0);
    }
    if (still) {
      kelp.root.position.copy(flat);
      state.walkTo = null;
      if (face !== null) state.heading = state.headingTarget = face;
      return;
    }
    state.walkTo = flat;
    state.faceWhenThere = face;
  }

  function setMood(mood: KelpMood, beat: number) {
    const fresh = beat !== state.beat || mood !== state.mood;
    const was = state.mood;
    state.mood = mood;
    state.beat = beat;
    if (!fresh) return;
    state.fidget = null;
    if (mood === "thinking") {
      walk(burrowStand, headingTowards(MOUND, burrowStand));
    } else if (mood === "found" || mood === "empty" || mood === "declined") {
      if (was === "thinking") walk(HOME, HOME_HEADING);
      if (mood === "found") {
        state.noteUntil = state.clock + 5;
        state.flapAt = state.clock + 0.2;
      }
      if (mood === "empty") state.shakeAt = state.clock + (still ? -10 : 0.3);
      if (mood === "declined") {
        state.headingTarget = HOME_HEADING + 2.3;
        state.lookUntil = state.clock + 2;
        window.setTimeout(() => {
          if (state.mood === "declined" && !state.walkTo) {
            state.headingTarget = HOME_HEADING;
          }
        }, 1800);
      }
    }
    render();
  }

  // Turn a point on the screen into a direction for Kelp's head.
  const headWorld = new THREE.Vector3();
  const look = new THREE.Vector3();
  function aimHead(clientX: number, clientY: number) {
    const rect = canvas.getBoundingClientRect();
    kelp.head.getWorldPosition(headWorld);
    const onScreen = headWorld.clone().project(camera);
    const ndc = new THREE.Vector3(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
      onScreen.z,
    );
    look.copy(ndc).unproject(camera).sub(headWorld).normalize();
    const toViewer = camera.position.clone().sub(headWorld).normalize();
    look.multiplyScalar(0.65).addScaledVector(toViewer, 0.35).normalize();
    look.applyAxisAngle(new THREE.Vector3(0, 1, 0), -kelp.root.rotation.y);
    state.yawTarget = THREE.MathUtils.clamp(
      Math.atan2(look.x, look.z),
      -1.2,
      1.2,
    );
    state.pitchTarget = THREE.MathUtils.clamp(-Math.asin(look.y), -0.5, 0.45);
  }

  function lookAt(x: number, y: number) {
    state.lookPoint = { x, y };
    state.lookUntil = state.clock + 4;
    if (still) {
      aimHead(x, y);
      state.yaw = state.yawTarget;
      state.pitch = state.pitchTarget;
      render();
    }
  }

  function poke() {
    state.hopAt = state.clock;
    state.flapAt = state.clock + 0.05;
    options.onPoke();
    render();
  }

  // Clicks: on Kelp it hops, on the grass it waddles over. A drag that
  // turns the view isn't a click.
  const raycaster = new THREE.Raycaster();
  let downAt: { x: number; y: number } | null = null;
  function pointerHit(event: PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    raycaster.setFromCamera(
      new THREE.Vector2(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -((event.clientY - rect.top) / rect.height) * 2 + 1,
      ),
      camera,
    );
    if (raycaster.intersectObjects(kelp.parts, true).length) return "kelp";
    const ground = raycaster.intersectObject(habitat.ledge, false)[0];
    if (ground && ground.point.y > -0.05) return ground.point;
    return null;
  }
  function onDown(event: PointerEvent) {
    downAt = { x: event.clientX, y: event.clientY };
  }
  function onUp(event: PointerEvent) {
    if (!downAt) return;
    const moved = Math.hypot(
      event.clientX - downAt.x,
      event.clientY - downAt.y,
    );
    downAt = null;
    if (moved > 6) return;
    const hit = pointerHit(event);
    if (hit === "kelp") poke();
    else if (hit && state.mood !== "thinking") {
      walk(hit, null);
      render();
    }
  }
  function onHover(event: PointerEvent) {
    if (event.pointerType !== "mouse" || event.buttons) return;
    canvas.style.cursor = pointerHit(event) ? "pointer" : "grab";
  }
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointermove", onHover);

  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Pull back on narrow screens so the whole ledge stays in view.
    camera.fov = w / h < 1 ? 38 : 30;
    camera.updateProjectionMatrix();
    render();
  }
  const resizer = new ResizeObserver(resize);
  resizer.observe(canvas);

  const ease = (current: number, target: number, rate: number, dt: number) =>
    current + (target - current) * (1 - Math.exp(-rate * dt));

  function step(dt: number) {
    state.clock += dt;
    const t = state.clock;
    const root = kelp.root;

    // Walking: turn towards the spot, then waddle there.
    let waddle = 0;
    if (state.walkTo) {
      const to = state.walkTo;
      const gap = to.clone().sub(root.position).setY(0);
      const distance = gap.length();
      if (distance < 0.03) {
        state.walkTo = null;
        if (state.faceWhenThere !== null)
          state.headingTarget = state.faceWhenThere;
      } else {
        state.headingTarget = Math.atan2(gap.x, gap.z);
        const turned =
          Math.abs(angleGap(state.heading, state.headingTarget)) < 0.5;
        if (turned) {
          root.position.addScaledVector(
            gap.normalize(),
            Math.min(distance, 0.75 * dt),
          );
          state.walkPhase += dt * 11;
          waddle = 1;
        }
      }
    }
    state.heading +=
      angleGap(state.heading, state.headingTarget) * (1 - Math.exp(-7 * dt));
    root.rotation.y = state.heading;

    const hop = t - state.hopAt;
    const hopY = hop < 0.45 ? Math.sin((hop / 0.45) * Math.PI) * 0.22 : 0;
    kelp.bob.position.y =
      hopY + waddle * Math.abs(Math.sin(state.walkPhase)) * 0.03;
    kelp.bob.rotation.z = waddle * Math.sin(state.walkPhase) * 0.09;

    // What Kelp's head is doing.
    const atBurrow = state.mood === "thinking" && !state.walkTo;
    if (atBurrow) {
      state.yawTarget = 0;
      state.pitchTarget = 0.55 + Math.sin(t * 5) * 0.08;
      state.leanTarget = 0.3;
    } else {
      state.leanTarget = 0;
      if (state.lookPoint && t < state.lookUntil) {
        aimHead(state.lookPoint.x, state.lookPoint.y);
      } else if (!still) {
        idle(t);
      }
    }
    if (state.mood === "declined" && t < state.lookUntil)
      state.pitchTarget = -0.3;

    state.yaw = ease(state.yaw, state.yawTarget, 8, dt);
    state.pitch = ease(state.pitch, state.pitchTarget, 8, dt);
    state.lean = ease(state.lean, state.leanTarget, 5, dt);
    const shake = t - state.shakeAt;
    const shakeYaw =
      shake > 0 && shake < 1.1
        ? Math.sin(shake * 17) * 0.45 * Math.exp(-shake * 2.5)
        : 0;
    kelp.head.rotation.y = state.yaw + shakeYaw;
    kelp.head.rotation.x = state.pitch;
    kelp.bob.rotation.x = state.lean;

    // Wings: folded, or a few quick flaps.
    const flap = t - state.flapAt;
    const spread =
      flap > 0 && flap < 0.9
        ? Math.abs(Math.sin(flap * 14)) * 1.3 * (1 - flap / 0.9)
        : 0;
    const stretch =
      state.fidget?.kind === "stretch"
        ? Math.sin(Math.min(1, (t - state.fidget.at) / 1.4) * Math.PI) * 0.9
        : 0;
    kelp.wings[0].rotation.z = 0.1 + spread + stretch;
    kelp.wings[1].rotation.z = -0.1 - spread;

    kelp.note.visible =
      state.mood === "found" && (still || t < state.noteUntil);

    // Blink now and then.
    const blinking =
      !still && t > state.nextBlink && t < state.nextBlink + 0.12;
    for (const eye of kelp.eyes) eye.scale.y = blinking ? 0.15 : 1;
    if (t > state.nextBlink + 0.12)
      state.nextBlink = t + 2.5 + Math.random() * 4;

    if (!still) {
      waves(t);
      flyby(t);
    }
  }

  function idle(t: number) {
    if (state.mood === "listening") return;
    if (!state.fidget && t > state.nextFidget && !state.walkTo) {
      const roll = Math.random();
      state.fidget = {
        kind: roll < 0.35 ? "preen" : roll < 0.55 ? "stretch" : "glance",
        at: t,
        yaw: (Math.random() - 0.5) * 1.8,
      };
    }
    const f = state.fidget;
    if (f && t - f.at > 1.6) {
      state.fidget = null;
      state.nextFidget = t + 5 + Math.random() * 7;
    }
    if (f?.kind === "preen") {
      state.yawTarget = 1.9;
      state.pitchTarget = 0.6;
    } else if (f?.kind === "glance") {
      state.yawTarget = f.yaw;
      state.pitchTarget = -0.1;
    } else {
      state.yawTarget = 0.25;
      state.pitchTarget = 0;
    }
  }

  const seaPosition = habitat.sea.geometry.getAttribute("position");
  function waves(t: number) {
    const base = habitat.seaBase;
    for (let i = 0; i < seaPosition.count; i++) {
      const x = base[i * 3];
      const z = base[i * 3 + 2];
      seaPosition.setY(
        i,
        Math.sin(x * 0.7 + t * 0.9) * 0.06 + Math.cos(z * 0.9 - t * 0.7) * 0.05,
      );
    }
    seaPosition.needsUpdate = true;
    habitat.sea.geometry.computeVertexNormals();
  }

  function flyby(t: number) {
    const span = 9;
    const age = t - state.friendAt;
    if (age < 0) {
      friend.root.visible = false;
      return;
    }
    if (age > span) {
      state.friendAt = t + 18 + Math.random() * 20;
      friend.root.visible = false;
      return;
    }
    friend.root.visible = true;
    const x = -14 + (age / span) * 26;
    friend.root.position.set(x, 1.2 + Math.sin(age * 1.3) * 0.3, -7);
    friend.root.rotation.y = Math.PI / 2;
    const beat = Math.sin(age * 22) * 1.1;
    friend.wings[0].rotation.z = 0.6 + beat;
    friend.wings[1].rotation.z = -0.6 - beat;
  }

  let frame = 0;
  let last = performance.now();
  let visible = true;
  function render() {
    renderer.render(scene, camera);
  }
  function loop(now: number) {
    frame = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!visible || document.hidden) return;
    controls.update();
    step(dt);
    render();
  }
  const watcher = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
  });
  watcher.observe(canvas);
  // With reduced motion there's no animation loop. Kelp moves straight to
  // each new pose and the scene is drawn again only when something changes.
  function settle() {
    for (let i = 0; i < 60; i++) step(1 / 30);
    render();
  }
  if (still) {
    controls.addEventListener("change", render);
    settle();
  } else {
    frame = requestAnimationFrame(loop);
  }
  resize();

  return {
    setMood(mood, beat) {
      setMood(mood, beat);
      if (still) settle();
    },
    lookAt,
    poke,
    dispose() {
      cancelAnimationFrame(frame);
      resizer.disconnect();
      watcher.disconnect();
      controls.dispose();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointermove", onHover);
      for (const g of kit.geometries) g.dispose();
      for (const m of kit.materials) m.dispose();
      kit.ramp.dispose();
      renderer.dispose();
    },
  };
}

function angleGap(from: number, to: number) {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}
