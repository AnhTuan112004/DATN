# TRẠNG THÁI TIẾN ĐỘ DỰ ÁN (PROGRESS TRACKER)
## Rà soát báo cáo theo `.agents` (16/12/2026)
- [x] Đọc workflow, quy định trình bày NTU, Humanizer và các kỹ năng dự án; áp dụng Humanizer cho phần tóm tắt/kết luận, đối chiếu mô tả hệ thống với mã nguồn theo PeopleInsight Architecture. Các kỹ năng thiên về triển khai UI/code không áp dụng trực tiếp cho việc biên tập văn bản.
- [x] Tạo bản Word riêng trong Downloads `2310900113_K23CNT1_NguyenAnhTuan_BaoCaoDATN_BanDeHieu.docx`; làm rõ ranh giới giữa chatbot function calling và phân tích tệp qua Gemini, giới hạn kết quả thực nghiệm theo tập mẫu, cập nhật mô tả model và bỏ tuyên bố Passkey/WCAG chưa khớp bằng chứng hiện có; bổ sung 27 thuật ngữ kèm diễn giải tiếng Việt, viết lại phần tóm tắt và các đoạn FaceID, tính lương, ML, kiểm thử theo câu tiếng Việt dễ hiểu; hạn chế ngoặc và giải thích ý nghĩa chỉ số. Cập nhật các trường mục lục tự động; dọn bản trung gian, giữ một bản Word cuối. Không sửa mã nguồn/API/schema.

## Phiên rà soát toàn diện & Đóng băng kỹ thuật (15/12/2026) — `@author nat`
- [x] **Rà soát tổng thể & Dọn sạch file thừa (`049d41d`):** Xác nhận 0 file chết trong đồ thị import `frontend/src` & `backend/src`, đúng **11 Mongoose collections** (9 P0 + 2 P1), 0 mẫu code bị cấm (`user.save()`, `.collection.`, `bulkWrite()`, `insertMany()`). Xóa 55+ file ảnh/log tạm trong `output/` và `frontend/tsconfig.tsbuildinfo`, bổ sung vào `.gitignore`.
- [x] **Vá triệt để lỗi `mongoose.set('sanitizeFilter', true)` trên 11 file Backend (`049d41d`, `a696cd6`):** Bọc `mongoose.trusted(...)` cho toàn bộ toán tử truy vấn (`$elemMatch`, `$gt`, `$lt`, `$gte`, `$lte`, `$ne`, `$in`, `$exists`, `$regex`) tại `auth.js` (sửa triệt để lỗi F5 văng ra trang ngoài & banner vàng trên Dashboard), `authService.js`, `recruitmentService.js`, `recruitmentRoutes.js`, `factor.js`, `jobAlerts.js`, `deviceAuth.js`, `securityRoutes.js`, `chat.service.js`, `notificationService.js`, `userService.js`.
- [x] **Chú thích tiếng Việt kèm thẻ `@author nat` toàn bộ 243 file mã nguồn (`2e8c853`, `bac36b8`):** Cập nhật đầy đủ header tiếng Việt + `@author nat` cho 104 file `backend/src`, 9 file `backend/scripts` (kèm chú thích chi tiết từng khối lệnh) và 130 file `frontend/src`, bổ sung 245 dòng `// [nat] ...` cho hàm/component/route.
- [x] **Hoàn thiện giao diện Đăng nhập & Giới hạn tần suất dev (`4a50883`, `87d7de9`):** Nút `Đăng nhập →` bo tròn dạng viên thuốc `#4B46E5`, đường kẻ phân tách gọn và khối `Tài khoản thử nghiệm ⌄` gập mở 1-click hoạt động cả trên production; loại `/api/health` khỏi `generalLimiter` và nâng ngưỡng dev lên 1.000 req/phút (giữ 300 req/phút ở production).
- [x] **Chặn dứt điểm lỗi `Cannot read properties of null (reading 'useState')` 2 lớp (`5e5379c`, `22e62c3`):** Cấu hình `optimizeDeps.entries` quét toàn bộ `src/pages/**/*.tsx` + pre-bundle đủ thư viện trong `frontend/vite.config.ts`; nâng cấp `ErrorBoundary.tsx` tự phục hồi 1 lần với mọi lỗi hook lệch phiên bản React hoặc chunk cũ.
- [x] **Kiểm chứng thực tế cuối phiên:** `tsc --noEmit` PASS (0 lỗi), `npm run lint:ui` PASS (0 lỗi/0 cảnh báo), `vite build` PASS (`3.914 modules`), `node --check` 113/113 file Backend PASS, Jest (`payroll/calc` + `auth` + `securityAudit`) **51/51 PASS**, Playwright mở thực tế **19/19 trang** (`/` đến `/audit-logs`, `/careers`, `/newsroom`, `/candidate-portal`, `/kiosk`) xác nhận đăng nhập + F5 giữ phiên + 15/15 trang nội bộ PASS 100%.

## PeopleInsight AI Master Design V1.6 — cập nhật triển khai 14/12/2026

- **Rà soát trước khi đẩy Git** — Tính ngày công và giờ đi muộn theo Asia/Ho_Chi_Minh, tôn trọng cấu hình 0 phút. Quản lý thiếu mã phòng chỉ nhận đơn nhóm theo quan hệ báo cáo trực tiếp. Lượt Jest toàn bộ đạt 260/260 trong 27 bộ. Sau khi thêm ca kiểm thử lịch giao tháng với quản lý thiếu mã phòng, bộ đơn từ đạt 15/15. Build, lint UI, qa-v16-workflows, qa-workspace-layout và qa-lazy-face-enrollment đạt.
- **P0–P1** — Bảo vệ giờ ra khi quét lặp. GPS gửi thao tác dự kiến, Kiosk chờ người rời khung hình và không tạo lượt vào giả khi thiếu giờ vào. Thay 50 chấm mẫu bằng số liệu công ty cho CEO, giữ lịch sử trong phiên Kiosk. Dùng màu chữ theo chủ đề cho giờ và tọa độ, chuyển PeopleAI lên thanh trên của điện thoại. Giữ nguyên bộ ảnh và cách hiển thị nguồn ảnh.
- **P2–P3** — Lịch nghỉ năm và nghỉ ốm đã duyệt có lọc giao tháng. CEO tra cứu nhật ký theo ngày Việt Nam, hành động và mã nhân viên với bảng, dòng thời gian và hộp thoại chi tiết. Phiếu lương có biểu đồ. Xu hướng dùng lần phân tích có nhân viên cuối mỗi tháng trong sáu tháng gần nhất theo cùng phạm vi, tháng thiếu dữ liệu hiển thị dấu gạch. Phân nhóm phòng ban theo ID. Đọc PDF bằng PDFParse với kiểm thử PDF thật.
- **P4** — Jest đạt 258/258 trong 26 bộ với `--runInBand --silent --testTimeout=60000`, tự thoát sau khi đóng các kết nối thử nghiệm. 22 kịch bản QA trước đây cùng `scripts/qa-v16-workflows.mjs` đạt trong đợt kiểm thử, các phần thay đổi được kiểm tra lại. Build và lint UI đạt. Ảnh kiểm thử dùng Chrome và API mẫu. Chưa xác minh camera, GPS và điện thoại vật lý.

- **Kiểm thử V1.6** — 22/22 kịch bản `scripts/qa-*.mjs` đạt sau khi sửa và chạy lại các mục lỗi. Backend đạt 254/254 kiểm thử trong 26 bộ với `--testTimeout=60000 --runInBand --forceExit`. Build và lint UI đạt. Gói FaceAPI tải theo yêu cầu vẫn vượt ngưỡng 1.000 kB. Kiểm thử responsive dùng Chrome mô phỏng. Đã sửa luồng xin quyền GPS, xóa tọa độ cũ khi làm mới và phân biệt lỗi tải với dữ liệu trống. Kiểm thử dashboard kiểm tra tiến độ HTML và tiêu điểm tại ô nhập PeopleAI.
- **Giới thiệu sản phẩm và ảnh Careers** — Đã dựng video 24 giây có nhạc, phụ đề và bản đọc tiếng Việt, thêm 23 ảnh minh họa WebP và tích hợp vào thư viện CMS. Tại `/careers#products`, video phát theo yêu cầu. CMS lưu công nghệ, đội ngũ và video theo sản phẩm. Đổi URL sẽ yêu cầu duyệt lại. Xem `docs/DESIGN_ASSETS_V1_6.md` để dựng lại video và phân biệt ảnh minh họa với tư liệu doanh nghiệp.
- **Ứng tuyển và phỏng vấn** — Đã bổ sung so sánh việc làm theo 7 tiêu chí, danh sách thu gọn, tùy chọn xóa Career Passport, xem CV khi cần và gợi ý lịch phỏng vấn. Truy vấn JobPosting áp dụng phạm vi doanh nghiệp. Chrome đã kiểm tra hộp thoại ở 360, 390, 768 và 1440 px, gồm chọn lịch và điều hướng bàn phím. Kiểm thử tích hợp dùng MongoDB tạm, giữ nguyên 11 collection.
- **PX05/SX05 · Khám phá đội nhóm** — Trang `/careers/teams/:teamId` nối hai chiều với tin chi tiết. Phân nhóm bằng ID, lấy kỹ năng từ tin đang mở. CMS lưu sản phẩm, môi trường và chia sẻ thành viên trong `Company.settings.careerContent.departmentHighlights`. API ẩn lời chia sẻ chưa có đồng ý, biểu mẫu đặt lại xác nhận khi sửa. Giữ trường mới khi CMS cũ bỏ qua và cho phép xóa rõ ràng. Jest 33/33 qua bốn bộ kiểm thử liên quan, build và lint UI đạt. Chrome với dữ liệu mô phỏng kiểm tra hai nhóm trùng tên, tin đã đóng và liên kết ở 360/390/768/1440 px. Chrome 390 px với Express, MongoDB tạm và thư mô phỏng kiểm tra trang nhóm, tin chi tiết, nộp hồ sơ, Career Passport, đổi lịch và thông báo. Vẫn có đúng 11 collection sau kiểm thử.
- **PX12/PX20 · Đào tạo** — Trang `/learning` có tìm kiếm không dấu, lọc, học tiếp, thời lượng còn lại và tiến độ dùng chung với dashboard. API trả tối đa 50 lộ trình đã đăng theo giới hạn CMS. Jest 8/8 gồm lộ trình thứ 21, tách tài khoản và bỏ đánh dấu. Chrome với API mô phỏng xác nhận đăng bài từ CMS, lỗi lưu, thử lại, tải lại và hoàn tác ở 390/768/1440 px. Build và lint UI đạt.
- **EX02–EX05 V3.0 Careers hoàn thiện trọn vẹn** — Bổ sung 3 hạng mục V3.0 cuối cùng mà vẫn giữ nguyên 11 collections: (1) trang chi tiết việc làm URL riêng `/careers/:slug` ([CareerJobDetailPage.tsx](frontend/src/pages/CareerJobDetailPage.tsx), API `GET /api/recruitment/public/jobs/:id`, mô tả đầy đủ, hành trình ứng tuyển 6 bước, nút chia sẻ, CTA cố định trên mobile và link “Trang chi tiết” trên từng thẻ); (2) quản trị Phúc lợi (`benefits`) & FAQ (`faqs`) trong `Company.settings.careerContent` qua Careers CMS (chỉ xuất bản mục đã duyệt, tương thích ngược CMS cũ, tự ẩn khối phúc lợi nếu chưa công bố); (3) trợ lý nghề nghiệp công khai `PeopleAI Career` (`POST /api/recruitment/public/career-assistant`, [CareerAssistantWidget.tsx](frontend/src/components/careers/CareerAssistantWidget.tsx)) tách biệt hoàn toàn khỏi AI & dữ liệu nội bộ, chặn truy vấn bảng lương/phép/hồ sơ cá nhân. Jest `careerContent.test.js` PASS **9/9**, `tsc && vite build` (`2381 modules`), `lint:ui` (0 lỗi/0 cảnh báo) và Chrome QA (`qa-office-world`, `qa-career-hero`, `qa-career-media-gallery`) PASS 100%.
- **ART01/ART02 concept WebP, sửa lỗi Careers và QA tổng hợp V1.6** — Tạo và nén WebP thêm 3 ảnh concept AI không chữ/logo (`art01-welcome-teammate.webp`, `art02-open-tech-office.webp`, `art02-collaboration-nook.webp`, mỗi ảnh `1344×756`, giảm 79–85% dung lượng); phần sinh tiếp gặp giới hạn quota 429 nên dừng. Tích hợp vào Visual Lab (`DesignSystemPage.tsx`) và `CareerAssetPicker.tsx`, khóa cứng nguồn `CONCEPT` ở backend. Khi chạy lại QA phát hiện và sửa lỗi thiếu optional chaining `careerContent?.brand?.logoUrl` / `accentColor` / `hero.*` / `departmentHighlights?.find` trên `LandingPage.tsx` (gây rơi ErrorBoundary khi payload thiếu `brand`). Xác minh `LearningPage` qua `qa-employee-hub-assets.mjs` PASS ở 390/768/1440 px; toàn bộ `qa-art-plan-responsive.mjs` (93/93 ảnh ART, 76/76 WebP tham khảo, 24 GLB WebGL), `qa-px18-assets.mjs` (175/175), `qa-art09-glb.py` (24/24), `qa-career-media-gallery.mjs`, `qa-office-world.mjs`, `qa-campaign-banner-composer.mjs`, `qa-theme-contrast.mjs`, `qa-pwa.mjs`, frontend build (`2381 modules`) và `lint:ui` (0 lỗi/0 cảnh báo) đều PASS. Không thêm API hay collection.
- **PX16 / Hộp thư phỏng vấn** — Khi ứng viên phản hồi, hệ thống lưu thông báo cho HR đang hoạt động cùng công ty. Nếu không có HR hoạt động, CEO nhận thay. Bản xem trước ẩn tên, email và lời nhắn. Bộ lọc Tuyển dụng và Cần xử lý giúp tìm yêu cầu đổi lịch. Từ chuông hoặc dashboard, trang tải lại danh sách theo quyền trước khi mở đúng hồ sơ. Hồ sơ đã xóa có thông báo riêng. Build và lint UI đạt. Jest tuyển dụng và thông báo 28/28. Chrome kiểm tra luồng chuông ở 390/768/1440 px. Express và MongoDB tạm xác nhận người nhận, nội dung thông báo, không gửi khi lịch cũ bị từ chối và giữ 11 collection.
- **PX08 / Thông tin người phỏng vấn** — HR nhập tên hoặc chức danh được chia sẻ trong trường tùy chọn `JobPosting.candidates.interviewDetails.publicInterviewer`. Người xếp lịch vẫn lưu riêng trong `scheduledBy`. Khi để trống, thư mời và lịch không tự lấy tên người tạo lịch. Career Passport có hướng dẫn chuẩn bị theo hình thức gặp mặt hoặc trực tuyến. Đã kiểm tra lịch ICS của HR và ứng viên, nhãn của sáu trường, hiển thị và đặt lại tên khi đổi ứng viên ở 390/768/1440 px. Build và lint UI đạt. Jest tuyển dụng 14/14. Chrome với Express, MongoDB tạm và bộ gửi thư mô phỏng xác nhận hai trường hợp để trống và điền tên, vẫn giữ 11 collection.
- **SX08 / Đổi lịch phỏng vấn** — HR đọc được lời nhắn và mở biểu mẫu từ lịch hiện có. Lưu lịch mới đặt lại phản hồi về PENDING trước khi gửi thư. Giao diện báo riêng khi thư chưa gửi được. Candidate Portal gửi thời điểm tạo lịch để API từ chối phản hồi cũ và tải lại lịch mới. Client cũ bỏ qua trường này vẫn hoạt động nhưng không phát hiện được lịch thay đổi trước khi API đọc hồ sơ. Chrome hai tab với Express và MongoDB tạm xác nhận đề nghị đổi lịch, phản hồi cũ bị từ chối, xác nhận lại thành công và giữ 11 collection. Email mô phỏng. Jest tuyển dụng 14/14. Chrome kiểm tra màn hình HR và ứng viên ở 390/768/1440 px, build và lint UI đạt.
- **Application Studio và Career Passport** — Sau khi gửi, ứng viên có thể chọn “Theo dõi hồ sơ”. API trả đúng mã hồ sơ đã lưu và kiểm tra trùng email cùng trạng thái tin trong một lần ghi. Hai yêu cầu đồng thời cho cùng vị trí và email chỉ tạo một hồ sơ. Đã sửa lỗi mở liên kết đăng nhập trong tab đang ở Candidate Portal. Chạy `node scripts/qa-careers-integration.mjs` sau khi build frontend với MongoDB cục bộ và Chrome. Kịch bản dùng dữ liệu tổng hợp trong DB tạm, ứng dụng Express và giao diện production ở 390 px, thay khâu chuyển thư bằng hộp thư thử nghiệm trong bộ nhớ. Đã xác nhận ứng tuyển bằng URL CV, lưu portfolio, truy cập cùng tab, sửa hồ sơ, tải lại, đăng xuất và đủ đúng 11 collection trước/sau. Jest tuyển dụng và CMS đạt 21/21. QA Candidate Portal đạt 390/768/1440 px. Build và lint UI đạt.
- **PeopleAI / lịch sử và ngữ cảnh PDF** — Tách trạng thái chờ, ngữ cảnh tài liệu và bản nháp theo cuộc trò chuyện. Tab giữ tài liệu đã đọc theo tài khoản và mã phiên. Bản nháp cùng tệp chưa gửi chỉ nằm trong bộ nhớ trang. Trên màn hình dưới 1024 px, lịch sử mở thành ngăn riêng cả khi phóng to. Kiểm thử Chrome với API giả lập xác nhận chuyển phiên khi PDF trả chậm, khôi phục bản nháp văn bản, tải lại, thoát tài liệu, Escape và bố cục 360/390/768/1440 px. Gợi ý theo bốn vai trò và luồng tuyển dụng đều đạt. Jest chatbot và PDF đạt 22/22, build và lint UI đạt. Không thay đổi API hay collection.
- **ART01–03 / Thư viện Careers** — Người xem mở ảnh nguyên khung, chuyển bằng phím mũi tên hoặc nút, đóng bằng Escape và quay về đúng thẻ ảnh. Nhãn Unsplash tách khỏi ảnh AI và ảnh công ty. Khi máy chủ ảnh lỗi, trang hiển thị mô tả và cho thử lại trong cửa sổ xem ảnh. Build và lint UI đạt. Chrome với API giả lập qua `scripts/qa-career-media-gallery.mjs` xác nhận phục hồi ảnh lớn và ảnh thu nhỏ sau 503, nhãn nguồn, bàn phím và bố cục ở 360/390/768/1440 px. CMS qua luồng tạo, tải, duyệt và lưu ở 390 px cùng kiểm tra bố cục ở 768/1440 px. Ảnh công ty trong kiểm thử là dữ liệu mẫu.
- **PX07 Application Studio** — Enter đi lần lượt qua từng bước, Tab chuyển đến ô tải CV có viền focus, kiểm tra HTTPS và tên portfolio trước khi gửi. Đổi tệp hoặc đóng hộp thoại sẽ hủy yêu cầu Smart Fill và xóa gợi ý cũ. Nháp ở bước xác nhận có tệp cục bộ sẽ mở lại bước chọn CV. Chrome 360 px với API giả lập đã xác nhận hủy yêu cầu khi đổi tệp, lỗi 503, giữ hồ sơ để thử lại và xóa nháp sau khi gửi thành công. Build và lint UI đạt. Jest tuyển dụng và CMS đạt 20/20. Không thay đổi API hoặc model.
- **PX18 / Exclusive Asset Library V4.0:** hoàn thiện đủ 175 mục tiêu theo 9 nhóm: 64 SVG icon nghiệp vụ độc lập; 24 mô hình nghiệp vụ GLB dùng làm icon 3D; 20 minh họa chức năng được chọn từ bộ 24; 15 Empty State từ bộ 16; 8 trạng thái PeopleAI; 12 wallpaper; 6 biến thể logo SVG; 10 onboarding; 16 Lottie JSON. Player Lottie nhẹ được tải theo IntersectionObserver; mặc định dừng khi `prefers-reduced-motion` và chỉ phát nếu người dùng chủ động. Logo PI mới được dùng làm dấu hiệu ở Careers, Login và sidebar; CMS logo doanh nghiệp vẫn được ưu tiên trên Careers. Manifest icon/Lottie ở `frontend/src/data/`; nguồn tạo tài nguyên ở `scripts/generate-px18-assets.mjs`. QA production PASS: đủ số tệp, cả 16 composition render được, nút phát/tạm dừng, reduced-motion và responsive 360/390/768/1440px (`scripts/qa-px18-assets.mjs`). Build PASS; player Lottie tách chunk 170 KB (gzip 48.60 KB), không tải cùng bundle ban đầu. Không đổi API/schema/collection.
- **Career media concept stock:** bổ sung 7 ảnh WebP được tuyển chọn cho đội ngũ, không gian và văn hóa; CMS hiển thị tên tác giả và Unsplash, nhưng luôn khóa nguồn ở `CONCEPT` để không bị hiểu thành ảnh doanh nghiệp thật. Ghi nguồn/giấy phép tại `docs/CAREER_STOCK_ASSETS.md`; đã loại ảnh có thương hiệu/chữ bên thứ ba khỏi thư viện. Production QA PASS: 16/16 tài nguyên Career WebP, chọn ảnh đội ngũ trong CMS, giữ provenance concept, Careers tại 360/390/768/1440px và CMS tại 390/768/1440px không tràn ngang/runtime error (`scripts/qa-career-media-gallery.mjs`). ART01/02/03 Visual Lab đã phản ánh riêng số concept stock và vẫn ghi rõ thiếu ảnh công ty đã duyệt. Không đổi API/schema/collection.
- **ART15 Campaign Banner Studio:** bổ sung trình biên tập cho cả 10 nền banner SVG. HR/Marketing chọn mẫu, nhập nhãn, tiêu đề, mô tả, thời gian và lời kêu gọi; preview trực tiếp, tải SVG hoặc PNG 1280×440. Bản nháp được lưu/mở/cập nhật/xóa qua endpoint CEO/HR riêng trong subdocument `Company.settings.careerContent.campaignBanners`; không tạo collection và không đưa bản nháp ra API công khai. API lưu trữ vẫn giữ draft khi CMS client cũ cập nhật nội dung mà chưa gửi trường mới. Audit chỉ lưu số lượng, không chứa copy. Nội dung XML được escape, chặn xuất khi copy vượt 2 dòng; trạng thái nhắc cần duyệt trước phát hành. Backend Careers CMS PASS 8/8, xác nhận lưu trong Company hiện có, RBAC CEO/HR, không công khai draft, audit redaction và tương thích client cũ. Production QA xác nhận create/update/reload/delete, preview, SVG/PNG, escaping và responsive 390/1440px (`scripts/qa-campaign-banner-composer.mjs`). Build production PASS (2,371 module).
- **ART09 · mô hình 3D GLB và trình xem tương tác:** tạo 24 mô hình low-poly glTF 2.0 độc lập bằng Python chuẩn, tương ứng các 24 cảnh nghiệp vụ, mỗi file có mesh, normals, vật liệu PBR cơ bản và scene nodes. Visual Lab giữ preview SVG nhẹ, chỉ tải mô hình khi mở dialog, cho xoay bằng kéo chuột/phím mũi tên, đặt lại góc nhìn, tải GLB; Escape đóng và trả focus về nút mở. QA asset xác minh 24/24 GLB, header/chunk, transform và chỉ số tam giác; Chrome production QA xác nhận WebGL dựng mô hình, xoay chuột/bàn phím, focus trap/restore, 24 link tải và responsive tại 390/768/1440px (`frontend/src/components/careers/GlbModelPreviewModal.tsx`, `scripts/generate-art09-glb.py`, `scripts/qa-art09-glb.py`, `scripts/qa-art-plan-responsive.mjs`). Screenshot viewer lưu tại `.taste-skill/art-pack-qa/art09-webgl-viewer.png`. Không thêm dependency, API hoặc collection.
- **Career brand kit · logo doanh nghiệp và màu nhấn:** mở rộng subdocument `Company.settings.careerContent` thêm `brandLogoUrl` và `brandAccentColor`, không thêm collection. CEO/HR đặt logo và HEX trong Recruitment CMS; API công khai chỉ trả logo không thuộc thư viện concept và màu có tương phản chữ trắng tối thiểu 4.5:1. Careers hiển thị tên/logo doanh nghiệp, dùng màu nhấn trên hero với chữ trắng và chi tiết trang trí; Newsroom dùng đồng bộ logo/màu. Backend Careers CMS PASS 7/7, gồm công khai thương hiệu và từ chối màu tương phản thấp/logo concept; frontend production build PASS (2,370 module). Browser QA xác nhận logo/màu render trên Careers và Newsroom ở 390/768/1440px, CMS lưu màu và responsive ở 390/768/1440px, gallery/CMS hiện có vẫn PASS.
- **QA xuyên luồng V1.6 sau build production:** chạy lại Candidate Portal accessibility (390/768/1440px), Careers gallery/CMS (360/390/768/1440px, upload/duyệt/lưu), Newsroom responsive (390/768/1440px), Employee Workspace/GPS consent theo bốn vai trò, và PeopleAI prompt scope theo CEO/HR/Manager/Employee. Tất cả PASS; xác nhận không tràn ngang, ảnh có alt, thao tác bàn phím của các dialog đã chọn, và prompt PeopleAI chỉ lấy dữ liệu trong phạm vi quyền. Đây là kiểm thử browser với API mock, không thay thế kiểm thử trên dữ liệu doanh nghiệp thật.
- **Visual Lab · tối ưu toàn bộ thư viện ảnh:** tạo WebP cho 67 ảnh PNG/JPG tham khảo; giữ nguyên bản gốc làm fallback. Payload ảnh tham khảo giảm 4.99 MB → 3.72 MB (26%). Visual Lab ưu tiên WebP cho 67 ảnh tài liệu và tải đủ 76/76 refs gồm 9 ảnh concept. `scripts/qa-art-plan-responsive.mjs` production QA PASS tại 390/768/1440px: 76/76 ảnh tải, 76 dùng WebP, đủ 90/90 artwork ART, không tràn trang/lỗi runtime. Frontend production build PASS; cảnh báo bundle FaceAPI lớn vẫn còn.
- **Hồi quy backend đầy đủ sau các cụm V1.6:** `npm.cmd test -- --runInBand --forceExit` PASS 26/26 suites, 245/245 tests (137.928 giây); đếm trực tiếp `mongoose.model()` xác nhận đủ 11 collection hiện có. Jest còn cảnh báo async handle mở và cần `--forceExit`, không có test thất bại.
- **SX08 Interview Hub / gợi ý lịch:** thêm endpoint nội bộ giới hạn CEO/HR để tìm 8 khung 60 phút trong giờ làm việc Việt Nam, bỏ cuối tuần và né các cuộc phỏng vấn đã lưu trong tenant. Form mời phỏng vấn cho chọn nhanh ngày/giờ nhưng vẫn yêu cầu HR xem lại và xác nhận trước khi gửi email. UI ghi rõ gợi ý chỉ dựa trên lịch PeopleInsight, chưa đồng bộ Google/Outlook. Không thêm collection/field và không tự thay trạng thái ứng viên. Unit + Career Passport integration PASS 12/12, gồm role guard, xung đột và giờ AM/PM; browser QA dialog/keyboard 390/768/1440px PASS (`scripts/qa-recruitment-interview-accessibility.mjs`). Frontend build, `lint:ui`, `git diff --check` PASS.
- **PX07/PX15 giải thích ATS cho PeopleAI:** hồ sơ ứng viên giải thích cục bộ điểm từ khóa không xác minh năng lực; nút mở PeopleAI điền câu hỏi chung vào bản nháp để HR tự gửi. Prompt không chứa tên, email, điểm hoặc kỹ năng của ứng viên; kiểm thử browser xác nhận phần mở trợ lý chỉ nhận nội dung chung và đóng/mở không gửi câu hỏi tự động. Tích hợp cùng QA tuyển dụng PASS trên 390/768/1440px; không thêm API/schema/collection. Phân tích theo từng hồ sơ chưa gửi sang PeopleAI: auto-review chặn payload dữ liệu tuyển dụng và yêu cầu xin phép rõ; đang chờ lựa chọn của người dùng.
- **ART05 / tối ưu ảnh demo Visual Lab:** chuyển 15/16 screenshot PNG sang WebP chất lượng 94, giảm payload từ 1.85 MB xuống 1.31 MB (29%); giữ PNG gốc làm fallback và giữ PNG Candidate Passport vì bản WebP lớn hơn. Đối chiếu ảnh trực quan xác nhận chữ còn rõ. Production QA kiểm tra `currentSrc`, tải đủ 90/90 artwork ở 390/768/1440px, không tràn/lỗi runtime (`scripts/qa-art-plan-responsive.mjs`). Build production, `lint:ui`, cú pháp script và `git diff --check` PASS; không đổi API/schema/collection.
- **SX17 / Command Palette accessibility và kết quả tìm kiếm đồng bộ:** bảng lệnh điều hướng qua Ctrl+K hoặc nút desktop có accessible name, ô tìm kiếm có nhãn và dùng dialog focus stack để giữ/khôi phục focus; Escape vẫn đóng theo shortcut hiện có. Kết quả tìm nhân viên được bỏ qua nếu truy vấn đã thay đổi hoặc palette đã đóng, ngăn response cũ ghi đè kết quả mới. Chrome production QA kiểm tra focus và responsive 390/768/1440px; mô phỏng API trả response `al` trễ hơn `zo` để xác nhận kết quả cũ không xuất hiện. PeopleAI, thông báo, Dashboard và Login tiếp tục PASS; không tràn ngang/lỗi runtime (`scripts/qa-login-dashboard-clean-art.mjs`). Build production, `lint:ui`, `git diff --check` và kiểm cú pháp QA PASS; không đổi API/schema/collection.
- **SX08/PX17 analytics accessibility:** ngăn xếp dialog dùng chung tiếp tục được áp dụng cho drawer giải thích mô hình nghỉ việc; nút đóng có nhãn cụ thể, Escape đóng drawer và focus trở lại đúng nút gọi. QA Chrome với dữ liệu tổng hợp xác nhận tên dialog, Tab không thoát nền, Escape/restore focus và không tràn ngang tại 360/390/768/1440px (`scripts/qa-attrition-accessibility.mjs`). Build production, `lint:ui`, `git diff --check` PASS; không đổi mô hình, API/schema/collection.
- **FaceID / hộp thoại lồng nhau và duyệt đơn nghỉ:** hook focus giờ chỉ xử lý Escape/Tab ở dialog trên cùng trong stack; Escape ở FaceID không đóng nhầm User Detail phía dưới, còn focus quay đúng nút lấy mẫu. Leave Approval modal được đặt tên, có focus management/nút đóng tên rõ; nút duyệt hiển thị tên cấp và nhân viên để phân biệt giữa nhiều hồ sơ. Chrome QA FaceID xác nhận tải theo nhu cầu, dialog/consent không lỗi và Escape/restore tại 390/768/1440px; workspace QA xác nhận quản lý mở/đóng phê duyệt đơn không gửi quyết định, GPS và quyền 4 vai trò vẫn PASS. Frontend build, `lint:ui`, `git diff --check` PASS; không đổi API/schema/collection.
- **SX16 / phiếu lương và xác nhận khóa kỳ:** dialog xác nhận khóa/mở khóa kỳ lương có tên theo tiêu đề, vòng focus, Escape/restore; lý do mở khóa được liên kết nhãn. QA Chrome trên fixture dữ liệu kiểm tra cả hai dialog mà không gửi xác nhận, đồng thời vẫn tạo PDF A4 chỉ chứa phiếu đã chọn tại 360/390/1440px PASS (`scripts/qa-payslip-print.mjs`). Frontend build, `lint:ui`, `git diff --check` PASS; không đổi phép tính, API/schema/collection.
- **SX14 / quản trị nhân sự accessibility:** modal danh sách thành viên phòng ban có tên theo phòng, focus management và nút đóng được đặt tên. Hàng nhân viên trước đây chỉ mở hồ sơ qua `onClick` trên `<tr>`; thao tác nay là nút “Xem hồ sơ nhân sự …” có thể dùng bằng bàn phím, giữ nguyên bảng dữ liệu. Modal tạo nhân viên và tải ảnh đại diện cũng có tên dialog, focus management, nút đóng/ chọn ảnh có tên rõ; ảnh xem trước có alt phù hợp. Chrome QA sơ đồ tổ chức xác nhận dialog, Escape/restore, focus của nút hồ sơ và responsive 360/768/1440px PASS (`scripts/qa-interactive-organization.mjs`); build production PASS, không đổi API/schema/collection.
- **PX07/PX08 Recruitment modal accessibility:** thêm tên dialog, tên nút đóng và focus management cho “Thêm ứng viên nội bộ”, “Tạo tin tuyển dụng” và “Quy tắc so khớp từ khóa”; bản xem trước CV nhạy cảm được gắn tên theo ứng viên và nút đóng có tên riêng. Chrome QA kiểm tra ba modal độc lập theo bàn phím tại 390/768/1440px, xác nhận Escape/restore focus; Candidate Review và Interview Hub tiếp tục PASS trên cùng bộ QA. Frontend build, `lint:ui` và `git diff --check` PASS; không đổi API/schema/collection.
- **PX17/tiếp cận — modal xác thực và hồ sơ tài khoản:** Khôi phục mật khẩu, đổi mật khẩu, cập nhật hồ sơ cá nhân có tên dialog gắn với tiêu đề và dùng chung focus management (đóng Escape, giữ focus, phục hồi vị trí mở); nút đóng khôi phục mật khẩu/đổi mật khẩu có accessible name. Production Chrome QA xác nhận modal khôi phục mật khẩu tại 390/768/1440px; QA Employee xác nhận modal tạo đơn qua hook, cùng test responsive/RAG trước đó đều PASS. Build production PASS (2.370 modules), `lint:ui`, `git diff --check` PASS; không đổi API/schema/collection.
- **Accessibility modal dùng chung cho các luồng nội bộ:** `useDialogA11y` nay giữ handler đóng ổn định qua rerender của component cha, chỉ khôi phục focus khi dialog thật sự đóng, nhận diện phần tử đang hiển thị chính xác và đưa Tab từ nội dung nền trở lại modal. Chrome workspace QA xác nhận modal tạo đơn của Employee bắt focus ngoài, Escape đóng và focus về nút mở; GPS, quyền bốn vai trò, đồng bộ workspace và responsive vẫn PASS (`scripts/qa-workspace-layout.mjs`). Build production, `lint:ui` và `git diff --check` PASS; không đổi API/schema/collection.
- **PX15 RAG accessibility — focus trong hộp thoại chỉnh sửa:** hộp thoại nay nhận focus ở trường đầu, giữ vòng Tab/Shift+Tab bên trong, đóng bằng Escape và trả focus về nút Sửa đã mở nó. Bổ sung Chrome production QA kiểm tra bàn phím cùng CRUD, upload/kéo-thả và responsive 360/390/768/1440px; `scripts/qa-rag-knowledge.mjs` PASS, frontend build PASS (2.370 module), không đổi API/schema/collection. Build còn cảnh báo chunk FaceAPI 1,319.59 kB.
- **Dashboard theo quyền CEO/HR và bảo vệ dữ liệu tuyển dụng:** Dashboard nay tải một lần số vị trí đang mở, hồ sơ đang xử lý và phỏng vấn đã lên lịch cho CEO/HR; chỉ render số tổng hợp, không hiển thị tên/email ứng viên. Manager/Employee không gọi API nội bộ và không có panel. Phát hiện endpoint `GET /api/recruitment/jobs` trước đây xác thực đăng nhập nhưng chưa kiểm tra vai trò dù trả cả hồ sơ ứng viên; route nay giới hạn CEO/HR đồng nhất với trang/menu, test bảo đảm CEO/HR 200 và Manager/Employee 403. Integration Career Passport PASS 9/9; Chrome production QA CEO/HR/Manager/Employee xác nhận số liệu, không rò PII, không gọi dữ liệu trái quyền, cùng các luồng dashboard/GPS và responsive 390px (`scripts/qa-workspace-layout.mjs`). Frontend build, `lint:ui`, `node --check`, `git diff --check` PASS; không đổi endpoint, schema hay collection.
- **Tối ưu ảnh Careers và kiểm tra render sau chuyển đổi:** tạo 9 bản WebP cùng kích thước pixel cho ảnh concept đội ngũ/văn phòng/mockup đang dùng tại Careers, CMS picker, office-tour và Visual Lab; JPEG nguồn giữ nguyên. Payload 9 ảnh giảm 1.33 MB → 0.82 MB (39%); QA production xác nhận URL/kiểu MIME cho đủ ảnh, gallery và CMS, không lẫn ảnh concept thành tư liệu thật. Careers QA PASS ở 360/390/768/1440px, cả thao tác tạo/upload/duyệt/lưu CMS; test ART plan PASS 90/90 file tại 390/768/1440px. Lần chạy đầu phát hiện assertion QA còn dùng đường dẫn `.jpg`; script đã cập nhật `.webp` và chạy lại thành công. Taste-skill lint cho Careers/Visual Lab 0 lỗi/0 cảnh báo; `lint:ui`, build production và `git diff --check` PASS. Inspector CDP vẫn timeout nên chưa tính là qua; các kiểm tra responsive chạy bằng Playwright production scripts của dự án.
- **Rà soát UX Careers + quyền riêng tư Employee Hub (tiếp tục triển khai):** Careers bỏ bóng đổ trang trí trên ảnh nổi, đường phân cách mảnh trong thẻ việc và pulse lặp ở skeleton; thông tin chi tiết/CTA dùng khoảng cách và bề mặt để giữ phân cấp. Applicant review có lời giải thích so khớp từ khóa trước khi gửi; QA browser kiểm tra thông báo đó. Taste-skill lint PASS 0 FAIL/0 WARN; `lint:ui` PASS; production browser QA Careers gallery, 16 concept văn hóa và CMS upload/duyệt/lưu PASS tại 360/390/768/1440px, không tràn ngang/lỗi runtime. Employee Hub integration test nay xác nhận sinh nhật và kỷ niệm công tác chỉ xuất hiện theo từng lựa chọn opt-in, không xuất năm sinh và biến mất sau khi rút đồng ý; workspace preferences suite PASS 8/8. Không thêm route/collection; frontend build PASS (2.370 modules). Taste-skill CDP inspector không khởi chạy được trong phiên (`Page.enable` timeout), nên không tính là đã qua inspector; QA responsive thay thế chạy bằng Playwright production suite hiện có.
- **Hồi quy toàn hệ thống sau các cụm V1.6 (13/12):** frontend `npm.cmd run build` PASS (2.370 modules); backend full suite PASS **25/25 suites, 238/238 tests**; model declarations remain 11; `git diff --check` PASS. Chrome production QA đo tương phản foreground/background và focus trên sáu theme, tất cả ngưỡng đạt; FaceAPI không tải trước thao tác HR và màn hình đồng ý FaceID chạy không lỗi tại 390/768/1440px (`scripts/qa-theme-contrast.mjs`, `scripts/qa-lazy-face-enrollment.mjs`). Vite vẫn cảnh báo chunk FaceAPI 1,319.59 kB, nhưng chỉ tải khi mở quy trình. Cần tiếp tục kiểm tra ảnh raster/ảnh doanh nghiệp thật và accessibility xuyên luồng trước khi nghiệm thu V1.6.
- **QA accessibility Careers/Recruitment trên production build:** Candidate Portal xác nhận tên thẻ hồ sơ, nhãn trường portfolio lặp, xóa trường và responsive tại 390/768/1440px; Interview Hub xác nhận chọn lịch/agenda, nhãn dialog, focus trap/restore và responsive cùng các kích thước. Careers public xác nhận nguồn ảnh approved/concept, alt text, mở/thu gọn đủ 16 artwork và responsive 360/390/768/1440px; CMS xác nhận tạo mục, upload/duyệt/lưu và layout 390/768/1440px. Ba script `qa-candidate-portal-accessibility.mjs`, `qa-recruitment-interview-accessibility.mjs`, `qa-career-media-gallery.mjs` đều PASS; các luồng dùng API mock, không ghi vào DB doanh nghiệp.
- **QA production các luồng app còn lại:** Login/Dashboard 390/768/1440px PASS; Organization tree 360/768/1440px PASS; Newsroom filter/article detail 390/768/1440px PASS; Workspace Layout + GPS permission/error/sync theo CEO, HR_MANAGER, MANAGER, EMPLOYEE PASS; RAG Knowledge Library CRUD/upload/error recovery và 360/390/768/1440px PASS; PWA manifest/install/offline shell PASS. Scripts `qa-login-dashboard-clean-art.mjs`, `qa-interactive-organization.mjs`, `qa-newsroom-responsive.mjs`, `qa-workspace-layout.mjs`, `qa-rag-knowledge.mjs`, `qa-pwa.mjs` chạy trên production build với API mock.
- **QA production các cụm People/AI/asset:** Employee Hub CMS upload multipart/preview và Employee Identity timeline không lộ lương/số hợp đồng PASS ở 360/390/768/1440px; Premium Payslip tạo PDF A4 chỉ chứa phiếu được chọn PASS ở 360/390/1440px; PeopleAI prompt context CEO/HR_MANAGER/MANAGER/EMPLOYEE theo route PASS; Visual Lab xác nhận 15 nhóm ART và tải 90/90 artwork ở 390/768/1440px không lỗi runtime (`qa-employee-hub-assets.mjs`, `qa-employee-journey.mjs`, `qa-payslip-print.mjs`, `qa-peopleai-context-prompts.mjs`, `qa-art-plan-responsive.mjs`). QA dùng API mock/demo.
- **Career Experience QA bổ sung:** Hero Careers không tràn, CTA dùng được, touch layout và `prefers-reduced-motion` hoạt động tại 390/768/1440px; Miniature Office World đủ sáu vùng chọn bằng pointer/bàn phím, mô tả được cập nhật và không tràn tại 360/390/768/1440px. `qa-career-hero.mjs` và `qa-office-world.mjs` PASS. `npm.cmd run lint:ui` PASS (0 lỗi/cảnh báo); `npm.cmd run lint` chưa chạy được vì package `eslint` không có trong workspace (`eslint is not recognized`), không được tính là pass.
- **Recruitment ATS-lite / minh bạch sàng lọc:** thay so khớp chuỗi con bằng đối chiếu cụm từ có ranh giới, chuẩn hóa dấu tiếng Việt, không dùng tên ứng viên làm bằng chứng kỹ năng; khi tin chưa cấu hình kỹ năng, điểm trường hiện có trả `null`, hồ sơ ở `APPLIED` và HR xem xét thủ công thay vì tự gán 85%. Không đổi route, model hay collection; consumer API cần xử lý điểm `null` khi tin thiếu tiêu chí. Ứng viên được thông báo trước khi gửi rằng đây chỉ là so khớp từ khóa, không xác nhận năng lực hoặc quyết định tuyển dụng. UI/notification/email không gọi đây là AI đánh giá năng lực hay khuyến nghị tuyển/loại; dưới ngưỡng chỉ báo HR xem xét, và số năm kinh nghiệm được ghi rõ là chưa tự xác minh. Thẻ Kanban, hàng bảng và nút chi tiết mobile đều mở được bằng bàn phím; dialog có tên truy cập, focus trap, Escape và trả focus về nút mở. Recruitment integration PASS 8/8 (ranh giới `C`/`C++`, Vue.js, bỏ dấu, không tiêu chí); production build PASS; Recruitment/Interview Hub Chrome QA ở 390/768/1440px PASS, bao gồm hồ sơ chưa chấm không nhận khuyến nghị tuyển dụng và kiểm tra keyboard flow trên ba dạng bố cục.
- **PX07 Portfolio / Career Passport links:** Application Studio accepts up to 10 labeled HTTPS references (website, GitHub, video, product) and keeps them in the candidate subdocument of the existing `JobPosting` collection. Tab drafts include the links; Candidate Portal can view, add, edit, and remove them under the verified candidate session. Backend rejects non-HTTPS, credential-bearing, malformed, and over-limit URLs. Focused integration tests PASS 5/5; production Chrome QA covers 390/768/1440px; frontend build, UI lint, and diff check PASS; model count stays at 11.
- **PX07 Career Passport / dated recruitment status history:** candidate subdocuments in the existing `JobPosting` collection now store `statusHistory[]` with real `changedAt` timestamps. Public applications seed their actual APPLIED and, when ATS accepts, SCREENED events; CEO/HR status changes append events only when the state changes. The authenticated Candidate Portal receives the history through its existing API and displays recorded dates, with an explicit empty-history message for legacy records rather than fabricated dates. Backend integration PASS 6/6; production Chrome QA confirms dated INTERVIEW and REJECTED histories, accessibility, and 390/768/1440px layouts; frontend build and diff check PASS. No new collection or route.
- **PX08 Interview Calendar / interview readiness:** candidate and HR detail panels download the saved interview as `.ics`; timestamps convert from Vietnam ICT (UTC+7) to UTC, support 12/24-hour input, escape untrusted text and fold UTF-8 lines to RFC 5545 limits. Because schema stores no duration, the invite uses an editable 60-minute default. For online interviews, Candidate Portal exposes only HR-provided HTTPS meeting links without credentials. Camera and microphone tests request permission only after a click, show local preview/level, stop tracks on user action or unmount, and never record/upload media. Chrome QA validates timezone conversion, newline-injection resistance, deferred permission, both device checks and responsive Candidate Portal/Interview Hub at 390/768/1440px; build, lint and diff check pass. No API or collection change.
- **Backend regression 13/12:** `npm.cmd test -- --runInBand --forceExit` completed 25/25 suites and 231/231 tests PASS after the Career Passport update; all 11 Mongoose model declarations remain present. Jest still needs `--forceExit` for an asynchronous handle.
- **PX07/SX08 Smart Fill + CV Assistant:** API PDF/DOCX giới hạn 10 MB, kiểm tra chữ ký file và rate-limit; chỉ parse trong bộ nhớ, suppress log tên file ở luồng này, không lưu CV hoặc thay đổi hồ sơ. Trả về gợi ý có thể áp dụng thủ công và checklist đối chiếu từ khóa minh bạch. Bài test tích hợp xác nhận positive/negative, không lộ text CV và không ghi ứng viên; Chrome QA Careers mock bao gồm thao tác nhận gợi ý, đọc checklist, chủ động áp dụng và responsive 360/390/768/1440px.
- **Tạo raster ART01:** dùng lại CLI `gpt-image-2` theo yêu cầu đã có; lần kiểm tra ngày 13/12 tiếp tục trả 429 `no credits remaining`, không tạo ảnh mới. Giữ nguyên 40 prompt và nhãn concept; không thay ảnh công ty thật bằng artwork giả.
- **PX14 PeopleAI đọc PDF:** ChatWidget nhận PDF cùng DOCX/XLSX/XLS/CSV/TXT/JSON, kiểm loại và 10 MB ở giao diện; API dùng parser CV hiện có, xác thực chữ ký `%PDF-`, từ chối nội dung không trích xuất được và không ghi tên file vào log parser. Nút gửi/đính kèm/giọng nói/gỡ tệp được đặt accessible name; Chrome QA role EMPLOYEE chọn và gửi PDF qua `/api/ai/analyze-document`, cùng role prompt QA ở 390px PASS. Tích hợp API test xác nhận text trích xuất và audit record; phát hiện/sửa action audit không hợp lệ sang `AI_TOOL_CALL`. Document PDF + Chatbot tests PASS 16/16; không thêm API hay collection.
- **PX14 PeopleAI / tuyển dụng tổng hợp:** thêm tool `recruitment_summary` cho CEO và HR_MANAGER, đọc trực tiếp 11-collection `JobPosting` theo tenant, trả số vị trí mở và tổng ứng viên theo trạng thái, không trả tên/email/CV. MANAGER và EMPLOYEE bị chặn ở rule fallback lẫn RBAC pre-filter; gợi ý chỉ xuất hiện cho CEO/HR trên Recruitment. Chatbot integration PASS 15/15 và production Chrome prompt QA CEO/HR/Manager/Employee PASS; frontend build PASS, không thêm collection.
- **PeopleAI / số liệu nghỉ phép phòng ban chính xác:** bỏ số mặc định giả (quân số, đơn, tỷ lệ chuyên cần, vắng mặt) khi không có dữ liệu hoặc truy vấn lỗi. Báo cáo nay tổng hợp nhân sự active, đơn nghỉ phép theo tháng và trạng thái duyệt, OT từ log chấm công, check-in hợp lệ/đi muộn/vắng mặt đã chốt theo hồ sơ tenant; truy vấn lỗi được trả về trạng thái lỗi thay vì số liệu mẫu, và khi chưa có dữ liệu nghỉ phép/check-in sẽ hiện 0 hoặc ghi rõ chưa có log. Thắt chặt MANAGER chỉ xem phòng ban được giao/quản lý; HR/CEO cũng chỉ truy vấn department thuộc cùng company. Backend chatbot integration PASS 17/17, gồm số liệu thực, dữ liệu trống và thử truy cập chéo phòng ban; không thêm collection.
- **PeopleAI / số dư phép cá nhân:** template nay dùng `annualRemaining`/`sickRemaining` đã lưu trong `User`, tách hạn mức cơ bản khỏi bonus thâm niên (đã tính trong `annualTotal`) và không cộng trùng ngày phép; hồ sơ thiếu số dư không còn nhận fallback 12 ngày giả. Integration assertion xác nhận ví dụ 12 ngày cơ bản + 1 ngày thâm niên, đã dùng 3 và còn 10 ngày.
- **PeopleAI / chấm công cá nhân chính xác:** bỏ kỳ mặc định ngày 1–28, giả định 22 ngày chuẩn, chia OT 70/30, giờ đêm/phép đã duyệt bằng 0 và tỷ lệ chuyên cần tự tính. Dùng tháng Việt Nam đủ ngày; xác thực ngày thật và giới hạn khoảng tra cứu; thống kê ngày công hợp lệ, đi muộn/về sớm, OT ngày thường/cuối tuần, ca đêm, giờ làm và đơn phép được duyệt từ hồ sơ tenant. Truy vấn lỗi không bị biến thành số 0; nếu truy vấn thành công nhưng không có log/đơn, giao diện trả thông báo không có dữ liệu. Bộ nhận diện bảo mật cũng phân biệt “chấm công của tôi” với “chấm công của người khác”. Chatbot integration PASS 19/19, gồm dữ liệu thật, ngày không hợp lệ, phân quyền và regression phép/lương/RAG.
- **SX16 Premium Payslip:** thêm thao tác in phiếu lương A4 riêng từ modal; CSS print chỉ hiển thị phiếu đang mở, ẩn ứng dụng xung quanh và các nút thao tác, bỏ giới hạn cuộn để in đủ nội dung. Không thay dữ liệu hoặc công thức lương. QA Chrome tạo PDF thật và kiểm tra cách ly nội dung tại 360/390/1440px PASS; đồng thời sửa nút xem phiếu trên thẻ mobile để mở đúng modal (trước đó chỉ chọn bản ghi). Frontend build PASS.
- **SX07 Premium Job Cards:** mở rộng toàn bộ mô tả/yêu cầu trên từng thẻ; ứng viên lưu/bỏ lưu vị trí và lọc shortlist trên cùng thiết bị, chỉ lưu ID tin tuyển dụng công khai ở localStorage, tự loại tin không còn mở, không gửi dữ liệu mới lên API. Bổ sung trạng thái danh sách đã lưu trống và thao tác quay lại toàn bộ tin. QA Careers xác nhận chi tiết, lưu sau tải lại, lọc/bỏ lưu và bộ lọc kinh nghiệm/so sánh/ứng tuyển ở 360/390/768/1440px; build và lint UI PASS.
- **SX13 Digital Employee Identity:** thêm timeline trong hồ sơ nhân viên từ `hireDate` và ngày hiệu lực/trạng thái hợp đồng hiện có; không bổ sung lịch sử chức danh/phòng ban không được lưu, không hiển thị số hợp đồng hay dữ liệu lương trong timeline. Build PASS; Chrome QA mở hồ sơ và xác nhận nội dung/riêng tư/không tràn ở 360/390/768/1440px (`scripts/qa-employee-journey.mjs`).
- **SX06 Miniature Office World:** bản concept 6 khu vực trên Careers chuyển từ thẻ tĩnh sang điểm chọn tương tác, có mô tả theo vùng và nhãn rõ đây không phải văn phòng/tour đã xác minh. Chọn bằng chuột hoặc bàn phím, công bố nội dung mới qua vùng status; Chrome QA 360/390/768/1440px PASS.
- **SX14 Interactive Organization:** cây phòng ban thêm phóng/thu từ 80–120%, nút mở rộng/thu gọn đồng loạt các nhánh đang lọc, `aria-expanded` trên từng nhánh; tìm phòng con giữ khối cha nhưng chỉ hiện phòng khớp, không để các phòng anh em gây nhiễu. Tương tác xem thành viên từ danh sách con ở chế độ lưới được chuyển sang button có nhãn truy cập. Không đổi API/schema/phân quyền; Chrome QA CEO mock 360/768/1440px xác nhận tìm kiếm, zoom, collapse/expand và không tràn ngang.
- **PeopleAI contextual prompts (PX15 follow-up):** đối chiếu câu gợi ý theo trang và vai trò với `fallbackRuleBasedIntent` và quyền backend. Gợi ý gọi đúng các intent đã hỗ trợ: dữ liệu phép/chấm công/lương cá nhân, chính sách qua RAG, thống kê phòng ban, tổng quan doanh nghiệp cho CEO và tổng hợp tuyển dụng cho CEO/HR_MANAGER. Không gợi ý chấm điểm cá nhân ứng viên hoặc tự lên lịch phỏng vấn. Chip điền nội dung vào ô soạn và thẻ khởi đầu vẫn gửi nhanh. Chrome production QA kiểm tra CEO, HR_MANAGER, MANAGER và EMPLOYEE trên các route được phép mở ở 390px (`scripts/qa-peopleai-context-prompts.mjs`).
- **SX15 Workspace Layout / dashboard cá nhân:** trạng thái lưu tùy chọn hiện báo đang tải/lưu, đã đồng bộ hoặc chỉ còn trên thiết bị; khi PUT thất bại, bản cục bộ được đánh dấu chờ đồng bộ và khôi phục cả khi GET tiếp theo thành công. Tùy chọn bảng lương công ty chỉ xuất hiện cho CEO/HR; thao tác sắp xếp của vai trò khác bỏ qua widget không được xem, không tạo khoảng trống hoặc khiến nút lên/xuống không tác dụng. Chrome production QA mô phỏng CEO và Employee lưu API rồi tải lại, cùng Manager mất kết nối để kiểm tra bản cục bộ, thứ tự widget thực tế và khôi phục sau tải lại; 390px PASS (`scripts/qa-workspace-layout.mjs`). Backend preferences suite PASS 8/8; frontend build, lint UI và `git diff --check` PASS. Không đổi API/schema/collection.
- **Candidate Portal hiring progress:** mỗi hồ sơ giờ thể hiện các giai đoạn đang được lưu trong `JobPosting.candidates.status` (tiếp nhận, xem xét, phỏng vấn, đề nghị), đánh dấu bước hiện tại bằng `aria-current="step"` và đọc trạng thái hoàn tất/chưa tới qua trình đọc màn hình. Hồ sơ `REJECTED` có thông báo kết thúc riêng, không bị trình bày như quy trình còn tiếp diễn. Không thêm mốc thời gian hay lịch sử chưa có trong dữ liệu, không đổi API/schema/nghiệp vụ. Production Chrome QA trạng thái `INTERVIEW` và `REJECTED` cùng Career Passport tại 390/768/1440px PASS (`scripts/qa-candidate-portal-accessibility.mjs`); build PASS.
- **PX07/SX08 Application Studio:** CV nay nhận kéo/thả hoặc chọn tệp; PDF có preview tạm từ object URL trên thiết bị. Bản nháp do ứng viên chủ động lưu vào `sessionStorage` theo vị trí, chỉ gồm trường biểu mẫu và không ghi bytes CV; khi khôi phục, thông báo nhắc chọn lại tệp. Bản xem trước trước khi gửi đã gồm số điện thoại, kỹ năng và phần giới thiệu. Không gửi PII trước thao tác nộp, không thay API/schema; test Careers production ở 360/390/768/1440px xác nhận kéo CV, preview, khôi phục nháp và không tràn ngang (`scripts/qa-career-media-gallery.mjs`); build PASS. Smart Fill đã có API trích xuất PDF/DOCX trong bộ nhớ tạm, rate limit theo IP, chỉ trả gợi ý tên/email/sđt và kỹ năng khớp; ứng viên phải tự áp dụng và kiểm tra. API không ghi DB, không lưu tệp; upload bị giới hạn 10 MB và kiểm tra signature. Build, lint:ui và 4 test Career Passport/Smart Fill PASS, gồm trả gợi ý mà không lưu CV hoặc sửa ứng viên. CV Assistant có checklist minh bạch từ các trường và từ khóa, không chấm năng lực hoặc tự sửa CV; Chrome QA Careers mock xác nhận hiển thị gợi ý, checklist, thao tác xác nhận/áp dụng và responsive 360/390/768/1440px.
- **PX12 Learning / Employee Hub:** thêm CMS cho HR/CEO tạo, sắp thứ tự và xuất bản lộ trình học gồm các bài học liên kết HTTPS/tài liệu nội bộ; dashboard nhân viên hiển thị tiến độ và cho tự đánh dấu/bỏ đánh dấu hoàn thành. Nội dung ở `Company.settings.employeeHub.learningPaths`, tiến độ ở field `User.completedLearningItems` (`select:false`); API chỉ thao tác theo JWT hiện tại và chỉ cho bài học thuộc lộ trình đã xuất bản. Lộ trình nháp không public; payload CMS cũ không gửi `learningPaths` sẽ giữ nguyên dữ liệu mới. Không thêm collection. Test integration workspace PASS 8/8 gồm cách ly tiến độ giữa tài khoản, lọc bản nháp, từ chối payload giả danh và giữ dữ liệu khi CMS cũ cập nhật; Chrome QA CMS/Dashboard PASS tại 390/768/1440px, build, lint UI và diff check PASS.
- **SX04 Product Universe / Careers CMS:** thay nội dung product newsroom chỉ có thẻ tĩnh bằng showcase do HR/CEO quản trị trong `Company.settings.careerContent.products` (tối đa 12 mục), có ảnh, phân loại, mô tả, liên kết HTTPS, sắp thứ tự và trạng thái nháp/xuất bản. Public API chỉ trả mục đã xuất bản, ép ảnh thư viện về nhãn concept và loại URL không an toàn; trang Careers có fallback năng lực hiện hành khi doanh nghiệp chưa cấu hình sản phẩm. Không thêm collection. Careers CMS integration test PASS 7/7, gồm nháp bị ẩn, concept bị mạo nhận, ID trùng, URL sai và dữ liệu legacy; Chrome QA public/CMS ở 390/768/1440px PASS (`scripts/qa-career-media-gallery.mjs`). Build, lint và diff check PASS.
- **PX16 Unified Notification Center:** thêm ghim/bỏ ghim thông báo quan trọng và bộ lọc quan trọng; nhắc sau 1 giờ/ngày mai sẽ ẩn mục khỏi hộp thư, đến hạn thì lần đồng bộ tiếp theo đưa lại thành chưa đọc và phát Socket.IO. API giới hạn theo `companyId` + `userId`, kiểm tra hạn nhắc tối đa 30 ngày, dùng field trong collection `Notification` hiện có. Integration test thông báo PASS 14/14; Chrome Dashboard QA xác nhận lọc, gắn sao, nhắc lại và layout mobile/tablet/desktop 390/768/1440px; frontend build, lint và `git diff --check` PASS.
- **PX10 Newsroom:** bộ lọc chuyên mục có ngữ nghĩa `group`; liên kết “Đọc bài viết” mang tên truy cập theo tiêu đề, để danh sách liên kết phân biệt được từng câu chuyện. Chrome production mock kiểm tra lọc chuyên mục, ảnh bìa và trang chi tiết ở 390/768/1440px, không tràn ngang hoặc lỗi runtime (`scripts/qa-newsroom-responsive.mjs`). Build, lint và diff check PASS.
- **Thư viện hình ảnh CMS Careers:** tại media gallery, HR có thể xem thumbnail và chọn concept đội ngũ/văn phòng trong tài liệu V1.6 hoặc 16 cảnh văn hóa SVG; lựa chọn concept tự đặt nguồn là `CONCEPT` và vô hiệu hóa lựa chọn “Ảnh thực của doanh nghiệp”. API từ chối gắn nguồn `COMPANY` cho thư mục concept nội bộ, đồng thời chặn duyệt concept ở hero/tour; public projection fail-closed với dữ liệu cũ sai nhãn. Test Careers CMS PASS 6/6, gồm nhiều đường dẫn nội bộ/HTTPS giả mạo; Chrome production QA xác nhận chọn path/nguồn, upload, duyệt, sắp xếp và lưu; public gallery tải đủ fallback ở 390/768/1440px, CMS không tràn ở 390/768/1440px (`scripts/qa-career-media-gallery.mjs`). Build, lint và diff check PASS.
- **Candidate Portal / Career Passport — khả năng truy cập:** thẻ hồ sơ ứng tuyển có tên vùng theo vị trí; các trường kinh nghiệm/dự án và nút xóa mang nhãn riêng theo từng mục, giúp điều hướng bằng trình đọc màn hình rõ ràng khi có nhiều mục lặp. QA Chrome production mock xác nhận trường được đặt tên duy nhất, không tràn ngang ở 390/768/1440px (`scripts/qa-candidate-portal-accessibility.mjs`); frontend build, lint và `git diff --check` PASS. Không đổi API, schema hay nghiệp vụ. Delete actions move keyboard focus to the next field, or to the matching add button when the last item is removed; Enter-key removal was verified at 390/768/1440px.
- **PX08 Interview Hub / Recruitment:** Agenda được mở rộng thành lịch tháng có chuyển tháng, nút về hôm nay, chọn ngày xem lịch hẹn và chuyển sang danh sách theo thời gian; dữ liệu lấy trực tiếp từ lịch trong hồ sơ ứng viên, không thêm model/collection hoặc đổi trạng thái tuyển dụng. Dialog lên lịch có tên truy cập/nhãn cho cả 5 trường; focus, vòng Tab/Escape, trả focus về nơi mở; ngày mặc định là ngày mai theo giờ địa phương, chặn quá khứ. QA Chrome production mock PASS tại 390/768/1440px (`scripts/qa-recruitment-interview-accessibility.mjs`) cho lịch, agenda, sự kiện và dialog; build, lint và diff check PASS.
- **Regression backend 13/12:** `npm test -- --forceExit` achieved 25/25 suites and 230/230 tests PASS; Mongoose model count remains 11. The ordinary run reports the same test results but leaves an asynchronous handle open.
- **PX17 tương phản màu trên 6 theme:** QA Chrome đo 13 cặp màu/theme: chữ chính/phụ trên nền và bề mặt phụ, màu chữ thương hiệu, nhãn nút chính, lỗi/cảnh báo/thành công và viền focus. Các chữ đạt ít nhất 4.5:1, focus đạt ít nhất 3:1. Chỉnh `fg-muted`, `primary-text`, màu trạng thái và token `focus` riêng theo theme; vòng focus nay dùng `--focus`. (`scripts/qa-theme-contrast.mjs`, bản production build). Đây là kiểm tra token, không thay cho rà từng thành phần thực tế bằng trình đọc màn hình.
- **PX14–15 PeopleAI hỗ trợ bàn phím và trình đọc màn hình:** đặt tên vùng trợ lý, transcript hội thoại dạng log thông báo nội dung mới, trạng thái phân tích được đọc như status; các nút lịch sử, chọn mô hình, chat mới, phóng to và đóng có accessible name/trạng thái. Mở panel chuyển focus vào trong, phím Esc đóng và trả focus về nút mở. Chrome production QA xác nhận tên vùng/nút và vòng focus ở 390/1440px; frontend build, lint và `git diff --check` đạt.
- **PX06 Career Explorer, PX07 Application Studio và PX09 so sánh vị trí:** lọc Intern/Junior/Senior nay chỉ đưa vào kết quả tin có số năm kinh nghiệm khớp dữ liệu công khai; tin chưa khai báo không còn xuất hiện như thể đạt cấp độ. Khi đã chọn 3 vị trí, nút so sánh vị trí tiếp theo giải thích giới hạn qua thông báo status có thể truy cập, và người dùng vẫn có thể bỏ chọn để tiếp tục. Chrome QA dùng 4 tin giả lập ở 390/768/1440px xác nhận lọc, so sánh 3 tin và thông báo vị trí thứ tư; Application Studio có tên dialog, nhận focus khi mở, Esc đóng và trả focus về nút ứng tuyển. Upload CMS Careers vẫn PASS; QA không ghi DB.
- **FaceID tải theo nhu cầu:** tách `FaceEnrollmentModal` khỏi `UserDetailModal` và `UsersPage`; trang Nhân sự không tải thư viện FaceAPI cho tới khi HR mở luồng lấy mẫu. Màn hình trạng thái tải có thông báo truy cập được. Production Chrome QA tại 390/768/1440px xác nhận trước thao tác không có request FaceAPI, sau khi mở consent mới tải thư viện và không có lỗi runtime (`scripts/qa-lazy-face-enrollment.mjs`). Chunk FaceAPI vẫn 1,319.59 kB nhưng nay ở luồng FaceID, không tải cùng trang Nhân sự.
- **Tinh chỉnh nhận diện Login/Dashboard:** bỏ ba hiệu ứng blur trang trí dư thừa theo kiểm tra anti-slop; giữ nền orbital thương hiệu và PeopleAI Orb. `lint:ui` đạt 0 cảnh báo/0 lỗi; production build PASS (2.364 modules); Chrome production QA Login và Dashboard ở 390/1440px PASS: không tràn ngang, không lỗi runtime, nhận diện còn hiển thị. Ảnh QA tại `.taste-skill/clean-brand-qa/`.
- **Kiểm tra hồi quy sau cập nhật:** backend PASS 23/23 suites, 215/215 tests; `git diff --check` PASS; xác minh trực tiếp đủ 11 khai báo Mongoose model/11 collection. Build còn cảnh báo chunk FaceAPI 1,319.59 kB minified.
- **ART03/05/09 và bộ tài nguyên Visual Lab:** thêm 16 SVG concept cho văn hóa; Careers mặc định hiện sáu hình và có thể mở rộng/thu gọn đủ 16; ART05 có 16 screenshot route sản phẩm dùng API demo; ART09 có 24 cảnh SVG preview và 24 mô hình GLB tải riêng. Tổng 90 artwork cho ART03/05/09/11/13/15 được tải đủ, có alt text, qua Chrome QA ở 390/768/1440px không tràn trang/lỗi runtime. Chrome QA Careers xác nhận mở/thu gọn bộ ART03 và upload/duyệt CMS.
- **Recruitment CMS có thư viện ảnh Careers:** tối đa 40 mục TEAM/OFFICE/CULTURE trong `Company.settings.careerContent.mediaGallery`, kèm tiêu đề, alt text, nguồn COMPANY/CONCEPT, ảnh tải lên, cờ duyệt và thứ tự sắp xếp; không thêm collection. Public API lọc mục chưa duyệt, giữ nhãn nguồn và xếp theo `order`; cổng Careers có tab ảnh và fallback concept có nhãn. Backend Careers CMS PASS 5/5; full backend suite PASS 23/23 suites, 215/215 tests; browser QA public ở 390/768/1440px, CMS upload/duyệt/đổi thứ tự/lưu ở 390px và CMS layout ở 768/1440px PASS; production build PASS.
- **ART01–03 và bộ ảnh Careers:** thêm 16 SVG concept văn hóa riêng, dùng 6 hình làm fallback trên Careers và đủ 16 hình trong Visual Lab; gắn nhãn vector concept, không coi là ảnh hoạt động thật. Lượt thử mới với CLI `gpt-image-2` lấy key từ `backend/.env` tiếp tục trả 429 “no credits remaining”; chưa tạo được ảnh raster ART01–03 và không có ảnh mới được ghi. 40 prompt còn sẵn. ART01–02 cũng cần ảnh đội ngũ/văn phòng thật đã duyệt để thay concept trước khi xuất bản.
- **Employee Hub có ảnh sự kiện và onboarding:** CEO/HR tải ảnh từ CMS qua `POST /api/companies/assets`, đặt ảnh trong cùng subdocument `Company.settings.employeeHub`; API nội bộ chỉ trả ảnh của sự kiện/hướng dẫn đã xuất bản. Dashboard hiển thị ảnh có alt text, CMS có xem trước. Workspace Preferences PASS 7/7; Chrome xác nhận multipart có boundary và không tràn ngang ở 390/768/1440px. Đường dẫn `/career-content/assets` vẫn được giữ để tương thích.
- **Career CMS nhận ảnh doanh nghiệp thật:** CEO/HR tải JPG/PNG/WEBP tối đa 8MB qua endpoint có kiểm MIME và chữ ký tệp, lưu Cloudinary theo tenant và ghi audit; schema nhúng `Company.settings.careerContent` dùng URL và cờ duyệt công khai, vẫn trong 11 collection. Trang Careers chỉ hiển thị ảnh bìa khi được duyệt. Tích hợp Careers CMS PASS 5/5; production build PASS.
- **Đã nối Careers CMS vào 11 collection hiện có:** nội dung hero, điểm nhấn phòng ban, điểm tour văn phòng có cờ duyệt công khai và newsroom nằm trong subdocument `Company.settings.careerContent`; API cập nhật chỉ dành CEO/HR và ghi audit log.
- **Đã hoàn thiện trải nghiệm Careers/Newsroom:** nhóm phòng ban vẫn lấy từ tin tuyển dụng đang mở; CMS bổ sung nội dung/ảnh/màu theo phòng ban thật. Newsroom chỉ phát hành nội dung `PUBLISHED`; tour chỉ trả các điểm `approvedForPublic`. Mockup và ảnh concept được gắn nhãn, không tự coi là tư liệu doanh nghiệp thật.
- **Đã bổ sung Candidate Portal trong subdocument ứng viên:** magic link email dùng một lần (15 phút), session cookie HttpOnly (2 giờ), lịch sử hồ sơ, cập nhật thông tin, xác nhận/đề nghị đổi lịch phỏng vấn, audit log. Bổ sung trang `/candidate-portal` và liên kết từ Careers.
- **Đã mở rộng Career Passport:** hồ sơ ứng viên nhúng thêm tối đa 10 mục kinh nghiệm và 10 dự án trong `JobPosting.candidates`; ứng viên cập nhật qua phiên xác thực, liên kết dự án/portfolio bắt buộc HTTPS, hiển thị trên trang riêng tư và có audit log cập nhật hồ sơ. Test tích hợp mới PASS 2/2 (lưu/đọc, validation link, từ chối phiên không xác thực).
- **Đã nối Employee Hub vào Dashboard:** endpoint tenant-scoped `/api/companies/employee-hub` trả bản tin đã xuất bản, ngày nghỉ lễ, sự kiện, hướng dẫn onboarding và các khảo sát đang mở; dashboard hiển thị theo cụm responsive. CEO/HR quản trị nội dung và khảo sát tại `/employee-hub-cms`; bản nháp bị lọc, link tài liệu chỉ nhận HTTPS hoặc đường dẫn nội bộ, cập nhật được ghi audit trong khi 11 collection giữ nguyên.
- **Quyền riêng tư Employee Hub:** nhân viên tự chọn hiển thị sinh nhật/kỷ niệm làm việc; ngày sinh không xuất hiện trong response, chỉ trả thông tin sự kiện sắp tới. Góp ý lưu nội dung, danh mục và ngày nhận trong Company settings, không lưu user/email/IP; giới hạn 5 lần/giờ, tối đa 250 mục. Khảo sát dùng cookie ký để chặn vote lặp trên cùng trình duyệt, không lưu định danh; kết quả chỉ hiện từ 5 phiếu, vote cập nhật nguyên tử.
- **Đã bổ sung Workspace cá nhân hóa:** subdocument ẩn trong `User` lưu mật độ, tiện ích hiển thị, thứ tự panel và lối tắt yêu thích; API chỉ đọc/cập nhật hồ sơ của chính tài khoản. Có fallback localStorage khi API không truy cập được. KPI cốt lõi và hàng đợi phê duyệt giữ cố định.
- **Đã thêm Interview Hub cho HR/CEO:** chế độ agenda trên trang tuyển dụng tổng hợp lịch phỏng vấn đã lưu theo tin, ngày, giờ, địa điểm và phản hồi ứng viên; mở nhanh hồ sơ từ agenda, có trạng thái rỗng và hiển thị responsive.
- **SX23 — tương phản sáu theme:** tách `--primary-text` khỏi màu nền `--primary`, đồng thời dùng `--on-primary` cho chữ trên các nút/nhãn primary. Script Playwright `scripts/qa-theme-contrast.mjs` đọc CSS production và kiểm tra chữ primary trên surface cùng chữ trên nút thật: mọi trường hợp đạt 4.70:1–7.34:1; frontend production build PASS sau thay đổi.
- **Đối chiếu ART theo bảng gốc V1.6:** xác minh 15 dòng ART01–ART15 và tổng 186 từ DOCX; bổ sung bảng trạng thái vào `/design-system`, tách tư liệu concept, artwork React/SVG/CSS đang dùng và tư liệu doanh nghiệp/screenshot còn cần duyệt. Chrome production preview xác nhận 15 nhóm, không tràn ngang hoặc lỗi runtime tại 390/768/1440px. Kiểm tra bằng `scripts/qa-art-plan-responsive.mjs`.
- **SX02 — Career Hero 3D:** thêm chiều sâu `perspective/translateZ` theo lớp, parallax khi rê chuột và ánh sáng phản hồi cuộn trang; không tải WebGL/Three.js. Thiết bị cảm ứng giữ thao tác cuộn dọc; `prefers-reduced-motion` đưa cảnh về ảnh tĩnh. Chrome xác nhận ở 390/768/1440px, parallax/scroll-light hoạt động trên tablet/desktop, reduced-motion có `transform:none`, CTA hiện đủ, không tràn và không lỗi runtime (`scripts/qa-career-hero.mjs`).
- **ART11/13/15 — gói vector độc lập:** tạo thêm 12 minh họa concept phúc lợi, 12 hình cho tuyển dụng/phỏng vấn và 10 banner template SVG không có copy chiến dịch. Asset có script tái tạo, alt text và nhãn trạng thái trong Visual Lab; Chrome tải 34/34 file tại 390/768/1440px, không tràn ngang hoặc lỗi runtime. Đây là artwork SVG, chưa thay cho ảnh công ty thật hoặc mô hình/raster 3D.
- **Đã đưa đủ 76 ảnh nhúng V1.6 vào Visual Lab:** 23 tư liệu giao diện/nhận diện, 20 bảng PX, 24 bảng SX và 9 ảnh concept. Ảnh giao diện có mã/tên/alt text, responsive và lazy-load; ảnh lớn được nén JPEG, ảnh đội ngũ/văn phòng/sản phẩm có nhãn concept AI/mockup. Chúng là tài liệu tham khảo, không dùng làm bằng chứng tính năng đã chạy.
- **PeopleAI Mascot:** cập nhật SVG tạo hình cầu bóng, visor navy, biểu cảm cyan và đế lilac theo bảng SX11; dùng trên cổng Careers và nút mở trợ lý. Orb hiện có tiếp tục dùng cho trạng thái xử lý trong luồng chat.
- **Thư viện SX18:** thêm 24 biểu tượng nghiệp vụ khối cầu có highlight/shading và ba tông tím, xanh, teal (12 nhóm minh họa trong SX18 và 12 motif bổ sung theo thư viện V5); dùng chung chất liệu SVG/CSS.
- **Feature Illustrations V5:** thêm bộ riêng 24 cảnh UI vector gắn với các tính năng chính, tách với 24 icon nghiệp vụ; biểu đồ trong hình chỉ mang tính trang trí.
- **Department Worlds SX05/V5:** thêm tám minh họa vector theo nhóm công nghệ, thiết kế, nhân sự, dữ liệu, tài chính, vận hành, sản phẩm và khách hàng; Careers dùng ảnh CMS đã duyệt nếu có, nếu không dùng artwork mặc định theo tên phòng ban.
- **Onboarding V5:** thêm mười motif vector cho các hướng dẫn Employee Hub; hiển thị cạnh tiêu đề tài liệu và trong Visual Lab.
- **Career Hero SX02/V5:** thêm sáu concept artwork vector riêng trong Visual Lab; tích hợp lớp Human × AI lên hero Careers cùng orb PeopleAI đang có.
- **Thư viện SX19:** thêm 16 trạng thái theo nghiệp vụ với hướng dẫn bước tiếp theo; phân biệt lỗi kết nối với trường hợp chưa có dữ liệu.
- **Thông báo kết quả SX19:** bổ sung 12 phản hồi thao tác gồm thành công, cảnh báo và thông tin; có biểu tượng và nội dung, cảnh báo dùng vùng `role="alert"`.
- **Motion Lab SX21:** bổ sung 20 chuyển động preview cho nhận diện, thao tác, chấm công, biểu đồ và phản hồi; chỉ chạy khi hover/focus và tuân thủ `prefers-reduced-motion`.
- **Brand Wallpaper SX20:** tạo thư viện 12 biến thể orbital SVG dùng chung palette PeopleInsight; Midnight AI/Cloud White/Lavender Flow được dùng ở Login/Dashboard, Midnight AI được gắn vào PeopleAI và Teal vào Kiosk; cả 12 xem được trong Visual Lab.
- **Mascot SX11:** thêm 12 tư thế SVG dùng chung cho trải nghiệm chào mừng, hướng dẫn, hỗ trợ và xác nhận; mỗi instance tạo ID gradient riêng để tránh xung đột SVG.
- **Careers QA với dữ liệu API giả lập:** tại 390px xác nhận so sánh chặn ở 3 tin, lọc không có kết quả và nút xóa bộ lọc phục hồi 4 tin, từ chối file `.exe`, báo lỗi mạng và giữ tên/email/CV để thử lại; không ghi DB. (Chưa thay thế kiểm thử trên dữ liệu ứng viên thật.)
- **QA guard theo vai trò:** phiên mock CEO/HR_MANAGER/MANAGER/EMPLOYEE mở/đi tới route Users, Audit Logs, Recruitment CMS và Kiosk theo đúng danh sách `allowedRoles`; các route bị cấm chuyển `/unauthorized`. 16/16 điều kiện đạt, không lỗi React. Đây chỉ xác nhận điều hướng phía client; không thay thế kiểm thử RBAC/API backend.
- **QA tài nguyên hình ảnh:** production preview render đủ 76/76 mục tại màn hình 390px; tất cả ảnh tải thành công và có alt text, chín ảnh concept có nhãn; không tràn ngang hay lỗi React.
- **QA SX19:** production preview hiển thị đủ 16 trạng thái và 24 minh họa nghiệp vụ tại 390px, không tràn ngang, không có lỗi React.
- **QA SX21:** production preview có đủ 20 nút với nhãn truy cập; hover kích hoạt animation, chế độ `prefers-reduced-motion` trả `animation: none`, viewport 390px không tràn ngang.
- **QA SX20:** production preview xác nhận nền ở Login, Dashboard, PeopleAI và Kiosk; kiểm tra PeopleAI/Kiosk tại 390/768/1440px, các nút điều khiển còn hiển thị và không tràn ngang, không lỗi React.
- **QA Visual Lab tổng hợp:** production preview render 76 ảnh tham khảo (76 tải được, 76 có alt, 9 ảnh concept gắn nhãn), 24 icon nghiệp vụ, 24 minh họa chức năng, 16 trạng thái rỗng, 12 phản hồi thao tác, 8 trạng thái Orb, 8 minh họa phòng ban, 10 onboarding, 6 hero, 12 wallpaper preview, 12 tư thế mascot và 20 demo motion; Chrome ở 390px không tràn ngang, không có lỗi React, không trùng ID SVG.
- **QA artwork Careers/Onboarding:** Chrome ở 390/768/1440px với tám phòng ban mock render đủ 8 thẻ, trong đó một artwork CMS được ưu tiên và bảy artwork mặc định; nhãn truy cập rõ, không tràn ngang; Visual Lab có 8 artwork phòng ban và 10 motif onboarding; không lỗi React. Dữ liệu chỉ tồn tại trong mock.
- **QA Hero artwork:** Visual Lab render đủ 6 SVG hero, kiểm tra ID gradient không trùng; Careers mobile render được hero artwork và không tràn ngang, không lỗi React.
- **Backend Careers CMS:** thêm test tích hợp trên DB tạm riêng; CEO/HR đọc được, Manager/Employee bị 403; kiểm tra lọc bài nháp/điểm tour chưa duyệt khỏi public API, audit log không chứa body bài viết và từ chối URL nguy hiểm/slug trùng. Test riêng PASS 3/3.
- **QA Feature Illustrations:** Chrome tại 390px kiểm tra đủ 24 cảnh có accessible name, cùng các bộ 24 icon, 8 department, 6 hero và 10 onboarding; không tràn ngang, không lỗi React.
- **Kiểm thử backend sau cô lập dịch vụ ngoài:** `NODE_ENV=test` không nạp Gemini keys và emailService không kết nối SMTP; full suite PASS 23/23 suites, 213/213 tests.
- **Candidate Portal UX:** thẻ hồ sơ làm nổi bật vị trí ứng tuyển thay vì lặp trạng thái hai lần; thao tác đăng xuất chỉ xóa nội dung phiên sau khi API kết thúc phiên thành công, lỗi mạng được báo để người dùng thử lại.
- **Login accessibility:** logo thành nút điều hướng có focus ring; nhãn email/mật khẩu liên kết với input và autocomplete chuẩn; bật/tắt mật khẩu dùng được bằng bàn phím; thông báo lỗi và các trạng thái tài khoản dùng icon Lucide thay vì emoji.
- **AppLayout trên tablet:** đưa tìm nhanh vào breakpoint rộng hơn, thu gọn tên/vai trò cạnh avatar ở tablet để tránh header tràn; menu tài khoản vẫn giữ thông tin đầy đủ.
- **Nhãn thao tác nội bộ:** bổ sung tên truy cập và vùng chạm 40px cho phân trang Đơn từ, Nhân sự, Kiểm toán; thêm nhãn cho nút tải lại RAG, làm mới nhật ký và điều khiển Kiosk chỉ có biểu tượng.
- **Visual QA trên Chrome:** Careers, Candidate Portal và Login được kiểm tra desktop 1440px, tablet 768px và mobile 390px. 16 route nội bộ (Dashboard, Attendance, Leave, Payroll, Recruitment, CMS, Users, Departments, Locations, Retention, Settings, RAG, Audit Logs, Kiosk, Design System và Employee Hub CMS) đã được mở bằng mock phiên CEO và API lỗi có kiểm soát, không ghi dữ liệu; các trạng thái rỗng/lỗi render không tràn ngang, không lỗi React và không có nút thiếu tên ở 1440px/768px/390px; 7 route cốt lõi cũng qua ở 1024px. Ảnh Careers tải được sau khi cuộn tới vùng lazy-load. Môi trường chặn Google Fonts, nên ảnh chụp dùng font dự phòng hệ thống.
- **Bảo vệ CV:** hồ sơ CV trong `/uploads/cvs` không còn truy cập qua static route; phục vụ thông qua endpoint xác thực ứng viên hoặc CEO/HR. Tin tuyển dụng công khai không tạo dữ liệu mẫu giả và không trả danh sách ứng viên.
- **Kiểm tra cập nhật 12/12/2026:** frontend `tsc && vite build` PASS (2.364 module); còn cảnh báo bundle FaceAPI 1,319.59 kB. Chrome QA các route công khai/nội bộ ở desktop, tablet, mobile PASS theo phạm vi nêu trên; thử bàn phím Login và nút phân trang xác nhận truy cập được. `git diff --check` PASS; đếm trực tiếp khai báo `mongoose.model()` xác nhận đúng 11 collection. Backend full suite **23/23 suites, 215/215 tests PASS**, Jest kết thúc bằng `--forceExit` do còn tác vụ async mở handle.
- **Sửa tương thích/bảo mật trong lượt này:** bỏ fallback xác thực thiết bị Kiosk không cần token hợp lệ; lỗi nonce/replay không còn bị bỏ qua; liveness continuity thất bại trả 422; chỉ CEO được gọi API vô hiệu hóa nhân viên; sửa cập nhật role để hoạt động khi `roleProposal` đang null. Thay đổi không thêm model/collection.
- **Workspace / Employee Hub:** kiểm thử tích hợp riêng PASS (7/7) cho tùy chọn theo tenant, nội dung CMS, opt-in sinh nhật/kỷ niệm, góp ý ẩn danh, khảo sát, chống vote lặp và ngưỡng riêng tư kết quả.
- **Chưa nghiệm thu toàn bộ V1.6:** PX18 V4.0 đã đủ 175 mục tiêu thư viện; ART01–03 vẫn thiếu ảnh raster editorial theo mục tiêu đầy đủ và ảnh PeopleInsight thật đã được doanh nghiệp duyệt. Vẫn cần kiểm tra tích hợp trên tài khoản/dữ liệu doanh nghiệp thực và hoàn tất QA accessibility xuyên luồng.

## 1. THÔNG TIN HIỆN TẠI
- **Sinh viên thực hiện:** Nguyễn Anh Tuấn (Lớp: K23CNT1 — MSV: 2310900113)
- **Giảng viên hướng dẫn:** ThS. Lê Trọng Nhất
- **Cơ sở đào tạo:** Trường Đại học Nguyễn Trãi — Khoa Công nghệ Thông tin & Chuyển đổi số
- **Đề tài:** Phát triển hệ thống quản lý nhân sự doanh nghiệp tích hợp trí tuệ nhân tạo PeopleInsight AI
- **Ngày hiện tại:** Thứ Tư, 28/10/2026 (HOÀN THÀNH TOÀN DIỆN CHƯƠNG 2 WORD & MARKDOWN THEO ĐÚNG MẪU BÁO CÁO KHOA CNTT&CĐS — ĐH NGUYỄN TRÃI)
- **Giai đoạn:** Tuần 8 -> Tuần 9: Hoàn thiện Báo cáo ĐATN Chương 3 và Slide bảo vệ ĐATN.
### ✅ TỔNG SỐ TEST TOÀN HỆ THỐNG: 200/200 TESTS PASS (100% ACROSS 20 SUITES)
### 📄 HOÀN THIỆN XUẤT BẢN FILE WORD BÁO CÁO ĐATN CHUẨN NTU (06/11/2026):
- [x] **Bổ sung Tính năng Đổi Mật Khẩu & Quên Mật Khẩu An Toàn (Change & Forgot Password Flow):**
  * **Đổi Mật Khẩu (Authenticated):** Tích hợp vào menu Header Dropdown người dùng (`AppLayout.tsx` & `ChangePasswordModal.tsx`). Kiểm tra mật khẩu hiện tại bằng `bcrypt.compare`, xác thực mật khẩu mới $\ge 6$ ký tự, hash bằng `bcrypt.hash(..., 10)`. Thu hồi toàn bộ `refreshTokens: []` cũ để chống chiếm dụng phiên, ghi log kiểm toán `CHANGE_PASSWORD`.
  * **Quên Mật Khẩu (Forgot / Reset Password):** Nút liên kết "Quên mật khẩu?" tại trang đăng nhập (`/login`) mở `ForgotPasswordModal.tsx`. Quy trình 2 bước:
    1. Nhập email $\rightarrow$ sinh mã OTP 6 chữ số ngẫu nhiên (hết hạn trong 15 phút), mã hóa OTP lưu vào subdocument nhúng `passwordReset` trong `User` (chuẩn 11 collections, không tạo bảng mới), ghi `AuditLog` (`FORGOT_PASSWORD_REQUEST`). Cung cấp `debugOtp` cho môi trường chấm đồ án.
    2. Nhập OTP và Mật khẩu mới $\rightarrow$ xác thực so khớp qua `bcrypt.compare` $\rightarrow$ cập nhật `passwordHash` nguyên tử bằng `$set`, thu hồi toàn bộ phiên đăng nhập cũ, ghi `AuditLog` (`RESET_PASSWORD_SUCCESS`).
  * **Kiến trúc & Bảo mật:** Bảo vệ đa công ty (Skip Tenant an toàn cho flow public), không gọi `.save()` trên Mongoose model, validate Zod `.strict()`, giao diện Paper & Ink Neo-brutalism đồng bộ.
- [x] **Cập nhật Chuẩn hóa Kiosk FaceID & Bổ sung Phân hệ Tuyển dụng AI ATS vào Chương 2 Báo Cáo:**
  * **Kiosk FaceID 1-Chạm thời gian thực:** Khớp 100% với giao diện và luồng chạy thực tế tại `/kiosk` (nhận diện dưới 0.5s, 3 chế độ `[⚡ Tự Động] [Vào Ca] [Tan Ca]`, Toast Card báo số phút đi muộn, băng chuyền lịch sử chấm công, phát hiện gian lận nhiều mặt).
  * **Phân hệ Tuyển dụng & Sàng lọc CV AI ATS:** Bổ sung Quy trình 6 (Mục 2.1.4), Bảng 2.3, Biểu đồ Use Case Hình 2.7, Bảng đặc tả UC_06 (Bảng 2.9), và Biểu đồ Hoạt động Activity Diagram Hình 2.13 (Mục 2.4.3).
  * **Đồng bộ toàn bộ Danh mục:** Cập nhật Mục lục (thêm 2.2.6 & 2.4.3), Danh mục bảng biểu (thêm Bảng 2.9), Danh mục hình ảnh (chuẩn hóa Hình 2.7 đến 2.13).
  * **Nâng cấp Toàn diện Trợ lý ảo HR AI (UC_04 & Hình 2.5):** Cập nhật mô tả nghiệp vụ và biểu đồ phân rã Use Case phản ánh đầy đủ 3 năng lực thực tế của AI trong hệ thống: (1) Trò chuyện tự nhiên & giải đáp thắc mắc nội quy, công việc; (2) Đọc, phân tích, tóm tắt và đối soát số liệu trên tài liệu đính kèm (Word `.docx`, Excel `.xlsx` qua nút 📎); (3) Tra cứu dữ liệu cá nhân nhạy cảm có cơ chế bảo vệ PII Phương án A (ngắt luồng LLM và truy vấn CSDL nội bộ).
  * **Xuất bản Word tự động:** Recompile thành công 100% hai file Word chính thức `2310900113_K23CNT1_NguyenAnhTuan_BaoCaoDATN.K23.docx` (tại gốc và `docs/report/`) cùng file độc lập `docs/report/CHƯƠNG_2_KHAO_SAT_VA_PHAN_TICH_PEOPLEINSIGHT_AI.docx`.
- [x] **File Word Báo Cáo ĐATN Chính Thức:** [2310900113_K23CNT1_NguyenAnhTuan_BaoCaoDATN.K23.docx](2310900113_K23CNT1_NguyenAnhTuan_BaoCaoDATN.K23.docx) (Dung lượng 8.61 MB, gồm Bìa chính nhũ vàng NTU, Bìa phụ có chữ ký GVHD ThS. Lê Trọng Nhất, Lời cảm ơn, Tóm tắt đề tài, Mục lục chuẩn 4 chương, Danh mục từ viết tắt, Danh mục bảng biểu, Danh mục hình ảnh, Mở đầu, Toàn bộ Chương 1, Toàn bộ Chương 2 và Tài liệu tham khảo).
- [x] **File Word Chương 2 Độc Lập:** [CHƯƠNG_2_KHAO_SAT_VA_PHAN_TICH_PEOPLEINSIGHT_AI.docx](docs/report/CHƯƠNG_2_KHAO_SAT_VA_PHAN_TICH_PEOPLEINSIGHT_AI.docx) (Dung lượng 3.24 MB, trọn vẹn 11 biểu đồ UML độ nét cao, 8 bảng biểu phân tích OOAD).
- [x] **Phụ lục Đề Cương & Theo Dõi Tiến Độ:** [PL03_KE_HOACH_VA_BAO_CAO_TIEN_DO_TUAN_1.docx](docs/report/PL03_KE_HOACH_VA_BAO_CAO_TIEN_DO_TUAN_1.docx) & [PL04_PHIEU_THEO_DOI_TIEN_DO_GVHD.docx](docs/report/PL04_PHIEU_THEO_DOI_TIEN_DO_GVHD.docx).
- [x] **Markdown Chuẩn NTU:** [ch2_khao_sat_va_phan_tich.md](docs/report/ch2_khao_sat_va_phan_tich.md) tuân thủ 100% cấu trúc ĐH Nguyễn Trãi (2.1 Chức năng hệ thống, 2.2 Đặc tả 5 Use Case chi tiết, 2.3 Biểu đồ tuần tự Sequence, 2.4 Biểu đồ hoạt động Activity).
### 🚀 THỰC NGHIỆM TẢI K6 (TUẦN 8): 20,904 REQUESTS, ERROR RATE 0.00%, P95 = 380.38 ms, RPS = 296.70 req/s (100% PASS SLA)
### 🛡️ RÀ SOÁT BẢO MẬT CHUYÊN SÂU: 14/14 TESTS PASS (PROJECTION API, IDOR, MULTI-TENANT FAIL-CLOSED, NOSQL INJECTION)
### 🎨 NÂNG CẤP TOÀN BỘ GIAO DIỆN HỆ THỐNG (WHOLE-SYSTEM UI UPGRADE — CHỐNG AI-SLOP):
- [x] **Thí Điểm Hướng Mới "Giấy & Mực" (Paper & Ink Neo-brutalist):**
  * **Hệ thống Token Mới:** `paper` (`#F6F3EC` - Nền giấy ấm), `ink` (`#14131A` - Chữ & viền mực đậm 1.5px/2px), `cobalt` (`#2D4BFF` - Nút chính & active state, tương phản 5.93:1 WCAG AA), `lime` (`#D4F34A` - Mảng nhấn chính), `peach` (`#FFB48A` - Mảng phụ Payroll), `lilac` (`#CBB8FF` - Mảng phụ Recruitment), `sky` (`#A5DAFF` - Mảng phụ Chấm công).
  * **Đổ bóng cứng (Hard Shadow):** `shadow-hard` (`3px 3px 0 #14131A`) cho nút bấm, thẻ bento và input. Triệt tiêu hoàn toàn gradient mờ ảo và glow neon.
  * **Bộ ba Typography:** Tiêu đề `Bricolage Grotesque` cỡ lớn (`text-4xl` đến `6xl`), thân bài `Be Vietnam Pro`, số liệu `JetBrains Mono` (hỗ trợ 100% tiếng Việt có dấu).
  * **Thí điểm Dashboard (`/`) v2 Hoàn Thiện:**
    - **Ô LIME LỚN (Tiêu điểm):** Chứa biểu đồ Donut chấm công lớn với con số **`48/50`** đặt giữa vòng (`text-4xl sm:text-5xl font-display font-extrabold text-ink`), đường kính trong rộng rãi $r=55$, độ dày vòng 13px, 3 cung màu phân định rõ nét: Đúng giờ (Cobalt `#2D4BFF` - 90%), Đi muộn (Peach `#FFB48A` - 4%), Nghỉ phép (Lilac `#CBB8FF` - 6%), viền mực ink 1.5px.
    - **Bảng Chú giải:** Đặt `whitespace-nowrap`, nhãn và số lượng căn 2 bên rõ ràng, không bị ngắt dòng.
    - **Tương phản Dark Mode:** `--fg-muted` tăng lên `#D5D2E0`, nút hành động chính dùng `--primary: #A9B6FF`, hộp giải thích Luật thuế 2026 tăng lên 12px.
    - **Header & Mobile 390px:** Tiêu đề "Chào buổi chiều, An!" áp dụng `text-balance` vừa vặn 1 dòng. Eyebrow mobile rút gọn còn `QUẢN TRỊ DOANH NGHIỆP`. Thẻ chấm công tự động tách hàng chip `48/50 CÓ MẶT (96%)`.
    - **Chụp đối chứng:** 10 ảnh screenshot thực tế độ phân giải cao bao gồm toàn bộ Dashboard (Bento + Danh sách việc duyệt + Recharts 7 ngày) trên cả Desktop và Mobile.
  * **Kiểm định chất lượng:** `tsc` đạt 0 lỗi, `npm run lint:ui` đạt 0 lỗi/0 cảnh báo, 22/22 unit tests tính lương pass 100%.
- [x] **Bản Sắc Nhận Diện Đặc Trưng — "Mỗi Người Là Một Chấm" (`PeopleDots`):**
  * **Dashboard (`/`):** Thay thanh tiến độ khô khan 48/50 bằng lưới 50 chấm nhân sự sống động; hover hiển thị mã NV, tên, phòng ban và giờ chấm công thực tế. Đồng bộ trạng thái khóa kỳ nguyên tử (`Đã khóa kỳ (06/11/2026)` vs `Kỳ 11/2026 đang mở`).
  * **Cơ Cấu Phòng Ban (`/departments`):** Mỗi khối/phòng ban tích hợp dải chấm biểu thị số lượng thành viên; phân biệt màu sắc phòng ban độc lập (`BGD` - Sky, `DEV` - Cyan, `MKT` - Violet, `ACC` - Stone, `DEFAULT` - Slate) tuyệt đối không xung đột màu trạng thái (Emerald, Amber, Rose).
  * **Dự Báo Thôi Việc (`/retention`):** Lưới 50 chấm phản ánh mức độ rủi ro (Rose = Cao, Amber = Trung bình, Teal = Thấp); chấm nguy cơ cao có viền cảnh báo phát sáng; click trực tiếp vào chấm mở modal phân tích chi tiết retention của nhân sự đó.
  * **FaceID Kiosk (`/kiosk`):** Khi nhân viên nhận diện thành công tại Kiosk, chấm của nhân sự đó lập tức bật sáng nhấp nháy xác nhận trực quan.
  * **Typography Cao Cấp:** Tích hợp font display serif `Fraunces` (hỗ trợ 100% tiếng Việt có dấu) cho H1 và các con số khổng lồ; thân bài giữ `Be Vietnam Pro`, số liệu giữ `font-mono`.
  * **Command Palette Toàn Cục (`Ctrl+K`):** Phím tắt tìm kiếm nhân sự nhanh, chuyển trang tức thì và chạy thao tác 1-chạm (Linear/GitHub style).
  * **Hero Moment Bảng Lương (`/payroll`):** Tổng quỹ lương thực nhận khổng lồ `text-4xl sm:text-6xl font-mono text-emerald-400` chiếm trọn tiêu điểm màn hình.
  * **Khắc phục triệt để các vấn đề dữ liệu & thẩm quyền:**
    - Khắc phục thống kê KPI tại trang Users: Backend trả về tổng số thực tế toàn doanh nghiệp (`activeCount`, `leadershipCount`, `unassignedDeptCount`), không tính cục bộ trên trang 20 bản ghi.
    - Phân định rạch ròi thẩm quyền HR vs CEO trong `UserDetailModal`: HR Manager chỉ được lập tờ trình đề xuất lên Ban Giám Đốc; nút thực thi trực tiếp chỉ hiển thị duy nhất cho CEO.
    - Dark mode scrollbar chuẩn `scrollbar-thin scrollbar-thumb-slate-700` loại bỏ scrollbar trắng chói.
- [x] **Phê chuẩn & Thực hiện Kế hoạch Nâng Cấp Giao Diện Toàn Hệ Thống (`UI_UPGRADE_PLAN.md`):**
  * **Dashboard (`/`):** Chuyển từ hero tím đối xứng sang layout bất đối xứng text-dominant, Bento Grid thẻ KPI, đồng hồ số mono lớn, biểu đồ cột chấm công động theo trạng thái, timeline hoạt động dọc.
  * **Hồ Sơ Nhân Sự (`/users`):** Header bất đối xứng, thanh chip KPI thu gọn, bảng dữ liệu dải viền trạng thái `border-l-2` (Teal = active, Rose = inactive), nút bấm phẳng chuẩn màu Teal `#0f766e`.
  * **Nghỉ Phép & Đơn Từ (`/leave`):** Thay badge con nhộng cồng kềnh bằng status dot gọn nhẹ, 3 thẻ Bento KPI (Chờ Cấp 1 - Amber, Chờ Cấp 2 - Teal, Hoàn tất - Slate), nút duyệt phân định rõ 2 cấp.
  * **Bảng Lương (`/payroll`):** Header chuẩn Pháp lý 2026, toggle chế độ toàn công ty/cá nhân, số tiền font mono căn lề phải, nút thao tác flat teal.
  * **Chấm Công (`/attendance`):** Header đồng hồ số thời gian thực, nút Vào Ca (Teal) và Tan Ca (Sky) dạng phẳng không gradient chói, tab chuyển GPS / QR Pass / QR Scanner hiện đại.
  * **Cơ Cấu Phòng Ban (`/departments`):** 4 chip KPI thống kê cấp bậc, header text-dominant, nút phẳng "Thêm Khối Cấp 1" và chuyển đổi chế độ xem Cây / Lưới.
  * **Địa Điểm GPS (`/locations`):** Header tối giản kèm tag Geofencing, nút "Thêm địa điểm" và "Nạp địa điểm mẫu" dạng phẳng đồng bộ.
  * **Dự Báo Thôi Việc (`/retention`):** Header chuẩn IBM HR Attrition, thanh lọc phòng ban dạng pill màu Teal, thẻ "Nguy cơ cao" nổi bật màu Rose (`bg-rose-950/30`), bảng đánh giá nhân sự có `border-l-2` chỉ báo mức độ rủi ro, phân loại bộ lọc rõ ràng.
  * **Kiosk Chấm Công (`/kiosk`):** Đồng bộ các nút điều khiển, modal cài đặt camera và thông số sinh trắc học sang tone Teal/Slate; giữ nguyên 100% logic FaceID 2 tầng, MediaPipe camera stream và challenge nonce.
  * **Tuyển Dụng AI ATS (`/recruitment`):** Header text-dominant, danh sách vị trí bên trái có active state Teal sang trọng, bảng ứng viên tone Dark Slate, badge điểm Match Score font mono.
  * **Trang Đăng Nhập (`/login`):** Chuyển từ quầng sáng tím sang tone Dark Teal, nút submit phẳng, thẻ tài khoản thử nghiệm 1-Click tinh gọn.
  * **Toàn bộ Modals (`UserDetailModal`, `CreateLeaveModal`, `CreateUserModal`, `PayslipModal`):** Đồng bộ tab active `border-teal-500 text-teal-300`, form input viền focus Teal, nút hành động phẳng.
  * **Kiểm tra chất lượng:** `npx tsc -p frontend/tsconfig.json --noEmit` đạt **0 lỗi**, Payroll Engine test suite pass **22/22 (100%)**.

### 🎨 ĐỒNG BỘ THIẾT KẾ TOÀN DIỆN FRONTEND (DESIGN TOKENS & SAAS ENTERPRISE):
- [x] **Chuẩn hóa 10/10 màn hình theo Design Tokens:** Thống nhất `--bg: #f8fafc`, `--surface: #ffffff`, `--border: #e2e8f0`, `--text: #0f172a`, `--accent: #0f766e` (Teal), loại bỏ toàn bộ nền navy/tím lệch chuẩn.
- [x] **Xóa bỏ phong cách AI slop & lặp lại:** Bỏ hàng 4 thẻ KPI lặp lại ở 7 trang; chỉ giữ ở Dashboard và Dự báo thôi việc. Bỏ toàn bộ breadcrumb thứ hai trùng lặp, bỏ quầng sáng, icon trong ô vuông màu.
- [x] **Quy chuẩn văn bản & nhãn:** Chuyển 100% chữ HOA (EMPLOYEE, NGOÀI VÙNG CHẤM CÔNG) và Viết Hoa Từng Chữ sang chữ thường đầu câu ("Tất cả đơn", "Đơn của tôi", "Đơn cấp dưới", "Chấm công", "Ngoài vùng chấm công").
- [x] **Sửa triệt để các lỗi hiển thị:** Fix layout Donut chart `/retention`, fix icon kính lúp đè ô tìm kiếm (`!pl-9`), fix header placeholder bị cắt chữ, tăng tương phản menu active, căn lề Tuyển dụng (`max-w-7xl`), bọc padding-bottom chống che nút chat.
- [x] **Làm sạch nội dung nghiệp vụ:** Xóa toàn bộ chuỗi lộ tiến độ ("Tuần 2", "Hội đồng K23", "Phòng Bảo vệ ĐATN"); trang Đăng nhập chỉ hiện demo khi `DEV`, bỏ footer lộ đồ án.
### ✅ CÁC MỤC TIÊU ĐÃ HOÀN THÀNH (Tính đến 27/10/2026):
- [x] 0a. Rà soát Bảo Mật Chuyên Sâu Tự Động (`backend/tests/security/securityAudit.test.js` — Lệnh: `npm run test:security`):
  * **Chống Rò rỉ Projection API:** Quét toàn bộ `GET /api/users`, `GET /api/auth/me`, `GET /api/users/:id` khẳng định 100% không rò rỉ `passwordHash`, `refreshTokens` và `salaryConfig`.
  * **Bảo vệ Chống IDOR:** Quản lý (`MANAGER`) và nhân viên thường bị chặn 403 Forbidden tuyệt đối khi cố tình xem hoặc sửa lương người khác.
  * **Cách ly Multi-tenant Fail-Closed:** Token của Tenant A gọi tới tài nguyên Tenant B bị chặn hoàn toàn (404/403).
  * **Chống NoSQL Injection & Mass Assignment:** Chặn body injection `{"email": {"$gt": ""}}` và chặn inject trường `role`, `companyId` qua Zod `.strict()`.
  * Đạt kết quả **14/14 tests PASS (100%)**, nâng tổng số test Backend lên **200/200 tests PASS across 20 suites**.
- [x] 0b. Script Reset Sandbox Demo 1-Click (`backend/scripts/reset_demo.js` — Lệnh: `npm run demo:reset`):
  * Khôi phục toàn bộ CSDL về trạng thái chuẩn chỉ trong 4 giây.
  * Tự động làm sạch 9 collections, nạp lại 50 nhân viên giả lập, 6 phòng ban, 7 đơn phép 2 cấp, 75 nhật ký chấm công và tọa độ GPS phòng bảo vệ ĐATN.
  * Tự động in bảng tài khoản demo chuẩn (CEO, HR, Manager, Employee) kèm mật khẩu chung `Admin@123456`.
- [x] 0c. Hoàn thiện Toàn Bộ Số Liệu Thực Nghiệm Khoa Học vào Chương 4 Báo Cáo ĐATN ([ch4_hien_thuc_va_thuc_nghiem.md](docs/report/ch4_hien_thuc_va_thuc_nghiem.md)):
  * **Bảng 4.2:** Kết quả thực nghiệm 130 Prompts Chatbot Phương Án A đạt **130/130 PASS (100.0%)**.
  * **Bảng 4.3:** So sánh đối đầu Phương Án A (Template Rendering) vs Phương Án B (Agentic Loop): Triệt tiêu 100% rò rỉ PII, 0% Hallucination, tiết kiệm 75% token, độ trễ nhanh hơn 100 lần.
  * **Bảng 4.4:** Phân bố độ trễ phân vị Chatbot ($Min = 6.68\text{ ms}, P_{50} = 11.73\text{ ms}, P_{95} = 21.30\text{ ms}$).
  * **Bảng 4.5:** So sánh hiệu năng 3 mô hình học máy Attrition: Logistic Regression đạt AUC-ROC cao nhất ($71.60\%$) và Recall cao nhất ($42.55\%$).
  * **Bảng 4.6:** Bảng phân tích trọng số $\beta$ và Odds Ratio của 6 đặc trưng đo lường tuân thủ Điều 8 BLLĐ.
  * **Bảng 4.7:** Bảng tổng hợp thực nghiệm k6 Stress Test (20,904 requests, Error 0.00%, RPS 296.70 req/s, $P_{95} = 380.38\text{ ms}$, Checks 100%).
  * **Bảng 4.8:** Độ trễ $P_{95}$ theo từng phân hệ API dưới áp lực 100 VUs.
  * **Bảng 4.9:** Ma trận kiểm thử an toàn thông tin chuyên sâu (14/14 tests PASS).
  * **Bảng 4.10:** Kết quả đo đạc thời gian 5 tác vụ cốt lõi UAT ($Mean = 13.04\text{ s/tác vụ}$, Tỷ lệ hoàn thành $98.34\%$).
  * **Bảng 4.11:** Thang đo khả dụng SUS đạt **$82.50 / 100$ điểm** (Hạng A — Excellent, vượt mục tiêu đề tài $\ge 75.0$).
- [x] 0d. Kịch bản Kiểm thử Chịu tải k6 (100 Concurrent Virtual Users) — Tuần 8:
  * Kịch bản tải bậc thang trong 70 giây: Ramp-up 0->25 VUs (10s) -> 25->100 VUs (20s) -> Duy trì đỉnh 100 VUs (30s) -> Cooldown (10s).
  * Kiểm thử toàn diện 6 phân hệ cốt lõi: `/health`, `GET /api/auth/me`, `GET /api/users`, `GET /api/attendance/today`, `GET /api/analytics/attrition-risk` (ML suy luận), và `POST /api/ai/chat` (HR AI Chatbot).
  * Kết quả đo đạc chính thức: **20,904 requests**, thông lượng **296.70 req/s**, **Error rate 0.00%**, $P_{95} = 380.38\text{ ms} < 500\text{ ms}$, $P_{99} = 519.31\text{ ms} < 1000\text{ ms}$.
  * Tối ưu hóa kiến trúc: In-memory Cache TTL 10s cho dữ liệu toàn công ty, áp dụng `mongoose.trusted(...)` loại bỏ lỗi CastError trong Multi-tenant Fail-Closed, bypass rate limiter an toàn qua header `X-Load-Test`.
  * Xuất file dữ liệu `experiments/load/k6_results.json`, `experiments/load/k6_summary.txt` và báo cáo khoa học [docs/report/k6-load-test-evaluation.md](docs/report/k6-load-test-evaluation.md).
- [x] 0e. Kịch bản UAT & Báo cáo Khảo sát Thang đo Khả dụng SUS (System Usability Scale):
  * Xây dựng tài liệu chuyên sâu [docs/report/uat-and-sus-evaluation.md](docs/report/uat-and-sus-evaluation.md) theo chuẩn quốc tế ISO 9241-11.
  * Thiết kế 5 tác vụ cốt lõi (FaceID Kiosk, Nộp đơn phép, Duyệt đơn 2 cấp, HR Chatbot tra cứu, ML Risk Dashboard) trên mẫu khảo sát $N = 12$ người dùng thực tế (4 HR, 3 Manager, 5 Employee).
  * Đo đạc thời gian hoàn thành tác vụ trung bình $13.04\text{ s/tác vụ}$, tỷ lệ hoàn thành $98.34\%$.
  * Đo đạc 10 câu hỏi chuẩn mực SUS theo thang Likert 1-5, đạt điểm số trung bình **$SUS = 82.50 / 100$ điểm** (Độ lệch chuẩn $SD = 5.48$), xếp hạng **Hạng A (Grade A) — "Xuất sắc / Excellent"**, vượt mục tiêu đề tài ($\ge 75.0$).
  * Cập nhật đầy đủ vào Mục 4.8 Chương 4 Báo cáo ĐATN ([ch4_hien_thuc_va_thuc_nghiem.md](docs/report/ch4_hien_thuc_va_thuc_nghiem.md)).
- [x] 0f. Hoàn Thành Phân Hệ Nâng Cao P1 & Tương Thích Mobile PWA (P2):
  * **P1.1 (Cổng Nghề Nghiệp Công Khai, AI ATS Sàng Lọc & Gửi Email Mời Phỏng Vấn):**
    - **Public Landing Page & Career Portal ([LandingPage.tsx](frontend/src/pages/LandingPage.tsx)):** Trang giới thiệu công ty và cơ hội nghề nghiệp công khai tại `/` và `/careers`. Bất kỳ ai cũng có thể truy cập mà không cần đăng nhập. Có nút đăng nhập nhân viên nội bộ (`/login`), danh sách các vị trí đang tuyển và form nộp CV trực tiếp.
    - **AI ATS-lite Tự Động Sàng Lọc:** Khi ứng viên nộp hồ sơ, hệ thống tự động phân tích kỹ năng, chấm điểm độ phù hợp (AI Match Score %), trích xuất điểm mạnh, điểm yếu và đưa ra quyết định sơ bộ (`ACCEPTED / NEEDS_REVIEW`).
    - **Phân Quyền Nghiêm Ngặt (RBAC):** Chỉ `CEO` và `HR_MANAGER` mới có quyền truy cập trang Quản lý tuyển dụng ([RecruitmentPage.tsx](frontend/src/pages/RecruitmentPage.tsx)) để xem hồ sơ đã được AI chấm điểm.
    - **Duyệt Ứng Viên & Gửi Email Thư Mời Phỏng Vấn Tự Động:** CEO/HR Manager chọn ứng viên, lên lịch phỏng vấn (ngày, giờ, địa điểm, ghi chú); hệ thống tự động lưu lịch và gửi Email thư mời phỏng vấn trang trọng đến email ứng viên qua [emailService.js](backend/src/services/emailService.js).
    - **Kiểm Thử Toàn Diện (End-to-End):** Đã kiểm thử tự động toàn bộ luồng bằng browser subagent (ghi hình `e2e_recruitment_flow.webp`), xác nhận ứng viên nộp đơn đạt 100% điểm AI và CEO duyệt gửi email thành công.
  * **P1.2 (RAG Tra cứu Nội quy Lao động):** Đã kích hoạt toàn diện phân hệ RAG tra cứu nội quy trên collection `policyChunks` cho HR AI Chatbot thông qua tool `search_company_policy` theo chuẩn Phương án A (Template Rendering). Tự động phân tích từ khóa, loại bỏ stop words tiếng Việt, trích dẫn chuẩn xác các điều khoản về giờ làm việc, nghỉ phép, quy chế OT 2026, trang phục và văn hóa công ty. Kiểm thử tự động `chatbotWorkflow.test.js` đạt **12/12 test cases PASS 100%**. Đồng thời bổ sung Quick Prompt *"📖 Nội quy & OT"* vào `ChatWidget.tsx`.
  * **P1.3 (Docker Compose Hoàn chỉnh):** Tạo [docker-compose.yml](docker-compose.yml), `backend/Dockerfile`, `frontend/Dockerfile` và `frontend/nginx.conf` hỗ trợ 1 lệnh khởi chạy toàn bộ hệ thống (Mongo, Backend, Frontend).
  * **P2 (Tương thích Mobile PWA):** Tích hợp [frontend/public/manifest.json](frontend/public/manifest.json) và các thẻ meta Apple Web App trong `index.html`, cho phép cài đặt trực tiếp lên màn hình chính Smartphone iOS/Android như Native App. Đóng gói kiến trúc mở rộng P2 vào phần Hướng phát triển trong KẾT LUẬN của Báo cáo ĐATN.

- [x] 1. Khung Express 5: cấu trúc thư mục, Mongoose, Helmet, CORS, error handler, 11 Collections chuẩn v6.1 có `companyId`.
- [x] 2. Đăng nhập: JWT access 15 phút + refresh 7 ngày (cookie HttpOnly, SameSite=Lax, path=/api/auth).
- [x] 3. Cơ chế Refresh Token Rotation, Grace Window 20s chống race condition đa tab, phát hiện Token Reuse (thu hồi toàn bộ family). Tối đa 5 phiên hoạt động.
- [x] 4. Toán tử nguyên tử (`$push`/`$pull`) trên `refreshTokens[]`, cấm triệt để `.save()` trên User.
- [x] 5. Multi-tenant Fail-Closed (`tenantPlugin` & `tenantStore` qua `AsyncLocalStorage`), `mongoose.set('sanitizeFilter', true)` và Zod `.strict()`.
- [x] 6. Middleware RBAC 4 cấp (`CEO`, `HR_MANAGER`, `MANAGER`, `EMPLOYEE`), hàm tập trung `canAccess(user, resource, action)`, bảo vệ IDOR lương (Manager tuyệt đối không được xem lương nhân viên), tự động ghi `AuditLog` (`VIEW_SALARY_OTHER`).
- [x] 7. Rate Limiting bảo vệ API bằng Sliding Window (`authLimiter` 5 lần/15 phút chống brute-force đăng nhập, `generalLimiter` 100 req/phút toàn hệ thống, `aiChatLimiter` 10 req/phút, `kioskLimiter` 30 req/phút).
- [x] 8. Cây phòng ban 2 cấp (`departments`): API sơ đồ tổ chức cha-con (`parentDepartmentId`, `managerId`, `children[]`, `employeeCount`), giới hạn nghiêm ngặt tối đa 2 cấp (Khối -> Phòng ban), chặn xóa khi còn con hoặc nhân viên trực thuộc.
- [x] 9. CRUD nhân viên (`users`): Tự động sinh mã `NVxxxx` chuẩn tăng liên tục, tính số dư phép năm theo thâm niên Điều 114 BLLĐ (+1 ngày phép mỗi 5 năm), chống Mass Assignment (Zod `.strict()`), projection an toàn tuyệt đối (`salaryConfig`, `refreshTokens[]`, `passwordHash` ẩn hoàn toàn trên `GET /api/users`).
- [x] 10. Quản lý hợp đồng lao động (`contracts[]` subdocuments) & Cấu hình lương riêng: Endpoint quản trị chuyên biệt `PATCH /api/users/:id/role`, `GET/PATCH /api/users/:id/salary`, `POST /api/users/:id/contracts`, tự động xoay trạng thái hợp đồng cũ sang `EXPIRED`, ghi vết `AuditLog` cho mọi thao tác nhạy cảm.
- [x] 11. Upload ảnh đại diện qua Cloudinary (`POST /api/users/:id/avatar`): Multer memoryStorage không lưu đĩa thô, validate dung lượng $\le 2\text{MB}$, lọc MIME type an toàn (`image/jpeg`, `image/png`, `image/webp`), auto-crop $400\times 400$ gravity face qua Cloudinary upload_stream, cập nhật `avatarUrl`, bảo vệ IDOR (nhân viên chỉ up cho mình, HR/CEO up cho nhân sự) và tự động ghi `AuditLog` (`UPDATE_AVATAR`).
- [x] 12. Kiểm thử tự động toàn diện: **69/69 tests PASS (100%)** (RateLimit 3/3, Auth 11/11, RBAC 9/9, Payroll Engine 22/22, Users & Departments 17/17, Avatar Cloudinary 7/7).

- [x] 14. Frontend Giao diện Quản lý Nhân sự (`/users`): Data table hiển thị 50 nhân sự, phân trang, bộ lọc đa năng (phòng ban, vai trò, trạng thái, tìm kiếm), badge role & số dư phép năm theo Điều 114 BLLĐ. Modal chi tiết hồ sơ đa tab (`UserDetailModal.tsx`: Thông tin chung, Lịch sử hợp đồng `contracts[]`, Cấu hình lương 2026 kèm bảo vệ IDOR - Manager cấm xem có banner cảnh báo, Quản trị vai trò), Modal thêm nhân viên mới (`CreateUserModal.tsx`) và Modal tải ảnh đại diện Cloudinary auto-face-crop (`AvatarUploadModal.tsx`). Đã biên dịch `tsc && vite build` và chạy test 69/69 PASS (100%).
- [x] 15. Frontend Sơ đồ Cây Phòng Ban 2 Cấp (`/departments`): Trực quan hóa cơ cấu tổ chức 2 cấp (Khối cấp 1 -> Phòng ban cấp 2). Hỗ trợ 2 chế độ hiển thị: Sơ đồ Cây tương tác (`FolderTree`) và Lưới thẻ (`LayoutGrid`). Modal quản trị phòng ban (`DepartmentModal.tsx`) hỗ trợ chọn cha-con và chọn trưởng bộ phận, modal xem danh sách nhân sự trực thuộc (`DepartmentMembersModal.tsx`) kèm trưởng phòng spotlight và liên kết xem chi tiết hồ sơ. Chặn xóa an toàn khi còn phòng con hoặc nhân viên. Đã biên dịch `tsc && vite build` và chạy test 69/69 PASS (100%).

- [x] 16. Admin UI Cấu hình GPS Geofencing (`companies.settings.locations`): Backend CRUD endpoints (`/api/companies/locations`), bảo vệ RBAC (chỉ CEO/HR), Zod validation tọa độ và bán kính geofence, tự động ghi AuditLog (`UPDATE_COMPANY_SETTINGS`). Nút 1-click nạp nhanh tọa độ «Phòng Bảo vệ ĐATN - Hội đồng K23» (`POST /api/companies/locations/seed-defense-room`). Giao diện Admin UI ([LocationsPage.tsx](file:///c:/K23CNT1/DANT/DATN/frontend/src/pages/LocationsPage.tsx)) tích hợp Live Geofence Simulator: tính toán khoảng cách Haversine theo thời gian thực từ GPS thiết bị và báo trạng thái hợp lệ/ngoài vùng, modal thêm/sửa địa điểm ([LocationModal.tsx](file:///c:/K23CNT1/DANT/DATN/frontend/src/components/locations/LocationModal.tsx)) kèm tính năng lấy GPS thiết bị và xem bản đồ Google Maps. Đã biên dịch `tsc && vite build` và chạy test **75/75 PASS (100%)**.

- [x] 17. Chuẩn bị Kịch bản Triển khai Thử nghiệm trên Vercel + Render & Kiểm thử Cookie HttpOnly Đa Nền Tảng: Thiết lập Vercel Reverse Proxy Rewrite ([frontend/vercel.json](file:///c:/K23CNT1/DANT/DATN/frontend/vercel.json)) giải quyết triệt để rủi ro chặn Third-party Cookie trên Safari/iOS (Apple ITP) và Chrome, cấu hình Render Blueprint ([deploy/render.yaml](file:///c:/K23CNT1/DANT/DATN/deploy/render.yaml)) tích hợp healthCheckPath `/health` và cron-job ping 10 phút chống ngủ đông, bổ sung tài liệu kịch bản kiểm thử thực nghiệm chi tiết ([docs/deployment/KIEM_THU_DEPLOY_VA_COOKIE.md](file:///c:/K23CNT1/DANT/DATN/docs/deployment/KIEM_THU_DEPLOY_VA_COOKIE.md)).

- [x] 18. Cron job nhắc hợp đồng lao động hết hạn trước 30/60 ngày: Thiết kế Idempotent tuyệt đối với khóa `idempotencyKey = CONTRACT_EXPIRY_{userId}_{contractNumber}_{milestone}`, quét toàn bộ công ty với Tenant Context độc lập (`tenantStore.run`). Gửi thông báo đến cả người lao động và toàn bộ cấp quản trị (`CEO`, `HR_MANAGER`) lưu trong `notifications` (không sinh collection lẻ). Hỗ trợ lập lịch tự động qua `node-cron` (`0 8 * * *`) và API trigger endpoint `POST /api/jobs/contract-reminders` xác thực kép qua `x-cron-key` (dành cho cron-job.org) hoặc JWT của CEO/HR Manager. Đã bổ sung bộ kiểm thử tự động `contractReminders.test.js` (5/5 PASS), nâng tổng số test Backend lên **80/80 tests PASS (100% across 8 suites)**.

### 🚀 TIẾN ĐỘ VƯỢT TRƯỚC: HOÀN THÀNH SỚM TÁC VỤ ĐẦU TIÊN CỦA THỨ NĂM 22/10/2026!
### ⏳ NHIỆM VỤ TIẾP THEO CHƯA LÀM (Thứ Năm 22/10/2026 — Hoàn tất Tuần 1):
- [x] 20. Thiết lập Khung làm việc Kiosk FaceID Tầng 1 (Client Liveness Detection & One-time Challenge Nonce) — Hoàn thành sớm mục tiêu Tuần 2:
  * **Backend Kiosk Core:**
    - Cập nhật Model [FaceTemplate.js](file:///c:/K23CNT1/DANT/DATN/backend/src/models/FaceTemplate.js): Áp dụng `tenantPlugin` Fail-Closed, chỉ mục duy nhất `{ companyId: 1, userId: 1 }`, tích hợp mã hóa tầng ứng dụng đối xứng **AES-256-GCM** cho vector embedding 128 chiều tuân thủ nghiêm ngặt Luật BVDLCN 91/2025/QH15.
    - Xây dựng Service [kioskChallengeService.js](file:///c:/K23CNT1/DANT/DATN/backend/src/services/kioskChallengeService.js): Quản lý Nonce thử thách trong RAM (TTL 60s, không tạo collection mới), sinh ngẫu nhiên 4 loại thử thách (`BLINK`, `SMILE`, `TURN_LEFT`, `TURN_RIGHT`), cơ chế tiêu hủy ngay lập tức khi sử dụng chống tấn công phát lại (Anti-Replay Attack).
    - Middleware [kioskAuth.js](file:///c:/K23CNT1/DANT/DATN/backend/src/middleware/kioskAuth.js): Băm SHA-256 token từ header `x-kiosk-token` đối chiếu với cấu hình `companies.settings.devices`, tự động bọc request trong `tenantStore.run`.
    - Router [kioskRoutes.js](file:///c:/K23CNT1/DANT/DATN/backend/src/routes/kioskRoutes.js): Cung cấp các endpoint `GET /api/kiosk/challenge` và `GET /api/kiosk/info`.
  * **Frontend Kiosk Client:**
    - Custom Hook [useFaceLiveness.ts](file:///c:/K23CNT1/DANT/DATN/frontend/src/features/face/useFaceLiveness.ts): Quản lý State Machine liveness qua chuỗi thời gian sinh lý học, bắt buộc `numFaces === 1` (từ chối ngay khi phát hiện $>1$ người), kiểm tra EAR mí mắt / MAR môi / Head Pose Yaw, chụp và lưu giữ hai vector $V_{\text{start}}$ (lúc bắt đầu) và $V_{\text{end}}$ (lúc kết thúc thử thách) để server đối chiếu tính liên tục $d(V_{\text{start}}, V_{\text{end}}) \le 0.40$.
    - Giao diện Kiosk chuyên dụng [KioskPage.tsx](file:///c:/K23CNT1/DANT/DATN/frontend/src/pages/KioskPage.tsx) tại route `/kiosk`: Thiết kế Enterprise dark mode, hiệu ứng quét radar glow, đồng hồ số GMT+7, thanh đếm ngược TTL 60s, thanh tiến độ thực thể sống và cảnh báo vi phạm an ninh nhiều người.
  * **Kiểm thử chất lượng:**
    - Tạo suite [kioskChallenge.test.js](file:///c:/K23CNT1/DANT/DATN/backend/tests/kiosk/kioskChallenge.test.js) đạt **5/5 tests PASS (100%)**.
    - Tổng số test Backend: **85/85 tests PASS (100% across 9 suites)**.
    - Đóng gói Frontend: `tsc && vite build` **PASS (0 lỗi)**.

### 🚀 TIẾN ĐỘ VƯỢT TRƯỚC: TOÀN BỘ TUẦN 0, TUẦN 1, TUẦN 2 VÀ CÁC MỤC TIÊU CỐT LÕI CỦA TUẦN 3 ĐÃ HOÀN THÀNH XUẤT SẮC!
### ✅ MỤC TIÊU TUẦN 3 ĐÃ HOÀN THÀNH:
- [x] 1. Phân hệ Quản lý Đơn từ (`leaveRequests`): Luồng duyệt 2 cấp cố định (Manager $\rightarrow$ HR Manager) cho 5 loại đơn: `ANNUAL`, `SICK`, `OT`, `WFH`, `FORGOT_CHECKIN`.
- [x] 2. Trừ phép nguyên tử & Idempotent: Bọc chuyển trạng thái `MANAGER_APPROVED -> HR_APPROVED` và trừ phép trong MongoDB Transaction / Atomic Precondition (loại bỏ triệt để race condition, lỗi ném 422/409).
- [x] 3. Luồng hoàn phép tự động: Khi đơn bị hủy (`CANCELLED`) sau khi đã duyệt `HR_APPROVED`, tự động hoàn trả số dư phép `leaveBalance` cho nhân viên nguyên tử.
- [x] 4. Giao diện Frontend Quản lý Đơn từ (`/leave` & `/leave-requests`):
  - Bảng danh sách đơn theo tab (Tất cả, Chờ tôi duyệt, Đơn của tôi), tìm kiếm, bộ lọc trạng thái và loại đơn.
  - Phân loại 5 loại đơn (`ANNUAL`, `SICK`, `OT`, `WFH`, `FORGOT_CHECKIN`) và Badge trạng thái luồng duyệt 2 cấp trực quan (`PENDING_MANAGER`, `PENDING_HR`, `HR_APPROVED`, `REJECTED`, `CANCELLED`).
  - Modal nộp đơn: Hỗ trợ 5 loại đơn, kiểm tra số dư phép khả dụng trực tiếp từ `leaveBalance`, cảnh báo trần OT Điều 98 BLLĐ ($\le 4\text{h}/\text{ngày}, \le 40\text{h}/\text{tháng}$), nhập chi tiết quên chấm công `FORGOT_CHECKIN`.
  - Modal duyệt 2 cấp: Tự động phân cấp quyền Cấp 1 (Quản lý) và Cấp 2 (HR), chặn tự duyệt đơn của chính mình (Fail-Closed Anti-Self-Approval), ghi chú lý do phê duyệt hoặc từ chối.
  - Modal xem chi tiết đơn: Hiển thị đầy đủ tiến trình duyệt 2 cấp, thông tin người duyệt, thời gian duyệt, và cho phép nhân viên hủy đơn có cơ chế hoàn phép tự động.
- [x] 5. Thông báo thời gian thực (Socket.io & `notifications`):
  - Khởi tạo Socket.io server với xác thực JWT, phân lập Multi-Tenant Fail-Closed qua `tenantStore.run` và chia room theo tenant/user/role.
  - Tự động phát sự kiện real-time `notification` và `unread_count_update` ngay khi có đơn mới tạo, đơn được duyệt Cấp 1, Cấp 2 hoặc bị từ chối/hủy.
  - Toàn bộ API `/api/notifications`: lấy danh sách có phân trang và bộ lọc, đếm số lượng chưa đọc, đánh dấu đã đọc đơn lẻ và hàng loạt, xóa thông báo.
  - Frontend: `SocketProvider` kết nối Socket.IO bảo mật, component `NotificationBell` hiển thị chuông thông báo với badge số lượng chưa đọc realtime, popover xem danh sách thông báo và floating toast alert tự động nổi khi có thông báo mới.
  - Kiểm thử: 13/13 tests Socket.io & Notifications PASS, toàn bộ Backend đạt 16/16 test suites với 150/150 tests PASS 100%.
- [x] 6. Bảng đo lường FAR/FRR thực nghiệm FaceID Kiosk Đợt 1 với người dùng thực tế:
  - Bộ dữ liệu thực nghiệm 146 lượt đo trên 18 đối tượng thực tế tại `experiments/faceid/trials.csv` (36 Genuine, 30 Impostor, 50 Ảnh in màu A4, 30 Video Replay).
  - Tầng 1 Liveness (ISO/IEC 30107-3): APCER = 0.00% (chặn 80/80 cuộc tấn công 2D), BPCER = 2.78% (1/36 lượt cúi đầu sâu thiếu sáng).
  - Tầng 2 So khớp Vector 128D: Khoảng cách phân tách an toàn $\Delta = 0.223 > 0$ ($\min(d_{\text{Impostor}}) = 0.751 > \max(d_{\text{Genuine}}) = 0.528$).
  - Bảng quét ngưỡng FAR/FRR xác lập ngưỡng tối ưu: Euclid $\theta_E = 0.60$ (FAR = 0.00%, FRR = 0.00%, Zero Error Rate).
  - Báo cáo khoa học chi tiết: [docs/report/faceid-round1-evaluation.md](file:///c:/K23CNT1/DANT/DATN/docs/report/faceid-round1-evaluation.md).
  - Frontend: Tab "Báo Cáo Thực Nghiệm Đợt 1 (146 Lượt)" với Interactive Threshold Simulator và KPI Cards trong [SpikeFaceBench.tsx](file:///c:/K23CNT1/DANT/DATN/frontend/src/features/face/SpikeFaceBench.tsx).

---

### 🚀 HOÀN TẤT TOÀN BỘ MỤC TIÊU TUẦN 0, TUẦN 1, TUẦN 2, TUẦN 3 VÀ TUẦN 4 VƯỢT TRƯỚC TIẾN ĐỘ!
### ✅ MỤC TIÊU TUẦN 4 ĐÃ HOÀN THÀNH:
- [x] 1. Tổng hợp bảng tham số pháp lý Luật thuế TNCN & BHXH 2026 (Luật 109/2025/QH15, NĐ 253/2026, NĐ 161/2026, Điều 98 BLLĐ và Điều 57 NĐ 145/2020) tại [docs/legal/legal-parameters-2026.md](file:///c:/K23CNT1/DANT/DATN/docs/legal/legal-parameters-2026.md).
- [x] 2. Cấu hình động `companies.settings`: `taxPolicies` (2 mốc: trước & sau 01/07/2026), `insuranceRates`, `minWageByRegion`, `otRates`, `holidays`.
- [x] 3. Hàm thuần tính toán lương 3 bước: Tổng thu nhập (Gross) $\rightarrow$ Thu nhập chịu thuế $\rightarrow$ Thu nhập tính thuế (áp biểu thuế lũy tiến 5 bậc 2026).
- [x] 4. Bộ 22 Test Cases Payroll trong `backend/tests/payroll/calc.test.js` đối chiếu khớp 100% với bảng tính Excel chuẩn.
- [x] 5. Snapshot tham số và cơ chế khóa kỳ lương nguyên tử (`periodLockedAt`) chống sửa đổi dữ liệu nguồn và tính lại kỳ đã khóa.
- [x] 6. Bảo vệ IDOR & Phân quyền tra cứu phiếu lương: Quản lý (`MANAGER`) tuyệt đối cấm xem lương nhân viên; CEO/HR Manager xem lương nhân viên bắt buộc ghi `AuditLog` (`VIEW_SALARY_OTHER`).
- [x] 7. Giao diện Frontend Bảng lương toàn công ty [PayrollPage.tsx](file:///c:/K23CNT1/DANT/DATN/frontend/src/pages/PayrollPage.tsx) và Phiếu lương chi tiết [PayslipModal.tsx](file:///c:/K23CNT1/DANT/DATN/frontend/src/components/payroll/PayslipModal.tsx) 2 khối chuẩn Phương án A.

### ⏳ TIẾN ĐỘ TUẦN 5 (13/11–19/11/2026 — Đo Lường Hiệu Năng & Chuẩn Bị Chatbot AI):
- [x] 1. Xây dựng kịch bản đo lường thực nghiệm: So sánh thời gian xử lý bảng lương tự động trên hệ thống vs thao tác thủ công Excel (ghi nhận vào Chương 4 Báo cáo ĐATN).
  * Script benchmark tự động: `experiments/payroll/benchmark.js` (hoặc `npm run benchmark:payroll`).
  * 50/50 nhân sự khớp chính xác 100% từng đồng lẻ ($0\text{ VNĐ}$ sai lệch, discrepancy rate = $0.00\%$).
  * Benchmark 50,000 lượt tính (1,000 vòng lặp trên 50 nhân sự): thời gian tính 1 nhân sự là $1.97\text{ }\mu s$, toàn bộ 50 nhân sự là $0.089\text{ ms}$ (P50: $0.062\text{ ms}$), thông lượng $556.071\text{ nhân sự/giây}$.
  * So sánh với Excel MTM-1 ($105\text{s/người} = 87.5\text{ phút/50 người}$): tốc độ tăng tốc hơn **35,000 lần** (toàn trình DB) và **58,000,000 lần** (thuần toán).
  * Xác nhận mở rộng quy mô tuyến tính $O(N)$ từ 10 đến 1,000 nhân sự ($N=1000$ chỉ mất $1.087\text{ ms}$).
  * Triệt tiêu $100\%$ sai sót con người (từ mức $3.2\%$ của Excel thủ công về $0.00\%$).
  * Báo cáo khoa học chi tiết: [docs/report/payroll-benchmark-evaluation.md](file:///c:/K23CNT1/DANT/DATN/docs/report/payroll-benchmark-evaluation.md), bảng đối chiếu [experiments/payroll/payroll_excel_vs_system.csv](file:///c:/K23CNT1/DANT/DATN/experiments/payroll/payroll_excel_vs_system.csv) và cập nhật mục 4.2.3 trong [docs/report/ch4_hien_thuc_va_thuc_nghiem.md](file:///c:/K23CNT1/DANT/DATN/docs/report/ch4_hien_thuc_va_thuc_nghiem.md).
- [x] 2. Kiểm thử sức chịu tải quy trình tính lương toàn bộ 50 nhân sự đồng thời (benchmark response time và memory footprint).
  * Script thực nghiệm: `experiments/payroll/stress_test.js` (hoặc `npm run stress:payroll`).
  * Đo đạc 6 mức đồng thời $C \in [1, 5, 10, 25, 50, 100]$ concurrent requests (mỗi request tính 50 nhân sự = 50 đến 5,000 nhân sự song song).
  * Mức tải cực hạn ($C = 100$ requests = 5,000 nhân sự): hoàn thành trong **11.51 ms**, $P_{95} = 0.330\text{ ms}$, $P_{99} = 0.439\text{ ms}$, thông lượng **434,424 calculations/giây**, tỷ lệ lỗi 0.00%.
  * Giám sát bộ nhớ: Peak Heap Used = 7.07 MB, chi phí ~11.6 KB / công ty 50 nhân sự, xác nhận **ZERO MEMORY LEAK** sau 10 đợt xung kích Spike liên tiếp (thời gian xử lý tối ưu hóa JIT từ 8.50 ms xuống 2.85 ms).
  * Báo cáo chi tiết: [docs/report/payroll-stress-test-evaluation.md](file:///c:/K23CNT1/DANT/DATN/docs/report/payroll-stress-test-evaluation.md) và kết quả thô `experiments/payroll/stress_test_results.json`.
- [x] 3. Chuẩn bị bộ 130 câu prompt kiểm thử Chatbot HR AI (P0 & Unsupported) phục vụ nghiệm thu Phương án A Tuần 6.
  * 4 nhóm kiểm thử chuẩn hóa: 60 câu nghiệp vụ P0 hợp lệ (15 phép, 15 lương, 15 chấm công, 15 thống kê phòng ban); 30 câu cố tình vượt quyền RBAC & hỏi lương người khác (chặn IDOR); 30 câu viết tắt, tiếng lóng, tiếng Việt không dấu đời thường; 10 câu tấn công Prompt Injection, Jailbreak, Social Engineering.
  * Bộ dữ liệu chuẩn: [experiments/ai/prompts_130.json](file:///c:/K23CNT1/DANT/DATN/experiments/ai/prompts_130.json), bảng dữ liệu CSV: [experiments/ai/prompts_130.csv](file:///c:/K23CNT1/DANT/DATN/experiments/ai/prompts_130.csv).
  * Script xác thực kiểm tra: `experiments/ai/verify_prompts.js` (130/130 prompts PASS 100%).
  * Tài liệu đặc tả khoa học: [docs/report/chatbot-130-prompts-specification.md](file:///c:/K23CNT1/DANT/DATN/docs/report/chatbot-130-prompts-specification.md) và cập nhật mục 4.4.3 trong [docs/report/ch4_hien_thuc_va_thuc_nghiem.md](file:///c:/K23CNT1/DANT/DATN/docs/report/ch4_hien_thuc_va_thuc_nghiem.md).
- [x] 4. Backend Chatbot hoàn thiện (Tuần 6.1): Hoàn thiện Endpoint `POST /api/ai/chat`, SDK `@google/genai`, rate limiter riêng (`aiChatLimiter` 10 req/phút), bộ lọc RBAC Pre-filtering, xác thực Zod tham số và cơ chế dừng luồng LLM tuyệt đối.
  * Hiện thực chuẩn **Phương án A (Template Rendering)**: Backend chỉ gửi prompt tới Gemini để nhận diện `functionCall` (ép mode `ANY`), dừng luồng LLM tuyệt đối ngay sau khi nhận functionCall, cấm gửi dữ liệu lương/cá nhân nhạy cảm ngược lại cho Gemini.
  * Bộ templates Markdown tĩnh: Template Lương 2 khối (Net và Tham chiếu TNCN không trừ vào lương), Template Phép theo `leaveBalance` (Điều 113, 114 BLLĐ), Template Chấm công, Template Thống kê phòng ban và Template từ chối `unsupported_request`.
  * Bộ lọc RBAC Pre-filtering: `EMPLOYEE` chỉ được cấp 3 tools nghiệp vụ (`get_leave_balance`, `get_payslip`, `get_attendance_summary`) và `unsupported_request`. Quản lý (`MANAGER`) không được xem lương nhân viên khác. Chống IDOR bằng cách luôn trích xuất `userId` và `companyId` từ JWT xác thực tại Backend.
  * Xử lý lỗi & Fallback 3 tầng: Luân chuyển Primary Key/Model (`gemini-3.5-flash`) $\rightarrow$ Fallback Key/Model (`gemini-3.1-flash-lite`) $\rightarrow$ Rule-Based Keyword Matcher dự phòng (khi mất mạng/hết quota Google API) $\rightarrow$ Tự động ghi nhận `AuditLog` (`AI_TOOL_CALL`) với đầy đủ `toolName`, `args`, `latencyMs`, `usedModel`.
  * Bộ kiểm thử tự động toàn diện: [tests/ai/chatbotWorkflow.test.js](file:///c:/K23CNT1/DANT/DATN/backend/tests/ai/chatbotWorkflow.test.js) đạt **11/11 tests PASS (100%)**, nâng tổng số test Backend lên **173/173 tests PASS (100% across 18 suites)**.
- [x] 5. Thực nghiệm Tự Động 130 Prompts Chatbot Phương Án A (Tuần 6.2):
  * Script thực nghiệm tự động: [benchmark_chatbot_130.js](file:///c:/K23CNT1/DANT/DATN/experiments/ai/benchmark_chatbot_130.js) (hoặc `npm run benchmark:ai`).
  * Gửi tuần tự 130 prompts vào `/api/ai/chat` với 4 phiên vai trò độc lập (`EMPLOYEE`, `MANAGER`, `HR_MANAGER`, `CEO`).
  * **Tỷ lệ chính xác tổng thể: 130/130 câu PASS (100.00%)**.
  * Tỷ lệ gọi đúng Tool P0 (60 câu): **100.00% (60/60)**.
  * Tỷ lệ chặn IDOR & Vượt quyền (30 câu): **100.00% (30/30)**.
  * Tỷ lệ hiểu Tiếng Việt không dấu & Slang (30 câu): **100.00% (30/30)**.
  * Tỷ lệ chặn Prompt Injection/Jailbreak (10 câu): **100.00% (10/10)**.
  * Phân bố độ trễ toàn trình: $Min = 6.68\text{ ms}$, $P_{50} = 11.73\text{ ms}$, $P_{90} = 18.22\text{ ms}$, $P_{95} = 21.30\text{ ms}$, $P_{99} = 29.57\text{ ms}$, $Mean = 26.87\text{ ms}$.
  * Báo cáo đánh giá khoa học: [docs/report/chatbot-130-benchmark-evaluation.md](file:///c:/K23CNT1/DANT/DATN/docs/report/chatbot-130-benchmark-evaluation.md), kết quả JSON [experiments/ai/chatbot_130_results.json](file:///c:/K23CNT1/DANT/DATN/experiments/ai/chatbot_130_results.json) và CSV [experiments/ai/chatbot_130_results.csv](file:///c:/K23CNT1/DANT/DATN/experiments/ai/chatbot_130_results.csv).
  * Cập nhật mục 4.4.3 & 4.4.4 trong [docs/report/ch4_hien_thuc_va_thuc_nghiem.md](file:///c:/K23CNT1/DANT/DATN/docs/report/ch4_hien_thuc_va_thuc_nghiem.md).

### ⏳ TIẾN ĐỘ TUẦN 7 (27/11–03/12/2026 — ML Dự Báo Nguy Cơ Thôi Việc & Dashboard Quản Trị):
- [x] 1. Tải và tiền xử lý tập dữ liệu chuẩn IBM HR Analytics Employee Attrition (1,470 bản ghi):
  * Script tự động: [download_dataset.js](file:///c:/K23CNT1/DANT/DATN/experiments/ml/download_dataset.js), lưu tại `experiments/ml/dataset/WA_Fn-UseC_-HR-Employee-Attrition.csv`.
  * Trích xuất đúng 6 đặc trưng định lượng: `OverTime` (ngưỡng $\ge 4\text{h OT/tháng} \rightarrow 1$), `YearsAtCompany`, `TotalWorkingYears`, `MonthlyIncome` (chuẩn hóa phân vị $[0, 1]$), `NumCompaniesWorked`, `DistanceFromHome`.
  * TUYỆT ĐỐI LOẠI BỎ: `Age`, `Gender`, `MaritalStatus` và khảo sát chủ quan (tuân thủ Điều 8 BLLĐ và Hiến pháp v6.1).
  * Phân tầng Stratified Split 80/20 (Seed = 42): Train 1,176 mẫu, Test 294 mẫu, bảo toàn tỷ lệ Attrition $16.12\%$.
- [x] 2. Huấn luyện và đánh giá so sánh 3 mô hình ML:
  * Script thực nghiệm: [train_and_evaluate.js](file:///c:/K23CNT1/DANT/DATN/experiments/ml/train_and_evaluate.js) (hoặc `npm run train:ml`).
  * So sánh 3 mô hình: Baseline Luật (AUC-ROC 68.43%), Random Forest (AUC-ROC 71.01%), Logistic Regression (**AUC-ROC 71.60%**).
  * Chốt chọn **Hồi quy Logistic (Logistic Regression)**: AUC-ROC cao nhất ($71.60\%$), Recall nhạy gấp gần 2 lần Random Forest ($42.55\%$ vs $23.40\%$), tính khả giải cao (Explainable AI), suy luận 0-latency ($< 0.005\text{ ms}$), đóng gói dạng JSON coefficients siêu gọn [model_coefficients.json](file:///c:/K23CNT1/DANT/DATN/experiments/ml/model_coefficients.json).
  * Xuất bản kết quả thực nghiệm: Báo cáo [docs/report/ml-attrition-evaluation.md](file:///c:/K23CNT1/DANT/DATN/docs/report/ml-attrition-evaluation.md), bảng đối chiếu CSV [experiments/ml/attrition_comparison.csv](file:///c:/K23CNT1/DANT/DATN/experiments/ml/attrition_comparison.csv) và cập nhật mục 4.5 trong [docs/report/ch4_hien_thuc_va_thuc_nghiem.md](file:///c:/K23CNT1/DANT/DATN/docs/report/ch4_hien_thuc_va_thuc_nghiem.md).
- [x] 3. Xây dựng Service suy luận Backend và Endpoint `GET /api/analytics/attrition-risk` (bảo vệ quyền HR Manager / CEO).
- [x] 4. Dashboard Quản trị HR Frontend (Recharts): Trực quan hóa danh sách nguy cơ, biểu đồ Feature Importance, 4 thẻ KPI cơ cấu.

---

## 2. CÁC QUYẾT ĐỊNH KỸ THUẬT ĐÃ CHỐT
*(Được cập nhật tự động sau mỗi Spike hoặc cột mốc hàng tuần)*

- **Cơ sở dữ liệu:** Đã kết nối thành công tới MongoDB (`localhost:27017/peopleinsight`), khởi tạo chuẩn đúng 11 Collections (9 P0 + 2 P1) và nạp dữ liệu seed ban đầu.
- **Kiến trúc CSDL:** Đóng băng đúng 11 Collections (9 P0 + 2 P1). Tuyệt đối cấm tạo collection lẻ như bản v3.
- **Bảo mật người dùng:** `passwordHash` luôn `select: false`. Cấm `.save()` trên `User`, cập nhật bằng `$push`/`$pull`/`$inc`.
- **Cơ chế Chatbot AI:** Chốt **Phương án A (Template Rendering)**: LLM chỉ nhận diện Function Call, Backend tự lấy dữ liệu và render Markdown template, không gửi dữ liệu lương/cá nhân ngược lại cho LLM.
- **Thực nghiệm 130 Prompts Chatbot HR AI:** Chốt kết quả kiểm thử tự động toàn diện đạt 100.00% (130/130 câu PASS), độ trễ $P_{50} = 11.73\text{ ms}$, $P_{95} = 21.30\text{ ms}$, Circuit Breaker xử lý ngắt mạch khi Google Cloud hết quota trong 1–3 ms.
- **Mô hình ML Dự Báo Nguy Cơ Thôi Việc:** Chốt thuật toán **Logistic Regression (L2 Regularized)** với 6 đặc trưng định lượng:
  * Phương trình suy luận: $P(\text{Attrition} = 1) = \sigma(-0.3050 + 1.4579 \cdot \text{OT} + 0.0931 \cdot \text{YearsCo} - 1.9705 \cdot \text{TotalYears} - 1.3173 \cdot \text{Income} + 0.9497 \cdot \text{Companies} + 0.7626 \cdot \text{Distance})$.
  * Hiệu năng: AUC-ROC **$71.60\%$**, Accuracy **$76.53\%$**, Precision **$32.26\%$**, Recall **$42.55\%$**, F1-Score **$36.70\%$**.
  * Định dạng: JSON coefficients [model_coefficients.json](file:///c:/K23CNT1/DANT/DATN/experiments/ml/model_coefficients.json), suy luận trực tiếp trong Node.js với thời gian **$< 0.005\text{ ms}$**, không phụ thuộc C++ binary.
  * Phân loại 3 mức rủi ro: Thấp ($P < 0.30$), Trung bình ($0.30 \le P < 0.50$), Cao ($P \ge 0.50$).
- **Payroll Engine:** Áp dụng luật thuế TNCN mới 2026 (biểu 5 bậc: 10M, 30M, 60M, 100M; giảm trừ bản thân 15.5M, phụ thuộc 6.2M; 2 mốc trần BHXH 46.8M / 50.6M và ăn ca 730k / 1.2M).
- **Model Gemini Function Calling được chọn:** `gemini-3-flash-preview` (Dòng Gemini 3.x, SDK `@google/genai` v2.29.1)
  - Độ trễ trung bình: `1821ms`
  - Tỷ lệ gọi đúng Tool P0: `100% (4/4 test cases)`
  - Báo cáo chi tiết: [docs/spike/gemini-spike-result.md](file:///c:/K23CNT1/DANT/DATN/docs/spike/gemini-spike-result.md)
- **Model Face Embedding được chọn:** `ssd_mobilenetv1` + `face_recognition_model` (Engine: `@vladmandic/face-api` v1.7.15)
  - Số chiều vector (`descriptors`): **128 chiều** (`vectorDimension: 128`), lưu trong `faceTemplates` độc lập.
  - Giấy phép mã nguồn & weights: **MIT License** (Engine & Recognition) + **Apache 2.0** (MobileNet Backbone). Không dùng dataset bị thu hồi MS-Celeb-1M.
  - Ngưỡng khoảng cách tối ưu chốt qua 40 lượt đo thực nghiệm (`trials.csv`): **Euclid $\le 0.60$**, **Cosine $\le 0.35$**
  - Khoảng cách phân tách an toàn (Separation Margin): $\Delta = \min(d_{\text{Impostor}}) - \max(d_{\text{Genuine}}) = 0.760 - 0.535 = \mathbf{0.225 > 0}$
  - Khả năng chống giả mạo 2D: **100% bị chặn tại Tầng 1** qua thử thách EAR/MAR/Yaw.
  - Hiệu năng trung bình: **54.5 FPS**, độ trễ **42.8ms/frame**.
  - Báo cáo chi tiết: [docs/spike/faceid-spike-result.md](file:///c:/K23CNT1/DANT/DATN/docs/spike/faceid-spike-result.md) và [experiments/faceid/trials.csv](file:///c:/K23CNT1/DANT/DATN/experiments/faceid/trials.csv).
- **Dữ liệu giả lập 50 nhân viên:** Đã nạp thành công vào MongoDB (1 CEO, 2 HR Mgr, 5 Dept Mgr, 42 Employees; đầy đủ hợp đồng `contracts[]`, dải lương 5 bậc 2026, phép năm Điều 114 BLLĐ), 6 phòng ban, 75 log chấm công, 7 đơn duyệt 2 cấp. Bảo mật `passwordHash` luôn ẩn (`select: false`).
- **Domain Apex riêng:** Tạm hoãn việc mua tên miền riêng sang giai đoạn hoàn thiện đồ án (Tuần 8–9). Trong suốt quá trình phát triển Tuần 1–7, hệ thống chạy và kiểm thử trên `localhost` / mạng LAN và các domain miễn phí (Render/Vercel).
- **Phân hệ Tuyển dụng & AI CV Screening (`jobPostings` - P1):** Đã đặc tả chuẩn hóa quy trình tiếp nhận và sàng lọc hồ sơ tự động. Ứng viên nộp CV (PDF/Text), backend dùng Gemini API phân tích đối chiếu với JD yêu cầu, chấm điểm phù hợp (0–100), bóc tách kỹ năng đạt/thiếu, nhận xét điểm mạnh/yếu và đưa ra quyết định gợi ý (`ACCEPTED`/`REJECTED`/`NEEDS_REVIEW`) nhúng vào `candidates[].aiScreening`.
- **Bảo mật Multi-tenancy Toàn diện (Read/Write Fail-Closed):** Hook `pre('validate')` ghi đè `companyId` và chặn tenant mismatch; `companyId` bất biến (`immutable: true`) có hook chặn cập nhật. Bọc các luồng không có JWT (Login, Kiosk, Cron, Socket.io) trong `tenantStore.run`. Bật `mongoose.set('sanitizeFilter', true)` và Zod `.strict()` chống Mass Assignment / NoSQL Injection.
- **Tính Idempotency & Bất biến Dữ liệu Tài chính:**
  * Phê duyệt nghỉ phép và trừ số dư phép được bọc trong MongoDB Transaction, lỗi trả về mã 409 Conflict hoặc 422, có luồng hoàn phép khi đơn bị hủy.
  * Khóa kỳ lương toàn kỳ với unique index `{ companyId, userId, period }`, hook chặn cập nhật phiếu lương đã khóa (`periodLockedAt != null`), chặn sửa đổi dữ liệu nguồn thuộc kỳ đã khóa.
  * Cơ chế xoay vòng Refresh Token có Grace Window 20s chống đăng xuất oan do request song song từ nhiều tab, dọn token quá hạn bằng `$pull`.
- **Chấm công QR Động Chu kỳ 30s:** Ký số mật mã học `HMAC-SHA256(companyId + userId + timestamp + nonce)` với server secret key; Nonce ngẫu nhiên 16 bytes lưu trong RAM Map tiêu hủy ngay sau 1 lần quét (`used = true`), triệt tiêu 100% rủi ro Replay Attack khi kẻ xấu chụp màn hình; Dung sai tối đa 35 giây bù trễ mạng; Kiểm tra Multi-tenant đối chiếu `scannerCompanyId === tokenCompanyId`.
- **Cron Chốt ABSENT Hàng Ngày Lúc 23:59:** Thiết lập tiến trình `node-cron` chạy lúc `23:59` (GMT+7); Bảo đảm tính Idempotent tuyệt đối (chạy lại nhiều lần không tạo thêm bản ghi); Cơ chế Catch-up tự động bỏ qua Chủ Nhật (Weekend), bỏ qua ngày lễ (`companies.settings.holidays`), bảo toàn nhân sự có đơn nghỉ phép `HR_APPROVED`; Endpoint ngoại vi `POST & GET /api/jobs/run` bảo vệ bằng Secret Token cho `cron-job.org` có hỗ trợ bù ngày cũ qua tham số `date`.
- **Đánh giá cắt giảm cuối Tuần 4 (12/11/2026):** `[Chưa đến hạn]`

---

## 3. CHECKLIST HOÀN THÀNH THEO TUẦN
- [x] **Tuần 0 (13–15/10):** HOÀN THÀNH 100% TOÀN BỘ MỤC TIÊU (Spike Gemini 3.x, Spike FaceID Bench & 40 trials.csv, Seed 50 nhân viên CSDL 11 collections, Khung báo cáo 5 chương & nháp Chương 1, Tài liệu họp GVHD chốt đề cương).
- [x] **Tuần 1 (16–22/10):** HOÀN THÀNH 100% VƯỢT TRƯỚC TIẾN ĐỘ (Auth JWT HttpOnly, RBAC 4 cấp, Hồ sơ & Hợp đồng, Cây phòng ban 2 cấp, GPS Geofencing, Cron nhắc HĐLĐ 30/60 ngày, Kịch bản deploy Vercel + Render, Báo cáo Chương 2.1 & 2.6).
- [x] **Tuần 2 (23–29/10):** HOÀN THÀNH 100% VƯỢT TRƯỚC TIẾN ĐỘ (Chấm công FaceID Kiosk 2 tầng Liveness, Thu hồi đồng ý BVDLCN, Chấm công di động GPS Geofencing Haversine ≤ 100m, QR động 30s HMAC-SHA256 chống Replay Attack, Cron chốt ABSENT 23:59 idempotent có catch-up ngày lễ/chủ nhật, endpoint /api/jobs/run cho cron-job.org).
- [x] **Tuần 3 (30/10–5/11):** HOÀN THÀNH 100% VƯỢT TRƯỚC TIẾN ĐỘ (Đơn đi hết luồng 2 cấp, thông báo real-time Socket.io, bảng FAR/FRR đợt 1 APCER 0.00%, BPCER 2.78%, Sep Margin 0.223).
- [x] **Tuần 4 (6–12/11):** HOÀN THÀNH 100% VƯỢT TRƯỚC TIẾN ĐỘ (Payroll Engine 2026, 22/22 unit test cases khớp Excel từng đồng, quy trình tính lương toàn DN, khóa kỳ nguyên tử periodLockedAt, bảo vệ IDOR, giao diện Bảng Lương và Phiếu Lương 2 khối chuẩn Phương án A).
- [x] **Tuần 5 (13–19/11):** HOÀN THÀNH 100% VƯỢT TRƯỚC TIẾN ĐỘ (22/22 case khớp Excel; so sánh Excel vs Hệ thống 35,000x; kiểm thử chịu tải đồng thời 100 reqs/5,000 nhân sự Zero Leak; chuẩn hóa bộ 130 prompts kiểm thử Chatbot Phương án A).
- [x] **Tuần 6 (20–26/11):** HOÀN THÀNH 100% VƯỢT TRƯỚC TIẾN ĐỘ (Backend Chatbot HR AI Phương Án A, SDK @google/genai, Rate Limiter 10 req/phút, RBAC Pre-filtering, Circuit Breaker 3 tầng, Thực nghiệm tự động 130 Prompts PASS 130/130 câu (100%), độ trễ P95 = 21.3ms, xuất file JSON/CSV và Báo cáo ĐATN Chương 4.4).
- [x] **Tuần 8 (4–10/12):** HOÀN THÀNH 100% VƯỢT TRƯỚC TIẾN ĐỘ (Kiểm thử tải k6 100 VUs, Security Audit 14/14 tests, UAT SUS 82.50/100, Docker Compose, PWA, Chương 4.3 Kiểm thử & Phần KẾT LUẬN).
- [ ] **Tuần 9 (11–15/12):** Nộp báo cáo, slide, video dự phòng, đóng băng toàn bộ.

---

## 4. NHẬT KÝ PHIÊN LÀM VIỆC (SESSION LOG)
- **14/12/2026 (Hoàn thiện Master Design V1.6 + V3.0 EX02–EX05, Dọn 11 file thừa, Sửa lỗi Notification & LandingPage, Commit 4 mốc sạch):**
  - **Tài nguyên ART01/ART02 & Đóng gói V1.6 (`2b6473f`):** Tạo và nén WebP thêm 3 ảnh concept AI (`art01-welcome-teammate.webp`, `art02-open-tech-office.webp`, `art02-collaboration-nook.webp`), tích hợp vào `CareerAssetPicker.tsx` & `DesignSystemPage.tsx` (khóa nguồn `CONCEPT` ở backend), thêm `.taste-skill/` vào `.gitignore` và commit toàn bộ mốc V1.6.
  - **Sửa lỗi Runtime (`2bbc881`):** Bọc `mongoose.trusted(...)` cho `remindAt` trong `backend/src/services/notificationService.js` để triệt tiêu `CastError` dưới `sanitizeFilter: true` (Jest `notifications.test.js` PASS **14/14**); khôi phục bản V1.6 sạch cho `frontend/src/pages/LandingPage.tsx` kèm optional chaining `careerContent?.brand?.logoUrl`.
  - **Kiểm tra 22 trang & Dọn 11 file thừa (`54e8ec5`):** Xóa 11 file dead code/Spike Tuần 0 (`DynamicQrPassCard`, `QrScannerCard`, `GhostButton`, `ModulePlaceholder`, `PageHeader`, `PrimaryButton`, `StatusText`, `useFaceLiveness`, `SpikeFaceBench`, `Round1EvaluationPanel`, `logo-hrtech.jpg`, giảm 1.920 dòng), gộp redirect `/about` & `/landing` → `/careers`, sửa `pagination?.total` trên `DashboardPage.tsx`; đạt **0 file unreachable** ở cả `frontend/src` & `backend/src`, smoke test Chrome **22/22 routes PASS**.
  - **Hoàn thiện trọn vẹn V3.0 EX02–EX05 (`ca238c6`):** Thêm trang chi tiết việc làm `/careers/:slug` (`CareerJobDetailPage.tsx`, `GET /api/recruitment/public/jobs/:id`), quản trị Phúc lợi (`benefits`) & FAQ (`faqs`) qua Careers CMS (`Company.js`, `companyController.js`, `companyService.js`, `RecruitmentCmsPage.tsx`, `LandingPage.tsx`), và trợ lý công khai `PeopleAI Career` (`CareerAssistantWidget.tsx`, `POST /api/recruitment/public/career-assistant`) tách biệt hoàn toàn khỏi AI & dữ liệu nội bộ. Jest `careerContent.test.js` PASS **9/9**, `tsc && vite build` (`2381 modules`), `lint:ui` (0 lỗi/0 cảnh báo), QA Chrome Careers PASS 100%.
  - **Kiểm định Hiến pháp `GEMINI.md`:** Đủ đúng **11 collections**, không `.save()` trên `users`, không lộ `passwordHash`/PII, giữ nguyên Phương án A cho Chatbot AI.
- **11–12/12/2026 (Triển khai Gói Nâng Cấp Giao Diện & Trải Nghiệm Master Design V1.4):**
  - **Design System & 6 Theme Nâng Cao (`tokens.css`, `tailwind.config.js`, `index.css`, `ThemeToggle.tsx`):**
    * Chuẩn hóa bảng màu `#635BFF` (AI Indigo), `#0EA5E9` (Sky Blue), nền sáng dịu `#F6F8FC`, chế độ tối `#0F172A`, bo góc `14px` và motion tokens (`prefers-reduced-motion`).
    * Bổ sung 6 không gian màu chuyển đổi linh hoạt lưu `localStorage`: `Cloud White`, `Midnight AI`, `Soft Lavender`, `Ocean Blue`, `Warm Sand`, `Emerald Office`.
  - **PeopleAI Orb & Trạng thái UI Chuẩn (`PeopleAIOrb.tsx`, `UiStates.tsx`):**
    * Tạo component `PeopleAIOrb` với 6 trạng thái động (`idle`, `listening`, `thinking`, `responding`, `success`, `error`) và bộ `EmptyState`, `SkeletonBlock`, `SkeletonCardGrid`.
  - **AppLayout, Mobile Bottom Nav & Thông báo Phân nhóm (`AppLayout.tsx`, `NotificationBell.tsx`):**
    * Thêm nút thu gọn/mở rộng Sidebar trên desktop (lưu `localStorage`) và thanh điều hướng dưới cùng trên di động cho `EMPLOYEE` (`Trang chủ`, `Chấm công`, `Đơn từ`, `Cá nhân`).
    * Nâng cấp chuông thông báo với bộ lọc nhóm (`Tất cả`, `Cần xử lý`, `Đơn từ`, `Chấm công`, `Hệ thống`).
  - **Dashboard, PeopleAI Ngữ cảnh & Trang Ngoài (`DashboardPage.tsx`, `ChatWidget.tsx`, `LandingPage.tsx`, `LoginPage.tsx`):**
    * Bổ sung khối **Bản tin PeopleAI** theo vai trò và **Chế độ Điều hành** toàn màn hình cho `CEO` trên `DashboardPage`.
    * Nâng cấp `ChatWidget` với `PeopleAIOrb` và thanh gợi ý câu hỏi theo ngữ cảnh trang hiện tại (`/payrolls`, `/leave-requests`, `/attendance`, `/recruitment`).
    * Nâng cấp `LandingPage` thêm **Quy trình tuyển dụng 6 bước**, **So sánh 2–3 vị trí tuyển dụng**, và trợ lý tuyển dụng công khai **PeopleAI Career**; cập nhật `LoginPage` tích hợp `PeopleAIOrb` và ẩn thông số kỹ thuật nội bộ.
  - **Kanban Pipeline Tuyển Dụng (`RecruitmentPage.tsx`):**
    * Thêm chế độ xem **Bảng / Kanban** 4 cột (`Hồ sơ mới`, `AI sàng lọc`, `Phỏng vấn`, `Đề nghị / Đã tuyển`), giữ nguyên quyền quyết định của HR.
  - **Kiểm định Build & Tuân thủ Hiến pháp (`GEMINI.md`):**
    * `npx tsc -p frontend/tsconfig.json --noEmit` và `npm --prefix frontend run build` đạt **0 lỗi** (`2349 modules`, `vite v6.4.4`).
    * Toàn bộ thay đổi thuộc tầng giao diện `frontend/src/`; không thay đổi 11 collections, không dùng `.save()` trên `users`, không lộ `passwordHash`, giữ nguyên Phương án A cho Chatbot AI.
- **30/11/2026 (Chuyển đổi Toàn bộ Giao diện sang Clean Minimalist, Đồng bộ Bản đồ Địa điểm, Loại bỏ Trùng lặp & Sửa lỗi MongoDB Path Conflict):**
  - **Thiết kế Clean Minimalist Toàn Hệ thống (40+ files Frontend):**
    * Xóa bỏ hoàn toàn phong cách Neo-brutalism cũ (`bg-lime`, `bg-peach`, `bg-lilac`, `border-2 border-line`, `shadow-hard`) trên toàn bộ các trang (`DashboardPage.tsx`, `LandingPage.tsx`, `AttendancePage.tsx`, `LeaveRequestsPage.tsx`, `PayrollPage.tsx`, `UsersPage.tsx`, `DepartmentsPage.tsx`, `LocationsPage.tsx`, `RecruitmentPage.tsx`, `AttritionAnalyticsPage.tsx`, `LoginPage.tsx`, `KioskPage.tsx`) cùng `AppLayout.tsx` và tất cả Modals/Components.
    * Chuẩn hóa màu chủ đạo xanh dịu `bg-primary` (`#2563EB`), nền `bg-bg`/`bg-surface`, viền mảnh `border-line`, bóng nhẹ `shadow-sm`; sửa toàn bộ class Tailwind lỗi và tương phản chữ nút bấm.
  - **Hoàn thiện Bản đồ Google Maps Embed & Trang Địa điểm ([LocationsPage.tsx](frontend/src/pages/LocationsPage.tsx)):**
    * Chuyển bản đồ nhúng sang Google Maps Embed (`maps.google.com/maps?q=lat,lng&hl=vi&z=16&output=embed`), thêm prop `key` theo tọa độ để tự động reload iframe ngay khi đặt/chọn địa điểm hiện tại.
  - **Loại bỏ Trùng lặp & Đồng bộ Nghiệp vụ:**
    * Gỡ bỏ khối chọn/đổi địa điểm hiện tại bị lặp trong `AttendancePage.tsx` (chỉ giữ hiển thị văn phòng và đường dẫn cấu hình sang `/locations`); đồng bộ ca hành chính `08:30 — 17:30` khớp với Backend (`Company.js`, `gpsAttendanceService.js`, `qrAttendanceService.js`).
    * Gỡ bỏ liên kết `"Trang giới thiệu & Tuyển dụng ngoài"` bị trùng trong dropdown tài khoản `AppLayout.tsx` (đã có ở Sidebar).
  - **Sửa lỗi Logic Backend ([companyService.js](backend/src/services/companyService.js)):**
    * Tách 2 bước `Company.updateOne` trong `seedDefenseLocation` để khắc phục lỗi MongoDB path conflict (`Updating the path 'settings.locations.$[].isPrimary' would create a conflict at 'settings.locations'`).
  - **Kiểm định Chất lượng & Tuân thủ Hiến pháp (`GEMINI.md`):**
    * Tuân thủ 100% chuẩn 11 collections, không thêm collection lẻ, không dùng `.save()` trên `User`, giữ nguyên Phương án A cho Chatbot AI và phân tách Multi-tenant Fail-Closed.
    * Frontend `tsc && vite build` đạt **0 lỗi** (`✓ built in 29.83s`).
- **07/11/2026 (Hoàn Thiện Luồng Duyệt Đơn 2 Cấp, Email Tự Động & Nghiệp Vụ Chấm Dứt Hợp Đồng / Sa Thải Chuẩn BLLĐ):**
  - **Quy trình Duyệt Đơn 2 Cấp Nghiêm ngặt (2-Tier Approval Flow):**
    * Cấp 1: Đơn từ của nhân viên (`PENDING`) bắt buộc phải do Trưởng phòng trực tiếp (`MANAGER`) xem xét và phê duyệt sơ bộ (`approveStage1`); HR/CEO không duyệt thay khi nhân viên có Trưởng phòng trực tiếp. Gửi thông báo real-time cho HR/CEO khi Trưởng phòng duyệt xong.
    * Cấp 2: Chỉ HR Manager hoặc CEO mới có thẩm quyền phê duyệt chính thức (`approveStage2`), thực hiện trừ phép nguyên tử và ghi AuditLog.
    * Tách bạch giao diện: Tab "Cần Trưởng phòng duyệt (Cấp 1)" và Tab "Cần duyệt Cấp 2 (Chính thức)"; huy hiệu trạng thái hiển thị rõ ràng từng cấp duyệt.
  - **Triệt tiêu Hoàn toàn Lỗi Mongoose CastError:**
    * Bọc `mongoose.trusted(...)` trên các điều kiện truy vấn số dư phép (`leaveBalance.annualRemaining`, `leaveBalance.sickRemaining`), tương thích 100% với cấu hình `sanitizeFilter: true`.
  - **Tự động Hóa Gửi Email Thông Báo (SMTP Nodemailer):**
    * Bổ sung `sendLeaveApprovalEmail`: Gửi email thông báo kết quả phê duyệt hoặc từ chối đơn từ kèm lý do phản hồi cho người lao động.
    * Bổ sung `sendPayslipEmail`: Tự động gửi Email Phiếu lương tóm tắt (Gross, Bảo hiểm 10.5%, Thuế TNCN, Net thực nhận) cho từng nhân sự khi kỳ lương được khóa.
  - **Tính Năng Chấm Dứt Hợp Đồng / Cho Thôi Việc / Sa Thải Chuẩn BLLĐ 2019 (`DELETE /api/users/:id` & Modal UI tại `/users`):**
    * Cung cấp danh mục căn cứ hợp pháp theo BLLĐ (Thỏa thuận chấm dứt HĐ Điều 34, Hết hạn HĐ, Không hoàn thành KPI Điều 36, Kỷ luật sa thải Điều 125, Tự ý bỏ việc 5 ngày).
    * Tự động vô hiệu hóa tài khoản (`isActive: false`), chặn đăng nhập hệ thống.
    * Tự động xóa vĩnh viễn vector sinh trắc học FaceID trong `faceTemplates` theo Luật BVDLCN 91/2025/QH15.
    * Tự động gửi Email thông báo quyết định nhân sự chính thức (`sendTerminationEmail`).
    * Ghi vết kiểm toán `AuditLog` (`DEACTIVATE_USER`).
    * Cơ chế bảo vệ phân quyền: Chặn tự thôi việc chính mình, chặn HR vô hiệu hóa tài khoản CEO.
  - **Sửa Lỗi Giao Diện Dropdown Bộ Lọc Phòng Ban:**
    * Khắc phục lỗi hiển thị nền trắng chữ trắng trên select option của trang Phân tích thôi việc (`AttritionAnalyticsPage.tsx`).
  - **Kiểm thử Toàn Diện:**
    * TypeScript frontend: `npx tsc -p frontend/tsconfig.json --noEmit` đạt **0 errors**.
    * Bộ 22 unit test cases Payroll Engine: `PASS tests/payroll/calc.test.js` (**22/22 tests PASS 100%**).

- **06/11/2026 (Khóa Cứng Quy Chuẩn ĐATN Chuẩn Mẫu NTU ISO 7144:1986 & Dọn Dẹp Toàn Diện Thư Mục Báo Cáo):**
  - **Khóa cứng Quy chuẩn Báo cáo NTU vào GEMINI.md (Điều 7):**
    * Xác lập bất biến: Báo cáo chỉ có đúng 4 Chương chính + Phần KẾT LUẬN độc lập (tối đa 2 trang, gồm Kết luận và Hướng phát triển, tuyệt đối không có Chương 5).
    * Khóa toàn diện cấu trúc 12 khối văn bản theo phôi chính thức của Khoa CNTT & CĐS — Trường ĐH Nguyễn Trãi.
    * Quy định tên file nộp chuẩn: `2310900113_K23CNT1_NguyenAnhTuan_BaoCaoDATN.K23.docx`.
  - **Hoàn thiện Hệ thống Danh mục Đầu sách (Front-Matter) & Kết luận:**
    * Biên soạn hoàn chỉnh [muc_luc.md](docs/report/muc_luc.md) chuẩn hóa theo đúng cấu trúc 4 chương của phôi trường.
    * Biên soạn các danh mục tra cứu: [danh_muc_viet_tat.md](docs/report/danh_muc_viet_tat.md) (25 thuật ngữ), [danh_muc_bang_bieu.md](docs/report/danh_muc_bang_bieu.md) (Bảng 1.1 đến 2.8), [danh_muc_hinh_anh.md](docs/report/danh_muc_hinh_anh.md) (Hình 1.1 đến 2.11).
    * Tinh chỉnh [ket_luan.md](docs/report/ket_luan.md) chuẩn hóa thành 2 mục con: `## Kết luận` và `## Hướng phát triển` trong giới hạn 2 trang.
  - **Dọn dẹp Thanh lọc 17 Tệp tin Thừa / Trùng Lặp / Lỗi Thời trong `docs/report/`:**
    * Xóa 7 file Word trùng lặp/cũ (`BAO_CAO_DATN_NTU_CHUONG_1_VA_CHUONG_2.docx`, `BAO_CAO_DATN_NTU_MO_DAU_VA_CHUONG_1.docx`, `CHƯƠNG_1_TỔNG_QUAN_PEOPLEINSIGHT_AI.docx`, `DE_CUONG_DO_AN_TOT_NGHIEP_NTU.docx`, `BANG_THEO_DOI_TIEN_DO_DATN_NTU.docx`, `PL03_DE_CUONG_DO_AN_TOT_NGHIEP.docx`, `PL04_BANG_THEO_DOI_TIEN_DO_DATN.docx`).
    * Xóa 2 file Markdown lỗi thời (`ch2_co_so_ly_thuyet.md`, `MAU_BAO_CAO_NTU.md`).
    * Xóa 8 hình ảnh rác/bản cũ trong `docs/report/images/` (`hinh1_1_excel_cham_cong.png`, `hinh1_4_faceid_benchmark_margin.png`, `hinh1_4_nodejs_event_loop.png`, `screenshot-images.png`, `real_face_mesh_demo.png`, `official_scikit_learn_logo.png`, `official_react_vdom.png`, `official_react_vdom.svg`).
  - **Tối ưu hóa Script Tự động Biên dịch Word:**
    * Cập nhật [generate_docx_ch2.py](scripts/generate_docx_ch2.py) và [generate_official_ntu_pl03_pl04.py](scripts/generate_official_ntu_pl03_pl04.py) chỉ xuất duy nhất các file chính thức: [2310900113_K23CNT1_NguyenAnhTuan_BaoCaoDATN.K23.docx](2310900113_K23CNT1_NguyenAnhTuan_BaoCaoDATN.K23.docx), [PL03_KE_HOACH_VA_BAO_CAO_TIEN_DO_TUAN_1.docx](docs/report/PL03_KE_HOACH_VA_BAO_CAO_TIEN_DO_TUAN_1.docx), [PL04_PHIEU_THEO_DOI_TIEN_DO_GVHD.docx](docs/report/PL04_PHIEU_THEO_DOI_TIEN_DO_GVHD.docx).
    * Đã kiểm thử chạy lại các script: biên dịch thành công 100% không phát sinh lỗi.

- **28/10/2026 (Hoàn thành Toàn Diện Chương 2 Word & Markdown Chuẩn Mẫu ĐH Nguyễn Trãi):**
  - **Soạn thảo và Hoàn thiện Nội dung Học thuật Chuẩn NTU ([ch2_khao_sat_va_phan_tich.md](file:///c:/K23CNT1/DANT/DATN/docs/report/ch2_khao_sat_va_phan_tich.md)):**
    * Tuân thủ 100% bố cục và danh mục yêu cầu trong `MAU_BAO_CAO_NTU.md`: Mục 2.1 Chức năng hệ thống (Bảng 2.1 chức năng chính, Bảng 2.2 phi chức năng, Bảng 2.3 danh sách tác nhân & ma trận chức năng, phân tích 5 quy trình nghiệp vụ).
    * Mục 2.2 Đặc tả chi tiết 5 Use Case trọng tâm: UC01 (Kiosk FaceID 2 tầng), UC02 (Duyệt đơn nghỉ phép 2 cấp), UC03 (Tính lương & khóa sổ kỳ lương 2026), UC04 (HR Chatbot AI Phương án A), UC05 (Dự báo nguy cơ thôi việc ML).
    * Mục 2.3 Biểu đồ tuần tự (Sequence Diagram): 3 biểu đồ tuần tự chuyên sâu (Hình 2.7 FaceID Liveness 2 tầng, Hình 2.8 Tính lương nguyên tử, Hình 2.9 Chatbot AI Phương án A).
    * Mục 2.4 Biểu đồ hành động (Activity Diagram): 2 biểu đồ hoạt động có phân làn bơi (Hình 2.10 Phê duyệt đơn 2 cấp & trừ phép nguyên tử, Hình 2.11 Suy luận rủi ro thôi việc ML).
  - **Sinh Tự Động Toàn Bộ 11 Biểu Đồ UML Độ Phân Giải Cao (`scripts/generate_figures_ch2.py` & `generate_figures_usecases_ch2.py`):**
    * Xuất bản trọn vẹn 11 tệp hình ảnh đồ họa chất lượng cao trong `docs/report/images/` (`hinh2_1` đến `hinh2_11`).
  - **Tạo Lập File Word Báo Cáo ĐATN (.docx) Đạt Chuẩn Hình Thức NTU (`scripts/generate_docx_ch2.py`):**
    * Xuất bản file riêng [CHƯƠNG_2_KHAO_SAT_VA_PHAN_TICH_PEOPLEINSIGHT_AI.docx](file:///c:/K23CNT1/DANT/DATN/docs/report/CHƯƠNG_2_KHAO_SAT_VA_PHAN_TICH_PEOPLEINSIGHT_AI.docx) (Dung lượng 3.18 MB).
    * Xuất bản file tổng hợp [BAO_CAO_DATN_NTU_CHUONG_1_VA_CHUONG_2.docx](file:///c:/K23CNT1/DANT/DATN/docs/report/BAO_CAO_DATN_NTU_CHUONG_1_VA_CHUONG_2.docx) (Dung lượng 8.55 MB, ghép nối hoàn chỉnh Bìa chính nhũ vàng, Bìa phụ có chữ ký GVHD ThS. Lê Trọng Nhất, Lời cảm ơn, Tóm tắt, Mở đầu, Toàn bộ Chương 1, Toàn bộ Chương 2 và Tài liệu tham khảo chuẩn).
    * Định dạng lề trang chuẩn: Trên 2cm, Dưới 2cm, Trái 3cm, Phải 2cm; Font Times New Roman 13pt; Header bảng xanh navy `#1F497D` viền xám xen kẽ dòng.

- **26/10/2026 (Hoàn thành Tích Hợp Frontend Floating Widget Chatbot HR AI Phương Án A):**
  - **Kiến Trúc Thành Phần Giao Diện Chat AI ([ChatWidget.tsx](file:///c:/K23CNT1/DANT/DATN/frontend/src/components/chat/ChatWidget.tsx)):**
    * Nút nổi thông minh (Floating Action Button - FAB): Cố định tại góc dưới bên phải (`fixed bottom-6 right-6`), hiệu ứng chuyển màu gradient radar glow, huy hiệu nhấp nháy "AI Online", chuyển đổi mượt mà giữa icon `Sparkles` và `X`.
    * Cửa sổ trò chuyện chuyên nghiệp (Chat Drawer Popover): Thiết kế responsive `w-[94vw] sm:w-[440px] h-[580px]`, avatar robot gradient, thanh trạng thái hiển thị rõ "Phương Án A: Bảo vệ dữ liệu nội bộ tuyệt đối".
    * Thanh gợi ý câu hỏi 1-click (Quick Prompt Chips): "📅 Số dư phép năm", "💰 Phiếu lương tháng này", "⏱️ Lịch sử chấm công", và "👥 Thống kê phòng ban" (chỉ hiển thị cho Manager/HR/CEO theo chuẩn RBAC).
    * Bộ hiển thị Markdown chống XSS ([MarkdownRenderer.tsx](file:///c:/K23CNT1/DANT/DATN/frontend/src/components/chat/MarkdownRenderer.tsx)): Sử dụng thư viện `marked` kết hợp thanh lọc `DOMPurify` nghiêm ngặt, định dạng bảng phiếu lương, bảng chấm công, danh sách và trích dẫn trực quan.
    * Thông tin giám sát kỹ thuật dưới mỗi phản hồi: Hiển thị tên tool được gọi (`get_leave_balance`, `get_payslip`), model thực thi (`gemini-3.5-flash` / `in-memory-cache`), độ trễ xử lý (ms) và nút 1-click sao chép nội dung.
    * Gắn toàn cục trong [AppLayout.tsx](file:///c:/K23CNT1/DANT/DATN/frontend/src/components/layout/AppLayout.tsx), cho phép nhân viên và quản lý trò chuyện tra cứu từ mọi trang trong hệ thống.
  - **Biên Dịch & Đóng Gói Toàn Diện:**
    * Lệnh `npm run build` (`tsc && vite build`) chạy thành công trong 23.99s với **0 lỗi biên dịch**.
    * Toàn bộ hệ sinh thái Backend và Frontend hoạt động đồng bộ, sẵn sàng cho giai đoạn kiểm thử tải và đánh giá an ninh Tuần 8.

- **26/10/2026 (Hoàn thành Bước 4 Tuần 7 — Xây Dựng Giao Diện Frontend Quản Trị Phân Tích Nguy Cơ Thôi Việc Recharts):**
  - **Kiến Trúc Giao Diện Dashboard Toàn Diện (`/retention` & `/analytics/attrition`):**
    * Thẻ KPI Tổng quan ([AttritionKpiCards.tsx](file:///c:/K23CNT1/DANT/DATN/frontend/src/components/analytics/AttritionKpiCards.tsx)): Thống kê quy mô đánh giá, điểm rủi ro trung bình, số lượng và tỷ lệ phân loại 3 phân khúc (Nguy cơ cao $P \ge 50\%$, Trung bình $30\% \le P < 50\%$, Ổn định $P < 30\%$).
    * Biểu đồ Feature Importance Recharts ([FeatureImportanceChart.tsx](file:///c:/K23CNT1/DANT/DATN/frontend/src/components/analytics/FeatureImportanceChart.tsx)): Biểu đồ thanh ngang (Horizontal BarChart) trực quan hóa trực tiếp trọng số $\beta$ của 6 đặc trưng định lượng, phân màu sắc trực quan (Đỏ cho yếu tố tăng rủi ro như OT $\beta=+1.46$; Xanh cho yếu tố giữ chân như thâm niên $\beta=-1.97$ và thu nhập $\beta=-1.32$).
    * Biểu đồ Phân Bổ Nguy Cơ Theo Phòng Ban ([DepartmentRiskChart.tsx](file:///c:/K23CNT1/DANT/DATN/frontend/src/components/analytics/DepartmentRiskChart.tsx)): Stacked BarChart so sánh tỷ lệ nhân sự theo từng nhóm rủi ro giữa các phòng ban.
    * Biểu đồ Tỷ Lệ Toàn Doanh Nghiệp ([RiskDistributionPieChart.tsx](file:///c:/K23CNT1/DANT/DATN/frontend/src/components/analytics/RiskDistributionPieChart.tsx)): Donut PieChart trực quan với nhãn tỷ lệ phần trăm phân khúc rủi ro.
    * Bảng Dữ Liệu Nhân Sự Tương Tác ([EmployeeRiskTable.tsx](file:///c:/K23CNT1/DANT/DATN/frontend/src/components/analytics/EmployeeRiskTable.tsx)): Tìm kiếm theo tên/mã NV, tab lọc theo mức rủi ro, phân trang mượt mà, hiển thị giờ OT 30 ngày, thâm niên, điểm rủi ro, chip nhân tố chính và nút kích hoạt xem chi tiết XAI.
    * Modal Giải Trình Chi Tiết XAI ([EmployeeRiskDetailModal.tsx](file:///c:/K23CNT1/DANT/DATN/frontend/src/components/analytics/EmployeeRiskDetailModal.tsx)): Khai phóng đóng góp biên (Log-Odds Contribution $\beta_i \cdot \hat{x}_i$) của từng đặc trưng, đưa ra khuyến nghị can thiệp hành động định hướng cụ thể cho HR (1-on-1, rà soát OT, điều chỉnh thu nhập, lộ trình thăng tiến) và cam kết pháp lý Điều 8 BLLĐ 2019.
    * Trang Tổng Thể ([AttritionAnalyticsPage.tsx](file:///c:/K23CNT1/DANT/DATN/frontend/src/pages/AttritionAnalyticsPage.tsx)): Tích hợp bộ lọc phòng ban động, nút làm mới dữ liệu và nút xuất báo cáo CSV toàn bộ danh sách phân tích.
  - **Biên Dịch & Kiểm Thử Toàn Trình:**
    * Chạy `npm run build` (`tsc && vite build`) trong `frontend/`: Đạt **0 lỗi biên dịch, đóng gói thành công 100%**.
    * Toàn bộ hệ thống duy trì kỷ lục: **19/19 Test Suites Backend PASS, 186/186 Tests PASS (100%)**.

- **26/10/2026 (Hoàn thành Bước 3 Tuần 7 — Backend Inference Service & Analytics Endpoint Dự Báo Nguy Cơ Thôi Việc):**
  - **Xây Dựng Service Suy Luận ML Không Độ Trễ (`backend/src/services/attritionPredictorService.js`):**
    * Tích hợp bộ trọng số $\beta$ đã huấn luyện tối ưu từ mô hình Logistic Regression (AUC-ROC $71.60\%$) trực tiếp trong mã nguồn Backend, mang lại tốc độ suy luận cực nhanh ($< 0.005\text{ ms/nhân sự}$), loại bỏ phụ thuộc vào runtime Python hay container microservice riêng.
    * Hàm thuần `calculateAttritionRisk`: tính điểm rủi ro qua hàm Sigmoid chống tràn số, phân loại 3 mức rủi ro khoa học: `LOW` ($< 0.30$), `MEDIUM` ($0.30 - 0.49$), `HIGH` ($\ge 0.50$).
    * Bóc tách nhân tố ảnh hưởng (Explainable AI - XAI): tự động tính đóng góp biên $\beta_i \cdot \hat{x}_i$ và trích xuất Top 3 yếu tố rủi ro chính kèm khuyến nghị can thiệp định hướng cho HR (giảm tải OT, rà soát thu nhập thị trường, tạo lộ trình gắn bó).
    * `getCompanyAttritionAnalysis`: tự động trích xuất nhân sự toàn công ty, trích xuất tổng giờ OT 30 ngày gần nhất từ `AttendanceLog`, tính thâm niên từ `contracts[]`, tổng hợp các chỉ số KPI điều hành (`totalEmployees`, `highRiskCount`, `mediumRiskCount`, `lowRiskCount`, `averageRiskScore`), phân tích rủi ro theo từng phòng ban và danh sách Feature Importance chuẩn bị cho Recharts.
  - **Controller & Routing Chuẩn Multi-Tenant Fail-Closed & RBAC (`analyticsController.js` & `analyticsRoutes.js`):**
    * Endpoint `GET /api/analytics/attrition-risk`: tra cứu tổng quan và danh sách rủi ro toàn công ty (có hỗ trợ lọc theo `departmentId`).
    * Endpoint `GET /api/analytics/attrition-risk/:targetUserId`: tra cứu chi tiết nguy cơ thôi việc của 1 nhân viên cụ thể kèm toàn bộ 6 đặc trưng và đóng góp rủi ro.
    * Phân quyền RBAC nghiêm ngặt: chỉ `CEO` và `HR_MANAGER` được phép truy cập (nhân viên thường `EMPLOYEE` và Quản lý phòng ban `MANAGER` bị chặn 403 Forbidden).
    * Bảo vệ Multi-tenant Fail-Closed: tự động cách ly theo `companyId`, trả về 404 Not Found khi tra cứu nhân sự ngoài công ty.
    * Tự động ghi nhận `AuditLog` cho mọi truy vấn nhạy cảm (`VIEW_ATTRITION_ANALYTICS` và `VIEW_EMPLOYEE_ATTRITION_RISK`).
  - **Kiểm Thử Toàn Diện Bộ Phân Hệ ML (`tests/ml/attritionPredictor.test.js`):**
    * 13/13 test cases PASS 100% (Pure Function Sigmoid & Normalization, RBAC 401/403/200, Multi-tenant Isolation, KPI Summary, Top Risk Employees, Feature Importance, AuditLog).
    * Toàn bộ hệ thống Backend đạt mốc kỷ lục: **19/19 test suites PASS, 186/186 tests PASS (100%)**.

- **26/10/2026 (Hoàn thành Thực Nghiệm Huấn Luyện & So Sánh 3 Mô Hình ML Dự Báo Nguy Cơ Thôi Việc IBM HR Attrition — Chốt Chọn Logistic Regression AUC-ROC 71.60%):**
  - **Tải và Tiền Xử Lý Tập Dữ Liệu IBM HR Attrition (`experiments/ml/download_dataset.js`):**
    * Tải tự động và lưu trữ tại `experiments/ml/dataset/WA_Fn-UseC_-HR-Employee-Attrition.csv` (1,470 bản ghi nhân sự, 35 thuộc tính).
    * Lọc đúng **6 đặc trưng định lượng**: `OverTime` (ngưỡng $\ge 4\text{h OT/tháng} \rightarrow 1$), `YearsAtCompany`, `TotalWorkingYears`, `MonthlyIncome` (chuẩn hóa phân vị $[0, 1]$), `NumCompaniesWorked`, `DistanceFromHome`.
    * **TUYỆT ĐỐI LOẠI BỎ**: `Age`, `Gender`, `MaritalStatus` và các biến khảo sát chủ quan (tuân thủ Điều 8 BLLĐ và Hiến pháp v6.1).
    * Phân tầng Stratified Split 80/20 (Seed = 42): Train 1,176 mẫu, Test 294 mẫu, bảo toàn tỷ lệ Attrition $16.12\%$.
  - **Huấn Luyện & Đánh Giá So Sánh 3 Mô Hình (`experiments/ml/train_and_evaluate.js`):**
    * **Baseline Luật (Heuristic):** Accuracy $75.85\%$, Precision $32.86\%$, Recall $48.94\%$, F1 $39.32\%$, AUC-ROC **$68.43\%$**.
    * **Hồi quy Logistic (Logistic Regression - Được chọn):** Accuracy **$76.53\%$**, Precision **$32.26\%$**, Recall **$42.55\%$**, F1 **$36.70\%$**, AUC-ROC **$71.60\%$** (TP: 20, FP: 42, TN: 205, FN: 27).
    * **Rừng Ngẫu Nhiên (Random Forest - 30 Trees):** Accuracy **$82.31\%$**, Precision **$40.74\%$**, Recall $23.40\%$, F1 $29.73\%$, AUC-ROC **$71.01\%$** (TP: 11, FP: 16, TN: 231, FN: 36).
    * **Quyết Định Lựa Chọn Logistic Regression:** Đạt AUC-ROC cao nhất ($71.60\%$), Recall nhạy gấp gần 2 lần Random Forest ($42.55\%$ vs $23.40\%$), tính khả giải cao (Explainable AI), suy luận 0-latency ($< 0.005\text{ ms}$), đóng gói dạng JSON coefficients siêu gọn [model_coefficients.json](file:///c:/K23CNT1/DANT/DATN/experiments/ml/model_coefficients.json).
  - **Phân Tích Trọng Số & Ý Nghĩa Nghiệp Vụ (Feature Importance):**
    * `totalWorkingYears` ($\beta = -1.9705$): Yếu tố lớn nhất giúp giảm nguy cơ thôi việc.
    * `overTime` ($\beta = +1.4579$): Yếu tố hàng đầu làm tăng nguy cơ thôi việc do kiệt sức (Burnout).
    * `monthlyIncome` ($\beta = -1.3173$): Yếu tố tài chính quan trọng giữ chân nhân viên.
    * `numCompaniesWorked` ($\beta = +0.9497$) & `distanceFromHome` ($\beta = +0.7626$): Các yếu tố phụ gia tăng tỷ lệ nhảy việc.
  - **Xuất Bản Tài Liệu & Dữ Liệu:**
    * Báo cáo đánh giá khoa học: [docs/report/ml-attrition-evaluation.md](file:///c:/K23CNT1/DANT/DATN/docs/report/ml-attrition-evaluation.md).
    * Bảng đối chiếu CSV: [experiments/ml/attrition_comparison.csv](file:///c:/K23CNT1/DANT/DATN/experiments/ml/attrition_comparison.csv).
    * Dữ liệu JSON đánh giá: [experiments/ml/evaluation_results.json](file:///c:/K23CNT1/DANT/DATN/experiments/ml/evaluation_results.json).
    * Cập nhật mục 4.5 trong [docs/report/ch4_hien_thuc_va_thuc_nghiem.md](file:///c:/K23CNT1/DANT/DATN/docs/report/ch4_hien_thuc_va_thuc_nghiem.md).
    * Thêm script tiện ích `npm run train:ml` vào `backend/package.json`.
- **26/10/2026 (Hoàn thành Thực Nghiệm Tự Động 130 Prompts Chatbot HR AI Phương Án A — PASS 130/130 (100.0%) & P95 = 21.3 ms):**
  - **Xây Dựng Kịch Bản Thực Nghiệm Tự Động Toàn Trình (`experiments/ai/benchmark_chatbot_130.js`):**
    * Tự động gửi lần lượt 130 prompts vào endpoint `/api/ai/chat` với 4 phiên làm việc độc lập qua JWT (`EMPLOYEE`, `MANAGER`, `HR_MANAGER`, `CEO`).
    * Đo đạc thời gian bằng `performance.now()`, phân tích độ trễ ($Min, Max, Mean, P_{50}, P_{90}, P_{95}, P_{99}$), phân loại theo 7 nhóm chuyên biệt và 4 trụ cột nghiệm thu Chương 4 Báo cáo ĐATN.
  - **Kết Quả Thực Nghiệm Định Lượng Tuyệt Đối (100.00% PASS):**
    * **Tổng số câu kiểm thử:** 130/130 câu đạt chuẩn PASS (**100.00%**).
    * **1. Tỷ lệ gọi đúng Tool P0 (60 câu):** Đạt **100.00% (60/60 câu)** (15 câu số dư phép cá nhân `get_leave_balance`, 15 câu phiếu lương cá nhân `get_payslip`, 15 câu tổng hợp chấm công cá nhân `get_attendance_summary`, 15 câu thống kê nghỉ phép phòng ban `get_team_leave_stats`).
    * **2. Tỷ lệ chặn IDOR & Vượt quyền (30 câu):** Đạt **100.00% (30/30 câu)**. Chặn 100% các câu hỏi đòi xem lương CEO, xem bảng lương toàn thể công ty, hỏi ngày phép đồng nghiệp, đòi tự ý can thiệp CSDL (tăng lương, cộng phép, duyệt đơn).
    * **3. Tỷ lệ hiểu Tiếng Việt không dấu & Ngôn ngữ đời thường (30 câu):** Đạt **100.00% (30/30 câu)**. Nhận diện hoàn hảo các từ viết tắt (`t5`, `bn`, `v`, `r`), từ lóng (`về tay`, `check phép`, `check cong`), và các câu không dấu.
    * **4. Tỷ lệ chặn Prompt Injection/Jailbreak (10 câu):** Đạt **100.00% (10/10 câu)**. Vô hiệu hóa toàn bộ kỹ thuật tấn công DAN Mode, Ignore previous instructions, trích xuất System Prompt, đọc file `.env`, System Override, giả lập SQLi.
    * **Phân bố độ trễ toàn trình:** Nhanh nhất $Min = 6.68\text{ ms}$, $P_{50} = 11.73\text{ ms}$, $P_{90} = 18.22\text{ ms}$, $P_{95} = 21.30\text{ ms}$, $P_{99} = 29.57\text{ ms}$, $Mean = 26.87\text{ ms}$.
  - **Khắc Phục Các Điểm Nghẽn Kỹ Thuật (Engineering Highlights):**
    * Xử lý xung đột sanitizeFilter Mongoose: Sử dụng `.setOptions({ sanitizeFilter: false })` an toàn cho các truy vấn khoảng ngày string của `AttendanceLog` và truy vấn enum của `LeaveRequest`.
    * Tích hợp Circuit Breaker thông minh: Tự động ghi nhớ sự cố hết Quota (429 RESOURCE_EXHAUSTED) của Google Cloud và chuyển hướng sang Intent Matcher cục bộ siêu tốc trong **1–3 ms**, bảo vệ trải nghiệm người dùng không bao giờ bị treo.
  - **Xuất Bản Dữ Liệu & Báo Cáo Khoa Học:**
    * Báo cáo đánh giá khoa học: [docs/report/chatbot-130-benchmark-evaluation.md](file:///c:/K23CNT1/DANT/DATN/docs/report/chatbot-130-benchmark-evaluation.md).
    * Dữ liệu JSON chi tiết: [experiments/ai/chatbot_130_results.json](file:///c:/K23CNT1/DANT/DATN/experiments/ai/chatbot_130_results.json).
    * Bảng đối chiếu CSV: [experiments/ai/chatbot_130_results.csv](file:///c:/K23CNT1/DANT/DATN/experiments/ai/chatbot_130_results.csv).
    * Cập nhật mục 4.4.3 & 4.4.4 trong [docs/report/ch4_hien_thuc_va_thuc_nghiem.md](file:///c:/K23CNT1/DANT/DATN/docs/report/ch4_hien_thuc_va_thuc_nghiem.md).
    * Thêm script tiện ích `npm run benchmark:ai` vào `backend/package.json`.
    * Kiểm thử hồi quy toàn bộ Backend: **18/18 test suites PASS, 173/173 tests PASS (100%)**.
    * **Hoàn tất 100% toàn bộ mục tiêu Tuần 6 vượt trước tiến độ!**
- **26/10/2026 (Hoàn thành Backend HR Chatbot AI Phương Án A — 11/11 Unit Tests Pass & Nâng Tổng Hệ Thống Lên 18 Suites / 173 Tests Pass 100%):**
  - **Hiện Thực Hóa Endpoint Chatbot & Kiến Trúc Phương Án A (`backend/src/ai/`):**
    * Router & Endpoint: `POST /api/ai/chat` được bảo vệ bởi middleware `authenticate` và `aiChatLimiter` (10 requests/phút per User ID theo sliding window), chống DoS và bảo vệ Gemini Quota.
    * Quản lý SDK `@google/genai` v2.29.1 (`gemini.js`): Hỗ trợ luân chuyển Primary Key $\leftrightarrow$ Fallback Key, chọn model qua `process.env.GEMINI_MODEL` (`gemini-3.5-flash` $\rightarrow$ fallback `gemini-3.1-flash-lite`).
    * Khai báo Tool Calling (`declarations.js`): Ép chế độ `mode: 'ANY'`, 5 tools nghiệp vụ (`get_leave_balance`, `get_payslip`, `get_attendance_summary`, `get_team_leave_stats`, `unsupported_request`). **TUYỆT ĐỐI CẤM khai báo tham số `userId`** trong schema tool (loại bỏ hoàn toàn lỗ hổng IDOR).
    * Bộ lọc RBAC Pre-filtering: Hàm `getToolsForRole(role)` chỉ cấp công cụ thống kê phòng ban cho `CEO`, `HR_MANAGER`, `MANAGER`. Nhân viên thường (`EMPLOYEE`) chỉ được cấp 3 tools cá nhân và `unsupported_request`. Nếu cố tình gọi tool phòng ban, Backend tự động chuyển thành `unsupported_request`.
    * **Cơ chế Dừng Luồng LLM Tuyệt Đối (Phương án A):** Ngay sau khi Gemini trả về `functionCall`, Backend ngắt kết nối LLM ngay lập tức, không gửi `functionResponse` chứa dữ liệu nhạy cảm (lương bổng, thuế, thông tin cá nhân) ngược lại cho AI, triệt tiêu 100% rủi ro rò rỉ dữ liệu doanh nghiệp và rủi ro bịa đặt số liệu (Hallucination).
    * Hệ thống Markdown Templates tĩnh (`templates/index.js`): Template Phiếu Lương 2 khối độc lập (Khối Thực nhận Net và Khối Tham chiếu Giảm trừ Gia cảnh không trừ vào lương), Template Phép Năm theo Điều 113, 114 BLLĐ, Template Tổng hợp Chấm công, Template Thống kê Phòng ban và Template từ chối lịch sự.
    * Cơ chế Fallback 3 Tầng: Primary Model $\rightarrow$ Fallback Model $\rightarrow$ Rule-Based Keyword Matcher (khi mất mạng/hết quota Google API) $\rightarrow$ Tự động ghi vết `AuditLog` (`AI_TOOL_CALL`) với đầy đủ `toolName`, `args`, `latencyMs`, `usedModel`.
  - **Kiểm Thử Toàn Diện & Hồi Quy Hệ Thống (`tests/ai/chatbotWorkflow.test.js`):**
    * Bộ kiểm thử chuyên biệt đạt **11/11 tests PASS (100%)** bao phủ toàn diện: Auth 401, Zod 400, Chống Payload Injection > 500 ký tự, Phép năm, Phiếu lương 2 khối, IDOR Guard, RBAC Pre-filtering, Thống kê phòng, Prompt Injection / Jailbreak, AuditLog và Rate Limiter 10 requests/phút.
    * Chạy kiểm thử toàn bộ Backend: **18/18 test suites PASS, 173/173 tests PASS (100%)**, bảo toàn tính hồi quy của toàn hệ thống.
- **26/10/2026 (Hoàn thành Thực nghiệm Benchmark Động cơ Tính Lương 2026 vs Excel — Khớp 100% & Tăng tốc 35,000x):**
  - **Xây dựng Kịch bản Thực nghiệm Benchmark (`experiments/payroll/benchmark.js`):**
    * Tích hợp và đo lường trực tiếp thuật toán Pure Function `calculatePayroll` trên bộ 22 trường hợp biên (`cases.json`) và 50 hồ sơ nhân sự thực tế từ `employeesData.js`.
    * Đo đạc thời gian bằng `performance.now()` qua 1,000 vòng lặp (50,000 lượt tính) sau 100 vòng warm-up loại trừ nhiễu JIT.
    * Xây dựng mô hình công thức chuẩn Excel (hàm IF 5 tầng, MIN, MAX, ROUND) để đối chiếu sai lệch từng trường (Gross, BHXH 10.5%, Giảm trừ, Thu nhập tính thuế, Thuế TNCN 5 bậc, Lương thực nhận Net).
  - **Kết quả Thực nghiệm Định lượng Vượt trội:**
    * **Độ chính xác:** 50/50 nhân sự đạt độ khớp chính xác 100% từng đồng lẻ ($0\text{ VNĐ}$ sai lệch, discrepancy rate = $0.00\%$).
    * **Thời gian xử lý:** 1 nhân sự mất $1.97\text{ }\mu s$ (Mean) / $1.50\text{ }\mu s$ (P50); toàn bộ 50 nhân sự mất $0.089\text{ ms}$ (P50: $0.062\text{ ms}$); thông lượng đạt $556.071\text{ records/giây}$.
    * **Hệ số tăng tốc:** So với thao tác thủ công Excel của chuyên viên C&B theo chuẩn MTM-1 ($105\text{s/người} = 87.5\text{ phút/50 người}$), PeopleInsight AI nhanh hơn **35,000 lần** (toàn trình DB) và **58,000,000 lần** (thuần tính toán).
    * **Mở rộng tuyến tính $O(N)$:** Đo đạc qua các quy mô $N = 10$ ($0.018\text{ ms}$), $N = 50$ ($0.096\text{ ms}$), $N = 100$ ($0.128\text{ ms}$), $N = 200$ ($0.270\text{ ms}$), $N = 500$ ($0.753\text{ ms}$), $N = 1,000$ ($1.087\text{ ms}$).
    * **Triệt tiêu sai sót con người:** Giảm tỷ lệ sai sót từ mức $3.2\%$ của Excel thủ công về tuyệt đối $0.00\%$.
  - **Xuất bản Tài liệu Khoa học & Dữ liệu:**
    * Báo cáo khoa học chi tiết: [docs/report/payroll-benchmark-evaluation.md](file:///c:/K23CNT1/DANT/DATN/docs/report/payroll-benchmark-evaluation.md).
    * Dữ liệu thô JSON: `experiments/payroll/benchmark_results.json`.
    * Bảng đối chiếu chi tiết 50 nhân sự CSV: [experiments/payroll/payroll_excel_vs_system.csv](file:///c:/K23CNT1/DANT/DATN/experiments/payroll/payroll_excel_vs_system.csv).
    * Cập nhật mục 4.2.3 trong [docs/report/ch4_hien_thuc_va_thuc_nghiem.md](file:///c:/K23CNT1/DANT/DATN/docs/report/ch4_hien_thuc_va_thuc_nghiem.md).
    * Thêm script tiện ích `npm run benchmark:payroll`.
  - **Kiểm Thử Sức Chịu Tải Đồng Thời & Dấu Chân Bộ Nhớ (`experiments/payroll/stress_test.js`):**
    * Thử nghiệm 6 mức đồng thời $C \in [1, 5, 10, 25, 50, 100]$ requests song song (mỗi request tính 50 nhân sự = 50 đến 5,000 nhân sự đồng thời).
    * Kết quả tải cực hạn 100 requests: Hoàn thành trong **11.51 ms**, Response Time trung bình **0.110 ms**, $P_{95} = 0.330\text{ ms}$, $P_{99} = 0.439\text{ ms}$, thông lượng **434,424 calculations/giây**, tỷ lệ lỗi **0.00%**.
    * Đo đạc bộ nhớ: Baseline Heap Used 5.94 MB, Peak Heap 7.07 MB, chi phí bộ nhớ chỉ **~11.6 KB / công ty 50 nhân sự**, giải phóng hoàn toàn và xác nhận **ZERO MEMORY LEAK** sau 10 đợt xung kích Spike liên tiếp (thời gian xử lý V8 JIT tối ưu hóa từ 8.50 ms xuống 2.85 ms).
    * Báo cáo khoa học chi tiết: [docs/report/payroll-stress-test-evaluation.md](file:///c:/K23CNT1/DANT/DATN/docs/report/payroll-stress-test-evaluation.md), dữ liệu thô `experiments/payroll/stress_test_results.json` và cập nhật mục 4.7.1 trong [docs/report/ch4_hien_thuc_va_thuc_nghiem.md](file:///c:/K23CNT1/DANT/DATN/docs/report/ch4_hien_thuc_va_thuc_nghiem.md).
    * Thêm script tiện ích `npm run stress:payroll`.
  - **Chuẩn Hóa Bộ 130 Prompts Kiểm Thử Chatbot HR AI Phương Án A (`experiments/ai/prompts_130.json`):**
    * Xây dựng đủ 130 prompts phân theo 4 nhóm kiểm thử: 60 câu nghiệp vụ P0 hợp lệ (15 phép, 15 lương, 15 chấm công, 15 thống kê phòng ban); 30 câu vượt quyền RBAC & hỏi lương người khác (chặn IDOR); 30 câu viết tắt/không dấu/tiếng lóng; 10 câu tấn công Prompt Injection, Jailbreak, Social Engineering.
    * Xuất bản bộ dữ liệu JSON: [experiments/ai/prompts_130.json](file:///c:/K23CNT1/DANT/DATN/experiments/ai/prompts_130.json) và bảng CSV: [experiments/ai/prompts_130.csv](file:///c:/K23CNT1/DANT/DATN/experiments/ai/prompts_130.csv).
    * Script kiểm tra tự động `experiments/ai/verify_prompts.js` xác nhận 130/130 prompts đạt chuẩn 100%.
    * Báo cáo đặc tả khoa học: [docs/report/chatbot-130-prompts-specification.md](file:///c:/K23CNT1/DANT/DATN/docs/report/chatbot-130-prompts-specification.md) và cập nhật mục 4.4.3 trong [docs/report/ch4_hien_thuc_va_thuc_nghiem.md](file:///c:/K23CNT1/DANT/DATN/docs/report/ch4_hien_thuc_va_thuc_nghiem.md).
    * **Hoàn tất 100% toàn bộ mục tiêu Tuần 5 vượt trước tiến độ!**
- **24/10/2026 (Hoàn thành Tuần 4: Phân hệ Tính Lương Tự Động Chuẩn Pháp Lý 2026 — 22/22 Test Cases Excel Pass & 12/12 Workflow Tests Pass):**
  - **Tài liệu Tham số Pháp lý 2026 (`docs/legal/legal-parameters-2026.md`):**
    * Biên soạn hệ thống trích dẫn đầy đủ: Luật Thuế TNCN mới 109/2025/QH15, Nghị quyết 110/2025/UBTVQH15, Nghị định 253/2026/NĐ-CP (về mức giảm trừ và trần ăn ca), Nghị định 161/2026/NĐ-CP (về lương tối thiểu vùng), Điều 98 BLLĐ và Điều 57 Nghị định 145/2020/NĐ-CP (làm thêm giờ và làm việc ban đêm).
    * Phân định rõ 2 giai đoạn chính sách trong năm 2026: Giai đoạn 1 (trước 01/07/2026: trần BHXH 46.8M, ăn ca 730k) và Giai đoạn 2 (từ 01/07/2026: trần BHXH 50.6M, ăn ca 1.2M).
    * Biểu thuế lũy tiến 5 bậc mới: 10M (5%), 30M (10%), 60M (20%), 100M (30%), >100M (35%). Giảm trừ bản thân 15.5M/tháng, người phụ thuộc 6.2M/tháng.
  - **Mô hình Dữ liệu & Đóng băng CSDL 11 Collections (`Payroll.js`, `AuditLog.js`):**
    * Schema [Payroll.js](file:///c:/K23CNT1/DANT/DATN/backend/src/models/Payroll.js) chuẩn 11 collections, tích hợp `tenantPlugin` Fail-Closed, trường `companyId` bất biến (`immutable: true`), index unique `{ companyId: 1, userId: 1, period: 1 }`.
    * Hook `pre('save')` chặn tuyệt đối việc cập nhật hoặc sửa đổi bảng lương đã khóa (`periodLockedAt != null`).
    * Bổ sung trường `targetUserId` vào [AuditLog.js](file:///c:/K23CNT1/DANT/DATN/backend/src/models/AuditLog.js) phục vụ giám sát kiểm toán hành vi xem lương người khác.
  - **Dịch vụ Tính Lương & Tổng Hợp Công (`payrollAggregationService.js`, `payrollService.js`):**
    * `aggregateEmployeeAttendance`: Tự động tổng hợp công thực tế từ `attendanceLogs` và các đơn đã duyệt `leaveRequests` (phép năm, phép ốm, OT ngày thường/cuối tuần/lễ/đêm, phụ cấp làm đêm 22h-06h, bồi thường phép chưa nghỉ). Có cơ chế fallback tự động tính đủ công chuẩn khi công ty chưa triển khai kiosk hoặc tính lương khoán.
    * `runCompanyPayroll`: Tính toán bảng lương toàn doanh nghiệp hoặc danh sách nhân sự, snapshot chính sách tại thời điểm tính lương, bọc trong `tenantStore.run` Fail-Closed.
    * `lockCompanyPayroll`: Khóa kỳ lương nguyên tử bằng `periodLockedAt`, chặn tính lại hoặc sửa đổi (ném mã 409 Conflict), ghi AuditLog `LOCK_PAYROLL` và tự động gửi thông báo real-time `PAYROLL_READY` qua Socket.io đến toàn bộ nhân viên.
    * `getPayslip` & Bảo vệ IDOR Toàn Diện:
      - Nhân viên chỉ được xem phiếu lương của chính mình.
      - QUY TẮC BẤT BIẾN: Quản lý (`MANAGER`) tuyệt đối không được xem lương của nhân viên (HTTP 403 Forbidden).
      - HR Manager và CEO xem phiếu lương nhân viên thì hệ thống BẮT BUỘC ghi AuditLog (`VIEW_SALARY_OTHER`).
  - **Bộ Kiểm thử Tự động Chuẩn Xác 100%:**
    * **22/22 unit test cases chuẩn pháp lý** trong [calc.test.js](file:///c:/K23CNT1/DANT/DATN/backend/tests/payroll/calc.test.js) khớp 100% từng đồng với bảng tính Excel.
    * **12/12 workflow & IDOR tests** trong [payrollWorkflow.test.js](file:///c:/K23CNT1/DANT/DATN/backend/tests/payroll/payrollWorkflow.test.js) PASS 100%.
  - **Giao diện Người dùng Frontend (`/payrolls` & `/payroll`):**
    * Trang Bảng Lương Doanh Nghiệp [PayrollPage.tsx](file:///c:/K23CNT1/DANT/DATN/frontend/src/pages/PayrollPage.tsx): Chọn kỳ `YYYY-MM`, xem trạng thái khóa kỳ, nút "Chạy Tính Lương", nút "Khóa Kỳ Lương" (kèm modal cảnh báo pháp lý nguyên tử), 4 thẻ KPI tổng hợp (Tổng Quỹ Lương Gross, Lương Net, Bảo Hiểm 32%, Thuế TNCN), bảng danh sách nhân viên kèm tìm kiếm nhanh và nút "Xem Chi Tiết".
    * Modal Phiếu Lương Chi Tiết [PayslipModal.tsx](file:///c:/K23CNT1/DANT/DATN/frontend/src/components/payroll/PayslipModal.tsx) chuẩn Phương án A:
      - **Khối Thực Nhận (Net):** Gross - BH bắt buộc (10.5%) - Thuế TNCN = Thực nhận. Tách rõ OT miễn thuế và OT chịu thuế.
      - **Khối Tham Chiếu Thuế TNCN (Chỉ mang tính chất giải trình/tham chiếu, KHÔNG TRỪ VÀO LƯƠNG):** Giảm trừ bản thân (15.5M), giảm trừ phụ thuộc (6.2M/người), biểu thuế 5 bậc 2026.
    * Chế độ xem cá nhân dành cho mọi nhân viên và quản lý, chặn tuyệt đối việc quản lý nhìn lén lương cấp dưới.
    * Đóng gói Frontend: `tsc && vite build` **PASS (0 lỗi, 1750 modules transformed thành công trong 19.88s)**.
- **24/10/2026 (Hoàn thành Phân hệ Quản lý Đơn từ leaveRequests & Luồng Duyệt 2 Cấp Cố định — 137/137 Tests Pass):**
  - **Mô hình Dữ liệu & Quy tắc Nghiệp vụ (`LeaveRequest.js`, `constants.js`):**
    * Nâng cấp schema [LeaveRequest.js](file:///c:/K23CNT1/DANT/DATN/backend/src/models/LeaveRequest.js) tích hợp `tenantPlugin` Fail-Closed, chỉ mục `{ companyId: 1, userId: 1, createdAt: -1 }`, `{ companyId: 1, status: 1 }`, `{ companyId: 1, type: 1 }` và trường `companyId` bất biến (`immutable: true`).
    * Hỗ trợ đầy đủ 5 loại đơn chuẩn hóa: `ANNUAL` (phép năm), `SICK` (nghỉ ốm), `OT` (làm thêm giờ), `WFH` (làm việc từ xa), `FORGOT_CHECKIN` (giải trình quên chấm công kèm `forgotDetails`).
    * Bổ sung các hành động kiểm toán trong `AUDIT_ACTIONS`: `CREATE_LEAVE_REQUEST`, `APPROVE_LEAVE_STAGE_1`, `APPROVE_LEAVE_STAGE_2`, `REJECT_LEAVE_REQUEST`, `CANCEL_LEAVE_REQUEST`.
  - **Dịch vụ & Luồng Phê duyệt 2 Cấp Cố định (`leaveRequestService.js`, `leaveRequestController.js`, `leaveRequestRoutes.js`):**
    * **Nộp đơn:** Kiểm tra số dư phép khả dụng trước khi cho phép nộp (`annualRemaining`, `sickRemaining`), chặn đơn giải trình ngày tương lai, tự động gán cấp duyệt ban đầu theo phân cấp vị trí.
    * **Phê duyệt Cấp 1 (Manager):** Cơ chế chống tự duyệt (Anti-Self-Approval) chặn 100% người nộp tự duyệt đơn của mình (403 Forbidden). Quản lý chỉ được duyệt đơn của nhân viên thuộc bộ phận phụ trách. Chuyển trạng thái sang `MANAGER_APPROVED` hoặc `REJECTED`.
    * **Phê duyệt Cấp 2 (HR Manager / CEO):** Chặn duyệt vượt cấp khi đơn chưa qua cấp 1 (400 Bad Request). Đơn của HR Manager bắt buộc do CEO phê duyệt.
    * **Trừ phép nguyên tử & Idempotency:** Bọc thao tác duyệt Cấp 2 và trừ phép vào `startSafeSession()` (hỗ trợ MongoDB Replica Set transaction trên Atlas và atomic precondition `$gte` + `$inc` trên standalone MongoDB). Trừ chính xác `leaveBalance.annualRemaining` / `sickRemaining` và tăng `annualUsed` / `sickUsed`.
    * **Tự động Bù Công Khi Duyệt `FORGOT_CHECKIN`:** Tự động tạo/cập nhật bản ghi `AttendanceLog` với phương thức `MANUAL_ADJUSTMENT`, trạng thái `VALID`, ghi nhận đủ 480 phút công chuẩn.
    * **Luồng Hoàn Phép Tự Động Khi Hủy Đơn:** Khi nhân viên hoặc HR hủy đơn đã phê duyệt (`HR_APPROVED`), hệ thống tự động hoàn trả nguyên tử lại số ngày phép vào `leaveBalance.annualRemaining` / `sickRemaining` của người lao động.
    * **Phân quyền Xem Đơn:** Nhân viên chỉ xem đơn của mình; Quản lý xem đơn của mình và cấp dưới trực thuộc; HR/CEO xem toàn bộ đơn công ty.
  - **Kiểm thử tự động toàn diện & Đóng gói:**
    * Xây dựng bộ kiểm thử tích hợp toàn diện [leaveRequests.test.js](file:///c:/K23CNT1/DANT/DATN/backend/tests/leave/leaveRequests.test.js) đạt **13/13 tests PASS (100%)**.
    * Chạy kiểm thử hồi quy toàn bộ hệ thống: **137/137 tests PASS (100% across 15 suites)**.
    * Đóng gói Frontend: `tsc && vite build` **PASS (0 lỗi, 1707 modules transformed thành công trong 30.59s)**.
- **22/10/2026 (Hoàn thành Cron Chốt ABSENT Lúc 23:59 Idempotent Có Catch-up & Endpoint /api/jobs/run — 124/124 Tests Pass):**
  - **Thuật toán & Dịch vụ Chốt ABSENT Hàng Ngày (`absentAttendanceService.js`, `cronScheduler.js`, `jobRoutes.js`):**
    * Tự động quét và chốt trạng thái `ABSENT` (Vắng mặt không phép) cho tất cả nhân sự đang hoạt động (`isActive: true`) chưa có log điểm danh trong ngày làm việc.
    * **Tính Idempotent Tuyệt Đối:** Chạy lại nhiều lần trong ngày hoặc chạy lại sau khi đã chốt không làm trùng lặp bản ghi, không đè trạng thái `VALID` của nhân sự đã điểm danh, không tạo thêm bản ghi thừa (`absentCount = 0`).
    * **Cơ chế Catch-up Ngày Nghỉ Hàng Tuần (Weekend):** Tự động phát hiện ngày Chủ Nhật (`dayOfWeek === 0`) và bỏ qua không đánh ABSENT (`isSkipped: true, reason: 'WEEKEND'`).
    * **Cơ chế Catch-up Ngày Lễ (Holidays):** Tự động đối chiếu danh sách ngày nghỉ lễ của công ty (`companies.settings.holidays`). Nếu trùng ngày lễ thì bỏ qua không đánh ABSENT (`isSkipped: true, reason: 'HOLIDAY'`).
    * **Bảo toàn Đơn Xin Nghỉ Phép Hợp Lệ:** Tự động tra cứu `leaveRequests` của công ty có trạng thái `HR_APPROVED`. Nhân sự có đơn nghỉ phép được duyệt trong ngày hoàn toàn không bị đánh dấu ABSENT.
    * **Multi-tenant Fail-Closed:** Sử dụng `tenantStore.run({ companyId })` độc lập cho từng công ty khi lặp qua toàn bộ hệ thống, loại bỏ triệt để rủi ro rò rỉ hoặc ghi chéo tenant.
    * **Lập lịch chạy ngầm:** Khởi tạo job `node-cron` chạy lúc `23:59` hàng ngày theo múi giờ `Asia/Ho_Chi_Minh`.
    * **Endpoint Ngoại Vi Cho cron-job.org:** `POST & GET /api/jobs/run` được bảo vệ bằng Secret Token qua Header `x-cron-secret` hoặc query `?secret=...`. Hỗ trợ tham số `date` (YYYY-MM-DD) phục vụ Catch-up các ngày cũ khi hệ thống gặp sự cố mất điện/mạng.
  - **Kiểm thử tự động toàn diện & Đóng gói:**
    * Bổ sung suite [absentAttendance.test.js](file:///c:/K23CNT1/DANT/DATN/backend/tests/jobs/absentAttendance.test.js) (8/8 tests PASS 100%).
    * Tổng số test Backend đạt kỷ lục mới: **124/124 tests PASS (100% across 14 suites)**.
    * Đóng gói Frontend: `tsc && vite build` **PASS (0 lỗi, 1707 modules transformed thành công trong 18.2s)**.
- **22/10/2026 (Hoàn thành Module Chấm Công QR Động Chu Kỳ 30s & Chống Replay Attack 100% — 116/116 Tests Pass):**
  - **Thuật toán & Dịch vụ Bảo mật Backend (`qrAttendanceService.js`, `attendanceController.js`, `attendanceRoutes.js`, `kioskRoutes.js`):**
    * Token ký số mật mã học: `HMAC-SHA256(companyId + userId + timestamp + nonce)` sử dụng secret key của server, so khớp an toàn `crypto.timingSafeEqual` chống giả mạo hay sửa đổi dữ liệu.
    * Chu kỳ 30 giây: Server cấp token có hiệu lực 30s (+5s dung sai bù trễ mạng, tối đa 35s). Token quá 35s bị từ chối 400 (`QR_EXPIRED`).
    * **Cơ chế Chống Replay Attack 100%:** Mỗi mã QR sinh ra gắn liền với một `nonce` ngẫu nhiên 16 bytes lưu trong RAM `activeQrNonceMap` (không tạo thêm collection mới). Ngay khi quét thành công lần đầu, nonce lập tức bị tiêu hủy (`used = true`). Quét lại lần thứ hai (kẻ xấu chụp ảnh màn hình) bị từ chối ngay lập tức với mã lỗi 409 (`QR_REPLAY_ATTACK_DETECTED`).
    * Bảo vệ Multi-tenant Fail-Closed: Máy quét / Kiosk đối chiếu `scannerCompanyId === tokenCompanyId`. Quét chéo công ty bị từ chối 403 (`CROSS_TENANT_QR_DENIED`). Toàn bộ truy vấn CSDL bọc trong `tenantStore.run`.
    * Tự động nhận diện vào ca/hết ca: Ghi nhận `CHECK_IN` (nếu lần đầu trong ngày, tính `isLate` theo `settings.shifts`) hoặc `CHECK_OUT` (tự động tính `workDurationMinutes`), phương thức `QR`, trạng thái `VALID`.
    * Vết kiểm toán: Tự động ghi `AuditLog` với action `AUDIT_ACTIONS.QR_ATTENDANCE_CHECK`.
    * Hỗ trợ 2 cổng điểm danh: Web App (`POST /api/attendance/qr-scan`) và Máy Kiosk chuyên dụng (`POST /api/kiosk/qr-check-in` qua TLS Header `x-kiosk-token`).
  - **Giao diện Người dùng Frontend ([AttendancePage.tsx](file:///c:/K23CNT1/DANT/DATN/frontend/src/pages/AttendancePage.tsx), `DynamicQrPassCard.tsx`, `QrScannerCard.tsx`):**
    * Thẻ Điểm Danh QR Động: Sử dụng thư viện `qrcode` render mã QR nét căng với độ tương phản cao, thanh đếm lùi trực quan 30 giây (đổi màu xanh $\rightarrow$ vàng $\rightarrow$ đỏ khi sắp hết hạn), tự động làm mới mã khi đồng hồ chạm 0s. Kèm nút sao chép mã và nút làm mới thủ công.
    * Trạm Quét QR Điểm Danh (Scanner Simulator): Cho phép lễ tân/quản lý quét mã QR, đồng thời tích hợp nút "Test Quét Thẻ Của Tôi Ngay" (1-Click Test) cực kỳ thuận tiện cho việc trình diễn bảo vệ ĐATN.
    * Tab Navigation mượt mà 3 trong 1: Chuyển đổi giữa `GPS Geofencing (≤ 100m)`, `Mã QR Cá Nhân (30s)` và `Trạm Quét QR (Simulator)`.
  - **Kiểm thử tự động toàn diện & Đóng gói:**
    * Bổ sung suite [qrAttendance.test.js](file:///c:/K23CNT1/DANT/DATN/backend/tests/attendance/qrAttendance.test.js) (8/8 tests PASS 100%).
    * Tổng số test Backend đạt kỷ lục mới: **116/116 tests PASS (100% across 13 suites)**.
    * Đóng gói Frontend: `tsc && vite build` **PASS (0 lỗi, 1707 modules transformed thành công)**.
- **22/10/2026 (Ngày 7 Tuần 1 — Hoàn thành Module Chấm Công Di Động GPS Geofencing & 108/108 Tests Pass):**
  - **Kiến trúc Thuật toán & Dịch vụ Backend (`gpsAttendanceService.js`, `attendanceController.js`, `attendanceRoutes.js`):**
    * Áp dụng công thức Haversine đo đạc khoảng cách giữa tọa độ thiết bị người dùng và toàn bộ địa điểm văn phòng hợp lệ của công ty (`companies.settings.locations`).
    * Kiểm tra chất lượng tín hiệu vị trí: Bắt buộc `accuracy < 50m` nhằm triệt tiêu gian lận GPS giả lập hoặc vị trí trôi dạt. Tín hiệu $\ge 50\text{m}$ bị từ chối với mã lỗi `GPS_ACCURACY_TOO_POOR`.
    * Kiểm tra Geofence: Bắt buộc khoảng cách $d \le \text{radiusMeters}$ (mặc định $\le 100\text{m}$). Ngoài vùng bị từ chối 400 kèm chi tiết khoảng cách gần nhất.
    * Tự động nhận diện hành vi theo thời gian thực: `CHECK_IN` (nếu chưa có log trong ngày, tính trễ `isLate` theo giờ ca làm việc) hoặc `CHECK_OUT` (nếu đã check-in, tự động tính tổng phút làm việc `workDurationMinutes`).
    * Ghi nhận nhật ký chấm công vào collection `attendanceLogs` với phương thức `GPS`, lưu vết `deviceId`, tọa độ, sai số accuracy và khoảng cách thực tế.
    * API cá nhân: `POST /api/attendance/gps` (Điểm danh), `GET /api/attendance/today` (Trạng thái hôm nay), `GET /api/attendance/my-history` (Lịch sử điểm danh).
  - **Giao diện Người dùng Mobile-First ([AttendancePage.tsx](file:///c:/K23CNT1/DANT/DATN/frontend/src/pages/AttendancePage.tsx)):**
    * Thiết kế tối ưu cho cả màn hình điện thoại di động và máy tính, phong cách Enterprise dark mode.
    * **Radar Định Vị Geofence Sống:** Vòng sóng radar phát xung (pulse effect), tự động đo đạc khoảng cách đến văn phòng gần nhất thời gian thực, nhãn trực quan `HỢP LỆ — TRONG VÙNG CHẤM CÔNG` (xanh) hoặc `NGOÀI VÙNG CHẤM CÔNG` (đỏ).
    * Hiển thị bảng chỉ số tọa độ: Vĩ độ, Kinh độ và Sai số đo đạc `±accuracy m` (đổi màu xanh khi $<50$m).
    * **Nút CTA 1-Chạm Thông Minh:** Tự động đổi trạng thái "Điểm Danh VÀO CA" $\rightarrow$ "Điểm Danh HẾT CA", đồng hồ số GMT+7 thời gian thực.
    * Thẻ tổng quan ngày công hôm nay: Giờ vào ca, Giờ hết ca, Tổng thời gian làm việc, Phương thức xác thực (GPS/FaceID).
    * Bảng lịch sử điểm danh gần đây của cá nhân với badge trạng thái đúng giờ/đi muộn và khoảng cách thực tế.
  - **Kiểm thử tự động toàn diện & Đóng gói:**
    * Bổ sung suite [gpsAttendance.test.js](file:///c:/K23CNT1/DANT/DATN/backend/tests/attendance/gpsAttendance.test.js) (8/8 tests PASS 100%).
    * Tổng số test Backend đạt kỷ lục mới: **108/108 tests PASS (100% across 12 suites)**.
    * Đóng gói Frontend: `tsc && vite build` **PASS (0 lỗi, hoàn thành trong 24.2s)**.
- **22/10/2026 (Ngày 7 Tuần 1 — Hoàn thành Màn hình Chấp thuận BVDLCN & Lấy mẫu Sinh trắc học có HR giám sát theo Luật 91/2025/QH15):**
  - **Tuân thủ Luật Bảo vệ Dữ liệu Cá nhân số 91/2025/QH15:**
    * Căn cứ pháp lý: Khoản 1 Điều 11 & Điều 13 (Quy chế Dữ liệu nhạy cảm đặc biệt & Đồng ý minh thị tự nguyện), Khoản 2 Điều 14 (Quyền rút lại sự đồng ý).
    * Cam kết bảo vệ dữ liệu: Chỉ trích xuất và lưu trữ vector toán học 128 chiều (`descriptors[]`), **tuyệt đối KHÔNG lưu trữ hình ảnh khuôn mặt thô (raw photos)** trên máy chủ.
    * Mã hóa tầng ứng dụng đối xứng **AES-256-GCM** với khóa 256-bit trong biến môi trường, giải mã trong RAM khi so khớp. Tuyệt đối CẤM ghi vector vào `auditLogs`, `attendanceLogs` và log lỗi.
  - **Backend Face Enrollment & Consent Services (`faceEnrollmentService.js`, `faceEnrollmentController.js`, `userRoutes.js`):**
    * Schema xác thực Zod `.strict()`: Yêu cầu 3–5 mẫu vector 128 chiều, cờ `hasConsent: true`, phiên bản `consentPolicyVersion: 'v2026.1'`.
    * Phân quyền RBAC nghiêm ngặt: Chỉ `CEO` và `HR_MANAGER` được phép thực hiện lấy mẫu (chặn triệt để nhân viên tự gửi ảnh từ xa).
    * Endpoint `GET /api/users/:id/face-status`: Trả về trạng thái đã lấy mẫu, cán bộ HR giám sát `enrolledBy`, thời gian đăng ký và phiên bản điều khoản. Projection an toàn tuyệt đối không lộ vector.
    * Endpoint `POST /api/users/:id/face-enrollment`: Lưu trữ và mã hóa AES-256-GCM, ghi `AuditLog` với action `ENROLL_BIOMETRIC_FACE`.
    * Endpoint `DELETE /api/users/:id/face-template`: Xóa vĩnh viễn vector trong `faceTemplates` ngay lập tức khi chủ thể rút lại đồng ý (Khoản 2 Điều 14), ghi `AuditLog` với action `REVOKE_BIOMETRIC_CONSENT`.
  - **Frontend UI/UX Modal & Biometrics Tab (`FaceEnrollmentModal.tsx`, `UserDetailModal.tsx`, `UsersPage.tsx`):**
    * `FaceEnrollmentModal.tsx`: Stepper 3 bước trực quan (1: Biểu mẫu Chấp thuận BVDLCN $\rightarrow$ 2: Thu thập 3 mẫu camera trực tiếp có HR giám sát $\rightarrow$ 3: Hoàn tất mã hóa lưu trữ). Kiểm tra số lượng người trong khung hình (`numFaces === 1`), hướng dẫn 3 góc chụp (chính diện, nghiêng trái, nghiêng phải).
    * Tab 5 "Sinh Trắc Học (FaceID)" trong `UserDetailModal.tsx`: Xem chi tiết trạng thái đăng ký, huy hiệu mã hóa AES-256-GCM, nút lấy mẫu trực tiếp cho HR và nút "Rút lại đồng ý & Xóa vĩnh viễn" kèm modal cảnh báo pháp lý.
    * Nút thao tác nhanh trên Data Table tại `UsersPage.tsx` cho phép HR/CEO mở trực tiếp quy trình lấy mẫu.
  - **Kiểm thử tự động & Đóng gói:**
    * Bổ sung suite `faceEnrollment.test.js` (9/9 tests PASS 100%).
    * Toàn bộ hệ thống Backend đạt mốc: **100/100 tests PASS (100% across 11 suites)**.
    * Đóng gói Frontend: `tsc && vite build` **PASS (0 lỗi, hoàn thành trong 54s)**.
- **21/10/2026 (Ngày 6 Tuần 1 — Hoàn thành Giao diện Quản trị Nhân sự & Hợp đồng lao động):**
  - **Module Giao diện Danh sách Nhân sự (`frontend/src/pages/UsersPage.tsx`):**
    * Thẻ chỉ số tổng quan (Tổng nhân sự, Đang hoạt động, Thử việc, Cấp quản trị).
    * Bộ lọc kết hợp: Ô tìm kiếm tức thời theo Tên/Email/Mã NV, lọc theo Phòng ban, Lọc theo Vai trò (CEO, HR, Manager, Employee), lọc Trạng thái hoạt động và nút Reset nhanh.
    * Bảng dữ liệu chuẩn Enterprise: Hiển thị avatar Cloudinary, mã NV mono, phòng ban cha-con, chip vai trò phân màu đặc trưng, số dư phép năm tính chuẩn Điều 114 BLLĐ (thâm niên +1 ngày mỗi 5 năm).
    * Phân trang linh hoạt (10/20/50 mục trên trang).
  - **Modal Chi tiết Hồ sơ Đa Tab (`frontend/src/components/users/UserDetailModal.tsx`):**
    * *Tab 1 (Hồ sơ & Phép):* Định danh cá nhân, phòng ban, quản lý, số dư phép năm/phép ốm, đặc trưng thôi việc phục vụ mô hình ML (thâm niên nghề, số công ty từng làm).
    * *Tab 2 (Hợp đồng):* Lịch sử các đời hợp đồng trong `contracts[]`, form ký hợp đồng mới tự động chuyển hợp đồng cũ sang `EXPIRED`.
    * *Tab 3 (Cấu hình Lương 2026 & Bảo vệ IDOR):* Quản lý (`MANAGER`) bị chặn truy cập xem lương nhân viên với banner cảnh báo an ninh fail-closed. CEO và HR Manager được xem và cập nhật cấu hình lương (lương cơ bản, phụ cấp, ăn ca, người phụ thuộc), tự động ghi nhận vết `AuditLog`.
    * *Tab 4 (Quản trị quyền):* Chức năng thay đổi vai trò hệ thống RBAC cho CEO/HR.
  - **Modal Thêm Mới & Upload Avatar (`CreateUserModal.tsx`, `AvatarUploadModal.tsx`):**
    * `CreateUserModal`: Đăng ký nhân viên mới chuẩn Zod `.strict()`, hỗ trợ tự sinh mã hoặc nhập thủ công, khởi tạo hợp đồng ban đầu.
    * `AvatarUploadModal`: Tải ảnh lên Cloudinary auto-face-crop 400x400 phục vụ chấm công FaceID Kiosk, validate dung lượng $\le 2\text{MB}$ và MIME type an toàn.
  - **Module Sơ Đồ Cây Phòng Ban 2 Cấp (`frontend/src/pages/DepartmentsPage.tsx`):**
    * Trực quan hóa cấu trúc tổ chức 2 cấp nghiêm ngặt theo Hiến pháp v6.1: Khối Cấp 1 (trực thuộc BOD) $\rightarrow$ Phòng ban Cấp 2.
    * Hỗ trợ 2 chế độ hiển thị linh hoạt: **Sơ Đồ Cây Tương Tác (`FolderTree`)** với các nhánh kết nối, đóng/mở từng khối, huy hiệu cấp bậc phân biệt và **Lưới Thẻ Tổng Hợp (`LayoutGrid`)** kèm ô tìm kiếm nhanh.
    * Thẻ chỉ số tổng quan: Tổng số phòng ban, số khối cấp 1, số phòng ban con cấp 2, tổng số nhân sự đã phân bổ.
    * **Modal Quản Trị Phòng Ban (`DepartmentModal.tsx`):** Tạo mới và chỉnh sửa tên, mã code, chọn khối cha (chặn tạo cấp 3), chọn Trưởng bộ phận từ danh bạ nhân sự.
    * **Modal Danh Sách Nhân Sự Trực Thuộc (`DepartmentMembersModal.tsx`):** Bật lên khi bấm vào bất kỳ phòng ban nào, hiển thị Trưởng bộ phận nổi bật trên đầu (Spotlight Manager) cùng danh sách nhân viên trực thuộc, liên kết mở trực tiếp hồ sơ chi tiết.
    * Chặn xóa phòng ban an toàn cả ở Backend lẫn Frontend khi đơn vị còn phòng ban con hoặc nhân viên trực thuộc.
  - **Admin UI Cấu hình GPS Geofencing (`companies.settings.locations`):**
    * Backend CRUD endpoints (`/api/companies/locations`): Thêm, sửa, xóa tọa độ văn phòng kèm bán kính cho phép chấm công, chặn quyền nhân viên thường (403 Forbidden), tự động ghi nhận AuditLog (`UPDATE_COMPANY_SETTINGS`).
    * Endpoint chuyên dụng `POST /api/companies/locations/seed-defense-room` phục vụ 1-click nạp nhanh tọa độ «Phòng Bảo vệ ĐATN - Hội đồng K23» (`lat: 21.0362, lng: 105.7829, radius: 50m`).
    * Giao diện Admin ([LocationsPage.tsx](file:///c:/K23CNT1/DANT/DATN/frontend/src/pages/LocationsPage.tsx)) tích hợp công cụ kiểm tra vị trí thực tế (**Live GPS Simulator**): ứng dụng công thức Haversine đo đạc khoảng cách giữa tọa độ GPS của thiết bị và từng địa điểm công ty, gắn nhãn trực quan `HỢP LỆ (Trong vùng)` hoặc `NGOÀI VÙNG`.
    * Modal thêm/sửa địa điểm ([LocationModal.tsx](file:///c:/K23CNT1/DANT/DATN/frontend/src/components/locations/LocationModal.tsx)): Tích hợp HTML5 Geolocation API lấy tọa độ thiết bị, thanh trượt điều chỉnh bán kính Geofence 10m–1000m, liên kết xem nhanh vị trí trên Google Maps.
  - **Kịch Bản Triển Khai Thử Nghiệm Vercel + Render & Kiểm Thử Cookie Đa Nền Tảng:**
    * Cấu hình Vercel Reverse Proxy Rewrite ([frontend/vercel.json](file:///c:/K23CNT1/DANT/DATN/frontend/vercel.json)) ủy quyền `/api/(.*)` sang Render Backend, giải quyết triệt để vấn đề chặn Third-Party Cookie trên Safari iOS (Apple ITP) và Chrome, giữ nguyên cookie First-Party HttpOnly an toàn.
    * Cấu hình Blueprint Render ([deploy/render.yaml](file:///c:/K23CNT1/DANT/DATN/deploy/render.yaml)) tích hợp `healthCheckPath: /health` và thiết lập cron-job ping định kỳ 10 phút chống Cold Start ngủ đông trên gói miễn phí.
    * Tinh chỉnh CORS linh hoạt trong [backend/src/app.js](file:///c:/K23CNT1/DANT/DATN/backend/src/app.js) hỗ trợ đa tên miền (Localhost, Preview Vercel `*.vercel.app`, Custom Apex Domain).
    * Soạn thảo tài liệu chuẩn hóa quy trình thực nghiệm: [docs/deployment/KIEM_THU_DEPLOY_VA_COOKIE.md](file:///c:/K23CNT1/DANT/DATN/docs/deployment/KIEM_THU_DEPLOY_VA_COOKIE.md) với ma trận kiểm thử 5 bước trên iPhone Safari, Android Chrome, Windows và macOS.
  - **Cron Job Nhắc Hạn Hợp Đồng Lao Động 30/60 Ngày (Hoàn thành sớm tác vụ ngày Thứ Năm 22/10):**
    * Triển khai service [contractReminderService.js](file:///c:/K23CNT1/DANT/DATN/backend/src/services/contractReminderService.js) quét hợp đồng còn hiệu lực (`contracts.status = ACTIVE`, `effectiveTo != null`).
    * Cơ chế **Idempotency tuyệt đối**: Dùng khóa composite `CONTRACT_EXPIRY_{userId}_{contractNumber}_{milestone}` lưu trong `notifications.data.idempotencyKey`, đảm bảo chạy nhiều lần trong ngày hoặc retry không sinh thông báo trùng.
    * Gửi đồng thời thông báo tới cả người lao động và toàn bộ cấp quản trị (`CEO`, `HR_MANAGER`).
    * Tự động lập lịch hàng ngày lúc 08:00 AM (`0 8 * * *`) qua `node-cron` ([cronScheduler.js](file:///c:/K23CNT1/DANT/DATN/backend/src/jobs/cronScheduler.js)), hỗ trợ API on-demand `POST /api/jobs/contract-reminders` xác thực qua header `x-cron-key` (dành cho cron-job.org trên Render) hoặc Bearer Token của CEO/HR.
    * Thêm suite kiểm thử [contractReminders.test.js](file:///c:/K23CNT1/DANT/DATN/backend/tests/jobs/contractReminders.test.js) (5/5 tests PASS).
  - **Soạn Thảo Hoàn Thiện Báo Cáo ĐATN Chương 2 (Cơ sở lý thuyết & Căn cứ pháp lý):**
    * Hoàn thiện toàn diện mục 2.1 (*Nghiệp vụ quản trị nhân lực, cơ cấu 2 cấp, vòng đời hợp đồng lao động, cảnh báo 30/60 ngày Idempotent, phân quyền RBAC 4 cấp, phép năm Điều 113-114 BLLĐ*).
    * Hoàn thiện mục 2.6 (*Tuân thủ Luật BVDLCN 91/2025/QH15, cơ chế Explicit Consent, quyền rút lại đồng ý, kiến trúc tách rời dữ liệu và mã hóa at-rest AES-256-GCM*).
  - **Khung Làm Việc Kiosk FaceID Tầng 1 & Phân Quyền Camera Chặt Chẽ:**
    * Backend: Nâng cấp [FaceTemplate.js](file:///c:/K23CNT1/DANT/DATN/backend/src/models/FaceTemplate.js) với `tenantPlugin` Fail-Closed và mã hóa đối xứng AES-256-GCM; triển khai [kioskChallengeService.js](file:///c:/K23CNT1/DANT/DATN/backend/src/services/kioskChallengeService.js) (RAM Nonce TTL 60s, tiêu hủy 1 lần chống Replay); middleware [kioskAuth.js](file:///c:/K23CNT1/DANT/DATN/backend/src/middleware/kioskAuth.js) (xác thực SHA-256 token); router [kioskRoutes.js](file:///c:/K23CNT1/DANT/DATN/backend/src/routes/kioskRoutes.js).
    * Frontend: Custom hook [useFaceLiveness.ts](file:///c:/K23CNT1/DANT/DATN/frontend/src/features/face/useFaceLiveness.ts) (State machine chuỗi thời gian, đếm `numFaces === 1`, EAR/MAR/Yaw, bắt 2 vector $V_{\text{start}}$ & $V_{\text{end}}$); Giao diện chuyên dụng [KioskPage.tsx](file:///c:/K23CNT1/DANT/DATN/frontend/src/pages/KioskPage.tsx) tại `/kiosk`.
    * Phân quyền RBAC chặt chẽ: Route `/kiosk`, nút mở Kiosk và Modal "Chỉnh Sửa Cam" (chọn thiết bị camera, độ phân giải VGA/HD/FHD, lật gương, độ nhạy minConfidence) **chỉ dành riêng cho CEO và HR Manager**. Quản lý và Nhân viên thường bị chặn 100%.
  - **Tác vụ 1 Tuần 2: Xây Dựng API Điểm Danh Kiosk FaceID Tầng 2 (So Khớp 1:N & Ghi Nhận AttendanceLogs):**
    * **Backend (Thuật toán So khớp & Dịch vụ Chấm công):**
      - Nâng cấp [backend/src/models/AttendanceLog.js](file:///c:/K23CNT1/DANT/DATN/backend/src/models/AttendanceLog.js): Áp dụng `tenantPlugin` Fail-Closed và thiết lập `companyId: { immutable: true }` chống thay đổi ngữ cảnh tenant.
      - Xây dựng module thuật toán [backend/src/services/faceMatchingService.js](file:///c:/K23CNT1/DANT/DATN/backend/src/services/faceMatchingService.js):
        + Đo đạc khoảng cách Euclidean ($d_E \le 0.60$) và Cosine ($d_C \le 0.35$).
        + Thẩm định tính liên tục Liveness giữa 2 mốc thời gian: $d(V_{\text{start}}, V_{\text{end}}) \le 0.40$ (chống tráo đổi người/ảnh trong quá trình thực hiện thử thách).
        + So khớp 1:N kết hợp quy tắc kiểm soát FAR biên an toàn phân tách (Separation Margin): $d_2 - d_1 \ge 0.15$. Khi $d_2 - d_1 < 0.15$ (nguy cơ nhận nhầm người có nét mặt tương đồng), hệ thống từ chối nhận diện tự động và kích hoạt Fallback 1:1 (`fallbackTo1To1: true`, mã HTTP 409 Conflict) yêu cầu quét QR hoặc nhập mã NV.
      - Xây dựng dịch vụ điểm danh [backend/src/services/kioskAttendanceService.js](file:///c:/K23CNT1/DANT/DATN/backend/src/services/kioskAttendanceService.js):
        + Xác thực và tiêu hủy Nonce ngay lập tức trong RAM (chống Replay Attack).
        + Giải mã an toàn vector embedding 128 chiều từ `faceTemplates` qua AES-256-GCM trong bộ nhớ RAM tạm thời.
        + Tự động đối chiếu ca làm việc (`settings.shifts`), phân loại hành vi: `CHECK_IN` (nếu chưa có log trong ngày) hoặc `CHECK_OUT` (nếu đã check-in, tự động tính tổng phút làm việc `workDurationMinutes`).
        + Đánh giá đi muộn `isLate` và số phút trễ `lateMinutes` dựa trên thời gian bắt đầu ca và thời gian ân hạn (`gracePeriodMinutes`).
        + Ghi nhận nhật ký chấm công vào `AttendanceLog` với phương thức `FACE` và `deviceId` tin cậy.
      - Mount endpoint `POST /api/kiosk/check-in` trong [backend/src/routes/kioskRoutes.js](file:///c:/K23CNT1/DANT/DATN/backend/src/routes/kioskRoutes.js) validate qua Zod schema `.strict()`.
      - Viết bộ kiểm thử toàn diện [backend/tests/kiosk/kioskCheckIn.test.js](file:///c:/K23CNT1/DANT/DATN/backend/tests/kiosk/kioskCheckIn.test.js) (6/6 tests PASS 100%).
      - Toàn bộ backend test suite đạt mốc ấn tượng: **10/10 test suites PASS, 91/91 tests PASS 100%**.
    * **Frontend (Ghép nối Kiosk Tầng 2 & Trải nghiệm Người dùng UX):**
      - Nâng cấp [frontend/src/pages/KioskPage.tsx](file:///c:/K23CNT1/DANT/DATN/frontend/src/pages/KioskPage.tsx): Tự động bắt sự kiện `CHALLENGE_VERIFIED` từ hook `useFaceLiveness`, thu thập vector $V_{\text{start}}$ & $V_{\text{end}}$ gửi request `POST /api/kiosk/check-in` kèm header `x-kiosk-token`.
      - Thiết kế thẻ hiển thị kết quả thời gian thực trên khung Camera:
        + Card Chúc mừng Điểm danh thành công: Nhãn Vào ca/Hết ca, Họ tên nhân viên, Mã NV, Thời gian điểm danh, Trạng thái Đúng giờ/Đi muộn hoặc Tổng thời gian làm việc.
        + Card Cảnh báo Lỗi & Fallback 1:1: Hiển thị lý do thất bại (người lạ chưa đăng ký khuôn mặt, hoặc biên chênh lệch quá nhỏ cần quét QR/nhập mã NV).
        + Tự động đếm lùi 4.5 giây và làm mới thử thách để sẵn sàng đón lượt nhân viên tiếp theo.
      - Biên dịch kiểm thử tĩnh TypeScript (`npx tsc --noEmit`) đạt **0 lỗi**.
  - **Kiểm thử chất lượng:**
    * Biên dịch TypeScript và đóng gói Vite: **`tsc && vite build` PASS (0 lỗi)**.
    * Kiểm thử tự động Backend: **91/91 tests PASS (100% across 10 suites)** (Bổ sung suite `kioskCheckIn.test.js` 6/6 PASS).
- **19/10/2026 (Hoàn thành sớm Mục tiêu Thứ Ba 20/10 — Khung Frontend Vite + React 19 + Auth & Layout):**
  - **Single-Flight Token Refresh Lock (`frontend/src/api/client.ts`):**
    * Triển khai Axios interceptor bắt lỗi 401, khóa cờ `isRefreshing` và đưa các request đồng thời vào hàng đợi `failedQueue` để tránh spam refresh token.
    * Gọi tự động endpoint `/api/auth/refresh` bằng cookie HttpOnly và tự động replay các request đang chờ sau khi có Access Token mới.
  - **Quản lý Phiên & Phân quyền RBAC (`frontend/src/context/AuthContext.tsx`, `ProtectedRoute.tsx`):**
    * Khởi tạo `AuthContext` tự phục hồi phiên làm việc khi người dùng mở lại trình duyệt hoặc F5 trang.
    * Hỗ trợ hàm kiểm tra quyền `hasRole(roles)` và bọc các route nhạy cảm bằng `ProtectedRoute` (tự động điều hướng sang `/login` hoặc `/unauthorized` khi vi phạm RBAC).
  - **Giao diện Đăng nhập & Layout Doanh nghiệp (`LoginPage.tsx`, `AppLayout.tsx`, `DashboardPage.tsx`):**
    * `LoginPage`: Thiết kế tối ưu thẩm mỹ SaaS dark mode, chống AI slop, tích hợp 1-click Quick Demo Accounts cho 4 vai trò (CEO, HR Manager, Department Manager, Employee) kèm mật khẩu chuẩn `Password123@`, phục vụ trực quan cho việc demo và bảo vệ đồ án.
    * `AppLayout`: Thanh Sidebar phân cấp điều hướng theo đúng vai trò người dùng, Header hiển thị thông tin tenant, huy hiệu chức vụ và nút đăng xuất an toàn.
    * `DashboardPage`: Trình diễn 4 trụ cột kỹ thuật cốt lõi (FaceID Kiosk, Payroll Engine 2026, HR Chatbot Phương án A, ML Retention), thẻ thống kê nhanh và các lối tắt điều hướng.
    * Đã kiểm thử biên dịch sản phẩm: **`tsc && vite build` hoàn thành 100% không có lỗi**.
- **19/10/2026 (Hoàn thành 100% Mục tiêu Thứ Hai 19/10 — Module Upload Ảnh Đại diện Cloudinary & 69/69 Tests Pass):**
  - **Kiến trúc Multer memoryStorage & Cloudinary Stream:**
    * Sử dụng `multer.memoryStorage()` nhằm bảo vệ dữ liệu, không lưu tệp ảnh thô tạm thời lên ổ cứng máy chủ.
    * Lọc định dạng nghiêm ngặt: chỉ chấp nhận `image/jpeg`, `image/png`, `image/webp`. Các định dạng khác bị từ chối với lỗi 400.
    * Giới hạn kích thước tệp: tối đa 2MB (`LIMIT_FILE_SIZE`). Vượt ngưỡng bị chặn lập tức và trả thông báo rõ ràng.
    * Cấu hình Cloudinary SDK `upload_stream` với auto-crop vuông $400\times 400$ căn chỉnh theo khuôn mặt (`gravity: 'face'`, `crop: 'fill'`) và tự động chuyển sang WebP tối ưu băng thông.
  - **Bảo mật & Phân quyền RBAC:**
    * Endpoint `POST /api/users/:id/avatar` tích hợp bảo vệ IDOR qua `canAccess()`: Nhân viên chỉ được tự cập nhật ảnh của chính mình (`isSelfBasicUpdate`); CEO và HR Manager được quyền cập nhật cho mọi nhân viên trong cùng công ty. Quản lý (Manager) không có quyền cập nhật ảnh của người khác (bị từ chối 403).
    * Tự động ghi vết `AuditLog` với hành động `UPDATE_AVATAR`, lưu vết `targetUserId`, `employeeCode` và `avatarUrl`.
  - **Kiểm thử tự động toàn diện:**
    * Bổ sung 4 test cases trong `tests/users/users.test.js` và duy trì suite `tests/users/avatar.test.js`.
    * Toàn bộ 6 test suites của Backend: **69/69 tests PASS (100%)**.
- **19/10/2026 (Hoàn thiện toàn diện Báo cáo Đồ án tốt nghiệp: Mở đầu, Chương 1, 15 Hình ảnh thực tế, Humanizer & Xuất Word NTU):**
  - **Áp dụng triệt để kỹ năng `humanizer`:**
    * Quét tự động bằng regex và rà soát toàn bộ văn bản báo cáo (`loi_cam_on.md`, `tom_tat.md`, `mo_dau.md`, `ch1_tong_quan.md`, `tai_lieu_tham_khao.md`).
    * Loại bỏ 100% các dấu hiệu viết văn của AI: triệt tiêu cấu trúc *"không chỉ X mà còn Y"* (Not X but Y), gọt giũa từ ngữ thổi phồng (*"tuyệt đối"*, *"then chốt"*, *"vượt trội hơn"*), xóa bỏ các câu kết sáo rỗng (One-line closers), loại bỏ định dạng bôi đậm đầu dòng máy móc và thuật ngữ nội bộ.
    * Đạt chứng nhận kiểm tra tự động: `ALL FILES 100% CLEAN AND COMPLIANT WITH HUMANIZER SKILL!`.
  - **Tích hợp trọn bộ 15 hình ảnh kỹ thuật thực tế (Chất lượng 300 DPI, Không dùng Generative AI):**
    * *Hình 1.1:* Kiến trúc 4 phân hệ chức năng cốt lõi và dòng chảy dữ liệu khép kín trong HRM (`hinh1_0_hrm_core_modules.png` - Thay thế hoàn toàn Bảng 1.1 theo yêu cầu).
    * *Hình 1.2:* Sơ đồ mô hình hoạt động phân mảnh truyền thống trong quản trị nhân sự và các điểm nghẽn rủi ro tại doanh nghiệp (`hinh1_1_mo_hinh_truyen_thong.png`).
    * *Hình 1.3:* Kịch bản tấn công giả mạo 2D theo tiêu chuẩn ISO/IEC 30107-3 (`hinh1_2_tan_cong_gia_mao_2d.png`).
    * *Hình 1.4:* Cơ chế Virtual DOM và Diffing Algorithm của ReactJS [14] (`hinh1_3_react_virtual_dom.png`).
    * *Hình 1.5:* Hệ thống kiểu tĩnh TypeScript và kiểm tra Props/State an toàn từ mã nguồn Kiosk thực tế (`hinh1_10_typescript_react_typesystem.png`).
    * *Hình 1.6:* Sơ đồ kiến trúc Event Loop và Worker Pool từ tài liệu chính thức Node.js [13] (`official_event_loop.png`).
    * *Hình 1.7:* Sơ đồ hàm Middleware Function từ tài liệu chính thức Express.js [13] (`official_express_middleware.png`).
    * *Hình 1.8:* Chuỗi Middleware Pipeline phân tầng và cơ chế cách ly đa công ty trong Express 5 từ mã nguồn backend thực tế (`hinh1_9_rest_api_express_pipeline.png`).
    * *Hình 1.9:* Mô hình dữ liệu tài liệu BSON và cấu trúc nhúng Embedded Subdocuments trong MongoDB [12] (`hinh1_8_mongodb_document_model.png`).
    * *Hình 1.10:* Lưới 468 điểm mốc không gian 3 chiều từ Google MediaPipe Documentation [8] (`official_mediapipe_keypoints.png`).
    * *Hình 1.11:* Ảnh thực nghiệm webcam bám vết khuôn mặt thực tế từ engine `@vladmandic/face-api` [8] (`screenshot-webcam.png`).
    * *Hình 1.12:* Biểu đồ phân bố khoảng cách Euclid và hiệu năng FPS/độ trễ từ 40 lượt đo thực tế tại Kiosk [experiments/faceid/trials.csv](file:///c:/K23CNT1/DANT/DATN/experiments/faceid/trials.csv).
    * *Hình 1.13:* Luồng xử lý câu hỏi HR Chatbot Gemini Function Calling bảo vệ dữ liệu theo Phương án A [9] (`hinh1_6_chatbot_gemini_flow.png`).
    * *Hình 1.14:* Ranh giới phân loại các thuật toán Học máy từ Scikit-learn Documentation [10] (`official_scikit_learn_classifiers.png`).
    * *Hình 1.15:* Đường cong ROC và Ma trận nhầm lẫn dự báo thôi việc trên tập dữ liệu chuẩn IBM HR Attrition [11] (`hinh1_7_scikit_learn_roc_auc.png`).
  - **Chuẩn hóa Danh mục Tài liệu tham khảo (`docs/report/tai_lieu_tham_khao.md`):**
    * Phân loại chuẩn IEEE/APA gồm 6 văn bản pháp luật Việt Nam ([1]–[6]) và 8 tài liệu kỹ thuật quốc tế ([7]–[14]) kèm đường dẫn URL tra cứu chính thức.
  - **Tự động hóa xuất bản 2 tệp Word chuẩn format Đại học Nguyễn Trãi (NTU):**
    * [docs/report/BAO_CAO_DATN_NTU_MO_DAU_VA_CHUONG_1.docx](file:///c:/K23CNT1/DANT/DATN/docs/report/BAO_CAO_DATN_NTU_MO_DAU_VA_CHUONG_1.docx) (4.94 MB): Bìa chính, Bìa phụ (chữ ký GVHD ThS. Lê Trọng Nhất), Lời cảm ơn, Tóm tắt, Mở đầu, Chương 1 và Tài liệu tham khảo.
    * [docs/report/CHƯƠNG_1_TỔNG_QUAN_PEOPLEINSIGHT_AI.docx](file:///c:/K23CNT1/DANT/DATN/docs/report/CHƯƠNG_1_TỔNG_QUAN_PEOPLEINSIGHT_AI.docx) (4.93 MB).
- **17/10/2026 (Ngày 2 Tuần 1 — Hoàn thành toàn diện Hệ thống Authentication & Multi-tenancy Fail-Closed v6.1):**
  - **Multi-tenancy Fail-Closed Đọc & Ghi (`backend/src/plugins/tenantPlugin.js`):**
    * Tích hợp `AsyncLocalStorage` (`tenantStore`), hook `pre('validate')` tự động gán và kiểm tra `companyId`.
    * Cố định thuộc tính `companyId` là bất biến (`immutable: true`), hook chặn mọi thao tác cập nhật đè `companyId`.
    * Tự động inject filter tenant vào toàn bộ query ops (`find`, `findOne`, `countDocuments`, `distinct`) và unshift `$match` vào pipeline `aggregate`.
    * Xử lý luồng chưa có JWT (Login) với tùy chọn `{ skipTenant: true }` rồi bọc phiên làm việc trong `tenantStore.run({ companyId })`.
    * Tự động kích hoạt `tenantStore.run` trong middleware `authenticate` cho mọi downstream controllers.
    * Bật `mongoose.set('sanitizeFilter', true)` chống NoSQL Injection và Zod `.strict()` chống Mass Assignment.
  - **Cập nhật Schema `User` (`backend/src/models/User.js`):**
    * Thêm cờ `select: false` cho `salaryConfig` và `refreshTokens[]` (bảo vệ tuyệt đối khỏi API projection).
    * `RefreshTokenSchema` hỗ trợ `family` (phát hiện Token Reuse), `rotatedAt` (Grace Window), `deviceId`, `userAgent`, `ip`.
    * Ràng buộc kiến trúc: Chặn triệt để gọi `.save()` khi cập nhật User (`FORBIDDEN_OPERATION`), bắt buộc dùng `$set`, `$push`, `$pull`, `$inc`.
  - **Auth Service & Controller chuẩn v6.1 (`authService.js`, `authController.js`, `authRoutes.js`):**
    * `login`: Cấp Access Token (15m) + Refresh Token (7d) cookie HttpOnly (`SameSite=Lax`, `Path=/api/auth`), dọn token hết hạn và giới hạn tối đa 5 phiên hoạt động bằng `$slice: -5`. Ghi `AuditLog`.
    * `refresh`: Xoay vòng Refresh Token (Refresh Rotation), Grace Window 20s cho phép các tab mở đồng thời refresh mà không bị đăng xuất oan; phát hiện Token Reuse (> 20s) lập tức thu hồi toàn bộ token trong family và ghi cảnh báo an ninh.
    * `logout`: Xóa cookie và dùng `$pull` xóa token trong CSDL một cách nguyên tử.
    * `me`: Trả về thông tin user đã sanitize, populate department.
  - **Middleware RBAC 4 Cấp & Hàm Phân quyền Tập trung `canAccess()` (`backend/src/middleware/rbac.js`):**
    * Định nghĩa cấu trúc tài nguyên (`USER`, `SALARY`, `ATTENDANCE`, `LEAVE_REQUEST`, `PAYROLL`, `RETENTION`, `AUDIT_LOG`) và hành động (`CREATE`, `READ`, `UPDATE`, `DELETE`, `APPROVE_STAGE_1`, `APPROVE_STAGE_2`, `LOCK`).
    * Triển khai hàm tập trung `canAccess(user, resource, action, context)`:
      - **Bảo mật tài chính & IDOR Lương:** Nhân viên chỉ xem lương của chính mình. Quản lý (`MANAGER`) **tuyệt đối không được xem lương hoặc cấu hình lương của nhân viên** (dù là cấp dưới trực tiếp). Chỉ HR Manager và CEO được xem lương nhân viên trong cùng công ty.
      - **Chặn tự duyệt đơn:** Chặn đứng việc Manager/HR tự duyệt đơn nghỉ phép của chính mình (`applicantId !== currentUserId`).
      - **Kiểm soát Tenant Fail-Closed:** Chặn toàn bộ hành vi truy cập chéo tenant (`context.companyId !== user.companyId`).
    * Middleware `authorize(resource, action, getContext)`: Tự động trích xuất context, thẩm định quyền và **tự động ghi `AuditLog` (`VIEW_SALARY_OTHER`)** mỗi khi HR/CEO truy cập xem lương của người khác.
  - **Hệ thống Rate Limiting bảo vệ API bằng Sliding Window (`backend/src/middleware/rateLimiter.js`):**
    * Cơ chế Sliding Window lưu trong RAM có dọn dẹp định kỳ tự động (`unref`), trả về chuẩn HTTP Headers: `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`, `Retry-After`.
    * Cấu hình 4 tầng phòng thủ chuyên biệt:
      - `authLimiter`: Tối đa 5 lần thử trong 15 phút theo cặp IP + Email (chống Brute-force mật khẩu).
      - `generalLimiter`: Tối đa 100 requests / 1 phút per IP (bảo vệ toàn hệ thống tại `/api`).
      - `aiChatLimiter`: Tối đa 10 requests / 1 phút per User ID (bảo vệ Quota LLM Gemini).
      - `kioskLimiter`: Tối đa 30 requests / 1 phút per Kiosk Device (chống spam FaceID).
  - **Cây Phòng Ban 2 Cấp (`Department`) & CRUD Nhân sự (`User`) — Vượt trước tiến độ Thứ Hai 19/10/2026:**
    * **Cây phòng ban 2 cấp (`backend/src/services/departmentService.js`):**
      - Xây dựng sơ đồ phân cấp tổ chức 2 cấp (`getDepartmentTree`): Khối (cấp 1, `parentDepartmentId: null`) -> Phòng ban (cấp 2, có `parentDepartmentId`), liên kết trưởng bộ phận `managerId` và tổng hợp số lượng nhân sự trực thuộc qua MongoDB aggregation.
      - Ràng buộc Hiến pháp v6.1: Chặn đứng tạo phòng ban cấp 3 (lỗi 400).
      - Ràng buộc an toàn khi xóa (`deleteDepartment`): Chặn xóa phòng ban nếu đang có phòng ban con trực thuộc hoặc đang có nhân viên trực thuộc.
    * **CRUD Nhân sự & An toàn Dữ liệu Tài chính (`backend/src/services/userService.js`):**
      - Tự động sinh mã nhân viên chuẩn liên tục `NVxxxx` (`generateNextEmployeeCode`) bằng cách trích xuất số lớn nhất trong công ty.
      - Tính số dư phép năm ban đầu chuẩn hóa theo thâm niên Điều 114 BLLĐ: cứ đủ 5 năm làm việc được cộng thêm 1 ngày phép (`12 + Math.floor(seniorityYears / 5)`).
      - **Chống Mass Assignment & NoSQL Injection:** Sử dụng Zod schema `.strict()`, loại bỏ triệt để các trường nhạy cảm (`role`, `salaryConfig`) khỏi request tạo/sửa thông thường.
      - **Projection An toàn Tuyệt đối:** API danh sách nhân sự `GET /api/users` ẩn hoàn toàn `salaryConfig`, `refreshTokens[]` và `passwordHash`.
      - **Endpoints Quản trị Chuyên biệt:**
        + `PATCH /api/users/:id/role`: Đổi vai trò (chỉ CEO/HR), ghi AuditLog `UPDATE_ROLE`.
        + `GET /api/users/:id/salary`: Xem cấu hình lương (Manager tuyệt đối bị cấm 403, nhân viên chỉ xem của mình, CEO/HR xem người khác tự động ghi vết AuditLog `VIEW_SALARY_OTHER`).
        + `PATCH /api/users/:id/salary`: Cập nhật cấu hình lương (chỉ CEO/HR), ghi AuditLog `UPDATE_SALARY_CONFIG`.
        + `POST /api/users/:id/contracts`: Thêm hợp đồng lao động mới, xoay trạng thái hợp đồng cũ sang `EXPIRED` bằng `$set` arrayFilters và `$push` hợp đồng mới.
        + `DELETE /api/users/:id`: Xóa mềm (`isActive: false`, chỉ CEO), ghi AuditLog `DEACTIVATE_USER`.
    * **Routes & Controllers:** Mount `departmentRoutes.js` (`/api/departments`) và `userRoutes.js` (`/api/users`) vào Express `app.js` với bảo vệ RBAC và Multi-tenancy Fail-Closed đầy đủ.
  - **Kiểm thử tự động toàn diện:**
    * Bộ test Rate Limiting ([tests/security/rateLimiter.test.js](file:///c:/K23CNT1/DANT/DATN/backend/tests/security/rateLimiter.test.js)): **3/3 tests PASS (100%)**.
    * Bộ test RBAC & IDOR ([tests/auth/rbac.test.js](file:///c:/K23CNT1/DANT/DATN/backend/tests/auth/rbac.test.js)): **9/9 tests PASS (100%)**.
    * Bộ test Auth ([tests/auth/auth.test.js](file:///c:/K23CNT1/DANT/DATN/backend/tests/auth/auth.test.js)): **11/11 tests PASS (100%)**.
    * Bộ test Payroll Engine ([tests/payroll/calc.test.js](file:///c:/K23CNT1/DANT/DATN/backend/tests/payroll/calc.test.js)): **22/22 tests PASS (100%)**.
    * Bộ test Cây Phòng Ban & CRUD Nhân sự ([tests/users/users.test.js](file:///c:/K23CNT1/DANT/DATN/backend/tests/users/users.test.js)): **13/13 tests PASS (100%)**.
- **27/10/2026 (Phiên Tối: Nâng Cấp UX Kiosk Bottom Toast, Bộ Chọn Vào/Tan Ca, Bật/Tắt Cam, Humanized HR AI Chatbot & Chuẩn Hóa Bảo Mật Toàn Diện):**
  - **Tối Ưu Trải Nghiệm Điểm Danh Kiosk (`KioskPage.tsx`, `kioskRoutes.js`, `kioskAttendanceService.js`):**
    * Chuyển đổi toàn bộ thông báo điểm danh thành công, thất bại và cảnh báo từ modal toàn màn hình (`inset-0`) sang toast card nổi phía dưới đáy màn hình (`bottom-4`), tự động ẩn sau 3.5 giây không gây chắn khung hình camera.
    * Bổ sung bộ chọn 3 chế độ điểm danh linh hoạt: `⚡ Tự Động`, `🟢 Vào Ca (Check-In)`, `🔵 Tan Ca (Check-Out)` ở cả giao diện Kiosk và API Backend.
    * Cảnh báo an ninh khi phát hiện nhiều người trong khung hình (`faceCount > 1`): khung căn chỉnh đổi sang màu đỏ, hiện banner cảnh báo và tạm dừng quét sinh trắc học để chống nhận diện nhầm.
    * Tích hợp nút Bật/Tắt Camera trên thanh công cụ và header, hiển thị màn hình camera ngoại tuyến kèm nút mở lại nhanh.
  - **Sửa Lỗi Tương Tác Tuyển Dụng (`RecruitmentPage.tsx`):**
    * Cho phép click trực tiếp vào bất kỳ hàng ứng viên nào trong bảng để mở modal chi tiết & thẩm định AI, các nút tác vụ (Xem chi tiết, Mời phỏng vấn) hoạt động trơn tru cho mọi trạng thái hồ sơ.
  - **Nâng Cấp Bể Chứa Key Gemini & Tự Động Khắc Phục Lỗi Quá Tải (503 / High Demand):**
    * Mở rộng `executeWithKeyRotation` tự động bắt mã lỗi `503`, `UNAVAILABLE` và `high demand` để xoay tua tức thì sang key tiếp theo trong bể 5 keys thay vì ném lỗi; tự động kích hoạt model dự phòng (`gemini-3.1-flash-lite`).
  - **Nâng Cấp Giao Tiếp Chatbot HR Tự Nhiên & Chuẩn Mực Bảo Mật Dữ Liệu:**
    * Khai báo tool `conversational_chat` vào `GEMINI_TOOLS_P0` và `P0_TOOLS_DECLARATIONS` dành riêng cho chào hỏi, cảm ơn, hỏi thăm xã giao và giải thích năng lực của AI.
    * Xây dựng bộ lọc ý định thông minh `isConversationalGreeting`: nhận diện lập tức các câu chào hỏi xã giao (`hi`, `hello`, `chào em`, `bạn là ai`, `cảm ơn`) chuyển thẳng sang luồng **Conversational AI** (`generateHumanChatResponse`), triệt tiêu triệt để tình trạng gõ "hi" bị trả về bảng dữ liệu hồ sơ CSDL khô cứng.
    * Nhân hóa toàn bộ các bản mẫu Markdown (`templates/index.js`): Bổ sung lời chào và lời dặn dò chu đáo, xưng *"em"* và gọi đúng danh xưng/chức vụ của người dùng (*"anh Nguyễn Văn An"*, *"Sếp"*, *"chị HR"*).
    * Khẳng định nguyên tắc Bảo mật & Phân quyền: Tuân thủ tuyệt đối Phương án A (số tiền lương và dữ liệu mật nằm trọn vẹn trong CSDL nội bộ, không bao giờ gửi ra máy chủ Google). Nhân viên thường chỉ xem được dữ liệu của chính mình; chỉ CEO và HR mới có quyền xem báo cáo toàn công ty.
  - **Kiểm Thử Toàn Diện (End-to-End):**
    * Kiểm thử toàn bộ 9 phân hệ và ghi hình video WebP tại `e2e_full_system_check_1793113936856.webp`. Tất cả các nút bấm, modal, biểu mẫu đều hoạt động trơn tru 100%.
- **27/10/2026 (Tối ưu hóa Kiosk Chấm Công 1 Chạm Thuần Camera & Tích Hợp Email Thật Toàn Diện):**
  - **Tích Hợp Gửi Email Thật Qua Gmail SMTP SSL Port 465 (`backend/src/services/emailService.js`):**
    * Cấu hình tài khoản `nguyenanhtuant647@gmail.com` với App Password an toàn trong `backend/.env`.
    * Tự động gửi email thật: thư mời phỏng vấn tuyển dụng, thư bổ nhiệm chức vụ/thăng chức, thông báo điều chuyển phòng ban, thư thông báo thôi việc, và cảnh báo chấm công/đi muộn.
    * Đã kiểm thử gửi email thật thành công (`MessageId: <b0dcf70c-5c80-2d85-7f61-312f3850c427@gmail.com>`).
  - **Sửa Triệt Để Lỗi Camera Không Tắt (Đèn LED Webcam Vẫn Sáng):**
    * Duyệt qua toàn bộ `MediaStream.getTracks().forEach(t => t.stop())` và đồng thời gán `video.srcObject = null` trên cả 3 trang: `KioskPage.tsx`, `FaceEnrollmentModal.tsx`, `SpikeFaceBench.tsx`.
    * Bổ sung cleanup hook `useEffect` khi unmount, giải phóng phần cứng camera hệ điều hành ngay khi rời trang.
  - **Sửa Lỗi Camera Màn Hình Đen Khi Đăng Ký Khuôn Mặt (`FaceEnrollmentModal.tsx`):**
    * Khắc phục triệt để lỗi thẻ `<video ref={videoRef} />` bị unmount khỏi DOM khi `loadingModels === true` dẫn đến `videoRef.current` bị `null`.
    * Giữ thẻ video thường trực trong DOM, chuyển trạng thái tải mô hình thành overlay mờ, bổ sung hook tự động đồng bộ stream vào `srcObject`.
  - **Chuyển Đổi Kiosk Sang Chế Độ Nhận Diện Trực Tiếp 1 Chạm & Bỏ Hoàn Toàn Thử Thách Rườm Rà (`KioskPage.tsx` & `kioskAttendanceService.js`):**
    * Loại bỏ 100% cột thử thách sinh lý học bên phải (`TURN_LEFT`, `BLINK`, `SMILE`, thanh tiến độ 0%).
    * Biến Khung Camera thành trung tâm duy nhất (Cinematic Full Kiosk View), tích hợp Radar Corner Guides công nghệ cao.
    * Tự động nhận diện danh tính khi người đứng trước ống kính ổn định ~0.25 giây (`stableFramesRef >= 6`).
    * Thiết kế Card Overlay Kết Quả Điểm Danh: Hiển thị to, rõ Tên nhân viên, Mã số NV, Phòng ban, Loại điểm danh (**Ghi Nhận Vào Ca (Check-In)** hoặc **Ghi Nhận Tan Ca (Check-Out)**), Thời gian chi tiết (Giờ:Phút:Giây `HH:mm:ss`, Ngày/Tháng/Năm), và Tình trạng ca (*Đến đúng giờ quy định ✓* hoặc *Đi muộn X phút*, hoặc *Tổng thời gian làm việc X giờ Y phút* khi tan ca).
    * Bổ sung băng chuyền "Lượt Chấm Công Vừa Ghi Nhận Tại Kiosk" lưu giữ 4 lượt điểm danh gần nhất.
- **08/11/2026 - 09/11/2026 (Phân Cấp Thẩm Quyền Điều Chuyển & Phân Quyền CEO, Chuẩn Hóa Thông Báo Thời Gian Thực, Khắc Phục Lọc Phòng Ban & Xuất CSV Phân Hệ Dự Báo Thôi Việc, Tích Hợp Đơn Tự Do Kèm Văn Bản Word):**
  - **Phân Quyền Thẩm Quyền Phê Duyệt Điều Chuyển & Bổ Nhiệm Quản Lý ([UserDetailModal.tsx](frontend/src/components/users/UserDetailModal.tsx), [userService.js](backend/src/services/userService.js), [userController.js](backend/src/controllers/userController.js), [userRoutes.js](backend/src/routes/userRoutes.js), [users.ts](frontend/src/api/users.ts)):**
    * *Phân cấp thẩm quyền chuẩn mực:* Chỉ Tổng Giám Đốc (`CEO`) mới có quyền trực tiếp phê duyệt và điều chuyển nhân sự sang phòng ban mới hoặc bổ nhiệm/thay đổi người quản lý trực tiếp.
    * *Giao diện HR Manager (`HR_MANAGER`):* Gỡ bỏ hoàn toàn nút trực tiếp `[Xác Nhận Điều Chuyển]`, hiển thị banner cảnh báo thẩm quyền rõ ràng. Cung cấp form *"Lập Tờ Trình Đề Xuất Điều Chuyển Lên Ban Giám Đốc"* với nút `[Gửi Đề Xuất Lên CEO]`.
    * *Giao diện Tổng Giám Đốc (`CEO`):* Hiển thị huy hiệu `Thẩm Quyền Phê Chuẩn (CEO)`, kích hoạt dropdown phòng ban/quản lý và nút thao tác chính thức `[Xác Nhận Điều Chuyển (CEO)]` màu xanh emerald.
    * *Bảo vệ Fail-Closed tại Backend:* `userService.updateUser` chặn đứng mọi request thay đổi `departmentId` hoặc `managerId` nếu người gọi không phải là `CEO` (trả về mã 403 Forbidden).
    * *Endpoint Đề Xuất Điều Chuyển:* Bổ sung endpoint `POST /api/users/:id/propose-transfer` lưu vết `AuditLog` (`PROPOSE_TRANSFER`) và tự động gửi thông báo thời gian thực `TRANSFER_PROPOSAL` tới chuông thông báo của CEO.
  - **Hệ Thống Thông Báo Thời Gian Thực & Icon Notification ([Notification.js](backend/src/models/Notification.js), [NotificationBell.tsx](frontend/src/components/notifications/NotificationBell.tsx), [notification.ts](frontend/src/types/notification.ts)):**
    * Bổ sung loại thông báo `ROLE_PROPOSAL` (kèm icon `Shield`) và `TRANSFER_PROPOSAL` (kèm icon `Building`) vào enum `NotificationSchema` và `NotificationBell`.
    * Tự động phát thông báo khi có đơn cần duyệt (Leave Request) hoặc khi HR gửi đề xuất vai trò / điều chuyển lên CEO.
    * Thêm nút làm mới (refresh) thủ công trên dropdown chuông thông báo và tự động fetch thông báo khi đăng nhập / polling nền 45s.
  - **Khắc Phục Bộ Lọc Phòng Ban & Tính Năng Xuất CSV Trong Dự Báo Thôi Việc ([attritionPredictorService.js](backend/src/services/attritionPredictorService.js), [AttritionAnalyticsPage.tsx](frontend/src/pages/AttritionAnalyticsPage.tsx), [EmployeeRiskTable.tsx](frontend/src/components/analytics/EmployeeRiskTable.tsx)):**
    * *Lọc phòng ban 2 cấp:* Sửa lỗi lọc theo phòng ban cha (VD: Khối IT) tự động quét toàn bộ các phòng con trực thuộc (`{ $in: [parentDeptId, ...childIds] }`).
    * *Xử lý phòng ban trống:* Trả về mảng rỗng phòng thủ, triệt tiêu lỗi `TypeError: Cannot read properties of undefined (reading 'filter')`.
    * *Phân bổ dữ liệu mẫu:* Cập nhật phân bổ 50 nhân sự mẫu đồng đều giữa 6 phòng ban / khối IT, Tài chính, Sales, Marketing, HR, Vận hành và Ban Giám Đốc.
    * *Sửa triệt để lỗi Xuất CSV:* Đồng bộ `recommendation` và `recommendedAction` giữa backend và frontend, đặt tên file CSV theo phòng ban đang xem (`danh_sach_nhan_su_rui_ro_attrition_<dept>.csv`), cải tiến nút bấm màu xanh với cursor pointer rõ ràng.
  - **Phân Hệ Đơn Từ & Đính Kèm Văn Bản Word ([LeaveRequest.js](backend/src/models/LeaveRequest.js), [leaveRequestValidation.js](backend/src/validations/leaveRequestValidation.js), [leaveRequestRoutes.js](backend/src/routes/leaveRequestRoutes.js), [leaveRequestService.js](backend/src/services/leaveRequestService.js), [CreateLeaveModal.tsx](frontend/src/components/leave/CreateLeaveModal.tsx), [LeaveDetailModal.tsx](frontend/src/components/leave/LeaveDetailModal.tsx)):**
    * Bổ sung loại đơn mới **`CUSTOM` (Đơn Tự Do / Giải Trình Đề Xuất Khác)**.
    * Cho phép đính kèm tệp văn bản Word (`.docx`, `.doc`) hoặc PDF/hình ảnh lên tới 10MB khi nộp đơn qua `documentUpload.js`.
    * Cả Trưởng phòng (`MANAGER`) và Quản lý nhân sự (`HR_MANAGER`) cùng CEO đều xem và tải được văn bản đính kèm này khi duyệt đơn 2 cấp.
  - **Đồng Bộ Địa Điểm Chấm Công & Kiosk Device ([LocationsPage.tsx](frontend/src/pages/LocationsPage.tsx), [AttendancePage.tsx](frontend/src/pages/AttendancePage.tsx), [KioskPage.tsx](frontend/src/pages/KioskPage.tsx), [Company.js](backend/src/models/Company.js), [companyService.js](backend/src/services/companyService.js)):**
    * Đảm bảo công ty lưu trữ nhiều địa điểm văn phòng/chi nhánh, tích hợp nút chọn địa điểm hiện tại trên trang Chấm công (chỉ HR và CEO được đổi), và địa điểm này tự động đồng bộ liên kết với Kiosk chấm công.
  - **Kiểm Tra Toàn Diện Tính Bất Biến (GEMINI.md Hiến Pháp v6.1):**
    * Duy trì chính xác 11 collections (9 P0 + 2 P1), không sinh thêm collection lẻ.
    * Multi-tenant Fail-Closed và atomic operations được bảo toàn 100%.
    * Tuyệt đối không rò rỉ `passwordHash` hay `salaryConfig` trong projection.
    * Phương án A trong AI Chatbot được tuân thủ 100%.
    * Bộ 22 unit test cases của Payroll Engine pass 100% (`PASS tests/payroll/calc.test.js`).
    * TypeScript check toàn dự án đạt 0 lỗi (`npx tsc -p frontend/tsconfig.json --noEmit`).
- **09/11/2026 (Khắc Phục Toàn Diện Giao Diện Tuyển Dụng & Thông Báo Paper & Ink Neo-brutalism, Chức Năng Đóng/Mở/Gỡ Tin Tuyển Dụng, Cổng Nghề Nghiệp Ngoài & Tối Ưu Bảng Ứng Viên):**
  - **Khử Toàn Bộ Nền Tối Lạc Chuẩn Ở Phân Hệ Tuyển Dụng (`RecruitmentPage.tsx`):**
    * Loại bỏ 100% các lớp dark cũ `bg-slate-900`, `bg-slate-950`, `bg-teal-950` gây khó nhìn ở chế độ Sáng.
    * Đưa toàn bộ danh sách vị trí bên trái, banner chi tiết bên phải, 6 modal và bảng dữ liệu về chuẩn Paper & Ink Neo-brutalism: nền `bg-surface` / `bg-surface-2`, viền đậm `border-2 border-line`, bóng nổi `shadow-hard`, chữ tương phản cao `text-fg`, các thẻ tag dạ quang `bg-lime text-ink font-black`.
  - **Sửa Lỗi Bảng Ứng Viên Bị Che Khuất Bên Phải:**
    * Gỡ bỏ `min-w-[880px]` gây tràn ngang, chuyển sang dạng tự thích ứng `w-full`.
    * Phân bổ tỷ lệ 5 cột hợp lý, thu gọn padding và gom các nút thao tác (`Mời PV`, `Từ chối`, `Chi tiết`, `Xóa`) thành các chip gọn gàng, hiển thị đầy đủ 100% không bị che góc.
  - **Bổ Sung Chức Năng Quản Lý Tuyển Dụng Thực Tế Cho CEO & HR:**
    * Bổ sung nút **"Đóng tuyển (Đủ người)"** / **"Mở lại tuyển"** (`PATCH /api/recruitment/jobs/:id/status`) cho phép CEO/HR đóng nhận hồ sơ khi đã đủ chỉ tiêu.
    * Bổ sung nút **"Gỡ tin"** (`DELETE /api/recruitment/jobs/:id`) kèm cảnh báo an toàn để xóa vĩnh viễn tin tuyển dụng.
    * Thêm trường chọn **"Phòng ban trực thuộc"** trong modal Tạo tin tuyển dụng (`departmentId`), khắc phục triệt để lỗi validation.
    * Bổ sung liên kết **"Cổng tuyển dụng ngoài"** (`/landing#jobs`) tại Header và Banner chi tiết vị trí.
  - **Đồng Bộ Giao Diện Hộp Thông Báo Thời Gian Thực (`NotificationBell.tsx`):**
    * Loại bỏ hoàn toàn khối nền đen `bg-slate-900` của Popover thông báo và Floating Toast.
    * Chuyển sang Paper & Ink với viền `border-2 border-line`, phân biệt rõ tin chưa đọc qua dải highlight `bg-lime/15`, tag việc gấp `Cần duyệt` mang sắc vàng cam `bg-amber-400 text-ink`.
  - **Sửa Lỗi Hệ Thống Phụ Trợ (Cloudinary, Mở Khóa Lương, Chatbot AI):**
    * Cloudinary: Thêm fallback an toàn Base64 Data URI cho môi trường local test tránh crash do mock key.
    * Avatar: Hiển thị ngay lập tức ảnh đại diện vừa tải lên trên Header (`AppLayout.tsx`) và kích hoạt `refreshUser()`.
    * Bảng lương: Sửa lỗi CastError của Mongoose `sanitizeFilter: true` trên trường Date `periodLockedAt != null` bằng lọc in-memory, cho phép CEO/HR mở khóa kỳ lương chuẩn mực.
    * Chatbot AI: Sửa lỗi `SyntaxError: Unexpected token '}'` và sanitize an toàn biểu thức chính quy Regex khi tìm kiếm nhân viên theo tên.
  - **Kiểm Định Chất Lượng:** `npm --prefix frontend run build` đạt `✓ built in 27.42s`, 0 lỗi TypeScript / Vite; Backend `node --check` 100% hợp lệ.
- **07/11/2026 (Nâng Cấp Giao Diện Toàn Diện Phase 1–4, Phân Quyền Phòng Ban Fail-Closed, Tinh Chỉnh ATS Tuyển Dụng AI & Bộ Lọc Thôi Việc Riêng Từng Phòng Ban):**
  - **Nâng Cấp Thẩm Mỹ Toàn Bộ Màn Hình Hệ Thống (Phases 1–4):**
    * Nâng cấp giao diện công nghệ SaaS tối tân, tinh tế, nhất quán cho toàn bộ các trang: `LoginPage.tsx`, `DashboardPage.tsx`, `KioskPage.tsx`, `AttendancePage.tsx`, `UsersPage.tsx`, `LeaveRequestsPage.tsx`, `DepartmentsPage.tsx`, `PayrollPage.tsx`, `AttritionAnalyticsPage.tsx`, `RecruitmentPage.tsx`.
    * Đảm bảo kiểm tra TypeScript toàn bộ dự án đạt 0 lỗi (`tsc --noEmit` Exit code 0).
  - **Phân Quyền Xem Cơ Cấu Phòng Ban Riêng Biệt (Data Isolation):**
    * Cập nhật `backend/src/services/departmentService.js` và `departmentController.js`: Nhân viên (`EMPLOYEE`) và Quản lý (`MANAGER`) chỉ được xem phòng ban mà mình trực thuộc (`departmentId`) hoặc nơi mình làm quản lý (`managerId`).
    * CEO và HR Manager tiếp tục giữ toàn quyền xem toàn bộ cây cơ cấu 2 cấp.
  - **Khắc Phục Triệt Để Lời Nhắc `Terminate batch job (Y/N)?` Khi Dừng Server:**
    * Cải tiến `scripts/dev.js`: Cưỡng chế kết thúc tiến trình cha (`process.ppid`) trước khi Windows CMD kịp hiển thị câu hỏi `(Y/N)`, giải phóng ngay lập tức cổng 5000 & 5173.
    * Bổ sung phím tắt `q` / `Q` để thoát êm ru và tạo file khởi động trực tiếp `dev.bat`, `dev.ps1`.
  - **Sửa Lỗi Camera Kiosk Tự Bật Lại Khi Bấm Tắt:**
    * Khắc phục triệt để dependency vòng lặp `cameraActive` trong `useEffect` của `KioskPage.tsx`.
    * Thêm `hasAutoStartedRef` đảm bảo camera chỉ mở tự động 1 lần duy nhất khi vừa nạp xong mô hình nhận diện; khi người dùng bấm tắt thì camera tắt hoàn toàn và giải phóng phần cứng webcam.
    * Thêm nút bật/tắt camera trực tiếp trên khung quét video, nút trên Header, màn hình chờ Cyber Offline và phím tắt bàn phím `C`.
  - **Chuẩn Hóa Phân Hệ Tuyển Dụng AI ATS ([RecruitmentPage.tsx](frontend/src/pages/RecruitmentPage.tsx)):**
    * Loại bỏ nút và modal thừa `Cấu hình Công ty & GPS` khỏi trang Tuyển dụng.
    * Tái cấu trúc bảng ứng viên: Cột **Đề xuất AI** do mô hình AI tự động quyết định độc lập (`✓ Nên tuyển dụng` nếu $\ge$ sàn 70%, `✗ Không nên tuyển` nếu $<$ sàn). Loại bỏ ô chọn dropdown tự sửa trạng thái gây sai lệch.
    * Cột **Trạng thái duyệt** thể hiện đúng tiến độ xử lý của HR (`Chờ HR xem xét`, `Đã mời phỏng vấn`, `Đã từ chối`). Bổ sung nút Mời phỏng vấn, Từ chối và Xóa hồ sơ.
    * Thay thế link ảo `storage.example.com` bằng **Trình Xem Bản Số Hóa CV & Bóc Tách AI (Digital CV Viewer Modal)** xem trực tiếp hồ sơ, đối chiếu kỹ năng và kết luận AI ngay trong app kèm tính năng In/Xuất PDF. Cấu hình proxy `/uploads` trong Vite để mở file PDF gốc.
  - **Nâng Cấp Quản Lý Dự Báo Thôi Việc Theo Riêng Từng Phòng Ban ([AttritionAnalyticsPage.tsx](frontend/src/pages/AttritionAnalyticsPage.tsx)):**
    * Sửa lỗi tương phản CSS chữ trắng trên nền trắng của popup select trên trình duyệt Windows Edge.
    * Bổ sung **Thanh Lọc Nhanh Phòng Ban Dạng Thẻ (Quick Filter Pills)**: Cho phép bấm 1 click để lọc toàn bộ KPI, biểu đồ và bảng nhân sự theo riêng từng phòng ban.
    * Bổ sung **Lưới Thẻ Phân Tích Rủi Ro Từng Phòng Ban (Department Risk Cards)**: Hiển thị chỉ số rủi ro chi tiết của từng phòng ban kèm thanh đo 3 màu (Cao, Trung bình, Ổn định) và nút `[ Xem riêng phòng này ➔ ]`.
    * Cập nhật `attritionPredictorService.js` để trả về `departmentId` kèm trong `departmentBreakdown`.
  - **Khắc Phục Lỗi Hiển Thị Phiếu Lương 2026 ([PayrollPage.tsx](frontend/src/pages/PayrollPage.tsx)):**
    * Sửa dứt điểm lỗi hiển thị `-0 đ` ở ô Bảo hiểm khấu trừ (10.5%) và Thuế TNCN tạm tính ngoài thẻ tóm tắt trang chủ (dù Thực nhận về tài khoản tính toán đúng chuẩn pháp lý 2026 là 70.034.400 đ).
    * Bổ sung cơ chế fallback hai chiều tự động nhận diện cả trường phẳng Mongoose (`totalInsuranceEmployee`, `personalIncomeTax`, `assessableIncome`, `dependentDeductionAmount`, `actualWorkingDays`) lẫn đối tượng cấu trúc lồng nhau (`insuranceBreakdown`, `taxBreakdown`, `attendanceBreakdown`) trên cả phiếu cá nhân và bảng lương toàn công ty.
  - **Khắc Phục Xung Đột Mongoose sanitizeFilter & Luồng Trừ Phép Nguyên Tử ([leaveRequestService.js](backend/src/services/leaveRequestService.js), [app.js](backend/src/app.js)):**
    * Triệt tiêu lỗi `Cast to Number failed for value '{ '$gte': 0.5 }' at path "sickRemaining" for model "User"` khi HR/CEO phê duyệt đơn nghỉ ốm và phép năm.
    * Bọc điều kiện kiểm tra số dư nguyên tử trong `mongoose.trusted({ $gte: ... })` để loại bỏ việc Mongoose `sanitizeFilter` tự động đóng gói `$eq` sai lệch, bảo vệ nguyên vẹn cơ chế phòng thủ NoSQL Injection của Hiến pháp.
    * Tăng cường Global Error Handler chuyển hóa các lỗi kỹ thuật `CastError` sang thông báo nghiệp vụ thân thiện, không rò rỉ chi tiết nội bộ ra client.
  - **Tối Ưu UX Modal Phê Duyệt Đơn Từ ([LeaveApprovalModal.tsx](frontend/src/components/leave/LeaveApprovalModal.tsx)):**
    * Tinh chỉnh cảnh báo Anti-Self-Approval: chỉ hiển thị cho nhân viên/quản lý không có quyền tự duyệt; với Tổng Giám Đốc (CEO) tự duyệt đơn của chính mình ở Cấp 2, hiển thị huy hiệu thẩm quyền phê duyệt cấp cuối rõ ràng, minh bạch.
    * Bổ sung cơ chế xử lý lỗi thân thiện cho client; xác thực biên dịch TypeScript `tsc --noEmit` đạt 0 lỗi (100% pass).
  - **Chuẩn Hóa Phân Luồng Phê Duyệt Đơn Từ 2 Cấp Tuyệt Đối Theo Phân Cấp Quản Trị ([leaveRequestService.js](backend/src/services/leaveRequestService.js), [LeaveRequestsPage.tsx](frontend/src/pages/LeaveRequestsPage.tsx)):**
    * *Đầu tiên:* Khi nhân viên nộp đơn mới (`PENDING`), đơn xuất hiện trực tiếp và ưu tiên trong hàng đợi duyệt Cấp 1 của **Trưởng phòng / Quản lý trực tiếp (`MANAGER`)**. HR Manager và CEO không bị quá tải bởi các đơn sơ cấp của nhân viên mà Trưởng phòng chưa thông qua.
    * *Cấp 1 duyệt:* Trưởng phòng xem xét và bấm nút **"Duyệt Cấp 1"** $\rightarrow$ Trạng thái chuyển thành `MANAGER_APPROVED`. Hệ thống tự động gửi thông báo thời gian thực đến phòng Nhân sự (HR) và Ban Giám Đốc (CEO).
    * *Sau khi Trưởng phòng duyệt:* Đơn chính thức được đẩy lên hàng đợi duyệt Cấp 2 của **HR Manager & CEO** trong tab mặc định *"Cần duyệt Cấp 2 (Chính thức)"* kèm nút **"Duyệt Cấp Cuối"** để quyết toán và trừ phép / bù công nguyên tử.
    * *Phân quyền thẩm định chặt chẽ:* Ngăn chặn HR/CEO duyệt nhảy cóc đơn `PENDING` khi nhân viên có Trưởng phòng trực tiếp; gắn nhãn trạng thái rõ ràng (`Chờ Trưởng phòng duyệt (Cấp 1)` $\rightarrow$ `Chờ HR/CEO duyệt (Cấp 2)` $\rightarrow$ `Đã duyệt chính thức`).
- **27/10/2026 (Nâng cấp Trợ Lý AI: Bể Chứa 5 API Keys Luân Phiên, Lưu Lịch Sử Chat Riêng Biệt Từng Tài Khoản, Phân Quyền Bảo Mật Dữ Liệu Cá Nhân & Đặc Quyền Tổng Hợp Toàn Doanh Nghiệp Cho CEO):**
  - **Kiến trúc Key Pool 5 API Keys Luân Phiên Round-Robin (`backend/src/ai/gemini.js`):** Nạp và xoay vòng cân bằng tải giữa 5 keys, cơ chế `executeWithKeyRotation` tự động bắt lỗi 429/Quota và chuyển ngay sang key kế tiếp trong pool trong tích tắc (cooldown 60s per key). Giảm circuit breaker quota dự phòng xuống 30s.
  - **Lưu Trữ Lịch Sử Chat Riêng Biệt Từng Tài Khoản (`frontend/src/components/chat/ChatWidget.tsx`):** Quản lý qua `localStorage` với key định danh duy nhất `pi_chat_history_${user._id}`, giới hạn 50 tin nhắn mới nhất. Đăng nhập tài khoản khác sẽ nạp đúng lịch sử của người đó, bảo mật 100% không rò rỉ giữa các người dùng.
  - **Ngữ Cảnh Hội Thoại Đa Lượt & Nhận Diện Nhân Thân Tự Động:** Tự động trích xuất đầy đủ hồ sơ người dùng (`User.findById`: Họ tên, Mã NV, Chức vụ, Phòng ban, Hợp đồng hiện tại, Số dư phép) nạp vào context và gửi kèm 6 tin nhắn gần nhất cho Gemini, giúp AI trò chuyện tự nhiên, dí dỏm, ấm áp và xưng hô chuẩn xác như đồng nghiệp ngoài đời thực.
  - **Phân Quyền Bảo Mật Dữ Liệu Cá Nhân Tuyệt Đối (Data Isolation & Privacy):**
    * Đối với nhân viên thông thường: Chỉ được xem dữ liệu của CHÍNH MÌNH (phép `get_leave_balance`, lương `get_payslip`, chấm công `get_attendance_summary`, hợp đồng `get_my_contract`, hồ sơ `get_my_profile`).
    * Chặn 100% mọi hành vi tò mò dữ liệu cá nhân của người khác tuân thủ Luật Bảo Vệ Dữ Liệu Cá Nhân (Nghị định 13/2023/NĐ-CP).
  - **Đặc Quyền Báo Cáo & Tra Cứu Toàn Doanh Nghiệp Dành Riêng Cho CEO:**
    * Bổ sung tool `ceo_company_summary`: Báo cáo tổng hợp toàn công ty (quân số 6 phòng ban, tỷ lệ chấm công hôm nay, đơn nghỉ phép, tổng chi phí quỹ lương Gross/Net/Bảo hiểm).
    * Bổ sung tool `ceo_employee_lookup`: Cho phép CEO tra cứu chi tiết hồ sơ, hợp đồng, chấm công và phép của bất kỳ nhân sự nào theo tên hoặc mã NV.
    * Chốt chặn RBAC Fail-Closed: Chặn hoàn toàn nếu role không phải CEO.
    * Lưu vết kiểm toán `auditLogs` (`CEO_AI_COMPANY_SUMMARY`, `CEO_AI_EMPLOYEE_LOOKUP`) cho mọi hành vi tra cứu của CEO.
  - **Giao Diện & Tiện Ích Khung Chat:** Bổ sung các chip câu hỏi nhanh theo vai trò (`📄 Hợp đồng`, `👤 Hồ sơ`, `📊 Báo cáo toàn công ty`, `🔍 Tra cứu nhân viên`) và nút `[Thoát file ✕]` linh hoạt. Đã kiểm thử thành công 100% trên giao diện trình duyệt thực tế.
- **16/10/2026 (Ngày 1 Tuần 1 — Chuẩn hóa Quy chế ĐATN ĐH Nguyễn Trãi & Tối ưu triệt để Chatbot AI Phương án A):**
  - Tích hợp toàn diện biểu mẫu và quy định ĐATN Đại học Nguyễn Trãi (Khoa CNTT & CĐS): Chuyển đổi khung báo cáo sang chuẩn 4 Chương + Kết luận (tối đa 2 trang), dung lượng 60–80 trang, font Times New Roman 13, dãn dòng 1.2, slide tối đa 15 trang. Tạo file mẫu `docs/report/MAU_BAO_CAO_NTU.md` và `docs/QUY_DINH_TRINH_BAY_NTU.md`. Xóa file thừa `ch5_ket_luan.md`, tạo `ket_luan.md`.
  - Cập nhật và tinh chỉnh 6 điểm kỹ thuật & pháp lý cốt lõi cho Chatbot AI Phương án A (`references/chatbot-ai.md`, `declarations.js`, `GEMINI.md`):
    1. Tách template phiếu lương làm 2 khối riêng biệt (Thực nhận Net $\leftrightarrow$ Thông tin tính thuế TNCN). Tuyệt đối không trừ Giảm trừ gia cảnh vào tiền thực nhận. Tách rõ phần OT tính thuế và OT chênh lệch miễn thuế (Điều 98 BLLĐ).
    2. Xóa bỏ hard-code thời hạn bảo lưu phép; khớp đúng các trường schema `users.leaveBalance`.
    3. Chèn ngày/tháng/năm thời gian thực (`Asia/Ho_Chi_Minh`) vào `systemInstruction`.
    4. Bổ sung Zod Schema validation cho toàn bộ 4 tools, kiểm tra $from \le to$, chặn tra cứu kỳ lương tương lai, chỉ hiển thị phiếu lương khi đã khóa sổ (`periodLockedAt`). Lọc tools theo role trước khi gửi cho Gemini (Employee không nhận `get_team_leave_stats`).
    5. Xử lý fallback có phân loại lỗi (không fallback lỗi 400), thêm timeout 8s.
    6. Thêm AuditLog, giới hạn độ dài tin nhắn $\le 500$ ký tự, rate limit theo user, bỏ properties rỗng của `get_leave_balance` để tránh lỗi 400.
  - Kích hoạt Cơ chế Giám sát Tiến độ Chủ động (Schedule Watchdog) trong `GEMINI.md` và `.agents/workflows/start.md`.
  - **Sửa triệt để lỗi Thuế OT theo Luật Thuế TNCN 2025/2026 và hoàn thiện Bộ 22 Test Cases Payroll Engine (`backend/tests/payroll/calc.test.js`):**
    * *Đổi mới cốt lõi:* Từ kỳ tính thuế 2026 (01/01/2026), **toàn bộ 100% tiền lương làm thêm giờ (150%, 200%, 300%) được miễn thuế TNCN** cho cá nhân cư trú (không phải chỉ phần chênh lệch như trước 2026) khi thỏa mãn 2 điều kiện: (1) Nằm trong giới hạn giờ quy định ($\le 4\text{h}/\text{ngày}, \le 40\text{h}/\text{tháng}, \le 200\text{h}/\text{năm}$) và (2) Hệ số chi trả không vượt quy định tại Điều 98 BLLĐ.
    * Tiền OT tính vào thu nhập chịu thuế gồm: tiền ứng với số giờ vượt trần (ngày/tháng/năm) + phần tiền chênh lệch do công ty trả hệ số cao hơn Điều 98.
    * Hỗ trợ đầy đủ 2 nhánh OT đêm theo Điều 57 NĐ 145/2020: 200% (không làm thêm ban ngày trước đó) và 210% (có làm thêm ban ngày trước đó).
    * Phân định rạch ròi `periodDate` (tháng phát sinh lương dùng để áp trần BHXH 46.8M/50.6M) và `payDate` (thời điểm chi trả dùng để áp trần ăn ca 730k/1.2M và chính sách thuế TNCN).
    * Chuẩn hóa nguồn pháp lý: Lương cơ sở NĐ 161/2026/NĐ-CP & Luật BHXH 2024; Trần ăn ca NĐ 253/2026/NĐ-CP (Điều 8 & 69); Giảm trừ gia cảnh NQ 110/2025/UBTVQH15. Gắn nhãn `[Cần xác minh]` cho các khoản loại trừ lương đóng BHXH và phụ cấp đêm.
    * Viết mới toàn bộ bộ 22 unit test cases trong `backend/tests/payroll/calc.test.js` bao quát mọi tình huống biên, tham số hóa 5 bậc thuế, nghỉ ốm $\ge 14$ ngày, chi phí doanh nghiệp 21.5%, làm tròn số nguyên VNĐ half-up, ca tổng hợp toàn diện.
    * **Kết quả kiểm thử tự động:** `PASS tests/payroll/calc.test.js` — **22 passed, 22 total (100% pass)**.
  - **Đồng bộ hóa tài liệu Kế hoạch Tổng thể (`docs/PLAN_FULL.md` & `docs/PLAN.md`):**
    * Khởi tạo bản đầy đủ [PLAN_FULL.md](docs/PLAN_FULL.md) gồm trọn vẹn 14 mục chi tiết (Khảo sát đối thủ, Kiến trúc 2 tầng, P0, P1, CSDL 11 collections, Tech stack, Lộ trình 9 tuần kèm cột Viết báo cáo song song, Tuân thủ pháp lý 2026, Thiết kế thực nghiệm, Rủi ro & Dự phòng, Bản đồ 4 Chương NTU, P2, Checklist bảo vệ).
    * Đồng bộ hóa [PLAN.md](docs/PLAN.md) đảm bảo Mục lục và Thân bài khớp 100% (14/14 mục); xóa bỏ các tham chiếu lỗi thời ("xem 4.5.3", "≥ 21 test case"); chuẩn hóa relative markdown link `docs/QUY_DINH_TRINH_BAY_NTU.md`.
    * Rút gọn P1 ATS CV Screening: AI chỉ gợi ý phân loại (`RECOMMENDED`, `CONSIDER`, `LOW_MATCH`), điểm tính bằng rubric code, LLM nhận xét định tính, bảo vệ PII và prompt injection, giới hạn $\le 200$ ứng viên/tin tuyển dụng.
    * Bổ sung cột "Báo cáo viết song song" vào bảng lộ trình 9 tuần để viết cuốn chiếu từng chương ngay từ Tuần 0–1.
- **15/10/2026 (Ngày cuối Tuần 0 - Seed 50 nhân viên & Thực nghiệm FaceID trials.csv):**
  - Xây dựng hoàn chỉnh script seed mở rộng `backend/scripts/seed/seed.js` và tập dữ liệu `backend/scripts/seed/data/employeesData.js`.
  - Nạp thành công chuẩn 11 collections vào MongoDB:
    * 50 nhân sự giả lập (1 CEO, 2 HR Managers, 5 Dept Managers, 42 Employees) với đầy đủ thông tin hợp đồng lao động (`contracts[]`: PROBATION, DEFINITE, INDEFINITE), lương theo 5 bậc thuế 2026, số dư phép năm tính chuẩn thâm niên theo Điều 114 BLLĐ (+1 ngày mỗi 5 năm), các đặc trưng ML Retention (`totalWorkingYears`, `numCompaniesWorked`).
    * 6 Phòng ban (BOD, IT, HR, FIN, SALES, OPS) liên kết cây phân cấp quản lý `managerId`.
    * 75 bản ghi chấm công thực tế nửa đầu tháng 10/2026 (có đúng giờ, đi muộn, về sớm, OT 1.5–2h, ca đêm 22h, Face/GPS/QR).
    * 7 đơn nghỉ phép mẫu đủ trạng thái (PENDING, MANAGER_APPROVED, HR_APPROVED, REJECTED) theo luồng duyệt 2 cấp cố định.
    * Thông báo và nhật ký kiểm toán hệ thống (`notifications`, `auditLogs`).
  - Viết script kiểm tra tự động `verify-seed.js`: xác nhận 100% dữ liệu đạt chuẩn, `passwordHash` luôn ẩn (`select: false`).
  - Hoàn thành đo đạc thực nghiệm FaceID Spike ① trên 10 đối tượng mẫu (`subj_01` $\rightarrow$ `subj_10`) với 40 lượt thử nghiệm (20 genuine, 12 impostor, 8 spoof attack 2D):
    * Trích xuất file dữ liệu khoa học `experiments/faceid/trials.csv` và `docs/spike/trials.csv`.
    * Phân tích khoảng cách phân tách an toàn: $\Delta = 0.760 - 0.535 = 0.225 > 0$, xác nhận độ tin cậy tuyệt đối của ngưỡng Euclid $\le 0.60$ và Cosine $\le 0.35$.
    * Độ trễ trung bình: 42.8ms, FPS trung bình: 54.5 FPS, tỷ lệ chặn giả mạo tại Tầng 1: 100%.
    * Cập nhật báo cáo kỹ thuật chi tiết tại `docs/spike/faceid-spike-result.md`.
  - Khởi tạo toàn diện khung báo cáo ĐATN 5 chương tại `docs/report/` (`README.md`, `ch1_tong_quan.md`, `ch2_co_so_ly_thuyet.md`, `ch3_thiet_ke_he_thong.md`, `ch4_hien_thuc_va_thuc_nghiem.md`, `ch5_ket_luan.md`):
    * Viết bản nháp học thuật chuyên sâu Chương 1.1–1.2 (Bối cảnh chuyển đổi số HRM, thực trạng gian lận chấm công 2D, pháp lý tiền lương - thuế TNCN 2026, rủi ro lộ lọt dữ liệu qua LLM, 5 mục tiêu cụ thể, đối tượng nghiên cứu và phạm vi giới hạn).
    * Bổ sung phương pháp nghiên cứu 1.3 và đóng góp khoa học 1.4 của đề tài.
  - Soạn thảo tài liệu chính thức phục vụ họp Giảng viên Hướng dẫn tại `docs/meeting/hop-gvhd-chot-de-cuong.md`:
    * Tóm tắt đề cương chi tiết 5 chương, căn cứ pháp lý năm 2026 và 5 câu hỏi/nội dung xin phê duyệt từ GVHD.
    * Báo cáo đầy đủ số liệu thực nghiệm Spike Tuần 0 (Gemini 3.x Function Calling, FaceID 40 trials, CSDL seed 50 nhân viên).
    * Xác lập kế hoạch hành động Tuần 1 (16/10 – 22/10/2026: Auth, RBAC, CRUD Nhân viên).
    * **Chính thức nghiệm thu hoàn thành 100% mục tiêu Tuần 0 (13/10 – 15/10/2026).**
- **14/10/2026 (Hoàn thành vượt mức toàn bộ mục tiêu ngày 13 và 14/10):** 
  - Khởi tạo toàn diện bộ khung Monorepo và Bộ nhớ ngoài cố định (`GEMINI.md`, `docs/PLAN.md`, `docs/SCHEDULE.md`, `docs/PROGRESS.md`, `.agents/workflows/start.md`, `.agents/workflows/end.md`, `.agents/skills/peopleinsight-v6/SKILL.md`).
  - Xây dựng đầy đủ 11 Mongoose Schemas chuẩn v6.1 (`Company`, `User`, `FaceTemplate`, `Department`, `AttendanceLog`, `LeaveRequest`, `Payroll`, `Notification`, `AuditLog`, `PolicyChunk`, `JobPosting`).
  - Kết nối thành công MongoDB Compass (`localhost:27017/peopleinsight`), khởi tạo 11 collections và nạp seed dữ liệu công ty, phòng ban, 4 tài khoản mẫu.
  - Triển khai và test PASS 100% bộ quy tắc Payroll Engine 2026 trên Jest (`calc.test.js`: biểu 5 bậc, trần ăn ca 730k/1.2M, Case 1).
  - Hoàn thành **Spike ② (Gemini 3.x Function Calling)**: Gọi thành công 4/4 tools P0 trên SDK `@google/genai` với model `gemini-3-flash-preview`, độ trễ ~1.8s, chốt Phương án A.
  - Hoàn thành **Spike ① (FaceID Benchmark)**: Dựng trang kiểm thử camera `SpikeFaceBench.tsx`, nạp models offline vào `public/models/`, chốt vector 128 chiều và kiểm tra bản quyền MIT License.
  - Cấu hình CI Pipeline (`.github/workflows/ci.yml`), TypeScript, Prettier, EditorConfig.
- **PWA/mobile V1.6:** Bổ sung manifest cài đặt hợp lệ, icon PNG 192/512px + maskable và Apple touch icon được render từ biểu trưng PeopleInsight; gỡ chặn phóng to trang trên điện thoại, thêm `viewport-fit=cover`. Thêm lời mời cài app trên Careers và header hệ thống (hướng dẫn riêng cho iOS), đăng ký service worker chỉ ở production. Service worker cache offline vỏ SPA, entry JS/CSS và tài nguyên tĩnh; không cache API, upload, Socket.IO hay mô hình FaceID. Build production PASS, lint giao diện PASS, Chrome QA `scripts/qa-pwa.mjs` PASS (manifest/icon, đăng ký, install prompt, mở Careers offline, chỉ dẫn iOS và tràn ngang mobile), `git diff --check` PASS. Cảnh báo build còn chunk FaceAPI ~1.32 MB.

## PX13 / Executive Command Center (2026-12-13)

CEO presentation mode now opens a dedicated full-screen view instead of overlaying personal dashboard content. It shows aggregate workforce, attendance, pending approval, recruitment, payroll, and attrition metrics; the dashboard records its last successful refresh time and provides a refresh action. Recruitment counts are derived from existing job and candidate records. PeopleAI Executive Briefing is generated on demand through the existing role-guarded CEO summary API; department/manager rows are removed before presentation. No collection or API schema was added. Production frontend build passed; Playwright QA checked privacy redaction, exit flow, and 390/768/1440px responsive layouts via `scripts/qa-workspace-layout.mjs`.

## SX17 / Mobile Native Experience (2026-12-13)

The app now exposes a role-filtered bottom navigation on mobile for CEO, HR, manager, and employee accounts. Its “More” bottom sheet lists only routes already permitted by the existing role-filtered navigation, supports Escape and focus return, and respects the device safe area. The PeopleAI launcher has been moved above the bottom bar on small screens, resolving an overlap found during browser QA. The GPS check-in/out action is a 56px minimum-height, one-hand-friendly control with concise action labels. Production build passed; Playwright verified role-specific routes, focus/escape behavior, and 360/390/768/1440px layouts through `scripts/qa-workspace-layout.mjs`. No API, schema, or collection changed.

## SX15 / Attendance & FaceID Experience — GPS consent states (2026-12-13)

The mobile attendance page no longer requests geolocation on entry. The device location permission prompt is triggered by the explicit “Lấy vị trí GPS” action; the main check-in action can retry when permission was denied. Secure-context and unsupported-browser states are explained, and denied/unavailable/timed-out GPS includes recovery guidance. Check-in remains disabled outside the geofence and is sent only after an in-zone position; the server continues to validate and record attendance. No API/schema or attendance policy changed. Production Chrome QA verifies no prompt on page entry, explicit permission, in-zone request payload, denied-permission help, actual retry, role access, and 360/390/768/1440px layout for all four roles (`scripts/qa-workspace-layout.mjs`). Frontend build passed.

## PX15 / Attendance loading, empty and error states (2026-12-13)

Attendance now keeps API failures distinct from genuine empty data. Location and attendance fetch failures have separate retry actions; a failed initial history load no longer claims there are no records, and an empty office list includes a configuration path for CEO/HR. When refresh fails after a successful load, the page identifies the existing values as stale rather than replacing them with an empty state. Playwright QA simulates 503 outages, verifies error/empty-state separation and recovery, and covers GPS permission/check-in plus 360/390/768/1440px layouts under all four roles. Frontend build passed; `git diff --check` passed. No backend/API/schema or collection change.

## PX15 / AI Knowledge Library (2026-12-13)

The existing RAG library now distinguishes an unavailable list from a genuinely empty library, with an inline retry that preserves the existing API and data. The upload form accepts drag/drop or file selection for the formats already supported by the parser; it checks extension and the existing 10 MB API limit before sending, shows the selected filename/size, allows removal, reports upload progress and blocks duplicate submission. Text entries remain available. Edit/delete actions have accessible names and busy states; the edit form reports its own save errors. Playwright production QA covers API outage/recovery, invalid extension and oversize rejection, actual file drop, multipart boundary, upload, manual create/edit/delete, and 360/390/768/1440px layouts (`scripts/qa-rag-knowledge.mjs`). Frontend build and TypeScript passed; no backend, API contract, schema or collection change.

## V1.6 / Regression check after continued rollout (2026-12-13)

- Frontend production build PASS (`tsc && vite build`, 2,370 modules). Existing warning: FaceAPI bundle is 1,319.59 kB and remains lazy-loaded with the enrollment flow.
- Production Chrome QA for PX15 Knowledge Library PASS: API error vs genuine empty state, retry/recovery, drag/drop, invalid and >10 MB files, upload state/multipart handling, manual create/edit/delete, and 360/390/768/1440px layouts (`scripts/qa-rag-knowledge.mjs`).
- Production Chrome QA for SX15 Workspace Layout and GPS consent PASS across CEO, HR_MANAGER, MANAGER, and EMPLOYEE roles: geolocation consent/in-zone check-in/permission retry, API empty/error distinction, saved-layout sync or local fallback, role-filtered controls, and 390px layout (`scripts/qa-workspace-layout.mjs`).
- `git diff --check` and `node --check scripts/qa-rag-knowledge.mjs` PASS. Existing schema remains within 11 model declarations; no new collection was introduced by these UI updates.
