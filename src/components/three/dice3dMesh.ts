import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { DiceSkinConfig } from '../../shared/theme';

const PIP_COORDS: Record<number, Array<[number, number]>> = {
  1: [[0.5, 0.5]],
  2: [
    [0.28, 0.28],
    [0.72, 0.72],
  ],
  3: [
    [0.27, 0.27],
    [0.5, 0.5],
    [0.73, 0.73],
  ],
  4: [
    [0.28, 0.28],
    [0.72, 0.28],
    [0.28, 0.72],
    [0.72, 0.72],
  ],
  5: [
    [0.27, 0.27],
    [0.73, 0.27],
    [0.5, 0.5],
    [0.27, 0.73],
    [0.73, 0.73],
  ],
  6: [
    [0.3, 0.24],
    [0.7, 0.24],
    [0.3, 0.5],
    [0.7, 0.5],
    [0.3, 0.76],
    [0.7, 0.76],
  ],
};

function createFaceTexture(faceValue: number, skin: DiceSkinConfig): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = skin.bodyHex;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = skin.borderHex;
  ctx.lineWidth = 8;
  ctx.globalAlpha = 0.25;
  ctx.strokeRect(10, 10, size - 20, size - 20);
  ctx.globalAlpha = 1;

  const pipColor = faceValue === 1 ? skin.onePipHex : skin.pipHex;
  const pipRadius = faceValue === 1 ? size * 0.115 : size * 0.088;

  for (const [nx, ny] of PIP_COORDS[faceValue]) {
    const px = nx * size;
    const py = ny * size;

    // Subtle inset ring
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.arc(px, py + 2, pipRadius * 1.05, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = pipColor;
    ctx.beginPath();
    ctx.arc(px, py, pipRadius, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// Material face order for BoxGeometry / RoundedBoxGeometry: [+X, -X, +Y, -Y, +Z, -Z]
// Mapped to faces: [+X -> 3, -X -> 4, +Y -> 1, -Y -> 6, +Z -> 2, -Z -> 5]
const FACE_BY_MATERIAL_INDEX = [3, 4, 1, 6, 2, 5];

export function createPhysicalDie(skin: DiceSkinConfig, size = 0.72): THREE.Mesh {
  const geo = new RoundedBoxGeometry(size, size, size, 4, size * 0.16);
  const materials = FACE_BY_MATERIAL_INDEX.map((faceVal) => {
    const tex = createFaceTexture(faceVal, skin);
    return new THREE.MeshStandardMaterial({
      map: tex,
      metalness: skin.metalness,
      roughness: skin.roughness,
    });
  });

  const mesh = new THREE.Mesh(geo, materials);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function getDieTargetEuler(value: number, yawSpin = 0): THREE.Euler {
  // Ensures `value` face points strictly +Y (upward toward camera)
  const qTarget = new THREE.Quaternion();
  const qBase = new THREE.Quaternion();

  switch (value) {
    case 1:
      qBase.setFromEuler(new THREE.Euler(0, 0, 0));
      break;
    case 2:
      qBase.setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
      break;
    case 3:
      qBase.setFromEuler(new THREE.Euler(0, 0, Math.PI / 2));
      break;
    case 4:
      qBase.setFromEuler(new THREE.Euler(0, 0, -Math.PI / 2));
      break;
    case 5:
      qBase.setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0));
      break;
    case 6:
    default:
      qBase.setFromEuler(new THREE.Euler(Math.PI, 0, 0));
      break;
  }

  const qYaw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yawSpin);
  qTarget.multiplyQuaternions(qYaw, qBase);
  return new THREE.Euler().setFromQuaternion(qTarget);
}
