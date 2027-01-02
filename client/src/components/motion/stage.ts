import * as THREE from "three";
import { pose, type Vec, type Part } from "./pose";
import { motions, type MotionId } from "./profiles";

function camera(id: MotionId, angle: number) {
  const yaw = (angle * Math.PI) / 180,
    side = Math.cos(yaw),
    front = Math.sin(yaw);
  const up = 0.13;
  const view = (p: Vec): Vec => [
    side * p[0] - front * p[2],
    p[1] - up * (p[0] * front + p[2] * side),
    p[0] * front + p[2] * side + up * p[1],
  ];
  let left = Infinity,
    right = -Infinity,
    bottom = 0,
    top = -Infinity;
  for (let i = 0; i <= 12; i++) {
    for (const part of pose(id, i / 12).parts) {
      for (const point of [part.a, part.b]) {
        const [x, y] = view(point),
          r = Math.max(part.width, part.r);
        left = Math.min(left, x - r);
        right = Math.max(right, x + r);
        top = Math.max(top, y + r);
        bottom = Math.min(bottom, y - r);
      }
    }
  }
  return {
    side,
    front,
    up,
    view,
    cx: (left + right) / 2,
    cy: (top + bottom) / 2,
    width: right - left + 24,
    height: top - bottom + 18,
  };
}

export function createStage(canvas: HTMLCanvasElement, id: MotionId) {
  let framing = camera(id, motions[id][2]);
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, preserveDrawingBuffer: true });
  const renderer = gl ? new THREE.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true }) : null;
  const ctx = renderer ? null : canvas.getContext("2d");
  const scene = new THREE.Scene();
  const camera3D = new THREE.OrthographicCamera(-100, 100, 100, -100, 1, 1400);
  const geometry = {
    tube: new THREE.CylinderGeometry(1, 1, 1, 16),
    box: new THREE.BoxGeometry(2, 1, 2),
    oval: new THREE.SphereGeometry(1, 18, 12).scale(1, 0.5, 1),
  };
  const materials = new Map<string, THREE.MeshStandardMaterial>();
  const pool: THREE.Mesh[] = [];
  const direction = new THREE.Vector3(),
    axis = new THREE.Vector3(0, 1, 0);
  const key = new THREE.DirectionalLight(0xfff4ed, 2.3);
  key.position.set(2, 4, 3);
  const edge = new THREE.DirectionalLight(0x8ad7ff, 2.7);
  edge.position.set(-2, 2, -4);
  scene.add(new THREE.HemisphereLight(0xf3f7ff, 0x9cadd0, 1.65), key, edge);
  const grid = new THREE.GridHelper(450, 18, 0x44617c, 0x304663);
  grid.material.transparent = true;
  grid.material.opacity = 0.36;
  scene.add(grid);
  let width = 0,
    height = 0,
    scale = 1;
  function size() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    scale = Math.min(width / framing.width, height / framing.height);
    if (renderer) {
      renderer.setPixelRatio(ratio);
      renderer.setSize(width, height, false);
      const { cx, cy, front, side, up } = framing;
      const target = new THREE.Vector3(cx * side, cy, -cx * front);
      camera3D.position.copy(target).add(new THREE.Vector3(front, up, side).multiplyScalar(600));
      camera3D.lookAt(target);
      camera3D.left = -width / scale / 2;
      camera3D.right = -camera3D.left;
      camera3D.top = height / scale / 2;
      camera3D.bottom = -camera3D.top;
      camera3D.updateProjectionMatrix();
    } else {
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      ctx?.setTransform(ratio, 0, 0, ratio, 0, 0);
    }
  }
  // Project the same rig on devices without hardware-accelerated WebGL.
  function software(parts: Part[], c: CanvasRenderingContext2D) {
    c.clearRect(0, 0, width, height);
    function project(p: Vec): Vec {
      const [x, y, z] = framing.view(p);
      return [width / 2 + (x - framing.cx) * scale, height / 2 - (y - framing.cy) * scale, z];
    }
    const sorted = parts
      .map((part) => ({ part, a: project(part.a), b: project(part.b) }))
      .sort((u, v) => u.a[2] + u.b[2] - v.a[2] - v.b[2]);
    for (const { part, a, b } of sorted) {
      const dx = b[0] - a[0],
        dy = b[1] - a[1],
        d = Math.hypot(dx, dy);
      const r = Math.max(1, scale * (part.r * 0.5 + part.width * 0.5));
      c.save();
      c.translate(a[0], a[1]);
      c.rotate(Math.atan2(dy, dx));
      c.fillStyle = part.color;
      c.beginPath();
      if (part.shape === "oval" || d < r * 0.8) c.ellipse(d / 2, 0, Math.max(r, d / 2), r, 0, 0, Math.PI * 2);
      else c.roundRect(0, -r, d, 2 * r, part.shape === "box" ? 1 : r * 0.5);
      c.fill();
      const light = c.createLinearGradient(0, -r, 0, r);
      light.addColorStop(0, "#ffffff30");
      light.addColorStop(0.5, "#00000000");
      light.addColorStop(1, "#00000055");
      c.fillStyle = light;
      c.fill();
      c.restore();
    }
  }
  function draw(t: number) {
    if (canvas.clientWidth !== width || height !== canvas.clientHeight) size();
    if (!width || !height) return;
    const { parts } = pose(id, t);
    if (ctx) {
      software(parts, ctx);
      return;
    }
    parts.forEach(({ a, b, color, shape, r, width }, i) => {
      let mat = materials.get(color);
      if (!mat) {
        mat = new THREE.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0.09 });
        materials.set(color, mat);
      }
      if (!pool[i]) {
        pool[i] = new THREE.Mesh(geometry[shape], mat);
        scene.add(pool[i]);
      }
      const mesh = pool[i];
      mesh.visible = true;
      mesh.geometry = geometry[shape];
      mesh.material = mat;
      mesh.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
      direction.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      mesh.scale.set(r, Math.max(0.01, direction.length()), width);
      mesh.quaternion.setFromUnitVectors(axis, direction.normalize());
    });
    for (let i = parts.length; i < pool.length; i++) pool[i].visible = false;
    renderer?.render(scene, camera3D);
  }
  size();
  return {
    draw,
    rotate(angle: number) {
      framing = camera(id, angle);
      size();
    },
    dispose() {
      Object.values(geometry).forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      grid.dispose();
      renderer?.dispose();
    },
  };
}
