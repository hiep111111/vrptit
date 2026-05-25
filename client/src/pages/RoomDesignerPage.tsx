import { useState, useEffect, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Pencil, MousePointer2, Trash2, RotateCw,
  Grid3X3, Box, Trash, Save, Camera, Share2, Info, ChevronLeft, ChevronRight, PenTool, X, Check,
  Link, Loader2, Globe, Lock,
} from 'lucide-react';
import { FloorPlanCanvas } from '../components/room/FloorPlanCanvas';
import { RoomScene3D } from '../components/room/RoomScene3D';
import { FurnitureCatalogPanel } from '../components/room/FurnitureCatalogPanel';
import { useRoomStore } from '../store/roomStore';
import { useAuthStore } from '../store/authStore';
import { formatVND } from '../utils/format';
import { createDesign, updateDesign } from '../api/rooms';
import type { FurniturePlacement, Wall } from '../types';

type ViewMode = '2d' | '3d';

const TOOLS = [
  { id: 'draw',   icon: Pencil,        label: 'Vẽ tường',      tip: 'Click để đặt điểm, double-click để kết thúc' },
  { id: 'select', icon: MousePointer2, label: 'Chọn/Di chuyển', tip: 'Click đồ vật để chọn, kéo để di chuyển' },
  { id: 'delete', icon: Trash2,        label: 'Xóa',            tip: 'Click tường hoặc đồ vật để xóa' },
] as const;

// ── Area calculation (bounding-box estimate) ──────────────────────────────────
const M_PER_PX = 0.1 / 20; // same as FloorPlanCanvas

function calcArea(walls: Wall[]): number {
  if (walls.length === 0) return 0;
  const xs = walls.flatMap(w => [w.x1, w.x2]);
  const ys = walls.flatMap(w => [w.y1, w.y2]);
  const w = (Math.max(...xs) - Math.min(...xs)) * M_PER_PX;
  const h = (Math.max(...ys) - Math.min(...ys)) * M_PER_PX;
  return Math.round(w * h * 100) / 100;
}

// ── Save Modal ────────────────────────────────────────────────────────────────
interface SaveModalProps {
  designName: string;
  isPublic: boolean;
  saving: boolean;
  onNameChange: (v: string) => void;
  onPublicChange: (v: boolean) => void;
  onSave: () => void;
  onClose: () => void;
}

function SaveModal({ designName, isPublic, saving, onNameChange, onPublicChange, onSave, onClose }: SaveModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm mx-4 p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold text-gray-900">Lưu thiết kế</h2>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-gray-100 transition">
            <X size={18} className="text-gray-500" />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tên thiết kế</label>
            <input
              value={designName}
              onChange={e => onNameChange(e.target.value)}
              className="input w-full"
              placeholder="VD: Phòng khách nhà tôi"
              autoFocus
            />
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-gray-50 border border-gray-200">
            <div className="flex items-center gap-2">
              {isPublic ? <Globe size={16} className="text-primary-600" /> : <Lock size={16} className="text-gray-400" />}
              <div>
                <p className="text-sm font-medium text-gray-700">{isPublic ? 'Công khai' : 'Riêng tư'}</p>
                <p className="text-xs text-gray-400">{isPublic ? 'Mọi người có link đều xem được' : 'Chỉ bạn mới xem được'}</p>
              </div>
            </div>
            <button
              onClick={() => onPublicChange(!isPublic)}
              className={`w-10 h-6 rounded-full transition-colors ${isPublic ? 'bg-primary-600' : 'bg-gray-300'}`}
            >
              <span className={`block w-4 h-4 bg-white rounded-full shadow transition-transform mx-1 ${isPublic ? 'translate-x-4' : ''}`} />
            </button>
          </div>
        </div>

        <div className="flex gap-2 mt-6">
          <button onClick={onClose} className="btn btn-outline flex-1">Hủy</button>
          <button
            onClick={onSave}
            disabled={saving || !designName.trim()}
            className="btn btn-primary flex-1 gap-2"
          >
            {saving ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />}
            Lưu
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Share Modal ───────────────────────────────────────────────────────────────
interface ShareModalProps {
  shareUrl: string;
  onClose: () => void;
}

function ShareModal({ shareUrl, onClose }: ShareModalProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(shareUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm mx-4 p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-gray-900">Chia sẻ thiết kế</h2>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-gray-100 transition">
            <X size={18} className="text-gray-500" />
          </button>
        </div>

        <p className="text-sm text-gray-500 mb-4">
          Bất kỳ ai có link này đều có thể xem thiết kế phòng của bạn (chế độ chỉ đọc).
        </p>

        <div className="flex items-center gap-2 p-3 bg-gray-50 rounded-xl border border-gray-200 mb-5">
          <Link size={14} className="text-gray-400 shrink-0" />
          <span className="text-xs text-gray-600 truncate flex-1">{shareUrl}</span>
          <button
            onClick={handleCopy}
            className={`px-3 py-1 rounded-lg text-xs font-medium transition whitespace-nowrap ${
              copied ? 'bg-green-100 text-green-700' : 'bg-primary-600 text-white hover:bg-primary-700'
            }`}
          >
            {copied ? 'Đã sao chép!' : 'Sao chép'}
          </button>
        </div>

        <button onClick={onClose} className="btn btn-outline w-full">Đóng</button>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export function RoomDesignerPage() {
  const location = useLocation();
  const { user } = useAuthStore();
  const [view, setView] = useState<ViewMode>('2d');
  const [sidebarOpen, setSidebarOpen] = useState(true);

  // Modal state
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [savedToken, setSavedToken] = useState<string | null>(null);
  const [modalName, setModalName] = useState('');
  const [modalPublic, setModalPublic] = useState(false);

  const {
    design,
    activeTool,
    selectedFurnitureUid,
    setActiveTool,
    setDesignName,
    setWallHeight,
    clearFurniture,
    updateFurniture,
    removeFurniture,
    addFurniture,
  } = useRoomStore();

  // Handle "Add to Room" navigation from product page
  useEffect(() => {
    const state = location.state as { addProduct?: Omit<FurniturePlacement, 'uid' | 'x' | 'y' | 'yOffset' | 'rotation'> } | null;
    if (state?.addProduct) {
      addFurniture({
        uid: crypto.randomUUID(),
        x: 300, y: 220,
        yOffset: 0,
        rotation: 0,
        ...state.addProduct,
      });
      window.history.replaceState({}, '');
    }
  }, [location.state, addFurniture]);

  const selectedItem = design.furniture.find(f => f.uid === selectedFurnitureUid);
  const roomArea = calcArea(design.walls);

  const handleRotate = () => {
    if (selectedFurnitureUid) {
      const item = design.furniture.find(f => f.uid === selectedFurnitureUid);
      if (item) updateFurniture(selectedFurnitureUid, { rotation: (item.rotation + 90) % 360 });
    }
  };

  const openSaveModal = () => {
    setModalName(design.name);
    setModalPublic(design.isPublic);
    setShowSaveModal(true);
  };

  const handleSave = useCallback(async () => {
    setSaving(true);
    try {
      const payload = {
        name: modalName.trim() || 'Thiết kế mới',
        roomType: design.roomType,
        wallsJson: design.walls,
        furnitureJson: design.furniture,
        isPublic: modalPublic,
        totalPrice: design.totalPrice,
      };

      let result;
      if (savedId) {
        result = await updateDesign(savedId, payload);
      } else {
        result = await createDesign(payload);
        setSavedId(result.id);
      }

      setSavedToken(result.shareToken);
      setDesignName(modalName.trim() || 'Thiết kế mới');
      setShowSaveModal(false);

      if (modalPublic && result.shareToken) {
        setShowShareModal(true);
      }
    } catch (err) {
      console.error('Save failed', err);
      alert('Lưu thiết kế thất bại. Vui lòng thử lại.');
    } finally {
      setSaving(false);
    }
  }, [savedId, modalName, modalPublic, design, setDesignName]);

  const handleShare = () => {
    if (savedToken) {
      setShowShareModal(true);
    } else {
      openSaveModal();
    }
  };

  const shareUrl = savedToken
    ? `${window.location.origin}/design/shared/${savedToken}`
    : '';

  return (
    <div className="flex h-[calc(100vh-64px)] overflow-hidden bg-gray-100">
      {/* Modals */}
      {showSaveModal && (
        <SaveModal
          designName={modalName}
          isPublic={modalPublic}
          saving={saving}
          onNameChange={setModalName}
          onPublicChange={setModalPublic}
          onSave={handleSave}
          onClose={() => setShowSaveModal(false)}
        />
      )}
      {showShareModal && shareUrl && (
        <ShareModal shareUrl={shareUrl} onClose={() => setShowShareModal(false)} />
      )}

      {/* ── Left Sidebar: Catalog ── */}
      <div className={`bg-white border-r border-gray-200 flex flex-col transition-all ${sidebarOpen ? 'w-56' : 'w-0 overflow-hidden'}`}>
        <div className="px-3 py-3 border-b border-gray-100 shrink-0">
          <p className="text-sm font-semibold text-gray-800">Nội thất</p>
          <p className="text-xs text-gray-400">Nhấn + để thêm vào phòng</p>
        </div>
        <FurnitureCatalogPanel />
      </div>

      {/* Toggle sidebar */}
      <button
        onClick={() => setSidebarOpen(v => !v)}
        className="absolute left-0 top-1/2 z-20 w-5 h-12 bg-white border border-gray-200 rounded-r-lg flex items-center justify-center hover:bg-gray-50 shadow-sm"
        style={{ marginLeft: sidebarOpen ? '224px' : '0', transition: 'margin 0.2s' }}
      >
        {sidebarOpen ? <ChevronLeft size={12} /> : <ChevronRight size={12} />}
      </button>

      {/* ── Main area ── */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Toolbar */}
        <div className="bg-white border-b border-gray-200 px-4 py-2 flex items-center gap-3 shrink-0 flex-wrap">
          {/* Design name */}
          <input
            value={design.name}
            onChange={e => setDesignName(e.target.value)}
            className="text-sm font-medium border-0 outline-none w-40 text-gray-800 bg-transparent"
          />

          <div className="h-4 w-px bg-gray-200" />

          {/* Draw tools */}
          <div className="flex gap-1">
            {TOOLS.map(t => (
              <button
                key={t.id}
                onClick={() => setActiveTool(t.id)}
                title={`${t.label} — ${t.tip}`}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                  activeTool === t.id
                    ? 'bg-primary-600 text-white'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <t.icon size={15} />
                <span className="hidden lg:inline">{t.label}</span>
              </button>
            ))}
          </div>

          <div className="h-4 w-px bg-gray-200" />

          {/* Selected item actions */}
          {selectedItem && (
            <>
              <button onClick={handleRotate} className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm text-gray-600 hover:bg-gray-100 transition">
                <RotateCw size={15} /> Xoay
              </button>
              <button onClick={() => removeFurniture(selectedFurnitureUid!)} className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm text-red-500 hover:bg-red-50 transition">
                <Trash2 size={15} /> Xóa
              </button>
              <div className="h-4 w-px bg-gray-200" />
            </>
          )}

          {/* Wall height */}
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <span className="hidden sm:inline">Cao tường:</span>
            <input
              type="number"
              value={design.wallHeight}
              onChange={e => setWallHeight(Number(e.target.value))}
              min={2} max={5} step={0.1}
              className="w-16 input py-1 text-sm"
            />
            <span>m</span>
          </div>

          <div className="h-4 w-px bg-gray-200" />

          {/* Actions */}
          <div className="flex gap-1">
            <button
              onClick={clearFurniture}
              title="Xóa tất cả đồ vật"
              className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 transition"
            >
              <Trash size={16} />
            </button>
            <button
              onClick={openSaveModal}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm bg-primary-600 text-white hover:bg-primary-700 transition"
            >
              <Save size={15} />
              {savedId ? 'Cập nhật' : 'Lưu'}
            </button>
            <button
              onClick={handleShare}
              title="Chia sẻ thiết kế"
              className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 transition"
            >
              <Share2 size={16} />
            </button>
          </div>

          {/* View toggle */}
          <div className="ml-auto flex gap-1 bg-gray-100 p-0.5 rounded-lg">
            <button
              onClick={() => setView('2d')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-sm font-medium transition ${view === '2d' ? 'bg-white shadow text-gray-900' : 'text-gray-500'}`}
            >
              <Grid3X3 size={15} /> 2D
            </button>
            <button
              onClick={() => setView('3d')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-sm font-medium transition ${view === '3d' ? 'bg-white shadow text-gray-900' : 'text-gray-500'}`}
            >
              <Box size={15} /> 3D
            </button>
          </div>
        </div>

        {/* Canvas / 3D viewport */}
        <div className="flex-1 relative overflow-hidden">
          <div className={`absolute inset-0 ${view === '2d' ? 'block' : 'hidden'}`}>
            <FloorPlanCanvas />
          </div>
          <div className={`absolute inset-0 ${view === '3d' ? 'block' : 'hidden'}`}>
            <RoomScene3D />
          </div>

          {/* Hint overlay for 2D empty state */}
          {view === '2d' && design.walls.length === 0 && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="text-center text-gray-400">
                <PenTool size={48} className="mx-auto text-gray-300 mb-3" />
                <p className="font-medium">Bắt đầu vẽ tường phòng</p>
                <p className="text-sm mt-1">Chọn công cụ "Vẽ tường" rồi click trên canvas</p>
                <p className="text-xs mt-0.5">Double-click hoặc chuột phải để kết thúc</p>
              </div>
            </div>
          )}

          {/* 3D hint */}
          {view === '3d' && !selectedItem && (
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 pointer-events-none">
              <div className="bg-black/50 text-white text-xs px-3 py-1.5 rounded-full flex items-center gap-2">
                <span className="flex items-center gap-1.5"><MousePointer2 size={14} className="text-gray-400" /> Kéo đồ vật để di chuyển</span>
                <span className="opacity-50">·</span>
                <span>Kéo nền để xoay camera</span>
                <span className="opacity-50">·</span>
                <span>Scroll để zoom</span>
              </div>
            </div>
          )}

          {/* Floating action panel for selected item in 3D */}
          {view === '3d' && selectedItem && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-white rounded-2xl shadow-xl px-4 py-2.5 border border-gray-100">
              <div className="text-sm font-medium text-gray-800 max-w-32 truncate mr-2">
                {selectedItem.name}
              </div>
              <div className="h-4 w-px bg-gray-200" />
              <button
                onClick={handleRotate}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-medium text-gray-600 hover:bg-amber-50 hover:text-amber-700 transition"
              >
                <RotateCw size={15} /> Xoay 90°
              </button>
              
              <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-medium text-gray-600 hover:bg-primary-50 hover:text-primary-700 transition cursor-pointer">
                <Box size={15} /> Đổi Texture
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async e => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    try {
                      // Dùng API upload có sẵn
                      const { uploadImage } = await import('../api/admin');
                      const url = await uploadImage(file);
                      updateFurniture(selectedFurnitureUid!, { textureUrl: url });
                    } catch (err) {
                      console.error('Texture upload failed', err);
                      alert('Tải ảnh lên thất bại!');
                    }
                  }}
                />
              </label>

              <button
                onClick={() => removeFurniture(selectedFurnitureUid!)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-medium text-red-500 hover:bg-red-50 transition"
              >
                <Trash2 size={15} /> Xóa
              </button>
            </div>
          )}
        </div>

        {/* Status bar */}
        <div className="bg-white border-t border-gray-100 px-4 py-1.5 flex items-center gap-4 text-xs text-gray-500 shrink-0">
          <span>{design.walls.length} tường</span>
          {roomArea > 0 && <span>~{roomArea} m²</span>}
          <span>{design.furniture.length} đồ vật</span>
          <span className="text-primary-600 font-medium">Tổng: {formatVND(design.totalPrice)}</span>
          {savedId && (
            <span className="text-green-600 flex items-center gap-1">
              <Check size={11} /> Đã lưu
            </span>
          )}
          {selectedItem && (
            <span className="ml-auto">Đã chọn: <strong className="text-gray-700">{selectedItem.name}</strong> · {selectedItem.rotation}°</span>
          )}
        </div>
      </div>
    </div>
  );
}
