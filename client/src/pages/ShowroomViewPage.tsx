import { useState, useCallback, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, ShoppingCart, ExternalLink, X, Star } from 'lucide-react';
import { SHOWROOMS } from '../data/showrooms';
import { ShowroomScene } from '../components/room/ShowroomScene';
import { getProduct } from '../api/products';
import { useCartStore } from '../store/cartStore';
import { formatVND } from '../utils/format';
import type { Product } from '../types';

export function ShowroomViewPage() {
  const { id } = useParams<{ id: string }>();
  const room = SHOWROOMS.find(r => r.id === id);

  const addItem = useCartStore(s => s.addItem);

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [loadingProduct, setLoadingProduct] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [addedToCart, setAddedToCart] = useState(false);
  const fetchingRef = useRef(false);

  const isPopupOpen = selectedProduct !== null || loadingProduct;

  const handleFurnitureClick = useCallback(async (productSlug: string) => {
    if (fetchingRef.current) return;
    fetchingRef.current = true;
    setLoadingProduct(true);
    setSelectedProduct(null);
    setAddedToCart(false);
    try {
      const result = await getProduct(productSlug);
      setSelectedProduct(result.product);
    } catch {
      // slug không khớp sản phẩm nào trong DB
    } finally {
      setLoadingProduct(false);
      fetchingRef.current = false;
    }
  }, []);

  const handleLockChange = useCallback((locked: boolean) => {
    setIsLocked(locked);
  }, []);

  const handleAddToCart = () => {
    if (!selectedProduct) return;
    addItem(selectedProduct);
    setAddedToCart(true);
    setTimeout(() => {
      setSelectedProduct(null);
      setAddedToCart(false);
    }, 1500);
  };

  const handleClosePopup = () => {
    setSelectedProduct(null);
    setAddedToCart(false);
  };

  if (!room) {
    return (
      <div className="flex flex-col items-center justify-center h-[calc(100vh-64px)] text-center px-4">
        <p className="text-6xl mb-4">🏠</p>
        <h1 className="text-xl font-bold text-gray-700">Không tìm thấy phòng mẫu</h1>
        <Link to="/showroom" className="mt-4 text-primary-600 hover:underline text-sm">
          ← Quay lại danh sách
        </Link>
      </div>
    );
  }

  const primaryImage =
    selectedProduct?.images.find(i => i.isPrimary) ?? selectedProduct?.images[0];
  const displayPrice = selectedProduct
    ? (selectedProduct.salePrice ?? selectedProduct.price)
    : 0;

  return (
    <div className="relative w-full h-[calc(100vh-64px)] overflow-hidden bg-black">

      {/* ── 3D Canvas ──────────────────────────────────────────────────── */}
      <ShowroomScene
        room={room}
        isLocked={isLocked}
        isPopupOpen={isPopupOpen}
        onFurnitureClick={handleFurnitureClick}
        onLockChange={handleLockChange}
      />

      {/* ── Back button ────────────────────────────────────────────────── */}
      <Link
        to="/showroom"
        className="absolute top-4 left-4 z-30 flex items-center gap-2 bg-black/60 hover:bg-black/80 text-white text-sm px-3 py-2 rounded-full backdrop-blur-sm transition"
      >
        <ArrowLeft size={14} />
        Thoát
      </Link>

      {/* ── Room name ──────────────────────────────────────────────────── */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 bg-black/60 text-white text-sm px-4 py-2 rounded-full backdrop-blur-sm whitespace-nowrap">
        {room.name}
      </div>

      {/* ── Crosshair (only visible when locked & no popup) ────────────── */}
      {isLocked && !isPopupOpen && (
        <div className="absolute inset-0 z-20 pointer-events-none flex items-center justify-center">
          <div className="w-4 h-4 relative">
            <div className="absolute inset-y-[7px] inset-x-0 h-[2px] bg-white/80 rounded" />
            <div className="absolute inset-x-[7px] inset-y-0 w-[2px] bg-white/80 rounded" />
          </div>
        </div>
      )}

      {/* ── Click-to-start overlay (shown when not locked & no popup) ─── */}
      {!isLocked && !isPopupOpen && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-end pb-12 pointer-events-none">
          <div className="bg-black/70 text-white text-sm px-6 py-3 rounded-2xl backdrop-blur-sm text-center">
            <p className="font-semibold mb-1">Click vào màn hình để bắt đầu</p>
            <p className="text-white/70 text-xs">WASD di chuyển · Chuột nhìn · ESC thoát · Click đồ vật để xem</p>
          </div>
        </div>
      )}

      {/* ── Product popup overlay ──────────────────────────────────────── */}
      {isPopupOpen && loadingProduct && (
        <div className="absolute inset-0 z-40 flex items-end sm:items-center justify-center p-4 sm:p-6 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-8 flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-sm text-gray-500">Đang tải thông tin sản phẩm...</p>
          </div>
        </div>
      )}

      {isPopupOpen && selectedProduct && (
        <div className="absolute inset-0 z-40 flex items-end sm:items-center justify-center p-4 sm:p-6 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden animate-slide-up relative">

            {/* Close */}
            <button
              onClick={handleClosePopup}
              className="absolute top-3 right-3 z-10 w-8 h-8 bg-gray-100 hover:bg-gray-200 rounded-full flex items-center justify-center transition"
            >
              <X size={15} className="text-gray-600" />
            </button>

            {/* Product image */}
            {primaryImage && (
              <div className="aspect-video w-full overflow-hidden bg-gray-100">
                <img
                  src={primaryImage.url}
                  alt={selectedProduct.name}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            {/* Info */}
            <div className="p-4">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs text-gray-400">{selectedProduct.categoryName}</span>
                {selectedProduct.style && (
                  <>
                    <span className="text-gray-300">·</span>
                    <span className="text-xs text-gray-400">{selectedProduct.style}</span>
                  </>
                )}
              </div>

              <h3 className="font-bold text-gray-900 text-lg leading-tight mb-1">
                {selectedProduct.name}
              </h3>

              <p className="text-sm text-gray-500 line-clamp-2 mb-2">
                {selectedProduct.description}
              </p>

              {/* Rating */}
              {selectedProduct.ratingAvg > 0 && (
                <div className="flex items-center gap-1 mb-3">
                  <Star size={13} className="text-amber-400 fill-amber-400" />
                  <span className="text-sm font-medium text-gray-700">
                    {selectedProduct.ratingAvg.toFixed(1)}
                  </span>
                  <span className="text-xs text-gray-400">({selectedProduct.reviewCount} đánh giá)</span>
                </div>
              )}

              {/* Price */}
              <div className="flex items-baseline gap-2 mb-4">
                <span className="text-xl font-bold text-primary-700">
                  {formatVND(displayPrice)}
                </span>
                {selectedProduct.salePrice && (
                  <span className="text-sm text-gray-400 line-through">
                    {formatVND(selectedProduct.price)}
                  </span>
                )}
              </div>

              {/* Actions */}
              <div className="flex gap-2">
                <button
                  onClick={handleAddToCart}
                  disabled={addedToCart}
                  className="flex-1 btn btn-primary gap-2 text-sm"
                >
                  <ShoppingCart size={15} />
                  {addedToCart ? '✓ Đã thêm!' : 'Thêm vào giỏ'}
                </button>
                <Link
                  to={`/product/${selectedProduct.slug}`}
                  title="Xem chi tiết sản phẩm"
                  className="btn btn-outline px-3"
                >
                  <ExternalLink size={15} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
