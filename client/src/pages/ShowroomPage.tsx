import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Lock, MousePointer2, Keyboard, Eye, Sofa } from 'lucide-react';
import { SHOWROOMS } from '../data/showrooms';
import type { FurnitureStyle, RoomType } from '../types';

// ── Filter options ────────────────────────────────────────────────────────────
type RoomFilter = Exclude<RoomType, 'all'> | 'all';
type StyleFilter = FurnitureStyle | 'all';

const ROOM_TABS: { key: RoomFilter; label: string }[] = [
  { key: 'all',      label: 'Tất cả' },
  { key: 'living',   label: 'Phòng khách' },
  { key: 'bedroom',  label: 'Phòng ngủ' },
  { key: 'kitchen',  label: 'Phòng bếp' },
  { key: 'bathroom', label: 'Phòng tắm' },
  { key: 'office',   label: 'Văn phòng' },
  { key: 'villa',    label: 'Nhà nguyên căn' },
];

const STYLE_PILLS: { key: StyleFilter; label: string }[] = [
  { key: 'all',          label: 'Tất cả phong cách' },
  { key: 'Modern',       label: 'Modern' },
  { key: 'Scandinavian', label: 'Scandinavian' },
  { key: 'Minimalist',   label: 'Minimalist' },
  { key: 'Japandi',      label: 'Japandi' },
  { key: 'Industrial',   label: 'Industrial' },
  { key: 'Classic',      label: 'Classic' },
];

const STYLE_BADGE: Record<FurnitureStyle, string> = {
  Scandinavian: 'bg-blue-50 text-blue-700',
  Japandi:      'bg-stone-100 text-stone-700',
  Industrial:   'bg-zinc-100 text-zinc-700',
  'Wabi-sabi':  'bg-amber-50 text-amber-700',
  Modern:       'bg-primary-50 text-primary-700',
  Classic:      'bg-yellow-50 text-yellow-800',
  Minimalist:   'bg-gray-100 text-gray-600',
};

// ── Component ─────────────────────────────────────────────────────────────────
export function ShowroomPage() {
  const [roomFilter, setRoomFilter] = useState<RoomFilter>('all');
  const [styleFilter, setStyleFilter] = useState<StyleFilter>('all');

  const filtered = SHOWROOMS.filter(r => {
    const roomMatch  = roomFilter  === 'all' || r.roomType === roomFilter;
    const styleMatch = styleFilter === 'all' || r.style    === styleFilter;
    return roomMatch && styleMatch;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 py-10">

      {/* Header */}
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Virtual Showroom 3D</h1>
        <p className="text-gray-500 max-w-xl mx-auto text-sm">
          Bước vào từng phòng mẫu, đi khám phá và click vào đồ vật để xem sản phẩm.
        </p>
      </div>

      {/* Instruction strip */}
      <div className="flex flex-wrap justify-center gap-5 mb-8 text-xs text-gray-400">
        {[
        { icon: <MousePointer2 size={16} />, text: 'Click để vào phòng' },
        { icon: <Keyboard size={16} />, text: 'WASD di chuyển' },
        { icon: <Eye size={16} />, text: 'Chuột nhìn xung quanh' },
        { icon: <Sofa size={16} />, text: 'Click đồ vật để mua' },
        ].map(({ icon, text }) => (
          <div key={text} className="flex items-center gap-1.5">
            <span>{icon}</span>
            <span>{text}</span>
          </div>
        ))}
      </div>

      {/* ── Room type tabs ────────────────────────────────────────────────── */}
      <div className="flex flex-wrap gap-2 mb-4">
        {ROOM_TABS.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setRoomFilter(key)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
              roomFilter === key
                ? 'bg-primary-600 text-white shadow-sm'
                : 'bg-white border border-gray-200 text-gray-600 hover:border-primary-300 hover:text-primary-600'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* ── Style filter pills ────────────────────────────────────────────── */}
      <div className="flex flex-wrap gap-2 mb-8">
        {STYLE_PILLS.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setStyleFilter(key)}
            className={`px-3 py-1 rounded-full text-xs font-medium transition-all border ${
              styleFilter === key
                ? 'bg-gray-900 text-white border-gray-900'
                : 'bg-white border-gray-200 text-gray-500 hover:border-gray-400 hover:text-gray-700'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* ── Results count ─────────────────────────────────────────────────── */}
      <p className="text-sm text-gray-400 mb-5">
        {filtered.length} phòng mẫu
        {roomFilter  !== 'all' && ` · ${ROOM_TABS.find(t => t.key === roomFilter)?.label}`}
        {styleFilter !== 'all' && ` · ${styleFilter}`}
      </p>

      {/* ── Room grid ────────────────────────────────────────────────────── */}
      {filtered.length === 0 ? (
        <div className="text-center py-20 text-gray-400">
          <p className="text-4xl mb-3">🏠</p>
          <p className="font-medium">Không có phòng nào phù hợp</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map(room => (
            room.comingSoon ? (
              /* Coming soon card — not clickable */
              <div
                key={room.id}
                className="card overflow-hidden opacity-70"
              >
                <div className="relative aspect-video overflow-hidden bg-gray-100">
                  <img
                    src={room.previewImage}
                    alt={room.name}
                    className="w-full h-full object-cover grayscale-[40%]"
                  />
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                    <div className="flex items-center gap-2 bg-white/90 text-gray-700 text-sm font-semibold px-4 py-2 rounded-full">
                      <Lock size={14} />
                      Sắp ra mắt
                    </div>
                  </div>
                  <div className="absolute top-3 left-3">
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${STYLE_BADGE[room.style] ?? 'bg-gray-100 text-gray-700'}`}>
                      {room.style}
                    </span>
                  </div>
                </div>
                <div className="p-4">
                  <h2 className="font-bold text-gray-700 mb-1">{room.name}</h2>
                  <p className="text-sm text-gray-400 line-clamp-2">{room.description}</p>
                </div>
              </div>
            ) : (
              /* Available card */
              <Link
                key={room.id}
                to={`/showroom/${room.id}`}
                className="card group overflow-hidden hover:shadow-lg transition-shadow duration-300"
              >
                <div className="relative aspect-video overflow-hidden bg-gray-100">
                  <img
                    src={room.previewImage}
                    alt={room.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />

                  <div className="absolute top-3 left-3">
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${STYLE_BADGE[room.style] ?? 'bg-gray-100 text-gray-700'}`}>
                      {room.style}
                    </span>
                  </div>

                  <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                    <span className="bg-white/95 text-gray-900 text-sm font-semibold px-5 py-2.5 rounded-full shadow-lg">
                      Bước vào phòng →
                    </span>
                  </div>
                </div>

                <div className="p-4">
                  <h2 className="font-bold text-gray-900 mb-1">{room.name}</h2>
                  <p className="text-sm text-gray-500 line-clamp-2">{room.description}</p>
                  <div className="flex items-center gap-3 mt-3 text-xs text-gray-400">
                    <span>{room.roomSize.width}m × {room.roomSize.depth}m</span>
                    <span>·</span>
                    <span>{room.furniture.length} sản phẩm</span>
                    <span>·</span>
                    <span>Cao {room.roomSize.height}m</span>
                  </div>
                </div>
              </Link>
            )
          ))}
        </div>
      )}
    </div>
  );
}
