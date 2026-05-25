import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ShoppingCart, Heart, Star, ChevronLeft,
  Ruler, Package, Store, Box, LayoutDashboard, Search
} from 'lucide-react';
import { useCartStore } from '../store/cartStore';
import { formatVND } from '../utils/format';
import { ProductViewer3D } from '../components/3d/ProductViewer3D';
import { ProductCard } from '../components/ui/ProductCard';
import { getProduct } from '../api/products';
import type { Product } from '../types';

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const addItem = useCartStore(s => s.addItem);

  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [selectedVariantId, setSelectedVariantId] = useState<string | undefined>();
  const [activeImage, setActiveImage] = useState(0);
  const [show3D, setShow3D] = useState(false);
  const [wishlist, setWishlist] = useState(false);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setNotFound(false);
    getProduct(slug)
      .then(result => {
        setProduct(result.product);
        setRelated(result.related);
        setSelectedVariantId(result.product.variants[0]?.id);
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="grid md:grid-cols-2 gap-8 mb-12">
          <div className="aspect-square rounded-xl bg-gray-100 animate-pulse" />
          <div className="space-y-4">
            <div className="h-4 bg-gray-100 rounded animate-pulse w-1/3" />
            <div className="h-8 bg-gray-100 rounded animate-pulse w-3/4" />
            <div className="h-6 bg-gray-100 rounded animate-pulse w-1/4" />
            <div className="h-20 bg-gray-100 rounded animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (notFound || !product) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <Search size={48} className="mx-auto text-gray-300 mb-4" />
        <h2 className="text-xl font-bold text-gray-700">Không tìm thấy sản phẩm</h2>
        <Link to="/shop" className="btn btn-primary mt-4">Về cửa hàng</Link>
      </div>
    );
  }

  const selectedVariant = product.variants.find(v => v.id === selectedVariantId);
  const displayPrice = (product.salePrice ?? product.price) + (selectedVariant?.priceDelta ?? 0);

  const handleAddToCart = () => {
    addItem(product, selectedVariantId);
  };

  const handleAddToRoom = () => {
    navigate('/designer', {
      state: {
        addProduct: {
          productId: product.id,
          name: product.name,
          model3dUrl: product.model3dUrl,
          realW: product.widthCm / 100,
          realD: product.depthCm / 100,
          realH: product.heightCm / 100,
          price: displayPrice,
        },
      },
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-sm text-gray-400 mb-6">
        <Link to="/" className="hover:text-gray-600">Trang chủ</Link>
        <ChevronLeft size={14} className="rotate-180" />
        <Link to="/shop" className="hover:text-gray-600">Cửa hàng</Link>
        <ChevronLeft size={14} className="rotate-180" />
        <span className="text-gray-600 truncate">{product.name}</span>
      </nav>

      <div className="grid md:grid-cols-2 gap-8 mb-12">
        {/* Left: Images + 3D */}
        <div>
          {product.model3dUrl && (
            <div className="flex gap-1 mb-3">
              <button
                onClick={() => setShow3D(false)}
                className={`px-4 py-1.5 rounded-lg text-sm font-medium transition ${!show3D ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-600'}`}
              >
                Ảnh
              </button>
              <button
                onClick={() => setShow3D(true)}
                className={`px-4 py-1.5 rounded-lg text-sm font-medium transition flex items-center gap-1.5 ${show3D ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-600'}`}
              >
                <Box size={14} /> Xem 3D
              </button>
            </div>
          )}

          {show3D ? (
            <ProductViewer3D
              modelUrl={product.model3dUrl}
              selectedVariant={selectedVariant}
              height={420}
            />
          ) : (
            <div>
              <div className="aspect-square rounded-xl overflow-hidden bg-gray-50 mb-2">
                {product.images[activeImage] ? (
                  <img
                    src={product.images[activeImage].url}
                    alt={product.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-300">
                    <Package size={80} />
                  </div>
                )}
              </div>
              {product.images.length > 1 && (
                <div className="flex gap-2">
                  {product.images.map((img, i) => (
                    <button
                      key={img.id}
                      onClick={() => setActiveImage(i)}
                      className={`w-16 h-16 rounded-lg overflow-hidden border-2 transition ${
                        i === activeImage ? 'border-primary-500' : 'border-transparent'
                      }`}
                    >
                      <img src={img.url} alt="" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: Info */}
        <div className="flex flex-col">
          <Link to={`/seller/${product.sellerId}`} className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-primary-600 mb-2">
            <Store size={14} />
            {product.sellerName}
          </Link>

          <h1 className="text-2xl font-bold text-gray-900 mb-2">{product.name}</h1>

          <div className="flex items-center gap-2 mb-4">
            <div className="flex">
              {[1,2,3,4,5].map(n => (
                <Star
                  key={n}
                  size={16}
                  className={n <= Math.round(product.ratingAvg) ? 'text-yellow-400 fill-yellow-400' : 'text-gray-200 fill-gray-200'}
                />
              ))}
            </div>
            <span className="text-sm font-medium">{product.ratingAvg.toFixed(1)}</span>
            <span className="text-sm text-gray-400">({product.reviewCount} đánh giá)</span>
            <span className="text-sm text-gray-400">· Đã bán {product.soldCount}</span>
          </div>

          <div className="bg-primary-50 rounded-xl p-4 mb-5">
            <div className="flex items-baseline gap-3">
              <span className="text-3xl font-bold text-primary-700">{formatVND(displayPrice)}</span>
              {product.salePrice && (
                <span className="text-lg text-gray-400 line-through">{formatVND(product.price + (selectedVariant?.priceDelta ?? 0))}</span>
              )}
            </div>
            {product.salePrice && (
              <p className="text-sm text-green-600 mt-1">
                Tiết kiệm {formatVND(product.price - product.salePrice)}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 mb-5 text-sm text-gray-600">
            <Ruler size={16} className="text-gray-400" />
            <span>Kích thước: <strong>{product.widthCm}W × {product.depthCm}D × {product.heightCm}H cm</strong></span>
          </div>

          {product.variants.length > 0 && (
            <div className="mb-5">
              <p className="text-sm font-medium text-gray-700 mb-2">
                Màu sắc:{' '}
                <span className="text-gray-500">{product.variants.find(v => v.id === selectedVariantId)?.colorName}</span>
              </p>
              <div className="flex gap-2">
                {product.variants.map(v => (
                  <button
                    key={v.id}
                    onClick={() => setSelectedVariantId(v.id)}
                    title={v.colorName}
                    className={`w-8 h-8 rounded-full border-2 transition ${
                      selectedVariantId === v.id ? 'border-primary-500 scale-110' : 'border-gray-300 hover:border-gray-400'
                    }`}
                    style={{ backgroundColor: v.colorHex }}
                  />
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 text-sm mb-6">
            <div className="bg-gray-50 rounded-lg p-3">
              <p className="text-gray-400 mb-0.5">Chất liệu</p>
              <p className="font-medium text-gray-700">{product.material}</p>
            </div>
            <div className="bg-gray-50 rounded-lg p-3">
              <p className="text-gray-400 mb-0.5">Phong cách</p>
              <p className="font-medium text-gray-700">{product.style}</p>
            </div>
          </div>

          <div className="flex gap-3 mb-3">
            <button onClick={handleAddToCart} className="btn btn-primary flex-1 gap-2">
              <ShoppingCart size={18} />
              Thêm vào giỏ
            </button>
            <button
              onClick={() => setWishlist(v => !v)}
              className={`btn btn-outline px-3 ${wishlist ? 'text-red-500 border-red-300 bg-red-50' : ''}`}
              title="Yêu thích"
            >
              <Heart size={18} className={wishlist ? 'fill-red-400' : ''} />
            </button>
          </div>

          <button onClick={handleAddToRoom} className="btn btn-outline w-full gap-2 text-primary-600 border-primary-200 hover:bg-primary-50">
            <LayoutDashboard size={18} />
            Thêm vào phòng 3D
          </button>

          <div className="mt-6 pt-6 border-t border-gray-100">
            <h3 className="font-semibold text-gray-900 mb-2">Mô tả sản phẩm</h3>
            <p className="text-sm text-gray-600 leading-relaxed">{product.description}</p>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <div>
          <h2 className="text-xl font-bold text-gray-900 mb-4">Sản phẩm liên quan</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {related.map(p => <ProductCard key={p.id} product={p} />)}
          </div>
        </div>
      )}
    </div>
  );
}
