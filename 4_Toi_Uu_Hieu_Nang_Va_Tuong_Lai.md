KIỂM THỬ, TỐI ƯU HIỆU NĂNG VÀ HƯỚNG PHÁT TRIỂN
Dựa trên việc kiểm tra mã nguồn hệ thống xử lý Client (React) và 3D Engine, dưới đây là đánh giá kỹ thuật về hiệu năng, các rủi ro tồn đọng cùng với giải pháp kiến trúc nâng cấp cho tương lai.

1. Tối ưu Rendering 3D: Hiện tại & Rủi ro
1.1. Các biện pháp tối ưu đã được áp dụng trong code
Nhà phát triển đã áp dụng một số phương pháp rất tốt của React để đảm bảo 3D Engine chạy ổn định:

Áp dụng useMemo cực kỳ hiệu quả: Trong các file như RoomScene3D.tsx hay ShowroomScene.tsx, thuật toán nhân bản model (scene.clone()) và tính toán Bounding Box cực kỳ nặng. Tác giả đã bọc chúng trong useMemo với dependency array hợp lý. Điều này giúp hệ thống chỉ tính toán khung xương vật thể đúng một lần duy nhất lúc vừa load xong, bất chấp việc React có re-render bao nhiêu lần đi chăng nữa.
Tái sử dụng Geometry & Lazy Load: Việc dùng useGLTF của Drei ngầm định cung cấp cơ chế Caching cực mạnh. Nếu user đặt 10 cái ghế giống nhau vào phòng, file .glb chỉ bị tải qua mạng 1 lần và Geometry được dùng chung. Khung xương Placeholder (<FurnitureBox>) bọc trong Suspense giúp ứng dụng không bao giờ bị đứng hình.
1.2. Rủi ro rò rỉ bộ nhớ (Memory Leak) & Sụt giảm FPS (Drop FPS)
Rủi ro FPS tụt thê thảm do Shadow Map: Ánh sáng directionalLight đang thiết lập shadow-mapSize={[2048, 2048]}. Cộng thêm việc code đệ quy duyệt toàn bộ Mesh trong model để gán castShadow = true và receiveShadow = true. Nếu một phòng có 50 đồ nội thất phức tạp (nhiều nếp nhăn, vân vải), quá trình tính toán đổ bóng chéo lên nhau sẽ ngốn sạch VRAM của GPU, gây drop FPS nghiêm trọng trên máy yếu.
Draw Calls: Code không sử dụng InstancedMesh (Kỹ thuật vẽ hàng nghìn vật thể chung 1 lượt). Mỗi đồ vật vẫn là 1 draw call riêng rẽ.
Rủi ro Memory Leak ở Texture: Chức năng TextureApplier cho phép người dùng up ảnh dán lên bề mặt gỗ/vải. Nếu người dùng liên tục đổi texture 100 lần, các file ảnh (Material/Texture) cũ chưa được lệnh gọi .dispose() dọn dẹp, dẫn đến tràn bộ nhớ RAM của trình duyệt.
2. Luồng Xử lý Lỗi (Error Handling)
Lỗi từ API (Backend): Trong ShowroomViewPage.tsx, khi click vào vật thể để gọi API lấy giá tiền (getProduct), code đã bọc cẩn thận bằng try...catch và dùng biến fetchingRef để chống Spam Click. Nếu mạng đứt hoặc API lỗi, khối catch sẽ nuốt lỗi (âm thầm bỏ qua) và khối finally đóng trạng thái Loading, giúp màn hình không bị treo cứng.
Lỗi tải File 3D (Corrupted GLTF):
Mặc dù có <Suspense>, nhưng hệ thống chưa áp dụng <ErrorBoundary> bọc bên ngoài <Canvas>.
Nghĩa là, nếu một file .glb bị hỏng, lỗi cấu trúc hoặc quá nặng dẫn đến timeout tải file, Three.js sẽ văng Exception (Ngoại lệ) không kiểm soát. Hệ quả là toàn bộ giao diện <Canvas> đen thui hoặc trắng xóa khiến người dùng phải F5 lại trang. (Cần fix gấp bằng cách thêm React ErrorBoundary).
3. Đề xuất Kiến trúc tương lai (Vật lý & Kính VR)
Để nâng cấp đồ án từ mức "Mô phỏng 3D" lên mức "Metaverse / VR chuyên nghiệp", cần phải tích hợp thêm 2 Engine sau:

3.1. Tích hợp Engine Vật lý (Physics - @react-three/rapier)
Hiện tại khi di chuyển (WASD) góc nhìn có thể đi xuyên qua tường nhà, bàn ghế (Noclip). Rapier là thư viện vật lý viết bằng Rust biên dịch sang WebAssembly cực nhanh.

Cách triển khai:

Bọc toàn bộ Scene bằng thẻ <Physics>.
Biến các bức tường (RoomWalls), sàn nhà thành vật thể Tĩnh bằng cách bọc chúng trong thẻ <RigidBody type="fixed">.
Thay thế Camera Controller hiện tại bằng cụm nhân vật có vật lý:
tsx

<RigidBody type="dynamic" colliders="capsule">
   <PlayerCamera />
</RigidBody>
Lợi ích: Hệ thống sẽ tự động gán lực hấp dẫn (Gravity), camera sẽ rớt chạm mặt sàn. Khi đi bộ đụng vào tường hay ghế, bộ va chạm (Collider) sẽ cản lại không cho đi xuyên qua. Có thể cầm nắm đồ nội thất ném đi như đời thật.
3.2. Tích hợp WebXR API (Kết nối Kính VR - @react-three/xr)
Thay vì chỉ dùng chuột và màn hình máy tính, ta sẽ biến hệ thống thành môi trường tương tác ngay trên kính Meta Quest hoặc Apple Vision Pro.

Cách triển khai:

Bọc <Canvas> bằng <XR>. Gắn một nút createVRButton ở ngoài UI để kích hoạt chế độ đeo kính.
Thêm hai component <Controllers /> và <Hands /> vào Scene. Lúc này khi đeo kính, người dùng sẽ thấy 2 bàn tay ảo của mình di chuyển tương ứng theo đời thực.
Thay đổi cơ chế Raycaster chuột hiện tại bằng <Interactive>:
tsx

<Interactive 
   onSelect={() => showProductPopup(product.id)}
   onSqueeze={() => pickupFurniture()}
>
   <GLTFFurniture item={item} />
</Interactive>
Lợi ích: Người chơi sẽ "bóp cò" tay cầm VR để phóng tia laser chọn đồ nội thất, sau đó "nắm" tay lại để nhấc chiếc ghế lơ lửng trong không trung và mang ra vị trí khác. Mang lại trải nghiệm Metaverse thực thụ.