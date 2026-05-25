import { Suspense, useRef, useEffect, useState, useMemo, Component, type ReactNode } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls, useGLTF, Environment, ContactShadows, Center } from '@react-three/drei';
import { RotateCcw, Loader2, Package } from 'lucide-react';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { ProductVariant } from '../../types';

// ─── Error Boundary ───────────────────────────────────────────────────────────

interface ErrorBoundaryState { hasError: boolean }

class ModelErrorBoundary extends Component<{ children: ReactNode; onError: () => void }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    if (this.state.hasError) return <FallbackBox />;
    return this.props.children;
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function FallbackBox() {
  return (
    <Center>
      <mesh>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#DEB887" />
      </mesh>
    </Center>
  );
}

// ─── Camera auto-fit ──────────────────────────────────────────────────────────

function CameraFitter({ target }: { target: THREE.Object3D | null }) {
  const { camera } = useThree();

  useEffect(() => {
    if (!target) return;
    const box = new THREE.Box3().setFromObject(target);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z);
    const fov = (camera as THREE.PerspectiveCamera).fov ?? 45;
    const distance = maxDim / (2 * Math.tan((fov * Math.PI) / 360)) * 1.6;
    camera.position.set(center.x + distance * 0.7, center.y + distance * 0.5, center.z + distance * 0.7);
    camera.lookAt(center);
  }, [target, camera]);

  return null;
}

// ─── Material applicator ──────────────────────────────────────────────────────

const textureLoader = new THREE.TextureLoader();
const textureCache = new Map<string, THREE.Texture>();

function applyVariantToScene(
  scene: THREE.Object3D,
  variant: Pick<ProductVariant, 'colorHex' | 'materialMapUrl'> | undefined
) {
  scene.traverse(node => {
    if (!(node instanceof THREE.Mesh)) return;
    const mats = Array.isArray(node.material) ? node.material : [node.material];

    mats.forEach(mat => {
      if (!(mat instanceof THREE.MeshStandardMaterial)) return;

      if (variant?.materialMapUrl) {
        // Load texture (cached)
        let tex = textureCache.get(variant.materialMapUrl);
        if (!tex) {
          tex = textureLoader.load(variant.materialMapUrl, t => {
            t.colorSpace = THREE.SRGBColorSpace;
            mat.map = t;
            mat.color.set('#ffffff');
            mat.needsUpdate = true;
          });
          textureCache.set(variant.materialMapUrl, tex);
        } else {
          mat.map = tex;
          mat.color.set('#ffffff');
          mat.needsUpdate = true;
        }
      } else if (variant?.colorHex) {
        mat.map = null;
        mat.color.set(variant.colorHex);
        mat.needsUpdate = true;
      }
      // If no variant: leave original material unchanged
    });
  });
}

// ─── Model ───────────────────────────────────────────────────────────────────

interface ModelProps {
  url: string;
  variant?: Pick<ProductVariant, 'colorHex' | 'materialMapUrl'>;
  onReady: (scene: THREE.Group) => void;
}

function Model({ url, variant, onReady }: ModelProps) {
  const { scene } = useGLTF(url);

  // Clone the scene so material changes don't affect cached GLTF
  const clonedScene = useMemo(() => scene.clone(true), [scene]);

  useEffect(() => {
    onReady(clonedScene);
  }, [onReady, clonedScene]);

  useEffect(() => {
    applyVariantToScene(clonedScene, variant);
  }, [variant, clonedScene]);

  return (
    <Center>
      <primitive object={clonedScene} />
    </Center>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

interface Props {
  modelUrl?: string;
  selectedVariant?: ProductVariant;
  height?: number;
}

export function ProductViewer3D({ modelUrl, selectedVariant, height = 400 }: Props) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const [hasError, setHasError] = useState(false);
  const [loadedScene, setLoadedScene] = useState<THREE.Group | null>(null);

  // Reset error when URL changes
  useEffect(() => {
    setHasError(false);
    setLoadedScene(null);
  }, [modelUrl]);

  const resetCamera = () => controlsRef.current?.reset();

  if (!modelUrl) {
    return (
      <div
        style={{ height }}
        className="bg-gray-100 rounded-xl flex items-center justify-center text-gray-400"
      >
        <div className="text-center">
          <Package size={48} className="mx-auto text-gray-300 mb-2" />
          <p className="text-sm">Chưa có model 3D</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="relative rounded-xl overflow-hidden bg-gradient-to-b from-gray-50 to-gray-100"
      style={{ height }}
    >
      {/* Loading overlay */}
      {!loadedScene && !hasError && (
        <div className="absolute inset-0 flex items-center justify-center z-10 bg-gray-50/80 rounded-xl">
          <div className="flex flex-col items-center gap-2 text-gray-400">
            <Loader2 size={28} className="animate-spin" />
            <span className="text-xs">Đang tải model 3D…</span>
          </div>
        </div>
      )}

      <Canvas
        camera={{ position: [2, 1.5, 2], fov: 45 }}
        gl={{ antialias: true }}
        shadows
      >
        <ambientLight intensity={0.6} />
        <directionalLight position={[5, 8, 5]} intensity={1.2} castShadow shadow-mapSize={1024} />
        <directionalLight position={[-5, 4, -5]} intensity={0.3} />

        <Suspense fallback={null}>
          {hasError ? (
            <FallbackBox />
          ) : (
            <ModelErrorBoundary onError={() => setHasError(true)}>
              <Model
                url={modelUrl}
                variant={selectedVariant}
                onReady={setLoadedScene}
              />
            </ModelErrorBoundary>
          )}
          <Environment preset="apartment" />
        </Suspense>

        {loadedScene && <CameraFitter target={loadedScene} />}

        <ContactShadows
          position={[0, -0.8, 0]}
          opacity={0.35}
          scale={4}
          blur={2}
        />

        <OrbitControls
          ref={controlsRef}
          enablePan={false}
          minPolarAngle={0.05}
          maxPolarAngle={Math.PI / 1.9}
          minDistance={0.3}
          maxDistance={8}
          enableDamping
          dampingFactor={0.08}
        />
      </Canvas>

      {/* Toolbar */}
      <div className="absolute top-3 right-3 flex flex-col gap-1.5">
        <button
          onClick={resetCamera}
          className="w-8 h-8 bg-white/90 rounded-lg shadow flex items-center justify-center hover:bg-white transition"
          title="Reset góc nhìn"
        >
          <RotateCcw size={14} className="text-gray-600" />
        </button>
      </div>

      {/* Active variant badge */}
      {selectedVariant && (
        <div className="absolute top-3 left-3 flex items-center gap-1.5 bg-white/90 rounded-lg px-2 py-1 shadow text-xs text-gray-700">
          <span
            className="w-3 h-3 rounded-full border border-gray-200 flex-shrink-0"
            style={{ backgroundColor: selectedVariant.colorHex }}
          />
          {selectedVariant.colorName}
        </div>
      )}

      {/* Hint */}
      <p className="absolute bottom-2 left-1/2 -translate-x-1/2 text-xs text-gray-400 bg-white/70 px-2 py-0.5 rounded-full pointer-events-none whitespace-nowrap">
        Kéo để xoay · Scroll để zoom
      </p>
    </div>
  );
}
