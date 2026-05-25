import { create } from 'zustand';
import type { Wall, FurniturePlacement, RoomType, RoomDesign } from '../types';

interface RoomState {
  design: RoomDesign;
  isDrawingWall: boolean;
  selectedFurnitureUid: string | null;
  activeTool: 'draw' | 'select' | 'delete';

  setDesignName: (name: string) => void;
  setRoomType: (type: RoomType) => void;
  setWallHeight: (h: number) => void;
  setWalls: (walls: Wall[]) => void;
  addFurniture: (item: FurniturePlacement) => void;
  updateFurniture: (uid: string, patch: Partial<FurniturePlacement>) => void;
  removeFurniture: (uid: string) => void;
  clearFurniture: () => void;
  clearAll: () => void;
  selectFurniture: (uid: string | null) => void;
  setActiveTool: (tool: 'draw' | 'select' | 'delete') => void;
  loadDesign: (design: RoomDesign) => void;
}

const defaultDesign = (): RoomDesign => ({
  name: 'Thiết kế mới',
  roomType: 'living',
  walls: [],
  furniture: [],
  wallHeight: 2.7,
  isPublic: false,
  totalPrice: 0,
});

export const useRoomStore = create<RoomState>((set, _get) => ({
  design: defaultDesign(),
  isDrawingWall: false,
  selectedFurnitureUid: null,
  activeTool: 'draw',

  setDesignName: name => set(s => ({ design: { ...s.design, name } })),
  setRoomType: roomType => set(s => ({ design: { ...s.design, roomType } })),
  setWallHeight: wallHeight => set(s => ({ design: { ...s.design, wallHeight } })),
  setWalls: walls => set(s => ({ design: { ...s.design, walls } })),

  addFurniture: item =>
    set(s => {
      const furniture = [...s.design.furniture, item];
      return { design: { ...s.design, furniture, totalPrice: calcTotal(furniture) } };
    }),

  updateFurniture: (uid, patch) =>
    set(s => ({
      design: {
        ...s.design,
        furniture: s.design.furniture.map(f => (f.uid === uid ? { ...f, ...patch } : f)),
      },
    })),

  removeFurniture: uid =>
    set(s => {
      const furniture = s.design.furniture.filter(f => f.uid !== uid);
      return {
        design: { ...s.design, furniture, totalPrice: calcTotal(furniture) },
        selectedFurnitureUid: s.selectedFurnitureUid === uid ? null : s.selectedFurnitureUid,
      };
    }),

  clearFurniture: () =>
    set(s => ({ design: { ...s.design, furniture: [], totalPrice: 0 } })),

  clearAll: () => set({ design: defaultDesign(), selectedFurnitureUid: null }),

  selectFurniture: uid => set({ selectedFurnitureUid: uid }),

  setActiveTool: tool => set({ activeTool: tool }),

  loadDesign: design => set({ design, selectedFurnitureUid: null }),
}));

function calcTotal(furniture: FurniturePlacement[]) {
  return furniture.reduce((s, f) => s + f.price, 0);
}
