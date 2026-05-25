/**
 * catalog.js — Furniture data for all 4 room types
 *
 * Mỗi item có mảng `variants` chứa các mẫu khác nhau.
 * Variant đầu tiên là mẫu mặc định.
 *
 * Cấu trúc variant:
 *   { id, label, thumbnail, modelUrl, modelScale, modelOffsetY, color3D }
 *
 * thumbnail: emoji hoặc đường dẫn ảnh preview
 * modelUrl: null = dùng BoxGeometry fallback
 */

var CATALOG = [

  /* ════════════════════════════════════════════
     PHÒNG KHÁCH
  ════════════════════════════════════════════ */
  {
    id: 'sofa', roomType: 'living', label: 'Sofa', icon: '🛋️',
    realW: 2.2, realH: 0.9, realH3D: 0.8,
    variants: [
      { id: 'sofa-modern',   label: 'Modern',    thumbnail: '🛋️', modelUrl: 'models/sofa.glb',         modelScale: 1.0, modelOffsetY: 0, color3D: 0x7c6d8a },
      { id: 'sofa-classic',  label: 'Classic',   thumbnail: '🪑', modelUrl: 'models/sofa_classic.glb',  modelScale: 1.0, modelOffsetY: 0, color3D: 0x8b6914 },
      { id: 'sofa-lshape',   label: 'L-Shape',   thumbnail: '📐', modelUrl: 'models/sofa_l.glb',        modelScale: 1.0, modelOffsetY: 0, color3D: 0x5c4a6e },
      { id: 'sofa-loveseat', label: 'Loveseat',  thumbnail: '💕', modelUrl: 'models/sofa_loveseat.glb', modelScale: 1.0, modelOffsetY: 0, color3D: 0xa0522d },
    ]
  },
  {
    id: 'tv', roomType: 'living', label: 'Tivi', icon: '📺',
    realW: 1.4, realH: 0.1, realH3D: 0.8,
    variants: [
      { id: 'tv-flat',   label: 'Màn phẳng', thumbnail: '📺', modelUrl: 'models/tv.glb',       modelScale: 15.0, modelOffsetY: 0, modelRotationX: 0, modelRotationY: 90, modelRotationZ: 0, color3D: 0x222233 },
      { id: 'tv-stand',  label: 'Có kệ',     thumbnail: '🖥️', modelUrl: 'models/tv_stand.glb', modelScale: 1.0,  modelOffsetY: 0, modelRotationX: -90, modelRotationY: 0, modelRotationZ: 0, color3D: 0x333344 },
    ]
  },
  {
    id: 'coffee', roomType: 'living', label: 'Bàn coffee', icon: '☕',
    realW: 1.2, realH: 0.6, realH3D: 0.45,
    variants: [
      { id: 'coffee-rect',   label: 'Chữ nhật', thumbnail: '▬', modelUrl: 'models/coffee_table.glb',       modelScale: 1.0, modelOffsetY: 0, color3D: 0x8b6914 },
      { id: 'coffee-round',  label: 'Tròn',     thumbnail: '⭕', modelUrl: 'models/coffee_table_round.glb', modelScale: 1.0, modelOffsetY: 0, color3D: 0x6b4226 },
      { id: 'coffee-glass',  label: 'Kính',     thumbnail: '🔲', modelUrl: 'models/coffee_table_glass.glb', modelScale: 1.0, modelOffsetY: 0, color3D: 0x90a4ae },
    ]
  },
  {
    id: 'plant', roomType: 'living', label: 'Cây cảnh', icon: '🌿',
    realW: 0.4, realH: 0.4, realH3D: 1.2,
    variants: [
      { id: 'plant-tall',   label: 'Cây cao',   thumbnail: '🌿', modelUrl: 'models/plant.glb',       modelScale: 1.0, modelOffsetY: 0, color3D: 0x2d6a4f },
      { id: 'plant-small',  label: 'Chậu nhỏ',  thumbnail: '🪴', modelUrl: 'models/plant_small.glb', modelScale: 1.0, modelOffsetY: 0, color3D: 0x388e3c },
      { id: 'plant-cactus', label: 'Xương rồng', thumbnail: '🌵', modelUrl: 'models/cactus.glb',      modelScale: 1.0, modelOffsetY: 0, color3D: 0x558b2f },
    ]
  },
  {
    id: 'floor-lamp', roomType: 'living', label: 'Đèn sàn', icon: '💡',
    realW: 0.3, realH: 0.3, realH3D: 1.6,
    variants: [
      { id: 'lamp-arc',    label: 'Cần câu', thumbnail: '💡', modelUrl: 'models/floor_lamp.glb',     modelScale: 1.0, modelOffsetY: 0, color3D: 0xd4a017 },
      { id: 'lamp-tripod', label: 'Chân 3',  thumbnail: '🔦', modelUrl: 'models/floor_lamp_tripod.glb', modelScale: 1.0, modelOffsetY: 0, color3D: 0x555555 },
    ]
  },
  {
    id: 'rug', roomType: 'living', label: 'Thảm', icon: '🟫',
    realW: 2.0, realH: 1.4, realH3D: 0.02,
    variants: [
      { id: 'rug-plain',  label: 'Trơn',    thumbnail: '🟫', modelUrl: 'models/rug.glb', modelScale: 1.0, modelOffsetY: 0, color3D: 0xa0522d },
      { id: 'rug-stripe', label: 'Kẻ sọc',  thumbnail: '🟥', modelUrl: null, modelScale: 1.0, modelOffsetY: 0, color3D: 0xc62828 },
      { id: 'rug-circle', label: 'Tròn',    thumbnail: '⭕', modelUrl: null, modelScale: 1.0, modelOffsetY: 0, color3D: 0x1565c0 },
    ]
  },
  {
    id: 'bookshelf', roomType: 'living', label: 'Kệ sách', icon: '📚',
    realW: 0.9, realH: 0.3, realH3D: 1.8,
    variants: [
      { id: 'shelf-wood',  label: 'Gỗ tối',  thumbnail: '📚', modelUrl: 'models/bookshelf.glb',      modelScale: 1.0, modelOffsetY: 0, color3D: 0x6b4226 },
      { id: 'shelf-white', label: 'Trắng',   thumbnail: '📖', modelUrl: 'models/bookshelf_white.glb', modelScale: 1.0, modelOffsetY: 0, color3D: 0xf5f5f5 },
      { id: 'shelf-open',  label: 'Kệ hở',   thumbnail: '🗂️', modelUrl: 'models/bookshelf_open.glb',  modelScale: 1.0, modelOffsetY: 0, color3D: 0x8d6e63 },
    ]
  },
  {
    id: 'curtain', roomType: 'living', label: 'Rèm cửa', icon: '🪟',
    realW: 1.8, realH: 0.1, realH3D: 2.4,
    variants: [
      { id: 'curtain-light', label: 'Màu sáng', thumbnail: '🪟', modelUrl: null, modelScale: 1.0, modelOffsetY: 0, color3D: 0xd7ccc8 },
      { id: 'curtain-dark',  label: 'Màu tối',  thumbnail: '🌑', modelUrl: null, modelScale: 1.0, modelOffsetY: 0, color3D: 0x4a148c },
      { id: 'curtain-sheer', label: 'Voan',     thumbnail: '🌫️', modelUrl: null, modelScale: 1.0, modelOffsetY: 0, color3D: 0xf8f8f8 },
    ]
  },

  /* ════════════════════════════════════════════
     PHÒNG NGỦ
  ════════════════════════════════════════════ */
  {
    id: 'bed', roomType: 'bedroom', label: 'Giường', icon: '🛏️',
    realW: 1.6, realH: 2.0, realH3D: 0.6,
    variants: [
      { id: 'bed-double',  label: 'Đôi',        thumbnail: '🛏️', modelUrl: 'models/bed.glb',         modelScale: 1.0, modelOffsetY: 0, color3D: 0x5c4a6e },
      { id: 'bed-single',  label: 'Đơn',        thumbnail: '🛌', modelUrl: 'models/bed_single.glb',  modelScale: 1.0, modelOffsetY: 0, color3D: 0x546e7a },
      { id: 'bed-king',    label: 'King size',  thumbnail: '👑', modelUrl: 'models/bed_king.glb',    modelScale: 1.0, modelOffsetY: 0, color3D: 0x4a148c },
      { id: 'bed-bunk',    label: 'Tầng',       thumbnail: '🏗️', modelUrl: 'models/bed_bunk.glb',    modelScale: 1.0, modelOffsetY: 0, color3D: 0x4e342e },
    ]
  },
  {
    id: 'wardrobe', roomType: 'bedroom', label: 'Tủ quần áo', icon: '🚪',
    realW: 1.8, realH: 0.6, realH3D: 2.1,
    variants: [
      { id: 'wardrobe-2door', label: '2 cánh',  thumbnail: '🚪', modelUrl: 'models/wardrobe.glb',       modelScale: 1.0, modelOffsetY: 0, color3D: 0x5c3d2e },
      { id: 'wardrobe-3door', label: '3 cánh',  thumbnail: '🗄️', modelUrl: 'models/wardrobe_3door.glb', modelScale: 1.0, modelOffsetY: 0, color3D: 0x4e342e },
      { id: 'wardrobe-open',  label: 'Không cánh', thumbnail: '👕', modelUrl: 'models/wardrobe_open.glb', modelScale: 1.0, modelOffsetY: 0, color3D: 0x795548 },
    ]
  },
  {
    id: 'nightstand', roomType: 'bedroom', label: 'Tủ đầu giường', icon: '🗄️',
    realW: 0.5, realH: 0.4, realH3D: 0.6,
    variants: [
      { id: 'nightstand-wood',  label: 'Gỗ',    thumbnail: '🗄️', modelUrl: 'models/nightstand.glb',       modelScale: 1.0, modelOffsetY: 0, color3D: 0x704214 },
      { id: 'nightstand-white', label: 'Trắng', thumbnail: '⬜', modelUrl: 'models/nightstand_white.glb', modelScale: 1.0, modelOffsetY: 0, color3D: 0xf5f5f5 },
    ]
  },
  {
    id: 'mirror', roomType: 'bedroom', label: 'Tủ gương', icon: '🪞',
    realW: 0.8, realH: 0.4, realH3D: 1.7,
    variants: [
      { id: 'mirror-stand',  label: 'Đứng',  thumbnail: '🪞', modelUrl: null, modelScale: 1.0, modelOffsetY: 0, color3D: 0x607d8b },
      { id: 'mirror-full',   label: 'Toàn thân', thumbnail: '🔲', modelUrl: null, modelScale: 1.0, modelOffsetY: 0, color3D: 0x455a64 },
    ]
  },
  {
    id: 'desk-bed', roomType: 'bedroom', label: 'Bàn học', icon: '📖',
    realW: 1.2, realH: 0.6, realH3D: 0.75,
    variants: [
      { id: 'desk-simple', label: 'Đơn giản', thumbnail: '📖', modelUrl: 'models/desk.glb',         modelScale: 1.0, modelOffsetY: 0, color3D: 0x8b6914 },
      { id: 'desk-l',      label: 'Góc L',    thumbnail: '📐', modelUrl: 'models/desk_l.glb',       modelScale: 1.0, modelOffsetY: 0, color3D: 0x6d4c41 },
    ]
  },
  {
    id: 'night-lamp', roomType: 'bedroom', label: 'Đèn ngủ', icon: '🕯️',
    realW: 0.2, realH: 0.2, realH3D: 0.5,
    variants: [
      { id: 'lamp-table',  label: 'Để bàn', thumbnail: '🕯️', modelUrl: null, modelScale: 1.0, modelOffsetY: 0, color3D: 0xffd700 },
      { id: 'lamp-string', label: 'Dây',    thumbnail: '✨', modelUrl: null, modelScale: 1.0, modelOffsetY: 0, color3D: 0xffa000 },
    ]
  },
  {
    id: 'dresser', roomType: 'bedroom', label: 'Tủ ngăn kéo', icon: '🗃️',
    realW: 1.0, realH: 0.5, realH3D: 0.9,
    variants: [
      { id: 'dresser-5',   label: '5 ngăn', thumbnail: '🗃️', modelUrl: 'models/dresser.glb',       modelScale: 1.0, modelOffsetY: 0, color3D: 0x8b7355 },
      { id: 'dresser-3',   label: '3 ngăn', thumbnail: '📦', modelUrl: 'models/dresser_3.glb',     modelScale: 1.0, modelOffsetY: 0, color3D: 0x795548 },
      { id: 'dresser-tall', label: 'Cao',   thumbnail: '🗄️', modelUrl: 'models/dresser_tall.glb',  modelScale: 1.0, modelOffsetY: 0, color3D: 0x6d4c41 },
    ]
  },

  /* ════════════════════════════════════════════
     NHÀ BẾP
  ════════════════════════════════════════════ */
  {
    id: 'stove', roomType: 'kitchen', label: 'Bếp nấu', icon: '🍳',
    realW: 0.6, realH: 0.6, realH3D: 0.9,
    variants: [
      { id: 'stove-gas',     label: 'Gas',    thumbnail: '🍳', modelUrl: 'models/stove.glb',      modelScale: 1.0, modelOffsetY: 0, color3D: 0x455a64 },
      { id: 'stove-electric', label: 'Điện', thumbnail: '⚡', modelUrl: 'models/stove_elec.glb', modelScale: 1.0, modelOffsetY: 0, color3D: 0x37474f },
      { id: 'stove-induction', label: 'Từ',  thumbnail: '🔲', modelUrl: 'models/stove_induction.glb', modelScale: 1.0, modelOffsetY: 0, color3D: 0x212121 },
    ]
  },
  {
    id: 'fridge', roomType: 'kitchen', label: 'Tủ lạnh', icon: '🧊',
    realW: 0.7, realH: 0.7, realH3D: 1.7,
    variants: [
      { id: 'fridge-single', label: '1 cửa',    thumbnail: '🧊', modelUrl: 'models/fridge.glb',        modelScale: 1.0, modelOffsetY: 0, color3D: 0xd0d8dc },
      { id: 'fridge-double', label: '2 cửa',    thumbnail: '❄️', modelUrl: 'models/fridge_double.glb', modelScale: 1.0, modelOffsetY: 0, color3D: 0xb0bec5 },
      { id: 'fridge-french', label: 'French',   thumbnail: '🇫🇷', modelUrl: 'models/fridge_french.glb', modelScale: 1.0, modelOffsetY: 0, color3D: 0x90a4ae },
    ]
  },
  {
    id: 'sink', roomType: 'kitchen', label: 'Bồn rửa', icon: '🚿',
    realW: 0.8, realH: 0.55, realH3D: 0.9,
    variants: [
      { id: 'sink-single', label: '1 hố', thumbnail: '🚿', modelUrl: 'models/sink.glb',        modelScale: 1.0, modelOffsetY: 0, color3D: 0x90a4ae },
      { id: 'sink-double', label: '2 hố', thumbnail: '🔲', modelUrl: 'models/sink_double.glb', modelScale: 1.0, modelOffsetY: 0, color3D: 0x78909c },
    ]
  },
  {
    id: 'island', roomType: 'kitchen', label: 'Bếp đảo', icon: '🏝️',
    realW: 1.5, realH: 0.8, realH3D: 0.9,
    variants: [
      { id: 'island-simple',  label: 'Đơn giản', thumbnail: '🏝️', modelUrl: null, modelScale: 1.0, modelOffsetY: 0, color3D: 0x6d4c41 },
      { id: 'island-marble',  label: 'Đá cẩm',   thumbnail: '⬜', modelUrl: null, modelScale: 1.0, modelOffsetY: 0, color3D: 0xeceff1 },
    ]
  },
  {
    id: 'bar-stool', roomType: 'kitchen', label: 'Ghế bar', icon: '🪑',
    realW: 0.4, realH: 0.4, realH3D: 1.0,
    variants: [
      { id: 'stool-round',  label: 'Tròn',  thumbnail: '🪑', modelUrl: 'models/bar_stool.glb',       modelScale: 1.0, modelOffsetY: 0, color3D: 0x5d4037 },
      { id: 'stool-back',   label: 'Có lưng', thumbnail: '🪑', modelUrl: 'models/bar_stool_back.glb',  modelScale: 1.0, modelOffsetY: 0, color3D: 0x4e342e },
      { id: 'stool-metal',  label: 'Kim loại', thumbnail: '⚙️', modelUrl: 'models/bar_stool_metal.glb', modelScale: 1.0, modelOffsetY: 0, color3D: 0x607d8b },
    ]
  },
  {
    id: 'cabinet', roomType: 'kitchen', label: 'Tủ bếp', icon: '🗄️',
    realW: 1.2, realH: 0.5, realH3D: 0.9,
    variants: [
      { id: 'cabinet-wood',  label: 'Gỗ',    thumbnail: '🗄️', modelUrl: 'models/cabinet.glb',       modelScale: 1.0, modelOffsetY: 0, color3D: 0x795548 },
      { id: 'cabinet-white', label: 'Trắng', thumbnail: '⬜', modelUrl: 'models/cabinet_white.glb', modelScale: 1.0, modelOffsetY: 0, color3D: 0xfafafa },
      { id: 'cabinet-tall',  label: 'Cao',   thumbnail: '🗃️', modelUrl: 'models/cabinet_tall.glb',  modelScale: 1.0, modelOffsetY: 0, color3D: 0x6d4c41 },
    ]
  },
  {
    id: 'microwave', roomType: 'kitchen', label: 'Lò vi sóng', icon: '📡',
    realW: 0.5, realH: 0.35, realH3D: 0.3,
    variants: [
      { id: 'microwave-counter', label: 'Để bàn', thumbnail: '📡', modelUrl: null, modelScale: 1.0, modelOffsetY: 0, color3D: 0x37474f },
      { id: 'microwave-builtin', label: 'Âm tủ',  thumbnail: '🔲', modelUrl: null, modelScale: 1.0, modelOffsetY: 0, color3D: 0x263238 },
    ]
  },

  /* ════════════════════════════════════════════
     PHÒNG LÀM VIỆC
  ════════════════════════════════════════════ */
  {
    id: 'work-desk', roomType: 'office', label: 'Bàn làm việc', icon: '🖥️',
    realW: 1.6, realH: 0.8, realH3D: 0.75,
    variants: [
      { id: 'desk-standard', label: 'Thẳng',    thumbnail: '🖥️', modelUrl: 'models/desk.glb',         modelScale: 1.0, modelOffsetY: 0, color3D: 0x37474f },
      { id: 'desk-standing', label: 'Đứng',     thumbnail: '🧍', modelUrl: 'models/desk_standing.glb', modelScale: 1.0, modelOffsetY: 0, color3D: 0x455a64 },
      { id: 'desk-corner',   label: 'Góc L',    thumbnail: '📐', modelUrl: 'models/desk_l.glb',        modelScale: 1.0, modelOffsetY: 0, color3D: 0x546e7a },
    ]
  },
  {
    id: 'ergo-chair', roomType: 'office', label: 'Ghế công thái', icon: '🪑',
    realW: 0.6, realH: 0.6, realH3D: 1.2,
    variants: [
      { id: 'chair-ergo',   label: 'Ergonomic', thumbnail: '🪑', modelUrl: 'models/office_chair.glb',      modelScale: 1.0, modelOffsetY: 0, color3D: 0x212121 },
      { id: 'chair-mesh',   label: 'Lưới',      thumbnail: '🕸️', modelUrl: 'models/office_chair_mesh.glb', modelScale: 1.0, modelOffsetY: 0, color3D: 0x37474f },
      { id: 'chair-simple', label: 'Đơn giản',  thumbnail: '💺', modelUrl: 'models/office_chair_simple.glb', modelScale: 1.0, modelOffsetY: 0, color3D: 0x455a64 },
    ]
  },
  {
    id: 'shelf', roomType: 'office', label: 'Kệ sách', icon: '📚',
    realW: 1.0, realH: 0.3, realH3D: 1.8,
    variants: [
      { id: 'shelf-wood',  label: 'Gỗ tối',  thumbnail: '📚', modelUrl: 'models/bookshelf.glb',      modelScale: 1.0, modelOffsetY: 0, color3D: 0x4e342e },
      { id: 'shelf-white', label: 'Trắng',   thumbnail: '📖', modelUrl: 'models/bookshelf_white.glb', modelScale: 1.0, modelOffsetY: 0, color3D: 0xf5f5f5 },
      { id: 'shelf-metal', label: 'Kim loại', thumbnail: '🔩', modelUrl: 'models/shelf_metal.glb',    modelScale: 1.0, modelOffsetY: 0, color3D: 0x546e7a },
    ]
  },
  {
    id: 'printer', roomType: 'office', label: 'Máy in', icon: '🖨️',
    realW: 0.5, realH: 0.4, realH3D: 0.35,
    variants: [
      { id: 'printer-desk',  label: 'Để bàn', thumbnail: '🖨️', modelUrl: null, modelScale: 1.0, modelOffsetY: 0, color3D: 0x546e7a },
      { id: 'printer-large', label: 'Lớn',    thumbnail: '📠', modelUrl: null, modelScale: 1.0, modelOffsetY: 0, color3D: 0x455a64 },
    ]
  },
  {
    id: 'whiteboard', roomType: 'office', label: 'Bảng trắng', icon: '📋',
    realW: 1.2, realH: 0.1, realH3D: 1.0,
    variants: [
      { id: 'board-white', label: 'Trắng',  thumbnail: '📋', modelUrl: null, modelScale: 1.0, modelOffsetY: 0, color3D: 0xf5f5f5 },
      { id: 'board-black', label: 'Đen',    thumbnail: '🖤', modelUrl: null, modelScale: 1.0, modelOffsetY: 0, color3D: 0x212121 },
      { id: 'board-glass', label: 'Kính',   thumbnail: '🔲', modelUrl: null, modelScale: 1.0, modelOffsetY: 0, color3D: 0x90a4ae },
    ]
  },
  {
    id: 'filing', roomType: 'office', label: 'Tủ hồ sơ', icon: '🗄️',
    realW: 0.5, realH: 0.6, realH3D: 1.3,
    variants: [
      { id: 'filing-3',  label: '3 ngăn', thumbnail: '🗄️', modelUrl: 'models/filing_cabinet.glb',   modelScale: 1.0, modelOffsetY: 0, color3D: 0x607d8b },
      { id: 'filing-5',  label: '5 ngăn', thumbnail: '🗃️', modelUrl: 'models/filing_cabinet_5.glb', modelScale: 1.0, modelOffsetY: 0, color3D: 0x546e7a },
      { id: 'filing-lat', label: 'Ngang', thumbnail: '📂', modelUrl: 'models/filing_lateral.glb',   modelScale: 1.0, modelOffsetY: 0, color3D: 0x455a64 },
    ]
  },
  {
    id: 'desk-lamp', roomType: 'office', label: 'Đèn bàn', icon: '🔦',
    realW: 0.2, realH: 0.2, realH3D: 0.5,
    variants: [
      { id: 'lamp-classic',  label: 'Classic',   thumbnail: '🔦', modelUrl: null, modelScale: 1.0, modelOffsetY: 0, color3D: 0xffc107 },
      { id: 'lamp-led',      label: 'LED',       thumbnail: '💡', modelUrl: null, modelScale: 1.0, modelOffsetY: 0, color3D: 0x00e5ff },
      { id: 'lamp-architect', label: 'Architect', thumbnail: '🦾', modelUrl: null, modelScale: 1.0, modelOffsetY: 0, color3D: 0x37474f },
    ]
  }
];

/* ── Helpers ─────────────────────────────────── */

function getCatalogByRoom(roomType) {
  return CATALOG.filter(function(item) { return item.roomType === roomType; });
}

function getCatalogItem(id) {
  return CATALOG.find(function(item) { return item.id === id; }) || null;
}

/**
 * Lấy variant đầu tiên (default) của một catalog item
 */
function getDefaultVariant(catalogItem) {
  return catalogItem.variants[0];
}

/**
 * Lấy variant theo variantId trong một catalog item
 */
function getVariant(catalogItem, variantId) {
  return catalogItem.variants.find(function(v) { return v.id === variantId; })
    || catalogItem.variants[0];
}
