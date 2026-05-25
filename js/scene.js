/**
 * scene.js — Three.js renderer, camera, lights, and manual orbit controls
 *
 * Exposes: sceneManager object with init(), rebuild(), resize() methods
 * and the THREE scene, camera, renderer references.
 */

var sceneManager = (function() {

  var renderer, scene, camera;
  var container;
  var animFrameId;

  // Camera orbit state
  var orbit = {
    theta: Math.PI / 4,   // horizontal angle
    phi: Math.PI / 3.5,   // vertical angle (from top)
    radius: 10,
    target: { x: 0, y: 0, z: 0 },
    isDragging: false,
    lastX: 0, lastY: 0
  };

  /* ── Init renderer, scene, camera, lights ───── */

  function init() {
    container = document.getElementById('viewport-3d');
    if (!container) return;
    if (typeof THREE === 'undefined') {
      console.error('Three.js not loaded');
      return;
    }

    // Renderer
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x1a1a2e);
    resize();
    container.appendChild(renderer.domElement);

    // Scene
    scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x1a1a2e, 20, 60);

    // Camera
    var aspect = container.clientWidth / container.clientHeight;
    camera = new THREE.PerspectiveCamera(60, aspect, 0.1, 100);
    updateCameraPosition();

    // Lights
    var ambient = new THREE.AmbientLight(0xffffff, 0.5);
    scene.add(ambient);

    var dirLight = new THREE.DirectionalLight(0xfff8e7, 0.8);
    dirLight.position.set(5, 10, 5);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    scene.add(dirLight);

    var fillLight = new THREE.DirectionalLight(0xd0e8ff, 0.3);
    fillLight.position.set(-4, 6, -4);
    scene.add(fillLight);

    // Mouse controls
    initCameraControls();

    // Window resize
    window.addEventListener('resize', resize);

    // Start render loop
    animate();
  }

  /* ── Camera position ───────────────────────── */

  function updateCameraPosition() {
    if (!camera) return;
    var x = orbit.target.x + orbit.radius * Math.sin(orbit.phi) * Math.sin(orbit.theta);
    var y = orbit.target.y + orbit.radius * Math.cos(orbit.phi);
    var z = orbit.target.z + orbit.radius * Math.sin(orbit.phi) * Math.cos(orbit.theta);
    camera.position.set(x, y, z);
    camera.lookAt(orbit.target.x, orbit.target.y, orbit.target.z);
  }

  /* ── Manual orbit controls ──────────────────── */

  function initCameraControls() {
    var el = container;

    el.addEventListener('mousedown', function(e) {
      if (e.button === 0) {
        orbit.isDragging = true;
        orbit.lastX = e.clientX;
        orbit.lastY = e.clientY;
      }
    });

    window.addEventListener('mousemove', function(e) {
      if (!orbit.isDragging) return;
      var dx = e.clientX - orbit.lastX;
      var dy = e.clientY - orbit.lastY;
      orbit.lastX = e.clientX;
      orbit.lastY = e.clientY;
      orbit.theta -= dx * 0.005;
      orbit.phi   -= dy * 0.005;
      orbit.phi = Math.max(0.1, Math.min(Math.PI / 2 - 0.05, orbit.phi));
      updateCameraPosition();
    });

    window.addEventListener('mouseup', function() {
      orbit.isDragging = false;
    });

    el.addEventListener('wheel', function(e) {
      e.preventDefault();
      orbit.radius += e.deltaY * 0.01;
      orbit.radius = Math.max(2, Math.min(30, orbit.radius));
      updateCameraPosition();
    }, { passive: false });

    // Touch support
    var lastTouchDist = 0;
    el.addEventListener('touchstart', function(e) {
      if (e.touches.length === 1) {
        orbit.isDragging = true;
        orbit.lastX = e.touches[0].clientX;
        orbit.lastY = e.touches[0].clientY;
      } else if (e.touches.length === 2) {
        lastTouchDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
      }
    });
    el.addEventListener('touchmove', function(e) {
      e.preventDefault();
      if (e.touches.length === 1 && orbit.isDragging) {
        var dx = e.touches[0].clientX - orbit.lastX;
        var dy = e.touches[0].clientY - orbit.lastY;
        orbit.lastX = e.touches[0].clientX;
        orbit.lastY = e.touches[0].clientY;
        orbit.theta -= dx * 0.005;
        orbit.phi   -= dy * 0.005;
        orbit.phi = Math.max(0.1, Math.min(Math.PI / 2 - 0.05, orbit.phi));
        updateCameraPosition();
      } else if (e.touches.length === 2) {
        var dist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        orbit.radius += (lastTouchDist - dist) * 0.02;
        orbit.radius = Math.max(2, Math.min(30, orbit.radius));
        lastTouchDist = dist;
        updateCameraPosition();
      }
    }, { passive: false });
    el.addEventListener('touchend', function() {
      orbit.isDragging = false;
    });
  }

  /* ── Render loop ────────────────────────────── */

  function animate() {
    animFrameId = requestAnimationFrame(animate);
    if (renderer && scene && camera) {
      renderer.render(scene, camera);
    }
  }

  /* ── Resize ─────────────────────────────────── */

  function resize() {
    if (!container || !renderer) return;
    var w = container.clientWidth;
    var h = container.clientHeight;
    if (w === 0 || h === 0) return;
    renderer.setSize(w, h);
    if (camera) {
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
  }

  /* ── Clear scene objects (keep lights/camera) ─ */

  function clearSceneObjects() {
    if (!scene) return;
    var toRemove = [];
    scene.traverse(function(obj) {
      if (obj !== scene && !(obj instanceof THREE.Light) && !(obj instanceof THREE.Camera)) {
        toRemove.push(obj);
      }
    });
    toRemove.forEach(function(obj) {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) {
          obj.material.forEach(function(m) { m.dispose(); });
        } else {
          obj.material.dispose();
        }
      }
      if (obj.parent) obj.parent.remove(obj);
    });
  }

  /**
   * Position camera to view a bounding box
   * @param {number} cx center x
   * @param {number} cz center z
   * @param {number} size max dimension
   */
  function positionCameraForRoom(cx, cz, size) {
    orbit.target.x = cx;
    orbit.target.y = 0;
    orbit.target.z = cz;
    orbit.radius = size * 1.6;
    orbit.theta = Math.PI / 4;
    orbit.phi = Math.PI / 3.5;
    updateCameraPosition();
  }

  /* ── State change listener ──────────────────── */

  window.addEventListener('state-changed', function(e) {
    if (e.detail === 'switch-3d') {
      // Give DOM time to show the container, then size and build
      setTimeout(function() {
        if (!renderer) init();
        resize();
        rebuildScene();
      }, 50);
    }
    if (e.detail === 'switch-2d') {
      // Pause render while hidden (performance)
    }
  });

  function rebuildScene() {
    if (!scene) return;
    clearSceneObjects();
    if (typeof buildRoom3D === 'function') buildRoom3D(scene);
    if (typeof buildFurniture3D === 'function') buildFurniture3D(scene);
  }

  /* ── Init ───────────────────────────────────── */

  window.addEventListener('DOMContentLoaded', function() {
    // Don't init Three.js until we switch to 3D to avoid wasting resources
    // Init happens on first 'switch-3d' event
  });

  return {
    init: init,
    resize: resize,
    rebuildScene: rebuildScene,
    clearSceneObjects: clearSceneObjects,
    positionCameraForRoom: positionCameraForRoom,
    getScene: function() { return scene; },
    getCamera: function() { return camera; },
    getRenderer: function() { return renderer; }
  };
})();
