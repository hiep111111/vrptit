import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  MapPin, CreditCard, CheckCircle, Plus, ChevronRight,
  Loader2, Truck, Banknote, Smartphone, X, ShoppingCart,
} from 'lucide-react';
import { useCartStore } from '../store/cartStore';
import { useAuthStore } from '../store/authStore';
import { formatVND } from '../utils/format';
import { getMyAddresses, createAddress } from '../api/users';
import { createOrder, initiatePayment } from '../api/orders';
import { validateCoupon } from '../api/coupons';
import type { Address, PaymentMethod } from '../types';

// ── Steps ─────────────────────────────────────────────────────────────────────
type Step = 'address' | 'payment' | 'review';

const STEPS: { id: Step; label: string; icon: React.ElementType }[] = [
  { id: 'address', label: 'Địa chỉ', icon: MapPin },
  { id: 'payment', label: 'Thanh toán', icon: CreditCard },
  { id: 'review',  label: 'Xác nhận',  icon: CheckCircle },
];

// ── Payment methods ───────────────────────────────────────────────────────────
const PAYMENT_METHODS: { id: PaymentMethod; label: string; desc: string; icon: React.ElementType }[] = [
  { id: 'vnpay',         label: 'VNPay',                 desc: 'Thanh toán qua cổng VNPay (ATM, Visa, QR)',     icon: CreditCard },
  { id: 'cod',           label: 'Thanh toán khi nhận',   desc: 'Trả tiền mặt khi nhận hàng (COD)',              icon: Truck },
  { id: 'bank_transfer', label: 'Chuyển khoản ngân hàng', desc: 'Chuyển khoản thủ công qua tài khoản ngân hàng', icon: Banknote },
  { id: 'momo',          label: 'MoMo',                  desc: 'Ví điện tử MoMo',                               icon: Smartphone },
];

// ── Address form ──────────────────────────────────────────────────────────────
interface AddressFormData {
  fullName: string; phone: string; addressLine: string;
  ward: string; district: string; city: string;
}
const emptyForm = (): AddressFormData => ({ fullName: '', phone: '', addressLine: '', ward: '', district: '', city: '' });

function AddressForm({ initial, onSave, onCancel }: {
  initial?: AddressFormData;
  onSave: (data: AddressFormData) => Promise<void>;
  onCancel: () => void;
}) {
  const [form, setForm] = useState<AddressFormData>(initial ?? emptyForm());
  const [saving, setSaving] = useState(false);

  const f = (k: keyof AddressFormData) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(prev => ({ ...prev, [k]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    await onSave(form).finally(() => setSaving(false));
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3 p-4 bg-gray-50 rounded-xl border border-gray-200">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-xs font-medium text-gray-600 mb-1 block">Họ tên *</label>
          <input required value={form.fullName} onChange={f('fullName')} className="input w-full text-sm" placeholder="Nguyễn Văn A" />
        </div>
        <div>
          <label className="text-xs font-medium text-gray-600 mb-1 block">Số điện thoại *</label>
          <input required value={form.phone} onChange={f('phone')} className="input w-full text-sm" placeholder="0901 234 567" />
        </div>
      </div>
      <div>
        <label className="text-xs font-medium text-gray-600 mb-1 block">Địa chỉ *</label>
        <input required value={form.addressLine} onChange={f('addressLine')} className="input w-full text-sm" placeholder="Số nhà, tên đường" />
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div>
          <label className="text-xs font-medium text-gray-600 mb-1 block">Phường/Xã</label>
          <input value={form.ward} onChange={f('ward')} className="input w-full text-sm" placeholder="Phường 1" />
        </div>
        <div>
          <label className="text-xs font-medium text-gray-600 mb-1 block">Quận/Huyện *</label>
          <input required value={form.district} onChange={f('district')} className="input w-full text-sm" placeholder="Quận 1" />
        </div>
        <div>
          <label className="text-xs font-medium text-gray-600 mb-1 block">Tỉnh/Thành *</label>
          <input required value={form.city} onChange={f('city')} className="input w-full text-sm" placeholder="TP. HCM" />
        </div>
      </div>
      <div className="flex gap-2 pt-1">
        <button type="button" onClick={onCancel} className="btn btn-outline flex-1 text-sm py-2">Hủy</button>
        <button type="submit" disabled={saving} className="btn btn-primary flex-1 text-sm py-2 gap-2">
          {saving && <Loader2 size={14} className="animate-spin" />} Lưu địa chỉ
        </button>
      </div>
    </form>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export function CheckoutPage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { items, totalPrice, clearCart } = useCartStore();
  const total = totalPrice();

  const [step, setStep] = useState<Step>('address');
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [note, setNote]   = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [discount, setDiscount]     = useState(0);
  const [appliedCode, setAppliedCode] = useState('');
  const [couponError, setCouponError] = useState('');
  const [couponLoading, setCouponLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const finalTotal = Math.max(0, total - discount);

  // Load addresses
  useEffect(() => {
    getMyAddresses()
      .then(list => {
        setAddresses(list);
        const def = list.find(a => a.isDefault) ?? list[0];
        if (def) setSelectedAddressId(def.id);
        if (list.length === 0) setShowAddressForm(true);
      })
      .catch(() => setShowAddressForm(true));
  }, []);

  if (items.length === 0) {
    return (
      <div className="max-w-lg mx-auto px-4 py-24 text-center">
        <ShoppingCart size={48} className="mx-auto text-gray-300 mb-4" />
        <h2 className="text-xl font-bold text-gray-700 mb-4">Giỏ hàng trống</h2>
        <Link to="/shop" className="btn btn-primary">Tiếp tục mua sắm</Link>
      </div>
    );
  }

  const selectedAddress = addresses.find(a => a.id === selectedAddressId);

  // ── Coupon ────────────────────────────────────────────────────────────────
  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;
    setCouponLoading(true); setCouponError('');
    try {
      const result = await validateCoupon(couponCode.trim(), total);
      setDiscount(result.discountAmount);
      setAppliedCode(result.code);
      setCouponCode('');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })
        ?.response?.data?.error?.message ?? 'Mã không hợp lệ.';
      setCouponError(msg); setDiscount(0); setAppliedCode('');
    } finally { setCouponLoading(false); }
  };

  // ── Address save ──────────────────────────────────────────────────────────
  const handleSaveAddress = async (form: Omit<Address, 'id' | 'userId' | 'createdAt'>) => {
    const newAddr = await createAddress(form);
    setAddresses(prev => [...prev, newAddr]);
    setSelectedAddressId(newAddr.id);
    setShowAddressForm(false);
  };

  // ── Place order ───────────────────────────────────────────────────────────
  const handlePlaceOrder = async () => {
    if (!selectedAddress) { setError('Vui lòng chọn địa chỉ giao hàng.'); return; }
    setSubmitting(true); setError('');
    try {
      const order = await createOrder({
        items: items.map(i => ({ productId: i.product.id, variantId: i.variantId, quantity: i.quantity })),
        shippingAddress: {
          fullName:    selectedAddress.fullName,
          phone:       selectedAddress.phone,
          addressLine: selectedAddress.addressLine,
          ward:        selectedAddress.ward,
          district:    selectedAddress.district,
          city:        selectedAddress.city,
        },
        addressId:     selectedAddress.id,
        paymentMethod,
        couponCode:    appliedCode || undefined,
        note:          note || undefined,
      });

      clearCart();

      if (paymentMethod === 'vnpay') {
        const { paymentUrl } = await initiatePayment(order.id);
        window.location.href = paymentUrl;
      } else {
        navigate(`/orders/${order.id}?success=1`);
      }
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })
        ?.response?.data?.error?.message ?? 'Đặt hàng thất bại, vui lòng thử lại.';
      setError(msg);
    } finally { setSubmitting(false); }
  };

  // ── Step nav guards ───────────────────────────────────────────────────────
  const canGoPayment = !!selectedAddress;

  const stepIndex = STEPS.findIndex(s => s.id === step);

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Thanh toán</h1>

      {/* Step indicator */}
      <div className="flex items-center mb-8">
        {STEPS.map((s, i) => {
          const done = stepIndex > i;
          const active = step === s.id;
          return (
            <div key={s.id} className="flex items-center flex-1 last:flex-none">
              <button
                onClick={() => {
                  if (s.id === 'payment' && !canGoPayment) return;
                  if (s.id === 'review' && !canGoPayment) return;
                  setStep(s.id);
                }}
                className={`flex items-center gap-2 text-sm font-medium transition ${
                  active ? 'text-primary-600' : done ? 'text-gray-600' : 'text-gray-400'
                }`}
              >
                <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border-2 transition ${
                  active ? 'border-primary-600 bg-primary-600 text-white' :
                  done  ? 'border-green-500 bg-green-500 text-white' :
                  'border-gray-300 text-gray-400'
                }`}>
                  {done ? '✓' : i + 1}
                </span>
                <span className="hidden sm:inline">{s.label}</span>
              </button>
              {i < STEPS.length - 1 && (
                <div className={`flex-1 h-0.5 mx-3 ${done ? 'bg-green-400' : 'bg-gray-200'}`} />
              )}
            </div>
          );
        })}
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {/* ── Left column (steps) ── */}
        <div className="md:col-span-2 space-y-4">

          {/* STEP 1: Address */}
          {step === 'address' && (
            <div className="card p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold text-gray-900 flex items-center gap-2"><MapPin size={18} className="text-primary-500" /> Địa chỉ giao hàng</h2>
                <button onClick={() => setShowAddressForm(v => !v)} className="text-sm text-primary-600 hover:underline flex items-center gap-1">
                  <Plus size={14} /> Thêm địa chỉ
                </button>
              </div>

              {showAddressForm && (
                <div className="mb-4">
                  <AddressForm
                    onSave={handleSaveAddress}
                    onCancel={() => { setShowAddressForm(false); }}
                  />
                </div>
              )}

              <div className="space-y-3">
                {addresses.map(addr => (
                  <label key={addr.id} className={`flex items-start gap-3 p-3 rounded-xl border-2 cursor-pointer transition ${
                    selectedAddressId === addr.id ? 'border-primary-500 bg-primary-50' : 'border-gray-200 hover:border-gray-300'
                  }`}>
                    <input
                      type="radio"
                      name="address"
                      className="mt-1"
                      checked={selectedAddressId === addr.id}
                      onChange={() => setSelectedAddressId(addr.id)}
                    />
                    <div className="flex-1">
                      <p className="font-medium text-gray-900 text-sm">{addr.fullName} · {addr.phone}</p>
                      <p className="text-sm text-gray-500 mt-0.5">
                        {addr.addressLine}{addr.ward ? `, ${addr.ward}` : ''}, {addr.district}, {addr.city}
                      </p>
                      {addr.isDefault && (
                        <span className="inline-block mt-1 text-xs bg-primary-100 text-primary-700 px-2 py-0.5 rounded-full">Mặc định</span>
                      )}
                    </div>
                  </label>
                ))}

                {addresses.length === 0 && !showAddressForm && (
                  <p className="text-sm text-gray-400 text-center py-4">Chưa có địa chỉ. Nhấn "Thêm địa chỉ" để bắt đầu.</p>
                )}
              </div>

              <div className="mt-5">
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Ghi chú đơn hàng</label>
                <textarea
                  value={note}
                  onChange={e => setNote(e.target.value)}
                  rows={2}
                  placeholder="Ghi chú cho người giao hàng (tuỳ chọn)"
                  className="input w-full resize-none text-sm"
                />
              </div>

              <button
                disabled={!selectedAddress}
                onClick={() => setStep('payment')}
                className="btn btn-primary w-full mt-5 gap-2 disabled:opacity-40"
              >
                Tiếp tục <ChevronRight size={16} />
              </button>
            </div>
          )}

          {/* STEP 2: Payment */}
          {step === 'payment' && (
            <div className="card p-5">
              <h2 className="font-bold text-gray-900 mb-4 flex items-center gap-2"><CreditCard size={18} className="text-primary-500" /> Phương thức thanh toán</h2>
              <div className="space-y-3">
                {PAYMENT_METHODS.map(m => (
                  <label key={m.id} className={`flex items-center gap-3 p-4 rounded-xl border-2 cursor-pointer transition ${
                    paymentMethod === m.id ? 'border-primary-500 bg-primary-50' : 'border-gray-200 hover:border-gray-300'
                  }`}>
                    <input type="radio" name="payment" checked={paymentMethod === m.id} onChange={() => setPaymentMethod(m.id)} />
                    <m.icon size={20} className={paymentMethod === m.id ? 'text-primary-600' : 'text-gray-400'} />
                    <div>
                      <p className="font-medium text-sm text-gray-900">{m.label}</p>
                      <p className="text-xs text-gray-500">{m.desc}</p>
                    </div>
                  </label>
                ))}
              </div>

              <div className="flex gap-3 mt-5">
                <button onClick={() => setStep('address')} className="btn btn-outline flex-1">Quay lại</button>
                <button onClick={() => setStep('review')} className="btn btn-primary flex-1 gap-2">
                  Xem lại đơn hàng <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: Review */}
          {step === 'review' && (
            <div className="card p-5">
              <h2 className="font-bold text-gray-900 mb-4 flex items-center gap-2"><CheckCircle size={18} className="text-primary-500" /> Xác nhận đơn hàng</h2>

              {/* Delivery info */}
              <div className="rounded-xl bg-gray-50 p-4 mb-4 text-sm space-y-1">
                <p className="font-medium text-gray-700">Giao tới</p>
                <p className="text-gray-600">{selectedAddress?.fullName} · {selectedAddress?.phone}</p>
                <p className="text-gray-500">{selectedAddress?.addressLine}{selectedAddress?.ward ? `, ${selectedAddress.ward}` : ''}, {selectedAddress?.district}, {selectedAddress?.city}</p>
                <p className="text-gray-600 mt-1">
                  Thanh toán: <strong>{PAYMENT_METHODS.find(m => m.id === paymentMethod)?.label}</strong>
                </p>
              </div>

              {/* Items */}
              <div className="space-y-3 mb-4">
                {items.map(item => {
                  const variant = item.product.variants.find(v => v.id === item.variantId);
                  const price = (item.product.salePrice ?? item.product.price) + (variant?.priceDelta ?? 0);
                  const img = item.product.images.find(i => i.isPrimary) ?? item.product.images[0];
                  return (
                    <div key={`${item.product.id}-${item.variantId}`} className="flex gap-3 items-center">
                      <div className="w-12 h-12 rounded-lg overflow-hidden bg-gray-100 shrink-0">
                        {img && <img src={img.url} alt="" className="w-full h-full object-cover" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-800 truncate">{item.product.name}</p>
                        {variant && (
                          <p className="text-xs text-gray-400 flex items-center gap-1">
                            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: variant.colorHex }} />
                            {variant.colorName}
                          </p>
                        )}
                        <p className="text-xs text-gray-400">x{item.quantity}</p>
                      </div>
                      <p className="text-sm font-bold text-primary-700 shrink-0">{formatVND(price * item.quantity)}</p>
                    </div>
                  );
                })}
              </div>

              {error && (
                <div className="flex items-center gap-2 bg-red-50 text-red-700 border border-red-200 rounded-lg px-4 py-2.5 text-sm mb-4">
                  <X size={15} /> {error}
                </div>
              )}

              <div className="flex gap-3">
                <button onClick={() => setStep('payment')} className="btn btn-outline flex-1">Quay lại</button>
                <button
                  onClick={handlePlaceOrder}
                  disabled={submitting}
                  className="btn btn-primary flex-1 gap-2"
                >
                  {submitting ? <Loader2 size={15} className="animate-spin" /> : null}
                  {paymentMethod === 'vnpay' ? 'Thanh toán VNPay' : 'Đặt hàng'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* ── Right: Order summary ── */}
        <div className="md:col-span-1">
          <div className="card p-5 sticky top-20">
            <h2 className="font-bold text-gray-900 mb-4">Tóm tắt ({items.reduce((s, i) => s + i.quantity, 0)} sản phẩm)</h2>

            <div className="space-y-2 text-sm mb-4 max-h-48 overflow-y-auto">
              {items.map(item => {
                const variant = item.product.variants.find(v => v.id === item.variantId);
                const price = (item.product.salePrice ?? item.product.price) + (variant?.priceDelta ?? 0);
                return (
                  <div key={`${item.product.id}-${item.variantId}`} className="flex justify-between">
                    <span className="text-gray-600 truncate max-w-36">{item.product.name} x{item.quantity}</span>
                    <span className="font-medium shrink-0 ml-2">{formatVND(price * item.quantity)}</span>
                  </div>
                );
              })}
            </div>

            <div className="border-t border-gray-100 pt-3 space-y-1.5 text-sm mb-4">
              <div className="flex justify-between">
                <span className="text-gray-500">Tạm tính</span>
                <span>{formatVND(total)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Phí vận chuyển</span>
                <span className="text-green-600">Miễn phí</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-green-600">
                  <span>Giảm giá ({appliedCode})</span>
                  <span>-{formatVND(discount)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-base pt-1 border-t border-gray-100">
                <span>Tổng cộng</span>
                <span className="text-primary-700">{formatVND(finalTotal)}</span>
              </div>
            </div>

            {/* Coupon */}
            {appliedCode ? (
              <div className="flex items-center justify-between bg-green-50 border border-green-200 rounded-lg px-3 py-2 text-sm">
                <span className="text-green-700 font-medium">🏷 {appliedCode}</span>
                <button onClick={() => { setDiscount(0); setAppliedCode(''); }} className="text-green-500 hover:text-green-700">
                  <X size={14} />
                </button>
              </div>
            ) : (
              <div className="space-y-1">
                <div className="flex gap-2">
                  <input
                    placeholder="Mã giảm giá"
                    value={couponCode}
                    onChange={e => { setCouponCode(e.target.value); setCouponError(''); }}
                    onKeyDown={e => e.key === 'Enter' && handleApplyCoupon()}
                    className="input text-sm flex-1 py-1.5"
                  />
                  <button
                    onClick={handleApplyCoupon}
                    disabled={!couponCode.trim() || couponLoading}
                    className="btn btn-outline btn-sm shrink-0 disabled:opacity-40"
                  >
                    {couponLoading ? '...' : 'Áp dụng'}
                  </button>
                </div>
                {couponError && <p className="text-xs text-red-500">{couponError}</p>}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
