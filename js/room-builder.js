/**
 * room-builder.js — Convert 2D walls[] into Three.js 3D geometry
 *
 * Algorithm:
 *   1. Scale pixel coordinates → meters using appState.scale
 *   2. Build floor (PlaneGeometry from bounding box)
 *   3. Build walls (BoxGeometry per segment, with door/window gaps)
 *   4. Build ceiling (semi-transparent)
 */

function buildRoom3D(scene) {
  if (!scene || typeof THREE === 'undefined') return;
  if (appState.walls.length < 2) return;

  var scale = appState.scale; // px per meter
  var wallH = appState.wallHeight;
  var wallThickness = 0.15;

  // Materials
  var wallMat = new THREE.MeshLambertMaterial({ color: 0xf0ebe3, side: THREE.DoubleSide });
  var floorMat = new THREE.MeshLambertMaterial({ color: 0xc8a96e });
  var ceilMat  = new THREE.MeshLambertMaterial({ color: 0xf5f5f0, transparent: true, opacity: 0.25, side: THREE.DoubleSide });
  var doorMat  = new THREE.MeshLambertMaterial({ color: 0x4fc3f7, transparent: true, opacity: 0.3 });
  var winMat   = new THREE.MeshLambertMaterial({ color: 0xa5d6a7, transparent: true, opacity: 0.3 });

  // Compute bounding box to center the scene
  var minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
  appState.walls.forEach(function(w) {
    minX = Math.min(minX, w.x1 / scale, w.x2 / scale);
    maxX = Math.max(maxX, w.x1 / scale, w.x2 / scale);
    minZ = Math.min(minZ, w.y1 / scale, w.y2 / scale);
    maxZ = Math.max(maxZ, w.y1 / scale, w.y2 / scale);
  });

  var cx = (minX + maxX) / 2;
  var cz = (minZ + maxZ) / 2;
  var roomW = maxX - minX;
  var roomD = maxZ - minZ;

  // Position camera
  sceneManager.positionCameraForRoom(cx, cz, Math.max(roomW, roomD));

  /* ── Floor ──────────────────────────────────── */
  var floorGeo = new THREE.PlaneGeometry(roomW + 0.3, roomD + 0.3);
  var floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(cx, 0, cz);
  floor.receiveShadow = true;
  scene.add(floor);

  // Floor grid lines
  addFloorGrid(scene, cx, cz, roomW, roomD);

  /* ── Ceiling ────────────────────────────────── */
  var ceilGeo = new THREE.PlaneGeometry(roomW + 0.3, roomD + 0.3);
  var ceil = new THREE.Mesh(ceilGeo, ceilMat);
  ceil.rotation.x = Math.PI / 2;
  ceil.position.set(cx, wallH, cz);
  scene.add(ceil);

  /* ── Walls ──────────────────────────────────── */
  appState.walls.forEach(function(w) {
    buildWall3D(scene, w, scale, wallH, wallThickness, wallMat, doorMat, winMat);
  });
}

/* ── Build a single wall ────────────────────── */

function buildWall3D(scene, wall, scale, wallH, thickness, wallMat, doorMat, winMat) {
  var x1 = wall.x1 / scale, z1 = wall.y1 / scale;
  var x2 = wall.x2 / scale, z2 = wall.y2 / scale;

  var length = Math.hypot(x2 - x1, z2 - z1);
  if (length < 0.05) return;

  var angle = Math.atan2(z2 - z1, x2 - x1);
  var cx = (x1 + x2) / 2;
  var cz = (z1 + z2) / 2;

  var allOpenings = [];
  if (wall.doors) wall.doors.forEach(function(d) { allOpenings.push(d); });
  if (wall.windows) wall.windows.forEach(function(w) { allOpenings.push(w); });

  if (allOpenings.length === 0) {
    // Simple solid wall
    var geo = new THREE.BoxGeometry(length, wallH, thickness);
    var mesh = new THREE.Mesh(geo, wallMat);
    mesh.position.set(cx, wallH / 2, cz);
    mesh.rotation.y = -angle;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
  } else {
    // Wall with openings — build as segments
    buildWallWithOpenings(scene, wall, x1, z1, x2, z2, length, angle, cx, cz, wallH, thickness, wallMat, doorMat, winMat);
  }
}

function buildWallWithOpenings(scene, wall, x1, z1, x2, z2, length, angle, cx, cz, wallH, thickness, wallMat, doorMat, winMat) {
  // Sort openings by offset
  var openings = [];
  if (wall.doors) wall.doors.forEach(function(d) { openings.push(d); });
  if (wall.windows) wall.windows.forEach(function(w) { openings.push(w); });
  openings.sort(function(a, b) { return a.offset - b.offset; });

  var scale = appState.scale;

  // Build segments between openings
  // Each opening occupies [offset - halfW/length, offset + halfW/length] along the wall
  var segments = []; // {start, end, type: 'solid'|'door'|'window'}
  var prev = 0;

  openings.forEach(function(op) {
    var openingHalfW = (op.width * scale / scale) / 2; // meters
    var opHalfRatio = openingHalfW / length;
    var opStart = Math.max(0, op.offset - opHalfRatio);
    var opEnd   = Math.min(1, op.offset + opHalfRatio);

    if (opStart > prev + 0.01) {
      segments.push({ start: prev, end: opStart, type: 'solid', opType: null });
    }
    segments.push({ start: opStart, end: opEnd, type: 'opening', opType: op.type });
    prev = opEnd;
  });

  if (prev < 0.99) {
    segments.push({ start: prev, end: 1, type: 'solid', opType: null });
  }

  // Direction vector along wall
  var nx = (x2 - x1) / length;
  var nz = (z2 - z1) / length;

  segments.forEach(function(seg) {
    var segLen = (seg.end - seg.start) * length;
    if (segLen < 0.01) return;

    var segCx = x1 + nx * (seg.start + (seg.end - seg.start) / 2) * length;
    var segCz = z1 + nz * (seg.start + (seg.end - seg.start) / 2) * length;

    if (seg.type === 'solid') {
      var geo = new THREE.BoxGeometry(segLen, wallH, thickness);
      var mesh = new THREE.Mesh(geo, wallMat);
      mesh.position.set(segCx, wallH / 2, segCz);
      mesh.rotation.y = -angle;
      mesh.castShadow = true;
      scene.add(mesh);
    } else {
      // Opening — door: lower gap (no mesh below lintel), window: gap in middle
      var mat = seg.opType === 'door' ? doorMat : winMat;

      if (seg.opType === 'door') {
        // Door: just a lintel above the opening
        var lintelH = wallH * 0.1;
        var lintelGeo = new THREE.BoxGeometry(segLen, lintelH, thickness);
        var lintel = new THREE.Mesh(lintelGeo, wallMat);
        lintel.position.set(segCx, wallH - lintelH / 2, segCz);
        lintel.rotation.y = -angle;
        scene.add(lintel);
        // Translucent opening indicator
        var gapGeo = new THREE.BoxGeometry(segLen, wallH - lintelH, thickness * 0.1);
        var gap = new THREE.Mesh(gapGeo, mat);
        gap.position.set(segCx, (wallH - lintelH) / 2, segCz);
        gap.rotation.y = -angle;
        scene.add(gap);
      } else {
        // Window: solid bottom sill, gap in middle, solid top header
        var sillH = 0.8;
        var headerH = 0.3;
        var gapH = wallH - sillH - headerH;

        var sillGeo = new THREE.BoxGeometry(segLen, sillH, thickness);
        var sill = new THREE.Mesh(sillGeo, wallMat);
        sill.position.set(segCx, sillH / 2, segCz);
        sill.rotation.y = -angle;
        scene.add(sill);

        var headerGeo = new THREE.BoxGeometry(segLen, headerH, thickness);
        var header = new THREE.Mesh(headerGeo, wallMat);
        header.position.set(segCx, wallH - headerH / 2, segCz);
        header.rotation.y = -angle;
        scene.add(header);

        if (gapH > 0) {
          var winGeo = new THREE.BoxGeometry(segLen, gapH, thickness * 0.1);
          var winMesh = new THREE.Mesh(winGeo, mat);
          winMesh.position.set(segCx, sillH + gapH / 2, segCz);
          winMesh.rotation.y = -angle;
          scene.add(winMesh);
        }
      }
    }
  });
}

/* ── Floor grid decoration ──────────────────── */

function addFloorGrid(scene, cx, cz, roomW, roomD) {
  var gridHelper = new THREE.GridHelper(Math.max(roomW, roomD) + 2, 10, 0x444455, 0x333344);
  gridHelper.position.set(cx, 0.001, cz);
  scene.add(gridHelper);
}
