XỬ LÝ ĐỒ HỌA 3D CHUYÊN SÂU VÀ CƠ CHẾ THỰC TẠI ẢO
Dựa trên phân tích các file lõi trong hệ thống thư mục client/src/components/room/ (tiêu biểu như RoomScene3D.tsx và ShowroomScene.tsx), tài liệu này làm rõ các nguyên lý đồ họa máy tính, thuật toán toán học không gian và phương pháp quản lý tài nguyên 3D của hệ thống.

1. Môi trường & Ánh sáng (Environment & Lighting)
Hệ thống thiết lập một môi trường Render vật lý (Physically Based Rendering - PBR) chuẩn điện ảnh.

Khởi tạo Renderer & Tone Mapping: Trình duyệt cấu hình engine xử lý màu hiển thị thông qua WebGL. Code áp dụng gl.toneMapping = THREE.ACESFilmicToneMapping và gl.outputColorSpace = THREE.SRGBColorSpace giúp màu sắc khi có ánh sáng chói lóa (high exposure) không bị cháy sáng mà giữ được độ tương phản thực tế.
Hệ thống Chiếu sáng (Lighting):
ambientLight (intensity=0.6): Ánh sáng môi trường cơ bản đảm bảo không có góc nào tối đen hoàn toàn.
directionalLight: Đóng vai trò làm "Mặt trời" hoặc đèn chính. Code bật castShadow với độ phân giải cực cao shadow-mapSize={[2048, 2048]} để tạo bóng đổ sắc nét chân thực.
pointLight: Ánh sáng điểm đặt ngay sát trần nhà (design.wallHeight - 0.3) để tỏa sáng cục bộ.
HDRI / Environment: Sử dụng component <Environment preset="apartment" /> từ thư viện @react-three/drei. Đây là kỹ thuật ánh sáng môi trường quang học, cung cấp thông tin hình ảnh để phản chiếu lên bề mặt vật liệu kim loại, gương, hoặc kính, khiến chúng trông cực kỳ chân thực.
Vật liệu PBR: Khởi tạo tường và sàn dùng <meshStandardMaterial>. Tham số roughness={0.9} (độ nhám) được dùng để định nghĩa bề mặt tường không phản quang mạnh như gạch men.
2. Quản lý tài nguyên 3D
Việc tải một file model 3D (vài MB đến chục MB) trên trình duyệt đòi hỏi kỹ thuật tối ưu khắt khe.

Định dạng tối ưu: Toàn bộ model dùng chuẩn .glb (GL Transmission Format nhị phân), gom chung hình học, texture, và material vào một file duy nhất.
Load và Lazy-load (Suspense):
Code dùng hook useGLTF(item.model3dUrl) để fetch file. Hook này tự động parse và caching file vào RAM (người dùng load lại cùng một cái ghế sẽ không mất thêm thời gian mạng).
Kết hợp với Component <Suspense fallback={<FurnitureBox />}> của React. Khi file .glb đang tải (đang pending promise), hệ thống lập tức hiển thị một Khối hộp màu vàng (FurnitureBox) có kích thước tương đương thay thế. Khi load xong, khối hộp biến mất và cái ghế thật hiện ra. Điều này giúp FPS không bị giật/lag (blocking UI).
Deep Clone: Khi load chung 1 file model vào nhiều vị trí, code dùng thuật toán scene.clone(true). Sau đó traverse (duyệt cây) toàn bộ các nhánh lưới (isMesh) để bật tính năng castShadow và receiveShadow cho từng đa giác nhỏ trên ghế/bàn.
3. Toán học 3D & Biến đổi không gian (Spatial Transformation)
Hệ thống kết nối trực tiếp hệ trục tọa độ 2D của máy tính sang không gian 3D.

Thuật toán Map Tọa độ (Coordinate Mapping):
Điểm gốc Canvas 2D ở góc trên cùng bên trái, trong khi gốc 3D ở trung tâm màn hình.
Hệ thống sử dụng hàm canvasToWorld với hằng số PX_TO_M = 0.005 để chuyển đổi: wx = (cx - CANVAS_ORIGIN_X) * PX_TO_M. (Tọa độ X, Y 2D ánh xạ sang X, Z trong 3D).
Căn chỉnh Trọng tâm (Origin Alignment) bằng Bounding Box:
Các model .glb tải trên mạng về thường có gốc tọa độ (origin) lộn xộn. Code đã áp dụng phép toán giải tích không gian: tính toán hộp bao quanh vật thể new THREE.Box3().setFromObject(clone).
Phép dịch tiến: clone.position.set(-center.x, -bbox.min.y, -center.z) đảm bảo trục X, Z nằm chính giữa, và bề mặt dưới cùng (bbox.min.y) tiếp xúc chính xác tuyệt đối với mặt sàn (Y = 0).
Góc Xoay (Euler Rotation):
Tọa độ xoay trên giao diện quản lý bằng "Độ" (ví dụ 90°, 180°). Để WebGL hiểu, code chuyển nó sang góc Euler (Radian) với công thức: rotation.y = (item.rotation * Math.PI) / 180.
Thao tác vật lý (TransformControls): Bọc quanh đồ vật bằng TransformControls. Khi kéo chuột tịnh tiến đồ vật (isDragging), code lập tức khóa camera tổng (OrbitControls enabled = false) để người dùng không bị chóng mặt do hai phép biến đổi chạy đồng thời.
4. Cơ chế Raycaster (Bắt tia điểm chạm)
Thay vì phải code thủ công phép toán phóng tia THREE.Raycaster cực kỳ phức tạp (phóng một tia vector từ ống kính camera xuyên qua mặt phẳng tọa độ chuột 2D vào không gian 3D, sau đó tính toán cắt qua các mặt phẳng tam giác - intersectObjects). React Three Fiber đã bọc toàn bộ lại bằng Synthetic Events.

Phân tích code bắt điểm chạm tại ShowroomScene.tsx:
Mỗi khi click chuột, sự kiện onClick={handleClick} được gọi ra và truyền vào tham số ThreeEvent (chứa toàn bộ thông tin tia Raycaster va chạm vào vật gì).
Lệnh e.stopPropagation() được gọi đầu tiên để tia Raycaster không đâm xuyên qua cái ghế rồi đập xuống mặt sàn gây ra sự kiện nhận diện nhầm.
Thuật toán Tree Traversal (Duyệt cây ngược):
Khi tia Raycaster bắn trúng model .glb, nó thường chỉ đâm trúng một Node lá rất nhỏ (ví dụ: tay nắm ngăn kéo tủ).
Thuật toán findMatch(e.object) sẽ thực hiện một vòng lặp while(current) leo ngược lên Node cha (current = current.parent) cho tới khi nó tìm thấy Tên của Object trùng khớp với cấu hình meshNames định sẵn trong Database, từ đó mới xác định chính xác người dùng vừa bấm vào toàn bộ "Cái Tủ" để gọi Popup hiển thị giá tiền sản phẩm.