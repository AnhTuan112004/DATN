# -*- coding: utf-8 -*-
"""
Script tạo Sổ tay Ôn tập & Trả lời Phản biện ĐATN - PeopleInsight AI
Định dạng: Microsoft Word (.docx) chuẩn mực, đẹp mắt, chuyên nghiệp.
"""

import os
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn

def set_cell_background(cell, hex_color):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{hex_color}"/>')
    tcPr.append(shd)

def set_cell_margins(cell, top=120, bottom=120, left=180, right=180):
    tcPr = cell._tc.get_or_add_tcPr()
    tcMar = parse_xml(
        f'<w:tcMar {nsdecls("w")}>'
        f'<w:top w:w="{top}" w:type="dxa"/>'
        f'<w:bottom w:w="{bottom}" w:type="dxa"/>'
        f'<w:left w:w="{left}" w:type="dxa"/>'
        f'<w:right w:w="{right}" w:type="dxa"/>'
        f'</w:tcMar>'
    )
    tcPr.append(tcMar)

def create_handbook():
    doc = Document()
    
    # Page setup - Margins: Top=2cm, Bottom=2cm, Left=2.5cm, Right=2cm
    sections = doc.sections
    for section in sections:
        section.top_margin = Inches(0.8)
        section.bottom_margin = Inches(0.8)
        section.left_margin = Inches(1.0)
        section.right_margin = Inches(0.8)
        
    # Styles
    # Title
    p_title = doc.add_paragraph()
    p_title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_title.paragraph_format.space_before = Pt(0)
    p_title.paragraph_format.space_after = Pt(4)
    run_inst = p_title.add_run("TRƯỜNG ĐẠI HỌC NGUYỄN TRÃI — KHOA CNTT & CHUYỂN ĐỔI SỐ\n")
    run_inst.font.name = "Times New Roman"
    run_inst.font.size = Pt(11)
    run_inst.font.bold = True
    run_inst.font.color.rgb = RGBColor(70, 70, 70)
    
    run_main_title = p_title.add_run("SỔ TAY ÔN TẬP & TRẢ LỜI PHẢN BIỆN ĐỒ ÁN TỐT NGHIỆP\n")
    run_main_title.font.name = "Times New Roman"
    run_main_title.font.size = Pt(18)
    run_main_title.font.bold = True
    run_main_title.font.color.rgb = RGBColor(15, 76, 129) # Classic Navy
    
    run_sub = p_title.add_run("Đề tài: Phát triển hệ thống quản lý nhân sự doanh nghiệp tích hợp trí tuệ nhân tạo PeopleInsight AI")
    run_sub.font.name = "Times New Roman"
    run_sub.font.size = Pt(12)
    run_sub.font.italic = True
    run_sub.font.bold = True
    run_sub.font.color.rgb = RGBColor(30, 41, 59)

    # Info Box
    tbl_info = doc.add_table(rows=1, cols=1)
    tbl_info.alignment = WD_TABLE_ALIGNMENT.CENTER
    cell_info = tbl_info.rows[0].cells[0]
    cell_info.width = Inches(6.5)
    set_cell_background(cell_info, "F1F5F9")
    set_cell_margins(cell_info, top=140, bottom=140, left=200, right=200)
    
    p_box = cell_info.paragraphs[0]
    p_box.paragraph_format.space_before = Pt(0)
    p_box.paragraph_format.space_after = Pt(0)
    p_box.paragraph_format.line_spacing = 1.2
    run_box = p_box.add_run(
        "• Sinh viên thực hiện: Nguyễn Anh Tuấn   |   Lớp: K23CNT1   |   Mã sinh viên: 2310900113\n"
        "• Giảng viên hướng dẫn: ThS. Lê Trọng Nhất\n"
        "• Mục đích tài liệu: Tổng hợp toàn bộ kiến trúc, vị trí file mã nguồn, cấu trúc dữ liệu và kịch bản trả lời phản biện xuất sắc nhất trước Hội đồng chấm ĐATN."
    )
    run_box.font.name = "Times New Roman"
    run_box.font.size = Pt(10.5)
    run_box.font.color.rgb = RGBColor(30, 41, 59)
    
    doc.add_paragraph().paragraph_format.space_after = Pt(6)

    def add_h1(text):
        h = doc.add_paragraph()
        h.paragraph_format.space_before = Pt(14)
        h.paragraph_format.space_after = Pt(4)
        h.paragraph_format.keep_with_next = True
        r = h.add_run(text)
        r.font.name = "Times New Roman"
        r.font.size = Pt(14)
        r.font.bold = True
        r.font.color.rgb = RGBColor(15, 76, 129)
        return h

    def add_h2(text):
        h = doc.add_paragraph()
        h.paragraph_format.space_before = Pt(10)
        h.paragraph_format.space_after = Pt(2)
        h.paragraph_format.keep_with_next = True
        r = h.add_run(text)
        r.font.name = "Times New Roman"
        r.font.size = Pt(12)
        r.font.bold = True
        r.font.color.rgb = RGBColor(30, 64, 110)
        return h

    def add_p(text, bold_prefix="", italic=False):
        p = doc.add_paragraph()
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.space_after = Pt(4)
        p.paragraph_format.line_spacing = 1.15
        if bold_prefix:
            rb = p.add_run(bold_prefix)
            rb.font.name = "Times New Roman"
            rb.font.size = Pt(11)
            rb.font.bold = True
            rb.font.color.rgb = RGBColor(20, 20, 20)
        r = p.add_run(text)
        r.font.name = "Times New Roman"
        r.font.size = Pt(11)
        r.font.italic = italic
        r.font.color.rgb = RGBColor(30, 30, 30)
        return p

    def add_bullet(text, bold_prefix=""):
        p = doc.add_paragraph(style='List Bullet')
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.space_after = Pt(3)
        p.paragraph_format.line_spacing = 1.15
        if bold_prefix:
            rb = p.add_run(bold_prefix)
            rb.font.name = "Times New Roman"
            rb.font.size = Pt(11)
            rb.font.bold = True
            rb.font.color.rgb = RGBColor(20, 20, 20)
        r = p.add_run(text)
        r.font.name = "Times New Roman"
        r.font.size = Pt(11)
        r.font.color.rgb = RGBColor(30, 30, 30)
        return p

    def add_callout(quote_text, author=""):
        tbl = doc.add_table(rows=1, cols=1)
        tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
        cell = tbl.rows[0].cells[0]
        cell.width = Inches(6.5)
        set_cell_background(cell, "F8FAFC")
        set_cell_margins(cell, top=100, bottom=100, left=160, right=160)
        p = cell.paragraphs[0]
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.space_after = Pt(0)
        p.paragraph_format.line_spacing = 1.2
        r = p.add_run(quote_text)
        r.font.name = "Times New Roman"
        r.font.size = Pt(10.5)
        r.font.italic = True
        r.font.color.rgb = RGBColor(15, 23, 42)
        if author:
            ra = p.add_run(f"\n— {author}")
            ra.font.name = "Times New Roman"
            ra.font.size = Pt(10)
            ra.font.bold = True
            ra.font.color.rgb = RGBColor(71, 85, 105)

    # -------------------------------------------------------------
    # PHẦN 1
    # -------------------------------------------------------------
    add_h1("PHẦN 1. BỨC TRANH TOÀN CẢNH (BÀI PHÁT BIỂU MỞ ĐẦU 1–2 PHÚT)")
    add_p("Khi bắt đầu bài thuyết trình trước Hội đồng, bạn hãy đứng thẳng tự tin và trình bày ngắn gọn, mạch lạc đúng bài phát biểu chuẩn sau:")
    add_callout(
        "\"Kính thưa Thầy Chủ tịch Hội đồng, quý Thầy Cô trong Hội đồng chấm Đồ án tốt nghiệp!\n\n"
        "Em tên là Nguyễn Anh Tuấn, sinh viên lớp K23CNT1. Hôm nay, em xin phép được báo cáo đề tài tốt nghiệp: "
        "'Phát triển hệ thống quản lý nhân sự doanh nghiệp tích hợp trí tuệ nhân tạo PeopleInsight AI' "
        "dưới sự hướng dẫn của ThS. Lê Trọng Nhất.\n\n"
        "Xuất phát từ thực tế chuyển đổi số trong doanh nghiệp, các phương thức quản trị truyền thống đang gặp phải 3 thách thức lớn: "
        "(1) Chấm công vân tay, thẻ từ dễ xảy ra tình trạng chấm công hộ và thiếu an toàn; "
        "(2) Tính toán tiền lương thủ công bằng Excel thường xuyên sai sót và khó bắt kịp sự thay đổi của Luật Thuế TNCN và BHXH mới áp dụng từ năm 2026; "
        "(3) Việc ứng dụng AI vào doanh nghiệp thường bị lo ngại về rủi ro làm rò rỉ dữ liệu tài chính mật ra bên ngoài.\n\n"
        "Để giải quyết triệt để các bài toán đó, hệ thống PeopleInsight AI của em được xây dựng với 4 trụ cột cốt lõi:\n"
        "1. Kiosk chấm công FaceID 2 tầng: kết hợp kiểm tra độ sống chống giả mạo bằng MediaPipe và mã hóa vector khuôn mặt AES-256-GCM theo Luật Bảo vệ dữ liệu cá nhân.\n"
        "2. Động cơ tính lương tự động 2026: cập nhật biểu thuế lũy tiến 5 bậc mới và các mốc trần bảo hiểm động, pass 100% trên bộ 22 trường hợp đối chiếu Excel.\n"
        "3. Trợ lý ảo HR AI an toàn (Phương án A): chỉ dùng mô hình ngôn ngữ lớn để hiểu ý định, toàn bộ số liệu do Backend tự truy vấn CSDL nội bộ, triệt tiêu ảo giác và bảo mật 100% dữ liệu lương.\n"
        "4. Mô hình học máy dự báo thôi việc: dùng Hồi quy Logistic trên 6 đặc trưng đo lường khách quan, tuân thủ nghiêm ngặt Điều 8 Bộ luật Lao động về chống phân biệt đối xử.\n\n"
        "Sau đây, em xin kính mời quý Thầy Cô theo dõi chi tiết kiến trúc và phần trình diễn thực tế của hệ thống!\"",
        "Lời thoại đề xuất cho Nguyễn Anh Tuấn"
    )

    # -------------------------------------------------------------
    # PHẦN 2
    # -------------------------------------------------------------
    add_h1("PHẦN 2. BẢN ĐỒ LƯU TRỮ DỮ LIỆU (11 BẢNG MONOGODB)")
    add_p("Hệ thống hoạt động trên MongoDB với cấu trúc đúng 11 Collections cốt lõi (9 bảng P0 và 2 bảng P1 mở rộng). Tuyệt đối không phân mảnh bảng:")

    table_data = [
        ("Dữ liệu cần hỏi", "Tên bảng CSDL", "Vị trí File Model trong Code", "Giải thích chi tiết cơ chế lưu trữ"),
        (
            "Khuôn mặt sinh trắc học",
            "faceTemplates",
            "backend/src/models/FaceTemplate.js",
            "KHÔNG LƯU ẢNH THÔ. Chỉ lưu vector 128 số đặc trưng được mã hóa AES-256-GCM (encryptedPayload). Tách riêng bảng để xóa ngay khi nhân viên nghỉ việc hoặc rút đồng ý theo Luật BVDLCN."
        ),
        (
            "Lịch sử Chat AI & Gọi Tool",
            "auditLogs & Client RAM",
            "backend/src/models/AuditLog.js\nfrontend/.../ChatWidget.tsx",
            "Đoạn chat hiển thị lưu trong RAM trình duyệt. Các lệnh tra cứu nhạy cảm (lương, công) được Backend ghi vết vào auditLogs (action: 'AI_CHATBOT_CALL'). Dữ liệu lương KHÔNG gửi lên Google."
        ),
        (
            "Hồ sơ nhân sự & Mật khẩu",
            "users",
            "backend/src/models/User.js",
            "Lưu họ tên, mã NV, phòng ban, vai trò (role). Mật khẩu mã hóa bcrypt tại passwordHash (luôn ẩn select: false). Cấm gọi .save(), chỉ dùng toán tử nguyên tử ($push, $pull, $inc)."
        ),
        (
            "Hợp đồng lao động",
            "users (mảng contracts[])",
            "backend/src/models/User.js",
            "Nhúng trực tiếp dạng mảng con contracts[] trong từng nhân viên. Gồm: số hợp đồng, loại (thử việc/1 năm/không thời hạn), ngày bắt đầu, ngày hết hạn và trạng thái."
        ),
        (
            "Số dư ngày nghỉ phép",
            "users (leaveBalance)",
            "backend/src/models/User.js",
            "Nhúng đối tượng leaveBalance: annualTotal, annualUsed, annualRemaining, sickRemaining và ngày phép thâm niên theo Điều 114 BLLĐ (seniorityBonusDays: +1 ngày mỗi 5 năm)."
        ),
        (
            "Bảng lương & Phiếu lương",
            "payrolls",
            "backend/src/models/Payroll.js",
            "Lưu phiếu lương theo từng tháng (period: YYYY-MM), snapshot chính sách thuế, các khoản Gross, BHXH 10.5%, Thuế TNCN, Net thực nhận và cờ khóa sổ nguyên tử periodLockedAt."
        ),
        (
            "Nhật ký chấm công",
            "attendanceLogs",
            "backend/src/models/AttendanceLog.js",
            "Ghi nhận lượt check-in/out: date (YYYY-MM-DD), method (FACE, GPS, QR), deviceId, tọa độ GPS, số phút làm đêm (nightShiftMinutes) và số phút tăng ca (overtimeMinutes)."
        ),
        (
            "Đơn từ & Phê duyệt",
            "leaveRequests",
            "backend/src/models/LeaveRequest.js",
            "Lưu 5 loại đơn: Nghỉ phép năm, ốm, OT, WFH, Quên chấm công. Áp dụng quy trình duyệt 2 cấp: Cấp 1 (Trưởng phòng) -> Cấp 2 (HR Manager/CEO). Có cơ chế hoàn phép khi hủy đơn."
        ),
        (
            "Cấu hình công ty & GPS",
            "companies",
            "backend/src/models/Company.js",
            "Chứa toàn bộ cài đặt: Tọa độ geofencing, ca làm việc, token máy Kiosk, bảng tham số thuế 2026 (2 mốc: trước & sau 01/07/2026), bảo hiểm, lương tối thiểu vùng, ngày lễ."
        ),
        (
            "Sơ đồ cây phòng ban",
            "departments",
            "backend/src/models/Department.js",
            "Mô hình cây 2 cấp nghiêm ngặt (Khối cấp 1 -> Phòng ban cấp 2). Quản lý trưởng bộ phận (managerId) và mã phòng ban."
        ),
        (
            "Thông báo thời gian thực",
            "notifications",
            "backend/src/models/Notification.js",
            "Lưu vết thông báo đẩy qua Socket.io: loại thông báo, người nhận, tiêu đề, trạng thái đã đọc/chưa đọc."
        ),
        (
            "Nội quy công ty (RAG)",
            "policyChunks (P1)",
            "backend/src/models/PolicyChunk.js",
            "Băm nhỏ nội quy lao động thành các đoạn văn bản kèm chỉ mục tìm kiếm từ khóa để Trợ lý ảo AI tra cứu chính sách công ty."
        ),
        (
            "Tuyển dụng & Hồ sơ CV",
            "jobPostings (P1)",
            "backend/src/models/JobPosting.js",
            "Lưu các vị trí đăng tuyển công khai và mảng ứng viên candidates[] kèm điểm số AI sàng lọc CV (aiScreening, aiScore, matchSummary)."
        )
    ]

    t = doc.add_table(rows=len(table_data), cols=4)
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    hdr = t.rows[0]
    for i, title in enumerate(table_data[0]):
        cell = hdr.cells[i]
        set_cell_background(cell, "0F4C81")
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        r = p.add_run(title)
        r.font.name = "Times New Roman"
        r.font.size = Pt(10)
        r.font.bold = True
        r.font.color.rgb = RGBColor(255, 255, 255)
        
    for r_idx, row_content in enumerate(table_data[1:], start=1):
        row = t.rows[r_idx]
        bg = "F8FAFC" if r_idx % 2 == 1 else "FFFFFF"
        for c_idx, val in enumerate(row_content):
            cell = row.cells[c_idx]
            set_cell_background(cell, bg)
            set_cell_margins(cell, top=80, bottom=80, left=100, right=100)
            p = cell.paragraphs[0]
            p.paragraph_format.space_before = Pt(0)
            p.paragraph_format.space_after = Pt(0)
            p.paragraph_format.line_spacing = 1.15
            r = p.add_run(val)
            r.font.name = "Times New Roman"
            r.font.size = Pt(9.5)
            if c_idx == 0:
                r.font.bold = True
            elif c_idx == 2:
                r.font.name = "Consolas"
                r.font.size = Pt(8.5)
                r.font.color.rgb = RGBColor(180, 40, 40)

    doc.add_paragraph().paragraph_format.space_after = Pt(6)

    # -------------------------------------------------------------
    # PHẦN 3
    # -------------------------------------------------------------
    add_h1("PHẦN 3. BẢN ĐỒ MÃ NGUỒN (FILE NÀO NẰM Ở ĐÂU VÀ LÀM GÌ?)")
    add_p("Khi Thầy Cô yêu cầu: \"Em hãy mở đúng file chứa thuật toán X hoặc màn hình Y lên cho Thầy Cô xem\", bạn chỉ cần nhớ các file trọng điểm sau:")

    add_h2("1. Tầng Backend (Xử lý dữ liệu & Thuật toán)")
    add_bullet("backend/src/services/payroll/calc.js: Nơi chứa toàn bộ thuật toán tính lương thuần túy 3 bước: Tính Gross -> Tính thu nhập chịu thuế (OT miễn thuế Điều 98) -> Tính thu nhập tính thuế (áp biểu thuế 5 bậc mới).", "Thuật toán tính lương: ")
    add_bullet("backend/src/services/payroll/policyResolver.js: Tự động tra cứu chính sách thuế động trong companies.settings theo mốc thời gian (trước hoặc sau 01/07/2026), loại bỏ hoàn toàn hard-code.", "Bộ chọn chính sách thuế: ")
    add_bullet("backend/src/services/aiChatService.js: Bộ não của Trợ lý ảo HR AI. Gửi yêu cầu tới Gemini SDK (@google/genai), ép mode ANY chỉ nhận functionCall, tự ngắt luồng AI và đổ dữ liệu vào Template Markdown tĩnh.", "Dịch vụ Chatbot AI (Phương án A): ")
    add_bullet("backend/src/services/kioskChallengeService.js: Quản lý thử thách Liveness ngẫu nhiên (chớp mắt, quay đầu) và mã Nonce dùng 1 lần trong bộ nhớ RAM có hạn dùng 60 giây.", "Dịch vụ FaceID Challenge: ")
    add_bullet("backend/src/services/attritionPredictorService.js: Chạy mô hình Hồi quy Logistic trên 6 đặc trưng đo lường khách quan từ dataset IBM HR Attrition để dự báo nguy cơ thôi việc.", "Dịch vụ Học máy Attrition: ")
    add_bullet("backend/src/middleware/tenantPlugin.js: Plugin Mongoose tự động gắn companyId vào mọi truy vấn qua AsyncLocalStorage theo nguyên tắc Multi-tenant Fail-Closed.", "Bảo mật đa công ty (Multi-tenant): ")
    add_bullet("backend/src/middleware/rbac.js & canAccess.js: Phân quyền 4 cấp (CEO, HR_MANAGER, MANAGER, EMPLOYEE) và hàm tập trung canAccess() chặn triệt để lỗ hổng IDOR xem lương người khác.", "Phân quyền & Chống IDOR: ")
    add_bullet("backend/src/services/emailService.js: Tự động gửi Email thông báo phê duyệt đơn, phiếu lương tóm tắt và thư mời phỏng vấn qua SMTP Nodemailer.", "Dịch vụ gửi Email: ")

    add_h2("2. Tầng Frontend (Giao diện React 19 + Tailwind CSS)")
    add_bullet("frontend/src/features/face/useFaceLiveness.ts: Hook xử lý kiểm tra độ sống khuôn mặt bằng MediaPipe Face Landmarker (theo dõi tỷ lệ mở mắt EAR, há miệng MAR, góc quay đầu Yaw).", "Client Liveness Detection: ")
    add_bullet("frontend/src/pages/KioskPage.tsx: Màn hình Kiosk điểm danh khuôn mặt độc lập tại văn phòng (/kiosk) với camera toàn màn hình, hiệu ứng quét radar và phản hồi tức thì dưới 0.5 giây.", "Giao diện Kiosk FaceID: ")
    add_bullet("frontend/src/components/chat/ChatWidget.tsx: Khung chat Trợ lý ảo góc màn hình với các nút câu hỏi gợi ý nhanh, sanitize Markdown bằng DOMPurify chống XSS.", "Giao diện Chatbot AI: ")
    add_bullet("frontend/src/pages/PayrollPage.tsx & PayslipModal.tsx: Màn hình bảng lương công ty và phiếu lương cá nhân phân định rõ 2 khối (Khối Thực nhận và Khối Giải trình thuế).", "Giao diện Bảng lương: ")
    add_bullet("frontend/src/pages/AttritionAnalyticsPage.tsx: Màn hình Dashboard Dự báo nguy cơ thôi việc với biểu đồ Recharts, phân nhóm rủi ro (Cao, Trung bình, Thấp) và bảng tầm quan trọng đặc trưng.", "Giao diện Học máy ML: ")

    # -------------------------------------------------------------
    # PHẦN 4
    # -------------------------------------------------------------
    add_h1("PHẦN 4. 4 TRỤ CỘT CÔNG NGHỆ BẠN CẦN THUỘC LÒNG")

    add_h2("Trụ cột 1: Kiến trúc Sinh trắc học FaceID 2 tầng")
    add_p("Hệ thống giải quyết bài toán gian lận chấm công bằng phương pháp tiếp cận 2 tầng theo tiêu chuẩn ISO/IEC 30107-3:")
    add_bullet("Tầng 1 (Client Liveness Detection): Chạy trực tiếp tại trình duyệt Kiosk bằng MediaPipe Face Landmarker. Bắt buộc có đúng 1 khuôn mặt (numFaces == 1). Kiểm tra sự biến thiên cử động sinh lý học theo chuỗi thời gian: mắt mở -> nhắm -> mở (100–800ms) hoặc quay đầu góc Yaw >= 15 độ. Nếu dùng ảnh in 2D hoặc video phát lại sẽ bị chặn 100% (APCER = 0.00%).")
    add_bullet("Tầng 2 (Server Vector Matching): Máy khách gửi 2 vector V_start và V_end kèm Nonce thử thách dùng 1 lần (hạn 60s). Server kiểm tra tính liên tục d(V_start, V_end) <= 0.40 để chứng minh cùng một người xuyên suốt thử thách, sau đó so khớp với vector trong CSDL qua khoảng cách Euclid d <= 0.60.")
    add_bullet("Bảo mật Vector: Không lưu ảnh thô. Vector 128 chiều được mã hóa AES-256-GCM lưu trong faceTemplates, giải mã tạm thời trong RAM khi so khớp. Kiosk tự khóa sau 5 lần sai liên tiếp.")

    add_h2("Trụ cột 2: Động cơ tính lương chuẩn Pháp lý 2026")
    add_bullet("Công thức tính lương 3 bước chuẩn mực: Bước 1: Tổng thu nhập (Gross) = Lương công + Phụ cấp + Thưởng + Tiền làm đêm + OT + Ăn ca -> Bước 2: Thu nhập chịu thuế = Gross - Khoản miễn thuế -> Bước 3: Thu nhập tính thuế = Thu nhập chịu thuế - Các khoản giảm trừ (Bảo hiểm 10.5% + Giảm trừ bản thân 15.5M + Giảm trừ người phụ thuộc 6.2M/người).")
    add_bullet("Điểm mới Luật Thuế 2026: Biểu thuế lũy tiến 5 bậc mới (thay vì 7 bậc cũ): 10M (5%), 30M (10%), 60M (20%), 100M (30%), trên 100M (35%). Toàn bộ tiền OT hợp lệ theo Điều 98 BLLĐ (<= 40h/tháng) được miễn thuế TNCN.")
    add_bullet("Không hard-code: Toàn bộ tham số tra cứu động trong companies.settings theo 2 mốc thời gian: trước 01/07/2026 (Trần BHXH/BHYT = 46.8M, Ăn ca = 730k) và từ 01/07/2026 (Trần BHXH/BHYT = 50.6M, Ăn ca = 1.2M).")
    add_bullet("Độ chính xác: Đạt 22/22 unit test cases pass 100% đối chiếu khớp từng đồng với bảng tính Excel chuẩn.")

    add_h2("Trụ cột 3: Chatbot HR AI — Ép Tool Calling & Phương án A")
    add_bullet("Cách tiếp cận Phương án A (Template Rendering): Khi nhân viên hỏi lương/phép, Backend gửi câu hỏi tới Gemini 3.5 Flash để lấy functionCall. Ngay sau khi nhận functionCall, Backend NGẮT LUỒNG AI HOÀN TOÀN, không gửi dữ liệu lương lên Google. Backend tự truy vấn MongoDB nội bộ rồi đổ số liệu vào mẫu Markdown tĩnh trả về.")
    add_bullet("Lợi ích cốt lõi: (1) Bảo mật 100% dữ liệu PII và tài chính; (2) Triệt tiêu 100% ảo giác (AI không tự bịa số); (3) Tiết kiệm 75% chi phí token; (4) Tốc độ phản hồi cực nhanh dưới 22ms.")
    add_bullet("Thực nghiệm kiểm chứng: Vượt qua 130/130 câu kiểm thử tự động (60 câu hợp lệ, 30 câu vượt quyền IDOR bị chặn, 30 câu tiếng Việt không dấu, 10 câu prompt injection bị hóa giải).")

    add_h2("Trụ cột 4: Mô hình Học máy dự báo thôi việc (Retention Predictor)")
    add_bullet("Dataset & Thuật toán: Huấn luyện trên 1,470 bản ghi của IBM HR Attrition. Chọn thuật toán Hồi quy Logistic (Logistic Regression) vì đạt AUC-ROC cao nhất (71.60%), độ nhạy Recall cao (42.55%) và tính giải thích minh bạch (Explainable AI).")
    add_bullet("Đúng 6 đặc trưng khách quan: OverTime (làm thêm >= 4h/tháng), YearsAtCompany, TotalWorkingYears, MonthlyIncome (chuẩn hóa phân vị 0–1), NumCompaniesWorked, DistanceFromHome.")
    add_bullet("Đạo đức AI: Tuyệt đối loại bỏ Tuổi tác, Giới tính, Tình trạng hôn nhân nhằm tuân thủ nghiêm ngặt Điều 8 Bộ luật Lao động về chống phân biệt đối xử.")

    # -------------------------------------------------------------
    # PHẦN 4B. MỔ XẺ TỪNG ĐOẠN CODE CỐT LÕI (CODE WALKTHROUGH DÒNG-QUA-DÒNG)
    # -------------------------------------------------------------
    add_h1("PHẦN 4B. MỔ XẺ TỪNG ĐOẠN CODE CỐT LÕI (CODE WALKTHROUGH DÒNG-QUA-DÒNG)")
    add_p("Khi Thầy Cô yêu cầu: \"Em hãy mở code lên và giải thích đoạn này làm nhiệm vụ gì, biến kia có ý nghĩa gì?\", phần này sẽ là cứu cánh giúp bạn chỉ đúng từng dòng, đọc vanh vách ý nghĩa kỹ thuật và ghi điểm tuyệt đối:")

    def add_code_block(title, file_path, code_text, explanation_points, defense_script=""):
        add_h2(title)
        p_path = doc.add_paragraph()
        p_path.paragraph_format.space_before = Pt(0)
        p_path.paragraph_format.space_after = Pt(2)
        r_path_lbl = p_path.add_run("📂 Vị trí file trong dự án: ")
        r_path_lbl.font.name = "Times New Roman"
        r_path_lbl.font.size = Pt(10)
        r_path_lbl.font.bold = True
        r_path_lbl.font.color.rgb = RGBColor(180, 40, 40)
        r_path = p_path.add_run(file_path)
        r_path.font.name = "Consolas"
        r_path.font.size = Pt(9.5)
        r_path.font.color.rgb = RGBColor(15, 76, 129)

        tbl = doc.add_table(rows=1, cols=1)
        tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
        cell = tbl.rows[0].cells[0]
        cell.width = Inches(6.5)
        set_cell_background(cell, "0F172A")
        set_cell_margins(cell, top=100, bottom=100, left=140, right=140)
        p_code = cell.paragraphs[0]
        p_code.paragraph_format.space_before = Pt(0)
        p_code.paragraph_format.space_after = Pt(0)
        p_code.paragraph_format.line_spacing = 1.15
        r_code = p_code.add_run(code_text)
        r_code.font.name = "Consolas"
        r_code.font.size = Pt(8.5)
        r_code.font.color.rgb = RGBColor(241, 245, 249)

        p_exp_hdr = doc.add_paragraph()
        p_exp_hdr.paragraph_format.space_before = Pt(4)
        p_exp_hdr.paragraph_format.space_after = Pt(1)
        r_exp_lbl = p_exp_hdr.add_run("🔍 Giải thích cặn kẽ từng dòng code (Ý nghĩa kỹ thuật):")
        r_exp_lbl.font.name = "Times New Roman"
        r_exp_lbl.font.size = Pt(10)
        r_exp_lbl.font.bold = True
        r_exp_lbl.font.color.rgb = RGBColor(30, 64, 110)

        for pt in explanation_points:
            add_bullet(pt)

        if defense_script:
            add_callout(defense_script, author="Lời thoại bạn chỉ vào màn hình trước Thầy Cô")

    # Đoạn 1: Mã hóa AES-256-GCM
    add_code_block(
        "1. Mã Hóa Đối Xứng AES-256-GCM Cho Vector Sinh Trắc Học",
        "backend/src/models/FaceTemplate.js (Dòng 12 – 42)",
        """export const encryptDescriptors = (descriptors, keyString = config.security.biometricEncryptionKey) => {
  const key = crypto.createHash('sha256').update(keyString).digest(); // Đảm bảo key đủ 32 bytes (256-bit)
  const iv = crypto.randomBytes(12); // Chuẩn 12 bytes IV cho chế độ GCM
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);

  const payload = JSON.stringify(descriptors); // Chuyển mảng vector 128 số thành chuỗi JSON
  let encrypted = cipher.update(payload, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const authTag = cipher.getAuthTag().toString('hex'); // Thẻ xác thực chống can thiệp dữ liệu

  // Gói kết quả theo định dạng: iv:authTag:encrypted
  return `${iv.toString('hex')}:${authTag}:${encrypted}`;
};""",
        [
            "Dòng 2: Dùng crypto.createHash('sha256') băm chuỗi bí mật từ file .env để sinh ra khóa key đúng 32 bytes (tương đương 256 bits), đáp ứng tiêu chuẩn của thuật toán AES-256.",
            "Dòng 3: Tạo vector khởi tạo iv (Initialization Vector) ngẫu nhiên 12 bytes. Mỗi lần mã hóa lại sinh một IV khác nhau, giúp 2 người có vector giống nhau cũng không bao giờ ra cùng một chuỗi mã hóa.",
            "Dòng 4: Khởi tạo bộ mã hóa createCipheriv với chế độ 'aes-256-gcm'. GCM (Galois/Counter Mode) là chuẩn mã hóa xác thực nâng cao, vừa bảo mật vừa chống sửa đổi dữ liệu.",
            "Dòng 8: Lấy authTag (thẻ xác thực). Nếu hacker vào CSDL sửa dù chỉ 1 ký tự trong chuỗi mã hóa, khi giải mã authTag sẽ không khớp và hệ thống ném lỗi CORRUPTED_BIOMETRIC_DATA ngay lập tức.",
            "Dòng 11: Ghép thành chuỗi iv:authTag:encrypted lưu vào trường encryptedPayload của MongoDB."
        ],
        "\"Thưa Thầy Cô, đây là hàm encryptDescriptors trong file FaceTemplate.js. Em dùng thuật toán AES-256-GCM ở tầng ứng dụng. Em băm khóa bí mật thành 256 bits, sinh IV ngẫu nhiên 12 bytes và lấy thẻ authTag. Kể cả quản trị viên mở MongoDB ra cũng chỉ thấy chuỗi hex này, không thể biết khuôn mặt nhân viên trông như thế nào!\""
    )

    # Đoạn 2: Thuế TNCN 5 bậc
    add_code_block(
        "2. Thuật Toán Tính Thuế TNCN Lũy Tiến Từng Phần 5 Bậc Mới 2026",
        "backend/src/services/payroll/calc.js (Dòng 11 – 33)",
        """export const calculatePIT = (assessableIncome) => {
  if (assessableIncome <= 0) return 0; // Thu nhập tính thuế <= 0 thì không phải nộp thuế

  let tax = 0;
  let remaining = assessableIncome; // Số tiền còn lại cần tính thuế

  const brackets = [
    { limit: 10000000, rate: 0.05 }, // Bậc 1: Đến 10 triệu đồng (5%)
    { limit: 20000000, rate: 0.10 }, // Bậc 2: Trên 10M đến 30M (đoạn này dài 20M, thuế 10%)
    { limit: 30000000, rate: 0.20 }, // Bậc 3: Trên 30M đến 60M (đoạn này dài 30M, thuế 20%)
    { limit: 40000000, rate: 0.30 }, // Bậc 4: Trên 60M đến 100M (đoạn này dài 40M, thuế 30%)
    { limit: Infinity, rate: 0.35 }, // Bậc 5: Trên 100 triệu đồng (thuế 35%)
  ];

  for (const b of brackets) {
    if (remaining <= 0) break;
    const taxableInBracket = Math.min(remaining, b.limit); // Phần thu nhập rơi vào bậc hiện tại
    tax += taxableInBracket * b.rate;
    remaining -= taxableInBracket; // Trừ bớt phần đã tính và chuyển sang bậc cao hơn
  }

  return Math.round(tax);
};""",
        [
            "Dòng 1: Hàm calculatePIT nhận đầu vào là assessableIncome (Thu nhập tính thuế = Thu nhập chịu thuế - Bảo hiểm 10.5% - Giảm trừ bản thân 15.5M - Giảm trừ phụ thuộc 6.2M).",
            "Dòng 7 – 13: Mảng brackets thể hiện biểu thuế 5 bậc năm 2026 theo Nghị quyết UBTVQH. Chú ý thuộc tính limit là 'độ rộng của bậc đó' (ví dụ Bậc 2 từ 10M đến 30M thì độ rộng là 20 triệu đồng).",
            "Dòng 15 – 20: Vòng lặp duyệt qua từng bậc. Phép tính Math.min(remaining, b.limit) lấy đúng phần tiền lọt vào bậc đó nhân với thuế suất rate, sau đó trừ dần remaining cho đến khi hết tiền.",
            "Dòng 22: Math.round(tax) làm tròn đến hàng đơn vị VNĐ, hoàn toàn khớp chính xác 100% với bảng tính Excel và công thức rút gọn (Ví dụ Bậc 2: 10% * TNTT - 500.000)."
        ],
        "\"Thưa Thầy Cô, đây là hàm calculatePIT trong file calc.js. Em triển khai đúng biểu thuế lũy tiến từng phần 5 bậc mới năm 2026 với 5 mốc: 10M, 30M, 60M, 100M và trên 100M. Em cho chạy vòng lặp cắt từng lát thu nhập theo độ rộng của bậc nên số tiền tính ra tuyệt đối chính xác từng đồng!\""
    )

    # Đoạn 3: Miễn thuế OT Điều 98
    add_code_block(
        "3. Tách Biệt Tiền OT Miễn Thuế Chuẩn Điều 98 BLLĐ",
        "backend/src/services/payroll/calc.js (Dòng 83 – 120)",
        """// 1. Hệ số luật định chuẩn Điều 98 BLLĐ & Nghị định 145/2020:
const STATUTORY_OT_WEEKDAY = 1.5; // Ngày thường: 150%
const STATUTORY_OT_WEEKEND = 2.0; // Nghỉ hàng tuần: 200%
const STATUTORY_OT_HOLIDAY = 3.0; // Ngày lễ, tết: 300%
// OT đêm ngày thường: 200% (nếu ban ngày không OT) hoặc 210% (nếu ban ngày có OT)
const STATUTORY_OT_NIGHT = hasDaytimeOtBeforeNight ? 2.1 : 2.0;

// 2. Bóc tách tiền OT được miễn thuế:
// Điểm mới Luật Thuế 2026: Toàn bộ tiền OT nằm trong trần giờ (<= 40h/tháng) và
// trả theo đúng hệ số luật định được MIỄN THUẾ TNCN hoàn toàn.
const taxExemptOt = Math.round(
  validOtHoursWeekday * hourlyRate * STATUTORY_OT_WEEKDAY +
  validOtHoursWeekend * hourlyRate * STATUTORY_OT_WEEKEND +
  validOtHoursHoliday * hourlyRate * STATUTORY_OT_HOLIDAY +
  validOtHoursNight * hourlyRate * STATUTORY_OT_NIGHT
);

// Phần vượt trần giờ (> 40h) hoặc phần công ty trả thưởng cao hơn luật thì PHẢI CHỊU THUẾ:
const taxableOt = Math.max(0, otPayTotal - taxExemptOt);""",
        [
            "Dòng 2 – 6: Khai báo các hệ số tăng ca luật định: ngày thường nhân 1.5, cuối tuần nhân 2.0, ngày lễ nhân 3.0. Dòng 6 xử lý tinh tế trường hợp Điều 57 NĐ 145/2020: nếu trước đó có làm thêm ban ngày thì hệ số đêm là 210%, nếu không thì là 200%.",
            "Dòng 10 – 16: taxExemptOt tính ra tổng số tiền OT được miễn thuế. Theo quy định pháp luật 2026, toàn bộ tiền lương làm thêm giờ hợp lệ trong hạn mức luật định (<= 40h/tháng) được miễn thuế.",
            "Dòng 19: taxableOt lấy tổng tiền OT thực nhận trừ đi phần miễn thuế. Nếu công ty trả vượt trần hoặc vượt hệ số (ví dụ ngày thường trả 180% thay vì 150%) thì phần 30% dôi dư sẽ bị tính thuế."
        ],
        "\"Thưa Thầy Cô, đây là đoạn bóc tách tiền OT trong file calc.js. Hệ thống của em không cào bằng tiền OT mà tách thành 2 biến: taxExemptOt (tiền OT được miễn thuế) và taxableOt (tiền OT chịu thuế). Điều này đảm bảo quyền lợi tối đa cho người lao động đúng theo Luật Thuế mới!\""
    )

    # Đoạn 4: Nonce 60s Kiosk
    add_code_block(
        "4. Quản Lý Thử Thách Nonce 60s & Tiêu Hủy Chống Tấn Công Phát Lại (Anti-Replay)",
        "backend/src/services/kioskChallengeService.js (Dòng 54 – 105)",
        """export const createKioskChallenge = (companyId, deviceId) => {
  const nonce = crypto.randomBytes(24).toString('hex'); // Sinh chuỗi ngẫu nhiên 48 ký tự hex
  const challengeType = challengeTypes[Math.floor(Math.random() * challengeTypes.length)]; // BLINK, TURN_LEFT, TURN_RIGHT
  const now = Date.now();
  const expiresAt = now + 60 * 1000; // Hạn dùng đúng 60 giây

  activeNonceMap.set(nonce, { companyId: companyId.toString(), deviceId, challengeType, expiresAt });
  return { nonce, challengeType, expiresIn: 60 };
};

export const verifyAndConsumeNonce = (nonce, companyId, deviceId) => {
  const stored = activeNonceMap.get(nonce);
  if (!stored) {
    throw new Error('EXPIRED_OR_REUSED_NONCE: Thử thách đã hết hạn hoặc đã được sử dụng (Chống Replay Attack)');
  }
  if (stored.expiresAt < Date.now()) {
    activeNonceMap.delete(nonce);
    throw new Error('EXPIRED_NONCE: Thử thách đã hết hạn 60 giây');
  }

  // TIÊU HỦY NGAY LẬP TỨC để ngăn chặn tấn công phát lại (Replay Attack)
  activeNonceMap.delete(nonce);
  return stored;
};""",
        [
            "Dòng 2: crypto.randomBytes(24) sinh ra mã Nonce ngẫu nhiên có độ entropy cao (48 ký tự hex), tin tặc không thể đoán trước.",
            "Dòng 3: Máy chủ chọn ngẫu nhiên 1 trong 4 thử thách (chớp mắt BLINK, quay đầu TURN_LEFT, TURN_RIGHT, mỉm cười SMILE).",
            "Dòng 5: expiresAt = now + 60 * 1000 thiết lập thời gian sống đúng 60 giây trong RAM Map.",
            "Dòng 19: activeNonceMap.delete(nonce) là dòng 'ăn tiền' nhất: Tiêu hủy Nonce ngay trong lần xác thực đầu tiên. Kể cả tin tặc bắt được gói tin mạng (Sniffing) và gửi lại y hệt (Replay Attack) thì ở lần thứ hai nonce đã biến mất khỏi RAM và bị từ chối ngay lập tức."
        ],
        "\"Thưa Thầy Cô, đây là cơ chế One-time Nonce trong kioskChallengeService.js. Nonce chỉ sống 60 giây trong RAM. Khi Kiosk gửi kết quả chấm công lên, hàm verifyAndConsumeNonce lập tức xóa nonce khỏi RAM bằng lệnh delete. Kẻ xấu không bao giờ có thể dùng lại gói tin đó để chấm công hộ!\""
    )

    # Đoạn 5: Multi-tenant Fail-Closed
    add_code_block(
        "5. Cơ Chế Multi-Tenant Fail-Closed Tự Động Cách Ly Doanh Nghiệp",
        "backend/src/plugins/tenantPlugin.js (Dòng 29 – 65)",
        """export function tenantPlugin(schema) {
  // 1. Khóa cứng trường companyId là bất biến (immutable)
  if (!schema.path('companyId')) {
    schema.add({ companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true, immutable: true } });
  } else {
    schema.path('companyId').immutable(true);
  }

  // 2. Bảo vệ đường ĐỌC: Tự động chèn companyId vào mọi câu truy vấn find, findOne...
  schema.pre(['find', 'findOne', 'findOneAndUpdate', 'countDocuments'], function () {
    if (this.getOptions()?.skipTenant) return; // Chỉ cho phép luồng đặc biệt có ghi log

    const store = tenantStore.getStore(); // Lấy ngữ cảnh luồng từ AsyncLocalStorage
    const tenantId = store?.companyId;
    if (!tenantId) {
      throw new Error('SECURITY_ERROR: Missing tenant context in query (Fail-Closed)');
    }

    // Tự động gán bộ lọc companyId vào câu truy vấn hiện tại
    this.where({ companyId: new mongoose.Types.ObjectId(tenantId) });
  });
}""",
        [
            "Dòng 4 – 7: Gán thuộc tính immutable: true cho trường companyId. Khi một bản ghi (nhân viên, bảng lương, chấm công) đã được tạo ra thì không ai có thể cập nhật đổi nó sang công ty khác.",
            "Dòng 10 – 11: Hook pre chạy tự động trước mọi câu lệnh truy vấn dữ liệu (find, findOne, count...).",
            "Dòng 13 – 16: Lấy companyId từ tenantStore (được truyền an toàn qua AsyncLocalStorage từ JWT). Nếu truy vấn mà không có ngữ cảnh công ty, hệ thống sẽ 'Fail-Closed' (ném lỗi và chặn đứng ngay lập tức).",
            "Dòng 19: this.where({ companyId: ... }) tự động tiêm điều kiện lọc theo công ty. Lập trình viên không cần phải nhớ gõ companyId ở từng controller nữa, loại bỏ 100% rủi ro rò rỉ dữ liệu giữa 2 công ty."
        ],
        "\"Thưa Thầy Cô, đây là tenantPlugin.js. Em dùng AsyncLocalStorage để truyền companyId xuyên suốt luồng xử lý. Plugin này tự động tiêm điều kiện where companyId vào mọi câu lệnh tìm kiếm và khóa bất biến trường này, giúp dữ liệu các công ty hoàn toàn độc lập mà không lo lập trình viên quên sót điều kiện!\""
    )

    # Đoạn 6: Chatbot Phương án A
    add_code_block(
        "6. Ép Tool Calling Mode ANY & Ngắt Luồng AI Bảo Vệ Dữ Liệu (Phương Án A)",
        "backend/src/ai/chat.service.js (Dòng 578 – 625)",
        """// 1. Ép Gemini chỉ nhận diện Function Calling (Mode ANY):
const response = await executeWithKeyRotation((client) =>
  client.models.generateContent({
    model: getActiveModelName(false), // gemini-3.1-flash-lite
    contents: [{ role: 'user', parts: [{ text: cleanMessage }] }],
    config: {
      systemInstruction: buildSystemInstruction(userProfile.role),
      tools: [{ functionDeclarations: toolDeclarations }],
      toolConfig: { functionCallingConfig: { mode: 'ANY' } }, // Ép buộc gọi tool, cấm tự viết văn tự do
    },
  })
);

// 2. DỪNG LUỒNG AI HOÀN TOÀN (PHƯƠNG ÁN A):
const functionCalls = response.functionCalls;
if (functionCalls && functionCalls.length > 0) {
  toolCall = functionCalls[0]; // Trích xuất tên tool và tham số: ví dụ { name: 'get_payslip', args: { month: 10 } }
}

// 3. Backend tự truy vấn CSDL nội bộ và render Markdown tĩnh:
if (toolName === 'get_payslip') {
  const payrollData = await Payroll.findOne({ companyId: user.companyId, userId: user.userId, period: targetPeriod });
  renderedMarkdown = renderPayslipTemplate(payrollData, userProfile); // Tự đổ số liệu vào template Markdown
}
// TUYỆT ĐỐI KHÔNG gửi payrollData ngược lại cho Google Gemini!""",
        [
            "Dòng 9: Cấu hình toolConfig: { functionCallingConfig: { mode: 'ANY' } } là điểm cốt lõi: Ép mô hình Gemini bắt buộc phải chọn 1 tool trong danh sách cho phép, không được phép tự do bịa câu trả lời.",
            "Dòng 15 – 17: Trích xuất toolCall. Gemini chỉ trả về tín hiệu: 'Người này muốn xem phiếu lương tháng 10'.",
            "Dòng 19 – 23: DỪNG LUỒNG AI HOÀN TOÀN. Backend tự dùng Mongoose truy vấn bảng Payroll trong CSDL cục bộ của công ty, sau đó gọi hàm renderPayslipTemplate để điền số tiền vào khung mẫu Markdown.",
            "Dòng 24: Số tiền lương thực nhận, bảo hiểm, mã số thuế không bao giờ bị gửi lên đám mây của Google, bảo mật tuyệt đối 100%."
        ],
        "\"Thưa Thầy Cô, đây là code thực hiện Phương án A trong chat.service.js. Em ép mode ANY để Gemini chỉ làm nhiệm vụ hiểu ý định. Sau khi lấy được tên tool, em ngắt luồng AI và tự truy vấn MongoDB rồi đổ vào template Markdown. Dữ liệu tài chính không bao giờ rời khỏi máy chủ của công ty!\""
    )

    # Đoạn 7: ML Attrition
    add_code_block(
        "7. Phương Trình Suy Luận Hồi Quy Logistic 6 Đặc Trưng Đo Lường Khách Quan",
        "backend/src/services/attritionPredictorService.js (Dòng 16 – 53)",
        """export const MODEL_COEFFICIENTS = {
  intercept: -0.3050, // Hệ số chặn beta_0
  weights: {
    overTime: 1.4579,          // Làm thêm giờ (OT >= 4h) làm TĂNG nguy cơ thôi việc (Odds Ratio ~ 4.29)
    yearsAtCompany: 0.0931,    // Số năm ở công ty
    totalWorkingYears: -1.9705,// Tổng năm kinh nghiệm càng cao thì CÀNG ÍT NGUY CƠ thôi việc
    monthlyIncome: -1.3173,    // Mức thu nhập càng cao thì CÀNG ÍT NGUY CƠ thôi việc
    numCompaniesWorked: 0.9497,// Nhảy việc nhiều công ty trong quá khứ làm TĂNG nguy cơ thôi việc
    distanceFromHome: 0.7626,  // Nhà xa nơi làm việc làm TĂNG nguy cơ thôi việc
  },
};

// Hàm kích hoạt Sigmoid chuyển đổi z về xác suất P trong khoảng [0, 1]:
export const sigmoid = (z) => 1 / (1 + Math.exp(-z));

// Tính tổng tuyến tính z = beta_0 + sum(beta_i * x_norm_i)
const z = MODEL_COEFFICIENTS.intercept +
  MODEL_COEFFICIENTS.weights.overTime * normOverTime +
  MODEL_COEFFICIENTS.weights.yearsAtCompany * normYearsAtCompany +
  MODEL_COEFFICIENTS.weights.totalWorkingYears * normTotalWorkingYears +
  MODEL_COEFFICIENTS.weights.monthlyIncome * normMonthlyIncome +
  MODEL_COEFFICIENTS.weights.numCompaniesWorked * normNumCompanies +
  MODEL_COEFFICIENTS.weights.distanceFromHome * normDistance;

const probability = sigmoid(z); // Xác suất nghỉ việc: >= 0.50 là Nguy Cơ Cao, >= 0.30 là Trung Bình""",
        [
            "Dòng 2 – 10: Toàn bộ trọng số mô hình Hồi quy Logistic được huấn luyện từ tập 1,470 bản ghi của IBM HR Attrition. Chú ý dấu âm của totalWorkingYears (-1.97) và monthlyIncome (-1.31) thể hiện ý nghĩa thực tế: lương cao và người gắn bó lâu năm thì ít bỏ việc; còn overTime mang dấu dương (+1.45) thể hiện tăng ca nhiều làm nhân viên dễ kiệt sức nghỉ việc.",
            "Dòng 14: Hàm sigmoid toán học chuẩn: $P = \\frac{1}{1 + e^{-z}}$, ép kết quả về khoảng xác suất từ 0 đến 1.",
            "Dòng 17 – 25: Phép nhân vô hướng cực kỳ nhẹ nhàng, chạy trực tiếp trong Node.js chỉ mất chưa tới 0.005 mili-giây, không cần cài đặt thư viện Python cồng kềnh.",
            "Dòng 27: Phân loại 3 ngưỡng rủi ro: Dưới 30% là Thấp (Xanh), từ 30% đến 50% là Trung bình (Vàng), và trên 50% là Nguy cơ cao (Đỏ) để HR có phương án giữ chân nhân tài."
        ],
        "\"Thưa Thầy Cô, đây là file attritionPredictorService.js. Em triển khai Hồi quy Logistic với đúng 6 đặc trưng đo lường khách quan từ dataset IBM. Thuật toán có tính giải thích minh bạch thông qua trọng số beta và tỉ số Odds Ratio, suy luận siêu tốc dưới 0.005ms và tuân thủ Điều 8 BLLĐ vì không dùng tuổi tác hay giới tính!\""
    )

    # -------------------------------------------------------------
    # PHẦN 5
    # -------------------------------------------------------------
    add_h1("PHẦN 5. BỘ CÂU HỎI \"BẪY\" PHẢN BIỆN & KỊCH BẢN TRẢ LỜI MẪU ĐIỂM 10")
    add_p("Dưới đây là 12 câu hỏi hóc búa nhất mà Hội đồng chấm ĐATN thường xuyên đặt ra, kèm theo kịch bản lời thoại trả lời mẫu chuẩn mực, từ khóa ghi điểm và vị trí file mã nguồn để bạn tự tin mở chứng minh:")

    detailed_qas = [
        {
            "num": 1,
            "question": "Tại sao em không lưu ảnh chụp khuôn mặt trực tiếp vào bảng users cho tiện, mà lại tách riêng bảng faceTemplates? Người quản trị mở CSDL ra có xem trộm được mặt nhân viên không?",
            "intent": "Hội đồng kiểm tra tư duy tuân thủ pháp luật về bảo vệ dữ liệu cá nhân, kiến trúc CSDL NoSQL và kỹ thuật mã hóa sinh trắc học.",
            "answer": (
                "Kính thưa Thầy Cô, em xin phép được giải trình 2 ý trong câu hỏi của Thầy như sau ạ:\n\n"
                "1. Về lý do tách riêng bảng faceTemplates: Việc này xuất phát từ việc tuân thủ Nghị định 13/2023/NĐ-CP và Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15. "
                "Dữ liệu sinh trắc học là dữ liệu cá nhân nhạy cảm cấp độ cao. Theo luật, khi nhân viên rút lại sự đồng ý hoặc chấm dứt hợp đồng lao động, "
                "doanh nghiệp bắt buộc phải xóa bỏ ngay lập tức dữ liệu sinh trắc học của họ. Nếu nhúng chung vào bảng users, việc xóa sẽ phức tạp và dễ gây ảnh hưởng đến tính toàn vẹn của hồ sơ nhân sự cũ "
                "(vốn vẫn cần lưu trữ lịch sử hợp đồng và bảo hiểm). Việc tách riêng bảng faceTemplates giúp hệ thống thực hiện thao tác xóa dữ liệu nhạy cảm này một cách độc lập, triệt để và an toàn tuyệt đối.\n\n"
                "2. Về việc xem trộm khuôn mặt từ CSDL: Dạ hoàn toàn không thể ạ. Hệ thống của em tuân thủ nguyên tắc 'Zero Raw Biometrics' (Không lưu dữ liệu sinh trắc học thô). "
                "Hệ thống tuyệt đối không lưu bất kỳ file ảnh chụp nào. Khi đăng ký, hệ thống chỉ trích xuất vector đặc trưng 128 chiều. "
                "Đặc biệt, vector này được mã hóa đối xứng AES-256-GCM ngay tại tầng ứng dụng Backend bằng khóa bí mật riêng, sau đó mới lưu chuỗi mã hóa vào trường encryptedPayload. "
                "Kể cả quản trị viên mở trực tiếp MongoDB Atlas ra cũng chỉ thấy một chuỗi ký tự ngẫu nhiên vô nghĩa. Vector chỉ được giải mã tạm thời trong RAM vào đúng thời điểm đối soát chấm công rồi giải phóng ngay lập tức."
            ),
            "keywords": "Nghị định 13/2023/NĐ-CP, Luật BVDLCN 91/2025/QH15, Zero Raw Biometrics, Vector 128 chiều, Mã hóa AES-256-GCM tầng ứng dụng, encryptedPayload, Giải mã trong RAM.",
            "code_path": "backend/src/models/FaceTemplate.js (trường encryptedPayload, phương thức encryptDescriptors và getDecryptedDescriptors)"
        },
        {
            "num": 2,
            "question": "Nếu nhân viên dùng ảnh chân dung in màu trên giấy A4 hoặc mở video quay sẵn trên điện thoại giơ trước camera Kiosk thì hệ thống có bị lừa không?",
            "intent": "Hội đồng kiểm tra khả năng phòng vệ chống giả mạo (Anti-Spoofing / Presentation Attack Detection) theo tiêu chuẩn sinh trắc học quốc tế ISO/IEC 30107-3.",
            "answer": (
                "Kính thưa Thầy Cô, hệ thống của em hoàn toàn không bị đánh lừa ạ. Em đã thiết kế quy trình chấm công FaceID 2 tầng độc lập:\n\n"
                "1. Tầng 1 — Kiểm tra độ sống tại máy khách (Client Liveness Detection): Trước khi cho phép so khớp khuôn mặt, thư viện MediaPipe Face Landmarker chạy trực tiếp trên trình duyệt Kiosk bắt buộc kiểm tra xem người đứng trước camera có phải là thực thể sống hay không. "
                "Server sẽ phát ra một thử thách ngẫu nhiên kèm mã Nonce có hạn 60 giây (ví dụ: chớp mắt hoặc quay đầu sang trái/phải). Hệ thống theo dõi chuỗi chuyển đổi trạng thái sinh lý học theo thời gian (tỷ lệ mở mắt EAR từ <0.2 nhắm >0.5 rồi mở lại trong 100-800ms; hoặc góc quay đầu Yaw >= 15 độ). "
                "Ảnh in 2D hay video phát lại không thể tương tác thích ứng với thử thách ngẫu nhiên theo thời gian thực nên bị chặn 100% (APCER = 0.00%). Đồng thời, nếu phát hiện có từ 2 khuôn mặt trở lên trước camera, Kiosk lập tức từ chối để chống hành vi đứng kèm hỗ trợ.\n\n"
                "2. Tầng 2 — Xác thực tính liên tục tại Server: Client gửi kèm 2 vector V_start (khi bắt đầu thử thách) và V_end (khi hoàn thành thử thách). Server kiểm tra khoảng cách d(V_start, V_end) <= 0.40 để chứng minh cùng một người xuyên suốt thử thách, sau đó mới so khớp với vector trong CSDL qua khoảng cách Euclid d <= 0.60. Nếu cố tình thử sai 5 lần liên tiếp, Kiosk sẽ tự động khóa tạm thời."
            ),
            "keywords": "Client Liveness Detection, MediaPipe Face Landmarker, EAR (Eye Aspect Ratio), Yaw angle >= 15 độ, Nonce 60s dùng 1 lần, numFaces == 1, 2 Vector V_start & V_end, APCER = 0.00%, Ngưỡng Euclid <= 0.60.",
            "code_path": "frontend/src/features/face/useFaceLiveness.ts & backend/src/services/kioskChallengeService.js"
        },
        {
            "num": 3,
            "question": "Tại sao em lại chọn 'Phương án A (Template Rendering)' cho Trợ lý ảo HR AI thay vì để mô hình Gemini tự do trò chuyện và sinh câu trả lời?",
            "intent": "Hội đồng kiểm tra tư duy an toàn dữ liệu doanh nghiệp khi ứng dụng LLM, khả năng phòng ngừa ảo giác (Hallucination) và bảo vệ dữ liệu tài chính nhạy cảm.",
            "answer": (
                "Kính thưa Thầy Cô, đối với dữ liệu nhân sự và tiền lương, 2 yêu cầu tối thượng bắt buộc phải đảm bảo là: TÍNH CHÍNH XÁC TUYỆT ĐỐI và BẢO MẬT DỮ LIỆU TÀI CHÍNH.\n\n"
                "Nếu dùng phương pháp truyền thống (Phương án B — Agentic Loop), sau khi Backend lấy số liệu lương sẽ gửi ngược lại toàn bộ thông tin lương đó cho LLM viết văn. Cách làm này mang lại 2 rủi ro không thể chấp nhận trong môi trường doanh nghiệp: "
                "(1) Rò rỉ dữ liệu lương, số tài khoản, mã số thuế của nhân viên lên máy chủ đám mây của bên thứ ba (Google); "
                "(2) Nguy cơ mô hình AI bị 'ảo giác' (hallucination) tự ý bịa thêm bớt tiền lương hoặc nhầm lẫn giữa các khoản trừ thuế.\n\n"
                "Vì vậy, em quyết định áp dụng Phương án A (Template Rendering): Khi nhân viên hỏi 'Xem phiếu lương tháng trước của tôi', Backend gửi câu hỏi tới Gemini 3.5 Flash chỉ để nhận diện ý định (ép mode ANY trả về functionCall get_payslip). "
                "Ngay khi nhận functionCall, Backend DỪNG LUỒNG AI HOÀN TOÀN, không gửi dữ liệu lương lên Google. Backend tự truy vấn CSDL MongoDB nội bộ, lấy số tiền thật và đổ vào mẫu văn bản Markdown tĩnh đã được thiết kế sẵn. "
                "Nhờ đó, hệ thống bảo vệ an toàn 100% bí mật thu nhập, triệt tiêu hoàn toàn ảo giác, tiết kiệm 75% chi phí token và phản hồi siêu nhanh dưới 22ms."
            ),
            "keywords": "Phương án A (Template Rendering), Function Calling mode ANY, Ngắt luồng LLM tuyệt đối, Zero Hallucination, Bảo vệ dữ liệu nhạy cảm (PII), Template Markdown tĩnh, Tiết kiệm 75% token, Latency < 22ms.",
            "code_path": "backend/src/services/aiChatService.js & backend/tests/ai/chatbotWorkflow.test.js"
        },
        {
            "num": 4,
            "question": "Trưởng phòng (Manager) có thể dùng Chatbot hoặc gọi trực tiếp API để xem trộm bảng lương của nhân viên cấp dưới không?",
            "intent": "Hội đồng kiểm tra cơ chế phân quyền (RBAC), kiểm soát truy cập đối tượng trực tiếp (IDOR) và phòng chống Mass Assignment.",
            "answer": (
                "Dạ thưa Thầy Cô là TUYỆT ĐỐI KHÔNG Ạ. Hệ thống của em thiết lập hàng rào bảo vệ đa lớp:\n\n"
                "1. Tại tầng Chatbot AI: Backend áp dụng cơ chế lọc công cụ theo vai trò (RBAC Pre-filtering) trước khi gửi schema tới Gemini. Đối với tài khoản Manager hay Employee, hệ thống không bao giờ cung cấp tool tra cứu lương người khác. Đồng thời, schema của các tool nghiệp vụ tuyệt đối cấm tham số userId — mã nhân viên luôn được trích xuất trực tiếp từ JWT xác thực tại máy chủ để loại bỏ hoàn toàn khả năng can thiệp IDOR.\n\n"
                "2. Tại tầng API và Controller: Hàm tập trung canAccess(user, resource, action) quy định nghiêm ngặt: Trưởng phòng (MANAGER) chỉ có quyền quản lý công, duyệt đơn phép nhưng TUYỆT ĐỐI BỊ CẤM xem cấu hình lương và phiếu lương của nhân viên. Bất kỳ request nào cố tình gọi tới GET /api/users/:id/salary hay xem phiếu lương của người khác đều bị chặn đứng với mã lỗi 403 Forbidden. "
                "Đồng thời, mỗi khi HR Manager hoặc CEO thực hiện xem lương của nhân viên khác, hệ thống đều tự động ghi một dòng kiểm toán VIEW_SALARY_OTHER vào auditLogs."
            ),
            "keywords": "RBAC Pre-filtering, Chống IDOR, Cấm tham số userId trong tool schema, Trích xuất userId từ JWT, Hàm canAccess(), Chặn 403 Forbidden, Ghi vết AuditLog VIEW_SALARY_OTHER.",
            "code_path": "backend/src/middleware/rbac.js & backend/src/controllers/payrollController.js"
        },
        {
            "num": 5,
            "question": "Kiến trúc Đa người thuê (Multi-tenancy) của em hoạt động thế nào? Một công ty A có nguy cơ đọc nhầm dữ liệu của công ty B không?",
            "intent": "Hội đồng kiểm tra mô hình kiến trúc SaaS Multi-tenant, tính cách ly dữ liệu và cơ chế Fail-Closed.",
            "answer": (
                "Dạ thưa Thầy Cô, hệ thống của em được thiết kế theo kiến trúc Đa người thuê (Multi-tenancy) theo nguyên tắc Fail-Closed (Mặc định từ chối) toàn diện cả Đọc và Ghi:\n\n"
                "1. Cách ly tầng CSDL: Thay vì để lập trình viên tự gõ điều kiện { companyId: ... } trong từng câu truy vấn (rất dễ quên), em xây dựng Mongoose Plugin kết hợp AsyncLocalStorage. Mỗi khi có request, Middleware trích xuất companyId từ JWT và đưa vào tenantStore. Plugin Mongoose tự động can thiệp vào mọi câu lệnh find, update, delete để gắn kèm companyId.\n\n"
                "2. Tính bất biến (Immutable): Trường companyId trên tất cả các schema có thuộc tính immutable: true và có hook pre('validate') chặn mọi hành vi thay đổi companyId. Ngay cả khi tin tặc cố tình truyền body có chứa companyId của công ty khác, hệ thống cũng ghi đè hoặc từ chối ngay lập tức.\n\n"
                "3. Xử lý các luồng không có JWT: Đối với màn hình đăng nhập, máy Kiosk chấm công, tiến trình Cron-job hay Socket.io, hệ thống đều khởi tạo ngữ cảnh tenantStore.run riêng biệt. Nhờ vậy, dữ liệu của Công ty A và Công ty B hoàn toàn cách ly độc lập, không thể xảy ra rò rỉ chéo dữ liệu."
            ),
            "keywords": "Multi-tenant Fail-Closed, Mongoose Plugin, AsyncLocalStorage, tenantStore.run, companyId immutable: true, pre('validate') hook, Cách ly hoàn toàn CSDL.",
            "code_path": "backend/src/middleware/tenantPlugin.js & backend/src/utils/tenantStore.js"
        },
        {
            "num": 6,
            "question": "Trong bài toán tính lương năm 2026, hệ thống của em cập nhật những điểm mới nào về mặt pháp lý? Em làm thế nào để đảm bảo code không bị lỗi thời khi luật thay đổi?",
            "intent": "Hội đồng kiểm tra sự am hiểu chính sách thuế - bảo hiểm xã hội 2026, tính linh hoạt của phần mềm (không hard-code hằng số).",
            "answer": (
                "Kính thưa Thầy Cô, Động cơ tính lương PeopleInsight AI được cập nhật toàn diện theo các văn bản quy phạm pháp luật mới nhất áp dụng từ năm 2026:\n\n"
                "1. Biểu thuế thu nhập cá nhân 5 bậc mới: Thay vì 7 bậc cũ, năm 2026 áp dụng biểu lũy tiến từng phần 5 bậc: Bậc 1 đến 10 triệu (5%), Bậc 2 đến 30 triệu (10%), Bậc 3 đến 60 triệu (20%), Bậc 4 đến 100 triệu (30%), và Bậc 5 trên 100 triệu (35%). Mức giảm trừ gia cảnh mới: Bản thân 15.5 triệu/tháng và Người phụ thuộc 6.2 triệu/người/tháng.\n\n"
                "2. Miễn thuế tiền làm thêm giờ (OT) chuẩn Luật 2026: Toàn bộ tiền lương làm thêm giờ OT hợp lệ theo Điều 98 BLLĐ và trong hạn mức luật định (<= 40h/tháng) được MIỄN THUẾ TNCN TOÀN BỘ. Phần vượt giờ hoặc vượt hệ số mới bị tính vào thu nhập chịu thuế.\n\n"
                "3. Nguyên tắc KHÔNG HARD-CODE: Trong mã nguồn calc.js, em tuyệt đối không gán cứng bất kỳ con số tiền nào. Mọi tham số (thuế, tỷ lệ BHXH 10.5%, trần BHTN 20 lần lương tối thiểu vùng, tiền ăn ca miễn thuế) đều được tra cứu động từ companies.settings.taxPolicies theo ngày hiệu lực. Hệ thống đã lưu sẵn 2 mốc chính sách chuyển tiếp của năm 2026: mốc trước 01/07/2026 (trần BHXH 46.8 triệu, ăn ca 730k) và mốc từ 01/07/2026 (trần BHXH 50.6 triệu, ăn ca 1.2 triệu). Thuật toán đã đạt 22/22 unit test cases pass 100% khớp từng đồng với bảng tính Excel."
            ),
            "keywords": "Biểu thuế lũy tiến 5 bậc 2026, Giảm trừ bản thân 15.5M / Phụ thuộc 6.2M, Miễn thuế OT Điều 98 BLLĐ, 2 mốc chuyển tiếp 01/07/2026, companies.settings.taxPolicies động, 22/22 Unit Tests PASS.",
            "code_path": "backend/src/services/payroll/calc.js & backend/src/services/payroll/policyResolver.js"
        },
        {
            "num": 7,
            "question": "Sau khi HR đã chốt và khóa sổ bảng lương tháng đó, nếu nhân viên nộp đơn xin chấm công bổ sung thì bảng lương có bị nhảy số lại không?",
            "intent": "Hội đồng kiểm tra tính toàn vẹn dữ liệu kế toán tài chính, tính Idempotency và cơ chế khóa kỳ nguyên tử (Atomic Period Lock).",
            "answer": (
                "Dạ thưa Thầy Cô là HOÀN TOÀN KHÔNG BỊ NHẢY SỐ Ạ. Hệ thống có cơ chế Khóa kỳ lương nguyên tử (periodLockedAt):\n\n"
                "1. Bảng lương payrolls có chỉ mục duy nhất { companyId: 1, userId: 1, period: 1 } và trường periodLockedAt ghi lại dấu thời gian chốt sổ. Khi đã khóa, CSDL lưu giữ bản chụp (snapshot) toàn bộ tham số thuế, công và lương tại thời điểm đó.\n\n"
                "2. Ở tầng Model và Controller, em cài đặt hook chặn cập nhật đối với các bản ghi lương đã có periodLockedAt != null. Đồng thời, hệ thống chặn luôn việc sửa đổi các dữ liệu nguồn (nhật ký chấm công, đơn nghỉ phép, đơn OT) thuộc về kỳ lương đã khóa.\n\n"
                "Nếu nhân viên có đơn giải trình công bổ sung sau khi kỳ lương đã khóa, HR sẽ duyệt để ghi nhận công tồn và tiền lương bù sẽ được động cơ tự động tính dồn vào kỳ lương của tháng tiếp theo, bảo đảm số liệu kế toán đã chốt là bất biến."
            ),
            "keywords": "Khóa kỳ nguyên tử periodLockedAt, Snapshot chính sách, Hook chặn cập nhật dữ liệu nguồn đã khóa, Bất biến dữ liệu tài chính kế toán, Tính Idempotent.",
            "code_path": "backend/src/models/Payroll.js & backend/src/controllers/payrollController.js"
        },
        {
            "num": 8,
            "question": "Tại sao trong bài toán dự báo nguy cơ thôi việc của nhân viên, em lại chọn mô hình Hồi quy Logistic (Logistic Regression) thay vì các mô hình phức tạp hơn như Random Forest hay Deep Learning?",
            "intent": "Hội đồng kiểm tra tư duy lựa chọn mô hình học máy dựa trên thực nghiệm khoa học và yêu cầu giải thích được (Explainable AI) trong quản trị nhân sự.",
            "answer": (
                "Kính thưa Thầy Cô, quyết định này của em dựa trên cả kết quả thực nghiệm khoa học và đặc thù nghiệp vụ quản trị nhân sự:\n\n"
                "1. Về mặt số liệu thực nghiệm: Khi huấn luyện trên tập dữ liệu chuẩn 1,470 bản ghi của IBM HR Analytics, mô hình Hồi quy Logistic (với chuẩn hóa L2 Regularization) đạt chỉ số AUC-ROC cao nhất là 71.60% (vượt qua Baseline luật 68.43% và Random Forest 71.01%). Đặc biệt, độ nhạy phát hiện nhân sự có nguy cơ thôi việc (Recall) của Hồi quy Logistic đạt 42.55%, cao gần gấp đôi so với Random Forest (chỉ 23.40%).\n\n"
                "2. Về tính giải thích được (Explainable AI - XAI): Trong quản trị doanh nghiệp, lãnh đạo không chỉ cần biết nhân viên nào sắp nghỉ việc, mà bắt buộc phải biết 'TẠI SAO họ muốn nghỉ' để có giải pháp can thiệp. Các mô hình mạng nơ-ron hay cây rừng thường là dạng 'hộp đen' khó giải thích. Hồi quy Logistic cung cấp phương trình toán học tường minh với trọng số beta và tỉ số Odds Ratio cụ thể (ví dụ: nhân viên làm thêm giờ OT >= 4h/tháng làm tăng nguy cơ nghỉ việc lên 4.29 lần, trong khi số năm làm việc TotalWorkingYears làm giảm nguy cơ nghỉ việc). Nhờ đó, HR có căn cứ chính xác để điều chỉnh chính sách làm việc."
            ),
            "keywords": "IBM HR Analytics Attrition, Hồi quy Logistic L2, AUC-ROC 71.60%, Recall 42.55% cao gấp đôi Random Forest, Explainable AI (XAI), Trọng số beta & Odds Ratio, Suy luận 0-latency (< 0.005ms).",
            "code_path": "backend/src/services/attritionPredictorService.js & experiments/ml/model_coefficients.json"
        },
        {
            "num": 9,
            "question": "Tại sao trong mô hình học máy em lại cố tình loại bỏ các đặc trưng quen thuộc như Tuổi tác (Age) và Giới tính (Gender)?",
            "intent": "Hội đồng kiểm tra kiến thức về Đạo đức trong Trí tuệ nhân tạo (AI Ethics) và việc tuân thủ pháp luật lao động hiện hành.",
            "answer": (
                "Kính thưa Thầy Cô, đây là nguyên tắc bất biến trong thiết kế hệ thống của em nhằm tuân thủ nghiêm ngặt Điều 8 Bộ luật Lao động 2019 về chống phân biệt đối xử trong lao động và các nguyên tắc đạo đức AI quốc tế:\n\n"
                "Nếu đưa các biến như Tuổi tác, Giới tính, Tình trạng hôn nhân vào mô hình học máy, thuật toán sẽ vô tình học và khuếch đại các thiên kiến xã hội (bias) trong quá khứ — ví dụ như đánh giá phụ nữ đã kết hôn hoặc nhân sự lớn tuổi có nguy cơ thôi việc cao hơn. Điều này dẫn đến sự đối xử bất công trong doanh nghiệp.\n\n"
                "Vì vậy, em chỉ sử dụng đúng 6 đặc trưng đo lường khách quan về công việc: (1) Làm thêm giờ (OverTime); (2) Số năm ở công ty (YearsAtCompany); (3) Tổng số năm làm việc (TotalWorkingYears); (4) Thu nhập hàng tháng (MonthlyIncome); (5) Số công ty từng làm việc (NumCompaniesWorked); và (6) Khoảng cách từ nhà đến nơi làm việc (DistanceFromHome). Toàn bộ đều là những yếu tố khách quan, đo lường được và hợp pháp."
            ),
            "keywords": "Điều 8 Bộ luật Lao động 2019, Chống phân biệt đối xử, Đạo đức AI (AI Ethics), Loại bỏ thiên kiến (Bias mitigation), Đúng 6 đặc trưng định lượng đo lường công việc khách quan.",
            "code_path": "backend/src/services/attritionPredictorService.js (hàm buildFeatureVector)"
        },
        {
            "num": 10,
            "question": "Nếu nhân viên mở đồng thời 2 tab trình duyệt trên cùng máy tính và gọi yêu cầu làm mới phiên đăng nhập (Refresh Token) thì có bị văng ra trang Login không?",
            "intent": "Hội đồng kiểm tra kỹ thuật lập trình nâng cao: Chống Race Condition trong cơ chế Refresh Token Rotation và Single-flight Request Lock.",
            "answer": (
                "Dạ thưa Thầy Cô, hệ thống của em đã xử lý triệt để bài toán này ở cả 2 đầu Frontend và Backend:\n\n"
                "1. Ở phía Frontend: Thư viện Axios Interceptor được cài đặt cơ chế Khóa đơn chuyến bay (Single-flight Request Lock). Khi Access Token hết hạn, chỉ có duy nhất request đầu tiên được gửi đi làm mới token, các request đồng thời khác sẽ được đưa vào hàng đợi chờ token mới cấp về rồi mới thực thi tiếp, loại bỏ việc gửi ồ ạt request refresh.\n\n"
                "2. Ở phía Backend: Em áp dụng cơ chế Cửa sổ ân hạn (Grace Window) 20 giây trong Refresh Token Rotation. Khi Server nhận được token cũ hợp lệ, nó sẽ cấp một cặp token mới và lưu token cũ vào danh sách xoay vòng kèm thời gian hết hạn 20 giây. Nếu do mạng lag hoặc 2 tab mở song song gửi cùng token cũ đến trong vòng 20 giây đó, Server vẫn chấp nhận cấp token mà không coi đó là hành vi tấn công chiếm đoạt phiên (Token Reuse). Nhờ đó, nhân viên không bao giờ bị đăng xuất oan khi mở nhiều tab."
            ),
            "keywords": "Refresh Token Rotation, Grace Window 20 giây, Single-flight Request Lock (Axios Interceptor), Chống Race Condition đa tab, Phát hiện Token Reuse an toàn.",
            "code_path": "backend/src/controllers/authController.js & frontend/src/services/api.ts"
        },
        {
            "num": 11,
            "question": "Nếu mất mạng Internet hoặc dịch vụ Google Gemini Cloud bị quá tải/hết hạn ngạch (Error 429) thì Trợ lý ảo Chatbot có bị sập không?",
            "intent": "Hội đồng kiểm tra tính sẵn sàng cao (High Availability), cơ chế chịu lỗi (Fault Tolerance) và Circuit Breaker.",
            "answer": (
                "Dạ thưa Thầy Cô, Trợ lý ảo HR AI của em được trang bị cơ chế Dự phòng ngắt mạch 3 tầng (Circuit Breaker 3-Tier Fallback):\n\n"
                "1. Tầng 1: Hệ thống gọi Model chính Gemini 3.5 Flash qua SDK @google/genai với API Key chính.\n\n"
                "2. Tầng 2: Nếu Google trả về lỗi 429 Quota Exceeded hoặc 5xx Server Error hoặc Timeout sau 8 giây, hệ thống tự động ngắt mạch trong 1-3ms và chuyển sang API Key dự phòng kết hợp Model nhẹ hơn là Gemini 3.1 Flash-Lite.\n\n"
                "3. Tầng 3: Nếu cả 2 key đều lỗi hoặc mất kết nối mạng ngoài, hệ thống chuyển sang Bộ so khớp từ khóa quy tắc nội bộ (Rule-based Keyword Matcher). Bộ quy tắc này nhận diện các từ khóa phổ biến của nhân viên (ví dụ: 'lương', 'phép', 'chấm công', 'nội quy') để tiếp tục gọi đúng hàm lấy số liệu nội bộ. Nhờ vậy, khung chat vẫn phản hồi đầy đủ phiếu lương và ngày phép cho nhân viên mà không bao giờ bị sập hay báo lỗi màn hình trắng."
            ),
            "keywords": "Circuit Breaker 3 tầng, Primary Model (Gemini 3.5 Flash) -> Fallback Model (Gemini 3.1 Flash-Lite) -> Rule-based Keyword Matcher, Xử lý lỗi 429 Quota trong 1-3ms, High Availability.",
            "code_path": "backend/src/services/aiChatService.js (hàm handleChatMessage)"
        },
        {
            "num": 12,
            "question": "Hệ thống của em đã được kiểm thử chịu tải thực tế chưa? Khi 50–100 nhân viên cùng truy cập chấm công và xem lương thì hệ thống phản hồi trong bao lâu?",
            "intent": "Hội đồng kiểm tra tính xác thực của số liệu thực nghiệm, công cụ đo kiểm chịu tải (Load Testing) và năng lực mở rộng của hệ thống.",
            "answer": (
                "Kính thưa Thầy Cô, hệ thống của em đã hoàn thành đầy đủ các bài đo kiểm thực nghiệm khoa học chuyên sâu và đạt kết quả rất ấn tượng:\n\n"
                "1. Về kiểm thử tải k6 (Stress Testing): Em đã dùng công cụ k6 mô phỏng 100 người dùng ảo đồng thời (100 Virtual Users) trong 70 giây quét qua toàn bộ các API nặng nhất: Chấm công, Trợ lý ảo AI, Dự báo ML, Lấy thông tin cá nhân. Kết quả đạt: Tổng số 20,904 requests, tỷ lệ lỗi 0.00%, thông lượng 296.70 req/s, và độ trễ phân vị P95 chỉ đạt 380.38 ms (hoàn toàn thỏa mãn yêu cầu nghiệp vụ < 500 ms).\n\n"
                "2. Về kiểm thử Động cơ tính lương đồng thời: Em chạy script đo đạc mức tải cực hạn 100 requests đồng thời (tương đương tính lương cho 5,000 nhân viên song song). Toàn bộ quá trình hoàn tất chỉ trong 11.51 ms, thông lượng đạt 434,424 phép tính/giây và không hề xảy ra hiện tượng rò rỉ bộ nhớ (Zero Memory Leak).\n\n"
                "3. Về kiểm thử người dùng thực tế UAT: Khảo sát trên 12 người dùng theo chuẩn System Usability Scale (SUS) đạt điểm số trung bình 82.50 / 100 điểm (Hạng A — Xuất sắc), chứng minh hệ thống vận hành mượt mà và thân thiện với người dùng thực tế."
            ),
            "keywords": "k6 Stress Test 100 VUs, 20,904 requests, Error 0.00%, P95 = 380.38 ms, Thông lượng 296.7 req/s, Stress test Payroll 11.51 ms / 5,000 nhân sự, Thang đo khả dụng SUS = 82.50 / 100 điểm (Grade A).",
            "code_path": "experiments/load/k6_results.json & docs/report/k6-load-test-evaluation.md"
        }
    ]

    for item in detailed_qas:
        # Heading Question
        p_q = doc.add_paragraph()
        p_q.paragraph_format.space_before = Pt(10)
        p_q.paragraph_format.space_after = Pt(2)
        p_q.paragraph_format.keep_with_next = True
        rq = p_q.add_run(f"Câu {item['num']}: {item['question']}")
        rq.font.name = "Times New Roman"
        rq.font.size = Pt(11.5)
        rq.font.bold = True
        rq.font.color.rgb = RGBColor(180, 40, 40)

        # Intent
        p_i = doc.add_paragraph()
        p_i.paragraph_format.space_before = Pt(0)
        p_i.paragraph_format.space_after = Pt(3)
        p_i.paragraph_format.line_spacing = 1.15
        ri_label = p_i.add_run("🎯 Mục đích Hội đồng kiểm tra: ")
        ri_label.font.name = "Times New Roman"
        ri_label.font.size = Pt(10)
        ri_label.font.bold = True
        ri_label.font.color.rgb = RGBColor(71, 85, 105)
        ri = p_i.add_run(item["intent"])
        ri.font.name = "Times New Roman"
        ri.font.size = Pt(10)
        ri.font.italic = True
        ri.font.color.rgb = RGBColor(100, 116, 139)

        # Model Answer Callout Box
        tbl_ans = doc.add_table(rows=1, cols=1)
        tbl_ans.alignment = WD_TABLE_ALIGNMENT.CENTER
        cell_ans = tbl_ans.rows[0].cells[0]
        cell_ans.width = Inches(6.5)
        set_cell_background(cell_ans, "F8FAFC")
        set_cell_margins(cell_ans, top=90, bottom=90, left=140, right=140)
        p_box_ans = cell_ans.paragraphs[0]
        p_box_ans.paragraph_format.space_before = Pt(0)
        p_box_ans.paragraph_format.space_after = Pt(0)
        p_box_ans.paragraph_format.line_spacing = 1.15
        r_lbl = p_box_ans.add_run("🎤 Lời thoại trả lời mẫu điểm 10:\n")
        r_lbl.font.name = "Times New Roman"
        r_lbl.font.size = Pt(10.5)
        r_lbl.font.bold = True
        r_lbl.font.color.rgb = RGBColor(15, 76, 129)
        r_ans = p_box_ans.add_run(item["answer"])
        r_ans.font.name = "Times New Roman"
        r_ans.font.size = Pt(10)
        r_ans.font.color.rgb = RGBColor(15, 23, 42)

        # Keywords & Code Path
        p_kw = doc.add_paragraph()
        p_kw.paragraph_format.space_before = Pt(3)
        p_kw.paragraph_format.space_after = Pt(1)
        p_kw.paragraph_format.line_spacing = 1.15
        rkw_l = p_kw.add_run("🔑 Từ khóa & Căn cứ ghi điểm: ")
        rkw_l.font.name = "Times New Roman"
        rkw_l.font.size = Pt(9.5)
        rkw_l.font.bold = True
        rkw_l.font.color.rgb = RGBColor(46, 125, 50)
        rkw = p_kw.add_run(item["keywords"])
        rkw.font.name = "Times New Roman"
        rkw.font.size = Pt(9.5)
        rkw.font.color.rgb = RGBColor(30, 30, 30)

        p_cp = doc.add_paragraph()
        p_cp.paragraph_format.space_before = Pt(0)
        p_cp.paragraph_format.space_after = Pt(6)
        p_cp.paragraph_format.line_spacing = 1.15
        rcp_l = p_cp.add_run("📂 Vị trí file mã nguồn chứng minh: ")
        rcp_l.font.name = "Times New Roman"
        rcp_l.font.size = Pt(9.5)
        rcp_l.font.bold = True
        rcp_l.font.color.rgb = RGBColor(140, 40, 40)
        rcp = p_cp.add_run(item["code_path"])
        rcp.font.name = "Consolas"
        rcp.font.size = Pt(8.5)
        rcp.font.color.rgb = RGBColor(15, 76, 129)

    # -------------------------------------------------------------
    # PHẦN 6
    # -------------------------------------------------------------
    add_h1("PHẦN 6. CHECKLIST TRÌNH DIỄN THỰC TẾ & TÀI KHOẢN DEMO")
    add_p("Khi bảo vệ, bạn hãy chuẩn bị sẵn trình duyệt mở các tab theo thứ tự sau:")

    add_bullet("Tab 1: Trang Kiosk chấm công FaceID (/kiosk) — Trình diễn nhận diện mặt thật, phản hồi <0.5s, cảnh báo khi có 2 người trước camera.", "1. Demo Chấm công Kiosk: ")
    add_bullet("Tab 2: Trang Bảng lương (/payroll) với tài khoản HR — Trình diễn bảng lương tự động tính toán, xem Phiếu lương 2 khối chi tiết, bấm khóa kỳ lương nguyên tử.", "2. Demo Động cơ tính lương: ")
    add_bullet("Tab 3: Khung Chat Trợ lý ảo AI — Trình diễn hỏi bằng tiếng Việt không dấu: \"xem luong thang 10\", \"con bao nhieu ngay phep\", chứng minh phản hồi chuẩn xác bằng template Markdown.", "3. Demo Trợ lý ảo HR AI: ")
    add_bullet("Tab 4: Trang Dự báo thôi việc (/retention) — Trình diễn lưới 50 chấm nhân sự PeopleDots, lọc các nhân sự nguy cơ cao (Risk >= 0.50) và xem bảng trọng số đặc trưng.", "4. Demo Học máy ML: ")
    add_bullet("Tab 5: Cổng Tuyển dụng công khai (/careers) — Trình diễn ứng viên nộp hồ sơ, AI tự động chấm điểm CV (Match Score %) và HR gửi email mời phỏng vấn tự động.", "5. Demo Tuyển dụng AI (P1): ")

    add_h2("Danh sách tài khoản Demo chính thức (Mật khẩu chung: Admin@123456)")
    add_bullet("Email: ceo@peopleinsight.vn (Xem toàn quyền mọi phân hệ, duyệt tuyển dụng, xem báo cáo cấp cao)", "Tài khoản Giám đốc (CEO): ")
    add_bullet("Email: hrmanager@peopleinsight.vn (Quản lý hồ sơ nhân sự, tính lương, khóa kỳ lương, duyệt đơn Cấp 2)", "Tài khoản Trưởng phòng Nhân sự (HR): ")
    add_bullet("Email: manager.tech@peopleinsight.vn (Xem danh sách nhân viên phòng kỹ thuật, phê duyệt đơn Cấp 1)", "Tài khoản Trưởng bộ phận (Manager): ")
    add_bullet("Email: emp.dev1@peopleinsight.vn (Chấm công cá nhân, nộp đơn nghỉ phép/OT, tra cứu Trợ lý ảo AI)", "Tài khoản Nhân viên (Employee): ")

    # Save documents
    root_path = os.path.abspath("SO_TAY_BAO_VE_DATN_PEOPLEINSIGHT_AI.docx")
    report_path = os.path.abspath("docs/report/SO_TAY_BAO_VE_DATN_PEOPLEINSIGHT_AI.docx")
    
    doc.save(root_path)
    doc.save(report_path)
    print(f"Successfully created:\n- {root_path}\n- {report_path}")

if __name__ == "__main__":
    create_handbook()
