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
  // Toss Kelp a capelin.
  feed(): void;
  // Kelp's bill moves while its answer is read aloud.
  setSpeaking(speaking: boolean): void;
  // Keep Kelp clear of a panel covering this much of the right or bottom
  // of the canvas, in pixels.
  setInset(inset: { right: number; bottom: number }): void;
  dispose(): void;
};

const INK = "#15222d";
const PAPER = "#f3f6f6";
const SLATE = "#6d7c86";
const FACE = "#dfe5e6";
const RED = "#b3312a";
const OCHRE = "#e2ac1a";
const BILL_BASE = "#9fb0ba";
const BILL_GROOVE = "#d9714f";
const GAPE = "#f0b23a";
const FEET = "#d8662f";
const MOSS = "#6f8a58";
const MOSS_DARK = "#4f6a43";
const ROCK = "#8e999d";
const ROCK_DARK = "#6c787d";
const RUST = "#8a6a52";
const FOAM = "#eef2f2";
const THRIFT = "#d98aa2";
const SEA = "#7f97a4";
const FOG = "#dbe2e4";
const BURROW = "#20282e";

// Where things are on the ledge. Kelp faces +z in its own frame.
const HOME = new THREE.Vector3(-0.5, 0, 0.5);
const HOME_HEADING = -0.2;
const MOUND = new THREE.Vector3(0.6, 0, -0.95);
const LEDGE_RADIUS = 1.55;
const SEA_LEVEL = -2.9;
// How far below the waterline Kelp sits while it floats.
const FLOAT_DEPTH = 0.4;

function waveHeight(x: number, z: number, t: number) {
  return (
    Math.sin(x * 0.7 + t * 0.9) * 0.06 + Math.cos(z * 0.9 - t * 0.7) * 0.05
  );
}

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

// Fine streaks that read as feathers once the light hits them. Drawn once
// on a canvas and used as a bump map on Kelp's body, head and wings.
function featherTexture() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const g = canvas.getContext("2d")!;
  g.fillStyle = "#808080";
  g.fillRect(0, 0, size, size);
  const random = mulberry32(5);
  for (let i = 0; i < 1400; i++) {
    const x = random() * size;
    const y = random() * size;
    const length = 6 + random() * 10;
    const shade = 90 + Math.floor(random() * 90);
    g.strokeStyle = `rgba(${shade},${shade},${shade},0.55)`;
    g.lineWidth = 1 + random();
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + 2, y + length / 2, x + random() * 2, y + length);
    g.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 3);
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
  feathers: THREE.Texture;
  textures: THREE.Texture[];
  materials: THREE.Material[];
  geometries: THREE.BufferGeometry[];
};

function shaded(
  kit: Kit,
  color = "#ffffff",
  vertexColors = false,
  options: THREE.MeshStandardMaterialParameters = {},
) {
  const material = new THREE.MeshStandardMaterial({
    color,
    vertexColors,
    roughness: 0.85,
    metalness: 0,
    ...options,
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

const BILL_LENGTH = 0.26;

// One half of the bill, drawn side on and given depth. The upper half meets
// the lower along a line from the base to the tip, so the lower half can
// hinge open while Kelp talks.
function billHalf(kit: Kit, upper: boolean) {
  const shape = new THREE.Shape();
  if (upper) {
    shape.moveTo(0, -0.012);
    shape.lineTo(0, 0.13);
    shape.quadraticCurveTo(0.12, 0.14, BILL_LENGTH, -0.03);
    shape.lineTo(0, -0.012);
  } else {
    shape.moveTo(0, -0.12);
    shape.lineTo(0, -0.012);
    shape.lineTo(BILL_LENGTH, -0.03);
    shape.quadraticCurveTo(0.14, -0.09, 0, -0.12);
  }
  let geometry: THREE.BufferGeometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.14,
    bevelEnabled: false,
    curveSegments: 10,
    steps: 1,
  });
  geometry.translate(0, 0, -0.07);
  // Narrow towards the tip, like a real puffin's bill.
  const position = geometry.getAttribute("position");
  for (let i = 0; i < position.count; i++) {
    const along = position.getX(i) / BILL_LENGTH;
    position.setZ(i, position.getZ(i) * (1 - 0.68 * along));
  }
  geometry.deleteAttribute("uv");
  geometry.deleteAttribute("normal");
  geometry = mergeVertices(geometry);
  // Grey-blue plate at the base, a yellow ridge, then red with paler grooves.
  paint(geometry, (p) => {
    const along = p.x / BILL_LENGTH;
    if (along < 0.15) return BILL_BASE;
    if (along < 0.24) return OCHRE;
    if (Math.abs(along - 0.52) < 0.03 || Math.abs(along - 0.72) < 0.025) {
      return BILL_GROOVE;
    }
    return RED;
  });
  geometry.rotateY(-Math.PI / 2);
  geometry.computeVertexNormals();
  kit.geometries.push(geometry);
  return geometry;
}

// A webbed foot: three toes joined by skin, flat on the ground.
function footShape(kit: Kit) {
  const shape = new THREE.Shape();
  shape.moveTo(-0.025, 0);
  shape.lineTo(-0.085, 0.15);
  shape.quadraticCurveTo(-0.05, 0.14, -0.03, 0.16);
  shape.lineTo(0, 0.19);
  shape.lineTo(0.03, 0.16);
  shape.quadraticCurveTo(0.05, 0.14, 0.085, 0.15);
  shape.lineTo(0.025, 0);
  shape.lineTo(-0.025, 0);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.018,
    bevelEnabled: false,
  });
  geometry.rotateX(Math.PI / 2);
  geometry.translate(0, 0.02, -0.02);
  kit.geometries.push(geometry);
  return geometry;
}

type Puffin = {
  root: THREE.Group;
  bob: THREE.Group;
  head: THREE.Group;
  jaw: THREE.Group;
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
  const feathered = shaded(kit, "#ffffff", true, {
    bumpMap: kit.feathers,
    bumpScale: 2,
    roughness: 0.9,
  });
  const plain = (color: string) => shaded(kit, color);

  // Black back, white front, narrowing to a black collar under the chin.
  const body = ink(
    new THREE.Mesh(
      ellipsoid(kit, 5, [0.4, 0.55, 0.38], (p) =>
        p.y < -0.62 || (p.z > 0.05 + 0.5 * Math.max(0, p.y) && p.y < 0.5)
          ? PAPER
          : INK,
      ),
      feathered,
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

  // Folded wings, long and pointed towards the tail.
  const wingGeometry = paint(new THREE.IcosahedronGeometry(1, 4), () => INK);
  {
    const position = wingGeometry.getAttribute("position");
    for (let i = 0; i < position.count; i++) {
      const y = position.getY(i);
      const taper = y < 0 ? 1 + y * 0.75 : 1;
      position.setXYZ(
        i,
        position.getX(i) * 0.07 * taper,
        y * 0.36,
        position.getZ(i) * 0.22 * taper - (y < 0 ? y * y * 0.08 : 0),
      );
    }
    wingGeometry.computeVertexNormals();
    kit.geometries.push(wingGeometry);
  }
  const wings: THREE.Group[] = [];
  for (const side of [1, -1]) {
    const pivot = new THREE.Group();
    pivot.position.set(0.35 * side, 0.82, -0.04);
    const wing = ink(new THREE.Mesh(wingGeometry, feathered), 0.012);
    wing.position.set(0.02 * side, -0.27, 0);
    pivot.add(wing);
    pivot.rotation.z = 0.1 * side;
    bob.add(pivot);
    wings.push(pivot);
  }

  const legGeometry = new THREE.CylinderGeometry(0.028, 0.034, 0.13, 8);
  const webbed = footShape(kit);
  kit.geometries.push(legGeometry);
  for (const side of [1, -1]) {
    const leg = new THREE.Mesh(legGeometry, plain(FEET));
    leg.position.set(0.13 * side, 0.065, 0.03);
    const foot = new THREE.Mesh(webbed, plain(FEET));
    foot.position.set(0.14 * side, 0, 0.03);
    foot.rotation.y = 0.18 * side;
    bob.add(leg, foot);
  }

  const head = new THREE.Group();
  head.position.set(0, 1.08, 0.07);
  head.rotation.order = "YXZ";
  bob.add(head);

  // Black crown and nape, pale grey face, black collar.
  const skull = ink(
    new THREE.Mesh(
      ellipsoid(kit, 5, [0.25, 0.25, 0.27], (p) =>
        p.y > 0.38 || (p.z < -0.3 && p.y > -0.35) || p.y < -0.6 ? INK : FACE,
      ),
      feathered,
    ),
    0.016,
  );
  head.add(skull);

  const beak = new THREE.Group();
  beak.position.set(0, -0.03, 0.2);
  head.add(beak);
  const billMaterial = shaded(kit, "#ffffff", true, { roughness: 0.45 });
  const upperBill = ink(
    new THREE.Mesh(billHalf(kit, true), billMaterial),
    0.007,
  );
  const jaw = new THREE.Group();
  jaw.position.set(0, -0.012, 0);
  const lowerBill = ink(
    new THREE.Mesh(billHalf(kit, false), billMaterial),
    0.007,
  );
  lowerBill.position.y = 0.012;
  jaw.add(lowerBill);
  beak.add(upperBill, jaw);
  // The fleshy yellow rosette at the corner of the mouth.
  const gapeGeometry = new THREE.SphereGeometry(0.022, 10, 8);
  gapeGeometry.scale(0.5, 1, 1);
  kit.geometries.push(gapeGeometry);
  for (const side of [1, -1]) {
    const gape = new THREE.Mesh(gapeGeometry, plain(GAPE));
    gape.position.set(0.062 * side, -0.035, 0.015);
    beak.add(gape);
  }

  const eyeGeometry = new THREE.SphereGeometry(0.034, 16, 12);
  kit.geometries.push(eyeGeometry);
  const eyes: THREE.Mesh[] = [];
  // Each eye has a thin red ring, a small dark horn above it and a grey
  // groove running back from it, as real puffins do in summer.
  const ringGeometry = new THREE.TorusGeometry(0.04, 0.008, 6, 18);
  const glintGeometry = new THREE.SphereGeometry(0.009, 8, 6);
  const glintMaterial = new THREE.MeshBasicMaterial({ color: "#ffffff" });
  kit.geometries.push(glintGeometry);
  kit.materials.push(glintMaterial);
  const hornGeometry = new THREE.ConeGeometry(0.018, 0.05, 4);
  const grooveGeometry = new THREE.CapsuleGeometry(0.006, 0.08, 2, 6);
  kit.geometries.push(ringGeometry, hornGeometry, grooveGeometry);
  for (const side of [1, -1]) {
    const socket = new THREE.Group();
    socket.position.set(0.185 * side, 0.055, 0.135);
    socket.lookAt(
      new THREE.Vector3(0.9 * side, 0.15, 0.9).add(socket.position),
    );
    head.add(socket);
    const eye = new THREE.Mesh(
      eyeGeometry,
      shaded(kit, "#0b1015", false, { roughness: 0.2 }),
    );
    const ring = new THREE.Mesh(ringGeometry, plain(RED));
    ring.position.z = -0.004;
    const horn = new THREE.Mesh(hornGeometry, plain(INK));
    horn.position.set(0, 0.06, -0.006);
    const groove = new THREE.Mesh(grooveGeometry, plain(SLATE));
    groove.position.set(-0.07 * side, -0.02, -0.02);
    groove.rotation.z = (Math.PI / 2 - 0.35) * side;
    // A small catchlight keeps the eye from looking like a hole.
    const glint = new THREE.Mesh(glintGeometry, glintMaterial);
    glint.position.set(0.008 * side, 0.012, 0.028);
    socket.add(eye, ring, horn, groove, glint);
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

  root.traverse((part) => {
    if (
      part instanceof THREE.Mesh &&
      !(part.material instanceof THREE.ShaderMaterial)
    ) {
      part.castShadow = true;
    }
  });

  return {
    root,
    bob,
    head,
    jaw,
    wings: [wings[0], wings[1]],
    eyes,
    note,
    parts: [body, skull, upperBill, lowerBill, ...wings],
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
    // Layered rock, like the sandstone and shale along the coast here,
    // with streaks of rust where water runs down.
    const band = Math.sin(p.y * 7 + Math.sin(angle * 3) * 0.8);
    c.set(
      top ? MOSS : depth < 0.06 ? MOSS_DARK : band > 0.35 ? ROCK : ROCK_DARK,
    );
    if (!top && depth >= 0.06 && random() > 0.9)
      c.lerp(new THREE.Color(RUST), 0.5);
    colors.set([c.r, c.g, c.b], i * 3);
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  kit.geometries.push(geometry);
  return new THREE.Mesh(
    geometry,
    shaded(kit, "#ffffff", true, { flatShading: true, roughness: 0.95 }),
  );
}

function makeHabitat(kit: Kit, scene: THREE.Scene) {
  const random = mulberry32(42);
  const ledge = outline(kit, makeLedge(kit), 0.012);
  ledge.receiveShadow = true;
  scene.add(ledge);

  // The mound of turf with Kelp's burrow in it.
  const mound = outline(
    kit,
    new THREE.Mesh(
      ellipsoid(kit, 3, [0.9, 0.42, 0.75], () => MOSS),
      shaded(kit, "#ffffff", true),
    ),
    0.012,
  );
  mound.position.copy(MOUND);
  mound.receiveShadow = true;
  mound.castShadow = true;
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
  const tufts = 84;
  const blades = new THREE.InstancedMesh(
    bladeGeometry,
    shaded(kit, "#ffffff"),
    tufts * 5,
  );
  // Grass in a few greens, with the odd blade gone to straw in the wind.
  const grassColours = ["#4f6a43", "#5d7a4c", "#6f8a58", "#7c9461", "#a69b6a"];
  const bladeColour = new THREE.Color();
  const stems = new THREE.InstancedMesh(
    stemGeometry,
    shaded(kit, MOSS_DARK),
    40,
  );
  const blooms = new THREE.InstancedMesh(
    bloomGeometry,
    shaded(kit, THRIFT),
    40,
  );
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
  for (let tuft = 0; tuft < tufts; tuft++) {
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
      bladeColour.set(
        grassColours[Math.floor(random() * random() * grassColours.length)],
      );
      blades.setColorAt(tuft * 5 + b, bladeColour);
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
  blades.castShadow = true;
  blades.receiveShadow = true;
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
        shaded(kit, "#ffffff", true),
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
  const sea = new THREE.Mesh(
    seaGeometry,
    shaded(kit, SEA, false, { roughness: 0.32, metalness: 0.1 }),
  );
  sea.receiveShadow = true;

  // White water where the swell breaks on the foot of the cliff.
  const foamGeometry = new THREE.RingGeometry(1, 1.22, 64, 1);
  foamGeometry.rotateX(-Math.PI / 2);
  {
    const position = foamGeometry.getAttribute("position");
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i);
      const z = position.getZ(i);
      const angle = Math.atan2(z, x);
      const r = Math.hypot(x, z) * ledgeRadius(angle) * 1.32;
      position.setXYZ(i, Math.cos(angle) * r, 0, Math.sin(angle) * r);
    }
  }
  kit.geometries.push(foamGeometry);
  const foamMaterial = new THREE.MeshBasicMaterial({
    color: FOAM,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  kit.materials.push(foamMaterial);
  const foam = new THREE.Mesh(foamGeometry, foamMaterial);
  foam.position.y = -2.86;
  scene.add(foam);
  sea.position.y = -2.9;
  scene.add(sea);

  // Islands off to the south, like the ones in Witless Bay.
  for (const [x, z, w, h] of [[-21, -2, 2.6, 0.9]]) {
    const island = new THREE.Mesh(
      ellipsoid(kit, 1, [w, h, w * 0.45], () => ROCK_DARK),
      shaded(kit, "#ffffff", true),
    );
    island.position.set(x, -2.9, z);
    scene.add(island);
  }

  return {
    ledge,
    sea,
    foam,
    seaBase: seaGeometry.getAttribute("position").array.slice(),
  };
}

// Across the water, the way St. John's looks from the cliffs south of the
// Narrows: Signal Hill with Cabot Tower on top, the gap of the Narrows, and
// rows of brightly painted houses climbing the hill behind the harbour. The
// colours are kept soft so the fog can take them.
const HOUSE_COLOURS = [
  "#c44d3c",
  "#e0b13a",
  "#3f6f9c",
  "#5e8f5a",
  "#d4793a",
  "#7a5a8c",
  "#2f8a8a",
  "#e6d8b8",
];

function makeStJohns(kit: Kit, scene: THREE.Scene) {
  const random = mulberry32(1897);
  const town = new THREE.Group();
  // Off to the left of the ledge, so the panel on the right doesn't hide it.
  town.position.set(-7.5, -2.9, -20);
  town.rotation.y = 0.25;
  town.scale.setScalar(1.3);
  scene.add(town);

  const hillMaterial = shaded(kit, "#7c8f74");
  const rockMaterial = shaded(kit, "#8d9597");

  // Signal Hill: a long ridge with a steep face down to the Narrows.
  const hill = new THREE.Mesh(
    ellipsoid(kit, 2, [3.4, 1.9, 1.6], () => "#ffffff"),
    hillMaterial,
  );
  hill.position.set(-2.6, 0, 0);
  const cliff = new THREE.Mesh(
    ellipsoid(kit, 1, [1.2, 1.5, 1.3], () => "#ffffff"),
    rockMaterial,
  );
  cliff.position.set(0.3, -0.1, 0.3);
  town.add(hill, cliff);

  // Cabot Tower: a square stone tower with battlements and a small turret.
  const stone = shaded(kit, "#cfc8bb");
  const tower = new THREE.Group();
  tower.position.set(-2.2, 1.72, 0);
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.42, 0.34), stone);
  body.position.y = 0.21;
  const turret = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.07, 0.56, 8),
    stone,
  );
  turret.position.set(0.15, 0.28, 0.15);
  const merlon = new THREE.BoxGeometry(0.07, 0.06, 0.07);
  kit.geometries.push(body.geometry, turret.geometry, merlon);
  tower.add(body, turret);
  for (let i = 0; i < 4; i++) {
    for (const [x, z] of [
      [-0.135 + i * 0.09, -0.135],
      [-0.135 + i * 0.09, 0.135],
      [-0.135, -0.135 + i * 0.09],
      [0.135, -0.135 + i * 0.09],
    ]) {
      const m = new THREE.Mesh(merlon, stone);
      m.position.set(x, 0.45, z);
      tower.add(m);
    }
  }
  const flag = new THREE.Mesh(
    new THREE.PlaneGeometry(0.12, 0.07),
    shaded(kit, "#b3312a"),
  );
  kit.geometries.push(flag.geometry);
  flag.position.set(0.21, 0.64, 0.15);
  tower.add(flag);
  town.add(tower);

  // The city side: a slope with rows of jellybean houses.
  const slope = new THREE.Mesh(
    ellipsoid(kit, 2, [4.2, 1.5, 1.8], () => "#ffffff"),
    hillMaterial,
  );
  slope.position.set(4.2, -0.2, -0.6);
  town.add(slope);

  const houseGeometry = new THREE.BoxGeometry(0.16, 0.19, 0.15);
  houseGeometry.translate(0, 0.095, 0);
  const roofGeometry = new THREE.ConeGeometry(0.125, 0.08, 4);
  roofGeometry.rotateY(Math.PI / 4);
  roofGeometry.scale(0.92, 1, 0.84);
  roofGeometry.translate(0, 0.23, 0);
  kit.geometries.push(houseGeometry, roofGeometry);
  const count = 64;
  const houses = new THREE.InstancedMesh(
    houseGeometry,
    shaded(kit, "#ffffff"),
    count,
  );
  const roofs = new THREE.InstancedMesh(
    roofGeometry,
    shaded(kit, "#3b444b"),
    count,
  );
  const m = new THREE.Matrix4();
  const colour = new THREE.Color();
  let n = 0;
  // Height of the slope's surface, so each house sits on the hill.
  const ground = (x: number, z: number) => {
    const dx = (x - slope.position.x) / 4.2;
    const dz = (z - slope.position.z) / 1.8;
    const inside = 1 - dx * dx - dz * dz;
    return inside > 0 ? slope.position.y + 1.5 * Math.sqrt(inside) : -1;
  };
  for (let row = 0; row < 6 && n < count; row++) {
    const z = 0.95 - row * 0.3;
    // Rows get shorter as they climb the hill.
    const span = 3.6 - row * 0.45;
    for (
      let x = 1.6;
      x < 1.6 + span && n < count;
      x += 0.22 + random() * 0.12
    ) {
      const zz = z + (random() - 0.5) * 0.06;
      const y = ground(x, zz);
      if (y < 0.05) continue;
      m.makeTranslation(x, y - 0.03, zz);
      houses.setMatrixAt(n, m);
      roofs.setMatrixAt(n, m);
      colour.set(HOUSE_COLOURS[Math.floor(random() * HOUSE_COLOURS.length)]);
      houses.setColorAt(n, colour);
      n++;
    }
  }
  houses.count = n;
  roofs.count = n;
  town.add(houses, roofs);
}

// A capelin: a small silver fish, dark blue along the back.
function makeCapelin(kit: Kit) {
  const fish = new THREE.Group();
  const body = new THREE.Mesh(
    ellipsoid(kit, 3, [0.04, 0.035, 0.15], (p) =>
      p.y > 0.25 ? "#3b5568" : p.y > -0.2 ? "#9fb3bd" : "#e7ecee",
    ),
    shaded(kit, "#ffffff", true, { metalness: 0.45, roughness: 0.3 }),
  );
  const tail = new THREE.Mesh(
    new THREE.ConeGeometry(0.05, 0.08, 3),
    shaded(kit, "#5d7484", false, { metalness: 0.3, roughness: 0.4 }),
  );
  tail.geometry.scale(0.3, 1, 1);
  tail.rotation.x = -Math.PI / 2;
  tail.position.z = -0.17;
  kit.geometries.push(tail.geometry);
  fish.add(body, tail);
  fish.visible = false;
  return fish;
}

// Cape Spear, off to the south: a bare headland with the 1836
// lighthouse, a square keeper's house with its lantern in the roof, and the
// 1955 tower beside it that carries the working light. Its lamp flashes three
// times every fifteen seconds, like the real one.
function makeCapeSpear(kit: Kit, scene: THREE.Scene) {
  const cape = new THREE.Group();
  // Small and low on the left, so the lighthouse sits in open sea below the
  // page title. Any bigger or further out and the tower ends up behind the
  // header or above the top of the frame.
  cape.position.set(-11.5, -2.9, -5.5);
  cape.rotation.y = 0.9;
  cape.scale.setScalar(0.5);
  scene.add(cape);

  const land = new THREE.Mesh(
    ellipsoid(kit, 2, [5.5, 2.1, 2.2], () => "#ffffff"),
    shaded(kit, "#7f9170", false, { flatShading: true }),
  );
  const cliff = new THREE.Mesh(
    ellipsoid(kit, 1, [1.6, 1.9, 1.7], () => "#ffffff"),
    shaded(kit, ROCK_DARK, false, { flatShading: true }),
  );
  cliff.position.set(4.6, -0.2, 0.4);
  cape.add(land, cliff);

  const white = shaded(kit, "#f1f1ec");
  const dark = shaded(kit, "#3c4448");
  const red = shaded(kit, "#a8342c");
  const top = 2.05;

  const house = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.38, 0.6), white);
  house.position.set(1.4, top + 0.19, 0);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.22, 4), dark);
  roof.rotation.y = Math.PI / 4;
  roof.position.set(1.4, top + 0.49, 0);
  const lantern = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.09, 0.2, 8),
    white,
  );
  lantern.position.set(1.4, top + 0.66, 0);
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2),
    red,
  );
  dome.position.set(1.4, top + 0.76, 0);

  const tower = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.16, 0.95, 12),
    white,
  );
  tower.position.set(2.3, top + 0.42, 0.1);
  const gallery = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.2, 0.04, 12),
    dark,
  );
  gallery.position.set(2.3, top + 0.91, 0.1);
  const lamp = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.1, 0.16, 10),
    shaded(kit, "#f7e3a3", false, {
      emissive: new THREE.Color("#f7d77a"),
      emissiveIntensity: 0.6,
    }),
  );
  lamp.position.set(2.3, top + 1.01, 0.1);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.1, 10), red);
  cap.position.set(2.3, top + 1.14, 0.1);
  for (const mesh of [house, roof, lantern, dome, tower, gallery, lamp, cap]) {
    kit.geometries.push(mesh.geometry);
    cape.add(mesh);
  }

  // The flash, as a soft glow drawn on top of the fog.
  const glowCanvas = document.createElement("canvas");
  glowCanvas.width = 64;
  glowCanvas.height = 64;
  const g = glowCanvas.getContext("2d")!;
  const gradient = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, "rgba(255,244,210,1)");
  gradient.addColorStop(0.3, "rgba(255,226,150,0.55)");
  gradient.addColorStop(1, "rgba(255,226,150,0)");
  g.fillStyle = gradient;
  g.fillRect(0, 0, 64, 64);
  const glowTexture = new THREE.CanvasTexture(glowCanvas);
  const glowMaterial = new THREE.SpriteMaterial({
    map: glowTexture,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    opacity: 0,
  });
  kit.materials.push(glowMaterial);
  kit.textures.push(glowTexture);
  const glow = new THREE.Sprite(glowMaterial);
  // The cape is drawn at half size, so the glow is scaled up to keep the
  // flash easy to spot from the ledge.
  glow.scale.setScalar(3.2);
  glow.position.copy(lamp.position);
  cape.add(glow);

  return {
    // Three flashes, three seconds apart, then dark until the fifteen
    // seconds are up.
    flash(t: number) {
      const phase = t % 15;
      let level = 0;
      for (const at of [0, 3, 6]) {
        const d = phase - at;
        if (d >= 0 && d < 0.9)
          level = Math.max(level, Math.sin((d / 0.9) * Math.PI));
      }
      glowMaterial.opacity = level;
    },
  };
}

export function createStage(
  canvas: HTMLCanvasElement,
  options: {
    reducedMotion: boolean;
    onPoke: () => void;
    // Called once Kelp has eaten, with how many fish it has had.
    onFed: (count: number) => void;
  },
): Stage {
  const still = options.reducedMotion;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const kit: Kit = {
    feathers: featherTexture(),
    textures: [],
    materials: [],
    geometries: [],
  };
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(FOG, 12, 48);
  scene.add(new THREE.HemisphereLight("#eef3f4", "#56664c", 1.6));
  // Low morning light from the east, off the water.
  const sun = new THREE.DirectionalLight("#fff6e6", 2.2);
  sun.position.set(6, 5, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -3;
  sun.shadow.camera.right = 3;
  sun.shadow.camera.top = 3;
  sun.shadow.camera.bottom = -3;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 20;
  sun.shadow.bias = -0.0015;
  sun.shadow.radius = 3;
  scene.add(sun);

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 80);
  camera.position.set(4.4, 2.35, 7.3);
  const controls = new OrbitControls(camera, canvas);
  controls.target.set(0.1, 0.3, 0);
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
  const homeTarget = controls.target.clone();
  const homeDistance = camera.position.distanceTo(homeTarget);

  const habitat = makeHabitat(kit, scene);
  makeStJohns(kit, scene);
  const capeSpear = makeCapeSpear(kit, scene);
  const kelp = makePuffin(kit, true);
  kelp.root.position.copy(HOME);
  kelp.root.rotation.y = HOME_HEADING;
  scene.add(kelp.root);

  const capelin = makeCapelin(kit);
  scene.add(capelin);

  const friend = makePuffin(kit, false);
  friend.root.scale.setScalar(0.5);
  friend.bob.rotation.x = 1.25;
  friend.root.visible = false;
  scene.add(friend.root);

  // Where Kelp stands to look into the burrow.
  const toCamera = new THREE.Vector3(0.55, 0, 0.83).normalize();
  const burrowStand = MOUND.clone().addScaledVector(toCamera, 1.05);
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
    speaking: false,
    inset: { right: 0, bottom: 0 },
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
    // A fish in the air: where it started and when it was thrown.
    toss: null as null | { from: THREE.Vector3; at: number },
    gulpAt: -10,
    fed: 0,
    // On the ledge, in the air, or out on the water.
    place: "ledge" as "ledge" | "air" | "water",
    flight: null as null | {
      from: THREE.Vector3;
      to: THREE.Vector3;
      at: number;
      length: number;
      landOn: "ledge" | "water";
      face: number | null;
    },
    paddleTo: null as THREE.Vector3 | null,
    diveAt: -10,
    nextDive: 0,
    swimSince: 0,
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
      state.place = "ledge";
      state.walkTo = null;
      if (face !== null) state.heading = state.headingTarget = face;
      return;
    }
    if (state.place !== "ledge") {
      fly(flat, "ledge", face);
      return;
    }
    state.walkTo = flat;
    state.faceWhenThere = face;
  }

  // Off the ledge and down to the water, or back up again, in an arc.
  function fly(
    to: THREE.Vector3,
    landOn: "ledge" | "water",
    face: number | null,
  ) {
    const from = kelp.root.position.clone();
    state.walkTo = null;
    state.paddleTo = null;
    state.flight = {
      from,
      to: to.clone(),
      at: state.clock,
      length: 1.2 + from.distanceTo(to) * 0.22,
      landOn,
      face,
    };
    state.place = "air";
  }

  function swimTo(point: THREE.Vector3) {
    const to = point.clone().setY(SEA_LEVEL - FLOAT_DEPTH);
    if (still) {
      kelp.root.position.copy(to);
      state.place = "water";
      return;
    }
    if (state.place === "water") state.paddleTo = to;
    else if (state.place === "ledge") fly(to, "water", null);
  }

  function setMood(mood: KelpMood, beat: number) {
    const fresh = beat !== state.beat || mood !== state.mood;
    const was = state.mood;
    state.mood = mood;
    state.beat = beat;
    if (!fresh) return;
    state.fidget = null;
    if (mood === "thinking") {
      // Wherever Kelp is, even out on the water, it heads for the burrow.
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

  const bill = new THREE.Vector3();
  function billPosition() {
    return kelp.head.localToWorld(bill.set(0, -0.08, 0.36));
  }

  function feed() {
    if (state.toss) return;
    // Thrown from just below the view, towards the camera's left shoulder.
    const from = new THREE.Vector3(-0.35, -0.85, 0.2).unproject(camera);
    if (still) {
      state.fed += 1;
      state.gulpAt = state.clock;
      options.onFed(state.fed);
      render();
      return;
    }
    state.toss = { from, at: state.clock };
    state.lookPoint = null;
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
    if (ground) return ground.point.y > -0.05 ? ground.point : null;
    const water = raycaster.intersectObject(habitat.sea, false)[0];
    if (water) {
      const out = Math.hypot(water.point.x, water.point.z);
      // Clear of the foot of the cliff, and not too far out to sea.
      if (out > 3) {
        const point = water.point.clone();
        if (out > 18) point.multiplyScalar(18 / out);
        return { swim: point };
      }
    }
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
    else if (hit && "swim" in hit) {
      if (state.mood !== "thinking") swimTo(hit.swim);
      render();
    } else if (hit && state.mood !== "thinking") {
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
    // Shift the picture so Kelp sits in the space the panel leaves.
    const right = Math.min(state.inset.right, w * 0.5);
    const bottom = Math.min(state.inset.bottom, h * 0.6);
    if (right > 0 || bottom > 0) {
      camera.setViewOffset(w + right, h + bottom, right, bottom, w, h);
    } else {
      camera.clearViewOffset();
    }
    // Pull back on narrow screens so the whole ledge stays in view.
    camera.fov = w / h < 1 ? 40 : 30;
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

    // Flying: an arc between the ledge and the water, wings going hard.
    let flying = 0;
    const flight = state.flight;
    if (flight) {
      const p = Math.min(1, (t - flight.at) / flight.length);
      const smooth = p * p * (3 - 2 * p);
      const top = Math.max(flight.from.y, flight.to.y) + 1.1;
      const a = flight.from;
      const b = flight.to;
      const lift = 4 * smooth * (1 - smooth);
      root.position.set(
        a.x + (b.x - a.x) * smooth,
        a.y + (b.y - a.y) * smooth + lift * (top - Math.max(a.y, b.y)),
        a.z + (b.z - a.z) * smooth,
      );
      state.headingTarget = Math.atan2(b.x - a.x, b.z - a.z);
      flying = Math.sin(p * Math.PI);
      if (p >= 1) {
        state.flight = null;
        state.place = flight.landOn;
        if (flight.landOn === "water") {
          state.swimSince = t;
          state.nextDive = t + 4 + Math.random() * 4;
        } else if (flight.face !== null) {
          state.headingTarget = flight.face;
        }
      }
    }

    // Swimming: paddle about, ride the waves, dive now and then, and fly
    // home after a while.
    let afloat = 0;
    let underwater = 0;
    if (state.place === "water") {
      afloat = 1;
      if (state.paddleTo) {
        const gap = state.paddleTo.clone().sub(root.position).setY(0);
        if (gap.length() < 0.05) state.paddleTo = null;
        else {
          state.headingTarget = Math.atan2(gap.x, gap.z);
          root.position.addScaledVector(
            gap.normalize(),
            Math.min(gap.length(), 0.45 * dt),
          );
        }
      }
      if (t > state.nextDive && t - state.diveAt > 3) {
        state.diveAt = t;
        state.nextDive = t + 7 + Math.random() * 6;
      }
      const dive = t - state.diveAt;
      if (dive >= 0 && dive < 2.4) {
        // Down, a moment out of sight, then back up a little way along.
        underwater =
          dive < 0.5 ? dive / 0.5 : dive < 1.8 ? 1 : (2.4 - dive) / 0.6;
        if (dive > 0.5 && dive < 1.8) {
          const ahead = new THREE.Vector3(
            Math.sin(state.heading),
            0,
            Math.cos(state.heading),
          );
          root.position.addScaledVector(ahead, 0.5 * dt);
        }
      }
      const out = Math.hypot(root.position.x, root.position.z);
      if (out < 3) root.position.multiplyScalar(3 / out);
      root.position.y =
        SEA_LEVEL -
        FLOAT_DEPTH +
        waveHeight(root.position.x, root.position.z, t) -
        underwater * 1.4;
      if (t - state.swimSince > 45 && state.mood !== "thinking")
        walk(HOME, HOME_HEADING);
    }

    // Walking: turn towards the spot, then waddle there.
    let waddle = 0;
    if (state.walkTo && state.place === "ledge") {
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
    const atBurrow =
      state.mood === "thinking" && state.place === "ledge" && !state.walkTo;
    if (atBurrow) {
      state.yawTarget = 0;
      state.pitchTarget = 0.55 + Math.sin(t * 5) * 0.08;
      state.leanTarget = 0.3;
    } else {
      state.leanTarget = 0;
      if (state.toss || t - state.gulpAt < 0.6) {
        // The fish decides where Kelp looks (set further down).
      } else if (state.lookPoint && t < state.lookUntil) {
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
    // A fish on its way: Kelp watches it, opens wide and catches it.
    let gape = 0;
    if (state.toss) {
      const length = 0.9;
      const p = (t - state.toss.at) / length;
      const to = billPosition();
      if (p >= 1) {
        state.toss = null;
        capelin.visible = false;
        state.fed += 1;
        state.gulpAt = t;
        state.flapAt = t + 0.5;
        state.hopAt = t + 0.55;
        options.onFed(state.fed);
      } else {
        const a = state.toss.from;
        capelin.visible = true;
        capelin.position.set(
          a.x + (to.x - a.x) * p,
          a.y + (to.y - a.y) * p + Math.sin(p * Math.PI) * 1.2,
          a.z + (to.z - a.z) * p,
        );
        capelin.rotation.set(t * 9, t * 5, 0);
        // Look at the fish, not the cursor.
        const local = kelp.root.worldToLocal(capelin.position.clone());
        state.yawTarget = THREE.MathUtils.clamp(
          Math.atan2(local.x, local.z),
          -1.2,
          1.2,
        );
        state.pitchTarget = -0.35;
        gape = p > 0.55 ? 0.55 : 0;
      }
    }
    // Swallowing: head back, bill shut, a little shake of satisfaction.
    const gulp = t - state.gulpAt;
    if (gulp >= 0 && gulp < 0.6) {
      state.pitchTarget = -0.5 * Math.sin((gulp / 0.6) * Math.PI);
    }

    // Talking: the lower bill opens and closes in an uneven rhythm.
    const chatter =
      state.speaking && !still
        ? Math.max(0, Math.sin(t * 17) * 0.6 + Math.sin(t * 7.3) * 0.4) * 0.32
        : 0;
    kelp.jaw.rotation.x = ease(
      kelp.jaw.rotation.x,
      Math.max(chatter, gape),
      30,
      dt,
    );
    kelp.head.rotation.x = state.pitch;
    kelp.bob.rotation.x =
      state.lean + flying * 1.15 + afloat * 0.3 + underwater * 1.1;
    kelp.root.visible = underwater < 0.9;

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
    const beat =
      flying > 0 ? (0.6 + Math.sin(t * 24) * 0.9) * Math.min(1, flying * 3) : 0;
    kelp.wings[0].rotation.z = 0.1 + spread + stretch + beat;
    kelp.wings[1].rotation.z = -0.1 - spread - beat;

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
      capeSpear.flash(t);
    }
  }

  // When Kelp leaves the ledge the camera goes with it, keeping whatever
  // angle the visitor has turned to, and comes home when Kelp does.
  const want = new THREE.Vector3();
  const offset = new THREE.Vector3();
  function follow(dt: number) {
    const away = state.place !== "ledge";
    if (away) {
      want.copy(kelp.root.position);
      want.y = Math.max(want.y, SEA_LEVEL) + 0.5;
    } else {
      want.copy(homeTarget);
    }
    const k = 1 - Math.exp(-1.6 * dt);
    offset.copy(camera.position).sub(controls.target);
    const distance =
      offset.length() + ((away ? 6.5 : homeDistance) - offset.length()) * k;
    controls.target.lerp(want, k);
    camera.position
      .copy(controls.target)
      .addScaledVector(offset.normalize(), distance);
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
      seaPosition.setY(i, waveHeight(x, z, t));
    }
    seaPosition.needsUpdate = true;
    (habitat.foam.material as THREE.MeshBasicMaterial).opacity =
      0.45 + Math.sin(t * 1.3) * 0.15;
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
    follow(dt);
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
    feed,
    setSpeaking(speaking) {
      state.speaking = speaking;
    },
    setInset(inset) {
      state.inset = inset;
      resize();
    },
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
      kit.feathers.dispose();
      for (const t of kit.textures) t.dispose();
      renderer.dispose();
    },
  };
}

function angleGap(from: number, to: number) {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}
