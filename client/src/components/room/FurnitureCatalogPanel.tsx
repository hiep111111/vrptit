import { useState } from 'react';
import { Plus, Package } from 'lucide-react';
import { MOCK_PRODUCTS, CATEGORIES } from '../../data/mockProducts';
import { useRoomStore } from '../../store/roomStore';
import { formatVND } from '../../utils/format';
import type { FurniturePlacement } from '../../types';

const ROOM_TABS = [
  { value: 'all',      label: 'Tất cả' },
  { value: 'living',   label: 'Phòng khách' },
  { value: 'bedroom',  label: 'Phòng ngủ' },
  { value: 'kitchen',  label: 'Nhà bếp' },
  { value: 'office',   label: 'Làm việc' },
];

function productMatchesTab(p: typeof MOCK_PRODUCTS[0], tab: string): boolean {
  if (tab === 'all') return true;
  const cat = CATEGORIES.find(c => c.id === p.categoryId);
  if (!cat) return false;
  if (cat.roomType === 'all') return true;
  return cat.roomType === tab;
}

export function FurnitureCatalogPanel() {
  const [tab, setTab] = useState('all');
  const { addFurniture, design } = useRoomStore();

  const products = MOCK_PRODUCTS.filter(p => productMatchesTab(p, tab));

  const handleAdd = (p: typeof MOCK_PRODUCTS[0]) => {
    const x = 280 + Math.random() * 40;
    const y = 200 + Math.random() * 40;
    const item: FurniturePlacement = {
      uid: crypto.randomUUID(),
      productId: p.id,
      name: p.name,
      model3dUrl: p.model3dUrl,
      x, y,
      yOffset: 0,
      rotation: 0,
      realW: p.widthCm / 100,
      realD: p.depthCm / 100,
      realH: p.heightCm / 100,
      price: p.salePrice ?? p.price,
    };
    addFurniture(item);
  };

  return (
    <div className="flex flex-col h-full">
      {/* Tabs */}
      <div className="flex flex-wrap gap-1 px-2 py-2 shrink-0">
        {ROOM_TABS.map(t => (
          <button
            key={t.value}
            onClick={() => setTab(t.value)}
            className={`px-2 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition ${
              tab === t.value ? 'bg-primary-600 text-white' : 'text-gray-500 hover:bg-gray-100'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Budget */}
      <div className="mx-2 mb-2 px-3 py-2 bg-primary-50 rounded-lg">
        <p className="text-xs text-primary-600 font-medium">
          Tổng ngân sách: <strong>{formatVND(design.totalPrice)}</strong>
        </p>
        <p className="text-xs text-gray-400">{design.furniture.length} món đồ</p>
      </div>

      {/* Product list */}
      <div className="flex-1 overflow-y-auto px-2 space-y-2 pb-2">
        {products.length === 0 && (
          <p className="text-xs text-gray-400 text-center pt-6">Không có sản phẩm</p>
        )}
        {products.map(p => (
          <div key={p.id} className="flex items-center gap-2 p-2 rounded-lg border border-gray-100 hover:bg-gray-50 group">
            <div className="w-12 h-12 rounded-lg overflow-hidden bg-gray-100 shrink-0">
              {p.images[0] ? (
                <img src={p.images[0].url} alt={p.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-300 text-xl"><Package size={24} className="text-gray-300" /></div>
              )}
            </div>

            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-gray-800 truncate">{p.name}</p>
              <p className="text-xs text-gray-400">{p.widthCm}×{p.depthCm}cm</p>
              <p className="text-xs font-semibold text-primary-600">{formatVND(p.salePrice ?? p.price)}</p>
            </div>

            <button
              onClick={() => handleAdd(p)}
              className="w-7 h-7 rounded-full bg-primary-600 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition shrink-0"
              title="Thêm vào phòng"
            >
              <Plus size={14} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}


