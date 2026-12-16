---
name: PeopleInsight AI
description: Hệ thống nhân sự kết nối con người và công nghệ bằng trải nghiệm rõ ràng, thân thiện.
colors:
  indigo: "#635BFF"
  indigo-text: "#4F46E5"
  emerald: "#10B981"
  emerald-text: "#047857"
  sky: "#0EA5E9"
  cloud: "#F6F8FC"
  white: "#FFFFFF"
  surface-muted: "#EEF2F7"
  ink: "#0F172A"
  muted: "#5B6474"
  line: "#E2E8F0"
  rose: "#F43F5E"
  amber: "#F59E0B"
typography:
  display:
    fontFamily: "Inter, Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "clamp(2.55rem, 5.2vw, 4.6rem)"
    fontWeight: 700
    lineHeight: 1.13
  headline:
    fontFamily: "Inter, Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.3
  title:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: 1.5
  body:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 600
    lineHeight: 1.4
rounded:
  control: "10px"
  surface: "14px"
  feature: "24px"
  career-hero: "30% 6% 30% 6% / 40% 8% 40% 8%"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.indigo}"
    textColor: "{colors.white}"
    rounded: "{rounded.control}"
    padding: "6px 16px"
    height: "38px"
  button-secondary:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "6px 14px"
    height: "38px"
  card:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.surface}"
    padding: "16px"
  input:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "6px 12px"
    height: "38px"
---

# Design System: PeopleInsight AI

## Overview

**Creative North Star: “Human × Technology — công nghệ phục vụ con người”**

PeopleInsight AI dùng công nghệ để làm các quy trình nhân sự dễ hiểu và dễ thao tác. Giao diện ưu tiên nội dung rõ ràng, chữ dễ đọc, trạng thái có ý nghĩa và chuyển động vừa đủ để chỉ dẫn người dùng.

Hệ thống giữ hai sắc thái có chủ đích: Indigo cho giao diện nội bộ và Emerald cho Career. Cổng ứng viên dùng cùng ngôn ngữ chữ và bề mặt sáng, đồng thời dành không gian cho hình ảnh con người và linh vật PeopleAI. Các khu vực có thể khác màu và nhịp trình bày theo nhiệm vụ, nhưng phải giữ nhận diện PeopleInsight và cách tương tác nhất quán.

**Key Characteristics:**
- Indigo nội bộ, Emerald Career; nền trung tính giúp nội dung nổi bật.
- Be Vietnam Pro cho nội dung tiếng Việt; Inter hỗ trợ tiêu đề lớn.
- Bố cục thích ứng từ màn hình rộng đến điện thoại.
- Chuyển động tôn trọng cài đặt giảm chuyển động của thiết bị.

## Colors

Indigo là màu nhận diện cho ứng dụng nhân sự; Emerald tạo dấu hiệu riêng cho tuyển dụng; nền trắng, xám xanh và màu chữ đậm duy trì độ rõ.

### Primary
- **AI Indigo** (#635BFF): Nút chính, trạng thái chọn và điểm nhấn trong dashboard.
- **Career Emerald** (#10B981): Màu chính của khu vực tuyển dụng và trạng thái thành công.

### Secondary
- **Indigo Text** (#4F46E5): Chữ nhấn Indigo cần độ tương phản cao hơn.
- **Emerald Text** (#047857): Chữ và biểu tượng Emerald trên nền sáng.
- **Sky Blue** (#0EA5E9): Điểm nhấn phụ, thông tin và trạng thái trung tính.

### Neutral
- **Cloud White** (#F6F8FC): Nền trang sáng mặc định.
- **Pure White** (#FFFFFF): Thẻ và vùng nhập liệu.
- **Soft Slate Surface** (#EEF2F7): Bề mặt phụ và trạng thái hover nhẹ.
- **Deep Slate** (#0F172A): Nội dung chính.
- **Muted Slate** (#5B6474): Nội dung phụ.
- **Quiet Border** (#E2E8F0): Viền và đường phân cách.
- **Rose** (#F43F5E) và **Amber** (#F59E0B): Trạng thái lỗi/nguy hiểm và cảnh báo.

### Named Rules
**The Two Worlds Rule.** Dùng Indigo trong ứng dụng nội bộ và Emerald trong Careers theo theme của khu vực; không trộn hai màu thành hai màu chính cạnh tranh trên cùng một màn hình.

## Typography

**Display Font:** Inter, Be Vietnam Pro, system-ui, sans-serif
**Body Font:** Be Vietnam Pro, system-ui, sans-serif
**Label/Mono Font:** JetBrains Mono, ui-monospace, monospace khi cần hiển thị mã hoặc dữ liệu kỹ thuật.

**Character:** Chữ không chân hiện đại, thân thiện và rõ dấu tiếng Việt. Careers có thể dùng Georgia/Times New Roman cho chữ nhấn nghiêng trong tiêu đề giới thiệu, như một chi tiết riêng của khu vực này.

### Hierarchy
- **Display** (700, `clamp(2.55rem, 5.2vw, 4.6rem)`, line-height 1.13): Tiêu đề lớn ở phần mở đầu Careers.
- **Headline** (700, 24px, line-height 1.3): Tiêu đề trang hoặc thẻ nội dung quan trọng.
- **Title** (600, 16px, line-height 1.5): Tiêu đề khu vực và nhãn hành động.
- **Body** (400, 14px, line-height 1.6): Nội dung giao diện và hướng dẫn.
- **Label** (600, 12px, line-height 1.4): Nhãn ngắn, trạng thái và thông tin phụ.

## Layout

Ứng dụng nội bộ dùng bố cục dashboard có mật độ thông tin cao hơn và điều hướng theo chức năng. Careers và cổng ứng viên dùng khoảng thở lớn hơn, nội dung giới thiệu và thao tác chính được tách rõ. Bố cục co giãn theo breakpoint Tailwind đang dùng: sm 640px, md 768px, lg 1024px, xl 1280px. Trên màn hình nhỏ, cột nội dung xếp dọc, vùng thao tác giữ chiều rộng khả dụng và không tạo cuộn ngang.

Nhịp khoảng cách dựa trên lưới 4px; các bước thường dùng là 8px, 16px, 24px và 32px. Ưu tiên căn lề và khoảng trống để phân nhóm thay cho việc thêm nhiều đường kẻ.

## Elevation & Depth

Hệ thống kết hợp lớp màu nền, viền mảnh và bóng nhẹ. Thẻ mặc định nổi vừa đủ để phân biệt khỏi nền; bóng rõ hơn dành cho menu nổi, hộp thoại hoặc nội dung cần đứng trước. Careers có thể dùng ảnh, lớp màu và chiều sâu của PeopleAI để tạo điểm nhấn.

### Shadow Vocabulary
- **Card** (`0 1px 3px rgba(0,0,0,0.05), 0 1px 2px rgba(0,0,0,0.03)`): Thẻ nội dung ở trạng thái nghỉ.
- **Hard** (`0 1px 3px 0 rgba(0,0,0,0.05), 0 1px 2px -1px rgba(0,0,0,0.05)`): Bề mặt nhỏ cần tách nhẹ.
- **Hard Large** (`0 10px 15px -3px rgba(0,0,0,0.07), 0 4px 6px -4px rgba(0,0,0,0.05)`): Menu nổi và hộp thoại.

## Shapes

Điều khiển dùng góc 10px; thẻ dùng 14px; vùng nội dung lớn có thể dùng 24px. Ảnh mở đầu Careers dùng đường viền bất đối xứng đã định nghĩa trong `.career-hero-scene`. Viền dùng màu `--line`; trạng thái focus-visible dùng viền ngoài 2px theo màu focus hiện hành.

## Components

Các điều khiển có kích thước gọn và trạng thái phản hồi rõ. Nút chính dùng màu theme của khu vực; nút phụ giữ nền trắng và viền nhẹ.

### Buttons
- **Shape:** Góc 10px; chiều cao tối thiểu 38px.
- **Primary:** Nền `--primary`, chữ `--on-primary`, padding 6px 16px; hover tăng sáng nhẹ, nhấn dịch xuống 1px.
- **Secondary:** Nền trắng, chữ màu nội dung, viền `--line`, padding 6px 14px; hover dùng `--surface-2`.
- **Focus:** Dùng focus-visible 2px theo màu focus theme.

### Chips
- **Style:** Nền và chữ lấy từ màu trạng thái hoặc màu theme, bo tròn theo kích thước ngắn.
- **State:** Trạng thái đang chọn phải phân biệt bằng màu và trạng thái tương tác, không chỉ dựa vào màu.

### Cards / Containers
- **Corner Style:** 14px cho card; 24px cho vùng nội dung lớn.
- **Background:** `--surface`; viền `--line`; bóng card nhẹ.
- **Internal Padding:** Theo nhịp 16px, 24px hoặc 32px tùy độ quan trọng.

### Inputs / Fields
- **Style:** Chiều cao tối thiểu 38px, nền trắng, viền `--line`, góc 10px, padding 6px 12px.
- **Focus:** Viền đổi theo `--primary` và vòng focus nhẹ.
- **Error / Disabled:** Dùng màu trạng thái tương ứng và hiển thị lời giải thích ngắn.

### Navigation
- Dashboard ưu tiên điều hướng chức năng và thông tin đang chọn.
- Careers giữ màu Emerald và nội dung hướng ứng viên.
- Cổng ứng viên giữ đầu trang tối giản, đưa đăng nhập và việc làm về đúng vị trí dễ thấy.
- Trên màn hình nhỏ, điều hướng phải có vùng chạm đủ lớn và không che nội dung chính.

### PeopleAI
Quả cầu PeopleAI là điểm nhận diện hỗ trợ, không thay thế tiêu đề hay thao tác chính. Chuyển động dùng các token `--ease-ui`, `--ease-enter` và các thời lượng chuyển động hiện hành; phải tắt hoặc giảm khi thiết bị yêu cầu `prefers-reduced-motion`.

## Do's and Don'ts

### Do:
- **Do** dùng màu theo theme nội bộ hoặc Career thay vì tự chọn màu chính cho từng trang.
- **Do** dùng Be Vietnam Pro cho nội dung tiếng Việt để dấu và nhịp chữ nhất quán.
- **Do** dùng bề mặt, khoảng cách và phân cấp chữ để nhóm nội dung.
- **Do** giữ trạng thái focus-visible và hỗ trợ giảm chuyển động.
- **Do** kiểm tra bố cục ở desktop, tablet và điện thoại.

### Don't:
- **Don't** hiển thị Indigo và Emerald như hai màu chính cạnh tranh trong cùng một khu vực.
- **Don't** dùng chữ xám nhạt cho nội dung cần đọc hoặc trạng thái chỉ biểu đạt bằng màu.
- **Don't** thêm bóng nặng vào mọi thẻ.
- **Don't** dùng chuyển động lặp liên tục khi không truyền đạt trạng thái hoặc phản hồi.
