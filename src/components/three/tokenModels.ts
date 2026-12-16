import * as THREE from 'three';
import { TokenType } from '../../shared/types';

export function buildTokenMesh(tokenId: TokenType, colorHex: string): THREE.Group {
  const group = new THREE.Group();

  const primaryMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(colorHex),
    metalness: 0.42,
    roughness: 0.24,
  });

  const trimMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#F4C76B'),
    metalness: 0.65,
    roughness: 0.22,
  });

  const darkMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#10172A'),
    metalness: 0.25,
    roughness: 0.55,
  });

  // Subtle grounded pedestal disc so every token reads crisply against any tile
  const baseGeo = new THREE.CylinderGeometry(0.28, 0.3, 0.04, 24);
  const base = new THREE.Mesh(baseGeo, darkMat);
  base.position.y = 0.02;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  const ringGeo = new THREE.TorusGeometry(0.28, 0.022, 8, 28);
  const ring = new THREE.Mesh(ringGeo, primaryMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.04;
  group.add(ring);

  const yOff = 0.04;

  switch (tokenId) {
    case 'car': {
      // Lower chassis
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.13, 0.22), primaryMat);
      body.position.set(0, yOff + 0.1, 0);
      body.castShadow = true;
      group.add(body);

      // Cabin
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.11, 0.18), trimMat);
      cabin.position.set(-0.02, yOff + 0.21, 0);
      cabin.castShadow = true;
      group.add(cabin);

      // Spoiler
      const spoiler = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 0.22), darkMat);
      spoiler.position.set(-0.18, yOff + 0.18, 0);
      group.add(spoiler);

      // 4 Wheels
      const wheelGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.04, 14);
      wheelGeo.rotateX(Math.PI / 2);
      for (const wx of [-0.12, 0.12]) {
        for (const wz of [-0.11, 0.11]) {
          const wheel = new THREE.Mesh(wheelGeo, darkMat);
          wheel.position.set(wx, yOff + 0.06, wz);
          wheel.castShadow = true;
          group.add(wheel);
        }
      }
      break;
    }

    case 'tophat': {
      // Brim
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.24, 0.04, 24), darkMat);
      brim.position.y = yOff + 0.02;
      brim.castShadow = true;
      group.add(brim);

      // Gold ribbon band
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.07, 24), trimMat);
      band.position.y = yOff + 0.07;
      group.add(band);

      // Flared crown
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.28, 24), primaryMat);
      crown.position.y = yOff + 0.23;
      crown.castShadow = true;
      group.add(crown);
      break;
    }

    case 'ship': {
      // Hull
      const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.09, 0.36, 8), primaryMat);
      hull.rotation.z = Math.PI / 2;
      hull.scale.set(0.6, 1, 0.85);
      hull.position.y = yOff + 0.09;
      hull.castShadow = true;
      group.add(hull);

      // Mast
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.38, 10), trimMat);
      mast.position.set(0, yOff + 0.28, 0);
      mast.castShadow = true;
      group.add(mast);

      // Main Sail
      const sail = new THREE.Mesh(
        new THREE.BoxGeometry(0.025, 0.24, 0.24),
        new THREE.MeshStandardMaterial({ color: '#FFF8EA', roughness: 0.4 })
      );
      sail.position.set(0.02, yOff + 0.3, 0);
      sail.castShadow = true;
      group.add(sail);
      break;
    }

    case 'dog': {
      // Torso
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.13, 0.14), primaryMat);
      torso.position.set(-0.02, yOff + 0.15, 0);
      torso.castShadow = true;
      group.add(torso);

      // Head + Snout
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 14), primaryMat);
      head.position.set(0.12, yOff + 0.26, 0);
      head.castShadow = true;
      group.add(head);

      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.018, 8, 16), trimMat);
      collar.rotation.y = Math.PI / 2;
      collar.position.set(0.09, yOff + 0.2, 0);
      group.add(collar);

      // 4 Legs
      const legGeo = new THREE.CylinderGeometry(0.026, 0.022, 0.12, 10);
      for (const lx of [-0.11, 0.07]) {
        for (const lz of [-0.045, 0.045]) {
          const leg = new THREE.Mesh(legGeo, primaryMat);
          leg.position.set(lx, yOff + 0.06, lz);
          leg.castShadow = true;
          group.add(leg);
        }
      }

      // Tail
      const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.12, 8), primaryMat);
      tail.rotation.z = 0.6;
      tail.position.set(-0.17, yOff + 0.22, 0);
      group.add(tail);
      break;
    }

    case 'rocket': {
      // Fuselage
      const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.28, 18), primaryMat);
      fuselage.position.y = yOff + 0.2;
      fuselage.castShadow = true;
      group.add(fuselage);

      // Nose Cone
      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.092, 0.16, 18), trimMat);
      nose.position.y = yOff + 0.42;
      nose.castShadow = true;
      group.add(nose);

      // Thruster
      const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.085, 0.06, 14), darkMat);
      nozzle.position.y = yOff + 0.03;
      group.add(nozzle);

      // 3 Fins
      for (let i = 0; i < 3; i++) {
        const angle = (i * Math.PI * 2) / 3;
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.12, 0.09), trimMat);
        fin.position.set(Math.cos(angle) * 0.11, yOff + 0.1, Math.sin(angle) * 0.11);
        fin.rotation.y = -angle + Math.PI / 2;
        group.add(fin);
      }
      break;
    }

    case 'crown': {
      // Base band
      const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.14, 20), primaryMat);
      crownBase.position.y = yOff + 0.07;
      crownBase.castShadow = true;
      group.add(crownBase);

      // Gold Rim
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.022, 8, 24), trimMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = yOff + 0.14;
      group.add(rim);

      // 5 Spires + Jewels
      for (let i = 0; i < 5; i++) {
        const ang = (i * Math.PI * 2) / 5;
        const spire = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.16, 10), trimMat);
        spire.position.set(Math.cos(ang) * 0.13, yOff + 0.22, Math.sin(ang) * 0.13);
        spire.castShadow = true;
        group.add(spire);

        const jewel = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 10), primaryMat);
        jewel.position.set(Math.cos(ang) * 0.13, yOff + 0.31, Math.sin(ang) * 0.13);
        group.add(jewel);
      }
      break;
    }
  }

  return group;
}

export function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      mesh.geometry?.dispose();
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => {
        if (!m) return;
        const std = m as THREE.MeshStandardMaterial;
        std.map?.dispose();
        m.dispose();
      });
    }
  });
}
