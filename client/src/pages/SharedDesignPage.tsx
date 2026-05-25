import { useEffect, useState, useRef, Suspense, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Environment, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { Loader2, LayoutDashboard, Lock } from 'lucide-react';
import { getSharedDesign } from '../api/rooms';
import { formatVND } from '../utils/format';
import type { Wall, FurniturePlacement } from '../types';
import type { SharedDesignResponse } from '../api/rooms';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';

// ── Constants (mirror RoomScene3D) ────────────────────────────────────────────
const PX_TO_M = 0.005;
const CANVAS_ORIGIN_X = 300;
const CANVAS_ORIGIN_Y = 200;
const WALL_THICKNESS = 0.15;

function canvasToWorld(cx: number, cy: number): [number, number] {
  return [(cx - CANVAS_ORIGIN_X) * PX_TO_M, (cy - CANVAS_ORIGIN_Y) * PX_TO_M];
}

// ── Scene components ──────────────────────────────────────────────────────────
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

function FurnitureBox({ item }: { item: FurniturePlacement }) {
  const [wx, wz] = canvasToWorld(item.x, item.y);
  return (
    <mesh position={[wx, item.realH / 2, wz]} rotation={[0, (item.rotation * Math.PI) / 180, 0]} castShadow>
      <boxGeometry args={[item.realW, item.realH, item.realD]} />
      <meshStandardMaterial color="#DEB887" roughness={0.8} />
    </mesh>
  );
}

function GLTFFurnitureReadOnly({ item }: { item: FurniturePlacement }) {
  const { scene } = useGLTF(item.model3dUrl!);
  const [wx, wz] = canvasToWorld(item.x, item.y);

  const { clonedScene, scale } = useMemo(() => {
    const clone = scene.clone(true);
    const bbox = new THREE.Box3().setFromObject(clone);
    const size = bbox.getSize(new THREE.Vector3());
    const center = bbox.getCenter(new THREE.Vector3());
    clone.position.set(-center.x, -bbox.min.y, -center.z);
    const sc: [number, number, number] = [
      item.realW / (size.x || 1),
      item.realH / (size.y || 1),
      item.realD / (size.z || 1),
    ];
    return { clonedScene: clone, scale: sc };
  }, [scene, item.realW, item.realH, item.realD]);

  return (
    <group position={[wx, item.yOffset, wz]} rotation={[0, (item.rotation * Math.PI) / 180, 0]} scale={scale} castShadow>
      <primitive object={clonedScene} />
    </group>
  );
}

function FurnitureItem({ item }: { item: FurniturePlacement }) {
  if (item.model3dUrl) {
    return (
      <Suspense fallback={<FurnitureBox item={item} />}>
        <GLTFFurnitureReadOnly item={item} />
      </Suspense>
    );
  }
  return <FurnitureBox item={item} />;
}

interface SceneProps {
  walls: Wall[];
  furniture: FurniturePlacement[];
  wallHeight: number;
}

function ReadOnlyScene({ walls, furniture, wallHeight }: SceneProps) {
  const orbitRef = useRef<OrbitControlsImpl>(null);
  return (
    <>
      <ambientLight intensity={0.6} />
      <directionalLight position={[5, 8, 5]} intensity={1} castShadow shadow-mapSize={[2048, 2048]} />
      <pointLight position={[0, wallHeight - 0.3, 0]} intensity={0.4} />
      <FloorAndCeiling size={12} wallHeight={wallHeight} />
      <RoomWalls walls={walls} wallHeight={wallHeight} />
      {furniture.map(f => <FurnitureItem key={f.uid} item={f} />)}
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

// ── Page ──────────────────────────────────────────────────────────────────────
export function SharedDesignPage() {
  const { token } = useParams<{ token: string }>();
  const [design, setDesign] = useState<SharedDesignResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!token) return;
    getSharedDesign(token)
      .then(setDesign)
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-64px)]">
        <Loader2 size={32} className="animate-spin text-primary-500" />
      </div>
    );
  }

  if (notFound || !design) {
    return (
      <div className="max-w-lg mx-auto px-4 py-24 text-center">
        <Lock size={48} className="mx-auto text-gray-400 mb-4" />
        <h2 className="text-xl font-bold text-gray-700 mb-2">Thiết kế không tồn tại hoặc không công khai</h2>
        <p className="text-gray-400 text-sm mb-6">Link có thể đã hết hạn hoặc chủ sở hữu đã đặt thành riêng tư.</p>
        <Link to="/shop" className="btn btn-primary">Khám phá cửa hàng</Link>
      </div>
    );
  }

  const walls = (design.wallsJson as Wall[]) ?? [];
  const furniture = (design.furnitureJson as FurniturePlacement[]) ?? [];
  const wallHeight = 2.7;
  const totalPrice = Number(design.totalPrice ?? 0);

  return (
    <div className="flex flex-col h-[calc(100vh-64px)]">
      {/* Header bar */}
      <div className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between shrink-0">
        <div>
          <h1 className="text-lg font-bold text-gray-900">{design.name}</h1>
          <p className="text-sm text-gray-400">
            Thiết kế bởi <span className="font-medium text-gray-600">{design.user.fullName}</span>
            {design.roomType && <> · {design.roomType}</>}
          </p>
        </div>
        <div className="flex items-center gap-4">
          {totalPrice > 0 && (
            <div className="text-right">
              <p className="text-xs text-gray-400">Tổng giá trị</p>
              <p className="text-base font-bold text-primary-600">{formatVND(totalPrice)}</p>
            </div>
          )}
          <div className="text-right hidden sm:block">
            <p className="text-xs text-gray-400">{furniture.length} đồ vật</p>
            <p className="text-xs text-gray-400">{walls.length} tường</p>
          </div>
          <Link
            to="/designer"
            className="btn btn-primary gap-2 text-sm"
          >
            <LayoutDashboard size={15} />
            Tự thiết kế
          </Link>
        </div>
      </div>

      {/* 3D view */}
      <div className="flex-1 relative">
        <Canvas
          camera={{ position: [4, 3, 4], fov: 50 }}
          shadows
          gl={{ antialias: true }}
          style={{ background: '#e8e4de' }}
        >
          <ReadOnlyScene walls={walls} furniture={furniture} wallHeight={wallHeight} />
        </Canvas>

        {/* Hint */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 pointer-events-none">
          <div className="bg-black/50 text-white text-xs px-3 py-1.5 rounded-full">
            Kéo để xoay · Scroll để zoom · Chế độ xem
          </div>
        </div>
      </div>
    </div>
  );
}
