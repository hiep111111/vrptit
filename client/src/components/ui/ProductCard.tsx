import { Link } from 'react-router-dom';
import { ShoppingCart, Star, Box } from 'lucide-react';
import type { Product } from '../../types';
import { useCartStore } from '../../store/cartStore';
import { formatVND } from '../../utils/format';

interface Props {
  product: Product;
}

export function ProductCard({ product }: Props) {
  const addItem = useCartStore(s => s.addItem);
  const primaryImage = product.images.find(i => i.isPrimary) ?? product.images[0];
  const displayPrice = product.salePrice ?? product.price;

  return (
    <div className="card group flex flex-col overflow-hidden hover:shadow-md transition-shadow">
      {/* Image */}
      <div className="relative aspect-square overflow-hidden bg-gray-50">
        {primaryImage ? (
          <img
            src={primaryImage.url}
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-300">
            <Box size={48} />
          </div>
        )}

        {/* Sale badge */}
        {product.salePrice && (
          <span className="absolute top-2 left-2 badge bg-red-500 text-white">
            -{Math.round((1 - product.salePrice / product.price) * 100)}%
          </span>
        )}

        {/* 3D badge */}
        {product.model3dUrl && (
          <span className="absolute top-2 right-2 badge bg-primary-600 text-white gap-1">
            <Box size={10} /> 3D
          </span>
        )}

        {/* Quick add */}
        <button
          onClick={e => { e.preventDefault(); addItem(product); }}
          className="absolute bottom-2 right-2 p-2 bg-white rounded-full shadow-md opacity-0 group-hover:opacity-100 transition-opacity hover:bg-primary-50"
          title="Thêm vào giỏ"
        >
          <ShoppingCart size={16} className="text-primary-600" />
        </button>
      </div>

      {/* Info */}
      <div className="p-3 flex flex-col flex-1">
        <p className="text-xs text-gray-400 mb-0.5">{product.categoryName} · {product.style}</p>

        <Link
          to={`/product/${product.slug}`}
          className="font-medium text-gray-900 text-sm leading-snug hover:text-primary-600 line-clamp-2 flex-1 mb-2"
        >
          {product.name}
        </Link>

        {/* Dimensions */}
        <p className="text-xs text-gray-400 mb-2">
          {product.widthCm} × {product.depthCm} × {product.heightCm} cm
        </p>

        {/* Rating */}
        <div className="flex items-center gap-1 mb-2">
          <Star size={12} className="text-yellow-400 fill-yellow-400" />
          <span className="text-xs font-medium">{product.ratingAvg.toFixed(1)}</span>
          <span className="text-xs text-gray-400">({product.reviewCount})</span>
        </div>

        {/* Price */}
        <div className="flex items-baseline gap-2">
          <span className="font-bold text-primary-700">{formatVND(displayPrice)}</span>
          {product.salePrice && (
            <span className="text-xs text-gray-400 line-through">{formatVND(product.price)}</span>
          )}
        </div>
      </div>
    </div>
  );
}
