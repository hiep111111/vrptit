import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Users, Store, Package, ShoppingBag, TrendingUp,
  CheckCircle, XCircle, Eye, ToggleLeft, ToggleRight, Plus, X, Pencil, Star, Lock
} from 'lucide-react';
import { formatVND } from '../utils/format';
import { useAuthStore } from '../store/authStore';
import {
  getAdminStats, getAdminSellers, updateSellerStatus,
  getAdminProducts, updateProductStatus, updateAdminProduct,
  getAdminCoupons, createCoupon, toggleCoupon,
  getProductImages, addProductImage, deleteProductImage, setImagePrimary, uploadImage,
  getAdminCategories, createAdminProduct,
} from '../api/admin';
import type { AdminStats, AdminSeller, AdminProduct, AdminCoupon, CouponInput, AdminProductInput, ProductImage, AdminCategory, ProductCreateInput } from '../api/admin';

type Tab = 'overview' | 'sellers' | 'products' | 'coupons' | 'users' | 'orders';

const STATUS_LABEL: Record<string, string> = {
  pending: 'Chờ duyệt', active: 'Hoạt động', suspended: 'Tạm khóa',
  draft: 'Nháp', inactive: 'Đã ẩn',
};

const STATUS_COLOR: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-700',
  active: 'bg-green-100 text-green-700',
  suspended: 'bg-red-100 text-red-600',
  draft: 'bg-gray-100 text-gray-500',
  inactive: 'bg-red-100 text-red-600',
};

// ─── Product Edit Form ────────────────────────────────────────────────────────

function ProductEditForm({ product, onSave, onClose }: {
  product: AdminProduct;
  onSave: (id: string, data: AdminProductInput) => Promise<void>;
  onClose: () => void;
}) {
  const [form, setForm] = useState<AdminProductInput>({
    name: product.name,
    price: product.price,
    salePrice: product.salePrice ?? undefined,
    description: product.description ?? '',
  });
  const [images, setImages] = useState<ProductImage[]>([]);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (k: keyof AdminProductInput, v: unknown) => setForm(f => ({ ...f, [k]: v }));

  // Load ảnh khi mở modal
  useEffect(() => {
    let cancelled = false;
    getProductImages(product.id)
      .then(imgs => { if (!cancelled) setImages(imgs); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [product.id]);

  const handleUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        const url = await uploadImage(file);
        const isFirst = images.length === 0;
        const img = await addProductImage(product.id, url, isFirst);
        setImages(prev => [...prev, img]);
      }
    } catch {
      setError('Lỗi upload ảnh.');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (img: ProductImage) => {
    try {
      await deleteProductImage(product.id, img.id);
      setImages(prev => prev.filter(i => i.id !== img.id));
    } catch {
      setError('Lỗi xóa ảnh.');
    }
  };

  const handleSetPrimary = async (img: ProductImage) => {
    try {
      await setImagePrimary(product.id, img.id);
      setImages(prev => prev.map(i => ({ ...i, isPrimary: i.id === img.id })));
    } catch {
      setError('Lỗi đặt ảnh chính.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name?.trim()) { setError('Tên sản phẩm là bắt buộc.'); return; }
    if (!form.price || form.price <= 0) { setError('Giá phải lớn hơn 0.'); return; }
    setSaving(true);
    setError('');
    try {
      await onSave(product.id, {
        name: form.name.trim(),
        price: form.price,
        salePrice: form.salePrice || null,
        description: form.description?.trim() || undefined,
      });
      onClose();
    } catch {
      setError('Lỗi khi lưu sản phẩm.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-gray-100 sticky top-0 bg-white z-10">
          <h2 className="text-lg font-bold">Chỉnh sửa sản phẩm</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
        </div>

        <div className="p-5 space-y-5">
          {/* ── Ảnh sản phẩm ── */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium text-gray-700">Ảnh sản phẩm</label>
              <span className="text-xs text-gray-400 flex items-center gap-1">{images.length} ảnh · <Star size={10} fill="currentColor" className="text-yellow-400" /> = ảnh chính</span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {images.map(img => (
                <div key={img.id} className="relative group aspect-square rounded-xl overflow-hidden bg-gray-100 border-2 border-transparent"
                  style={img.isPrimary ? { borderColor: '#f59e0b' } : {}}>
                  <img src={img.url} alt="" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleSetPrimary(img)}
                      title="Đặt làm ảnh chính"
                      className="w-7 h-7 rounded-full bg-yellow-400 text-white flex items-center justify-center text-xs font-bold hover:bg-yellow-500"
                    ><Star size={12} fill="currentColor" /></button>
                    <button
                      type="button"
                      onClick={() => handleDelete(img)}
                      title="Xóa ảnh"
                      className="w-7 h-7 rounded-full bg-red-500 text-white flex items-center justify-center hover:bg-red-600"
                    ><X size={12} /></button>
                  </div>
                  {img.isPrimary && (
                    <div className="absolute top-1 left-1 bg-yellow-400 text-white text-[10px] font-bold px-1.5 py-0.5 rounded">
                      Chính
                    </div>
                  )}
                </div>
              ))}

              {/* Nút upload */}
              <label className="aspect-square rounded-xl border-2 border-dashed border-gray-300 hover:border-primary-400 hover:bg-primary-50 transition cursor-pointer flex flex-col items-center justify-center gap-1 text-gray-400 hover:text-primary-600">
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={e => handleUpload(e.target.files)}
                  disabled={uploading}
                />
                {uploading
                  ? <div className="w-5 h-5 border-2 border-primary-400 border-t-transparent rounded-full animate-spin" />
                  : <><Plus size={20} /><span className="text-xs">Thêm ảnh</span></>
                }
              </label>
            </div>
            <p className="text-xs text-gray-400 mt-1.5">Hover vào ảnh để xóa hoặc đặt làm ảnh chính. Tối đa 8MB/ảnh.</p>
          </div>

          {/* ── Thông tin ── */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tên sản phẩm *</label>
              <input value={form.name ?? ''} onChange={e => set('name', e.target.value)} className="input w-full" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Giá gốc (₫) *</label>
                <input type="number" min={0} value={form.price ?? ''} onChange={e => set('price', Number(e.target.value))} className="input w-full" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Giá khuyến mãi (₫)</label>
                <input type="number" min={0} value={form.salePrice ?? ''} onChange={e => set('salePrice', e.target.value ? Number(e.target.value) : undefined)} className="input w-full" placeholder="Để trống nếu không có" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Mô tả</label>
              <textarea value={form.description ?? ''} onChange={e => set('description', e.target.value)} rows={3} className="input w-full resize-none" />
            </div>
            {error && <p className="text-sm text-red-500">{error}</p>}
            <div className="flex gap-3 pt-1">
              <button type="button" onClick={onClose} className="btn btn-outline flex-1">Hủy</button>
              <button type="submit" disabled={saving} className="btn btn-primary flex-1 disabled:opacity-60">
                {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

// ─── Product Create Form ──────────────────────────────────────────────────────

function ProductCreateForm({ sellers, onSave, onClose }: {
  sellers: AdminSeller[];
  onSave: (product: AdminProduct) => void;
  onClose: () => void;
}) {
  const [form, setForm] = useState<ProductCreateInput>({
    name: '',
    sellerId: sellers[0]?.id ?? '',
    categoryId: '',
    price: 0,
    stock: 0,
    status: 'active',
  });
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    getAdminCategories().then(setCategories).catch(() => {});
  }, []);

  const set = (k: keyof ProductCreateInput, v: unknown) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) { setError('Tên sản phẩm là bắt buộc.'); return; }
    if (!form.price || form.price <= 0) { setError('Giá phải lớn hơn 0.'); return; }
    if (!form.sellerId) { setError('Chọn gian hàng.'); return; }
    if (!form.categoryId) { setError('Chọn danh mục.'); return; }
    setSaving(true);
    setError('');
    try {
      const product = await createAdminProduct({
        ...form,
        name: form.name.trim(),
        salePrice: form.salePrice || undefined,
        description: form.description?.trim() || undefined,
      });
      onSave(product);
      onClose();
    } catch {
      setError('Lỗi khi tạo sản phẩm.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-gray-100 sticky top-0 bg-white z-10">
          <h2 className="text-lg font-bold">Thêm sản phẩm mới</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tên sản phẩm *</label>
            <input
              value={form.name}
              onChange={e => set('name', e.target.value)}
              className="input w-full"
              placeholder="VD: Sofa Armand 3 chỗ"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Gian hàng *</label>
              <select value={form.sellerId} onChange={e => set('sellerId', e.target.value)} className="input w-full">
                {sellers.filter(s => s.status === 'active').map(s => (
                  <option key={s.id} value={s.id}>{s.shopName}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Danh mục *</label>
              <select value={form.categoryId} onChange={e => set('categoryId', e.target.value)} className="input w-full">
                <option value="">-- Chọn danh mục --</option>
                {categories.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Giá gốc (₫) *</label>
              <input
                type="number" min={0}
                value={form.price || ''}
                onChange={e => set('price', Number(e.target.value))}
                className="input w-full"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Giá khuyến mãi (₫)</label>
              <input
                type="number" min={0}
                value={form.salePrice ?? ''}
                onChange={e => set('salePrice', e.target.value ? Number(e.target.value) : undefined)}
                className="input w-full"
                placeholder="Để trống nếu không có"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tồn kho</label>
              <input
                type="number" min={0}
                value={form.stock ?? 0}
                onChange={e => set('stock', Number(e.target.value))}
                className="input w-full"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Trạng thái</label>
              <select value={form.status ?? 'active'} onChange={e => set('status', e.target.value)} className="input w-full">
                <option value="active">Công khai</option>
                <option value="draft">Nháp</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Mô tả</label>
            <textarea
              value={form.description ?? ''}
              onChange={e => set('description', e.target.value)}
              rows={3}
              className="input w-full resize-none"
              placeholder="Mô tả ngắn về sản phẩm..."
            />
          </div>

          <p className="text-xs text-gray-400 flex items-center gap-1">Sau khi tạo, bạn có thể thêm ảnh bằng nút chỉnh sửa <Pencil size={12} /> trong bảng sản phẩm.</p>

          {error && <p className="text-sm text-red-500">{error}</p>}
          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose} className="btn btn-outline flex-1">Hủy</button>
            <button type="submit" disabled={saving} className="btn btn-primary flex-1 disabled:opacity-60">
              {saving ? 'Đang tạo...' : 'Tạo sản phẩm'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Coupon Form ──────────────────────────────────────────────────────────────

function CouponForm({ onSave, onClose }: { onSave: (d: CouponInput) => Promise<void>; onClose: () => void }) {
  const [form, setForm] = useState<CouponInput>({ code: '', type: 'percentage', value: 0 });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (k: keyof CouponInput, v: unknown) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.code.trim()) { setError('Mã coupon là bắt buộc.'); return; }
    if (!form.value) { setError('Giá trị giảm là bắt buộc.'); return; }
    setSaving(true);
    setError('');
    try {
      await onSave(form);
      onClose();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })
        ?.response?.data?.error?.message ?? 'Lỗi khi tạo coupon.';
      setError(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <h2 className="text-lg font-bold">Tạo mã giảm giá</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Mã coupon *</label>
            <input value={form.code} onChange={e => set('code', e.target.value.toUpperCase())} className="input w-full font-mono" placeholder="VD: SALE20" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Loại *</label>
              <select value={form.type} onChange={e => set('type', e.target.value)} className="input w-full">
                <option value="percentage">Phần trăm (%)</option>
                <option value="fixed">Số tiền cố định (₫)</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Giá trị * {form.type === 'percentage' ? '(%)' : '(₫)'}
              </label>
              <input type="number" value={form.value || ''} onChange={e => set('value', Number(e.target.value))} className="input w-full" min={0} max={form.type === 'percentage' ? 100 : undefined} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Đơn tối thiểu (₫)</label>
              <input type="number" value={form.minOrderAmount ?? ''} onChange={e => set('minOrderAmount', e.target.value ? Number(e.target.value) : undefined)} className="input w-full" min={0} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Giới hạn lượt dùng</label>
              <input type="number" value={form.maxUses ?? ''} onChange={e => set('maxUses', e.target.value ? Number(e.target.value) : undefined)} className="input w-full" min={1} />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Ngày hết hạn</label>
            <input type="datetime-local" value={form.expiresAt ?? ''} onChange={e => set('expiresAt', e.target.value || undefined)} className="input w-full" />
          </div>
          {error && <p className="text-sm text-red-500">{error}</p>}
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn btn-outline flex-1">Hủy</button>
            <button type="submit" disabled={saving} className="btn btn-primary flex-1 disabled:opacity-60">
              {saving ? 'Đang tạo...' : 'Tạo coupon'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Main AdminDashboard ──────────────────────────────────────────────────────

export function AdminDashboard() {
  const user = useAuthStore(s => s.user);
  const [tab, setTab] = useState<Tab>('overview');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [sellers, setSellers] = useState<AdminSeller[]>([]);
  const [sellerFilter, setSellerFilter] = useState('');
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [productTotal, setProductTotal] = useState(0);
  const [coupons, setCoupons] = useState<AdminCoupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCouponForm, setShowCouponForm] = useState(false);
  const [showCreateProduct, setShowCreateProduct] = useState(false);
  const [editingProduct, setEditingProduct] = useState<AdminProduct | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [s, sels, prods, coups] = await Promise.all([
        getAdminStats(),
        getAdminSellers(),
        getAdminProducts(),
        getAdminCoupons(),
      ]);
      setStats(s);
      setSellers(sels);
      setProducts(prods.products);
      setProductTotal(prods.total);
      setCoupons(coups);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);

  const handleSellerStatus = async (id: string, status: 'active' | 'suspended' | 'pending') => {
    await updateSellerStatus(id, status);
    setSellers(prev => prev.map(s => s.id === id ? { ...s, status } : s));
  };

  const handleProductStatus = async (id: string, current: string) => {
    const next = current === 'active' ? 'inactive' : 'active';
    await updateProductStatus(id, next as 'active' | 'inactive');
    setProducts(prev => prev.map(p => p.id === id ? { ...p, status: next } : p));
  };

  const handleUpdateProduct = async (id: string, data: AdminProductInput) => {
    await updateAdminProduct(id, data);
    setProducts(prev => prev.map(p => p.id === id ? {
      ...p,
      name: data.name ?? p.name,
      price: data.price ?? p.price,
      salePrice: data.salePrice ?? p.salePrice,
      description: data.description ?? p.description,
      primaryImage: data.primaryImage ?? p.primaryImage,
    } : p));
  };

  const handleProductCreated = (product: AdminProduct) => {
    setProducts(prev => [product, ...prev]);
    setProductTotal(prev => prev + 1);
  };

  const handleCreateCoupon = async (data: CouponInput) => {
    const coupon = await createCoupon(data);
    setCoupons(prev => [coupon, ...prev]);
  };

  const handleToggleCoupon = async (id: string, current: boolean) => {
    await toggleCoupon(id, !current);
    setCoupons(prev => prev.map(c => c.id === id ? { ...c, isActive: !current } : c));
  };

  if (!user || user.role !== 'admin') {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <Lock size={48} className="mx-auto text-gray-400 mb-4" />
        <h2 className="text-xl font-bold text-gray-700">Không có quyền truy cập</h2>
        <Link to="/" className="btn btn-primary mt-4">Về trang chủ</Link>
      </div>
    );
  }

  if (loading) {
    return <div className="max-w-6xl mx-auto px-4 py-12 text-center text-gray-400 animate-pulse">Đang tải...</div>;
  }

  const filteredSellers = sellerFilter
    ? sellers.filter(s => s.status === sellerFilter)
    : sellers;

  const TABS: { key: Tab; label: string }[] = [
    { key: 'overview', label: 'Tổng quan' },
    { key: 'users', label: 'Người dùng' },
    { key: 'sellers', label: `Gian hàng${stats?.pendingSellers ? ` (${stats.pendingSellers})` : ''}` },
    { key: 'products', label: 'Sản phẩm' },
    { key: 'orders', label: 'Doanh thu' },
    { key: 'coupons', label: 'Coupons' },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 border-b border-gray-200 overflow-x-auto">
        {TABS.map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 whitespace-nowrap transition ${
              tab === t.key ? 'border-primary-600 text-primary-700' : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Overview */}
      {tab === 'overview' && stats && (
        <div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            {[
              { icon: Users, label: 'Người dùng', value: stats.totalUsers, color: 'text-blue-600 bg-blue-50', tab: 'users' },
              { icon: Store, label: 'Gian hàng', value: `${stats.activeSellers}/${stats.totalSellers}`, color: 'text-green-600 bg-green-50', tab: 'sellers' },
              { icon: Package, label: 'Sản phẩm', value: `${stats.activeProducts}/${stats.totalProducts}`, color: 'text-purple-600 bg-purple-50', tab: 'products' },
              { icon: TrendingUp, label: 'Doanh thu', value: formatVND(stats.totalRevenue), color: 'text-orange-600 bg-orange-50', tab: 'orders' },
            ].map(item => (
              <div 
                key={item.label} 
                onClick={() => setTab(item.tab as Tab)}
                className="group card p-4 cursor-pointer hover:bg-gray-50 hover:shadow-md transition text-left"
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
          {stats.pendingSellers > 0 && (
            <div className="card p-4 border-l-4 border-yellow-400 bg-yellow-50">
              <p className="text-sm font-medium text-yellow-800">
                Có {stats.pendingSellers} gian hàng đang chờ duyệt.
              </p>
              <button onClick={() => setTab('sellers')} className="text-sm text-yellow-700 underline mt-1">
                Xem ngay →
              </button>
            </div>
          )}
        </div>
      )}

      {/* Sellers */}
      {tab === 'sellers' && (
        <div>
          <div className="flex items-center gap-3 mb-4">
            <p className="text-sm text-gray-500 flex-1">{sellers.length} gian hàng</p>
            {(['', 'pending', 'active', 'suspended'] as const).map(s => (
              <button
                key={s}
                onClick={() => setSellerFilter(s)}
                className={`text-xs px-3 py-1.5 rounded-full border transition ${
                  sellerFilter === s ? 'bg-primary-600 text-white border-primary-600' : 'border-gray-200 text-gray-600 hover:border-primary-400'
                }`}
              >
                {s === '' ? 'Tất cả' : STATUS_LABEL[s]}
              </button>
            ))}
          </div>

          <div className="card overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wide">
                <tr>
                  <th className="text-left px-4 py-3">Gian hàng</th>
                  <th className="text-left px-4 py-3 hidden md:table-cell">Chủ sở hữu</th>
                  <th className="text-center px-4 py-3 hidden md:table-cell">Sản phẩm</th>
                  <th className="text-center px-4 py-3">Trạng thái</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredSellers.map(s => (
                  <tr key={s.id} className="hover:bg-gray-50 transition">
                    <td className="px-4 py-3">
                      <Link to={`/seller/${s.slug}`} className="font-medium text-gray-900 hover:text-primary-600">{s.shopName}</Link>
                    </td>
                    <td className="px-4 py-3 text-gray-500 hidden md:table-cell">
                      <p>{s.ownerName}</p>
                      <p className="text-xs">{s.ownerEmail}</p>
                    </td>
                    <td className="px-4 py-3 text-center text-gray-600 hidden md:table-cell">{s.productCount}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`text-xs px-2 py-0.5 rounded-full ${STATUS_COLOR[s.status] ?? 'bg-gray-100 text-gray-500'}`}>
                        {STATUS_LABEL[s.status] ?? s.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        {s.status === 'pending' && (
                          <>
                            <button onClick={() => handleSellerStatus(s.id, 'active')} title="Duyệt"
                              className="p-1.5 rounded-lg text-gray-400 hover:text-green-600 hover:bg-green-50 transition">
                              <CheckCircle size={16} />
                            </button>
                            <button onClick={() => handleSellerStatus(s.id, 'suspended')} title="Từ chối"
                              className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition">
                              <XCircle size={16} />
                            </button>
                          </>
                        )}
                        {s.status === 'active' && (
                          <button onClick={() => handleSellerStatus(s.id, 'suspended')} title="Tạm khóa"
                            className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition">
                            <XCircle size={16} />
                          </button>
                        )}
                        {s.status === 'suspended' && (
                          <button onClick={() => handleSellerStatus(s.id, 'active')} title="Kích hoạt lại"
                            className="p-1.5 rounded-lg text-gray-400 hover:text-green-600 hover:bg-green-50 transition">
                            <CheckCircle size={16} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredSellers.length === 0 && (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-400">Không có gian hàng nào.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Products */}
      {tab === 'products' && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-gray-500">{productTotal} sản phẩm</p>
            <button onClick={() => setShowCreateProduct(true)} className="btn btn-primary btn-sm gap-1.5">
              <Plus size={15} /> Thêm sản phẩm
            </button>
          </div>
          <div className="card overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wide">
                <tr>
                  <th className="text-left px-4 py-3">Sản phẩm</th>
                  <th className="text-left px-4 py-3 hidden md:table-cell">Gian hàng</th>
                  <th className="text-right px-4 py-3 hidden md:table-cell">Giá</th>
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
                          ? <img src={p.primaryImage} alt="" className="w-9 h-9 rounded-lg object-cover bg-gray-100 shrink-0" />
                          : <div className="w-9 h-9 rounded-lg bg-gray-100 shrink-0 flex items-center justify-center"><Package size={14} className="text-gray-300" /></div>
                        }
                        <Link to={`/product/${p.slug}`} className="font-medium text-gray-900 hover:text-primary-600 line-clamp-1">
                          {p.name}
                        </Link>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-500 hidden md:table-cell">
                      <Link to={`/seller/${p.sellerSlug}`} className="hover:text-primary-600">{p.sellerName}</Link>
                    </td>
                    <td className="px-4 py-3 text-right hidden md:table-cell">{formatVND(p.price)}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`text-xs px-2 py-0.5 rounded-full ${STATUS_COLOR[p.status] ?? 'bg-gray-100 text-gray-500'}`}>
                        {STATUS_LABEL[p.status] ?? p.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => handleProductStatus(p.id, p.status)}
                          title={p.status === 'active' ? 'Ẩn sản phẩm' : 'Hiện sản phẩm'}
                          className="p-1.5 rounded-lg text-gray-400 hover:text-primary-600 hover:bg-primary-50 transition"
                        >
                          {p.status === 'active' ? <ToggleRight size={16} className="text-green-500" /> : <ToggleLeft size={16} />}
                        </button>
                        <button
                          onClick={() => setEditingProduct(p)}
                          title="Chỉnh sửa"
                          className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition"
                        >
                          <Pencil size={14} />
                        </button>
                        <Link to={`/product/${p.slug}`} className="p-1.5 rounded-lg text-gray-400 hover:text-primary-600 hover:bg-primary-50 transition">
                          <Eye size={14} />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
                {products.length === 0 && (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-400">Không có sản phẩm.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Coupons */}
      {tab === 'coupons' && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-gray-500">{coupons.length} coupon</p>
            <button onClick={() => setShowCouponForm(true)} className="btn btn-primary btn-sm gap-1.5">
              <Plus size={15} /> Tạo coupon
            </button>
          </div>

          <div className="card overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wide">
                <tr>
                  <th className="text-left px-4 py-3">Mã</th>
                  <th className="text-left px-4 py-3">Giảm</th>
                  <th className="text-right px-4 py-3 hidden md:table-cell">Đã dùng</th>
                  <th className="text-left px-4 py-3 hidden md:table-cell">Hết hạn</th>
                  <th className="text-center px-4 py-3">Trạng thái</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {coupons.map(c => (
                  <tr key={c.id} className="hover:bg-gray-50 transition">
                    <td className="px-4 py-3 font-mono font-bold text-gray-900">{c.code}</td>
                    <td className="px-4 py-3 text-gray-700">
                      {c.type === 'percentage' ? `${c.value}%` : formatVND(c.value)}
                    </td>
                    <td className="px-4 py-3 text-right text-gray-500 hidden md:table-cell">
                      {c.usedCount}{c.maxUses ? `/${c.maxUses}` : ''}
                    </td>
                    <td className="px-4 py-3 text-gray-500 hidden md:table-cell">
                      {c.expiresAt ? new Date(c.expiresAt).toLocaleDateString('vi-VN') : '—'}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`text-xs px-2 py-0.5 rounded-full ${c.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                        {c.isActive ? 'Đang chạy' : 'Tắt'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => handleToggleCoupon(c.id, c.isActive)}
                        title={c.isActive ? 'Tắt coupon' : 'Bật coupon'}
                        className="p-1.5 rounded-lg text-gray-400 hover:text-primary-600 hover:bg-primary-50 transition"
                      >
                        {c.isActive ? <ToggleRight size={16} className="text-green-500" /> : <ToggleLeft size={16} />}
                      </button>
                    </td>
                  </tr>
                ))}
                {coupons.length === 0 && (
                  <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-400">Chưa có coupon nào.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Users Tab Placeholder */}
      {tab === 'users' && (
        <div className="card p-12 text-center">
          <Users size={48} className="mx-auto text-gray-300 mb-4" />
          <h2 className="text-xl font-bold text-gray-800 mb-2">Quản lý người dùng</h2>
          <p className="text-gray-500 max-w-md mx-auto">
            Tính năng quản lý chi tiết tài khoản người dùng, phân quyền, và lịch sử hoạt động đang được phát triển.
          </p>
        </div>
      )}

      {/* Orders Tab Placeholder */}
      {tab === 'orders' && (
        <div className="card p-12 text-center">
          <ShoppingBag size={48} className="mx-auto text-gray-300 mb-4" />
          <h2 className="text-xl font-bold text-gray-800 mb-2">Quản lý đơn hàng & Doanh thu</h2>
          <p className="text-gray-500 max-w-md mx-auto">
            Tính năng quản lý toàn bộ đơn hàng của hệ thống, phân tích doanh thu chi tiết và đối soát với gian hàng đang được phát triển.
          </p>
        </div>
      )}

      {showCouponForm && (
        <CouponForm
          onSave={handleCreateCoupon}
          onClose={() => setShowCouponForm(false)}
        />
      )}

      {showCreateProduct && (
        <ProductCreateForm
          sellers={sellers}
          onSave={handleProductCreated}
          onClose={() => setShowCreateProduct(false)}
        />
      )}

      {editingProduct && (
        <ProductEditForm
          product={editingProduct}
          onSave={handleUpdateProduct}
          onClose={() => setEditingProduct(null)}
        />
      )}
    </div>
  );
}
