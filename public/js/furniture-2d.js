/**
 * furniture-2d.js — Drag, place, move, rotate furniture on 2D canvas
 *
 * Furniture items are drawn directly onto the 2D canvas.
 * This module:
 *   1. Handles drop from sidebar (placeFurnitureFromCatalog)
 *   2. Handles mouse events for move (tool === 'select')
 *   3. Exposes drawFurniture2D() called by room-draw.js
 */

var furniture2D = (function() {

  var canvas, ctx;
  var dragging = null;        // { uid, offsetX, offsetY }
  var mouseDown = false;

  /* ── Place furniture from catalog drop ─────── */

  function placeFurnitureFromCatalog(catalogId, canvasX, canvasY, variantId) {
    var cat = getCatalogItem(catalogId);
    if (!cat) return;

    // Lấy variant (nếu có) hoặc dùng default
    var variant = null;
    if (cat.variants && cat.variants.length > 0) {
      variant = variantId ? getVariant(cat, variantId) : cat.variants[0];
    }

    var wPx = cat.realW * appState.scale;
    var hPx = cat.realH * appState.scale;

    // Dùng thuộc tính từ variant nếu có, fallback về catalog
    var color3D    = variant ? variant.color3D    : cat.color3D;
    var modelUrl   = variant ? variant.modelUrl   : (cat.modelUrl   || null);
    var modelScale = variant ? variant.modelScale : (cat.modelScale || 1.0);
    var modelOffsetY = variant ? variant.modelOffsetY : (cat.modelOffsetY || 0);

    var item = {
      uid: genId(),
      catalogId: cat.id,
      variantId: variant ? variant.id : null,
      variantLabel: variant ? variant.label : null,
      icon: cat.icon,
      label: cat.label,
      x: canvasX - wPx / 2,
      y: canvasY - hPx / 2,
      w: wPx,
      h: hPx,
      rotation: 0,
      realW: cat.realW,
      realH: cat.realH,
      realH3D: cat.realH3D,
      color3D: color3D,
      modelUrl: modelUrl,
      modelScale: modelScale,
      modelOffsetY: modelOffsetY,
      modelRotationX: variant ? (variant.modelRotationX || 0) : 0,
      modelRotationY: variant ? (variant.modelRotationY || 0) : 0,
      modelRotationZ: variant ? (variant.modelRotationZ || 0) : 0
    };

    appState.furniture.push(item);
    appState.selectedFurnitureUid = item.uid;
    notifyStateChanged('furniture-placed');
    if (typeof updateSelectedPanel === 'function') updateSelectedPanel();
    roomDraw.redraw();
  }

  /* ── Hit test ───────────────────────────────── */

  function hitTest(item, px, py) {
    // Translate to item local space, then check bounds
    var cx = item.x + item.w / 2;
    var cy = item.y + item.h / 2;
    var angle = -item.rotation * Math.PI / 180;
    var cos = Math.cos(angle), sin = Math.sin(angle);
    var dx = px - cx, dy = py - cy;
    var lx = dx * cos - dy * sin;
    var ly = dx * sin + dy * cos;
    return Math.abs(lx) <= item.w / 2 && Math.abs(ly) <= item.h / 2;
  }

  function findFurnitureAt(px, py) {
    // Search in reverse so topmost item is selected first
    for (var i = appState.furniture.length - 1; i >= 0; i--) {
      if (hitTest(appState.furniture[i], px, py)) return i;
    }
    return -1;
  }

  /* ── Draw all furniture ─────────────────────── */

  function drawFurniture2D(c, canvasEl) {
    if (!c) return;
    appState.furniture.forEach(function(item) {
      drawItem(c, item, item.uid === appState.selectedFurnitureUid);
    });
  }

  function drawItem(c, item, selected) {
    var cx = item.x + item.w / 2;
    var cy = item.y + item.h / 2;
    var angle = item.rotation * Math.PI / 180;

    c.save();
    c.translate(cx, cy);
    c.rotate(angle);

    // Background rect
    c.fillStyle = selected ? 'rgba(233,69,96,0.25)' : 'rgba(255,255,255,0.08)';
    c.strokeStyle = selected ? '#e94560' : 'rgba(255,255,255,0.3)';
    c.lineWidth = selected ? 2 : 1;
    c.beginPath();
    c.roundRect(-item.w / 2, -item.h / 2, item.w, item.h, 4);
    c.fill();
    c.stroke();

    // Icon (emoji)
    var fontSize = Math.min(item.w, item.h) * 0.55;
    fontSize = Math.max(10, Math.min(fontSize, 28));
    c.font = fontSize + 'px serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(item.icon, 0, 0);

    // Label below icon
    c.font = '9px Segoe UI, sans-serif';
    c.fillStyle = selected ? '#ff7a94' : 'rgba(255,255,255,0.6)';
    c.fillText(item.label, 0, item.h / 2 - 8);

    // Selection handle (rotation arrow)
    if (selected) {
      c.fillStyle = '#e94560';
      c.beginPath();
      c.arc(0, -item.h / 2 - 8, 5, 0, Math.PI * 2);
      c.fill();
    }

    c.restore();
  }

  /* ── Mouse events ───────────────────────────── */

  function getCanvasPos(e) {
    var rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function onMouseDown(e) {
    if (e.button !== 0) return;
    if (appState.tool !== 'select') return;
    var pos = getCanvasPos(e);
    var idx = findFurnitureAt(pos.x, pos.y);

    if (idx >= 0) {
      var item = appState.furniture[idx];
      appState.selectedFurnitureUid = item.uid;
      dragging = {
        uid: item.uid,
        offsetX: pos.x - item.x,
        offsetY: pos.y - item.y
      };
      mouseDown = true;
      notifyStateChanged('furniture-select');
      if (typeof updateSelectedPanel === 'function') updateSelectedPanel();
      e.stopPropagation();
    } else {
      // Deselect
      appState.selectedFurnitureUid = null;
      if (typeof updateSelectedPanel === 'function') updateSelectedPanel();
      notifyStateChanged('furniture-deselect');
    }
    roomDraw.redraw();
  }

  function onMouseMove(e) {
    if (!dragging || !mouseDown) return;
    if (appState.tool !== 'select') return;
    var pos = getCanvasPos(e);
    var item = appState.furniture.find(function(f) { return f.uid === dragging.uid; });
    if (!item) return;
    item.x = pos.x - dragging.offsetX;
    item.y = pos.y - dragging.offsetY;
    // Snap position to grid
    item.x = Math.round(item.x / 10) * 10;
    item.y = Math.round(item.y / 10) * 10;
    roomDraw.redraw();
  }

  function onMouseUp(e) {
    if (dragging) {
      dragging = null;
      notifyStateChanged('furniture-moved');
    }
    mouseDown = false;
  }

  function onRightClick(e) {
    if (appState.tool !== 'select') return;
    var pos = getCanvasPos(e);
    var idx = findFurnitureAt(pos.x, pos.y);
    if (idx >= 0) {
      e.preventDefault();
      var item = appState.furniture[idx];
      appState.selectedFurnitureUid = item.uid;
      item.rotation = (item.rotation + 90) % 360;
      notifyStateChanged('furniture-rotate');
      if (typeof updateSelectedPanel === 'function') updateSelectedPanel();
      roomDraw.redraw();
    }
  }

  /* ── Init ───────────────────────────────────── */

  window.addEventListener('DOMContentLoaded', function() {
    canvas = document.getElementById('canvas-2d');
    if (!canvas) return;
    ctx = canvas.getContext('2d');

    canvas.addEventListener('mousedown', onMouseDown);
    canvas.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    canvas.addEventListener('contextmenu', onRightClick);
  });

  return {
    drawFurniture2D: drawFurniture2D,
    placeFurnitureFromCatalog: placeFurnitureFromCatalog
  };
})();

// Expose globally so room-draw.js can call them
var drawFurniture2D = furniture2D.drawFurniture2D;
var placeFurnitureFromCatalog = furniture2D.placeFurnitureFromCatalog;
