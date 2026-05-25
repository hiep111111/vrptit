import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ShoppingCart, User, Home, Search, Sofa } from 'lucide-react';
import { useCartStore } from '../../store/cartStore';
import { useAuthStore } from '../../store/authStore';
import { useState } from 'react';

export function Navbar() {
  const totalItems = useCartStore(s => s.totalItems());
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) navigate(`/shop?q=${encodeURIComponent(query.trim())}`);
  };

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-gray-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center gap-4">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2 text-primary-700 font-bold text-lg shrink-0">
          <Sofa size={24} />
          <span className="hidden sm:inline">FurniSpace</span>
        </Link>

        {/* Nav links */}
        <nav className="hidden md:flex items-center gap-1 ml-2">
          <NavLink
            to="/shop"
            className={({ isActive }) =>
              `px-3 py-1.5 rounded-lg text-sm font-medium transition ${isActive ? 'bg-primary-50 text-primary-700' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'}`
            }
          >
            Cửa hàng
          </NavLink>
          <NavLink
            to="/designer"
            className={({ isActive }) =>
              `px-3 py-1.5 rounded-lg text-sm font-medium transition ${isActive ? 'bg-primary-50 text-primary-700' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'}`
            }
          >
            Thiết kế phòng
          </NavLink>
          <NavLink
            to="/showroom"
            className={({ isActive }) =>
              `px-3 py-1.5 rounded-lg text-sm font-medium transition ${isActive ? 'bg-primary-50 text-primary-700' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'}`
            }
          >
            Showroom 3D
          </NavLink>
          <NavLink
            to="/community"
            className={({ isActive }) =>
              `px-3 py-1.5 rounded-lg text-sm font-medium transition ${isActive ? 'bg-primary-50 text-primary-700' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'}`
            }
          >
            Cộng đồng
          </NavLink>
        </nav>

        {/* Search */}
        <form onSubmit={handleSearch} className="flex-1 max-w-md mx-auto hidden sm:flex">
          <div className="relative w-full">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Tìm kiếm đồ nội thất..."
              className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-full text-sm focus:outline-none focus:border-primary-400 focus:ring-2 focus:ring-primary-100 bg-gray-50"
            />
          </div>
        </form>

        {/* Right actions */}
        <div className="flex items-center gap-1 ml-auto sm:ml-0">
          {/* Cart */}
          <Link to="/cart" className="relative p-2 rounded-lg hover:bg-gray-100 transition">
            <ShoppingCart size={20} className="text-gray-600" />
            {totalItems > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-primary-600 text-white text-xs rounded-full flex items-center justify-center font-bold">
                {totalItems > 9 ? '9+' : totalItems}
              </span>
            )}
          </Link>

          {/* User */}
          {user ? (
            <div className="relative group">
              <button className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-gray-100 transition">
                {user.avatarUrl ? (
                  <img src={user.avatarUrl} alt="" className="w-7 h-7 rounded-full object-cover" />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 text-sm font-semibold">
                    {user.fullName[0]}
                  </div>
                )}
              </button>
              <div className="absolute right-0 top-full mt-1 w-48 bg-white border border-gray-100 rounded-xl shadow-lg py-1 hidden group-hover:block">
                <div className="px-3 py-2 text-sm text-gray-500 border-b border-gray-100">
                  {user.fullName}
                </div>
                <Link to="/profile" className="flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50">
                  <User size={15} /> Hồ sơ
                </Link>
                <Link to="/orders" className="flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50">
                  <Home size={15} /> Đơn hàng
                </Link>
                {user.role === 'admin' && (
                  <Link to="/admin" className="flex items-center gap-2 px-3 py-2 text-sm text-primary-700 font-medium hover:bg-primary-50">
                    Quản trị Admin
                  </Link>
                )}
                {user.role === 'seller' && (
                  <Link to="/seller-dashboard" className="flex items-center gap-2 px-3 py-2 text-sm text-primary-700 font-medium hover:bg-primary-50">
                    Quản lý Shop
                  </Link>
                )}
                <button
                  onClick={logout}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                >
                  Đăng xuất
                </button>
              </div>
            </div>
          ) : (
            <Link to="/login" className="btn btn-primary btn-sm text-sm">
              Đăng nhập
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
