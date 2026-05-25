/**
 * furniture-3d.js — Render furniture items as 3D meshes in Three.js scene
 *
 * Each FurnitureItem maps to a BoxGeometry colored mesh.
 * Position/rotation is derived from the 2D canvas placement.
 */

function buildFurniture3D(scene) {
  if (!scene || typeof THREE === 'undefined') return;
  if (appState.furniture.length === 0) return;

  var scale = appState.scale; // px per meter

  appState.furniture.forEach(function(item) {
    placeFurnitureMesh(scene, item, scale);
  });
}

function placeFurnitureMesh(scene, item, scale) {
  // Convert canvas pixel position to 3D world coordinates
  // item.x, item.y is top-left corner in pixels
  // Center of item in pixels:
  var cxPx = item.x + item.w / 2;
  var cyPx = item.y + item.h / 2;

  var x3D = cxPx / scale;
  var z3D = cyPx / scale;
  var y3D = item.realH3D / 2; // center height

  var color = item.color3D !== undefined ? item.color3D : 0x888888;

  // Main body
  var geo = new THREE.BoxGeometry(item.realW, item.realH3D, item.realH);
  var mat = new THREE.MeshLambertMaterial({ color: color });
  var mesh = new THREE.Mesh(geo, mat);

  mesh.position.set(x3D, y3D, z3D);
  mesh.rotation.y = -item.rotation * Math.PI / 180;
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  scene.add(mesh);

  // Edge highlight (wireframe lines for cleaner look)
  var edgesGeo = new THREE.EdgesGeometry(geo);
  var edgesMat = new THREE.LineBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.2 });
  var edges = new THREE.LineSegments(edgesGeo, edgesMat);
  mesh.add(edges);

  // Label sprite (emoji + name)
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

  var canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  var ctx = canvas.getContext('2d');

  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, 0, 0, 256, 64, 10);
  ctx.fill();

  ctx.font = '22px serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 32);

  var texture = new THREE.CanvasTexture(canvas);
  var mat = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false });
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
