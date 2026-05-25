/**
 * room-draw.js — 2D floor plan drawing on HTML5 Canvas
 *
 * Modes handled here:
 *   tool === 'draw'   → click to place wall points, dblclick to close
 *   tool === 'delete' → click on a wall to remove it
 *   tool === 'door'   → click on a wall to add a door
 *   tool === 'window' → click on a wall to add a window
 *   tool === 'select' → handled by furniture-2d.js
 */

var roomDraw = (function() {

  var canvas, ctx;
  var GRID = 20;          // grid cell size in pixels
  var SNAP_THRESHOLD = 12; // px — snap-to-endpoint distance

  // Color constants
  var C_GRID       = 'rgba(255,255,255,0.04)';
  var C_WALL       = '#b8a48a';
  var C_WALL_SEL   = '#e94560';
  var C_WALL_HOVER = '#ffa040';
  var C_PREVIEW    = 'rgba(233,69,96,0.6)';
  var C_DOT        = '#e94560';
  var C_DOT_SNAP   = '#00e5ff';
  var C_MEASURE    = '#ffffff';
  var C_DOOR       = '#4fc3f7';
  var C_WINDOW     = '#a5d6a7';
  var C_FLOOR      = 'rgba(200,169,110,0.06)';

  // Current mouse position on canvas
  var mouse = { x: 0, y: 0 };
  // Snapped position
  var snapped = { x: 0, y: 0 };
  // Hovered wall index
  var hoveredWallIdx = -1;

  /* ── Snap helpers ───────────────────────────── */

  function snapToGrid(v) {
    return Math.round(v / GRID) * GRID;
  }

  function snapToEndpoint(px, py) {
    var best = null, bestDist = SNAP_THRESHOLD;
    appState.walls.forEach(function(w) {
      [[w.x1, w.y1], [w.x2, w.y2]].forEach(function(pt) {
        var d = Math.hypot(px - pt[0], py - pt[1]);
        if (d < bestDist) { bestDist = d; best = { x: pt[0], y: pt[1] }; }
      });
    });
    // Also snap to first point when drawing (close polygon)
    if (appState.isDrawing && appState.walls.length >= 2) {
      var fp = { x: appState.walls[0].x1, y: appState.walls[0].y1 };
      var d = Math.hypot(px - fp.x, py - fp.y);
      if (d < SNAP_THRESHOLD * 1.5) return fp;
    }
    return best || { x: snapToGrid(px), y: snapToGrid(py) };
  }

  /* ── Wall measurement ───────────────────────── */

  function wallLengthPx(w) {
    return Math.hypot(w.x2 - w.x1, w.y2 - w.y1);
  }

  function wallLengthM(w) {
    return wallLengthPx(w) / appState.scale;
  }

  /* ── Hit test: point near wall segment ─────── */

  function distPointToSegment(px, py, x1, y1, x2, y2) {
    var dx = x2 - x1, dy = y2 - y1;
    var lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Math.hypot(px - x1, py - y1);
    var t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  function findWallAtPoint(px, py, threshold) {
    threshold = threshold || 8;
    for (var i = 0; i < appState.walls.length; i++) {
      var w = appState.walls[i];
      if (distPointToSegment(px, py, w.x1, w.y1, w.x2, w.y2) <= threshold) {
        return i;
      }
    }
    return -1;
  }

  /* ── Draw helpers ───────────────────────────── */

  function drawGrid() {
    ctx.save();
    ctx.strokeStyle = C_GRID;
    ctx.lineWidth = 1;
    var w = canvas.width, h = canvas.height;
    for (var x = 0; x <= w; x += GRID) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (var y = 0; y <= h; y += GRID) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
    ctx.restore();
  }

  function drawWalls() {
    appState.walls.forEach(function(w, idx) {
      var isHovered = idx === hoveredWallIdx;
      ctx.save();
      ctx.lineWidth = isHovered ? 5 : 4;
      ctx.strokeStyle = isHovered ? C_WALL_HOVER : C_WALL;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(w.x1, w.y1);
      ctx.lineTo(w.x2, w.y2);
      ctx.stroke();

      // Draw door/window markers
      if (w.doors) w.doors.forEach(function(d) { drawOpening(w, d, C_DOOR); });
      if (w.windows) w.windows.forEach(function(d) { drawOpening(w, d, C_WINDOW); });

      ctx.restore();

      // Measurement label
      drawMeasurement(w);

      // Endpoint dots
      drawDot(w.x1, w.y1, C_DOT);
      drawDot(w.x2, w.y2, C_DOT);
    });
  }

  function drawOpening(wall, opening, color) {
    var dx = wall.x2 - wall.x1, dy = wall.y2 - wall.y1;
    var len = Math.hypot(dx, dy);
    if (len === 0) return;
    var nx = dx / len, ny = dy / len;
    var openingPx = opening.width * appState.scale;
    var cx = wall.x1 + nx * len * opening.offset;
    var cy = wall.y1 + ny * len * opening.offset;
    var sx = cx - nx * openingPx / 2;
    var sy = cy - ny * openingPx / 2;
    var ex = cx + nx * openingPx / 2;
    var ey = cy + ny * openingPx / 2;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(ex, ey);
    ctx.stroke();
    ctx.restore();
  }

  function drawMeasurement(w) {
    var mx = (w.x1 + w.x2) / 2;
    var my = (w.y1 + w.y2) / 2;
    var dx = w.x2 - w.x1, dy = w.y2 - w.y1;
    var len = Math.hypot(dx, dy);
    if (len < 20) return;
    var nx = -dy / len, ny = dx / len; // perpendicular
    var offset = 14;
    ctx.save();
    ctx.fillStyle = C_MEASURE;
    ctx.font = '11px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.8)';
    ctx.shadowBlur = 3;
    ctx.fillText(wallLengthM(w).toFixed(2) + 'm', mx + nx * offset, my + ny * offset);
    ctx.restore();
  }

  function drawDot(x, y, color, radius) {
    radius = radius || 5;
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawPreviewWall() {
    if (!appState.isDrawing || !appState.drawStart) return;
    var sx = appState.drawStart.x, sy = appState.drawStart.y;
    var ex = snapped.x, ey = snapped.y;
    ctx.save();
    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = C_PREVIEW;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(ex, ey);
    ctx.stroke();
    ctx.setLineDash([]);
    // Length label
    var lenM = Math.hypot(ex - sx, ey - sy) / appState.scale;
    if (lenM > 0.1) {
      var mx = (sx + ex) / 2, my = (sy + ey) / 2;
      ctx.fillStyle = '#e94560';
      ctx.font = 'bold 12px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0,0,0,0.9)';
      ctx.shadowBlur = 4;
      ctx.fillText(lenM.toFixed(2) + 'm', mx, my - 14);
    }
    ctx.restore();
    // Snap indicator
    var isSnap = snapped._snapped;
    drawDot(ex, ey, isSnap ? C_DOT_SNAP : C_DOT, isSnap ? 7 : 5);
  }

  function drawFloorFill() {
    if (appState.walls.length < 3) return;
    ctx.save();
    ctx.fillStyle = C_FLOOR;
    ctx.beginPath();
    ctx.moveTo(appState.walls[0].x1, appState.walls[0].y1);
    appState.walls.forEach(function(w) {
      ctx.lineTo(w.x2, w.y2);
    });
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  /* ── Main redraw ────────────────────────────── */

  function redraw() {
    if (!canvas) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawGrid();
    drawFloorFill();
    drawWalls();
    if (appState.tool === 'draw') drawPreviewWall();
    // Furniture drawn by furniture-2d.js (it calls its own draw on same canvas)
    if (typeof drawFurniture2D === 'function') drawFurniture2D(ctx, canvas);
  }

  /* ── Canvas sizing ──────────────────────────── */

  function resizeCanvas() {
    var container = document.getElementById('view-2d');
    if (!container) return;
    canvas.width = container.clientWidth;
    canvas.height = container.clientHeight;
    redraw();
  }

  /* ── Mouse event handlers ───────────────────── */

  function getCanvasPos(e) {
    var rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function onMouseMove(e) {
    var pos = getCanvasPos(e);
    mouse.x = pos.x; mouse.y = pos.y;

    // Compute snapped position
    var s = snapToEndpoint(pos.x, pos.y);
    snapped.x = s.x; snapped.y = s.y;
    snapped._snapped = (s.x !== snapToGrid(pos.x) || s.y !== snapToGrid(pos.y));

    // Hover wall highlighting (delete/door/window tools)
    if (appState.tool === 'delete' || appState.tool === 'door' || appState.tool === 'window') {
      hoveredWallIdx = findWallAtPoint(pos.x, pos.y, 10);
    } else {
      hoveredWallIdx = -1;
    }

    redraw();
  }

  function onMouseClick(e) {
    if (e.button !== 0) return;
    var pos = getCanvasPos(e);
    var s = snapToEndpoint(pos.x, pos.y);

    if (appState.tool === 'draw') {
      handleDrawClick(s.x, s.y);
    } else if (appState.tool === 'delete') {
      handleDeleteClick(pos.x, pos.y);
    } else if (appState.tool === 'door') {
      handleOpeningClick(pos.x, pos.y, 'door');
    } else if (appState.tool === 'window') {
      handleOpeningClick(pos.x, pos.y, 'window');
    }
  }

  function onDblClick(e) {
    if (appState.tool !== 'draw') return;
    // Close the room by connecting last point back to first
    if (appState.walls.length >= 2 && appState.isDrawing) {
      var first = { x: appState.walls[0].x1, y: appState.walls[0].y1 };
      var last  = appState.drawStart;
      if (Math.hypot(last.x - first.x, last.y - first.y) > 5) {
        pushWall(last.x, last.y, first.x, first.y);
      }
      appState.isDrawing = false;
      appState.drawStart = null;
      appState.roomClosed = true;
      notifyStateChanged('room-closed');
    }
  }

  function onRightClick(e) {
    e.preventDefault();
    if (appState.tool === 'draw' && appState.isDrawing) {
      appState.isDrawing = false;
      appState.drawStart = null;
      notifyStateChanged('cancel-draw');
      redraw();
    }
  }

  /* ── Draw tool logic ────────────────────────── */

  function handleDrawClick(x, y) {
    if (!appState.isDrawing) {
      // Start new wall
      appState.isDrawing = true;
      appState.drawStart = { x: x, y: y };
    } else {
      // Finish this segment
      var sx = appState.drawStart.x, sy = appState.drawStart.y;
      if (Math.hypot(x - sx, y - sy) < 5) return; // too short

      // Check if snapped to first point → close room
      if (appState.walls.length >= 2) {
        var first = { x: appState.walls[0].x1, y: appState.walls[0].y1 };
        if (Math.hypot(x - first.x, y - first.y) < SNAP_THRESHOLD * 1.5) {
          pushWall(sx, sy, first.x, first.y);
          appState.isDrawing = false;
          appState.drawStart = null;
          appState.roomClosed = true;
          notifyStateChanged('room-closed');
          return;
        }
      }

      pushWall(sx, sy, x, y);
      appState.drawStart = { x: x, y: y };
    }
    redraw();
  }

  function pushWall(x1, y1, x2, y2) {
    var lenM = Math.hypot(x2 - x1, y2 - y1) / appState.scale;
    appState.walls.push({
      id: genId(),
      x1: x1, y1: y1, x2: x2, y2: y2,
      realLength: lenM,
      doors: [],
      windows: []
    });
    notifyStateChanged('wall-added');
  }

  /* ── Delete tool logic ──────────────────────── */

  function handleDeleteClick(px, py) {
    var idx = findWallAtPoint(px, py, 10);
    if (idx >= 0) {
      appState.walls.splice(idx, 1);
      appState.roomClosed = false;
      notifyStateChanged('wall-deleted');
      redraw();
    }
  }

  /* ── Door/Window tool logic ─────────────────── */

  function handleOpeningClick(px, py, type) {
    var idx = findWallAtPoint(px, py, 12);
    if (idx < 0) return;
    var w = appState.walls[idx];
    var dx = w.x2 - w.x1, dy = w.y2 - w.y1;
    var len = Math.hypot(dx, dy);
    if (len === 0) return;
    // Calculate offset (0-1) along wall
    var t = ((px - w.x1) * dx + (py - w.y1) * dy) / (len * len);
    t = Math.max(0.05, Math.min(0.95, t));
    var opening = {
      id: genId(),
      wallId: w.id,
      offset: t,
      width: type === 'door' ? 0.9 : 1.2,
      type: type
    };
    if (type === 'door') {
      w.doors.push(opening);
    } else {
      w.windows.push(opening);
    }
    notifyStateChanged('opening-added');
    redraw();
  }

  /* ── Drop handler (furniture from sidebar) ──── */

  function initDropZone() {
    canvas.addEventListener('dragover', function(e) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
      canvas.classList.add('drag-over');
    });
    canvas.addEventListener('dragleave', function() {
      canvas.classList.remove('drag-over');
    });
    canvas.addEventListener('drop', function(e) {
      e.preventDefault();
      canvas.classList.remove('drag-over');
      var rect = canvas.getBoundingClientRect();
      var x = e.clientX - rect.left;
      var y = e.clientY - rect.top;

      // Thử format mới (với variantId)
      var raw = e.dataTransfer.getData('furnitureDrop');
      if (raw) {
        try {
          var parsed = JSON.parse(raw);
          if (typeof placeFurnitureFromCatalog === 'function') {
            placeFurnitureFromCatalog(parsed.catalogId, x, y, parsed.variantId);
          }
          return;
        } catch(err) {}
      }

      // Fallback format cũ
      var catalogId = e.dataTransfer.getData('catalogId');
      if (catalogId && typeof placeFurnitureFromCatalog === 'function') {
        placeFurnitureFromCatalog(catalogId, x, y, null);
      }
    });
  }

  /* ── State change listener ──────────────────── */

  window.addEventListener('state-changed', function(e) {
    if (e.detail === 'reset' || e.detail === 'room-change') {
      appState.isDrawing = false;
      appState.drawStart = null;
      hoveredWallIdx = -1;
    }
    if (appState.mode === '2d') redraw();
  });

  /* ── Init ───────────────────────────────────── */

  window.addEventListener('DOMContentLoaded', function() {
    canvas = document.getElementById('canvas-2d');
    if (!canvas) return;
    ctx = canvas.getContext('2d');

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    canvas.addEventListener('mousemove', onMouseMove);
    canvas.addEventListener('click', onMouseClick);
    canvas.addEventListener('dblclick', onDblClick);
    canvas.addEventListener('contextmenu', onRightClick);

    initDropZone();
  });

  return {
    redraw: redraw,
    getCtx: function() { return ctx; },
    getCanvas: function() { return canvas; }
  };
})();
