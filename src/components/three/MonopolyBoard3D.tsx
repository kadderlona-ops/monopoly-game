import React, { useEffect, useRef, useState } from 'react';
import {
  Box,
  Cpu,
  Gavel,
  Layers,
  Minus,
  Plus,
  RotateCcw,
  RotateCw,
  Sparkles,
} from 'lucide-react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { TranslationBundle } from '../../i18n/translations';
import { BOARD_SPACES } from '../../shared/boardData';
import { BOARD_THEMES, DICE_SKINS, QUALITY_PRESETS } from '../../shared/theme';
import {
  BoardSpace,
  BoardThemeId,
  DiceSkinId,
  GameState,
  Language,
  QualityLevel,
} from '../../shared/types';
import { createCenterBoardTexture, createSpaceTileTexture } from './boardTextures';
import { createPhysicalDie, getDieTargetEuler } from './dice3dMesh';
import { buildTokenMesh, disposeObject3D } from './tokenModels';
import { detectWebGLSupport } from './webglDetect';

interface MonopolyBoard3DProps {
  state: GameState;
  displayPositions: Record<string, number>;
  myPlayerId: string;
  language: Language;
  t: TranslationBundle['game'];
  rollingAnim: boolean;
  reducedMotion?: boolean;
  justPurchasedSpace?: number | null;
  diceSkin: DiceSkinId;
  boardTheme: BoardThemeId;
  quality: QualityLevel;
  onChangeQuality: (q: QualityLevel) => void;
  onToggle2DMode: () => void;
  onFallbackTo2D: () => void;
  onSelectSpace: (space: BoardSpace) => void;
  onRollDice: () => void;
  onBuyProperty: () => void;
  onDeclineProperty: () => void;
  onPlaceBid: (amount: number) => void;
  onPassAuction: () => void;
  onEndTurn: () => void;
  onPayBail: () => void;
  onUsePardon: () => void;
  onInspectLastCard?: () => void;
}

interface SpacePose {
  x: number;
  z: number;
  rotY: number;
  width: number;
  depth: number;
  isCorner: boolean;
}

function getSpacePose(index: number): SpacePose {
  if (index === 0) return { x: 5.4, z: 5.4, rotY: 0, width: 1.8, depth: 1.8, isCorner: true };
  if (index > 0 && index < 10) {
    return { x: 4 - (index - 1), z: 5.4, rotY: 0, width: 1.0, depth: 1.8, isCorner: false };
  }
  if (index === 10) return { x: -5.4, z: 5.4, rotY: -Math.PI / 2, width: 1.8, depth: 1.8, isCorner: true };
  if (index > 10 && index < 20) {
    return { x: -5.4, z: 4 - (index - 11), rotY: -Math.PI / 2, width: 1.0, depth: 1.8, isCorner: false };
  }
  if (index === 20) return { x: -5.4, z: -5.4, rotY: Math.PI, width: 1.8, depth: 1.8, isCorner: true };
  if (index > 20 && index < 30) {
    return { x: -4 + (index - 21), z: -5.4, rotY: Math.PI, width: 1.0, depth: 1.8, isCorner: false };
  }
  if (index === 30) return { x: 5.4, z: -5.4, rotY: Math.PI / 2, width: 1.8, depth: 1.8, isCorner: true };
  return { x: 5.4, z: -4 + (index - 31), rotY: Math.PI / 2, width: 1.0, depth: 1.8, isCorner: false };
}

function createBuildingMesh(isHotel: boolean): THREE.Group {
  const grp = new THREE.Group();
  if (isHotel) {
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.24, 0.22),
      new THREE.MeshStandardMaterial({ color: '#FF786F', roughness: 0.3, metalness: 0.15 })
    );
    body.position.y = 0.12;
    body.castShadow = true;
    grp.add(body);

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(0.2, 0.12, 4),
      new THREE.MeshStandardMaterial({ color: '#F4C76B', roughness: 0.22, metalness: 0.55 })
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 0.3;
    roof.castShadow = true;
    grp.add(roof);
  } else {
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.12, 0.14),
      new THREE.MeshStandardMaterial({ color: '#17B890', roughness: 0.35, metalness: 0.1 })
    );
    body.position.y = 0.06;
    body.castShadow = true;
    grp.add(body);

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(0.115, 0.08, 4),
      new THREE.MeshStandardMaterial({ color: '#0F766E', roughness: 0.4 })
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 0.16;
    roof.castShadow = true;
    grp.add(roof);
  }
  return grp;
}

const DEFAULT_TARGET = new THREE.Vector3(0.45, 0, 0.45);
const BASE_CAM_OFFSET = new THREE.Vector3(11.6, 15.8, 13.4);

function getFittedDefaultCamPos(aspect: number): THREE.Vector3 {
  const scale = aspect < 1.15 ? Math.min(1.42, 1.15 / Math.max(0.75, aspect)) : 1;
  return DEFAULT_TARGET.clone().addScaledVector(BASE_CAM_OFFSET, scale);
}

export const MonopolyBoard3D: React.FC<MonopolyBoard3DProps> = ({
  state,
  displayPositions,
  myPlayerId,
  language,
  t,
  rollingAnim,
  reducedMotion = false,
  justPurchasedSpace = null,
  diceSkin,
  boardTheme,
  quality,
  onChangeQuality,
  onToggle2DMode,
  onFallbackTo2D,
  onSelectSpace,
  onRollDice,
  onBuyProperty,
  onDeclineProperty,
  onPlaceBid,
  onPassAuction,
  onEndTurn,
  onPayBail,
  onUsePardon,
  onInspectLastCard,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [hoveredSpaceIdx, setHoveredSpaceIdx] = useState<number | null>(null);

  // Latest React props ref bridge (avoids re-creating WebGLRenderer on state updates)
  const propsRef = useRef({
    state,
    displayPositions,
    language,
    rollingAnim,
    reducedMotion,
    justPurchasedSpace,
    diceSkin,
    boardTheme,
    quality,
    onSelectSpace,
    onFallbackTo2D,
  });
  propsRef.current = {
    state,
    displayPositions,
    language,
    rollingAnim,
    reducedMotion,
    justPurchasedSpace,
    diceSkin,
    boardTheme,
    quality,
    onSelectSpace,
    onFallbackTo2D,
  };

  // Camera control triggers callable from React toolbar
  const cameraCmdRef = useRef<{
    zoom: (factor: number) => void;
    rotateQuarter: () => void;
    reset: () => void;
  } | null>(null);

  // Dirty-sync markers for dynamic Three.js rebuilds when theme/skin/lang/state changes
  const syncHooksRef = useRef<{
    rebuildBoardVisuals: () => void;
    rebuildDice: () => void;
    syncTokensAndBuildings: () => void;
    syncQuality: () => void;
    triggerRoll: () => void;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const caps = detectWebGLSupport();
    if (!caps.supported) {
      propsRef.current.onFallbackTo2D();
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !caps.isSoftwareRenderer,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      propsRef.current.onFallbackTo2D();
      return;
    }

    const canvas = renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.style.touchAction = 'none';
    container.appendChild(canvas);

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0B1120');

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();

    const width = Math.max(320, container.clientWidth);
    const height = Math.max(260, container.clientHeight);
    const initialAspect = width / height;
    const camera = new THREE.PerspectiveCamera(40, initialAspect, 0.2, 80);
    camera.position.copy(getFittedDefaultCamPos(initialAspect));

    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.target.copy(DEFAULT_TARGET);
    controls.minDistance = 8.5;
    controls.maxDistance = 32;
    controls.minPolarAngle = 0.24;
    controls.maxPolarAngle = Math.PI * 0.43;
    controls.enablePan = false;

    // Lights
    const hemi = new THREE.HemisphereLight('#FFF8EA', '#18223D', 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#FFF8EA', 1.55);
    keyLight.position.set(9, 16, 10);
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 36;
    keyLight.shadow.camera.left = -9;
    keyLight.shadow.camera.right = 9;
    keyLight.shadow.camera.top = 9;
    keyLight.shadow.camera.bottom = -9;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#3987FF', 0.45);
    rimLight.position.set(-10, 8, -10);
    scene.add(rimLight);

    // Groups
    const boardGroup = new THREE.Group();
    const dynamicPropsGroup = new THREE.Group();
    const tokensGroup = new THREE.Group();
    const diceGroup = new THREE.Group();
    scene.add(boardGroup, dynamicPropsGroup, tokensGroup, diceGroup);

    // Highlight rings (active turn tile + hovered tile)
    const activeTileRing = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.5, 28),
      new THREE.MeshBasicMaterial({ color: '#F4C76B', side: THREE.DoubleSide })
    );
    activeTileRing.rotation.x = -Math.PI / 2;
    activeTileRing.position.y = 0.205;
    scene.add(activeTileRing);

    const hoverMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.96, 1.74),
      new THREE.MeshBasicMaterial({
        color: '#24D6C5',
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
      })
    );
    hoverMesh.rotation.x = -Math.PI / 2;
    hoverMesh.position.y = 0.208;
    hoverMesh.visible = false;
    scene.add(hoverMesh);

    const clickableMeshes: THREE.Mesh[] = [];
    const tileVisuals: THREE.Object3D[] = [];
    const playerTokenMap = new Map<
      string,
      {
        mesh: THREE.Group;
        signature: string;
        currentVec: THREE.Vector3;
        fromVec: THREE.Vector3;
        targetVec: THREE.Vector3;
        hopProgress: number;
      }
    >();

    // Dice instances
    let die1: THREE.Mesh | null = null;
    let die2: THREE.Mesh | null = null;
    let diceRollElapsed = -1;
    let die1StartQuat = new THREE.Quaternion();
    let die2StartQuat = new THREE.Quaternion();

    const applyQualitySettings = () => {
      const { quality: q, reducedMotion: rm } = propsRef.current;
      const allowShadows = !caps.isSoftwareRenderer && !rm && q !== 'low';
      renderer.shadowMap.enabled = allowShadows;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      keyLight.castShadow = allowShadows;

      const maxDpr = caps.isSoftwareRenderer
        ? 1
        : q === 'high'
        ? 2
        : q === 'medium'
        ? 1.5
        : 1;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
      renderer.setSize(
        Math.max(320, container.clientWidth),
        Math.max(260, container.clientHeight),
        false
      );
    };

    const rebuildBoardVisuals = () => {
      clickableMeshes.length = 0;
      while (boardGroup.children.length > 0) {
        const child = boardGroup.children[0];
        boardGroup.remove(child);
        disposeObject3D(child);
      }
      tileVisuals.length = 0;

      const themeCfg = BOARD_THEMES[propsRef.current.boardTheme] ?? BOARD_THEMES.royal_navy;
      const lang = propsRef.current.language;
      const maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy?.() || 1);

      // Outer Frame Base
      const baseMesh = new THREE.Mesh(
        new THREE.BoxGeometry(13.3, 0.36, 13.3),
        new THREE.MeshStandardMaterial({
          color: themeCfg.frameHex,
          roughness: 0.45,
          metalness: 0.25,
        })
      );
      baseMesh.position.y = -0.02;
      baseMesh.receiveShadow = true;
      boardGroup.add(baseMesh);

      // Raised Gold/Accent Outer Trim Rails
      const railMat = new THREE.MeshStandardMaterial({
        color: themeCfg.accentHex,
        roughness: 0.28,
        metalness: 0.6,
      });
      const railOffsets: Array<[number, number, number, number]> = [
        [0, 6.5, 13.3, 0.28],
        [0, -6.5, 13.3, 0.28],
        [6.5, 0, 0.28, 13.3],
        [-6.5, 0, 0.28, 13.3],
      ];
      railOffsets.forEach(([rx, rz, rw, rd]) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.22, rd), railMat);
        rail.position.set(rx, 0.14, rz);
        rail.castShadow = true;
        rail.receiveShadow = true;
        boardGroup.add(rail);
      });

      // Center Felt Arena
      const centerTex = createCenterBoardTexture(themeCfg, maxAniso);
      const centerPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(9.0, 9.0),
        new THREE.MeshStandardMaterial({
          map: centerTex,
          roughness: 0.68,
          metalness: 0.08,
        })
      );
      centerPlane.rotation.x = -Math.PI / 2;
      centerPlane.position.y = 0.175;
      centerPlane.receiveShadow = true;
      boardGroup.add(centerPlane);

      // Decorative 3D Card Stacks on Center Felt (Fortune & Treasury)
      const makeDeck = (x: number, z: number, colorHex: string, topColor: string) => {
        const deck = new THREE.Group();
        deck.position.set(x, 0.18, z);
        deck.rotation.y = 0.35;
        for (let i = 0; i < 4; i++) {
          const card = new THREE.Mesh(
            new THREE.BoxGeometry(0.92, 0.028, 1.32),
            new THREE.MeshStandardMaterial({
              color: i === 3 ? colorHex : '#FFF8EA',
              roughness: 0.4,
            })
          );
          card.position.y = i * 0.03 + 0.015;
          card.castShadow = true;
          deck.add(card);
        }
        const badge = new THREE.Mesh(
          new THREE.BoxGeometry(0.42, 0.01, 0.42),
          new THREE.MeshStandardMaterial({ color: topColor, metalness: 0.5, roughness: 0.25 })
        );
        badge.position.y = 0.125;
        deck.add(badge);
        boardGroup.add(deck);
      };
      makeDeck(-2.35, 2.35, '#6941C6', '#F4C76B');
      makeDeck(2.35, -2.35, '#24D6C5', '#FFF8EA');

      // 40 Physical Perimeter Tiles
      const slabMat = new THREE.MeshStandardMaterial({
        color: themeCfg.id === 'ivory_marble' ? '#DDD1BE' : '#0B1120',
        roughness: 0.55,
      });

      for (const space of BOARD_SPACES) {
        const pose = getSpacePose(space.index);
        const tileGroup = new THREE.Group();
        tileGroup.position.set(pose.x, 0.1, pose.z);
        tileGroup.rotation.y = pose.rotY;

        const slab = new THREE.Mesh(
          new THREE.BoxGeometry(pose.width - 0.04, 0.18, pose.depth - 0.04),
          slabMat
        );
        slab.receiveShadow = true;
        tileGroup.add(slab);

        const tex = createSpaceTileTexture(space, lang, themeCfg, pose.isCorner, maxAniso);
        const face = new THREE.Mesh(
          new THREE.PlaneGeometry(pose.width - 0.07, pose.depth - 0.07),
          new THREE.MeshStandardMaterial({
            map: tex,
            roughness: 0.52,
            metalness: 0.05,
          })
        );
        face.rotation.x = -Math.PI / 2;
        face.position.y = 0.095;
        face.receiveShadow = true;
        face.userData = { spaceIndex: space.index };
        tileGroup.add(face);
        clickableMeshes.push(face);

        boardGroup.add(tileGroup);
        tileVisuals.push(tileGroup);
      }
    };

    const rebuildDice = () => {
      while (diceGroup.children.length > 0) {
        const c = diceGroup.children[0];
        diceGroup.remove(c);
        disposeObject3D(c);
      }
      const skin = DICE_SKINS[propsRef.current.diceSkin] ?? DICE_SKINS.ivory_classic;
      die1 = createPhysicalDie(skin, 0.68);
      die2 = createPhysicalDie(skin, 0.68);

      const [v1, v2] = propsRef.current.state.lastDice ?? [1, 1];
      die1.position.set(-0.62, 0.52, 2.2);
      die2.position.set(0.62, 0.52, 1.82);
      die1.rotation.copy(getDieTargetEuler(v1, 0.2));
      die2.rotation.copy(getDieTargetEuler(v2, -0.35));

      diceGroup.add(die1, die2);
    };

    const syncTokensAndBuildings = () => {
      const { state: st, displayPositions: posMap } = propsRef.current;

      // Rebuild ownership beacons + houses/hotels cleanly
      while (dynamicPropsGroup.children.length > 0) {
        const child = dynamicPropsGroup.children[0];
        dynamicPropsGroup.remove(child);
        disposeObject3D(child);
      }

      for (const [idxStr, prop] of Object.entries(st.properties)) {
        const idx = Number(idxStr);
        const owner = prop.ownerId ? st.players.find((p) => p.id === prop.ownerId) : null;
        if (!owner) continue;

        const pose = getSpacePose(idx);
        const markerGrp = new THREE.Group();
        markerGrp.position.set(pose.x, 0.2, pose.z);
        markerGrp.rotation.y = pose.rotY;

        // Owner color plaque on outer rim of space
        const plaque = new THREE.Mesh(
          new THREE.BoxGeometry(0.74, 0.05, 0.14),
          new THREE.MeshStandardMaterial({
            color: owner.color,
            roughness: 0.3,
            metalness: 0.35,
            transparent: prop.mortgaged,
            opacity: prop.mortgaged ? 0.35 : 1,
          })
        );
        plaque.position.set(0, 0.02, 0.72);
        plaque.castShadow = true;
        markerGrp.add(plaque);

        // 3D Houses (1..4) or Hotel (5) along inner band edge
        if (prop.houses === 5) {
          const hotel = createBuildingMesh(true);
          hotel.position.set(0, 0, -0.66);
          markerGrp.add(hotel);
        } else if (prop.houses > 0) {
          const startX = -((prop.houses - 1) * 0.2) / 2;
          for (let h = 0; h < prop.houses; h++) {
            const house = createBuildingMesh(false);
            house.position.set(startX + h * 0.2, 0, -0.68);
            markerGrp.add(house);
          }
        }

        dynamicPropsGroup.add(markerGrp);
      }

      // Highlight current turn player's tile
      const activePlayer = st.players[st.currentTurnIndex];
      if (activePlayer) {
        const activePose = getSpacePose(posMap[activePlayer.id] ?? activePlayer.position);
        activeTileRing.position.set(activePose.x, 0.205, activePose.z);
        activeTileRing.visible = true;
      } else {
        activeTileRing.visible = false;
      }

      // Sync player tokens
      const activeIds = new Set<string>();
      const groupedBySpace = new Map<number, string[]>();
      for (const pl of st.players) {
        if (pl.bankrupt) continue;
        activeIds.add(pl.id);
        const spaceIdx = posMap[pl.id] ?? pl.position;
        const bucket = groupedBySpace.get(spaceIdx) ?? [];
        bucket.push(pl.id);
        groupedBySpace.set(spaceIdx, bucket);
      }

      for (const [id, entry] of playerTokenMap.entries()) {
        if (!activeIds.has(id)) {
          tokensGroup.remove(entry.mesh);
          disposeObject3D(entry.mesh);
          playerTokenMap.delete(id);
        }
      }

      for (const pl of st.players) {
        if (pl.bankrupt) continue;
        const tokenType = pl.tokenId ?? 'car';
        const sig = `${tokenType}_${pl.color}`;
        const spaceIdx = posMap[pl.id] ?? pl.position;
        const pose = getSpacePose(spaceIdx);
        const peers = groupedBySpace.get(spaceIdx) ?? [pl.id];
        const peerIndex = peers.indexOf(pl.id);
        const angle = (peerIndex / Math.max(1, peers.length)) * Math.PI * 2;
        const radius = peers.length > 1 ? 0.3 : 0;
        const targetVec = new THREE.Vector3(
          pose.x + Math.cos(angle) * radius,
          0.19,
          pose.z + Math.sin(angle) * radius
        );

        const existing = playerTokenMap.get(pl.id);
        if (!existing || existing.signature !== sig) {
          if (existing) {
            tokensGroup.remove(existing.mesh);
            disposeObject3D(existing.mesh);
          }
          const mesh = buildTokenMesh(tokenType, pl.color);
          mesh.position.copy(targetVec);
          tokensGroup.add(mesh);
          playerTokenMap.set(pl.id, {
            mesh,
            signature: sig,
            currentVec: targetVec.clone(),
            fromVec: targetVec.clone(),
            targetVec: targetVec.clone(),
            hopProgress: 1,
          });
        } else if (existing.targetVec.distanceToSquared(targetVec) > 0.001) {
          existing.fromVec.copy(existing.currentVec);
          existing.targetVec.copy(targetVec);
          existing.hopProgress = propsRef.current.reducedMotion ? 1 : 0;
          if (propsRef.current.reducedMotion) {
            existing.currentVec.copy(targetVec);
            existing.mesh.position.copy(targetVec);
          }
        }
      }
    };

    syncHooksRef.current = {
      rebuildBoardVisuals,
      rebuildDice,
      syncTokensAndBuildings,
      syncQuality: applyQualitySettings,
      triggerRoll: () => {
        if (!die1 || !die2) return;
        diceRollElapsed = 0;
        die1StartQuat.copy(die1.quaternion);
        die2StartQuat.copy(die2.quaternion);
      },
    };

    // Camera transition state (immediately cancelled if user touches OrbitControls)
    let camTween: {
      active: boolean;
      targetPos: THREE.Vector3;
    } = { active: false, targetPos: getFittedDefaultCamPos(initialAspect) };

    const onControlStart = () => {
      camTween.active = false;
    };
    controls.addEventListener('start', onControlStart);

    cameraCmdRef.current = {
      zoom: (factor: number) => {
        const offset = camera.position.clone().sub(controls.target);
        const len = THREE.MathUtils.clamp(offset.length() * factor, 8.8, 30);
        offset.setLength(len);
        camTween = { active: true, targetPos: controls.target.clone().add(offset) };
      },
      rotateQuarter: () => {
        const offset = camera.position.clone().sub(controls.target);
        offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2);
        camTween = { active: true, targetPos: controls.target.clone().add(offset) };
      },
      reset: () => {
        controls.target.copy(DEFAULT_TARGET);
        const w = Math.max(320, container.clientWidth);
        const h = Math.max(260, container.clientHeight);
        camTween = { active: true, targetPos: getFittedDefaultCamPos(w / h) };
      },
    };

    // Pointer raycasting for space hover + click
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const hitTestTile = (clientX: number, clientY: number): number | null => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      if (hits.length > 0 && typeof hits[0].object.userData.spaceIndex === 'number') {
        return hits[0].object.userData.spaceIndex as number;
      }
      return null;
    };

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      const idx = hitTestTile(e.clientX, e.clientY);
      if (idx !== null) {
        const pose = getSpacePose(idx);
        hoverMesh.position.set(pose.x, 0.208, pose.z);
        hoverMesh.rotation.y = pose.rotY;
        hoverMesh.scale.set(pose.isCorner ? 1.8 : 1, pose.isCorner ? 1.03 : 1, 1);
        hoverMesh.visible = true;
        canvas.style.cursor = 'pointer';
        setHoveredSpaceIdx((prev) => (prev === idx ? prev : idx));
      } else {
        hoverMesh.visible = false;
        canvas.style.cursor = 'grab';
        setHoveredSpaceIdx((prev) => (prev === null ? prev : null));
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dist > 9) return;
      const idx = hitTestTile(e.clientX, e.clientY);
      if (idx !== null && BOARD_SPACES[idx]) {
        propsRef.current.onSelectSpace(BOARD_SPACES[idx]);
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      propsRef.current.onFallbackTo2D();
    };
    canvas.addEventListener('webglcontextlost', onContextLost);

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = Math.max(320, container.clientWidth);
      const h = Math.max(260, container.clientHeight);
      const nextAspect = w / h;
      camera.aspect = nextAspect;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      if (!camTween.active && camera.position.distanceTo(DEFAULT_TARGET) < 30) {
        controls.target.copy(DEFAULT_TARGET);
        camera.position.copy(getFittedDefaultCamPos(nextAspect));
      }
    });
    resizeObserver.observe(container);

    // Initial scene population
    applyQualitySettings();
    rebuildBoardVisuals();
    rebuildDice();
    syncTokensAndBuildings();

    // Main animation loop
    let rafId = 0;
    let prevTime = performance.now();

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - prevTime) / 1000);
      prevTime = now;

      if (camTween.active) {
        camera.position.lerp(camTween.targetPos, Math.min(1, dt * 8));
        if (camera.position.distanceToSquared(camTween.targetPos) < 0.004) {
          camera.position.copy(camTween.targetPos);
          camTween.active = false;
        }
      }

      controls.update();

      // Token hopping interpolation
      for (const entry of playerTokenMap.values()) {
        if (entry.hopProgress < 1) {
          entry.hopProgress = Math.min(1, entry.hopProgress + dt * 5.2);
          const tNorm = entry.hopProgress;
          entry.currentVec.lerpVectors(entry.fromVec, entry.targetVec, tNorm);
          const hopHeight = Math.sin(tNorm * Math.PI) * 0.42;
          entry.mesh.position.set(entry.currentVec.x, entry.currentVec.y + hopHeight, entry.currentVec.z);
        }
      }

      // Dice parabolic roll & exact target face landing
      if (die1 && die2) {
        const [v1, v2] = propsRef.current.state.lastDice ?? [1, 1];
        if (propsRef.current.rollingAnim && !propsRef.current.reducedMotion) {
          if (diceRollElapsed < 0) diceRollElapsed = 0;
          diceRollElapsed += dt;
          const arc = Math.abs(Math.sin(diceRollElapsed * 9.5)) * 1.15;
          die1.position.set(-0.62 + Math.sin(diceRollElapsed * 5) * 0.25, 0.52 + arc, 2.2);
          die2.position.set(0.62 + Math.cos(diceRollElapsed * 4.5) * 0.25, 0.52 + arc * 0.85, 1.82);
          die1.rotation.x += dt * 11;
          die1.rotation.z += dt * 8.5;
          die2.rotation.y += dt * 10;
          die2.rotation.x += dt * 9.2;
        } else {
          diceRollElapsed = -1;
          die1.position.lerp(new THREE.Vector3(-0.62, 0.52, 2.2), Math.min(1, dt * 12));
          die2.position.lerp(new THREE.Vector3(0.62, 0.52, 1.82), Math.min(1, dt * 12));
          const q1 = new THREE.Quaternion().setFromEuler(getDieTargetEuler(v1, 0.18));
          const q2 = new THREE.Quaternion().setFromEuler(getDieTargetEuler(v2, -0.32));
          die1.quaternion.slerp(q1, Math.min(1, dt * 14));
          die2.quaternion.slerp(q2, Math.min(1, dt * 14));
        }
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.dispose();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      disposeObject3D(scene);
      envTarget.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
      syncHooksRef.current = null;
      cameraCmdRef.current = null;
    };
  }, []);

  // Reactive partial scene updates
  useEffect(() => {
    syncHooksRef.current?.rebuildBoardVisuals();
  }, [boardTheme, language]);

  useEffect(() => {
    syncHooksRef.current?.rebuildDice();
  }, [diceSkin]);

  useEffect(() => {
    syncHooksRef.current?.syncQuality();
  }, [quality, reducedMotion]);

  useEffect(() => {
    syncHooksRef.current?.syncTokensAndBuildings();
  }, [state, displayPositions, justPurchasedSpace]);

  useEffect(() => {
    if (rollingAnim) {
      syncHooksRef.current?.triggerRoll();
    }
  }, [rollingAnim]);

  const currentPlayer = state.players[state.currentTurnIndex];
  const me = state.players.find((p) => p.id === myPlayerId);
  const isMyTurn = currentPlayer?.id === myPlayerId;
  const landedSpace = currentPlayer ? BOARD_SPACES[currentPlayer.position] : null;
  const canAffordLanded =
    Boolean(landedSpace?.price) && (currentPlayer?.cash ?? 0) >= (landedSpace?.price ?? 0);

  const auctionSpace = state.auction ? BOARD_SPACES[state.auction.spaceIndex] : null;
  const isAuctionBidder = Boolean(
    state.auction && state.auction.activeBidderIds.includes(myPlayerId)
  );
  const minBid10 = state.auction ? state.auction.highestBid + 10 : 10;
  const minBid50 = state.auction ? state.auction.highestBid + 50 : 50;

  const getContextHint = (): string => {
    if (state.phase === 'auction') return t.guideAuction;
    if (state.phase === 'awaiting_card') {
      return isMyTurn ? t.guideCard : `${currentPlayer?.nickname ?? ''} ${t.guideWaiting}`;
    }
    if (!isMyTurn) return `${currentPlayer?.nickname ?? ''} ${t.guideWaiting}`;
    if (state.phase === 'rolling') {
      if (currentPlayer?.inJail) return t.guideInJail;
      if (state.canRollAgain) return t.guideRollAgain;
      return t.guideRoll;
    }
    if (state.phase === 'awaiting_buy') return t.guideBuy;
    if (state.phase === 'debt_resolution') return t.guideDebt;
    return t.guideEndTurn;
  };

  const hoveredSpace = hoveredSpaceIdx !== null ? BOARD_SPACES[hoveredSpaceIdx] : null;

  return (
    <div
      className="w-full flex flex-col gap-2.5"
      data-testid="monopoly-board-3d"
    >
      {/* Top Camera, Quality & View Mode Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-2xl bg-[#FFF8EA] dark:bg-[#18223D] border border-[#DCE3F0] dark:border-[#27355A] shadow-sm">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => cameraCmdRef.current?.zoom(0.84)}
            aria-label={t.zoomIn}
            title={t.zoomIn}
            className="p-1.5 rounded-lg border border-[#DCE3F0] dark:border-[#27355A] hover:border-[#24D6C5] text-xs font-bold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => cameraCmdRef.current?.zoom(1.18)}
            aria-label={t.zoomOut}
            title={t.zoomOut}
            className="p-1.5 rounded-lg border border-[#DCE3F0] dark:border-[#27355A] hover:border-[#24D6C5] text-xs font-bold cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => cameraCmdRef.current?.rotateQuarter()}
            aria-label={t.rotateCamera}
            title={t.rotateCamera}
            className="px-2 py-1.5 rounded-lg border border-[#DCE3F0] dark:border-[#27355A] hover:border-[#24D6C5] text-xs font-semibold flex items-center gap-1 cursor-pointer"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t.rotateCamera}</span>
          </button>
          <button
            type="button"
            onClick={() => cameraCmdRef.current?.reset()}
            aria-label={t.resetCamera}
            title={t.resetCamera}
            className="px-2 py-1.5 rounded-lg border border-[#DCE3F0] dark:border-[#27355A] hover:border-[#F4C76B] text-xs font-semibold flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t.resetCamera}</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-[#10172A] p-0.5 rounded-lg border border-[#DCE3F0] dark:border-[#27355A]">
            <Cpu className="w-3 h-3 text-[#24D6C5] ms-1.5 hidden sm:block" />
            {QUALITY_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => onChangeQuality(preset)}
                className={`px-2 py-1 rounded-md text-[10px] font-bold transition-colors cursor-pointer ${
                  quality === preset
                    ? 'bg-[#3987FF] text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {preset === 'low'
                  ? t.qualityLow
                  : preset === 'medium'
                  ? t.qualityMedium
                  : t.qualityHigh}
              </button>
            ))}
          </div>

          <button
            type="button"
            data-testid="toggle-2d-3d-btn"
            onClick={onToggle2DMode}
            className="px-2.5 py-1.5 rounded-lg border border-[#DCE3F0] dark:border-[#27355A] hover:border-[#6941C6] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Layers className="w-3.5 h-3.5 text-[#6941C6] dark:text-[#F4C76B]" />
            <span>{t.view2D}</span>
          </button>
        </div>
      </div>

      {/* 3D WebGL Canvas Stage */}
      <div className="relative w-full h-[380px] sm:h-[470px] lg:h-[520px] rounded-2xl overflow-hidden border border-[#27355A] bg-[#0B1120] shadow-[0_20px_50px_rgba(11,17,32,0.55)]">
        <div ref={mountRef} className="w-full h-full" />

        {/* Hovered Space Quick Tooltip */}
        {hoveredSpace && (
          <div className="pointer-events-none absolute top-3 start-3 px-3 py-1.5 rounded-xl bg-[#10172A]/90 border border-[#27355A] text-xs text-[#FFF8EA] shadow-lg flex items-center gap-2">
            <Box className="w-3.5 h-3.5 text-[#24D6C5]" />
            <span className="font-bold">{hoveredSpace.names[language]}</span>
            {(hoveredSpace.price || hoveredSpace.taxAmount) && (
              <span className="font-mono text-[#F4C76B]">
                ${hoveredSpace.price ?? hoveredSpace.taxAmount}
              </span>
            )}
          </div>
        )}

        {/* Current Dice Readout Badge */}
        {state.lastDice && (
          <div className="pointer-events-none absolute top-3 end-3 px-3 py-1.5 rounded-xl bg-[#10172A]/90 border border-[#27355A] text-xs text-[#FFF8EA] shadow-lg font-mono font-bold flex items-center gap-2">
            <span className="text-[#F4C76B]">{state.lastDice[0]}</span>
            <span className="text-slate-400">+</span>
            <span className="text-[#24D6C5]">{state.lastDice[1]}</span>
            <span className="text-slate-400">=</span>
            <span>{state.lastDice[0] + state.lastDice[1]}</span>
          </div>
        )}
      </div>

      {/* Turn Status & Authoritative Action Dock */}
      <div className="rounded-2xl bg-[#FFF8EA] dark:bg-[#18223D] border border-[#DCE3F0] dark:border-[#27355A] p-3.5 sm:p-4 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="w-3 h-3 rounded-full shrink-0 ring-2 ring-white/40"
              style={{ backgroundColor: currentPlayer?.color }}
            />
            <span className="text-sm font-bold truncate">
              {isMyTurn ? t.yourTurn : currentPlayer?.nickname}
            </span>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
              · {t.turnLabel} #{state.turnNumber}
            </span>
          </div>

          {state.lastCard && !state.pendingCard && (
            <button
              type="button"
              onClick={() => onInspectLastCard?.()}
              className="px-2.5 py-1 rounded-lg bg-[#6941C6]/12 border border-[#6941C6]/35 text-[11px] font-bold text-[#6941C6] dark:text-[#F4C76B] flex items-center gap-1 cursor-pointer max-w-[200px] truncate"
            >
              <Sparkles className="w-3 h-3 shrink-0" />
              <span className="truncate">{state.lastCard.titles[language]}</span>
            </button>
          )}
        </div>

        <p className="text-xs text-slate-600 dark:text-slate-300 leading-snug">
          {getContextHint()}
        </p>

        {/* Auction Inline Controls or Turn Buttons */}
        {state.phase === 'auction' && state.auction && auctionSpace ? (
          <div className="rounded-xl bg-[#10172A]/5 dark:bg-[#10172A] border border-[#F4C76B]/55 p-3 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-700 dark:text-[#F4C76B]">
                <Gavel className="w-3.5 h-3.5" />
                <span>{t.auctionTitle}</span>
              </div>
              <div className="text-sm font-bold truncate">{auctionSpace.names[language]}</div>
              <div className="text-xs font-mono text-slate-500 dark:text-slate-300">
                {state.auction.highestBidderId
                  ? `$${state.auction.highestBid} · ${
                      state.players.find((p) => p.id === state.auction?.highestBidderId)?.nickname
                    }`
                  : t.noBidsYet}
              </div>
            </div>
            {isAuctionBidder && me && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={me.cash < minBid10}
                  onClick={() => onPlaceBid(minBid10)}
                  className="px-3 py-2 rounded-xl bg-[#17B890] hover:brightness-110 disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
                >
                  +$10 (${minBid10})
                </button>
                <button
                  type="button"
                  disabled={me.cash < minBid50}
                  onClick={() => onPlaceBid(minBid50)}
                  className="px-3 py-2 rounded-xl bg-[#3987FF] hover:brightness-110 disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
                >
                  +$50
                </button>
                <button
                  type="button"
                  onClick={onPassAuction}
                  className="px-3 py-2 rounded-xl border border-[#DCE3F0] dark:border-[#27355A] text-xs font-bold cursor-pointer"
                >
                  {t.passBid}
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="hidden lg:flex flex-wrap items-center gap-2">
            {isMyTurn && state.phase === 'rolling' && (
              <>
                <button
                  type="button"
                  disabled={rollingAnim}
                  onClick={onRollDice}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#6941C6] via-[#3987FF] to-[#24D6C5] hover:brightness-110 disabled:opacity-60 text-white text-sm font-bold shadow-lg cursor-pointer"
                >
                  {rollingAnim ? t.rolling : t.rollDice}
                </button>
                {currentPlayer?.inJail && (
                  <>
                    <button
                      type="button"
                      disabled={currentPlayer.cash < 50}
                      onClick={onPayBail}
                      className="px-3.5 py-2.5 rounded-xl border border-[#F4C76B]/60 bg-[#F4C76B]/12 text-amber-800 dark:text-[#F4C76B] text-xs font-bold disabled:opacity-40 cursor-pointer"
                    >
                      {t.payBail}
                    </button>
                    {currentPlayer.jailFreeCards > 0 && (
                      <button
                        type="button"
                        onClick={onUsePardon}
                        className="px-3.5 py-2.5 rounded-xl bg-[#17B890] hover:brightness-110 text-white text-xs font-bold cursor-pointer"
                      >
                        {t.usePardon}
                      </button>
                    )}
                  </>
                )}
              </>
            )}

            {isMyTurn && state.phase === 'awaiting_buy' && landedSpace && (
              <>
                <button
                  type="button"
                  disabled={!canAffordLanded}
                  onClick={onBuyProperty}
                  className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#17B890] to-[#24D6C5] hover:brightness-110 disabled:opacity-40 text-white text-sm font-bold shadow-md cursor-pointer"
                >
                  {t.buyFor} ${landedSpace.price}
                </button>
                <button
                  type="button"
                  onClick={onDeclineProperty}
                  className="px-4 py-2.5 rounded-xl border border-[#DCE3F0] dark:border-[#27355A] hover:border-[#F4C76B] text-sm font-bold cursor-pointer"
                >
                  {t.auctionBtn}
                </button>
              </>
            )}

            {isMyTurn && state.phase === 'action' && (
              <button
                type="button"
                onClick={onEndTurn}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#F4C76B] to-[#F59E0B] hover:brightness-105 text-[#10172A] text-sm font-extrabold shadow-md cursor-pointer"
              >
                {t.endTurn}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
