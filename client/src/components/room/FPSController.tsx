import { useRef, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { PointerLockControls } from '@react-three/drei';
import * as THREE from 'three';

interface FPSControllerProps {
  roomSize: { width: number; depth: number };
  isPopupOpen: boolean;
  onLockChange: (locked: boolean) => void;
  eyeHeight?: number;
}

const EYE_HEIGHT = 1.6;
const MOVE_SPEED = 3.5;
const WALL_MARGIN = 0.4;

export function FPSController({ roomSize, isPopupOpen, onLockChange, eyeHeight }: FPSControllerProps) {
  const { camera } = useThree();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const controlsRef = useRef<any>(null);
  const keys = useRef(new Set<string>());

  // Reusable vectors to avoid per-frame allocation
  const forward = useRef(new THREE.Vector3());
  const right = useRef(new THREE.Vector3());
  const movement = useRef(new THREE.Vector3());

  // Set camera eye height on mount
  useEffect(() => {
    camera.position.y = eyeHeight ?? EYE_HEIGHT;
  }, [camera, eyeHeight]);

  // Track held keys
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      // Prevent page scroll while walking
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
      keys.current.add(e.code);
    };
    const onUp = (e: KeyboardEvent) => keys.current.delete(e.code);

    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, []);

  // Release pointer lock when popup opens
  useEffect(() => {
    if (isPopupOpen && controlsRef.current?.isLocked) {
      controlsRef.current.unlock();
    }
  }, [isPopupOpen]);

  const halfW = roomSize.width  / 2 - WALL_MARGIN;
  const halfD = roomSize.depth  / 2 - WALL_MARGIN;

  useFrame((_, delta) => {
    if (!controlsRef.current?.isLocked) return;

    const k = keys.current;
    const hasInput =
      k.has('KeyW') || k.has('KeyS') || k.has('KeyA') || k.has('KeyD') ||
      k.has('ArrowUp') || k.has('ArrowDown') || k.has('ArrowLeft') || k.has('ArrowRight');
    if (!hasInput) return;

    const speed = MOVE_SPEED * delta;

    // Forward vector from camera rotation, projected onto XZ
    forward.current.set(0, 0, -1).applyEuler(camera.rotation);
    forward.current.y = 0;
    forward.current.normalize();

    // Right vector
    right.current.set(1, 0, 0).applyEuler(camera.rotation);
    right.current.y = 0;
    right.current.normalize();

    movement.current.set(0, 0, 0);
    if (k.has('KeyW') || k.has('ArrowUp'))    movement.current.addScaledVector(forward.current, speed);
    if (k.has('KeyS') || k.has('ArrowDown'))  movement.current.addScaledVector(forward.current, -speed);
    if (k.has('KeyD') || k.has('ArrowRight')) movement.current.addScaledVector(right.current, speed);
    if (k.has('KeyA') || k.has('ArrowLeft'))  movement.current.addScaledVector(right.current, -speed);

    // Apply movement with room boundary clamp
    camera.position.x = Math.max(-halfW, Math.min(halfW, camera.position.x + movement.current.x));
    camera.position.z = Math.max(-halfD, Math.min(halfD, camera.position.z + movement.current.z));
    camera.position.y = eyeHeight ?? EYE_HEIGHT;
  });

  return (
    <PointerLockControls
      ref={controlsRef}
      onLock={() => onLockChange(true)}
      onUnlock={() => onLockChange(false)}
    />
  );
}
