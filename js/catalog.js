/**
 * catalog.js — Furniture data for all 4 room types
 * Each item: { id, roomType, label, icon, realW, realH, realH3D, color3D }
 * realW / realH = footprint in meters (width x depth)
 * realH3D = height in 3D scene (meters)
 * color3D = hex color for 3D mesh
 */

var CATALOG = [
  /* ── Phòng khách ─────────────────────────── */
  { id: 'sofa',        roomType: 'living',  label: 'Sofa',         icon: '🛋️',  realW: 2.2, realH: 0.9, realH3D: 0.8,  color3D: 0x7c6d8a },
  { id: 'tv',          roomType: 'living',  label: 'Tivi',         icon: '📺',  realW: 1.4, realH: 0.1, realH3D: 0.8,  color3D: 0x222233 },
  { id: 'coffee',      roomType: 'living',  label: 'Bàn coffee',   icon: '☕',  realW: 1.2, realH: 0.6, realH3D: 0.45, color3D: 0x8b6914 },
  { id: 'plant',       roomType: 'living',  label: 'Cây cảnh',     icon: '🌿',  realW: 0.4, realH: 0.4, realH3D: 1.2,  color3D: 0x2d6a4f },
  { id: 'floor-lamp',  roomType: 'living',  label: 'Đèn sàn',      icon: '💡',  realW: 0.3, realH: 0.3, realH3D: 1.6,  color3D: 0xd4a017 },
  { id: 'rug',         roomType: 'living',  label: 'Thảm',         icon: '🟫',  realW: 2.0, realH: 1.4, realH3D: 0.02, color3D: 0xa0522d },
  { id: 'bookshelf',   roomType: 'living',  label: 'Kệ sách',      icon: '📚',  realW: 0.9, realH: 0.3, realH3D: 1.8,  color3D: 0x6b4226 },
  { id: 'curtain',     roomType: 'living',  label: 'Rèm cửa',      icon: '🪟',  realW: 1.8, realH: 0.1, realH3D: 2.4,  color3D: 0x8b7da8 },

  /* ── Phòng ngủ ───────────────────────────── */
  { id: 'bed',         roomType: 'bedroom', label: 'Giường',       icon: '🛏️',  realW: 1.6, realH: 2.0, realH3D: 0.6,  color3D: 0x5c4a6e },
  { id: 'wardrobe',    roomType: 'bedroom', label: 'Tủ quần áo',   icon: '🚪',  realW: 1.8, realH: 0.6, realH3D: 2.1,  color3D: 0x5c3d2e },
  { id: 'nightstand',  roomType: 'bedroom', label: 'Tủ đầu giường',icon: '🗄️',  realW: 0.5, realH: 0.4, realH3D: 0.6,  color3D: 0x704214 },
  { id: 'mirror',      roomType: 'bedroom', label: 'Tủ gương',     icon: '🪞',  realW: 0.8, realH: 0.4, realH3D: 1.7,  color3D: 0x607d8b },
  { id: 'desk-bed',    roomType: 'bedroom', label: 'Bàn học',      icon: '📖',  realW: 1.2, realH: 0.6, realH3D: 0.75, color3D: 0x8b6914 },
  { id: 'night-lamp',  roomType: 'bedroom', label: 'Đèn ngủ',      icon: '🕯️',  realW: 0.2, realH: 0.2, realH3D: 0.5,  color3D: 0xffd700 },
  { id: 'dresser',     roomType: 'bedroom', label: 'Tủ ngăn kéo',  icon: '🗃️',  realW: 1.0, realH: 0.5, realH3D: 0.9,  color3D: 0x8b7355 },

  /* ── Nhà bếp ─────────────────────────────── */
  { id: 'stove',       roomType: 'kitchen', label: 'Bếp nấu',      icon: '🍳',  realW: 0.6, realH: 0.6, realH3D: 0.9,  color3D: 0x455a64 },
  { id: 'fridge',      roomType: 'kitchen', label: 'Tủ lạnh',      icon: '🧊',  realW: 0.7, realH: 0.7, realH3D: 1.7,  color3D: 0xd0d8dc },
  { id: 'sink',        roomType: 'kitchen', label: 'Bồn rửa',      icon: '🚿',  realW: 0.8, realH: 0.55,realH3D: 0.9,  color3D: 0x90a4ae },
  { id: 'island',      roomType: 'kitchen', label: 'Bếp đảo',      icon: '🏝️',  realW: 1.5, realH: 0.8, realH3D: 0.9,  color3D: 0x6d4c41 },
  { id: 'bar-stool',   roomType: 'kitchen', label: 'Ghế bar',       icon: '🪑',  realW: 0.4, realH: 0.4, realH3D: 1.0,  color3D: 0x5d4037 },
  { id: 'cabinet',     roomType: 'kitchen', label: 'Tủ bếp',        icon: '🗄️',  realW: 1.2, realH: 0.5, realH3D: 0.9,  color3D: 0x795548 },
  { id: 'microwave',   roomType: 'kitchen', label: 'Lò vi sóng',    icon: '📡',  realW: 0.5, realH: 0.35,realH3D: 0.3,  color3D: 0x37474f },

  /* ── Phòng làm việc ──────────────────────── */
  { id: 'work-desk',   roomType: 'office',  label: 'Bàn làm việc',  icon: '🖥️',  realW: 1.6, realH: 0.8, realH3D: 0.75, color3D: 0x37474f },
  { id: 'ergo-chair',  roomType: 'office',  label: 'Ghế công thái', icon: '🪑',  realW: 0.6, realH: 0.6, realH3D: 1.2,  color3D: 0x212121 },
  { id: 'shelf',       roomType: 'office',  label: 'Kệ sách',       icon: '📚',  realW: 1.0, realH: 0.3, realH3D: 1.8,  color3D: 0x4e342e },
  { id: 'printer',     roomType: 'office',  label: 'Máy in',         icon: '🖨️',  realW: 0.5, realH: 0.4, realH3D: 0.35, color3D: 0x546e7a },
  { id: 'whiteboard',  roomType: 'office',  label: 'Bảng trắng',    icon: '📋',  realW: 1.2, realH: 0.1, realH3D: 1.0,  color3D: 0xf5f5f5 },
  { id: 'filing',      roomType: 'office',  label: 'Tủ hồ sơ',      icon: '🗄️',  realW: 0.5, realH: 0.6, realH3D: 1.3,  color3D: 0x607d8b },
  { id: 'desk-lamp',   roomType: 'office',  label: 'Đèn bàn',        icon: '🔦',  realW: 0.2, realH: 0.2, realH3D: 0.5,  color3D: 0xffc107 }
];

/**
 * Get furniture items for a specific room type
 * @param {string} roomType
 * @returns {Array}
 */
function getCatalogByRoom(roomType) {
  return CATALOG.filter(function(item) { return item.roomType === roomType; });
}

/**
 * Get a catalog item by id
 * @param {string} id
 * @returns {object|null}
 */
function getCatalogItem(id) {
  return CATALOG.find(function(item) { return item.id === id; }) || null;
}
