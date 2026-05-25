/**
 * main.js — App initialization & global state
 *
 * Global state object `appState` is the single source of truth.
 * All modules read from and write to appState.
 * Modules communicate via custom DOM events on `window`.
 */

var appState = {
  walls: [],          // Wall objects
  furniture: [],      // FurnitureItem objects
  roomType: 'living', // current room type
  mode: '2d',         // '2d' | '3d'
  tool: 'draw',       // 'draw' | 'select' | 'delete' | 'door' | 'window'
  scale: 100,         // pixels per meter
  wallHeight: 2.7,    // meters
  selectedFurnitureUid: null,
  isDrawing: false,   // currently drawing a wall?
  drawStart: null,    // {x, y} start point of current wall being drawn
  roomClosed: false,  // has the polygon been closed?
};

/**
 * Generate a short unique id
 */
function genId() {
  return Math.random().toString(36).substr(2, 9);
}

/**
 * Notify all listeners that state has changed.
 * Pass a detail string describing what changed.
 */
function notifyStateChanged(detail) {
  window.dispatchEvent(new CustomEvent('state-changed', { detail: detail || 'update' }));
}

/**
 * Reset room state (walls, furniture, drawing flags)
 * Called when switching room type.
 */
function resetRoom() {
  appState.walls = [];
  appState.furniture = [];
  appState.selectedFurnitureUid = null;
  appState.isDrawing = false;
  appState.drawStart = null;
  appState.roomClosed = false;
  notifyStateChanged('reset');
}

/**
 * Switch room type
 */
function switchRoomType(roomType) {
  appState.roomType = roomType;
  // Switch back to 2D when changing rooms
  if (appState.mode === '3d') {
    switchTo2D();
  }
  resetRoom();
  document.body.setAttribute('data-room', roomType);
  notifyStateChanged('room-change');
}

/**
 * Switch to 3D view
 */
function switchTo3D() {
  appState.mode = '3d';
  var v2d = document.getElementById('view-2d');
  var v3d = document.getElementById('view-3d');
  if (v2d) v2d.style.display = 'none';
  if (v3d) v3d.style.display = 'block';
  var btn = document.getElementById('btn-toggle-view');
  if (btn) {
    btn.textContent = '🗺️ Về 2D';
    btn.classList.add('active-3d');
  }
  notifyStateChanged('switch-3d');
}

/**
 * Switch to 2D view
 */
function switchTo2D() {
  appState.mode = '2d';
  var v2d = document.getElementById('view-2d');
  var v3d = document.getElementById('view-3d');
  if (v2d) v2d.style.display = 'block';
  if (v3d) v3d.style.display = 'none';
  var btn = document.getElementById('btn-toggle-view');
  if (btn) {
    btn.textContent = '🎲 Tạo 3D';
    btn.classList.remove('active-3d');
  }
  notifyStateChanged('switch-2d');
}

/**
 * Calculate room area using the Shoelace formula.
 * Uses unique wall endpoints to form a polygon.
 * Returns area in square meters, or 0 if not a valid closed polygon.
 */
function calcRoomArea() {
  if (appState.walls.length < 3) return 0;
  // Extract polygon vertices from walls (ordered by connection)
  var polygon = buildPolygonFromWalls(appState.walls);
  if (polygon.length < 3) return 0;
  // Shoelace
  var area = 0;
  var n = polygon.length;
  for (var i = 0; i < n; i++) {
    var j = (i + 1) % n;
    area += (polygon[i].x / appState.scale) * (polygon[j].y / appState.scale);
    area -= (polygon[j].x / appState.scale) * (polygon[i].y / appState.scale);
  }
  return Math.abs(area / 2);
}

/**
 * Build an ordered polygon from walls array.
 * Returns array of {x, y} in order.
 */
function buildPolygonFromWalls(walls) {
  if (!walls || walls.length === 0) return [];
  var pts = [];
  for (var i = 0; i < walls.length; i++) {
    pts.push({ x: walls[i].x1, y: walls[i].y1 });
  }
  return pts;
}

/**
 * App entry point
 */
window.addEventListener('DOMContentLoaded', function() {
  // Set initial body attributes
  document.body.setAttribute('data-room', appState.roomType);
  document.body.setAttribute('data-tool', appState.tool);

  // Wall height input
  var heightInput = document.getElementById('wall-height-input');
  if (heightInput) {
    heightInput.value = appState.wallHeight;
    heightInput.addEventListener('change', function() {
      var v = parseFloat(this.value);
      if (!isNaN(v) && v >= 2.0 && v <= 5.0) {
        appState.wallHeight = v;
        notifyStateChanged('wall-height');
      }
    });
  }

  // Toggle 2D/3D
  var btnToggle = document.getElementById('btn-toggle-view');
  if (btnToggle) {
    btnToggle.addEventListener('click', function() {
      if (appState.mode === '2d') {
        if (appState.walls.length < 3) {
          alert('Hãy vẽ ít nhất 3 tường trước khi tạo 3D.\n(Tip: Double-click để đóng phòng)');
          return;
        }
        switchTo3D();
      } else {
        switchTo2D();
      }
    });
  }

  // Area update listener
  window.addEventListener('state-changed', function() {
    var area = calcRoomArea();
    var el = document.getElementById('area-display');
    if (el) {
      el.textContent = area > 0 ? ('Diện tích: ' + area.toFixed(1) + ' m²') : 'Diện tích: —';
    }
    var wc = document.getElementById('wall-count-display');
    if (wc) {
      wc.textContent = appState.walls.length > 0 ? (appState.walls.length + ' tường') : '';
    }
  });
});
