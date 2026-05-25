import { useRef, useEffect, useCallback, useState } from 'react';
import { useRoomStore } from '../../store/roomStore';
import type { Wall, FurniturePlacement } from '../../types';

const GRID = 20;          // px per grid cell
const SCALE = 20;         // px = 0.1 m  →  1m = 200px   (GRID * 10)
const M_PER_PX = 0.1 / GRID;  // metres per pixel

function snapGrid(v: number) { return Math.round(v / GRID) * GRID; }

function dist(ax: number, ay: number, bx: number, by: number) {
  return Math.hypot(ax - bx, ay - by);
}

function wallLength(w: Wall) {
  return Math.hypot(w.x2 - w.x1, w.y2 - w.y1) * M_PER_PX;
}

interface CanvasPoint { x: number; y: number }

export function FloorPlanCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const {
    design,
    activeTool,
    selectedFurnitureUid,
    setWalls,
    updateFurniture,
    removeFurniture,
    selectFurniture,
  } = useRoomStore();

  // Wall drawing state (local)
  const [drawStart, setDrawStart] = useState<CanvasPoint | null>(null);
  const [cursor, setCursor] = useState<CanvasPoint | null>(null);

  // Furniture drag state (local)
  const dragRef = useRef<{ uid: string; offX: number; offY: number } | null>(null);

  /* ── Helpers ─────────────────────────────────── */

  const canvasPoint = (e: React.MouseEvent<HTMLCanvasElement>): CanvasPoint => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const findNearestEndpoint = useCallback(
    (pt: CanvasPoint, threshold = 12): CanvasPoint | null => {
      for (const w of design.walls) {
        for (const ep of [{ x: w.x1, y: w.y1 }, { x: w.x2, y: w.y2 }]) {
          if (dist(pt.x, pt.y, ep.x, ep.y) < threshold) return ep;
        }
      }
      return null;
    },
    [design.walls]
  );

  const hitFurniture = useCallback(
    (pt: CanvasPoint): FurniturePlacement | null => {
      for (const f of [...design.furniture].reverse()) {
        const halfW = (f.realW * SCALE * 10) / 2;
        const halfD = (f.realD * SCALE * 10) / 2;
        if (
          pt.x >= f.x - halfW && pt.x <= f.x + halfW &&
          pt.y >= f.y - halfD && pt.y <= f.y + halfD
        ) return f;
      }
      return null;
    },
    [design.furniture]
  );

  /* ── Draw ────────────────────────────────────── */

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    const W = canvas.width;
    const H = canvas.height;

    ctx.clearRect(0, 0, W, H);

    // Grid
    ctx.strokeStyle = '#e5e7eb';
    ctx.lineWidth = 0.5;
    for (let x = 0; x < W; x += GRID) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 0; y < H; y += GRID) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    // Walls
    ctx.strokeStyle = '#374151';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    for (const w of design.walls) {
      ctx.beginPath();
      ctx.moveTo(w.x1, w.y1);
      ctx.lineTo(w.x2, w.y2);
      ctx.stroke();

      // Length label
      const mx = (w.x1 + w.x2) / 2;
      const my = (w.y1 + w.y2) / 2;
      const len = wallLength(w).toFixed(2);
      ctx.save();
      ctx.fillStyle = '#6b7280';
      ctx.font = '10px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${len}m`, mx, my - 8);
      ctx.restore();
    }

    // Preview wall being drawn
    if (drawStart && cursor) {
      const snapped = findNearestEndpoint(cursor) ?? { x: snapGrid(cursor.x), y: snapGrid(cursor.y) };
      ctx.strokeStyle = '#d4822a';
      ctx.lineWidth = 8;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(drawStart.x, drawStart.y);
      ctx.lineTo(snapped.x, snapped.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Preview length
      const len = (dist(drawStart.x, drawStart.y, snapped.x, snapped.y) * M_PER_PX).toFixed(2);
      ctx.fillStyle = '#d4822a';
      ctx.font = 'bold 11px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${len}m`, (drawStart.x + snapped.x) / 2, (drawStart.y + snapped.y) / 2 - 10);
    }

    // Furniture
    for (const f of design.furniture) {
      const pw = f.realW * SCALE * 10;
      const pd = f.realD * SCALE * 10;
      const isSelected = f.uid === selectedFurnitureUid;

      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate((f.rotation * Math.PI) / 180);

      // Background
      ctx.fillStyle = isSelected ? '#fef3c7' : '#f3f4f6';
      ctx.strokeStyle = isSelected ? '#d97706' : '#9ca3af';
      ctx.lineWidth = isSelected ? 2 : 1;
      ctx.beginPath();
      ctx.roundRect(-pw / 2, -pd / 2, pw, pd, 4);
      ctx.fill();
      ctx.stroke();

      // Label
      ctx.fillStyle = isSelected ? '#92400e' : '#374151';
      ctx.font = `${Math.max(9, Math.min(12, pw / 6))}px Inter, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const label = f.name.length > 12 ? f.name.slice(0, 10) + '…' : f.name;
      ctx.fillText(label, 0, 0);

      ctx.restore();
    }

    // Endpoint dots
    const seenPts = new Set<string>();
    for (const w of design.walls) {
      for (const ep of [{ x: w.x1, y: w.y1 }, { x: w.x2, y: w.y2 }]) {
        const key = `${ep.x},${ep.y}`;
        if (seenPts.has(key)) continue;
        seenPts.add(key);
        ctx.beginPath();
        ctx.arc(ep.x, ep.y, 5, 0, Math.PI * 2);
        ctx.fillStyle = '#374151';
        ctx.fill();
      }
    }
  }, [design.walls, design.furniture, drawStart, cursor, selectedFurnitureUid, findNearestEndpoint]);

  useEffect(() => { draw(); }, [draw]);

  /* ── Events ──────────────────────────────────── */

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const pt = canvasPoint(e);

    if (activeTool === 'draw') {
      const snapped = findNearestEndpoint(pt) ?? { x: snapGrid(pt.x), y: snapGrid(pt.y) };
      if (!drawStart) {
        setDrawStart(snapped);
      } else {
        const endpt = findNearestEndpoint(pt) ?? { x: snapGrid(pt.x), y: snapGrid(pt.y) };
        if (dist(drawStart.x, drawStart.y, endpt.x, endpt.y) > 10) {
          const newWall: Wall = {
            id: crypto.randomUUID(),
            x1: drawStart.x, y1: drawStart.y,
            x2: endpt.x, y2: endpt.y,
            realLength: dist(drawStart.x, drawStart.y, endpt.x, endpt.y) * M_PER_PX,
            doors: [], windows: [],
          };
          setWalls([...design.walls, newWall]);
          // Continue from end point
          setDrawStart(endpt);
        }
      }
      return;
    }

    if (activeTool === 'select') {
      const hit = hitFurniture(pt);
      if (hit) {
        selectFurniture(hit.uid);
        dragRef.current = { uid: hit.uid, offX: pt.x - hit.x, offY: pt.y - hit.y };
      } else {
        selectFurniture(null);
      }
      return;
    }

    if (activeTool === 'delete') {
      // Delete furniture
      const hit = hitFurniture(pt);
      if (hit) { removeFurniture(hit.uid); return; }
      // Delete wall
      const THRESHOLD = 10;
      for (const w of design.walls) {
        const d = pointToSegmentDist(pt.x, pt.y, w.x1, w.y1, w.x2, w.y2);
        if (d < THRESHOLD) {
          setWalls(design.walls.filter(ww => ww.id !== w.id));
          return;
        }
      }
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const pt = canvasPoint(e);
    setCursor(pt);

    if (dragRef.current && activeTool === 'select') {
      updateFurniture(dragRef.current.uid, {
        x: snapGrid(pt.x - dragRef.current.offX) + (dragRef.current.offX - snapGrid(dragRef.current.offX)),
        y: snapGrid(pt.y - dragRef.current.offY) + (dragRef.current.offY - snapGrid(dragRef.current.offY)),
      });
    }
  };

  const handleMouseUp = () => {
    dragRef.current = null;
  };

  const handleDblClick = () => {
    if (activeTool === 'draw') setDrawStart(null);
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    if (activeTool === 'draw') setDrawStart(null);
  };

  /* ── Resize ──────────────────────────────────── */

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const observer = new ResizeObserver(() => {
      canvas.width  = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
      draw();
    });
    observer.observe(canvas.parentElement!);
    return () => observer.disconnect();
  }, [draw]);

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-full"
      style={{ cursor: activeTool === 'draw' ? 'crosshair' : activeTool === 'delete' ? 'not-allowed' : 'default' }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onDoubleClick={handleDblClick}
      onContextMenu={handleContextMenu}
    />
  );
}

function pointToSegmentDist(px: number, py: number, x1: number, y1: number, x2: number, y2: number) {
  const dx = x2 - x1, dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return dist(px, py, x1, y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return dist(px, py, x1 + t * dx, y1 + t * dy);
}
