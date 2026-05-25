import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Star, Box, LayoutDashboard } from 'lucide-react';
import { ProductCard } from '../components/ui/ProductCard';
import { STYLES } from '../data/mockProducts';
import { getProducts } from '../api/products';
import type { Product } from '../types';

const HERO_FEATURES = [
  { icon: Box,             title: 'Xem 3D trực tiếp',    desc: 'Xoay 360°, đổi màu, xem thực tế' },
  { icon: LayoutDashboard, title: 'Thiết kế phòng',       desc: 'Vẽ phòng, sắp xếp đồ 3D ngay' },
  { icon: Star,            title: 'Hàng ngàn sản phẩm',  desc: 'Từ nhiều thương hiệu uy tín' },
];

export function HomePage() {
  const [featured, setFeatured] = useState<Product[]>([]);
  const [bestSellers, setBestSellers] = useState<Product[]>([]);

  useEffect(() => {
    getProducts({ sortBy: 'rating', limit: 4 })
      .then(r => setFeatured(r.products))
      .catch(() => {});
    getProducts({ sortBy: 'sold', limit: 4 })
      .then(r => setBestSellers(r.products))
      .catch(() => {});
  }, []);

  return (
    <div>
      {/* Hero */}
      <section className="bg-gradient-to-br from-primary-900 via-primary-800 to-primary-700 text-white py-16 px-4">
        <div className="max-w-5xl mx-auto text-center">
          <h1 className="text-4xl md:text-5xl font-bold mb-4 leading-tight">
            Mua sắm nội thất<br />
            <span className="text-primary-200">trong không gian 3D</span>
          </h1>
          <p className="text-primary-200 text-lg mb-8 max-w-xl mx-auto">
            Xem trước từng sản phẩm qua model 3D tương tác. Sắp xếp đồ vào phòng 3D của bạn trước khi quyết định mua.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link to="/shop" className="btn bg-white text-primary-800 hover:bg-primary-50 px-6 py-3 text-base font-semibold">
              Mua sắm ngay <ArrowRight size={18} />
            </Link>
            <Link to="/designer" className="btn border-2 border-primary-300 text-white hover:bg-primary-700 px-6 py-3 text-base">
              Thiết kế phòng
            </Link>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-10 bg-white border-b border-gray-100">
        <div className="max-w-4xl mx-auto px-4 grid md:grid-cols-3 gap-6">
          {HERO_FEATURES.map(f => (
            <div key={f.title} className="flex items-start gap-4">
              <div className="w-10 h-10 bg-primary-100 rounded-xl flex items-center justify-center shrink-0">
                <f.icon size={20} className="text-primary-600" />
              </div>
              <div>
                <p className="font-semibold text-gray-800">{f.title}</p>
                <p className="text-sm text-gray-500">{f.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Featured products */}
      <section className="py-12 px-4 max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-900">Sản phẩm nổi bật</h2>
          <Link to="/shop?sort=rating" className="text-sm text-primary-600 hover:underline flex items-center gap-1">
            Xem tất cả <ArrowRight size={14} />
          </Link>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {featured.length > 0
            ? featured.map(p => <ProductCard key={p.id} product={p} />)
            : Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="aspect-[3/4] rounded-2xl bg-gray-100 animate-pulse" />
              ))
          }
        </div>
      </section>

      {/* Room Designer CTA */}
      <section className="bg-gray-900 text-white py-16 px-4">
        <div className="max-w-3xl mx-auto text-center">
          <Box size={48} className="mx-auto mb-4 text-primary-400" />
          <h2 className="text-3xl font-bold mb-3">Thiết kế phòng của bạn</h2>
          <p className="text-gray-400 mb-6">
            Vẽ sơ đồ phòng 2D, tự động tạo môi trường 3D, kéo thả đồ vật và xem kết quả ngay lập tức.
          </p>
          <Link to="/designer" className="btn bg-primary-600 text-white hover:bg-primary-700 px-8 py-3 text-base font-semibold">
            Bắt đầu thiết kế miễn phí <ArrowRight size={18} />
          </Link>
        </div>
      </section>

      {/* Best sellers */}
      <section className="py-12 px-4 max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-900">Bán chạy nhất</h2>
          <Link to="/shop?sort=sold" className="text-sm text-primary-600 hover:underline flex items-center gap-1">
            Xem tất cả <ArrowRight size={14} />
          </Link>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {bestSellers.length > 0
            ? bestSellers.map(p => <ProductCard key={p.id} product={p} />)
            : Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="aspect-[3/4] rounded-2xl bg-gray-100 animate-pulse" />
              ))
          }
        </div>
      </section>

      {/* Styles */}
      <section className="py-10 bg-gray-50 border-t border-gray-100 px-4">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-xl font-bold text-gray-900 mb-4 text-center">Khám phá phong cách</h2>
          <div className="flex flex-wrap gap-2 justify-center">
            {STYLES.map(s => (
              <Link
                key={s}
                to={`/shop?style=${s}`}
                className="px-4 py-2 bg-white border border-gray-200 rounded-full text-sm hover:border-primary-400 hover:text-primary-600 transition"
              >
                {s}
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
