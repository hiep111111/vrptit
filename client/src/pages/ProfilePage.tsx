import { useEffect, useState } from 'react';
import { useAuthStore } from '../store/authStore';
import { getProfile, updateProfile, getMyAddresses, createAddress, deleteAddress, setDefaultAddress } from '../api/users';
import { uploadImage } from '../api/admin';
import type { Address } from '../types';

export function ProfilePage() {
  const { user, setAuth, accessToken } = useAuthStore();
  const [loading, setLoading] = useState(true);
  
  // Profile Form
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState('');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '');
  const [savingProfile, setSavingProfile] = useState(false);

  // Addresses
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [newAddress, setNewAddress] = useState({ fullName: '', phone: '', addressLine: '', district: '', city: '', ward: '', isDefault: false });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const profile = await getProfile();
      setFullName(profile.fullName);
      setPhone((profile as any).phone || '');
      setAvatarUrl(profile.avatarUrl || '');
      
      const adds = await getMyAddresses();
      setAddresses(adds);
    } catch (err) {
      console.error('Failed to load profile', err);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const updatedUser = await updateProfile({ fullName, phone, avatarUrl });
      alert('Cập nhật hồ sơ thành công!');
      if (accessToken) {
        setAuth(updatedUser, accessToken); // update store
      }
    } catch (err) {
      alert('Lỗi khi cập nhật hồ sơ');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.[0]) return;
    try {
      const url = await uploadImage(e.target.files[0]);
      setAvatarUrl(url);
    } catch (err) {
      alert('Upload ảnh thất bại');
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createAddress(newAddress);
      setShowAddressForm(false);
      setNewAddress({ fullName: '', phone: '', addressLine: '', district: '', city: '', ward: '', isDefault: false });
      loadData();
    } catch (err) {
      alert('Lỗi thêm địa chỉ');
    }
  };

  if (loading) return <div className="p-20 text-center">Đang tải...</div>;

  return (
    <div className="max-w-5xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-bold mb-8">Hồ sơ cá nhân</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Profile Form */}
        <div className="md:col-span-1 bg-white p-6 rounded-xl shadow-sm border border-gray-100 h-fit">
          <div className="flex flex-col items-center mb-6">
            <div className="w-24 h-24 rounded-full bg-gray-200 mb-4 overflow-hidden relative group">
              {avatarUrl ? (
                <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-500 text-3xl">
                  {user?.fullName.charAt(0).toUpperCase()}
                </div>
              )}
              <label className="absolute inset-0 bg-black/50 flex items-center justify-center text-white opacity-0 group-hover:opacity-100 cursor-pointer transition-opacity">
                <span className="text-xs">Đổi ảnh</span>
                <input type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
              </label>
            </div>
            <p className="text-gray-500 text-sm">{user?.email}</p>
            <p className="text-xs px-2 py-1 bg-blue-100 text-blue-800 rounded mt-2 uppercase">{user?.role}</p>
          </div>

          <form onSubmit={handleUpdateProfile} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Họ và tên</label>
              <input required type="text" value={fullName} onChange={e => setFullName(e.target.value)} className="w-full border p-2 rounded focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Số điện thoại</label>
              <input type="tel" value={phone} onChange={e => setPhone(e.target.value)} className="w-full border p-2 rounded focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
            <button disabled={savingProfile} className="w-full bg-blue-600 text-white py-2 rounded font-medium hover:bg-blue-700 disabled:opacity-50">
              {savingProfile ? 'Đang lưu...' : 'Lưu thay đổi'}
            </button>
          </form>
        </div>

        {/* Addresses */}
        <div className="md:col-span-2 space-y-6">
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold">Sổ địa chỉ</h2>
              <button onClick={() => setShowAddressForm(!showAddressForm)} className="text-sm bg-gray-900 text-white px-4 py-2 rounded hover:bg-gray-800">
                + Thêm địa chỉ mới
              </button>
            </div>

            {showAddressForm && (
              <form onSubmit={handleAddAddress} className="mb-8 bg-gray-50 p-4 rounded border">
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <input required placeholder="Họ tên người nhận" value={newAddress.fullName} onChange={e => setNewAddress({...newAddress, fullName: e.target.value})} className="border p-2 rounded" />
                  <input required placeholder="Số điện thoại" value={newAddress.phone} onChange={e => setNewAddress({...newAddress, phone: e.target.value})} className="border p-2 rounded" />
                  <input required placeholder="Tỉnh / Thành phố" value={newAddress.city} onChange={e => setNewAddress({...newAddress, city: e.target.value})} className="border p-2 rounded" />
                  <input required placeholder="Quận / Huyện" value={newAddress.district} onChange={e => setNewAddress({...newAddress, district: e.target.value})} className="border p-2 rounded" />
                  <input placeholder="Phường / Xã (Tuỳ chọn)" value={newAddress.ward} onChange={e => setNewAddress({...newAddress, ward: e.target.value})} className="border p-2 rounded" />
                  <input required placeholder="Số nhà, Tên đường..." value={newAddress.addressLine} onChange={e => setNewAddress({...newAddress, addressLine: e.target.value})} className="border p-2 rounded" />
                </div>
                <label className="flex items-center gap-2 mb-4 text-sm cursor-pointer">
                  <input type="checkbox" checked={newAddress.isDefault} onChange={e => setNewAddress({...newAddress, isDefault: e.target.checked})} />
                  Đặt làm địa chỉ mặc định
                </label>
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setShowAddressForm(false)} className="px-4 py-2 border rounded hover:bg-gray-100">Huỷ</button>
                  <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">Lưu địa chỉ</button>
                </div>
              </form>
            )}

            <div className="space-y-4">
              {addresses.length === 0 ? (
                <p className="text-gray-500 italic text-center py-4">Chưa có địa chỉ nào.</p>
              ) : (
                addresses.map(add => (
                  <div key={add.id} className="border p-4 rounded relative hover:border-blue-300 transition-colors">
                    {add.isDefault && <span className="absolute top-4 right-4 text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">Mặc định</span>}
                    <p className="font-medium text-lg">{add.fullName} <span className="text-gray-500 font-normal text-sm ml-2">{add.phone}</span></p>
                    <p className="text-gray-600 mt-1">{add.addressLine}</p>
                    <p className="text-gray-600 text-sm">{[add.ward, add.district, add.city].filter(Boolean).join(', ')}</p>
                    <div className="mt-3 flex gap-3 text-sm">
                      {!add.isDefault && (
                        <button onClick={async () => { await setDefaultAddress(add.id); loadData(); }} className="text-blue-600 hover:underline">Đặt mặc định</button>
                      )}
                      <button onClick={async () => { if(confirm('Xóa địa chỉ này?')) { await deleteAddress(add.id); loadData(); } }} className="text-red-600 hover:underline">Xoá</button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
