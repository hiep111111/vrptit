import { useState, useEffect } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  Package, ChevronRight, Clock, CheckCircle2,
  Truck, Star, XCircle, RotateCcw, Loader2,
  MapPin, CreditCard, Copy, Check,
} from 'lucide-react';
import { getMyOrders, getOrder, cancelOrder } from '../api/orders';
import { formatVND } from '../utils/format';
import type { Order, OrderStatus } from '../types';

// ── Status config ─────────────────────────────────────────────────────────────
const STATUS: Record<OrderStatus, { label: string; color: string; icon: React.ElementType }> = {
  pending:    { label: 'Chờ xác nhận', color: 'text-amber-600 bg-amber-50 border-amber-200',  icon: Clock },
  confirmed:  { label: 'Đã xác nhận',  color: 'text-blue-600 bg-blue-50 border-blue-200',     icon: CheckCircle2 },
  processing: { label: 'Đang xử lý',   color: 'text-indigo-600 bg-indigo-50 border-indigo-200', icon: Package },
  shipped:    { label: 'Đang giao',    color: 'text-purple-600 bg-purple-50 border-purple-200', icon: Truck },
  delivered:  { label: 'Đã nhận',      color: 'text-green-600 bg-green-50 border-green-200',   icon: Star },
  cancelled:  { label: 'Đã huỷ',       color: 'text-red-500 bg-red-50 border-red-200',         icon: XCircle },
};

const STATUS_TIMELINE: OrderStatus[] = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];

function StatusBadge({ status }: { status: OrderStatus }) {
  const cfg = STATUS[status];
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border ${cfg.color}`}>
      <cfg.icon size={12} />
      {cfg.label}
    </span>
  );
}

function PaymentBadge({ status }: { status: string }) {
  if (status === 'paid') return <span className="text-xs text-green-600 font-medium">Đã thanh toán</span>;
  if (status === 'refunded') return <span className="text-xs text-blue-600 font-medium">Đã hoàn tiền</span>;
  return <span className="text-xs text-gray-400">Chưa thanh toán</span>;
}

const PAYMENT_LABEL: Record<string, string> = {
  vnpay: 'VNPay', momo: 'MoMo', cod: 'COD', bank_transfer: 'Chuyển khoản',
};

// ── Order List ────────────────────────────────────────────────────────────────
function OrderList() {
  const [orders, setOrders]   = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getMyOrders()
      .then(setOrders)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center py-20">
      <Loader2 size={28} className="animate-spin text-primary-500" />
    </div>
  );

  if (orders.length === 0) return (
    <div className="text-center py-20">
      <Package size={52} className="mx-auto text-gray-200 mb-4" />
      <h2 className="text-lg font-bold text-gray-600 mb-2">Chưa có đơn hàng</h2>
      <p className="text-gray-400 text-sm mb-6">Hãy mua sắm và đặt hàng đầu tiên của bạn!</p>
      <Link to="/shop" className="btn btn-primary">Khám phá sản phẩm</Link>
    </div>
  );

  return (
    <div className="space-y-4">
      {orders.map(order => {
        const firstItem = order.items[0];
        const img = firstItem?.product?.images?.[0];
        return (
          <Link
            key={order.id}
            to={`/orders/${order.id}`}
            className="card p-4 flex items-center gap-4 hover:shadow-md transition group"
          >
            <div className="w-16 h-16 rounded-lg overflow-hidden bg-gray-100 shrink-0">
              {img ? <img src={img.url} alt="" className="w-full h-full object-cover" /> : <Package size={24} className="m-4 text-gray-300" />}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs text-gray-400 font-mono">#{order.id.slice(0, 8).toUpperCase()}</span>
                <StatusBadge status={order.status} />
              </div>
              <p className="text-sm font-medium text-gray-800 truncate">
                {firstItem?.product?.name}
                {order.items.length > 1 && <span className="text-gray-400"> +{order.items.length - 1} sản phẩm</span>}
              </p>
              <p className="text-xs text-gray-400 mt-0.5">{new Date(order.createdAt).toLocaleDateString('vi-VN')}</p>
            </div>
            <div className="text-right shrink-0">
              <p className="font-bold text-primary-700">{formatVND(Number(order.totalAmount))}</p>
              <PaymentBadge status={order.paymentStatus} />
            </div>
            <ChevronRight size={16} className="text-gray-300 group-hover:text-gray-500 transition shrink-0" />
          </Link>
        );
      })}
    </div>
  );
}

// ── Order Detail ──────────────────────────────────────────────────────────────
function OrderDetail({ id }: { id: string }) {
  const [order, setOrder]     = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [searchParams] = useSearchParams();
  const isSuccess = searchParams.get('success') === '1';
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    getOrder(id)
      .then(setOrder)
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return (
    <div className="flex items-center justify-center py-20">
      <Loader2 size={28} className="animate-spin text-primary-500" />
    </div>
  );

  if (!order) return (
    <div className="text-center py-20">
      <p className="text-gray-400">Không tìm thấy đơn hàng.</p>
      <Link to="/orders" className="btn btn-outline mt-4">Về danh sách đơn hàng</Link>
    </div>
  );

  const handleCancel = async () => {
    if (!confirm('Bạn có chắc muốn huỷ đơn hàng này?')) return;
    setCancelling(true);
    try {
      const updated = await cancelOrder(order.id);
      setOrder(prev => prev ? { ...prev, status: updated.status } : prev);
    } finally { setCancelling(false); }
  };

  const copyOrderId = () => {
    navigator.clipboard.writeText(order.id);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const addr = order.shippingAddress;
  const timelineIndex = STATUS_TIMELINE.indexOf(order.status as OrderStatus);

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      {/* Success banner */}
      {isSuccess && (
        <div className="bg-green-50 border border-green-200 rounded-2xl p-5 flex items-center gap-4">
          <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center shrink-0">
            <CheckCircle2 size={24} className="text-green-600" />
          </div>
          <div>
            <h2 className="font-bold text-green-800 text-lg">Đặt hàng thành công!</h2>
            <p className="text-green-600 text-sm">Cảm ơn bạn đã tin tưởng FurniSpace. Chúng tôi sẽ xác nhận đơn sớm nhất.</p>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="card p-5">
        <div className="flex items-start justify-between flex-wrap gap-3">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="font-mono text-sm text-gray-500">#{order.id.slice(0, 8).toUpperCase()}</span>
              <button onClick={copyOrderId} className="text-gray-400 hover:text-gray-600 transition">
                {copied ? <Check size={13} className="text-green-500" /> : <Copy size={13} />}
              </button>
            </div>
            <p className="text-xs text-gray-400">Đặt ngày {new Date(order.createdAt).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
          </div>
          <div className="flex items-center gap-3">
            <StatusBadge status={order.status} />
            {order.status === 'pending' && (
              <button
                onClick={handleCancel}
                disabled={cancelling}
                className="flex items-center gap-1 text-xs text-red-500 hover:text-red-700 border border-red-200 hover:border-red-400 px-2.5 py-1 rounded-full transition"
              >
                {cancelling ? <Loader2 size={11} className="animate-spin" /> : <XCircle size={11} />}
                Huỷ đơn
              </button>
            )}
          </div>
        </div>

        {/* Timeline */}
        {order.status !== 'cancelled' && (
          <div className="mt-5">
            <div className="flex items-center">
              {STATUS_TIMELINE.map((s, i) => {
                const passed = timelineIndex >= i;
                const active = timelineIndex === i;
                const cfg = STATUS[s];
                return (
                  <div key={s} className="flex items-center flex-1 last:flex-none">
                    <div className="flex flex-col items-center gap-1">
                      <div className={`w-7 h-7 rounded-full flex items-center justify-center border-2 transition ${
                        passed ? 'bg-primary-600 border-primary-600' : 'bg-white border-gray-300'
                      } ${active ? 'ring-2 ring-primary-300 ring-offset-1' : ''}`}>
                        <cfg.icon size={13} className={passed ? 'text-white' : 'text-gray-400'} />
                      </div>
                      <span className={`text-xs whitespace-nowrap ${passed ? 'text-primary-600 font-medium' : 'text-gray-400'}`}>
                        {cfg.label}
                      </span>
                    </div>
                    {i < STATUS_TIMELINE.length - 1 && (
                      <div className={`flex-1 h-0.5 mx-1 mb-4 ${timelineIndex > i ? 'bg-primary-500' : 'bg-gray-200'}`} />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {order.trackingCode && (
          <div className="mt-4 flex items-center gap-2 text-sm bg-blue-50 text-blue-700 border border-blue-200 rounded-lg px-4 py-2.5">
            <Truck size={15} />
            Mã vận đơn: <strong className="font-mono">{order.trackingCode}</strong>
          </div>
        )}
      </div>

      {/* Items */}
      <div className="card p-5">
        <h3 className="font-bold text-gray-900 mb-4">Sản phẩm đã đặt</h3>
        <div className="space-y-4">
          {order.items.map(item => {
            const img = item.product.images.find(i => i.isPrimary) ?? item.product.images[0];
            return (
              <div key={item.id} className="flex gap-3 items-center">
                <div className="w-14 h-14 rounded-lg overflow-hidden bg-gray-100 shrink-0">
                  {img && <img src={img.url} alt="" className="w-full h-full object-cover" />}
                </div>
                <div className="flex-1 min-w-0">
                  <Link to={`/product/${item.product.slug}`} className="text-sm font-medium text-gray-800 hover:text-primary-600 line-clamp-1">
                    {item.product.name}
                  </Link>
                  {item.variant && (
                    <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.variant.colorHex }} />
                      {item.variant.colorName}
                    </p>
                  )}
                  <p className="text-xs text-gray-400">{formatVND(Number(item.unitPrice))} × {item.quantity}</p>
                </div>
                <p className="text-sm font-bold text-gray-800 shrink-0">{formatVND(Number(item.subtotal))}</p>
              </div>
            );
          })}
        </div>

        <div className="border-t border-gray-100 mt-4 pt-4 space-y-1.5 text-sm">
          <div className="flex justify-between text-gray-500">
            <span>Tạm tính</span>
            <span>{formatVND(Number(order.totalAmount) + Number(order.discountAmount))}</span>
          </div>
          {Number(order.discountAmount) > 0 && (
            <div className="flex justify-between text-green-600">
              <span>Giảm giá {order.couponCode && `(${order.couponCode})`}</span>
              <span>-{formatVND(Number(order.discountAmount))}</span>
            </div>
          )}
          <div className="flex justify-between text-gray-500">
            <span>Phí vận chuyển</span>
            <span className="text-green-600">Miễn phí</span>
          </div>
          <div className="flex justify-between font-bold text-base">
            <span>Tổng cộng</span>
            <span className="text-primary-700">{formatVND(Number(order.totalAmount))}</span>
          </div>
        </div>
      </div>

      {/* Delivery + Payment info */}
      <div className="grid grid-cols-2 gap-4">
        <div className="card p-4">
          <h3 className="font-semibold text-gray-700 text-sm mb-2 flex items-center gap-1.5"><MapPin size={14} className="text-primary-500" /> Địa chỉ nhận hàng</h3>
          <p className="text-sm font-medium text-gray-800">{addr.fullName}</p>
          <p className="text-sm text-gray-500">{addr.phone}</p>
          <p className="text-xs text-gray-400 mt-1">{addr.addressLine}{addr.ward ? `, ${addr.ward}` : ''}, {addr.district}, {addr.city}</p>
        </div>
        <div className="card p-4">
          <h3 className="font-semibold text-gray-700 text-sm mb-2 flex items-center gap-1.5"><CreditCard size={14} className="text-primary-500" /> Thanh toán</h3>
          <p className="text-sm font-medium text-gray-800">{PAYMENT_LABEL[order.paymentMethod] ?? order.paymentMethod}</p>
          <PaymentBadge status={order.paymentStatus} />
        </div>
      </div>

      {order.note && (
        <div className="card p-4 text-sm text-gray-600">
          <span className="font-medium text-gray-700">Ghi chú: </span>{order.note}
        </div>
      )}

      <div className="flex gap-3">
        <Link to="/orders" className="btn btn-outline flex-1">
          <RotateCcw size={15} /> Về danh sách đơn
        </Link>
        <Link to="/shop" className="btn btn-primary flex-1">Tiếp tục mua sắm</Link>
      </div>
    </div>
  );
}

// ── Page router ───────────────────────────────────────────────────────────────
export function OrdersPage() {
  const { id } = useParams<{ id?: string }>();

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {id ? (
        <OrderDetail id={id} />
      ) : (
        <>
          <h1 className="text-2xl font-bold text-gray-900 mb-6">Đơn hàng của tôi</h1>
          <OrderList />
        </>
      )}
    </div>
  );
}
