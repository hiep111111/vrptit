import type { FurnitureStyle, RoomType } from '../types';

export interface ShowroomFurniturePlacement {
  productSlug: string;
  meshNames: string[];
}

export interface ShowroomRoom {
  id: string;
  name: string;
  style: FurnitureStyle;
  roomType: Exclude<RoomType, 'all'>;
  description: string;
  previewImage: string;
  roomSize: { width: number; depth: number; height: number };
  sceneUrl: string;
  sceneScale?: number;
  environmentPreset: 'apartment' | 'city' | 'dawn' | 'sunset' | 'warehouse' | 'lobby' | 'park' | 'studio';
  furniture: ShowroomFurniturePlacement[];
  cameraHeight?: number;
  cameraStart?: { x?: number; z?: number }; 
  comingSoon?: boolean;
}

export const SHOWROOMS: ShowroomRoom[] = [
  // ── Phòng khách ─────────────────────────────────────────────────────────────
  {
    id: 'living-scandinavian',
    name: 'Phòng khách Scandinavian',
    style: 'Scandinavian',
    roomType: 'living',
    description: 'Không gian tối giản Bắc Âu với gam màu trắng kem, gỗ sồi sáng và vải linen tự nhiên.',
    previewImage: '/images/living_scandinavian.png',
    roomSize: { width: 8, depth: 7, height: 2.8 },
    sceneUrl: '/rooms/living_scandinavian.glb',
    sceneScale: 1,
    environmentPreset: 'apartment',
    furniture: [
      { productSlug: 'sofa-nordic-3-cho',    meshNames: ['Leather_Sofa'] },
      { productSlug: 'den-san-tripod-chup-vai-hinh-hoc-hien-dai-m0wrq',   meshNames: ['Circle'] },
      { productSlug: 'husk-h3g-swivel-pn4ej', meshNames: ['Chair'] },
      { productSlug: 'ban-tra-go-mina-hairpin-kxqh8', meshNames: ['Cube021'] },
      { productSlug: 'den-tha-tran-lily-petal-vq523', meshNames: ['Sphere001'] },
      { productSlug: 'tham-long-xu-luna-soft-8c6m2', meshNames: ['Plane'] },
    
    ],
  },
  {
    id: 'living-modern',
    name: 'Phòng khách Modern',
    style: 'Modern',
    roomType: 'living',
    description: 'Sofa góc đẳng cấp, bàn coffee marble và đèn pendant vàng đồng tạo cảm giác sang trọng.',
    previewImage: '/images/living_room_modern.png',
    roomSize: { width: 24, depth: 10, height: 2.8 },
    sceneUrl: '/rooms/living_room_modern.glb',
    environmentPreset: 'city',
    furniture: [
            { productSlug: 'husk-h3g-swivel-pn4ej',    meshNames: ['CouchSet_White1_0'] },
            { productSlug: 'suedu-sofa-armchairs-f51mc',    meshNames: ['CouchSet_Material_9_0', 'CouchSet_Material_1_0'] },
            { productSlug: 'tu-quan-ao-am-tuong-oliver-wood-6txar',    meshNames: ['BedroomWardrobes'] },

    ],

  },
  {
    id: 'living-minimalist',
    name: 'Phòng khách Minimalist',
    style: 'Minimalist',
    roomType: 'living',
    description: 'Không gian tối giản hoàn toàn — ít đồ, nhiều ánh sáng, màu trung tính nhẹ nhàng.',
    previewImage: '/images/living_room_minimalist.png',
    cameraHeight: 0,
    roomSize: { width: 9, depth: 6, height: 2.8 },
    sceneUrl: '/rooms/living_room_minimalist.glb',
    environmentPreset: 'studio',
    furniture: [
      { productSlug: 'sofa-by-artifort-1970s-9fptc',    meshNames: ['Modern_Living_Room_Sofa_0'] },
    ],
    
  },

  // ── Phòng ngủ ────────────────────────────────────────────────────────────────
  {
    id: 'bedroom-scandinavian',
    name: 'Phòng ngủ Scandinavian',
    style: 'Scandinavian',
    roomType: 'bedroom',
    description: 'Phòng ngủ Scandinavian với giường thấp, gỗ ấm và ánh sáng dịu, tạo không gian yên tĩnh, tinh tế và cân bằng..',
    previewImage: '/images/bedroom_scandinavian.png',
    roomSize: { width: 30, depth: 30, height: 2.7 },
    sceneUrl: '/rooms/bedroom_scandinavian.glb',
    sceneScale: 1,
    environmentPreset: 'sunset',
    cameraStart: { x: -8, z: 0 },
    furniture: [
      { productSlug: 'giuong-ngu-boc-vai-olay-m2wib', meshNames: ['Bed'] },
    ],
  },
  {
    id: 'bedroom-modern',
    name: 'Phòng ngủ Modern',
    style: 'Modern',
    roomType: 'bedroom',
    description: 'Phòng ngủ hiện đại tông tối với giường velvet, tủ floating và ánh sáng LED ẩn, mang lại cảm giác sang trọng, tinh giản và đầy chiều sâu.',
    previewImage: '/images/bedroom_modern.png',
    roomSize: { width: 9, depth: 7, height: 2.7 },
    sceneUrl: '/rooms/bedroom_modern.glb',
    environmentPreset: 'city',
    furniture: [],

  },
  {
    id: 'bedroom-minimalist',
    name: 'Phòng ngủ Minimalist',
    style: 'Minimalist',
    roomType: 'bedroom',
    description: 'Không gian ngủ thanh thản, chỉ giữ lại những gì cần thiết nhất.',
    previewImage: '/images/bedroom_minimalist.png',
    roomSize: { width: 5, depth: 4.5, height: 2.7 },
    sceneUrl: '/rooms/bedroom_minimalist.glb',
    cameraHeight: 0,
    environmentPreset: 'studio',
    furniture: [],
   
  },

  // ── Phòng bếp ────────────────────────────────────────────────────────────────
  {
    id: 'kitchen-modern',
    name: 'Nhà bếp Modern',
    style: 'Modern',
    roomType: 'kitchen',
    description: 'Không gian bếp Scandinavian sáng nhẹ với gỗ tự nhiên và nội thất tối giản, mang lại cảm giác ấm áp và tinh tế.',
    previewImage: '/images/kitchen_modern.png',
    roomSize: { width: 6, depth: 5, height: 2.8 },
    sceneUrl: '/rooms/kitchen_modern.glb',
    sceneScale: 1,
    environmentPreset: 'city',
    furniture: [
      { productSlug: 'ban-coffee-tron-go-walnut', meshNames: [] },
    ],
  },
  {
    id: 'kitchen-scandinavian',
    name: 'Nhà bếp Scandinavian',
    style: 'Scandinavian',
    roomType: 'kitchen',
    description: 'Không gian bếp Scandinavian sáng nhẹ với gỗ tự nhiên và nội thất tối giản, mang lại cảm giác ấm áp và tinh tế.',
    previewImage: '/images/kitchen_scandinavian.png',
    roomSize: { width: 6, depth: 5, height: 2.8 },
    sceneUrl: '/rooms/kitchen_scandinavian.glb',
    environmentPreset: 'apartment',
    furniture: [],
  },
  {
    id: 'kitchen-minimalist',
    name: 'Nhà bếp Minimalist',
    style: 'Minimalist',
    roomType: 'kitchen',
    description: 'Bếp tối giản không tay nắm, mặt phẳng gọn gàng và gam màu đơn sắc.',
    previewImage: '/images/kitchen_minimalist.png',
    roomSize: { width: 11, depth: 12, height: 2.8 },
    sceneUrl: '/rooms/kitchen_minimalist.glb',
    cameraHeight: 2.7,
    environmentPreset: 'studio',
    furniture: [],
    
  },

  // ── Phòng tắm ────────────────────────────────────────────────────────────────
  {
    id: 'bathroom-modern',
    name: 'Phòng tắm Modern',
    style: 'Modern',
    roomType: 'bathroom',
    description: 'Phòng tắm spa hiện đại với gạch marble trắng, bồn tắm freestanding và ánh sáng dịu.',
    previewImage: '/images/bathroom_modern.png',
    roomSize: { width: 11, depth: 11, height: 2.7 },
    sceneUrl: '/rooms/bathroom_modern.glb',
    sceneScale: 1,
    environmentPreset: 'studio',
    cameraHeight: 3.3,
    furniture: [
      { productSlug: 'ban-coffee-tron-go-walnut', meshNames: [] },
    ],
  },
  {
    id: 'bathroom-scandinavian',
    name: 'Phòng tắm Scandinavian',
    style: 'Scandinavian',
    roomType: 'bathroom',
    description: 'Phòng tắm Bắc Âu với gỗ teak, gạch xám nhạt và ánh sáng tự nhiên chan hoà.',
    previewImage: 'https://images.unsplash.com/photo-1507652313519-d4e9174996dd?w=800&q=80',
    roomSize: { width: 4, depth: 4, height: 2.7 },
    sceneUrl: '/rooms/bathroom_scandinavian.glb',
    environmentPreset: 'apartment',
    furniture: [],
    comingSoon: true,
  },
  {
    id: 'bathroom-minimalist',
    name: 'Phòng tắm Minimalist',
    style: 'Minimalist',
    roomType: 'bathroom',
    description: 'Phòng tắm tối giản với gam màu trắng thuần, đường nét sạch và vật dụng ẩn.',
    previewImage: 'https://images.unsplash.com/photo-1507652313519-d4e9174996dd?w=800&q=80',
    roomSize: { width: 4, depth: 4, height: 2.7 },
    sceneUrl: '/rooms/bathroom_minimalist.glb',
    environmentPreset: 'studio',
    furniture: [],
    comingSoon: true,
  },

  // ── Văn phòng ────────────────────────────────────────────────────────────────
  {
    id: 'office-modern',
    name: 'Văn phòng Modern',
    style: 'Modern',
    roomType: 'office',
    description: 'Văn phòng hiện đại với bàn kính cường lực, ghế ergonomic và tủ hồ sơ cao cấp.',
    previewImage: '/images/office_modern.png',
    roomSize: { width: 6, depth: 5, height: 3.0 },
    sceneUrl: '/rooms/office_modern.glb',
    cameraHeight: 0,
    environmentPreset: 'city',
    furniture: [],
    
  },

  {
    id: 'office-industrial',
    name: 'Văn phòng Industrial',
    style: 'Industrial',
    roomType: 'office',
    description: 'Không gian làm việc phong cách công nghiệp. Kim loại mộc, tông xám đất, ánh sáng rõ nét.',
    previewImage: 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=800&q=80',
    roomSize: { width: 6, depth: 5, height: 3.0 },
    sceneUrl: '/rooms/office.glb',
    sceneScale: 1,
    environmentPreset: 'warehouse',
    furniture: [
      { productSlug: 'ban-lam-viec-go-thep-khung-chu-l', meshNames: [] },
      { productSlug: 'den-san-arc-co-dien',              meshNames: [] },
    ],
     comingSoon: true,
  },
  
  // ── Nhà nguyên căn / Villa ────────────────────────────────────────────────────
  {
    id: 'villa-modern',
    name: 'Villa Hiện đại',
    style: 'Modern',
    roomType: 'villa',
    description: 'Không gian mở của villa hiện đại — phòng khách liền bếp với trần cao, cửa kính và hồ bơi ngoài trời.',
    previewImage: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800&q=80',
    roomSize: { width: 12, depth: 10, height: 3.5 },
    sceneUrl: '/rooms/villa.glb',
    environmentPreset: 'dawn',
    furniture: [],
    comingSoon: true,
   
  },
  {
    id: 'villa-classic',
    name: 'Nhà nguyên căn Classic',
    style: 'Classic',
    roomType: 'villa',
    description: 'Không gian sống cổ điển châu Âu với trần vòm, phào chỉ tinh xảo và gỗ walnut đậm.',
    previewImage: 'https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?w=800&q=80',
    roomSize: { width: 12, depth: 10, height: 3.5 },
    sceneUrl: '/rooms/villa_classic.glb',
    environmentPreset: 'lobby',
    furniture: [],
    comingSoon: true,
  },
];
