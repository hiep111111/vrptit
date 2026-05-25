import { Suspense, useMemo, useCallback, useEffect } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { Environment, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import type { ThreeEvent } from '@react-three/fiber';
import type { ShowroomRoom } from '../../data/showrooms';
import { FPSController } from './FPSController';

// ── Renderer setup ────────────────────────────────────────────────────────────
function RendererSetup() {
  const { gl } = useThree();
  useEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.2;
    gl.outputColorSpace = THREE.SRGBColorSpace;
  }, [gl]);
  return null;
}

// ── Full GLB room scene ───────────────────────────────────────────────────────
function GLBRoomScene({
  room,
  isLocked,
  onHotspotClick,
}: {
  room: ShowroomRoom;
  isLocked: boolean;
  onHotspotClick: (slug: string) => void;
}) {
  const { scene } = useGLTF(room.sceneUrl);

  const cloned = useMemo(() => {
    const c = scene.clone(true);
    c.traverse(obj => {
      if ((obj as THREE.Mesh).isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });

    if (import.meta.env.DEV) {
      const names: string[] = [];
      c.traverse(obj => { if (obj.name) names.push(obj.name); });
      console.log(`[Showroom] "${room.name}" object names:`, names.sort());
    }

    return c;
  }, [scene, room.name]);

  // Walk up the object hierarchy to find a matching furniture placement
  const findMatch = (obj: THREE.Object3D | null) => {
    let current = obj;
    while (current) {
      const match = room.furniture.find(p =>
        p.meshNames.some(n => current!.name === n || current!.name.startsWith(n))
      );
      if (match) return match;
      current = current.parent;
    }
    return null;
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (!isLocked) return;
    const match = findMatch(e.object);
    if (match) onHotspotClick(match.productSlug);
  };

  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    const match = findMatch(e.object);
    document.body.style.cursor = match ? 'pointer' : 'crosshair';
  };

  const handlePointerOut = () => {
    document.body.style.cursor = 'crosshair';
  };

  return (
    <group scale={room.sceneScale ?? 1}>
      <primitive
        object={cloned}
        onClick={handleClick}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
      />
    </group>
  );
}

// ── Main exported component ───────────────────────────────────────────────────
interface ShowroomSceneProps {
  room: ShowroomRoom;
  isLocked: boolean;
  isPopupOpen: boolean;
  onFurnitureClick: (productSlug: string) => void;
  onLockChange: (locked: boolean) => void;
}

export function ShowroomScene({
  room,
  isLocked,
  isPopupOpen,
  onFurnitureClick,
  onLockChange,
}: ShowroomSceneProps) {
  const startZ = room.roomSize.depth / 2 - 1.2;

  const handleLockChange = useCallback(
    (locked: boolean) => onLockChange(locked),
    [onLockChange]
  );

  return (
    <Canvas
      camera={{
        position: [
  room.cameraStart?.x ?? 0,
  room.cameraHeight ?? 1.6,
  room.cameraStart?.z ?? startZ,
],
        fov: 75,
        near: 0.05,
        far: 80,
      }}
      shadows
      style={{ width: '100%', height: '100%', cursor: 'crosshair' }}
    >
      <RendererSetup />

      <Suspense fallback={null}>
        <Environment preset={room.environmentPreset} background={false} />
        <ambientLight intensity={0.6} />

        <GLBRoomScene
          room={room}
          isLocked={isLocked}
          onHotspotClick={onFurnitureClick}
        />
      </Suspense>

      <FPSController
        roomSize={{ width: room.roomSize.width, depth: room.roomSize.depth }}
        isPopupOpen={isPopupOpen}
        onLockChange={handleLockChange}
        eyeHeight={room.cameraHeight ?? 1.6}
      />
    </Canvas>
  );
}

// Preloads removed because the filenames changed and vary per showroom
