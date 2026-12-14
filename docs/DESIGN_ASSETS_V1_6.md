# PeopleInsight AI · tài nguyên thiết kế V1.6

Thư viện trong `/design-system` giữ đủ **76 ảnh nhúng** từ tài liệu bàn giao:

| Nhóm | Số lượng | Nguồn hiển thị |
| --- | ---: | --- |
| Tư liệu giao diện và nhận diện | 23 | `frontend/public/images/master-design-v1-6/` |
| Premium Experience PX01–PX20 | 20 | `frontend/public/images/design-reference-v1-6/` |
| Signature Experience SX01–SX24 | 24 | `frontend/public/images/design-reference-v1-6/` |
| Ảnh concept và mockup | 9 | `frontend/public/images/careers/` và `frontend/public/images/master-design-v1-6/` |

Ảnh 68, 72 và 73 được tái sử dụng lần lượt làm ảnh đội ngũ, văn phòng và mockup sản phẩm. Sáu phương án ảnh còn lại được chuyển PNG sang JPEG chất lượng 86. Sáu ảnh logo tham khảo lớn trong nhóm 23 được chuyển JPEG chất lượng 90; các ảnh PNG khác được giữ nguyên để tránh suy giảm chi tiết UI. Tổng dung lượng thư mục tài nguyên mới `master-design-v1-6` khoảng 2,9 MB.

67 ảnh trang trong hai nhóm tài liệu giao diện/PX/SX có thêm bản WebP chất lượng 94, tải ưu tiên qua `<picture>` trong Visual Lab; PNG/JPEG gốc vẫn được giữ làm fallback. Payload 67 ảnh raster giảm từ 4.99 MB xuống 3.72 MB (26%). Tính cả chín ảnh concept WebP đã có, production preview xác nhận 76/76 tư liệu dùng WebP và tải thành công tại 390/768/1440px (`scripts/optimize-design-reference-webp.mjs`, `scripts/qa-art-plan-responsive.mjs`).

Toàn bộ ảnh nhóm người, văn phòng và sản phẩm là concept AI/mockup trong tài liệu, không phải ảnh doanh nghiệp hay screenshot sản phẩm đã xác minh. Giao diện gắn nhãn này cạnh từng ảnh. Ảnh trong thư viện có alt text, `loading="lazy"` và `decoding="async"`; dữ liệu gốc không được dùng làm nội dung CMS công khai.

Thư viện CMS Careers còn có bảy ảnh stock WebP bổ sung để minh họa đội ngũ, văn phòng và hoạt động. Chúng được ghi nguồn trong [CAREER_STOCK_ASSETS.md](CAREER_STOCK_ASSETS.md), giữ nhãn concept và không được trình bày là hình ảnh PeopleInsight.

Recruitment CMS hiện lưu nhận diện cổng tuyển dụng trong subdocument công ty sẵn có: logo doanh nghiệp và màu HEX. API công khai loại logo nằm trong thư viện concept; màu được kiểm tra tương phản 4.5:1 với chữ trắng. Careers và Newsroom dùng chung nhận diện này. Đây là logo/tài sản doanh nghiệp do công ty tải lên hoặc khai báo; không tái sử dụng mockup/logo tham khảo V1.6 như nhận diện thật.

Chín ảnh concept/mockup hiện có thêm bản WebP 0.82 MB, cùng độ phân giải và mã hóa chất lượng 82, giảm tổng payload của chín JPEG nguồn từ 1.33 MB xuống 0.82 MB (giảm 39%). Frontend Careers, Office Concept Tour, CMS picker và Visual Lab dùng WebP; JPEG gốc được giữ lại. Chuyển đổi được dựng bằng Chrome Canvas không thêm dependency (`scripts/optimize-career-images-webp.mjs`). Careers production QA kiểm tra cả chín URL trả `image/webp`, cùng thao tác chọn concept ở CMS; tài nguyên mới vẫn luôn được đánh dấu concept, không được nhận là ảnh doanh nghiệp thật.

## Tài nguyên vector đã dựng trong Visual Lab

- 24 biểu tượng nghiệp vụ dạng khối cầu SVG/CSS, dùng icon Lucide ở tâm (đây là icon có hiệu ứng vật liệu, không phải 24 tranh minh họa raster độc lập).
- 24 cảnh minh họa chức năng SVG/CSS, tách riêng với bộ icon; các biểu đồ/thẻ trong cảnh là hình trang trí, không đại diện dữ liệu thật.
- 8 trạng thái PeopleAI Orb dạng vector.
- 12 tư thế mascot PeopleAI dạng SVG.
- 12 biến thể wallpaper orbital SVG; 3 biến thể đang được dùng ở trang đăng nhập và dashboard.
- 16 trạng thái rỗng/lỗi có mô tả và hành động gợi ý.
- 12 mẫu phản hồi thao tác thành công, cảnh báo và thông tin.
- 20 demo motion truy cập được bằng hover/focus và tôn trọng `prefers-reduced-motion`.
- 8 minh họa phòng ban theo nhóm nghề, render ở Careers khi CMS chưa có ảnh đã duyệt.
- 10 motif onboarding dùng cạnh tài liệu trong Employee Hub và có trang xem trước trong Visual Lab.
- 6 hero artwork vector; Human × AI đang dùng ở Careers. Hero có lớp CSS 3D và parallax theo chuột; đây là hiệu ứng code-native, không phải cảnh Three.js/GLB.

QA Chrome trên viewport 390px xác nhận các nhóm này render đủ số lượng, không tràn ngang hoặc lỗi React; gradient SVG không trùng ID. Đây là thư viện vector/code-native dùng cho giao diện, không được tính là ảnh raster được sản xuất.

Sau khi bổ sung bảng ART01–ART15, Chrome production preview xác nhận đủ 15 nhóm ở 390/768/1440px, không tràn ngang và không có lỗi runtime.

Artwork phòng ban, chức năng, onboarding và hero hiện là vector dựng bằng React/SVG/CSS, không phải ảnh raster hoặc mô hình 3D sản xuất.

Career Hero được kiểm tra trên Chrome production preview ở 390/768/1440px. CTA và bố cục không tràn ngang; con trỏ chuột cập nhật góc nghiêng, cuộn trang đổi vị trí ánh sáng; thiết lập `prefers-reduced-motion` tắt transform và chuyển cảnh về tĩnh. Ảnh chụp kiểm thử được lưu ở `.taste-skill/career-hero-qa/`.

Catalog SX18/V5.0 có đúng 152 mục tiêu theo bảng trong tài liệu: 24 icon nghiệp vụ, 24 minh họa chức năng, 8 phòng ban, 16 empty state, 12 phản hồi, 8 trạng thái Orb, 12 tư thế mascot, 12 nền, 6 hero, 10 onboarding và 20 motion. Các mẫu hiện có trong giao diện dưới dạng React/SVG/CSS/motion; đây là một catalog riêng và các mục có thể dùng chung với nhóm PX18 khi phù hợp.

## PX18 V4.0 · Exclusive Asset Library · 175 mục tiêu

PX18 yêu cầu chín nhóm tài nguyên. Tổng số được tính theo bảng dưới đây; các nhóm V5.0 được tái sử dụng có ghi rõ số mục chọn để đối chiếu, không cộng trùng toàn bộ catalog SX18.

| Nhóm PX18 | Mục tiêu | Tài nguyên trong repository |
| --- | ---: | --- |
| Icon nghiệp vụ SVG | 64 | 64 tệp SVG riêng trong `frontend/public/images/px18/business-icons/`; dữ liệu tên/nhóm/icon ở `frontend/src/data/px18-business-icons.json` |
| Icon nghiệp vụ 3D | 24 | 24 GLB trong ART09 `frontend/public/images/art-v1-6/business-illustrations/` |
| Minh họa chức năng | 20 | Chọn 20 mục từ bộ 24 `FeatureIllustration` dùng trong Visual Lab |
| Empty State | 15 | Chọn 15 mẫu có nội dung/hành động từ bộ 16 |
| Trạng thái AI | 8 | 8 trạng thái PeopleAI Orb |
| Nền thương hiệu | 12 | 12 wallpaper orbital dùng trong ứng dụng và Visual Lab |
| Logo sáng/tối | 6 | 6 tệp SVG ngang, dọc, biểu trưng màu và đơn sắc trong `frontend/public/images/px18/brand-logos/`; một biểu trưng màu dùng ở Careers, Login và sidebar |
| Onboarding | 10 | 10 motif trong Employee Hub và Visual Lab |
| Lottie | 16 | 16 composition JSON độc lập trong `frontend/public/images/px18/lottie/`; manifest ở `frontend/src/data/px18-lottie-assets.json` |
| **Tổng** | **175** | Build visual library tại `/design-system`; player Lottie được tải theo vùng nhìn |

`lottie-web` dùng bản player SVG nhẹ; animation không autoplay khi hệ điều hành bật `prefers-reduced-motion`. QA production `scripts/qa-px18-assets.mjs` kiểm tra số lượng và JSON, render 16 composition, điều khiển phát/tạm dừng, thao tác phát chủ động trong reduced-motion, và layout 360/390/768/1440px. Lệnh tái tạo icon/logo/Lottie: `node scripts/generate-px18-assets.mjs`. Tệp Lottie và SVG được tạo cho PeopleInsight AI, không chứa dữ liệu công ty.

64 SVG icon dùng hình path Lucide được đóng gói dưới giấy phép MIT của `lucide-react`; player là `lottie-web` MIT. Sáu logo và 16 composition là tài nguyên tự dựng trong script. Player được tách khỏi tải ban đầu, bundle light 170 KB minified / 48.60 KB gzip; Vite không còn cảnh báo `eval` từ player.

## Đối chiếu kế hoạch sản xuất ART01–ART15

Bảng ART riêng trong tài liệu có tổng mục tiêu **186**. Nhiều nhóm chủ ý tái sử dụng catalog 152 nên không cộng hai con số thành 338 tài nguyên độc lập. Trạng thái được hiển thị tại `/design-system`:

| Mã | Nhóm | Mục tiêu | Trạng thái trong repository |
| --- | --- | ---: | --- |
| ART01 | Đội ngũ công ty | 12 | 8 ảnh AI và 4 ảnh Unsplash minh họa |
| ART02 | Không gian văn phòng | 12 | 11 ảnh AI và 1 ảnh Unsplash minh họa |
| ART03 | Hoạt động và văn hóa | 16 | 14 ảnh AI và 2 ảnh Unsplash minh họa. 16 SVG được quản lý riêng |
| ART04 | Giới thiệu phòng ban | 8 | Có 8 minh họa React/SVG trên Careers |
| ART05 | Trình diễn HRTech | 16 | Có 16 ảnh chụp route sản phẩm với API demo tổng hợp; không phải dữ liệu doanh nghiệp |
| ART06 | Hero Careers | 6 | Có 6 concept vector; một biến thể đang dùng trên Careers |
| ART07 | PeopleAI Orb | 8 | Có 8 trạng thái CSS đang dùng trong sản phẩm |
| ART08 | PeopleAI Mascot | 12 | Có 12 tư thế SVG đang dùng trong sản phẩm |
| ART09 | Minh họa nghiệp vụ 3D | 24 | Có 24 mô hình low-poly GLB độc lập; Visual Lab preview/xoay bằng WebGL theo yêu cầu và có link tải từng mô hình |
| ART10 | Empty State | 16 | Có 16 mẫu vector có nội dung và hướng xử lý |
| ART11 | Phúc lợi | 12 | Có 12 SVG concept riêng; không dùng để khẳng định quyền lợi công ty đang cung cấp |
| ART12 | Nền thương hiệu | 12 | Có 12 wallpaper orbital SVG; 4 điểm dùng trong ứng dụng |
| ART13 | Tuyển dụng và phỏng vấn | 12 | Có 12 file SVG độc lập cho hành trình ứng tuyển và phỏng vấn |
| ART14 | Đào tạo và Onboarding | 10 | Có 10 motif vector trong Employee Hub |
| ART15 | Banner truyền thông | 10 | Có 10 SVG nền và Campaign Banner Studio để biên tập/preview/xuất SVG/PNG; bản nháp lưu trong careerContent cùng collection Company, copy thực tế cần doanh nghiệp cung cấp và duyệt |

16 cảnh SVG concept ART03 được tạo bằng `scripts/generate-art03-culture-vectors.mjs`; thêm 24 cảnh SVG isometric ART09 và 34 SVG độc lập cho ART11, ART13, ART15. ART09 có 24 mô hình low-poly GLB 2.0 riêng, được tạo bằng Python chuẩn không thêm dependency; mỗi mô hình gồm mesh, vật liệu PBR cơ bản và scene nodes. Visual Lab giữ ảnh SVG để tải nhanh; khi người dùng mở mô hình, trình xem WebGL đọc GLB cục bộ, hỗ trợ kéo/phím mũi tên, đặt lại góc nhìn và không nạp cả bộ cùng lúc. 24/24 file được kiểm tra header/chunk, reference mesh/material, transform, chỉ số tam giác và đường dẫn bằng `scripts/qa-art09-glb.py`; Playwright production QA xác nhận dựng canvas WebGL, xoay bằng chuột/bàn phím, focus/đóng dialog, 24 link tải cùng GLB response hợp lệ ở 390/768/1440px. Screenshot viewer: `.taste-skill/art-pack-qa/art09-webgl-viewer.png`. Các tệp nằm trong `frontend/public/images/art-v1-6/` và có preview trong Visual Lab. Thêm 16 ảnh screenshot ART05 từ production build trên 16 route với API demo. Mười lăm ảnh PNG được tối ưu sang WebP chất lượng 94; tổng payload 16 ảnh giảm từ 1,85 MB xuống 1,31 MB (29%), còn Candidate Passport giữ PNG vì WebP lớn hơn. PNG gốc được giữ làm fallback. Chrome production QA tại 390/768/1440px xác nhận đủ 90/90 ảnh artwork tải và có alt text (16 ART03, 16 ảnh demo ART05 với 15 WebP, 24 preview ART09, 12 ART11, 12 ART13, 10 ART15), không tràn ngang hoặc lỗi runtime. Sáu artwork ART03 được dùng làm fallback có nhãn ở Careers; chúng là vector concept, không phải ảnh hoạt động thật. ART05 được gắn nhãn ảnh demo; ART09 là mô hình low-poly GLB xem/xoay trong WebGL và tải riêng; ART11 ghi nhãn concept; ART15 không chứa copy hoặc dữ kiện chiến dịch. Ảnh nhân viên/văn phòng/hoạt động thật và nội dung banner vẫn cần được doanh nghiệp duyệt trước khi xuất bản. 76 ảnh nhúng vẫn giữ vai trò tham khảo/concept như đã chú thích.

Campaign Banner Studio tại `/design-system` cho phép biên tập đủ 10 template ART15, preview nội dung, tải SVG nền có copy đã escape hoặc PNG 1280×440. Draft được CEO/HR lưu, mở lại, cập nhật và xóa trong `Company.settings.careerContent.campaignBanners`; endpoint có role guard, giới hạn schema, audit chỉ ghi số lượng và public Careers API không trả draft. Career CMS update không xóa draft nếu client cũ bỏ qua trường mới. Việc tải tệp không tự xuất bản nội dung. Chrome QA xác nhận CRUD draft, reload, preview, tệp SVG/PNG và responsive ở 390/1440px. Copy và dữ liệu chiến dịch cụ thể vẫn phải do doanh nghiệp cung cấp, kiểm tra và duyệt.

Employee Hub CMS cũng hỗ trợ ảnh đã duyệt cho sự kiện và tài liệu onboarding. Ảnh nằm cùng dữ liệu nội dung trong `Company.settings.employeeHub`, được đưa lên bằng `POST /api/companies/assets` (Cloudinary tenant-scoped), có xem trước trong CMS và chỉ hiển thị trên Dashboard sau khi mục nội dung được xuất bản. Chrome QA kiểm tra upload multipart và bố cục tại 390/768/1440px; screenshot tại `.taste-skill/employee-hub-assets-qa/`.

Recruitment CMS có thư viện media tối đa 40 ảnh trong `Company.settings.careerContent.mediaGallery`. Mỗi ảnh thuộc nhóm đội ngũ, văn phòng hoặc văn hóa, cần tiêu đề/alt text, nguồn ảnh `COMPANY`/`CONCEPT` và cờ duyệt riêng. Public Careers API chỉ trả mục đã duyệt; giao diện giữ nhãn nguồn cho ảnh doanh nghiệp và concept. Nhóm chưa có ảnh doanh nghiệp sẽ dùng concept có nhãn; hoạt động/văn hóa có 16 fallback SVG concept riêng, Careers hiển thị sáu hình ban đầu và cho phép mở rộng hoặc thu gọn đủ 16. Chrome QA xác nhận luồng mở/thu gọn ở 390/768/1440px; test tích hợp kiểm tra publish/filter/validation, còn browser QA kiểm tra public gallery và upload/duyệt/lưu CMS. 40 prompt đã chuẩn bị tại `output/imagegen/careers-v1-6-prompts.jsonl`. Đã thử lại đúng batch CLI `gpt-image-2` bằng khóa cấu hình trong `backend/.env`; API tiếp tục trả 429 `no credits remaining` ở các yêu cầu đầu tiên, nên batch dừng và `output/imagegen/careers-v1-6/` hiện có 0 ảnh. Không dùng ảnh thay thế giả làm tư liệu doanh nghiệp.

CMS media gallery tích hợp thư viện thumbnail để HR chọn trực tiếp concept đội ngũ/văn phòng từ tài liệu và 16 SVG văn hóa đã có. Việc chọn thư viện tự đặt nguồn ảnh `CONCEPT`; lựa chọn `COMPANY` bị vô hiệu hóa với tài nguyên ở thư mục concept đã biết, và API cũng từ chối nếu client gửi nhãn sai. Gallery office tour và ảnh bìa giữ luồng picker hiện có. Backend integration test xác nhận public media giữ nguồn concept và từ chối các đường dẫn nội bộ/HTTPS thuộc thư viện concept khi bị khai là ảnh thật; Chrome QA kiểm tra chọn path/nguồn, tiếp tục upload/duyệt/sắp xếp/lưu và responsive.

Product Universe được quản trị bằng tối đa 12 mục trong cùng subdocument Careers. HR có thể lưu bản nháp hoặc xuất bản, nhập nhóm/mô tả/liên kết HTTPS, chọn ảnh concept hoặc ảnh doanh nghiệp, và sắp thứ tự; public API chỉ trả nội dung đã xuất bản, tự gắn nhãn concept cho thư mục artwork và fail-closed với liên kết không phải HTTPS. Khi chưa cấu hình sản phẩm, Careers tiếp tục hiển thị ba năng lực PeopleInsight đang có. Integration test xác nhận draft filtering, provenance, ID trùng và URL validation; Chrome QA public/CMS ở 390/768/1440px PASS. Không thêm collection.

PWA/mobile V1.6 bổ sung manifest cài đặt hợp lệ, biểu trưng PeopleInsight dạng SVG cùng bộ PNG 192/512px, maskable và Apple touch icon; nút cài app xuất hiện ở Careers/header ứng dụng và hướng dẫn Safari trên iOS. Service worker chạy production, precache shell + entry JS/CSS, cache-first cho tài nguyên tĩnh và network-first cho điều hướng; API, uploads, Socket.IO và models được bỏ qua để không cache dữ liệu nghiệp vụ/nhạy cảm. Đã bỏ giới hạn zoom cưỡng bức trên viewport di động. Chrome QA production xác nhận manifest/icon, active service worker, install prompt mô phỏng, mở Careers offline, hướng dẫn iOS và không tràn ngang ở 390px; build và lint giao diện PASS.

PX08 Interview Hub lấy lịch từ hồ sơ ứng viên đã xếp lịch, có lịch tháng, đổi tháng, chọn ngày, tổng số hẹn trong ngày và chế độ agenda sắp theo thời gian. Dialog mời phỏng vấn có gợi ý khung 60 phút dựa trên các cuộc hẹn đã lưu cùng tenant, bỏ cuối tuần và các khung bị trùng; HR vẫn chọn và xác nhận thủ công trước khi gửi. Giao diện nói rõ đây chưa phải đồng bộ Google/Outlook và không bảo đảm tình trạng lịch bên ngoài. Mỗi cuộc hẹn mở lại hồ sơ để giữ nguyên nghiệp vụ hiện hành; không thêm field/collection hoặc tự đổi trạng thái. Backend kiểm quyền CEO/HR và xung đột; browser QA chọn gợi ý, kiểm tra bàn phím, event, lịch/agenda và responsive 390/768/1440px.

Learning bổ sung chức năng lộ trình học trong Employee Hub hiện có: HR/CEO quản trị lộ trình, bài học, liên kết tài liệu, thứ tự và trạng thái xuất bản; nhân viên xem nội dung và cập nhật tiến độ theo tài khoản. Nội dung dùng subdocument trong `Company.settings.employeeHub`, tiến độ riêng lưu ở `User.completedLearningItems` có `select:false`; route cập nhật lấy user từ JWT, tenant-scoped và kiểm tra bài học đã publish. Không thêm collection; API cập nhật Employee Hub cũ không gửi trường `learningPaths` vẫn bảo toàn lộ trình đã lưu. Backend test xác nhận nháp/IDOR và quyền riêng tư; Chrome QA production ở 390/768/1440px kiểm tra CMS tạo lộ trình và dashboard hoàn tất bài học.

SX16 Premium Payslip có nút in từ phiếu lương đã được phân quyền hiện hành. Chế độ in A4 chỉ hiển thị phiếu đang mở, bỏ giới hạn chiều cao/cuộn và ẩn nút modal cũng như nội dung ứng dụng khác; dữ liệu và phép tính vẫn lấy từ bản ghi lương hiện tại. QA production Chrome tạo PDF tại viewport 360/390/1440px, xác nhận vùng in không lộ trang nền. Trong cùng lượt QA, phát hiện và sửa nút “Xem phiếu lương” ở thẻ mobile để mở modal đúng như bản desktop.

SX07 Premium Job Cards hiện mở rộng toàn bộ mô tả/yêu cầu ngay trên thẻ và cho phép lưu vị trí vào shortlist cục bộ. Chỉ ID tin tuyển dụng công khai được lưu trong trình duyệt; không thêm API hoặc lưu dữ liệu ứng viên. Có thể bật bộ lọc vị trí đã lưu, bỏ lưu và thấy empty state có hành động quay lại danh sách; tin không còn mở được tự loại khỏi shortlist sau khi danh sách công khai tải thành công. Chrome QA xác nhận lưu qua tải lại, bộ lọc kinh nghiệm, giới hạn so sánh và mở ứng tuyển tại 360/390/768/1440px.

SX13 Digital Employee Identity bổ sung timeline hồ sơ từ ngày vào làm và các ngày hiệu lực hợp đồng trong dữ liệu đã có. Chỉ trình bày loại hợp đồng và trạng thái; không đưa số hợp đồng hoặc lương vào timeline. Vì hệ thống chưa lưu sự kiện đổi chức danh/phòng ban, giao diện nêu rõ giới hạn này thay vì mô phỏng lịch sử thăng tiến. QA production mở User Detail và xác nhận các mốc công tác, tránh lộ thông tin lương/hợp đồng, không tràn ngang tại 360/390/768/1440px.

SX06 Miniature Office World hiện có sáu vùng concept có thể chọn bằng pointer hoặc bàn phím; tên/mô tả vùng được cập nhật trong live status. Nhãn concept được giữ nguyên và nội dung mô tả tránh khẳng định tiện ích hoặc mặt bằng doanh nghiệp thật. Chrome QA 360/390/768/1440px kiểm tra chọn vùng, phím Enter và tràn ngang.

SX14 Interactive Organization giữ nguyên cây hai cấp, lưới thẻ và truy cập danh sách nhân sự theo backend RBAC. Bổ sung zoom 80–120%, mở/thu đồng loạt nhánh đang xem, và lọc nhánh con chính xác theo truy vấn; nhánh toggle có trạng thái `aria-expanded`, các dòng mở danh sách thành viên trong grid là button bàn phím được. Không thay API/schema. Chrome QA mock 360/768/1440px xác nhận tìm kiếm không hiện sibling không khớp, zoom, mở/thu nhánh và responsive.

PeopleAI contextual prompts được đối chiếu với intent và role guard backend. Thêm `recruitment_summary` cho CEO và HR_MANAGER, truy vấn đúng tenant và chỉ trả tổng số tin tuyển dụng mở cùng số hồ sơ theo trạng thái; không đưa PII hoặc nội dung CV vào LLM hay phản hồi. MANAGER và EMPLOYEE không có tool và bị backend từ chối. Báo cáo nghỉ phép phòng ban không còn số liệu mẫu khi dữ liệu rỗng/truy vấn lỗi; số đơn, trạng thái, quân số active và OT được lấy từ các hồ sơ tenant hiện có, đồng thời MANAGER không thể đổi departmentId để xem bộ phận khác. Số dư phép cá nhân dùng field annualRemaining/sickRemaining đã lưu và không cộng trùng seniority bonus. Tổng hợp chấm công cá nhân dùng log và đơn đã duyệt theo khoảng ngày hợp lệ, không nội suy ngày công chuẩn, tỷ lệ hoặc phân bổ giờ OT. Màn hình hồ sơ giải thích cục bộ rằng điểm ATS-lite chỉ so khớp từ khóa; nút PeopleAI điền câu hỏi chung, không kèm dữ liệu ứng viên và không tự gửi. Gợi ý lịch phỏng vấn mới lấy slot nội bộ không trùng nhưng vẫn cần HR xác nhận thủ công; chưa đồng bộ lịch ngoài. Chrome production QA mô phỏng CEO, HR_MANAGER, MANAGER và EMPLOYEE tại 390px, xác nhận chip xuất hiện đúng quyền và có thể điền ô soạn (`scripts/qa-peopleai-context-prompts.mjs`); chatbot integration PASS 19/19.

SX15 Workspace Layout được kiểm tra qua luồng đọc/lưu API theo tài khoản và trạng thái dự phòng trên thiết bị. UI thông báo trạng thái đồng bộ; bản chưa đồng bộ được giữ lại khi API đọc hoạt động trở lại nhưng bản ghi máy chủ chưa đổi. Tùy chọn bảng lương doanh nghiệp ẩn với vai trò không được xem khối đó; sắp xếp của người dùng khác bỏ qua widget này và vẫn đổi thứ tự các khối đang thấy. Chrome production QA CEO/Employee/Manager ở 390px bao gồm sắp xếp thực tế, khởi động lại trang và lỗi lưu; backend workspace preferences suite 8/8 PASS.


Candidate Portal bổ sung tiến trình tuyển dụng dựa trên trạng thái thực trong hồ sơ ứng tuyển. Các giai đoạn APPLIED/SCREENED/INTERVIEW/OFFER được trình bày theo thứ tự và đánh dấu bước hiện tại; REJECTED có trạng thái kết thúc riêng. Cập nhật mới lưu `statusHistory[]` và `changedAt` trong candidate subdocument của `JobPosting`, ghi khi tạo hồ sơ hoặc khi CEO/HR đổi trạng thái; portal chỉ trả các mốc qua phiên candidate đã xác thực. Hồ sơ cũ không bị gán ngày giả: nếu chưa có lịch sử, portal thông báo chưa lưu mốc; khi có chuyển trạng thái tiếp theo, các mốc cũ chỉ được dựng từ ngày nộp và ngày ATS sàng lọc đã lưu, nếu có. Chrome production QA trên ứng viên INTERVIEW và REJECTED kiểm tra dữ liệu thời gian ở 390/768/1440px; API test xác nhận thay đổi trạng thái chỉ nằm trong collection hiện có (`scripts/qa-candidate-portal-accessibility.mjs`).

PX07/SX08 Application Studio trên Careers hỗ trợ kéo/thả hoặc chọn PDF/DOC/DOCX, giới hạn 10 MB; PDF được xem trước tạm qua object URL cục bộ. Ứng viên có thể lưu bản nháp theo vị trí trong `sessionStorage`; chỉ dữ liệu trường biểu mẫu được lưu, không lưu bytes CV hoặc gửi API trước khi nộp. Khi khôi phục bản nháp có tệp, UI nhắc chọn lại tệp. Màn hình xác nhận hiển thị liên hệ, CV, kỹ năng và giới thiệu. Chrome production QA kiểm tra kéo/thả, preview, lưu/khôi phục và responsive 360/390/768/1440px. Smart Fill nay trích xuất PDF/DOCX tạm trong bộ nhớ, không ghi DB, có rate limit và giới hạn 10 MB; gợi ý chỉ được điền sau khi ứng viên xác nhận. API signature negative tests, frontend build và lint:ui PASS. CV Assistant có checklist minh bạch từ các trường và từ khóa, không chấm năng lực hoặc tự sửa CV; Chrome QA Careers mock xác nhận hiển thị gợi ý, checklist, thao tác xác nhận/áp dụng và responsive 360/390/768/1440px.


## PX07 / Career Passport portfolio links (2026-12-13)

Application Studio and Candidate Portal now support up to 10 named HTTPS references per application, categorized as website, GitHub, video, product, or other. Links are reviewed before submission, included in the per-tab draft, and remain editable through the verified candidate session. They are stored inside the existing `JobPosting.candidates` subdocument; no collection is added. Backend rejects malformed or unsafe links.


## PX08 / Interview Calendar export (2026-12-13)

Candidates and HR can download a calendar entry for an already scheduled interview. The ICS generator treats stored times as Vietnam ICT, exports UTC timestamps, escapes text fields and folds UTF-8 lines. It uses an editable 60-minute default because interview duration is not recorded. The feature reads existing application data and adds no API field or collection. Chrome QA covers candidate and HR entry points at 390/768/1440px.


## PX08 / Interview preparation update (2026-12-13)

For scheduled online interviews, Candidate Portal displays an HR-supplied HTTPS join URL and an explicit camera/microphone check. Browser permission is requested only from a button press. Video preview and microphone level stay local; streams stop when the candidate stops the check or leaves the screen. The experience does not record or upload media and does not change interview state.

PX13 Executive Command Center mở thành màn hình trình chiếu riêng toàn màn hình cho CEO. Màn hình chỉ hiển thị tổng số nhân sự, chấm công, đơn chờ, tuyển dụng, quỹ lương và dự báo biến động; hiển thị thời điểm cập nhật gần nhất và nút làm mới. AI Executive Briefing gọi summary CEO hiện có theo yêu cầu; bảng phòng ban/người phụ trách được lược bỏ trước khi trình chiếu. QA production xác nhận không lộ danh sách tác vụ cá nhân hoặc tên quản lý và không tràn ngang tại 390/768/1440px.

SX17 Mobile Native Experience được mở rộng cho cả CEO, HR, quản lý và nhân viên: thanh điều hướng đáy hiển thị Trang chủ, Chấm công, Đơn từ và bảng Mở rộng; nội dung bảng này lấy từ menu đã lọc quyền theo vai trò. Bảng mở từ đáy có thể đóng bằng Escape, trả focus về nút mở và tính phần safe area. Nút PeopleAI được nâng khỏi thanh đáy để không che thao tác; nút GPS vào/tan ca có chiều cao chạm tối thiểu 56px và nhãn ngắn. Browser QA kiểm tra quyền route, bàn phím và kích thước 360/390/768/1440px.

SX15 GPS consent states được cải thiện trên trang chấm công: không xin quyền vị trí khi vừa mở trang; chỉ hỏi sau thao tác lấy vị trí. Khi quyền bị từ chối, giao diện có hướng dẫn bật lại và cho thử lại; tình huống thiếu hỗ trợ, HTTPS không an toàn, GPS timeout hoặc không có tín hiệu có lời giải thích riêng. Chỉ sau khi thiết bị trả vị trí trong geofence, người dùng mới gửi thao tác vào/tan ca; server giữ nguyên xác minh và ghi nhận. QA Chrome kiểm tra cả bốn vai trò, payload GPS, retry thật và responsive 360/390/768/1440px.

PX15 bổ sung trạng thái tải/lỗi riêng cho lịch sử chấm công và địa điểm. Lỗi API có thông báo và nút thử lại; chỉ API tải thành công với danh sách rỗng mới được trình bày là chưa có dữ liệu. Nếu tải lại thất bại sau khi đã có dữ liệu, giao diện báo đang giữ dữ liệu cũ; danh sách địa điểm rỗng có lối sang cấu hình cho CEO/HR. QA giả lập 503 và xác nhận thông báo lỗi, retry, empty state sau khi khôi phục; đồng thời kiểm tra responsive và chấm công GPS theo bốn vai trò.

PX15 Kho tri thức AI giữ nguyên API và parser hiện có, đồng thời hoàn thiện trạng thái người dùng: lỗi tải danh sách tách khỏi kho rỗng và có retry; tệp PDF/DOCX/DOC/TXT được kéo-thả hoặc chọn, kiểm tra phần mở rộng/kích thước 10 MB, xem tên/dung lượng, bỏ tệp và theo dõi upload. Form nhập tay, sửa và xóa vẫn dùng dữ liệu hiện tại; thao tác sửa/xóa có nhãn truy cập, trạng thái bận và báo lỗi tại đúng vùng. QA production kiểm tra lỗi API/khôi phục, tệp sai/ quá cỡ, kéo-thả thật, multipart boundary, tạo/sửa/xóa và 360/390/768/1440px. Không thêm endpoint hoặc collection.

Bổ sung 3 ảnh concept AI WebP mới (`1344×756`, chất lượng 82, không chữ/logo/watermark) vào thư mục `frontend/public/images/art-v1-6/` (1 ảnh `team-concepts/art01-welcome-teammate.webp` cho ART01 và 2 ảnh `office-concepts/art02-open-tech-office.webp`, `art02-collaboration-nook.webp` cho ART02); batch sinh thêm dừng khi hết hạn mức API ảnh (429). Cả 3 ảnh được đưa vào Visual Lab và Career Asset Picker với nhãn `CONCEPT` bắt buộc ở backend (`isBundledConceptAsset`), không được dùng làm ảnh doanh nghiệp thật. Trong lượt QA toàn diện sau build production, phát hiện và sửa lỗi thiếu optional chaining (`careerContent?.brand?.logoUrl`, `accentColor`, `hero.*`, `departmentHighlights?.find`) trên `LandingPage.tsx` khiến trang Careers rơi vào ErrorBoundary khi payload thiếu trường `brand`. Visual Lab QA (`qa-art-plan-responsive.mjs`) xác nhận đủ 93/93 ảnh ART (gồm 1 ART01 + 2 ART02 WebP mới), 76/76 ảnh tham khảo WebP, 24 GLB WebGL tại 390/768/1440px; `qa-office-world.mjs`, `qa-career-media-gallery.mjs`, `qa-campaign-banner-composer.mjs`, `qa-theme-contrast.mjs`, `qa-pwa.mjs`, `qa-px18-assets.mjs`, `qa-employee-hub-assets.mjs` (bao gồm `LearningPage`) và `lint:ui` đều PASS.

## Bộ ảnh Careers và video giới thiệu V1.6

Đã thêm 23 ảnh WebP trong các thư mục `team-concepts`, `office-concepts` và `culture-concepts` thuộc `frontend/public/images/art-v1-6/`. Danh mục và mô tả tiếng Việt nằm trong `frontend/src/components/careers/editorialPhotos.ts`. CMS có đủ 40 ảnh raster minh họa riêng biệt cho ba nhóm khi tính cả các ảnh đã có. Đây là ảnh AI và ảnh stock. Vẫn cần tư liệu được doanh nghiệp duyệt để xác nhận nhân sự và địa điểm thực tế.

Phim `frontend/public/media/peopleinsight-v16.mp4` dài 24 giây, dùng ảnh minh họa ở hai cảnh đầu và cuối, ảnh giao diện ART05 với dữ liệu mẫu, chữ tiếng Việt và nhạc nền tổng hợp. Có ảnh bìa WebP và phụ đề WebVTT cùng tên. Phim chỉ phát theo yêu cầu. Để dựng lại, đặt biến môi trường `FFMPEG_PATH` trỏ đến FFmpeg hỗ trợ H.264 và AAC, sau đó chạy `node scripts/render-careers-film.mjs` từ thư mục gốc với Chrome và Playwright.

Trong CMS, trường video riêng của mỗi sản phẩm nhận URL HTTPS. Đường dẫn trực tiếp MP4 hoặc WebM sử dụng trình phát trên trang khi người xem mở. Các liên kết khác mở riêng. Khi thay đổi liên kết, cần xác nhận lại quyền công khai. API chỉ trả video của sản phẩm đã xuất bản và được duyệt. Công nghệ và tên đội ngũ là trường tùy chọn. Dữ liệu dùng lại `Company.settings.careerContent.products`.
