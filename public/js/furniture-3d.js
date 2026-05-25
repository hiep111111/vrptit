/**
 * furniture-3d.js — Render furniture items as 3D meshes in Three.js scene
 *
 * Ưu tiên dùng GLTF model (item.modelUrl).
 * Nếu chưa có model hoặc load lỗi → fallback BoxGeometry.
 *
 * Cần GLTFLoader được load trước script này trong index.html.
 */

/* ── GLTF Loader singleton ──────────────────── */

var _gltfLoader = null;
var _modelCache = {}; // cache theo URL để tránh load lại cùng 1 file

function getGLTFLoader() {
  if (_gltfLoader) return _gltfLoader;
  if (typeof THREE === 'undefined' || !THREE.GLTFLoader) return null;
  _gltfLoader = new THREE.GLTFLoader();
  return _gltfLoader;
}

/* ── Entry point ────────────────────────────── */

function buildFurniture3D(scene) {
  if (!scene || typeof THREE === 'undefined') return;
  if (appState.furniture.length === 0) return;

  var scale = appState.scale;
  appState.furniture.forEach(function(item) {
    placeFurnitureMesh(scene, item, scale);
  });
}

/* ── Place one furniture item ───────────────── */

function placeFurnitureMesh(scene, item, scale) {
  var cxPx = item.x + item.w / 2;
  var cyPx = item.y + item.h / 2;
  var x3D  = cxPx / scale;
  var z3D  = cyPx / scale;
  var rotY = -item.rotation * Math.PI / 180;

  // Ưu tiên: item.modelUrl (đã lưu variant cụ thể) → catalog default → null
  var modelUrl   = item.modelUrl   != null ? item.modelUrl   : null;
  var modelScale = item.modelScale != null ? item.modelScale : 1.0;
  var offsetY    = item.modelOffsetY != null ? item.modelOffsetY : 0;

  var loader = getGLTFLoader();

  if (modelUrl && loader) {
    loadGLTFModel(scene, modelUrl, {
      x3D: x3D, z3D: z3D, rotY: rotY,
      modelScale: modelScale, modelOffsetY: offsetY,
      modelRotationX: item.modelRotationX || 0,
      modelRotationY: item.modelRotationY || 0,
      modelRotationZ: item.modelRotationZ || 0,
      item: item
    });
  } else {
    placeBoxMesh(scene, item, x3D, z3D, rotY);
  }
}

/* ── Load GLTF with cache ───────────────────── */

function loadGLTFModel(scene, url, opts) {
  // Hiện placeholder box ngay lập tức trong khi model đang load
  var placeholder = makePlaceholderBox(opts.item, opts.x3D, opts.z3D, opts.rotY);
  scene.add(placeholder);

  // Nếu đã cache → dùng ngay
  if (_modelCache[url]) {
    var cached = _modelCache[url].clone();
    var cachedPivot = applyModelTransform(cached, opts);
    scene.add(cachedPivot);
    scene.remove(placeholder);
    return;
  }

  var loader = getGLTFLoader();
  loader.load(
    url,
    function onLoad(gltf) {
      var model = gltf.scene;

      // Tính bounding box để auto-scale model về đúng kích thước thực
      autoScaleModel(model, opts.item, opts.modelScale);

      // Cache model trước khi transform (ở trạng thái đã scale, chưa dịch chuyển)
      _modelCache[url] = model.clone();

      var pivot = applyModelTransform(model, opts);
      scene.add(pivot);
      scene.remove(placeholder);
    },
    function onProgress(xhr) {
      // optional: progress indicator
    },
    function onError(err) {
      // Model load thất bại → giữ placeholder box
      console.warn('GLTF load failed for ' + url + ':', err.message || err);
    }
  );
}

/* ── Auto-scale model → fit realW × realH × realH3D ── */

function autoScaleModel(model, item, userScale) {
  // Enable shadows trên tất cả mesh con
  model.traverse(function(child) {
    if (child.isMesh) {
      child.castShadow    = true;
      child.receiveShadow = true;
    }
  });

  // Tính bounding box hiện tại của model
  var box = new THREE.Box3().setFromObject(model);
  var size = new THREE.Vector3();
  box.getSize(size);

  if (size.x === 0 || size.y === 0 || size.z === 0) return;

  // Scale để khớp kích thước thực (realW, realH3D, realH)
  var sX = item.realW   / size.x;
  var sY = item.realH3D / size.y;
  var sZ = item.realH   / size.z;

  // Dùng scale nhỏ nhất để giữ tỉ lệ, nhân thêm userScale
  var s = Math.min(sX, sY, sZ) * userScale;
  model.scale.set(s, s, s);
}

/* ── Apply position / rotation sau khi scale ── */
/*
 * Dùng pivot Group để xoay đúng:
 *   1. Center model về gốc tọa độ (0,0,0), đáy sát Y=0
 *   2. Pivot group đặt tại (x3D, 0, z3D) và xoay rotation.y
 *   → model luôn xoay quanh tâm chính xác dù pivot ở đâu
 */
function applyModelTransform(model, opts) {
  // Bước 0: Pre-rotate model theo trục riêng từ catalog (độ → radian)
  // Dùng để chỉnh orientation của model GLTF (đứng/nằm/nghiêng)
  // Riêng biệt với rotation do người dùng xoay (opts.rotY)
  model.rotation.x = (opts.modelRotationX || 0) * Math.PI / 180;
  model.rotation.y = (opts.modelRotationY || 0) * Math.PI / 180;
  model.rotation.z = (opts.modelRotationZ || 0) * Math.PI / 180;
  model.updateMatrixWorld(true); // cập nhật để bounding box tính đúng sau rotate

  // Bước 1: tính bounding box SAU KHI pre-rotate để căn chính xác
  var box    = new THREE.Box3().setFromObject(model);
  var center = new THREE.Vector3();
  box.getCenter(center);

  // Dịch chuyển model về gốc — tâm X/Z = 0, đáy Y = 0
  model.position.set(
    -center.x,
    -box.min.y + (opts.modelOffsetY || 0),
    -center.z
  );

  // Bước 2: tạo pivot group tại vị trí đặt, áp rotation người dùng tại đây
  var pivot = new THREE.Group();
  pivot.position.set(opts.x3D, 0, opts.z3D);
  pivot.rotation.y = opts.rotY;
  pivot.add(model);

  return pivot;
}

/* ── Placeholder box (hiển thị khi đang load) ─ */

function makePlaceholderBox(item, x3D, z3D, rotY) {
  var color = item.color3D !== undefined ? item.color3D : 0x888888;
  var geo = new THREE.BoxGeometry(item.realW, item.realH3D, item.realH);
  var mat = new THREE.MeshLambertMaterial({
    color: color, transparent: true, opacity: 0.35
  });
  var mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x3D, item.realH3D / 2, z3D);
  mesh.rotation.y = rotY;
  mesh.userData.isPlaceholder = true;

  // Label
  var sprite = makeLabelSprite('⏳ ' + item.label);
  if (sprite) {
    sprite.position.set(0, item.realH3D / 2 + 0.25, 0);
    sprite.scale.set(1.2, 0.4, 1);
    mesh.add(sprite);
  }
  return mesh;
}

/* ── Fallback: solid BoxGeometry ────────────── */

function placeBoxMesh(scene, item, x3D, z3D, rotY) {
  var color = item.color3D !== undefined ? item.color3D : 0x888888;
  var geo  = new THREE.BoxGeometry(item.realW, item.realH3D, item.realH);
  var mat  = new THREE.MeshLambertMaterial({ color: color });
  var mesh = new THREE.Mesh(geo, mat);

  mesh.position.set(x3D, item.realH3D / 2, z3D);
  mesh.rotation.y = rotY;
  mesh.castShadow    = true;
  mesh.receiveShadow = true;
  scene.add(mesh);

  // Edge lines
  var edgesGeo = new THREE.EdgesGeometry(geo);
  var edgesMat = new THREE.LineBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.2 });
  mesh.add(new THREE.LineSegments(edgesGeo, edgesMat));

  // Label
  var sprite = makeLabelSprite(item.icon + ' ' + item.label);
  if (sprite) {
    sprite.position.set(0, item.realH3D / 2 + 0.25, 0);
    sprite.scale.set(1.2, 0.4, 1);
    mesh.add(sprite);
  }
}

/* ── Sprite label ───────────────────────────── */

function makeLabelSprite(text) {
  if (typeof THREE === 'undefined') return null;
  var c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  var ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  roundRect(ctx, 0, 0, 256, 64, 10); ctx.fill();
  ctx.font = '20px serif';
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 32);
  var tex = new THREE.CanvasTexture(c);
  var mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  return new THREE.Sprite(mat);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

/* ── Xoá cache khi switch phòng ────────────── */
window.addEventListener('state-changed', function(e) {
  if (e.detail === 'reset' || e.detail === 'room-change') {
    _modelCache = {};
  }
});
