import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Store, Package, TrendingUp, ShoppingBag,
  Plus, Edit2, Trash2, Eye, ChevronRight, X, Check, Lock
} from 'lucide-react';
import { formatVND } from '../utils/format';
import { useAuthStore } from '../store/authStore';
import { getCategories } from '../api/products';
import {
  getMySeller, registerSeller, getSellerStats, getMyProducts,
  addProduct, updateProduct, deleteProduct,
} from '../api/sellers';
import type { SellerStore, SellerStats, SellerProduct, ProductInput } from '../api/sellers';
import type { Category } from '../types';

const STYLES = ['Scandinavian', 'Industrial', 'Japandi', 'Wabi-sabi', 'Modern', 'Classic'];

// ─── Product Form Modal ───────────────────────────────────────────────────────

interface ProductFormProps {
  categories: Category[];
  initial?: Partial<ProductInput & { id: string }>;
  onSave: (data: ProductInput) => Promise<void>;
  onClose: () => void;
}

function ProductForm({ categories, initial, onSave, onClose }: ProductFormProps) {
  const [form, setForm] = useState<ProductInput>({
    name: initial?.name ?? '',
    categoryId: initial?.categoryId ?? (categories[0]?.id ?? ''),
    price: initial?.price ?? 0,
    salePrice: initial?.salePrice ?? undefined,
    description: initial?.description ?? '',
    style: initial?.style ?? '',
    material: initial?.material ?? '',
    widthCm: initial?.widthCm ?? undefined,
    depthCm: initial?.depthCm ?? undefined,
    heightCm: initial?.heightCm ?? undefined,
    model3dUrl: initial?.model3dUrl ?? '',
    stock: initial?.stock ?? 0,
    images: initial?.images ?? [{ url: '', isPrimary: true }],
    variants: initial?.variants ?? [],
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (k: keyof ProductInput, v: unknown) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) { setError('Tên sản phẩm là bắt buộc.'); return; }
    if (!form.categoryId) { setError('Chọn danh mục.'); return; }
    if (form.price <= 0) { setError('Giá phải lớn hơn 0.'); return; }
    const images = form.images.filter(img => img.url.trim());
    if (images.length === 0) { setError('Cần ít nhất 1 ảnh sản phẩm.'); return; }

    setSaving(true);
    setError('');
    try {
      await onSave({ ...form, images });
      onClose();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })
        ?.response?.data?.error?.message ?? 'Lỗi khi lưu sản phẩm.';
      setError(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 overflow-y-auto py-8 px-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl">
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <h2 className="text-lg font-bold">{initial?.id ? 'Sửa sản phẩm' : 'Thêm sản phẩm mới'}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tên sản phẩm *</label>
            <input value={form.name} onChange={e => set('name', e.target.value)} className="input w-full" placeholder="VD: Sofa Nordic 3 chỗ" />
          </div>

          {/* Category + Style */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Danh mục *</label>
              <select value={form.categoryId} onChange={e => set('categoryId', e.target.value)} className="input w-full">
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Phong cách</label>
              <select value={form.style} onChange={e => set('style', e.target.value)} className="input w-full">
                <option value="">-- Chọn --</option>
                {STYLES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>

          {/* Price + Sale price + Stock */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Giá (₫) *</label>
              <input type="number" value={form.price || ''} onChange={e => set('price', Number(e.target.value))} className="input w-full" min={0} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Giá KM (₫)</label>
              <input type="number" value={form.salePrice ?? ''} onChange={e => set('salePrice', e.target.value ? Number(e.target.value) : undefined)} className="input w-full" min={0} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tồn kho *</label>
              <input type="number" value={form.stock || ''} onChange={e => set('stock', Number(e.target.value))} className="input w-full" min={0} />
            </div>
          </div>

          {/* Material */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Chất liệu</label>
            <input value={form.material} onChange={e => set('material', e.target.value)} className="input w-full" placeholder="VD: Gỗ sồi, Vải linen" />
          </div>

          {/* Dimensions */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Rộng (cm)</label>
              <input type="number" value={form.widthCm ?? ''} onChange={e => set('widthCm', e.target.value ? Number(e.target.value) : undefined)} className="input w-full" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Sâu (cm)</label>
              <input type="number" value={form.depthCm ?? ''} onChange={e => set('depthCm', e.target.value ? Number(e.target.value) : undefined)} className="input w-full" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Cao (cm)</label>
              <input type="number" value={form.heightCm ?? ''} onChange={e => set('heightCm', e.target.value ? Number(e.target.value) : undefined)} className="input w-full" />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Mô tả</label>
            <textarea value={form.description} onChange={e => set('description', e.target.value)} className="input w-full h-20 resize-none" />
          </div>

          {/* Images */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-sm font-medium text-gray-700">URL ảnh *</label>
              <button type="button" onClick={() => set('images', [...form.images, { url: '', isPrimary: false }])}
                className="text-xs text-primary-600 hover:underline">+ Thêm ảnh</button>
            </div>
            <div className="space-y-2">
              {form.images.map((img, i) => (
                <div key={i} className="flex gap-2 items-center">
                  <input
                    value={img.url}
                    onChange={e => {
                      const imgs = [...form.images];
                      imgs[i] = { ...imgs[i], url: e.target.value };
                      set('images', imgs);
                    }}
                    className="input flex-1 text-sm"
                    placeholder="https://..."
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const imgs = form.images.map((im, j) => ({ ...im, isPrimary: j === i }));
                      set('images', imgs);
                    }}
                    title="Đặt làm ảnh chính"
                    className={`p-1.5 rounded-lg transition ${img.isPrimary ? 'text-primary-600 bg-primary-50' : 'text-gray-400 hover:text-primary-500'}`}
                  >
                    <Check size={14} />
                  </button>
                  {form.images.length > 1 && (
                    <button type="button" onClick={() => set('images', form.images.filter((_, j) => j !== i))}
                      className="text-gray-400 hover:text-red-500"><X size={14} /></button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {error && <p className="text-sm text-red-500">{error}</p>}

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn btn-outline flex-1">Hủy</button>
            <button type="submit" disabled={saving} className="btn btn-primary flex-1 disabled:opacity-60">
              {saving ? 'Đang lưu...' : (initial?.id ? 'Cập nhật' : 'Thêm sản phẩm')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Register Form ────────────────────────────────────────────────────────────

function RegisterSellerForm({ onSuccess }: { onSuccess: (s: SellerStore) => void }) {
  const [shopName, setShopName] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopName.trim()) { setError('Tên gian hàng là bắt buộc.'); return; }
    setLoading(true);
    setError('');
    try {
      const seller = await registerSeller(shopName.trim(), description || undefined);
      onSuccess(seller as unknown as SellerStore);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })
        ?.response?.data?.error?.message ?? 'Đăng ký thất bại.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto">
      <div className="card p-8 text-center mb-6">
        <Store size={48} className="mx-auto text-primary-400 mb-4" />
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Mở gian hàng</h2>
        <p className="text-gray-500 text-sm">Đăng ký để bắt đầu bán sản phẩm nội thất của bạn</p>
      </div>
      <form onSubmit={handleSubmit} className="card p-6 space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Tên gian hàng *</label>
          <input value={shopName} onChange={e => setShopName(e.target.value)} className="input w-full" placeholder="VD: Nội Thất Xanh" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Mô tả</label>
          <textarea value={description} onChange={e => setDescription(e.target.value)} className="input w-full h-24 resize-none" placeholder="Mô tả ngắn về gian hàng của bạn..." />
        </div>
        {error && <p className="text-sm text-red-500">{error}</p>}
        <button type="submit" disabled={loading} className="btn btn-primary w-full disabled:opacity-60">
          {loading ? 'Đang đăng ký...' : 'Đăng ký gian hàng'}
        </button>
      </form>
    </div>
  );
}

// ─── Main Dashboard ───────────────────────────────────────────────────────────

export function SellerDashboardPage() {
  const user = useAuthStore(s => s.user);
  const [seller, setSeller] = useState<SellerStore | null | undefined>(undefined);
  const [stats, setStats] = useState<SellerStats | null>(null);
  const [products, setProducts] = useState<SellerProduct[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'overview' | 'products'>('overview');
  const [categories, setCategories] = useState<Category[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editProduct, setEditProduct] = useState<(SellerProduct & Partial<ProductInput>) | null>(null);

  const loadData = useCallback(async () => {
    const [store, cats] = await Promise.all([getMySeller(), getCategories()]);
    setSeller(store as SellerStore | null);
    setCategories(cats);

    if (store) {
      const [st, prods] = await Promise.all([getSellerStats(), getMyProducts()]);
      setStats(st);
      setProducts(prods.products);
      setTotal(prods.total);
    }
    setLoading(false);
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const handleAddProduct = async (data: ProductInput) => {
    await addProduct(data);
    const prods = await getMyProducts();
    setProducts(prods.products);
    setTotal(prods.total);
    const st = await getSellerStats();
    setStats(st);
  };

  const handleUpdateProduct = async (data: ProductInput) => {
    if (!editProduct) return;
    await updateProduct(editProduct.id, data);
    const prods = await getMyProducts();
    setProducts(prods.products);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Ẩn sản phẩm này?')) return;
    await deleteProduct(id);
    setProducts(prev => prev.filter(p => p.id !== id));
    setTotal(t => t - 1);
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-12 text-center">
        <div className="animate-pulse text-gray-400">Đang tải...</div>
      </div>
    );
  }

  // Not logged in
  if (!user) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <Lock size={48} className="mx-auto text-gray-400 mb-4" />
        <h2 className="text-xl font-bold text-gray-700">Vui lòng đăng nhập</h2>
        <Link to="/login" className="btn btn-primary mt-4">Đăng nhập</Link>
      </div>
    );
  }

  // Not seller yet
  if (!seller) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-8">
        <RegisterSellerForm onSuccess={s => { setSeller(s); loadData(); }} />
      </div>
    );
  }

  // Pending approval
  if (seller.status === 'pending') {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <p className="text-5xl mb-4">⏳</p>
        <h2 className="text-xl font-bold text-gray-900">{seller.shopName}</h2>
        <p className="text-gray-500 mt-2">Gian hàng đang chờ được duyệt bởi admin.</p>
        <p className="text-sm text-gray-400 mt-1">Bạn sẽ nhận thông báo khi gian hàng được kích hoạt.</p>
      </div>
    );
  }

  // Suspended
  if (seller.status === 'suspended') {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <p className="text-5xl mb-4">🚫</p>
        <h2 className="text-xl font-bold text-gray-900">{seller.shopName}</h2>
        <p className="text-gray-500 mt-2">Gian hàng đã bị tạm khóa. Liên hệ admin để biết thêm.</p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{seller.shopName}</h1>
          <Link to={`/seller/${seller.slug}`} className="text-sm text-primary-600 hover:underline flex items-center gap-1 mt-0.5">
            Xem trang gian hàng <ChevronRight size={14} />
          </Link>
        </div>
        <div className="flex items-center gap-2">
          <span className="badge bg-green-100 text-green-700 text-xs px-2 py-1 rounded-full">Đang hoạt động</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 border-b border-gray-200 overflow-x-auto">
        {(['overview', 'products', 'orders', 'coupons'] as const).map(t => (
          <button
            key={t}
            onClick={() => setTab(t as any)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 whitespace-nowrap transition ${
              tab === t ? 'border-primary-600 text-primary-700' : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {t === 'overview' ? 'Tổng quan' : t === 'products' ? 'Sản phẩm' : t === 'orders' ? 'Doanh thu' : 'Coupons'}
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {tab === 'overview' && stats && (
        <div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-8">
            {[
              { icon: Store, label: 'Gian hàng', value: '1/1', color: 'text-green-600 bg-green-50', tab: null },
              { icon: Package, label: 'Sản phẩm', value: `${stats.activeProducts}/${stats.totalProducts}`, color: 'text-purple-600 bg-purple-50', tab: 'products' },
              { icon: TrendingUp, label: 'Doanh thu', value: formatVND(stats.revenue), color: 'text-orange-600 bg-orange-50', tab: 'orders' },
            ].map(item => (
              <div 
                key={item.label} 
                onClick={() => item.tab ? setTab(item.tab as any) : null}
                className={`card p-4 text-left transition ${item.tab ? 'cursor-pointer hover:bg-gray-50 hover:shadow-md group' : ''}`}
              >
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center mb-3 ${item.color}`}>
                  <item.icon size={20} />
                </div>
                <p className="text-2xl font-bold text-gray-900">{item.value}</p>
                <p className="text-xs text-gray-500 mt-0.5 flex items-center gap-1">
                  {item.label}
                  {item.tab && <span className="text-primary-600 opacity-0 group-hover:opacity-100 transition">→</span>}
                </p>
              </div>
            ))}
          </div>

          <div className="card p-5">
            <h3 className="font-semibold text-gray-900 mb-3">Sản phẩm gần đây</h3>
            {products.slice(0, 5).length === 0 ? (
              <p className="text-gray-400 text-sm">Chưa có sản phẩm nào.</p>
            ) : (
              <div className="space-y-2">
                {products.slice(0, 5).map(p => (
                  <div key={p.id} className="flex items-center gap-3 py-2 border-b border-gray-50 last:border-0">
                    {p.primaryImage
                      ? <img src={p.primaryImage} alt="" className="w-10 h-10 rounded-lg object-cover bg-gray-100" />
                      : <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center"><Package size={16} className="text-gray-400" /></div>
                    }
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{p.name}</p>
                      <p className="text-xs text-gray-400">{formatVND(p.price)}</p>
                    </div>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      p.status === 'active' ? 'bg-green-100 text-green-700' :
                      p.status === 'inactive' ? 'bg-red-100 text-red-600' : 'bg-gray-100 text-gray-500'
                    }`}>{p.status === 'active' ? 'Đang bán' : p.status === 'inactive' ? 'Đã ẩn' : 'Nháp'}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Products Tab */}
      {tab === 'products' && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-gray-500">{total} sản phẩm</p>
            <button onClick={() => { setEditProduct(null); setShowForm(true); }} className="btn btn-primary btn-sm gap-1.5">
              <Plus size={15} /> Thêm sản phẩm
            </button>
          </div>

          {products.length === 0 ? (
            <div className="card p-16 text-center text-gray-400">
              <Package size={48} className="mx-auto mb-3 opacity-30" />
              <p>Chưa có sản phẩm nào. Hãy thêm sản phẩm đầu tiên!</p>
            </div>
          ) : (
            <div className="card overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wide">
                  <tr>
                    <th className="text-left px-4 py-3">Sản phẩm</th>
                    <th className="text-left px-4 py-3 hidden md:table-cell">Danh mục</th>
                    <th className="text-right px-4 py-3">Giá</th>
                    <th className="text-right px-4 py-3 hidden md:table-cell">Tồn kho</th>
                    <th className="text-center px-4 py-3">Trạng thái</th>
                    <th className="px-4 py-3"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {products.map(p => (
                    <tr key={p.id} className="hover:bg-gray-50 transition">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {p.primaryImage
                            ? <img src={p.primaryImage} alt="" className="w-10 h-10 rounded-lg object-cover bg-gray-100 shrink-0" />
                            : <div className="w-10 h-10 rounded-lg bg-gray-100 shrink-0 flex items-center justify-center"><Package size={14} className="text-gray-400" /></div>
                          }
                          <span className="font-medium text-gray-900 line-clamp-1">{p.name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-gray-500 hidden md:table-cell">{p.categoryName}</td>
                      <td className="px-4 py-3 text-right font-medium">{formatVND(p.price)}</td>
                      <td className="px-4 py-3 text-right text-gray-600 hidden md:table-cell">{p.stock}</td>
                      <td className="px-4 py-3 text-center">
                        <span className={`text-xs px-2 py-0.5 rounded-full ${
                          p.status === 'active' ? 'bg-green-100 text-green-700' :
                          p.status === 'inactive' ? 'bg-red-100 text-red-600' : 'bg-gray-100 text-gray-500'
                        }`}>{p.status === 'active' ? 'Đang bán' : p.status === 'inactive' ? 'Đã ẩn' : 'Nháp'}</span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <Link to={`/product/${p.slug}`} className="p-1.5 rounded-lg text-gray-400 hover:text-primary-600 hover:bg-primary-50 transition" title="Xem">
                            <Eye size={14} />
                          </Link>
                          <button
                            onClick={() => { setEditProduct(p); setShowForm(true); }}
                            className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition"
                            title="Sửa"
                          >
                            <Edit2 size={14} />
                          </button>
                          <button
                            onClick={() => handleDelete(p.id)}
                            className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition"
                            title="Ẩn"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Orders Tab Placeholder */}
      {tab === 'orders' && (
        <div className="card p-12 text-center">
          <ShoppingBag size={48} className="mx-auto text-gray-300 mb-4" />
          <h2 className="text-xl font-bold text-gray-800 mb-2">Quản lý đơn hàng & Doanh thu</h2>
          <p className="text-gray-500 max-w-md mx-auto">
            Tính năng thống kê doanh thu và quản lý đơn hàng của gian hàng đang được phát triển.
          </p>
        </div>
      )}

      {/* Coupons Tab Placeholder */}
      {tab === 'coupons' && (
        <div className="card p-12 text-center">
          <Store size={48} className="mx-auto text-gray-300 mb-4" />
          <h2 className="text-xl font-bold text-gray-800 mb-2">Mã giảm giá (Coupons)</h2>
          <p className="text-gray-500 max-w-md mx-auto">
            Tính năng tạo và quản lý mã giảm giá áp dụng riêng cho sản phẩm của shop đang được phát triển.
          </p>
        </div>
      )}

      {/* Product Form Modal */}
      {showForm && (
        <ProductForm
          categories={categories}
          initial={editProduct ? {
            id: editProduct.id,
            name: editProduct.name,
            categoryId: categories.find(c => c.name === editProduct.categoryName)?.id ?? '',
            price: editProduct.price,
            salePrice: editProduct.salePrice,
            stock: editProduct.stock,
            images: editProduct.primaryImage ? [{ url: editProduct.primaryImage, isPrimary: true }] : [],
          } : undefined}
          onSave={editProduct ? handleUpdateProduct : handleAddProduct}
          onClose={() => { setShowForm(false); setEditProduct(null); }}
        />
      )}
    </div>
  );
}
