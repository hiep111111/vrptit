import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight, Tag, X } from 'lucide-react';
import { useCartStore } from '../store/cartStore';
import { formatVND } from '../utils/format';
import { validateCoupon } from '../api/coupons';

export function CartPage() {
  const navigate = useNavigate();
  const { items, removeItem, updateQty, totalPrice, clearCart } = useCartStore();
  const total = totalPrice();

  const [couponCode, setCouponCode] = useState('');
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState('');
  const [discount, setDiscount] = useState(0);
  const [appliedCode, setAppliedCode] = useState('');

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;
    setCouponLoading(true);
    setCouponError('');
    try {
      const result = await validateCoupon(couponCode.trim(), total);
      setDiscount(result.discountAmount);
      setAppliedCode(result.code);
      setCouponCode('');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })
        ?.response?.data?.error?.message ?? 'Mã giảm giá không hợp lệ.';
      setCouponError(msg);
      setDiscount(0);
      setAppliedCode('');
    } finally {
      setCouponLoading(false);
    }
  };

  const handleRemoveCoupon = () => {
    setDiscount(0);
    setAppliedCode('');
    setCouponError('');
  };

  const finalTotal = Math.max(0, total - discount);

  if (items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <ShoppingBag size={64} className="mx-auto text-gray-200 mb-4" />
        <h2 className="text-xl font-bold text-gray-700 mb-2">Giỏ hàng trống</h2>
        <p className="text-gray-400 mb-6">Hãy khám phá các sản phẩm nội thất đẹp của chúng tôi</p>
        <Link to="/shop" className="btn btn-primary px-8">
          Tiếp tục mua sắm
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Giỏ hàng ({items.length})</h1>
        <button onClick={clearCart} className="text-sm text-red-500 hover:underline">Xóa tất cả</button>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {/* Items */}
        <div className="md:col-span-2 space-y-3">
          {items.map(item => {
            const variant = item.product.variants.find(v => v.id === item.variantId);
            const price = (item.product.salePrice ?? item.product.price) + (variant?.priceDelta ?? 0);
            const img = item.product.images.find(i => i.isPrimary) ?? item.product.images[0];

            return (
              <div key={`${item.product.id}-${item.variantId}`} className="card p-4 flex gap-4">
                <div className="w-20 h-20 rounded-lg overflow-hidden bg-gray-50 shrink-0">
                  {img && <img src={img.url} alt="" className="w-full h-full object-cover" />}
                </div>

                <div className="flex-1 min-w-0">
                  <Link
                    to={`/product/${item.product.slug}`}
                    className="font-medium text-gray-900 hover:text-primary-600 line-clamp-1"
                  >
                    {item.product.name}
                  </Link>
                  {variant && (
                    <p className="text-sm text-gray-500 mt-0.5 flex items-center gap-1.5">
                      <span
                        className="w-3 h-3 rounded-full border border-gray-300"
                        style={{ backgroundColor: variant.colorHex }}
                      />
                      {variant.colorName}
                    </p>
                  )}
                  <p className="text-sm text-gray-400">{item.product.sellerName}</p>

                  <div className="flex items-center justify-between mt-2">
                    <div className="flex items-center gap-2 border border-gray-200 rounded-lg">
                      <button
                        onClick={() => updateQty(item.product.id, item.variantId, item.quantity - 1)}
                        className="w-8 h-8 flex items-center justify-center hover:bg-gray-50 rounded-l-lg"
                      >
                        <Minus size={14} />
                      </button>
                      <span className="w-8 text-center text-sm font-medium">{item.quantity}</span>
                      <button
                        onClick={() => updateQty(item.product.id, item.variantId, item.quantity + 1)}
                        className="w-8 h-8 flex items-center justify-center hover:bg-gray-50 rounded-r-lg"
                      >
                        <Plus size={14} />
                      </button>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="font-bold text-primary-700">{formatVND(price * item.quantity)}</span>
                      <button
                        onClick={() => removeItem(item.product.id, item.variantId)}
                        className="text-gray-400 hover:text-red-500 transition"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Summary */}
        <div className="md:col-span-1">
          <div className="card p-5 sticky top-20">
            <h2 className="font-bold text-gray-900 mb-4">Tóm tắt đơn hàng</h2>

            <div className="space-y-2 text-sm mb-4">
              <div className="flex justify-between">
                <span className="text-gray-500">Tạm tính ({items.reduce((s, i) => s + i.quantity, 0)} sản phẩm)</span>
                <span>{formatVND(total)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Phí vận chuyển</span>
                <span className="text-green-600">Miễn phí</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-green-600">
                  <span className="flex items-center gap-1">
                    <Tag size={13} />
                    Giảm giá ({appliedCode})
                  </span>
                  <span>-{formatVND(discount)}</span>
                </div>
              )}
            </div>

            <div className="border-t border-gray-100 pt-3 mb-5">
              <div className="flex justify-between font-bold">
                <span>Tổng cộng</span>
                <span className="text-primary-700 text-lg">{formatVND(finalTotal)}</span>
              </div>
            </div>

            {/* Coupon */}
            {appliedCode ? (
              <div className="flex items-center justify-between bg-green-50 border border-green-200 rounded-lg px-3 py-2 mb-4 text-sm">
                <span className="flex items-center gap-1.5 text-green-700 font-medium">
                  <Tag size={14} />
                  {appliedCode}
                </span>
                <button onClick={handleRemoveCoupon} className="text-green-500 hover:text-green-700">
                  <X size={14} />
                </button>
              </div>
            ) : (
              <div className="mb-4">
                <div className="flex gap-2">
                  <input
                    placeholder="Mã giảm giá"
                    value={couponCode}
                    onChange={e => { setCouponCode(e.target.value); setCouponError(''); }}
                    onKeyDown={e => e.key === 'Enter' && handleApplyCoupon()}
                    className="input text-sm flex-1"
                  />
                  <button
                    onClick={handleApplyCoupon}
                    disabled={!couponCode.trim() || couponLoading}
                    className="btn btn-outline btn-sm shrink-0 disabled:opacity-40"
                  >
                    {couponLoading ? '...' : 'Áp dụng'}
                  </button>
                </div>
                {couponError && (
                  <p className="text-xs text-red-500 mt-1.5">{couponError}</p>
                )}
              </div>
            )}

            <button
              onClick={() => navigate('/checkout')}
              className="btn btn-primary w-full py-3 text-base gap-2"
            >
              Tiến hành thanh toán <ArrowRight size={18} />
            </button>

            <Link to="/shop" className="block text-center text-sm text-primary-600 hover:underline mt-3">
              Tiếp tục mua sắm
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
