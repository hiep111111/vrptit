/**
 * ui.js — Sidebar catalog rendering + toolbar + action buttons
 */

/* ── Render catalog ─────────────────────────── */

function renderCatalog() {
  var container = document.getElementById('furniture-catalog');
  if (!container) return;

  var items = getCatalogByRoom(appState.roomType);
  container.innerHTML = '';

  items.forEach(function(item) {
    var el = document.createElement('div');
    el.className = 'catalog-item';
    el.draggable = true;
    el.dataset.catalogId = item.id;

    el.innerHTML =
      '<span class="item-icon">' + item.icon + '</span>' +
      '<span class="item-label">' + item.label + '</span>' +
      '<span class="item-size">' + item.realW + 'x' + item.realH + 'm</span>';

    // HTML5 drag start
    el.addEventListener('dragstart', function(e) {
      e.dataTransfer.setData('catalogId', item.id);
      e.dataTransfer.effectAllowed = 'copy';
      // Ghost
      var ghost = document.createElement('div');
      ghost.className = 'drag-ghost';
      ghost.textContent = item.icon;
      document.body.appendChild(ghost);
      e.dataTransfer.setDragImage(ghost, 20, 20);
      setTimeout(function() { document.body.removeChild(ghost); }, 0);
    });

    container.appendChild(el);
  });
}

/* ── Toolbar ────────────────────────────────── */

function initToolbar() {
  // Tool buttons
  document.querySelectorAll('.tool-btn[data-tool]').forEach(function(btn) {
    btn.addEventListener('click', function() {
      setActiveTool(this.dataset.tool);
    });
  });

  // Clear furniture
  var btnClearFurniture = document.getElementById('btn-clear-furniture');
  if (btnClearFurniture) {
    btnClearFurniture.addEventListener('click', function() {
      if (appState.furniture.length === 0) return;
      if (confirm('Xóa tất cả nội thất?')) {
        appState.furniture = [];
        appState.selectedFurnitureUid = null;
        notifyStateChanged('clear-furniture');
        updateSelectedPanel();
      }
    });
  }

  // Clear all
  var btnClearAll = document.getElementById('btn-clear-all');
  if (btnClearAll) {
    btnClearAll.addEventListener('click', function() {
      if (confirm('Xóa tất cả tường và nội thất?')) {
        if (appState.mode === '3d') switchTo2D();
        resetRoom();
        updateSelectedPanel();
      }
    });
  }

  // Selected panel buttons
  var btnRotate = document.getElementById('btn-rotate-selected');
  if (btnRotate) {
    btnRotate.addEventListener('click', function() {
      rotateSelectedFurniture();
    });
  }

  var btnDelete = document.getElementById('btn-delete-selected');
  if (btnDelete) {
    btnDelete.addEventListener('click', function() {
      deleteSelectedFurniture();
    });
  }
}

function setActiveTool(tool) {
  appState.tool = tool;
  document.body.setAttribute('data-tool', tool);

  // Update button active states
  document.querySelectorAll('.tool-btn[data-tool]').forEach(function(btn) {
    btn.classList.toggle('active', btn.dataset.tool === tool);
  });
}

/* ── Room tabs ──────────────────────────────── */

function initRoomTabs() {
  document.querySelectorAll('.room-tab').forEach(function(tab) {
    tab.addEventListener('click', function() {
      var room = this.dataset.room;
      if (room === appState.roomType) return;

      if (appState.walls.length > 0 || appState.furniture.length > 0) {
        if (!confirm('Chuyển phòng sẽ xóa bản vẽ hiện tại. Tiếp tục?')) return;
      }

      // Update tab UI
      document.querySelectorAll('.room-tab').forEach(function(t) {
        t.classList.remove('active');
      });
      this.classList.add('active');

      switchRoomType(room);
      renderCatalog();
    });
  });
}

/* ── Selected furniture panel ───────────────── */

function updateSelectedPanel() {
  var panel = document.getElementById('selected-panel');
  var labelEl = document.getElementById('selected-label');
  if (!panel || !labelEl) return;

  if (!appState.selectedFurnitureUid) {
    panel.style.display = 'none';
    return;
  }

  var item = appState.furniture.find(function(f) { return f.uid === appState.selectedFurnitureUid; });
  if (!item) {
    panel.style.display = 'none';
    return;
  }

  labelEl.textContent = item.icon + ' ' + item.label;
  panel.style.display = 'flex';
}

function rotateSelectedFurniture() {
  if (!appState.selectedFurnitureUid) return;
  var item = appState.furniture.find(function(f) { return f.uid === appState.selectedFurnitureUid; });
  if (!item) return;
  item.rotation = (item.rotation + 90) % 360;
  notifyStateChanged('furniture-rotate');
}

function deleteSelectedFurniture() {
  if (!appState.selectedFurnitureUid) return;
  appState.furniture = appState.furniture.filter(function(f) { return f.uid !== appState.selectedFurnitureUid; });
  appState.selectedFurnitureUid = null;
  notifyStateChanged('furniture-delete');
  updateSelectedPanel();
}

/* ── Keyboard shortcuts ─────────────────────── */

function initKeyboard() {
  window.addEventListener('keydown', function(e) {
    // Only when not in an input
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

    switch (e.key.toLowerCase()) {
      case 'w': setActiveTool('draw'); break;
      case 's': setActiveTool('select'); break;
      case 'd': setActiveTool('delete'); break;
      case 'r':
        rotateSelectedFurniture();
        notifyStateChanged('furniture-rotate');
        break;
      case 'delete':
      case 'backspace':
        deleteSelectedFurniture();
        break;
      case 'escape':
        // Cancel current wall drawing
        appState.isDrawing = false;
        appState.drawStart = null;
        notifyStateChanged('cancel-draw');
        break;
    }
  });
}

/* ── Init ───────────────────────────────────── */

window.addEventListener('DOMContentLoaded', function() {
  renderCatalog();
  initToolbar();
  initRoomTabs();
  initKeyboard();

  // Re-render catalog when room changes
  window.addEventListener('state-changed', function(e) {
    if (e.detail === 'room-change') {
      renderCatalog();
    }
    updateSelectedPanel();
  });
});
