import { useEffect, useState } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import { verifyVNPayReturn } from '../api/orders';

export function PaymentReturnPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState<'loading' | 'success' | 'fail'>('loading');
  const [orderId, setOrderId] = useState<string>('');

  useEffect(() => {
    const params: Record<string, string> = {};
    searchParams.forEach((v, k) => { params[k] = v; });

    if (!params['vnp_TxnRef']) {
      // Not a VNPay return — redirect home
      navigate('/');
      return;
    }

    verifyVNPayReturn(params)
      .then(result => {
        setOrderId(result.orderId ?? '');
        if (result.valid && result.responseCode === '00') {
          setStatus('success');
          // Auto-redirect to order detail after 3s
          setTimeout(() => navigate(`/orders/${result.orderId}?success=1`), 3000);
        } else {
          setStatus('fail');
        }
      })
      .catch(() => setStatus('fail'));
  }, [searchParams, navigate]);

  if (status === 'loading') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <Loader2 size={36} className="animate-spin text-primary-500" />
        <p className="text-gray-500">Đang xác thực thanh toán…</p>
      </div>
    );
  }

  if (status === 'success') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-5 px-4">
        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center">
          <CheckCircle2 size={40} className="text-green-500" />
        </div>
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Thanh toán thành công!</h1>
          <p className="text-gray-500">Đơn hàng của bạn đã được thanh toán. Đang chuyển hướng tới trang đơn hàng…</p>
        </div>
        {orderId && (
          <Link to={`/orders/${orderId}?success=1`} className="btn btn-primary px-8">
            Xem đơn hàng
          </Link>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-5 px-4">
      <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center">
        <XCircle size={40} className="text-red-500" />
      </div>
      <div className="text-center">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Thanh toán thất bại</h1>
        <p className="text-gray-500">Giao dịch bị huỷ hoặc có lỗi xảy ra. Vui lòng thử lại hoặc chọn phương thức khác.</p>
      </div>
      <div className="flex gap-3">
        {orderId && (
          <Link to={`/orders/${orderId}`} className="btn btn-outline">
            Xem đơn hàng
          </Link>
        )}
        <Link to="/cart" className="btn btn-primary">Quay lại giỏ hàng</Link>
      </div>
    </div>
  );
}
