/**
 * ui.js — Sidebar catalog rendering + toolbar + variant picker
 */

/* ── Variant picker state ───────────────────── */
var _pickerCatalogItem = null;  // item đang được chọn variant

/* ── Render catalog ─────────────────────────── */

function renderCatalog() {
  var container = document.getElementById('furniture-catalog');
  if (!container) return;

  var items = getCatalogByRoom(appState.roomType);
  container.innerHTML = '';

  items.forEach(function(item) {
    var el = document.createElement('div');
    el.className = 'catalog-item';
    el.dataset.catalogId = item.id;

    var variantCount = item.variants ? item.variants.length : 0;
    var defaultVariant = item.variants ? item.variants[0] : null;

    el.innerHTML =
      (variantCount > 1 ? '<span class="variant-badge">' + variantCount + ' mẫu</span>' : '') +
      '<span class="item-icon">' + item.icon + '</span>' +
      '<span class="item-label">' + item.label + '</span>' +
      '<span class="item-size">' + item.realW + 'x' + item.realH + 'm</span>';

    // Click → mở variant picker
    el.addEventListener('click', function(e) {
      if (variantCount <= 1) {
        // Chỉ 1 variant → không cần picker, chỉ highlight
        closeVariantPicker();
        return;
      }
      e.stopPropagation();
      openVariantPicker(item, el);
    });

    // Drag bắt đầu từ catalog item (dùng variant đang chọn hoặc default)
    el.draggable = true;
    el.addEventListener('dragstart', function(e) {
      var variant = (_pickerCatalogItem && _pickerCatalogItem.id === item.id)
        ? getActiveVariant(item)
        : (defaultVariant || { id: item.id });
      startDragWithVariant(e, item, variant);
    });

    container.appendChild(el);
  });
}

/* ── Variant Picker ─────────────────────────── */

function openVariantPicker(catalogItem, anchorEl) {
  _pickerCatalogItem = catalogItem;

  var picker = document.getElementById('variant-picker');
  var list   = document.getElementById('variant-list');
  var title  = document.getElementById('variant-picker-title');
  if (!picker || !list) return;

  title.textContent = catalogItem.icon + ' ' + catalogItem.label + ' — Chọn mẫu';
  list.innerHTML = '';

  catalogItem.variants.forEach(function(variant, idx) {
    var opt = document.createElement('div');
    opt.className = 'variant-option' + (idx === 0 ? ' selected' : '');
    opt.dataset.variantId = variant.id;
    opt.draggable = true;

    var hasModel = !!variant.modelUrl;
    opt.innerHTML =
      '<span class="variant-thumb">' + variant.thumbnail + '</span>' +
      '<div class="variant-info">' +
        '<div class="variant-name">' + variant.label + '</div>' +
        '<div class="variant-model-tag ' + (hasModel ? 'has-model' : 'no-model') + '">' +
          (hasModel ? '✓ Có model 3D' : '○ Hình hộp') +
        '</div>' +
      '</div>';

    // Click để đánh dấu selected (không đóng picker)
    opt.addEventListener('click', function(e) {
      e.stopPropagation();
      list.querySelectorAll('.variant-option').forEach(function(o) { o.classList.remove('selected'); });
      opt.classList.add('selected');
      // Update catalog item drag sẽ dùng variant này
    });

    // Drag từ variant option
    opt.addEventListener('dragstart', function(e) {
      startDragWithVariant(e, catalogItem, variant);
      closeVariantPicker();
    });

    list.appendChild(opt);
  });

  // Định vị picker cạnh anchor
  picker.classList.add('visible');
  positionPicker(picker, anchorEl);
}

function closeVariantPicker() {
  var picker = document.getElementById('variant-picker');
  if (picker) picker.classList.remove('visible');
  _pickerCatalogItem = null;
}

function positionPicker(picker, anchorEl) {
  var rect = anchorEl.getBoundingClientRect();
  var sidebar = document.getElementById('sidebar');
  var sidebarW = sidebar ? sidebar.offsetWidth : 260;

  picker.style.left = (sidebarW + 8) + 'px';
  picker.style.top  = Math.min(rect.top, window.innerHeight - 300) + 'px';
}

function getActiveVariant(catalogItem) {
  var picker = document.getElementById('variant-list');
  if (!picker) return catalogItem.variants[0];
  var selected = picker.querySelector('.variant-option.selected');
  if (!selected) return catalogItem.variants[0];
  return getVariant(catalogItem, selected.dataset.variantId);
}

/* ── Drag helper ────────────────────────────── */

function startDragWithVariant(e, catalogItem, variant) {
  // Encode cả catalogId + variantId vào dataTransfer
  var data = JSON.stringify({ catalogId: catalogItem.id, variantId: variant.id });
  e.dataTransfer.setData('furnitureDrop', data);
  e.dataTransfer.effectAllowed = 'copy';

  var ghost = document.createElement('div');
  ghost.className = 'drag-ghost';
  ghost.textContent = variant.thumbnail || catalogItem.icon;
  document.body.appendChild(ghost);
  e.dataTransfer.setDragImage(ghost, 20, 20);
  setTimeout(function() { document.body.removeChild(ghost); }, 0);
}

/* ── Toolbar ────────────────────────────────── */

function initToolbar() {
  document.querySelectorAll('.tool-btn[data-tool]').forEach(function(btn) {
    btn.addEventListener('click', function() {
      setActiveTool(this.dataset.tool);
    });
  });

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

  var btnRotate = document.getElementById('btn-rotate-selected');
  if (btnRotate) btnRotate.addEventListener('click', rotateSelectedFurniture);

  var btnDelete = document.getElementById('btn-delete-selected');
  if (btnDelete) btnDelete.addEventListener('click', deleteSelectedFurniture);

  // Đóng picker khi click ra ngoài
  document.addEventListener('click', function(e) {
    var picker = document.getElementById('variant-picker');
    if (picker && !picker.contains(e.target) && !e.target.closest('.catalog-item')) {
      closeVariantPicker();
    }
  });
}

function setActiveTool(tool) {
  appState.tool = tool;
  document.body.setAttribute('data-tool', tool);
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

      document.querySelectorAll('.room-tab').forEach(function(t) { t.classList.remove('active'); });
      this.classList.add('active');
      closeVariantPicker();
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

  if (!appState.selectedFurnitureUid) { panel.style.display = 'none'; return; }

  var item = appState.furniture.find(function(f) { return f.uid === appState.selectedFurnitureUid; });
  if (!item) { panel.style.display = 'none'; return; }

  labelEl.textContent = item.icon + ' ' + item.label + (item.variantLabel ? ' · ' + item.variantLabel : '');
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
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    switch (e.key.toLowerCase()) {
      case 'w': setActiveTool('draw'); break;
      case 's': setActiveTool('select'); break;
      case 'd': setActiveTool('delete'); break;
      case 'r': rotateSelectedFurniture(); notifyStateChanged('furniture-rotate'); break;
      case 'delete': case 'backspace': deleteSelectedFurniture(); break;
      case 'escape':
        closeVariantPicker();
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

  window.addEventListener('state-changed', function(e) {
    if (e.detail === 'room-change' || e.detail === 'room-loaded') renderCatalog();
    updateSelectedPanel();
  });
});
