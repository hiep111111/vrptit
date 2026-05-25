import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { ProductCard } from '../components/ui/ProductCard';
import { STYLES, ROOM_TYPES } from '../data/mockProducts';
import { formatVND } from '../utils/format';
import { getProducts, getCategories } from '../api/products';
import type { Product, Category } from '../types';

const SORT_OPTIONS = [
  { value: 'newest',    label: 'Mới nhất' },
  { value: 'price_asc', label: 'Giá: Thấp → Cao' },
  { value: 'price_desc', label: 'Giá: Cao → Thấp' },
  { value: 'rating',   label: 'Đánh giá cao' },
  { value: 'sold',     label: 'Bán chạy nhất' },
];

const LIMIT = 20;

export function ShopPage() {
  const [params, setParams] = useSearchParams();
  const [showFilter, setShowFilter] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState<Category[]>([]);

  const q          = params.get('q') ?? '';
  const roomType   = params.get('roomType') ?? 'all';
  const style      = params.get('style') ?? '';
  const category   = params.get('category') ?? '';
  const sortBy     = (params.get('sort') ?? 'newest') as 'newest' | 'price_asc' | 'price_desc' | 'rating' | 'sold';
  const maxPriceParam = params.get('maxPrice');
  const maxPrice   = Number(maxPriceParam ?? 50000000);
  const page       = Number(params.get('page') ?? 1);

  const set = (key: string, val: string) => {
    const next = new URLSearchParams(params);
    if (val) next.set(key, val); else next.delete(key);
    if (key !== 'page') next.delete('page'); // reset về trang 1 khi đổi filter
    setParams(next);
  };

  // Load categories 1 lần
  useEffect(() => {
    getCategories().then(setCategories).catch(console.error);
  }, []);

  // Load products khi filter thay đổi
  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getProducts({
        q: q || undefined,
        category: category || undefined,
        style: style || undefined,
        roomType: roomType !== 'all' ? roomType : undefined,
        maxPrice: maxPriceParam ? maxPrice : undefined,
        sortBy,
        page,
        limit: LIMIT,
      });
      setProducts(result.products);
      setTotal(result.meta.total);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [q, roomType, style, category, maxPriceParam, sortBy, page]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  const totalPages = Math.ceil(total / LIMIT);
  const hasFilters = !!(q || (roomType !== 'all') || style || category);

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {q ? `Kết quả: "${q}"` : 'Cửa hàng nội thất'}
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            {loading ? 'Đang tải...' : `${total} sản phẩm`}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={sortBy}
            onChange={e => set('sort', e.target.value)}
            className="input w-auto text-sm"
          >
            {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <button
            className="btn btn-outline btn-sm md:hidden gap-2"
            onClick={() => setShowFilter(v => !v)}
          >
            <SlidersHorizontal size={16} />
            Lọc
          </button>
        </div>
      </div>

      <div className="flex gap-6">
        {/* Sidebar Filter */}
        <aside className={`shrink-0 w-56 ${showFilter ? 'block' : 'hidden'} md:block`}>
          <div className="card p-4 sticky top-20 space-y-5">
            {hasFilters && (
              <div className="flex flex-wrap gap-1">
                {q && (
                  <span className="badge bg-primary-100 text-primary-700 gap-1 cursor-pointer" onClick={() => set('q', '')}>
                    "{q}" <X size={10} />
                  </span>
                )}
                {style && (
                  <span className="badge bg-primary-100 text-primary-700 gap-1 cursor-pointer" onClick={() => set('style', '')}>
                    {style} <X size={10} />
                  </span>
                )}
              </div>
            )}

            {/* Room type */}
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Loại phòng</p>
              <div className="space-y-1">
                {ROOM_TYPES.map(rt => (
                  <button
                    key={rt.value}
                    onClick={() => set('roomType', rt.value)}
                    className={`w-full text-left px-3 py-1.5 rounded-lg text-sm transition ${
                      roomType === rt.value
                        ? 'bg-primary-50 text-primary-700 font-medium'
                        : 'text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    {rt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Category */}
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Danh mục</p>
              <div className="space-y-1">
                <button
                  onClick={() => set('category', '')}
                  className={`w-full text-left px-3 py-1.5 rounded-lg text-sm transition ${
                    !category ? 'bg-primary-50 text-primary-700 font-medium' : 'text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  Tất cả
                </button>
                {categories.map(c => (
                  <button
                    key={c.slug}
                    onClick={() => set('category', c.slug)}
                    className={`w-full text-left px-3 py-1.5 rounded-lg text-sm transition ${
                      category === c.slug ? 'bg-primary-50 text-primary-700 font-medium' : 'text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Style */}
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Phong cách</p>
              <div className="flex flex-wrap gap-1.5">
                {STYLES.map(s => (
                  <button
                    key={s}
                    onClick={() => set('style', style === s ? '' : s)}
                    className={`px-2.5 py-1 rounded-full text-xs border transition ${
                      style === s
                        ? 'bg-primary-600 text-white border-primary-600'
                        : 'border-gray-200 text-gray-600 hover:border-primary-400'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {/* Price */}
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                Giá tối đa: <span className="text-primary-600">{formatVND(maxPrice)}</span>
              </p>
              <input
                type="range"
                min={500000} max={50000000} step={500000}
                value={maxPrice}
                onChange={e => set('maxPrice', e.target.value)}
                className="w-full accent-primary-600"
              />
              <div className="flex justify-between text-xs text-gray-400 mt-1">
                <span>500K</span><span>50tr</span>
              </div>
            </div>
          </div>
        </aside>

        {/* Product Grid */}
        <div className="flex-1 min-w-0">
          {loading ? (
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="card aspect-[3/4] animate-pulse bg-gray-100" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-20 text-gray-400">
              <Search size={48} className="mx-auto text-gray-300 mb-4" />
              <p className="font-medium">Không tìm thấy sản phẩm phù hợp</p>
              <p className="text-sm mt-1">Thử thay đổi bộ lọc</p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {products.map(p => <ProductCard key={p.id} product={p} />)}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-8">
                  <button
                    onClick={() => set('page', String(page - 1))}
                    disabled={page <= 1}
                    className="p-2 rounded-lg border border-gray-200 disabled:opacity-40 hover:bg-gray-50"
                  >
                    <ChevronLeft size={18} />
                  </button>

                  {Array.from({ length: totalPages }, (_, i) => i + 1)
                    .filter(p => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
                    .reduce<(number | '...')[]>((acc, p, i, arr) => {
                      if (i > 0 && typeof arr[i - 1] === 'number' && p - (arr[i - 1] as number) > 1) acc.push('...');
                      acc.push(p);
                      return acc;
                    }, [])
                    .map((p, i) =>
                      p === '...' ? (
                        <span key={`dots-${i}`} className="px-2 text-gray-400">…</span>
                      ) : (
                        <button
                          key={p}
                          onClick={() => set('page', String(p))}
                          className={`w-9 h-9 rounded-lg text-sm font-medium transition ${
                            page === p
                              ? 'bg-primary-600 text-white'
                              : 'border border-gray-200 hover:bg-gray-50'
                          }`}
                        >
                          {p}
                        </button>
                      )
                    )}

                  <button
                    onClick={() => set('page', String(page + 1))}
                    disabled={page >= totalPages}
                    className="p-2 rounded-lg border border-gray-200 disabled:opacity-40 hover:bg-gray-50"
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
