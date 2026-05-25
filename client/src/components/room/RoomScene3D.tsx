import {
  Suspense, useMemo, useRef, useState,
  useCallback, useLayoutEffect,
} from 'react';
import { Canvas } from '@react-three/fiber';
import type { ThreeEvent } from '@react-three/fiber';
import { OrbitControls, Environment, useGLTF, TransformControls } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { useRoomStore } from '../../store/roomStore';
import type { Wall, FurniturePlacement } from '../../types';

// ── Coordinate helpers ───────────────────────────────────────────────────────
const PX_TO_M         = 0.005;
const CANVAS_ORIGIN_X = 300;
const CANVAS_ORIGIN_Y = 200;

function canvasToWorld(cx: number, cy: number): [number, number] {
  return [(cx - CANVAS_ORIGIN_X) * PX_TO_M, (cy - CANVAS_ORIGIN_Y) * PX_TO_M];
}
function worldToCanvas(wx: number, wz: number): [number, number] {
  return [wx / PX_TO_M + CANVAS_ORIGIN_X, wz / PX_TO_M + CANVAS_ORIGIN_Y];
}

const WALL_THICKNESS = 0.15;

// ── Floor & Ceiling ──────────────────────────────────────────────────────────
function FloorAndCeiling({ size, wallHeight }: { size: number; wallHeight: number }) {
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[size, size]} />
        <meshStandardMaterial color="#d4c5a9" roughness={0.9} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, wallHeight, 0]}>
        <planeGeometry args={[size, size]} />
        <meshStandardMaterial color="#fafafa" />
      </mesh>
    </>
  );
}

// ── Room walls ───────────────────────────────────────────────────────────────
function RoomWalls({ walls, wallHeight }: { walls: Wall[]; wallHeight: number }) {
  return (
    <>
      {walls.map(w => {
        const angle = Math.atan2(w.y2 - w.y1, w.x2 - w.x1);
        const [cx, cz] = canvasToWorld((w.x1 + w.x2) / 2, (w.y1 + w.y2) / 2);
        return (
          <mesh key={w.id} position={[cx, wallHeight / 2, cz]} rotation={[0, -angle, 0]} castShadow receiveShadow>
            <boxGeometry args={[w.realLength, wallHeight, WALL_THICKNESS]} />
            <meshStandardMaterial color="#f0ede8" roughness={0.9} />
          </mesh>
        );
      })}
    </>
  );
}

// ── Plain box (no model) ─────────────────────────────────────────────────────
function FurnitureBox({ item }: { item: FurniturePlacement }) {
  return (
    <mesh position={[0, item.realH / 2, 0]} castShadow>
      <boxGeometry args={[item.realW, item.realH, item.realD]} />
      <meshStandardMaterial color="#DEB887" roughness={0.8} />
    </mesh>
  );
}

import { useTexture } from '@react-three/drei';

function TextureApplier({ scene, textureUrl }: { scene: THREE.Group; textureUrl: string }) {
  const texture = useTexture(textureUrl);

  useLayoutEffect(() => {
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(1, 1);

    scene.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (mesh.isMesh && mesh.material) {
        // Clone material to avoid affecting other models
        const mat = Array.isArray(mesh.material)
          ? (mesh.material[0] as THREE.MeshStandardMaterial).clone()
          : (mesh.material as THREE.MeshStandardMaterial).clone();
        mat.map = texture;
        mat.needsUpdate = true;
        mesh.material = mat;
      }
    });
  }, [scene, texture]);

  return null;
}

// ── GLTF model — auto-centered & bottom-aligned ──────────────────────────────
//
// Why: GLB files typically have their origin at an arbitrary point.
// We translate the scene so that:
//   • Bottom of the bounding box  → Y = 0  (sits on floor)
//   • Center of X, Z              → 0, 0   (aligns with group origin)
// Then scale to match the declared real-world dimensions.
//
function GLTFFurniture({ item }: { item: FurniturePlacement }) {
  const { scene } = useGLTF(item.model3dUrl!);

  const { clonedScene, scale } = useMemo(() => {
    const clone = scene.clone(true);

    // Compute bounding box of the ORIGINAL scene (before our transforms)
    const bbox = new THREE.Box3().setFromObject(clone);
    const size = bbox.getSize(new THREE.Vector3());
    const center = bbox.getCenter(new THREE.Vector3());

    // Translate so center-X/Z = 0, bottom-Y = 0
    // (Translation in local space: world_pos = local_pos * parent_scale,
    //  but since we want the bbox edges to reach exactly the right world pos,
    //  setting clone.position directly is equivalent to a pre-scale offset.)
    clone.position.set(-center.x, -bbox.min.y, -center.z);

    const sc: [number, number, number] = [
      item.realW / (size.x || 1),
      item.realH / (size.y || 1),
      item.realD / (size.z || 1),
    ];

    return { clonedScene: clone, scale: sc };
  }, [scene, item.realW, item.realH, item.realD]);

  return (
    <group scale={scale}>
      <primitive object={clonedScene} />
      {item.textureUrl && (
        <Suspense fallback={null}>
          <TextureApplier scene={clonedScene} textureUrl={item.textureUrl} />
        </Suspense>
      )}
    </group>
  );
}

// ── Selection ring (flat circle on floor) ────────────────────────────────────
function SelectionRing({ w, d }: { w: number; d: number }) {
  const r = Math.max(w, d) * 0.55;
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
      <ringGeometry args={[r, r * 1.12, 48]} />
      <meshBasicMaterial color="#f59e0b" side={THREE.DoubleSide} transparent opacity={0.85} />
    </mesh>
  );
}

// ── Furniture item with gizmo ────────────────────────────────────────────────
function FurnitureItem({
  item, isSelected, orbitRef, onSelect, onUpdate,
}: {
  item:       FurniturePlacement;
  isSelected: boolean;
  orbitRef:   React.RefObject<OrbitControlsImpl | null>;
  onSelect:   (uid: string | null) => void;
  onUpdate:   (uid: string, patch: Partial<FurniturePlacement>) => void;
}) {
  // Use a state-ref: calling setGroupNode triggers a re-render so
  // TransformControls can receive a non-null object on first selection.
  const [groupNode, setGroupNode] = useState<THREE.Group | null>(null);

  // Track whether TransformControls is actively being dragged.
  // Using a ref avoids causing re-renders while dragging.
  const isDragging = useRef(false);

  const [wx, wz] = canvasToWorld(item.x, item.y);

  // ── Sync store → Three.js position/rotation on every render,
  //    EXCEPT when the user is actively dragging (TransformControls owns
  //    the position then, and we must not fight it).
  useLayoutEffect(() => {
    if (!groupNode || isDragging.current) return;
    groupNode.position.set(wx, item.yOffset, wz);
    groupNode.rotation.y = (item.rotation * Math.PI) / 180;
  }); // intentionally no deps array → runs after every render

  // ── Click: select this item
  const handleClick = useCallback((e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onSelect(item.uid);
  }, [item.uid, onSelect]);

  // ── TransformControls onChange: read new position and push to store
  const handleChange = useCallback(() => {
    if (!groupNode) return;
    const { x, y, z } = groupNode.position;
    const [cx, cy] = worldToCanvas(x, z);
    onUpdate(item.uid, { x: cx, y: cy, yOffset: Math.max(0, y) });
  }, [item.uid, groupNode, onUpdate]);

  const handleMouseDown = useCallback(() => {
    isDragging.current = true;
    if (orbitRef.current) orbitRef.current.enabled = false;
  }, [orbitRef]);

  const handleMouseUp = useCallback(() => {
    isDragging.current = false;
    if (orbitRef.current) orbitRef.current.enabled = true;
  }, [orbitRef]);

  return (
    <>
      {/* The furniture group — position managed via useLayoutEffect */}
      <group ref={setGroupNode} onClick={handleClick}>
        {isSelected && <SelectionRing w={item.realW} d={item.realD} />}

        {item.model3dUrl ? (
          <Suspense fallback={<FurnitureBox item={item} />}>
            <GLTFFurniture item={item} />
          </Suspense>
        ) : (
          <FurnitureBox item={item} />
        )}
      </group>

      {/* TransformControls — only when selected AND group node is available */}
      {isSelected && groupNode && (
        <TransformControls
          object={groupNode}
          mode="translate"
          size={0.7}
          onMouseDown={handleMouseDown}
          onMouseUp={handleMouseUp}
          onChange={handleChange}
        />
      )}
    </>
  );
}

// ── Scene content ─────────────────────────────────────────────────────────────
function SceneContent({ orbitRef }: { orbitRef: React.RefObject<OrbitControlsImpl | null> }) {
  const { design, selectedFurnitureUid, selectFurniture, updateFurniture } = useRoomStore();

  return (
    <>
      <ambientLight intensity={0.6} />
      <directionalLight position={[5, 8, 5]} intensity={1} castShadow shadow-mapSize={[2048, 2048]} />
      <pointLight position={[0, design.wallHeight - 0.3, 0]} intensity={0.4} />

      <FloorAndCeiling size={12} wallHeight={design.wallHeight} />
      <RoomWalls walls={design.walls} wallHeight={design.wallHeight} />

      {design.furniture.map(f => (
        <FurnitureItem
          key={f.uid}
          item={f}
          isSelected={f.uid === selectedFurnitureUid}
          orbitRef={orbitRef}
          onSelect={selectFurniture}
          onUpdate={updateFurniture}
        />
      ))}

      <Environment preset="apartment" />
      <OrbitControls
        ref={orbitRef}
        enablePan
        minPolarAngle={0}
        maxPolarAngle={Math.PI / 2.1}
        minDistance={1}
        maxDistance={15}
      />
    </>
  );
}

// ── Main export ───────────────────────────────────────────────────────────────
export function RoomScene3D() {
  const orbitRef = useRef<OrbitControlsImpl>(null);

  return (
    <Canvas
      camera={{ position: [4, 3, 4], fov: 50 }}
      shadows
      gl={{ antialias: true }}
      style={{ background: '#e8e4de' }}
      onPointerMissed={() => useRoomStore.getState().selectFurniture(null)}
    >
      <SceneContent orbitRef={orbitRef} />
    </Canvas>
  );
}
