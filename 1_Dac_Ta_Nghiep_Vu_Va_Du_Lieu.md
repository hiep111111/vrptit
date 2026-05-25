ĐẶC TẢ YÊU CẦU VÀ THIẾT KẾ DỮ LIỆU
Dựa trên việc phân tích chuyên sâu mã nguồn (đặc biệt là thư mục server và schema.prisma), dưới đây là tài liệu đặc tả nghiệp vụ và cấu trúc dữ liệu của dự án.

1. Phân tích Usecase & Luồng nghiệp vụ
Hệ thống được thiết kế theo mô hình E-commerce kết hợp VR/3D (Marketplace), hỗ trợ 3 nhóm đối tượng chính (thông qua Enum UserRole): Customer (Khách hàng), Seller (Người bán), và Admin (Quản trị viên).

1.1. Chức năng của Người dùng (Customer)
Xác thực: Đăng ký/Đăng nhập qua Email/Password hoặc Google OAuth.
Trải nghiệm 3D/VR:
Vào xem các Showroom (Phòng mẫu 3D) dưới góc nhìn thứ nhất (FPS).
Tự thiết kế phòng qua công cụ Room Designer (vẽ tường 2D, kéo thả nội thất 3D).
Thay đổi vật liệu/kết cấu (Texture) của sản phẩm trong không gian 3D.
Tương tác xã hội & Cá nhân hóa: Thích bản thiết kế (Design Like), Lưu sản phẩm vào Wishlist, Tạo Moodboard (bảng ý tưởng thiết kế).
Mua sắm: Xem thông tin sản phẩm, thêm vào giỏ hàng, áp dụng mã giảm giá (Coupon), quản lý sổ địa chỉ (Address), và thanh toán (Checkout / Order). Đánh giá (Review) sản phẩm sau khi mua.
1.2. Chức năng của Quản trị viên (Admin) & Người bán (Seller)
Seller (Người bán): Đăng ký mở shop, quản lý sản phẩm nội thất của mình (upload model 3D, hình ảnh, biến thể màu sắc), xử lý đơn hàng (Order Items) của shop, và trả lời đánh giá (Reply Review).
Admin: Quản lý toàn bộ danh mục hệ thống (Categories), người dùng (Users), mã giảm giá (Coupons), và kiểm duyệt hoạt động của các Sellers.
1.3. Luồng nghiệp vụ cốt lõi (Từ Đăng nhập -> Mua hàng)
Đăng nhập: User đăng nhập nhận JWT Token (quản lý qua refresh_tokens).
Thiết kế phòng: User vào RoomDesignerPage. Vẽ bản đồ 2D và thả các model 3D từ Catalog vào phòng.
Lưu bản vẽ: Client gọi API /api/v1/rooms. Hệ thống tạo bản ghi RoomDesign, lưu trữ tọa độ tường vào JSON, mảng đồ nội thất vào JSON, và cấp phát 1 shareToken (UUID) để chia sẻ thiết kế công khai nếu muốn.
Mua hàng: User chốt thiết kế, hệ thống tổng hợp các món đồ nội thất trong bản thiết kế để thêm vào Giỏ hàng.
Thanh toán: Chuyển qua trang Checkout, User chọn địa chỉ giao hàng (Address), áp mã giảm giá (CouponUser), sau đó hệ thống tạo Order với trạng thái pending và ghi nhận chi tiết vào OrderItem.
2. Thiết kế Cơ sở dữ liệu (Database Schema)
Dự án sử dụng kiến trúc Backend Node.js với ORM Prisma. Theo cấu hình trong file schema.prisma, dự án đang sử dụng cơ sở dữ liệu SQLite (provider = "sqlite").

Dưới đây là các Bảng (Tables) quan trọng và cấu trúc Data field:

2.1. Bảng users (Tài khoản)
id (String - PK): Khóa chính UUID.
email, passwordHash, googleId: Phục vụ xác thực.
fullName, avatarUrl, phone: Thông tin cá nhân.
role (Enum): customer | seller | admin.
2.2. Bảng products (Sản phẩm Nội thất)
Đây là bảng trung tâm lưu trữ thông tin nội thất, kết nối với model 3D.

id (PK), sellerId (FK), categoryId (FK).
name, slug, price (Decimal), salePrice.
Kích thước thực tế: widthCm, depthCm, heightCm (để scale tỷ lệ chuẩn xác trong không gian ảo 3D).
model3dUrl (String): Đường dẫn chứa file model 3D định dạng .glb (rất quan trọng cho hiển thị VR).
status: draft | active | inactive.
2.3. Bảng orders & order_items (Đơn hàng)
orders: id, userId, totalAmount, shippingAmount, discountAmount, couponCode, status (pending, confirmed, shipped...), paymentStatus (unpaid, paid), shippingAddress (Lưu dưới dạng JSON để lưu vĩnh viễn địa chỉ tại thời điểm đặt hàng).
order_items: id, orderId, productId, sellerId, quantity, unitPrice, subtotal.
2.4. Bảng room_designs (Bản thiết kế 3D)
Bảng cốt lõi phục vụ tính năng VR/3D.

id (UUID), userId (FK).
name, roomType (ví dụ: living room, kitchen).
wallsJson (JSON): Định nghĩa mặt bằng.
furnitureJson (JSON): Định nghĩa danh sách đồ vật trong phòng.
isPublic (Boolean): Trạng thái công khai bản vẽ.
shareToken (String): Token chia sẻ qua URL.
totalPrice (Decimal): Tổng giá trị nội thất có trong phòng.
3. Mối quan hệ dữ liệu trong Bản thiết kế 3D
Một trong những điểm đặc biệt của hệ thống là cách thiết kế dữ liệu phòng 3D linh hoạt. Thay vì tạo nhiều bảng vật lý phụ thuộc (như RoomWall, RoomFurniture), hệ thống tận dụng kiểu dữ liệu JSON của SQLite/Prisma để serialize (tuần tự hóa) toàn bộ môi trường ảo xuống bảng room_designs.

Cấu trúc lưu trữ cụ thể như sau:

A. Dữ liệu wallsJson (Tường/Sàn 2D) Bao gồm một mảng các Vector 2D xác định hình học mặt bằng.

json

[
  {
    "id": "w1",
    "x1": 0, "y1": 0,    // Tọa độ bắt đầu
    "x2": 400, "y2": 0   // Tọa độ kết thúc
  },
  // ...
]
B. Dữ liệu furnitureJson (Vị trí Model 3D) Lưu trữ danh sách đồ nội thất cùng tọa độ không gian 3 chiều của chúng để render chính xác lên màn hình.

json

[
  {
    "uid": "123e4567-e89b-12d3-a456-426614174000", // Mã định danh riêng trên scene
    "productId": "prod-1234",                      // Tham chiếu tới bảng `products` để lấy giá, tên
    "x": 200, "y": 150,                            // Tọa độ vị trí trên mặt phẳng
    "yOffset": 0,                                  // Cao độ (bay lơ lửng, hoặc đặt trên bàn)
    "rotation": 90,                                // Góc xoay (độ)
    "textureUrl": "https://url/to/wood.jpg"        // URL ảnh vật liệu (nếu User tự đổi màu, dán vân gỗ)
  }
]
Phân tích luồng Load/Save dữ liệu:

Khi User lưu phòng: Client đóng gói mảng tường (walls) và đồ vật (furniture) thành JSON Text và POST lên api/v1/rooms.
Khi User load phòng: Backend trả về JSON object, Client sử dụng React Three Fiber duyệt qua mảng furnitureJson, mapping với products.model3dUrl để instantiate các Mesh 3D lên màn hình và đặt vào tọa độ x, y, yOffset đã lưu. Đây là cách thiết kế Database tinh gọn, giảm tải Join query và phản hồi tức thời cho các hệ thống VR/AR trên nền web.