"use client";

import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { useEffect, useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

type ProductId = "bolso-grande" | "bolso-chico";

type Props = {
  productId: ProductId;
  color: string;
  label: string;
};

type Cfg = {
  W: number;
  botY: number;
  tipY: number;
  scoop: number;
  scoopPow: number;
  capDrop: number;
  capPow: number;
  cornerH: number;
  botQ: number; // 2 = base elíptica, más alto = esquinas más cuadradas
  tipT: number;
  depth: number;
  gK: number;
  pinch: number;
  strapW: number;
  strapRise: number;
  tab: boolean;
  tabX: number;
};

/* ------------------------------------------------------------------ */
/* CONFIGURACIÓN DE LOS DOS MODELOS                                   */
/* ------------------------------------------------------------------ */

// Bolso Grande: 40 x 35 x 8 cm.
// Cuerpo amplio, redondeado y con base curva.
const CASS: Cfg = {
  W: 0.58,
  botY: -0.55,
  tipY: 0.47,
  scoop: 0.28,
  scoopPow: 3.2,
  capDrop: 0.3,
  capPow: 1.6,
  cornerH: 0.42,
  botQ: 2.4,
  tipT: 0.68,
  depth: 0.155,
  gK: 2.6,
  pinch: 0.72,
  strapW: 0.13,
  strapRise: 1.1,
  tab: false,
  tabX: 0,
};

// Bolso Chico: 27 x 15 cm.
// Fuelle expansible real: 3 a 7 cm.
// Silueta más compacta y curvada.
const CHICO: Cfg = {
  W: 0.49,
  botY: -0.35,
  tipY: 0.35,
  scoop: 0.27,
  scoopPow: 2.4,
  capDrop: 0.07,
  capPow: 1.35,
  cornerH: 0.5,
  botQ: 2.25,
  tipT: 0.9,
  depth: 0.1,
  gK: 2.4,
  pinch: 0.38,
  strapW: 0.095,
  strapRise: 0.83,
  tab: true,
  tabX: 0.84,
};

const STRAP_SIDE = new THREE.Vector3(0.5, 0, 0.866).normalize();

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/* ------------------------------------------------------------------ */
/* SILUETA                                                            */
/* ------------------------------------------------------------------ */

function yTop(c: Cfg, t: number) {
  if (t <= c.tipT) {
    const s = t / c.tipT;
    return c.tipY - c.scoop * (1 - Math.pow(s, c.scoopPow));
  }

  const u = (t - c.tipT) / (1 - c.tipT);
  return c.tipY - c.capDrop * Math.pow(u, c.capPow);
}

function yBot(c: Cfg, t: number) {
  const q = c.botQ;

  return (
    c.botY +
    c.cornerH *
      (1 - Math.pow(1 - Math.pow(Math.min(1, t), q), 1 / q))
  );
}

function gx(c: Cfg, t: number) {
  return Math.pow(
    Math.max(0, 1 - Math.pow(Math.min(1, t), c.gK)),
    1 / c.gK
  );
}

function hs(c: Cfg, s: number) {
  const m = 2.2;
  const belly = Math.pow(1 - Math.pow(1 - s, m), 1 / m);

  return belly * (1 - c.pinch * smooth(0.4, 1, s));
}

function surfaceZ(c: Cfg, x: number, y: number) {
  const t = Math.abs(x) / c.W;
  const yb = yBot(c, t);
  const yt = yTop(c, t);
  const s = Math.min(1, Math.max(0, (y - yb) / (yt - yb)));

  return c.depth * gx(c, t) * hs(c, s);
}

function surfaceNormal(c: Cfg, x: number, y: number) {
  const e = 0.01;

  const dzdx =
    (surfaceZ(c, x + e, y) - surfaceZ(c, x - e, y)) / (2 * e);

  const dzdy =
    (surfaceZ(c, x, y + e) - surfaceZ(c, x, y - e)) / (2 * e);

  return new THREE.Vector3(-dzdx, -dzdy, 1).normalize();
}

function edgeX(c: Cfg, y: number) {
  let best = 0;

  for (let i = 0; i <= 200; i++) {
    const t = i / 200;

    if (y >= yBot(c, t) && y <= yTop(c, t)) {
      best = t;
    }
  }

  return best * c.W;
}

/* ------------------------------------------------------------------ */
/* GEOMETRÍA DEL CUERPO                                               */
/* ------------------------------------------------------------------ */

function buildBodyGeometry(c: Cfg) {
  const NX = 120;
  const M = 44;
  const rows = 2 * M + 1;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= NX; i++) {
    const x = -c.W + (2 * c.W * i) / NX;
    const t = Math.abs(x) / c.W;

    const yb = yBot(c, t);
    const yt = yTop(c, t);
    const g = gx(c, t);

    for (let k = 0; k < rows; k++) {
      const front = k <= M;
      const s = front ? 1 - k / M : (k - M) / M;

      const y = yb + s * (yt - yb);
      const z = (front ? 1 : -1) * c.depth * g * hs(c, s);

      positions.push(x, y, z);

      // Coordenadas UV para las texturas textiles.
      uvs.push(i / NX, k / (rows - 1));
    }
  }

  for (let i = 0; i < NX; i++) {
    for (let k = 0; k < rows; k++) {
      const k2 = (k + 1) % rows;

      const a = i * rows + k;
      const b = i * rows + k2;
      const cc = (i + 1) * rows + k;
      const d = (i + 1) * rows + k2;

      indices.push(a, cc, b, b, cc, d);
    }
  }

  let geo = new THREE.BufferGeometry();

  geo.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3)
  );

  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));

  geo.setIndex(indices);

  geo = mergeVertices(geo, 1e-4);
  geo.computeVertexNormals();

  return geo;
}

/* ------------------------------------------------------------------ */
/* TEXTURAS PROCEDURALES                                              */
/* ------------------------------------------------------------------ */

type Fabric = "corduroy" | "gabardine";

function createFabricCanvas(
  fabric: Fabric,
  type: "color" | "bump" | "roughness"
) {
  const canvas = document.createElement("canvas");

  canvas.width = 512;
  canvas.height = 512;

  const ctx = canvas.getContext("2d");

  if (!ctx) {
    throw new Error("No se pudo crear la textura del bolso.");
  }

  if (fabric === "corduroy") {
    // Corderoy: nervaduras verticales.
    const base =
      type === "color"
        ? "#d5d5d5"
        : type === "bump"
          ? "#858585"
          : "#e7e7e7";

    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 512, 512);

    for (let x = 0; x < 512; x += 18) {
      if (type === "color") {
        ctx.fillStyle = "#eeeeee";
        ctx.fillRect(x, 0, 11, 512);

        ctx.fillStyle = "#bdbdbd";
        ctx.fillRect(x + 11, 0, 4, 512);
      }

      if (type === "bump") {
        ctx.fillStyle = "#dedede";
        ctx.fillRect(x, 0, 11, 512);

        ctx.fillStyle = "#505050";
        ctx.fillRect(x + 11, 0, 4, 512);
      }

      if (type === "roughness") {
        ctx.fillStyle = "#d0d0d0";
        ctx.fillRect(x + 11, 0, 4, 512);
      }
    }
  } else {
    // Gabardina: trama diagonal fina.
    const base =
      type === "color"
        ? "#dddddd"
        : type === "bump"
          ? "#888888"
          : "#e5e5e5";

    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 512, 512);

    if (type === "color") {
      ctx.strokeStyle = "#eeeeee";
      ctx.lineWidth = 2;

      for (let i = -512; i < 1024; i += 10) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i - 512, 512);
        ctx.stroke();
      }

      ctx.strokeStyle = "#bcbcbc";
      ctx.lineWidth = 1;

      for (let i = -512; i < 1024; i += 10) {
        ctx.beginPath();
        ctx.moveTo(i + 4, 0);
        ctx.lineTo(i - 508, 512);
        ctx.stroke();
      }
    }

    if (type === "bump") {
      ctx.strokeStyle = "#c9c9c9";
      ctx.lineWidth = 2;

      for (let i = -512; i < 1024; i += 8) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i - 512, 512);
        ctx.stroke();
      }

      ctx.strokeStyle = "#666666";
      ctx.lineWidth = 1;

      for (let i = -512; i < 1024; i += 8) {
        ctx.beginPath();
        ctx.moveTo(i + 4, 0);
        ctx.lineTo(i - 508, 512);
        ctx.stroke();
      }
    }

    if (type === "roughness") {
      ctx.strokeStyle = "#d5d5d5";
      ctx.lineWidth = 1;

      for (let i = -512; i < 1024; i += 8) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i - 512, 512);
        ctx.stroke();
      }
    }
  }

  return canvas;
}

function createFabricTextures(fabric: Fabric) {
  const map = new THREE.CanvasTexture(createFabricCanvas(fabric, "color"));

  const bumpMap = new THREE.CanvasTexture(
    createFabricCanvas(fabric, "bump")
  );

  const roughnessMap = new THREE.CanvasTexture(
    createFabricCanvas(fabric, "roughness")
  );

  [map, bumpMap, roughnessMap].forEach((texture) => {
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(1, 1);
    texture.anisotropy = 8;
    texture.needsUpdate = true;
  });

  map.colorSpace = THREE.SRGBColorSpace;

  return { map, bumpMap, roughnessMap };
}

/* ------------------------------------------------------------------ */
/* CORREA                                                             */
/* ------------------------------------------------------------------ */

const TAB_H = 0.08; // alto de la lengüeta de cuero (bolso chico)
const HOOK_REACH = 0.118; // desde el borde de la lengüeta hasta donde entra la correa

function strapAnchor(c: Cfg) {
  if (!c.tab) {
    return {
      x: c.W * c.tipT,
      y: c.tipY - 0.015,
      tabTop: 0,
    };
  }

  const x = c.W * c.tabX;
  const tabTop = yTop(c, c.tabX) - 0.012 + TAB_H;

  return {
    x,
    y: tabTop + HOOK_REACH,
    tabTop,
  };
}

function buildStrapCurve(c: Cfg) {
  const { x, y } = strapAnchor(c);
  const apexY = y + c.strapRise;

  const A = new THREE.Vector3(-x, y, 0);
  const top = new THREE.Vector3(-0.05, apexY - 0.06, 0);
  const mid = A.clone().lerp(top, 0.5);

  return new THREE.CatmullRomCurve3(
    [
      A,
      mid,
      top,
      new THREE.Vector3(0, apexY, 0),
      new THREE.Vector3(0.05, apexY - 0.06, 0),
      new THREE.Vector3(-mid.x, mid.y, 0),
      new THREE.Vector3(x, y, 0),
    ],
    false,
    "centripetal"
  );
}

function strapSide(tan: THREE.Vector3) {
  return STRAP_SIDE.clone()
    .sub(tan.clone().multiplyScalar(STRAP_SIDE.dot(tan)))
    .normalize();
}

function buildStrapGeometry(c: Cfg, curve: THREE.CatmullRomCurve3) {
  const N = 140;
  const hw = c.strapW / 2;
  const ht = 0.007;

  const positions: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= N; i++) {
    const p = curve.getPointAt(i / N);
    const tan = curve.getTangentAt(i / N);
    const side = strapSide(tan);
    const nrm = new THREE.Vector3().crossVectors(tan, side).normalize();

    const corners: [number, number][] = [
      [-hw, -ht],
      [hw, -ht],
      [hw, ht],
      [-hw, ht],
    ];

    corners.forEach(([a, b]) => {
      const v = p.clone().addScaledVector(side, a).addScaledVector(nrm, b);

      positions.push(v.x, v.y, v.z);
    });

    if (i < N) {
      for (let k = 0; k < 4; k++) {
        const k2 = (k + 1) % 4;

        const a = i * 4 + k;
        const b = i * 4 + k2;
        const d = (i + 1) * 4 + k;
        const e = (i + 1) * 4 + k2;

        indices.push(a, d, b, b, d, e);
      }
    }
  }

  const geo = new THREE.BufferGeometry();

  geo.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3)
  );

  geo.setIndex(indices);
  geo.computeVertexNormals();

  return geo;
}

function strapFrame(curve: THREE.CatmullRomCurve3, u: number) {
  const p = curve.getPointAt(u);
  const tan = curve.getTangentAt(u);
  const side = strapSide(tan);
  const nrm = new THREE.Vector3().crossVectors(tan, side).normalize();

  const q = new THREE.Quaternion().setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(side, tan, nrm)
  );

  return { p, q };
}

/* ------------------------------------------------------------------ */
/* HERRAJES                                                           */
/* ------------------------------------------------------------------ */

const METAL = {
  color: "#E4E4E0",
  metalness: 0.4,
  roughness: 0.28,
} as const;

function Metal() {
  return <meshStandardMaterial {...METAL} />;
}

// Hebilla rectangular de la correa: marco + barra central por donde pasa la cinta
function StrapBuckle({
  curve,
  u,
  strapW,
  scale = 1,
}: {
  curve: THREE.CatmullRomCurve3;
  u: number;
  strapW: number;
  scale?: number;
}) {
  const { p, q } = useMemo(() => strapFrame(curve, u), [curve, u]);

  const w = strapW + 0.034;
  const h = 0.052 * scale;
  const bar = 0.008;
  const d = 0.03;

  return (
    <group position={p} quaternion={q}>
      {[-1, 1].map((s) => (
        <mesh key={`v${s}`} position={[(s * (w - bar)) / 2, 0, 0]}>
          <boxGeometry args={[bar, h, d]} />
          <Metal />
        </mesh>
      ))}

      {[-1, 1].map((s) => (
        <mesh key={`h${s}`} position={[0, (s * (h - bar)) / 2, 0]}>
          <boxGeometry args={[w, bar, d]} />
          <Metal />
        </mesh>
      ))}

      {/* barra central, apoyada sobre la cinta */}
      <mesh position={[0, 0, 0.012]}>
        <boxGeometry args={[w - bar, bar * 0.8, 0.006]} />
        <Metal />
      </mesh>
    </group>
  );
}

function sideMount(c: Cfg, y: number) {
  const x0 = edgeX(c, y - 0.02);
  const x1 = edgeX(c, y + 0.02);

  return {
    x: edgeX(c, y),
    phi: Math.atan(-(x1 - x0) / 0.04),
  };
}

// D-ring con lengüeta y remache (bolso grande)
function DRing({
  c,
  side,
  color,
}: {
  c: Cfg;
  side: 1 | -1;
  color: string;
}) {
  const r = 0.036;
  const y = 0.27;

  const { x, phi } = useMemo(() => sideMount(c, y), [c]);

  return (
    <group position={[side * x, y, 0]} rotation={[0, 0, side * phi]}>
      <group rotation={[0, (side * Math.PI) / 2, 0]}>
        <mesh position={[0, 0.03, 0.006]}>
          <boxGeometry args={[0.03, 0.08, 0.012]} />
          <meshStandardMaterial color={color} roughness={0.9} />
        </mesh>

        <mesh position={[0, 0.052, 0.013]}>
          <sphereGeometry args={[0.0065, 12, 12]} />
          <Metal />
        </mesh>

        <mesh position={[0, 0, 0.012]}>
          <boxGeometry args={[r * 2, 0.011, 0.011]} />
          <Metal />
        </mesh>

        <mesh position={[0, 0, 0.012]} rotation={[0, 0, Math.PI]}>
          <torusGeometry args={[r, 0.0055, 8, 24, Math.PI]} />
          <Metal />
        </mesh>
      </group>
    </group>
  );
}

function Label({ c }: { c: Cfg }) {
  const x = 0.5;
  const y = -0.04;

  const { pos, quat } = useMemo(() => {
    const n = surfaceNormal(c, x, y);
    const z = surfaceZ(c, x, y) + 0.004;

    return {
      pos: new THREE.Vector3(x, y, z),
      quat: new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 0, 1),
        n
      ),
    };
  }, [c, y]);

  return (
    <mesh position={pos} quaternion={quat}>
      <boxGeometry args={[0.035, 0.1, 0.008]} />
      <meshStandardMaterial color="#E9E5DE" roughness={0.6} />
    </mesh>
  );
}

// Contorno de un aro alargado (forma de mosquetón), en el plano XY
function hookLoopCurve(w: number, h: number) {
  const r = w / 2;
  const straight = h - w;
  const per = 2 * straight + 2 * Math.PI * r;
  const pts: THREE.Vector3[] = [];
  const n = 72;

  for (let i = 0; i < n; i++) {
    const s = (i / n) * per;
    let x: number;
    let y: number;

    if (s < Math.PI * r) {
      const a = s / r;
      x = r * Math.cos(a);
      y = straight / 2 + r * Math.sin(a);
    } else if (s < Math.PI * r + straight) {
      x = -r;
      y = straight / 2 - (s - Math.PI * r);
    } else if (s < 2 * Math.PI * r + straight) {
      const a = (s - Math.PI * r - straight) / r;
      x = -r * Math.cos(a);
      y = -straight / 2 - r * Math.sin(a);
    } else {
      x = r;
      y = -straight / 2 + (s - 2 * Math.PI * r - straight);
    }

    pts.push(new THREE.Vector3(x, y, 0));
  }

  return new THREE.CatmullRomCurve3(pts, true, "catmullrom", 0.5);
}

// Mosquetón giratorio: pasador, ojo giratorio, cuello y aro con seguro
function SnapHook() {
  const loopW = 0.032;
  const loopH = 0.082;
  const wire = 0.0042;

  const loop = useMemo(
    () => new THREE.TubeGeometry(hookLoopCurve(loopW, loopH), 96, wire, 8, true),
    []
  );

  useEffect(() => () => loop.dispose(), [loop]);

  const loopY = 0.056 + loopH / 2;

  return (
    <group>
      {/* pasador que entra en la lengüeta */}
      <mesh position={[0, 0.013, 0]}>
        <cylinderGeometry args={[0.0026, 0.0026, 0.026, 8]} />
        <Metal />
      </mesh>

      {/* ojo giratorio (girado 90° respecto del aro) */}
      <mesh position={[0, 0.034, 0]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[0.0085, 0.0029, 8, 20]} />
        <Metal />
      </mesh>

      {/* cuello */}
      <mesh position={[0, 0.049, 0]}>
        <cylinderGeometry args={[0.0042, 0.0042, 0.016, 10]} />
        <Metal />
      </mesh>

      {/* aro alargado */}
      <mesh geometry={loop} position={[0, loopY, 0]}>
        <Metal />
      </mesh>

      {/* seguro del mosquetón */}
      <mesh position={[loopW / 2, loopY - 0.012, 0]}>
        <boxGeometry args={[0.0085, 0.022, 0.0095]} />
        <Metal />
      </mesh>
    </group>
  );
}

// Lengüeta de cuero + mosquetón en cada punta (bolso chico)
function TabClasp({
  c,
  side,
  color,
}: {
  c: Cfg;
  side: 1 | -1;
  color: string;
}) {
  const { x, tabTop } = strapAnchor(c);

  const base = tabTop - TAB_H;

  const thick = Math.max(
    0.02,
    c.depth * gx(c, c.tabX) * (1 - c.pinch) * 1.6
  );

  return (
    <group position={[side * x, 0, 0]}>
      {/* lengüeta */}
      <mesh position={[0, base + TAB_H / 2, 0]}>
        <boxGeometry args={[0.088, TAB_H, thick]} />
        <meshStandardMaterial
          color={color}
          roughness={0.9}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* chapita metálica con la ranura del pasador */}
      <mesh position={[0, tabTop - 0.011, 0]}>
        <boxGeometry args={[0.04, 0.01, thick + 0.006]} />
        <Metal />
      </mesh>

      <group position={[0, tabTop - 0.012, 0]}>
        <SnapHook />
      </group>
    </group>
  );
}

// Cierre lateral del fuelle expansible (bolso chico): dos cintas del color del
// bolso que corren por el costado + cursor metálico con tirador abajo.
function edgeXFine(c: Cfg, y: number) {
  let best = 0;

  for (let i = 0; i <= 2000; i++) {
    const t = i / 2000;

    if (y >= yBot(c, t) && y <= yTop(c, t)) best = t;
  }

  return best * c.W;
}

// x de la superficie a la altura y donde el grosor vale z0 (cinta apoyada sobre la tela)
function surfaceXAtZ(c: Cfg, y: number, z0: number) {
  for (let i = 2000; i >= 0; i--) {
    const t = i / 2000;

    if (y < yBot(c, t) || y > yTop(c, t)) continue;

    if (surfaceZ(c, t * c.W, y) >= z0) return t * c.W;
  }

  return 0;
}

const ZIP_START = 0.2; // dónde empieza el cierre (fracción del alto, desde la punta)
const ZIP_END = 0.66; // dónde termina (y queda el cursor)
const ZIP_GAP = 0.0105; // separación de cada cinta respecto del centro

function SideZipper({
  c,
  side,
  color,
}: {
  c: Cfg;
  side: 1 | -1;
  color: string;
}) {
  const H = c.tipY - c.botY;
  const y1 = c.tipY - H * ZIP_START;
  const y2 = c.tipY - H * ZIP_END;

  const { tapes, slider } = useMemo(() => {
    const N = 48;

    const tapeFor = (z0: number) => {
      const pts: THREE.Vector3[] = [];

      for (let i = 0; i <= N; i++) {
        const y = y1 + ((y2 - y1) * i) / N;
        pts.push(new THREE.Vector3(side * surfaceXAtZ(c, y, z0), y, z0));
      }

      return new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(pts),
        64,
        0.0034,
        8,
        false
      );
    };

    const x0 = edgeXFine(c, y2 - 0.02);
    const x1 = edgeXFine(c, y2 + 0.02);

    return {
      tapes: [tapeFor(-ZIP_GAP), tapeFor(ZIP_GAP)],
      slider: {
        x: edgeXFine(c, y2),
        phi: Math.atan(-(x1 - x0) / 0.04),
      },
    };
  }, [c, side, y1, y2]);

  useEffect(
    () => () => {
      tapes.forEach((g) => g.dispose());
    },
    [tapes]
  );

  return (
    <group>
      {tapes.map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshStandardMaterial color={color} roughness={0.9} />
        </mesh>
      ))}

      {/* cursor + tirador */}
      <group
        position={[side * slider.x, y2, 0]}
        rotation={[0, 0, side * slider.phi]}
      >
        <group rotation={[0, (side * Math.PI) / 2, 0]}>
          <mesh position={[0, 0.004, 0.004]}>
            <boxGeometry args={[0.026, 0.026, 0.011]} />
            <Metal />
          </mesh>

          <mesh position={[0, -0.026, 0.01]}>
            <boxGeometry args={[0.014, 0.034, 0.004]} />
            <Metal />
          </mesh>

          <mesh position={[0, -0.047, 0.01]}>
            <torusGeometry args={[0.0065, 0.0022, 8, 16]} />
            <Metal />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* MODELO                                                             */
/* ------------------------------------------------------------------ */

function BagModel({
  c,
  color,
  productId,
}: {
  c: Cfg;
  color: string;
  productId: ProductId;
}) {
  const fabric: Fabric =
    productId === "bolso-grande" ? "corduroy" : "gabardine";

  const body = useMemo(() => buildBodyGeometry(c), [c]);

  const curve = useMemo(() => buildStrapCurve(c), [c]);

  const strap = useMemo(() => buildStrapGeometry(c, curve), [c, curve]);

  const textures = useMemo(() => createFabricTextures(fabric), [fabric]);

  const bodyMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(color),
        map: textures.map,
        bumpMap: textures.bumpMap,
        bumpScale: fabric === "corduroy" ? 0.16 : 0.075,
        roughnessMap: textures.roughnessMap,
        roughness: 0.94,
        metalness: 0,
        side: THREE.DoubleSide,
      }),
    [color, textures, fabric]
  );

  const strapMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(color),
        roughness: 0.9,
        metalness: 0,
        side: THREE.DoubleSide,
      }),
    [color]
  );

  useEffect(() => {
    return () => {
      body.dispose();
      strap.dispose();
      bodyMaterial.dispose();
      strapMaterial.dispose();

      textures.map.dispose();
      textures.bumpMap.dispose();
      textures.roughnessMap.dispose();
    };
  }, [body, strap, bodyMaterial, strapMaterial, textures]);

  return (
    <group>
      <mesh geometry={body} material={bodyMaterial} />

      <mesh geometry={strap} material={strapMaterial} />

      {c.tab ? (
        <>
          <StrapBuckle curve={curve} u={0.27} strapW={c.strapW} scale={1.15} />

          <TabClasp c={c} side={-1} color={color} />
          <TabClasp c={c} side={1} color={color} />
          <SideZipper c={c} side={-1} color={color} />
          <SideZipper c={c} side={1} color={color} />
        </>
      ) : (
        <>
          <StrapBuckle curve={curve} u={0.2} strapW={c.strapW} scale={1.15} />
          <StrapBuckle curve={curve} u={0.025} strapW={c.strapW} />
          <StrapBuckle curve={curve} u={0.975} strapW={c.strapW} />

          <DRing c={c} side={1} color={color} />
          <DRing c={c} side={-1} color={color} />
          <Label c={c} />
        </>
      )}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* ENCUADRE: centra bolso + correa y los deja completos en pantalla   */
/* ------------------------------------------------------------------ */

const FOV = 34;

type OrbitLike = {
  target: THREE.Vector3;
  update: () => void;
} | null;

function Rig({ c }: { c: Cfg }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const controls = useThree((s) => s.controls) as unknown as OrbitLike;

  const fit = useMemo(() => {
    const anchor = strapAnchor(c);

    // Extremos verticales del conjunto (base del bolso ↔ punta de la correa)
    const top = anchor.y + c.strapRise + 0.02;
    const bottom = c.botY;

    const cy = (top + bottom) / 2;
    const halfH = (top - bottom) / 2;
    const halfW = Math.max(c.W, anchor.x) + 0.05;

    const aspect = Math.max(0.2, size.width / Math.max(1, size.height));
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(FOV) / 2);

    const distH = halfH / tanHalf;
    const distW = halfW / (tanHalf * aspect);

    // 1.12 = margen; +0.25 compensa que el bolso tiene volumen hacia la cámara
    const dist = Math.max(distH, distW) * 1.12 + 0.25;

    return { cy, dist };
  }, [c, size.width, size.height]);

  const target = useMemo<[number, number, number]>(
    () => [0, fit.cy, 0],
    [fit.cy]
  );

  useLayoutEffect(() => {
    camera.position.set(0, fit.cy + fit.dist * 0.03, fit.dist);
    camera.lookAt(0, fit.cy, 0);

    if (controls) {
      controls.target.set(0, fit.cy, 0);
      controls.update();
    }
  }, [camera, controls, fit]);

  return (
    <OrbitControls
      makeDefault
      enablePan={false}
      enableDamping
      dampingFactor={0.075}
      minDistance={fit.dist * 0.55}
      maxDistance={fit.dist * 1.6}
      minPolarAngle={0.48}
      maxPolarAngle={2.35}
      target={target}
    />
  );
}

/* ------------------------------------------------------------------ */
/* VISOR                                                              */
/* ------------------------------------------------------------------ */

export default function Bag3DViewer({ productId, color, label }: Props) {
  // Selección explícita: no hay variante predeterminada.
  const cfg = productId === "bolso-chico" ? CHICO : CASS;

  return (
    <div
      className="relative h-full w-full"
      role="img"
      aria-label={`${label} en 3D. Arrastrá para girar el modelo.`}
      style={{ touchAction: "none" }}
    >
      <Canvas
        key={productId}
        dpr={[1, 1.6]}
        camera={{
          position: [0, 0, 5],
          fov: FOV,
          near: 0.1,
          far: 50,
        }}
        gl={{
          antialias: true,
          alpha: true,
        }}
      >
        <ambientLight intensity={0.95} />

        <directionalLight position={[-2.5, 3.5, 4]} intensity={1.9} />

        <directionalLight position={[3, 1, 3]} intensity={0.6} />

        <directionalLight position={[3, 1, -3]} intensity={0.5} />

        <directionalLight position={[-3, 1, -3]} intensity={0.35} />

        <BagModel c={cfg} color={color} productId={productId} />

        <Rig c={cfg} />
      </Canvas>
    </div>
  );
}