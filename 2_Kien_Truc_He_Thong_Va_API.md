KIẾN TRÚC HỆ THỐNG VÀ GIAO TIẾP CLIENT-SERVER
Dựa trên phân tích mã nguồn toàn bộ hệ thống (client, server, và các file package), tài liệu này mô tả chi tiết kiến trúc tổng thể, cơ chế bảo mật và luồng quản lý trạng thái của ứng dụng.

1. Kiến trúc Backend (Server)
Backend Node.js/Express của dự án không tuân theo mô hình MVC (Model-View-Controller) truyền thống. Thay vào đó, nó sử dụng Mô hình kiến trúc theo Module / Feature-based (Domain-Driven Structure).

Tại thư mục server/src, code được chia thành các thư mục tương ứng với từng miền nghiệp vụ (domain) như: auth, products, orders, rooms, users, upload...
Mỗi thư mục thường chứa *.router.ts (định nghĩa endpoint) và *.service.ts (xử lý logic nghiệp vụ). Mô hình này giúp code dễ scale, dễ đọc và bảo trì hơn rất nhiều so với MVC cũ.
Danh sách các RESTful API Endpoints chính (Routes)
Toàn bộ routes được gom chung dưới tiền tố /api/v1/:

/api/v1/auth: Xác thực người dùng (Đăng ký, đăng nhập, cấp mới token, login bằng Google).
/api/v1/products: Quản lý sản phẩm. Lấy danh sách nội thất để hiển thị ra Showroom hoặc Catalog.
/api/v1/rooms: Quản lý Thiết kế 3D. Cho phép lưu (POST) các tọa độ wallsJson, furnitureJson của căn phòng và tải lại (GET) phòng bằng shareToken.
/api/v1/orders: Xử lý logic Giỏ hàng và Thanh toán (Tạo đơn hàng, cập nhật trạng thái đơn).
/api/v1/upload: Upload file tĩnh (Texture/Vật liệu, Model 3D hoặc Avatar).
/api/v1/users & /api/v1/sellers & /api/v1/admin: Các API phục vụ quản lý thông tin User và trang quản trị Dashboard.
2. Bảo mật & Xác thực (Security & Auth)
Hệ thống triển khai một cơ chế bảo mật tiêu chuẩn ngành:

Mã hóa Mật khẩu: Dùng thư viện bcryptjs để băm (hash) mật khẩu trước khi lưu xuống Database. Mật khẩu gốc của người dùng không bao giờ bị lộ.
Xác thực (Authentication): Dùng jsonwebtoken (JWT).
Khi User đăng nhập thành công, Server tạo ra AccessToken (có thời hạn ngắn) để truy cập API và RefreshToken (lưu vào Database bảng refresh_tokens và có thể gửi kèm qua HTTP Only Cookie).
Phân quyền (Authorization): Các API quan trọng sẽ đi qua Middleware bảo vệ. Dựa vào UserRole (customer, seller, admin) được giải mã từ JWT, middleware sẽ quyết định có cho phép request đi tiếp hay chặn lại (trả về lỗi 401 Unauthorized hoặc 403 Forbidden).
Xác thực bên thứ ba: Tích hợp google-auth-library để cho phép đăng nhập nhanh qua Google.
3. Kiến trúc Frontend (Client)
Frontend là một Single Page Application (SPA) xây dựng bằng React (Vite). Kiến trúc Component được chia theo trang (pages/) và các thành phần tái sử dụng (components/).

Cây Component Chính (Đơn giản hóa)
text

App (Chứa BrowserRouter và Config)
 ├── Navbar (Điều hướng, Giỏ hàng, Auth State)
 ├── Routes (Định tuyến các trang)
 │    ├── HomePage (Trang chủ)
 │    ├── ShopPage / ProductDetailPage (Mua sắm truyền thống)
 │    ├── ShowroomViewPage (Trang tham quan phòng 3D - dùng FPSController)
 │    │    └── ShowroomScene (Canvas 3D)
 │    ├── CheckoutPage / OrdersPage (Thanh toán)
 │    └── RoomDesignerPage (Trang thiết kế phòng chủ đạo)
 │         ├── FurnitureCatalogPanel (Menu chọn nội thất bên trái)
 │         ├── FloorPlanCanvas (Vẽ 2D - Hiển thị khi chế độ 2D)
 │         └── RoomScene3D (Dựng hình 3D - Hiển thị khi chế độ 3D)
 └── Footer
4. Quản lý Trạng thái (State Management)
Dự án không sử dụng Redux hay Context API, mà sử dụng Zustand (zustand) – một thư viện quản lý state gọn nhẹ, hiệu năng cao và rất hiện đại cho React.

Cấu trúc lưu trữ State tập trung tại thư mục client/src/store/:

4.1. Lưu trữ Giỏ hàng (cartStore.ts)
Vấn đề: Làm sao để người dùng chưa đăng nhập vẫn có giỏ hàng, và khi đăng nhập thì giỏ hàng không bị mất hoặc gộp chung với giỏ hàng cũ?
Giải pháp: Zustand kết hợp middleware persist để lưu state xuống localStorage của trình duyệt.
Giỏ hàng được lưu dưới cấu trúc Map (Record): carts: Record<string, CartItem[]>. Mỗi User ID (hoặc 'guest') sẽ có một mảng Cart riêng biệt.
Khi người dùng addItem, cartStore sẽ kiểm tra xem Product ID và Variant ID đã tồn tại chưa. Nếu có thì tăng quantity, nếu chưa thì thêm mới vào mảng.
4.2. Lưu trữ "Tọa độ các vật thể 3D" (roomStore.ts)
Mọi tương tác của người dùng trên bản vẽ 2D hoặc môi trường 3D đều thay đổi State trong roomStore, sau đó React Three Fiber sẽ tự động phản ứng lại (Re-render) để dời vị trí Mesh 3D.
Dữ liệu phòng được lưu trong State design, bao gồm walls (các bức tường) và furniture (nội thất).
Mỗi phần tử nội thất chứa tọa độ 3D ảo:
x, y: Tọa độ mặt bằng sàn (ứng với X và Z trong không gian 3D của Three.js).
yOffset: Cao độ của vật thể (nếu là đèn thả trần hoặc đồ để trên bàn).
rotation: Góc xoay (theo trục Y) bằng độ.
Khi người dùng kéo thả vật thể 3D (sử dụng TransformControls), sự kiện onChange sẽ liên tục bắt tọa độ mới và gọi hàm updateFurniture(uid, {x, y, yOffset}) để cập nhật lại Zustand Store. Lúc người dùng bấm nút Lưu, Store này sẽ serialize thành chuỗi JSON và bắn API /api/v1/rooms xuống Backend.