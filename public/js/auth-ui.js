/**
 * auth-ui.js — Auth modal, user bar, save/load modals
 *
 * Depends on: api.js, main.js
 */

var authUI = (function() {

  /* ── Toast ──────────────────────────────────── */

  function showToast(msg, type) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.className = 'toast toast-' + (type || 'info') + ' toast-visible';
    clearTimeout(el._timer);
    el._timer = setTimeout(function() {
      el.classList.remove('toast-visible');
    }, 3000);
  }

  /* ── User bar ───────────────────────────────── */

  function updateUserBar() {
    var user = api.getUser();
    var infoEl = document.getElementById('user-info');
    var guestEl = document.getElementById('user-guest');
    var nameEl = document.getElementById('user-name-display');

    if (user) {
      if (infoEl) infoEl.style.display = 'flex';
      if (guestEl) guestEl.style.display = 'none';
      if (nameEl) nameEl.textContent = '👤 ' + user.username;
    } else {
      if (infoEl) infoEl.style.display = 'none';
      if (guestEl) guestEl.style.display = 'flex';
    }
  }

  /* ── Auth modal ─────────────────────────────── */

  function openAuthModal(startTab) {
    var overlay = document.getElementById('auth-overlay');
    if (overlay) overlay.style.display = 'flex';
    if (startTab === 'register') switchTab('register');
    else switchTab('login');
  }

  function closeAuthModal() {
    var overlay = document.getElementById('auth-overlay');
    if (overlay) overlay.style.display = 'none';
    clearErrors();
  }

  function switchTab(tab) {
    var loginForm = document.getElementById('login-form');
    var regForm   = document.getElementById('register-form');
    var tabLogin  = document.getElementById('tab-login');
    var tabReg    = document.getElementById('tab-register');

    if (tab === 'login') {
      if (loginForm) loginForm.style.display = 'block';
      if (regForm) regForm.style.display = 'none';
      if (tabLogin) tabLogin.classList.add('active');
      if (tabReg) tabReg.classList.remove('active');
    } else {
      if (loginForm) loginForm.style.display = 'none';
      if (regForm) regForm.style.display = 'block';
      if (tabLogin) tabLogin.classList.remove('active');
      if (tabReg) tabReg.classList.add('active');
    }
    clearErrors();
  }

  function clearErrors() {
    ['login-error', 'register-error', 'save-error'].forEach(function(id) {
      var el = document.getElementById(id);
      if (el) el.textContent = '';
    });
  }

  /* ── Save modal ─────────────────────────────── */

  var _editingRoomId = null; // null = create, number = update

  function openSaveModal(existingId, existingName) {
    _editingRoomId = existingId || null;
    var overlay = document.getElementById('save-overlay');
    var nameInput = document.getElementById('save-name');
    if (overlay) overlay.style.display = 'flex';
    if (nameInput) {
      nameInput.value = existingName || '';
      setTimeout(function() { nameInput.focus(); }, 50);
    }
    clearErrors();
  }

  function closeSaveModal() {
    var overlay = document.getElementById('save-overlay');
    if (overlay) overlay.style.display = 'none';
    _editingRoomId = null;
  }

  /* ── Load modal ─────────────────────────────── */

  function openLoadModal() {
    var overlay = document.getElementById('load-overlay');
    if (overlay) overlay.style.display = 'flex';
    fetchAndRenderRooms();
  }

  function closeLoadModal() {
    var overlay = document.getElementById('load-overlay');
    if (overlay) overlay.style.display = 'none';
  }

  async function fetchAndRenderRooms() {
    var listEl = document.getElementById('rooms-list');
    if (!listEl) return;
    listEl.innerHTML = '<div class="rooms-empty">Đang tải...</div>';

    var result = await api.listRooms();
    if (result.error) {
      listEl.innerHTML = '<div class="rooms-empty rooms-error">' + result.error + '</div>';
      return;
    }

    var rooms = result.data.rooms;
    if (!rooms || rooms.length === 0) {
      listEl.innerHTML = '<div class="rooms-empty">Chưa có thiết kế nào. Hãy vẽ và lưu!</div>';
      return;
    }

    listEl.innerHTML = '';
    rooms.forEach(function(room) {
      var roomLabels = { living: '🛋️ Phòng khách', bedroom: '🛏️ Phòng ngủ', kitchen: '🍳 Nhà bếp', office: '💼 Làm việc' };
      var date = new Date(room.updated_at).toLocaleDateString('vi-VN');

      var item = document.createElement('div');
      item.className = 'room-item';
      item.innerHTML = [
        '<div class="room-item-info">',
        '  <div class="room-item-name">' + escapeHtml(room.name) + '</div>',
        '  <div class="room-item-meta">' + (roomLabels[room.room_type] || room.room_type) + ' · ' + date + '</div>',
        '</div>',
        '<div class="room-item-actions">',
        '  <button class="btn-load-item" data-id="' + room.id + '">📂 Tải</button>',
        '  <button class="btn-edit-item" data-id="' + room.id + '" data-name="' + escapeHtml(room.name) + '">✏️</button>',
        '  <button class="btn-del-item danger-sm" data-id="' + room.id + '">🗑️</button>',
        '</div>'
      ].join('');

      // Load
      item.querySelector('.btn-load-item').addEventListener('click', async function() {
        var rid = Number(this.dataset.id);
        var r = await api.getRoom(rid);
        if (r.error) { showToast(r.error, 'error'); return; }
        loadRoomIntoState(r.data.room);
        closeLoadModal();
        showToast('Đã tải thiết kế "' + r.data.room.name + '"!', 'success');
      });

      // Edit (rename)
      item.querySelector('.btn-edit-item').addEventListener('click', function() {
        closeLoadModal();
        openSaveModal(Number(this.dataset.id), this.dataset.name);
      });

      // Delete
      item.querySelector('.btn-del-item').addEventListener('click', async function() {
        if (!confirm('Xóa thiết kế "' + escapeHtml(room.name) + '"?')) return;
        var r = await api.deleteRoom(Number(this.dataset.id));
        if (r.error) { showToast(r.error, 'error'); return; }
        showToast('Đã xóa!', 'success');
        fetchAndRenderRooms();
      });

      listEl.appendChild(item);
    });
  }

  /* ── Load room into app state ───────────────── */

  function loadRoomIntoState(room) {
    if (appState.mode === '3d') switchTo2D();
    appState.walls = room.walls || [];
    appState.furniture = room.furniture || [];
    appState.roomType = room.room_type || 'living';
    appState.wallHeight = room.wall_height || 2.7;
    appState.selectedFurnitureUid = null;
    appState.isDrawing = false;
    appState.drawStart = null;
    appState.roomClosed = appState.walls.length >= 3;

    // Update wall height input
    var hi = document.getElementById('wall-height-input');
    if (hi) hi.value = appState.wallHeight;

    // Update room tabs
    document.querySelectorAll('.room-tab').forEach(function(t) {
      t.classList.toggle('active', t.dataset.room === appState.roomType);
    });
    document.body.setAttribute('data-room', appState.roomType);

    notifyStateChanged('room-loaded');
    if (typeof renderCatalog === 'function') renderCatalog();
    if (typeof updateSelectedPanel === 'function') updateSelectedPanel();
  }

  /* ── Helper ─────────────────────────────────── */
  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, function(c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  /* ── Init ───────────────────────────────────── */

  window.addEventListener('DOMContentLoaded', function() {

    // Open auth on app start if not logged in, with a small delay
    setTimeout(function() {
      if (!api.getUser()) openAuthModal('login');
      updateUserBar();
    }, 300);

    /* Auth modal controls */
    var tabLoginBtn = document.getElementById('tab-login');
    var tabRegBtn   = document.getElementById('tab-register');
    if (tabLoginBtn) tabLoginBtn.addEventListener('click', function() { switchTab('login'); });
    if (tabRegBtn)   tabRegBtn.addEventListener('click', function() { switchTab('register'); });

    var gotoReg = document.getElementById('goto-register');
    var gotoLog = document.getElementById('goto-login');
    if (gotoReg) gotoReg.addEventListener('click', function(e) { e.preventDefault(); switchTab('register'); });
    if (gotoLog) gotoLog.addEventListener('click', function(e) { e.preventDefault(); switchTab('login'); });

    /* Login submit */
    var loginForm = document.getElementById('login-form');
    if (loginForm) {
      loginForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        var email = document.getElementById('login-email').value.trim();
        var pass  = document.getElementById('login-password').value;
        var errEl = document.getElementById('login-error');
        var btn   = document.getElementById('btn-login-submit');

        btn.disabled = true; btn.textContent = 'Đang đăng nhập...';
        var result = await api.login(email, pass);
        btn.disabled = false; btn.textContent = 'Đăng nhập';

        if (result.error) {
          if (errEl) errEl.textContent = result.error;
        } else {
          closeAuthModal();
          updateUserBar();
          showToast('Chào mừng ' + result.data.user.username + '! 🎉', 'success');
        }
      });
    }

    /* Register submit */
    var regForm = document.getElementById('register-form');
    if (regForm) {
      regForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        var username = document.getElementById('reg-username').value.trim();
        var email    = document.getElementById('reg-email').value.trim();
        var pass     = document.getElementById('reg-password').value;
        var errEl    = document.getElementById('register-error');
        var btn      = document.getElementById('btn-register-submit');

        btn.disabled = true; btn.textContent = 'Đang đăng ký...';
        var result = await api.register(username, email, pass);
        btn.disabled = false; btn.textContent = 'Đăng ký';

        if (result.error) {
          if (errEl) errEl.textContent = result.error;
        } else {
          closeAuthModal();
          updateUserBar();
          showToast('Đăng ký thành công! Chào ' + username + ' 🎉', 'success');
        }
      });
    }

    /* Open auth button */
    var btnOpenAuth = document.getElementById('btn-open-auth');
    if (btnOpenAuth) btnOpenAuth.addEventListener('click', function() { openAuthModal('login'); });

    /* Logout */
    var btnLogout = document.getElementById('btn-logout');
    if (btnLogout) {
      btnLogout.addEventListener('click', function() {
        if (!confirm('Đăng xuất?')) return;
        api.logout();
        updateUserBar();
        showToast('Đã đăng xuất.', 'info');
      });
    }

    /* Save button */
    var btnSave = document.getElementById('btn-save-room');
    if (btnSave) {
      btnSave.addEventListener('click', function() {
        if (!api.getUser()) { openAuthModal('login'); return; }
        if (appState.walls.length < 2) { showToast('Hãy vẽ phòng trước khi lưu!', 'error'); return; }
        openSaveModal(null, '');
      });
    }

    /* Save confirm */
    var btnSaveConfirm = document.getElementById('btn-save-confirm');
    if (btnSaveConfirm) {
      btnSaveConfirm.addEventListener('click', async function() {
        var name = document.getElementById('save-name').value.trim();
        var errEl = document.getElementById('save-error');
        if (!name) { if (errEl) errEl.textContent = 'Vui lòng nhập tên thiết kế.'; return; }

        this.disabled = true; this.textContent = 'Đang lưu...';

        var result;
        if (_editingRoomId) {
          result = await api.updateRoom(
            _editingRoomId, name, appState.roomType,
            appState.walls, appState.furniture, appState.wallHeight
          );
        } else {
          result = await api.createRoom(
            name, appState.roomType,
            appState.walls, appState.furniture, appState.wallHeight
          );
        }

        this.disabled = false; this.textContent = '💾 Lưu';

        if (result.error) {
          if (errEl) errEl.textContent = result.error;
        } else {
          closeSaveModal();
          showToast('Đã lưu "' + name + '"! ✅', 'success');
        }
      });
    }

    /* Save cancel */
    var btnSaveCancel = document.getElementById('btn-save-cancel');
    if (btnSaveCancel) btnSaveCancel.addEventListener('click', closeSaveModal);

    /* Load button */
    var btnLoad = document.getElementById('btn-load-rooms');
    if (btnLoad) {
      btnLoad.addEventListener('click', function() {
        if (!api.getUser()) { openAuthModal('login'); return; }
        openLoadModal();
      });
    }

    /* Load close */
    var btnLoadClose = document.getElementById('btn-load-close');
    if (btnLoadClose) btnLoadClose.addEventListener('click', closeLoadModal);

    /* Close modal on overlay click */
    ['save-overlay', 'load-overlay'].forEach(function(id) {
      var el = document.getElementById(id);
      if (el) el.addEventListener('click', function(e) {
        if (e.target === el) {
          if (id === 'save-overlay') closeSaveModal();
          if (id === 'load-overlay') closeLoadModal();
        }
      });
    });

    /* auth-overlay: close by clicking outside the modal */
    var authOverlay = document.getElementById('auth-overlay');
    if (authOverlay) {
      authOverlay.addEventListener('click', function(e) {
        if (e.target === authOverlay && api.getUser()) closeAuthModal();
      });
    }
  });

  return { showToast, updateUserBar, openAuthModal, openSaveModal, openLoadModal };
})();
