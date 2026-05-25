import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Store, Star, Package } from 'lucide-react';
import { ProductCard } from '../components/ui/ProductCard';
import { getSellerStore, getSellerStoreProducts } from '../api/sellers';
import type { SellerStore } from '../api/sellers';
import type { Product } from '../types';

export function SellerStorePage() {
  const { slug } = useParams<{ slug: string }>();
  const [seller, setSeller] = useState<SellerStore | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    Promise.all([
      getSellerStore(slug),
      getSellerStoreProducts(slug),
    ])
      .then(([store, result]) => {
        setSeller(store);
        setProducts(result.products);
        setTotal(result.total);
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="h-48 bg-gray-100 rounded-2xl animate-pulse mb-6" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="aspect-[3/4] bg-gray-100 rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (notFound || !seller) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <Store size={64} className="mx-auto text-gray-200 mb-4" />
        <h2 className="text-xl font-bold text-gray-700">Gian hàng không tồn tại</h2>
        <Link to="/shop" className="btn btn-primary mt-4">Về cửa hàng</Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      {/* Banner */}
      <div
        className="relative h-48 md:h-64 rounded-2xl overflow-hidden bg-gradient-to-r from-primary-100 to-primary-50 mb-6"
        style={seller.bannerUrl ? { backgroundImage: `url(${seller.bannerUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' } : undefined}
      >
        <div className="absolute inset-0 bg-black/20" />
        <div className="absolute bottom-4 left-6 flex items-end gap-4">
          {seller.logoUrl ? (
            <img src={seller.logoUrl} alt={seller.shopName} className="w-16 h-16 rounded-xl object-cover border-2 border-white shadow" />
          ) : (
            <div className="w-16 h-16 rounded-xl bg-white flex items-center justify-center shadow">
              <Store size={28} className="text-primary-600" />
            </div>
          )}
          <div className="text-white pb-1">
            <h1 className="text-2xl font-bold leading-tight">{seller.shopName}</h1>
            <div className="flex items-center gap-3 text-sm text-white/80">
              <span className="flex items-center gap-1">
                <Star size={13} className="fill-yellow-400 text-yellow-400" />
                {seller.rating.toFixed(1)}
              </span>
              <span className="flex items-center gap-1">
                <Package size={13} />
                {seller.productCount} sản phẩm
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Description */}
      {seller.description && (
        <p className="text-gray-600 text-sm mb-6 max-w-2xl">{seller.description}</p>
      )}

      {/* Products */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-bold text-gray-900">Sản phẩm ({total})</h2>
      </div>

      {products.length === 0 ? (
        <div className="text-center py-20 text-gray-400">
          <Package size={48} className="mx-auto mb-3 opacity-30" />
          <p>Gian hàng chưa có sản phẩm</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {products.map(p => <ProductCard key={p.id} product={p} />)}
        </div>
      )}
    </div>
  );
}
