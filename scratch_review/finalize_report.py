from __future__ import annotations

import glob
import re
import zipfile
import xml.etree.ElementTree as ET
import csv
import json
from pathlib import Path

SRC = Path(glob.glob(r"C:\Users\nguye\Downloads\2310900113*WordFix.docx")[0])
OUT = Path("2310900113_NguyenAnhTuan_BaoCaoDATN_BAN_NOP.docx")
W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
MC = "http://schemas.openxmlformats.org/markup-compatibility/2006"
NS = {"w": W, "r": R, "mc": MC}
for prefix, uri in {
    "w": W, "r": R, "mc": MC,
    "a": "http://schemas.openxmlformats.org/drawingml/2006/main",
    "wp": "http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing",
    "wp14": "http://schemas.microsoft.com/office/word/2010/wordprocessingDrawing",
    "pic": "http://schemas.openxmlformats.org/drawingml/2006/picture",
    "m": "http://schemas.openxmlformats.org/officeDocument/2006/math",
    "w14": "http://schemas.microsoft.com/office/word/2010/wordml",
    "w15": "http://schemas.microsoft.com/office/word/2012/wordml",
    "w16se": "http://schemas.microsoft.com/office/word/2015/wordml/symex",
    "w16cid": "http://schemas.microsoft.com/office/word/2016/wordml/cid",
    "w16": "http://schemas.microsoft.com/office/word/2018/wordml",
    "w16cex": "http://schemas.microsoft.com/office/word/2018/wordml/cex",
    "w16sdtdh": "http://schemas.microsoft.com/office/word/2020/wordml/sdtdatahash",
    "w16sdtfl": "http://schemas.microsoft.com/office/word/2024/wordml/sdtformatlock",
    "w16du": "http://schemas.microsoft.com/office/word/2023/wordml/word16du",
}.items():
    ET.register_namespace(prefix, uri)

def q(name: str) -> str:
    return f"{{{W}}}{name}"

with zipfile.ZipFile(SRC) as zin:
    parts = {n: zin.read(n) for n in zin.namelist()}

root = ET.fromstring(parts["word/document.xml"])
body = root.find("w:body", NS)
paragraphs = root.findall(".//w:p", NS)

def text_of(p: ET.Element) -> str:
    return "".join(t.text or "" for t in p.findall(".//w:t", NS))

def replace_in_paragraph(p: ET.Element, old: str, new: str) -> bool:
    runs = p.findall(".//w:t", NS)
    full = "".join(t.text or "" for t in runs)
    if old not in full:
        return False
    updated = full.replace(old, new)
    if runs:
        runs[0].text = updated
        runs[0].set("{http://www.w3.org/XML/1998/namespace}space", "preserve")
        for t in runs[1:]:
            t.text = ""
    return True

# Align the ATS description with the implemented keyword-match score and human review.
changes = [
    ("AI tự động chấm điểm độ phù hợp", "ATS-lite đối chiếu từ khóa kỹ năng và tạo tỷ lệ khớp tham khảo"),
    ("Hồ sơ ứng viên được lưu kèm điểm AI", "Hồ sơ ứng viên được lưu kèm tỷ lệ đối khớp từ khóa tham khảo"),
    ("Bộ chấm CV AI đọc nội dung hồ sơ, so với yêu cầu công việc để chấm điểm aiScore (0–100), tóm tắt kỹ năng khớp và kỹ năng còn thiếu.",
     "ATS-lite đối chiếu từ khóa kỹ năng trong hồ sơ với yêu cầu vị trí và lưu tỷ lệ khớp tham khảo (0–100%). Hệ thống không dùng AI để đánh giá toàn diện hồ sơ hoặc tự quyết định tuyển/loại."),
    ("cùng điểm AI chấm", "cùng tỷ lệ đối khớp từ khóa của ATS-lite"),
    ("đã qua AI chấm điểm", "đã được ATS-lite đối chiếu từ khóa"),
    ("điểm AI", "tỷ lệ khớp từ khóa"),
    ("chấm điểm độ phù hợp (0–100%). Nhân sự và CEO xem phân tích điểm mạnh/yếu từ AI",
     "dùng ATS-lite đối chiếu từ khóa kỹ năng và lưu tỷ lệ khớp tham khảo. Nhân sự và CEO tự xem xét hồ sơ"),
    ("gọi bộ AI chấm điểm độ phù hợp (0–100%) dựa trên kỹ năng và số năm kinh nghiệm",
     "dùng ATS-lite đối chiếu từ khóa kỹ năng và lưu tỷ lệ khớp tham khảo, không tự quyết định tuyển hoặc loại"),
    ("chính sác", "chính sách"),
    ("Usecase", "Use case"),
    ("4. Giải pháp công nghệ4. Giải pháp công nghệ", "4. Giải pháp công nghệ"),
]
for p in paragraphs:
    for old, new in changes:
        replace_in_paragraph(p, old, new)

# Repair references and citations against the sources actually used in the report.
for p in paragraphs:
    s = text_of(p)
    if s.startswith("ReactJS là thư viện JavaScript phổ biến"):
        replace_in_paragraph(
            p, s,
            "ReactJS là thư viện JavaScript phổ biến dùng để xây dựng giao diện web [14]. React chia giao diện thành các component nhỏ để dễ tổ chức và bảo trì. Khi dữ liệu hoặc trạng thái thay đổi, React render component, tính phần giao diện mới rồi chỉ commit những thay đổi cần thiết vào DOM [14].",
        )
    elif s.startswith("TypeScript là phiên bản nâng cấp của JavaScript"):
        replace_in_paragraph(p, s, s.replace("[14]", "[16]"))
    elif "Kiosk dùng face-api để phát hiện khuôn mặt" in s:
        replace_in_paragraph(
            p, "Kiosk dùng face-api để phát hiện khuôn mặt, yêu cầu chớp mắt theo thử thách và gửi mẫu đặc trưng đến máy chủ để đối chiếu.",
            "Kiosk dùng face-api để phát hiện khuôn mặt, yêu cầu chớp mắt theo thử thách và gửi mẫu đặc trưng đến máy chủ để đối chiếu [15].",
        )
    elif "Năm 2026 áp dụng nhiều quy định mới từ Luật Thuế TNCN số 109/2025/QH15" in s:
        replace_in_paragraph(
            p, s,
            "• Năm 2026 áp dụng các quy định liên quan từ Luật Thuế thu nhập cá nhân số 109/2025/QH15 (có hiệu lực từ 01/07/2026), Luật Bảo hiểm xã hội số 41/2024/QH15 và Nghị quyết 110/2025/UBTVQH15 [6, 17, 18].",
        )
    elif s.startswith("[3] Quốc hội Việt Nam"):
        replace_in_paragraph(p, s,
            "[3] Quốc hội Việt Nam (2019). Bộ luật Lao động số 45/2019/QH14, ban hành ngày 20/11/2019, có hiệu lực từ 01/01/2021. [Trực tuyến]. Địa chỉ: https://vanban.chinhphu.vn/?docid=198540&lang=vi&pageid=27160. [Truy cập: 20/12/2026].")
    elif s.startswith("[4] Quốc hội Việt Nam"):
        replace_in_paragraph(p, s,
            "[4] Quốc hội Việt Nam (2025); Chính phủ Việt Nam (2025). Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 và Nghị định số 356/2025/NĐ-CP quy định chi tiết thi hành Luật; cả hai có hiệu lực từ 01/01/2026. [Trực tuyến]. Địa chỉ: https://vanban.chinhphu.vn/?docid=214590&pageid=27160; https://vanban.chinhphu.vn/?classid=1&docid=216387&pageid=27160&typegroupid=4. [Truy cập: 20/12/2026].")
    elif s.startswith("[5] Chính phủ Việt Nam"):
        replace_in_paragraph(p, s,
            "[5] Chính phủ Việt Nam (2020). Nghị định số 145/2020/NĐ-CP quy định chi tiết và hướng dẫn thi hành một số điều của Bộ luật Lao động về điều kiện lao động và quan hệ lao động. [Trực tuyến]. Địa chỉ: https://vanban.chinhphu.vn/?classid=1&docid=201967&pageid=27160. [Truy cập: 20/12/2026].")
    elif s.startswith("[6] Ủy ban Thường vụ Quốc hội"):
        replace_in_paragraph(p, s,
            "[6] Ủy ban Thường vụ Quốc hội (2025). Nghị quyết số 110/2025/UBTVQH15 về điều chỉnh mức giảm trừ gia cảnh của thuế thu nhập cá nhân. [Trực tuyến]. Địa chỉ: https://vanban.chinhphu.vn/?docid=215927&pageid=27160. [Truy cập: 20/12/2026].")
    elif s.startswith("[8] Lugaresi"):
        replace_in_paragraph(p, s,
            "[8] Lugaresi, C. et al. (2019). MediaPipe: A Framework for Building Perception Pipelines. arXiv:1906.08172. MediaPipe Face Mesh legacy documentation (468 landmarks). [Online]. Available: https://arxiv.org/abs/1906.08172; https://github.com/google-ai-edge/mediapipe/blob/master/docs/solutions/face_mesh.md. [Accessed: Dec. 20, 2026].")
    elif s.startswith("[9] Google DeepMind"):
        replace_in_paragraph(p, s,
            "[9] Google AI for Developers. Gemini API: Function calling. Tài liệu hướng dẫn khai báo và gọi công cụ bằng Gemini API. [Trực tuyến]. Địa chỉ: https://ai.google.dev/gemini-api/docs/function-calling. [Truy cập: 20/12/2026].")
    elif s.startswith("[10] Pedregosa"):
        replace_in_paragraph(p, s,
            "[10] Pedregosa, F. et al. (2011). Scikit-learn: Machine Learning in Python. Journal of Machine Learning Research, vol. 12, no. 85, pp. 2825–2830. [Online]. Available: https://www.jmlr.org/papers/v12/pedregosa11a.html. [Accessed: Dec. 20, 2026].")
    elif s.startswith("[14] Meta Open Source"):
        replace_in_paragraph(p, s,
            "[14] React Team. Render and Commit. React Documentation. [Online]. Available: https://react.dev/learn/render-and-commit. [Accessed: Dec. 20, 2026].")

# Add primary sources missing from the old bibliography: face-api, TypeScript, and the 2026 tax/social-insurance laws.
for text in [
    "[15] @vladmandic/face-api. Face detection, landmarks, descriptors, and face matching API. GitHub repository and tutorial. [Online]. Available: https://github.com/vladmandic/face-api. [Accessed: Dec. 20, 2026].",
    "[16] Microsoft. TypeScript Handbook: The Basics. [Online]. Available: https://www.typescriptlang.org/docs/handbook/2/basic-types.html. [Accessed: Dec. 20, 2026].",
    "[17] Quốc hội Việt Nam (2025). Luật Thuế thu nhập cá nhân số 109/2025/QH15, ban hành ngày 10/12/2025, có hiệu lực từ 01/07/2026. [Trực tuyến]. Địa chỉ: https://vanban.chinhphu.vn/?docid=216495&pageid=27160. [Truy cập: 20/12/2026].",
    "[18] Quốc hội Việt Nam (2024). Luật Bảo hiểm xã hội số 41/2024/QH15, ban hành ngày 29/06/2024, có hiệu lực từ 01/07/2025. [Trực tuyến]. Địa chỉ: https://vanban.chinhphu.vn/?classid=1&docid=211199&pageid=27160. [Truy cập: 20/12/2026].",
]:
    p = ET.Element(q("p"))
    pPr = ET.SubElement(p, q("pPr"))
    pStyle = ET.SubElement(pPr, q("pStyle")); pStyle.set(q("val"), "Normal")
    r = ET.SubElement(p, q("r")); t = ET.SubElement(r, q("t")); t.text = text
    t.set("{http://www.w3.org/XML/1998/namespace}space", "preserve")
    body.insert(max(0, len(body) - 1), p)

# Replace the stale FaceID results text with counts and distances from the current generated fixture.
faceid_rows = list(csv.DictReader(Path("experiments/faceid/trials.csv").open(encoding="utf-8")))
same_valid = [float(r["euclidean_distance"]) for r in faceid_rows if r["same_person"] == "true" and r["liveness_passed"] == "true" and float(r["euclidean_distance"]) > 0]
cross_pairs = [float(r["euclidean_distance"]) for r in faceid_rows if r["same_person"] == "false" and r["is_spoof_attempt"] == "false"]
spoofs = [r for r in faceid_rows if r["is_spoof_attempt"] == "true"]
faceid_summary = (
    f"Trong tệp benchmark hiện hành, script tạo {len(faceid_rows)} bản ghi: 36 lượt cùng người (18 mã mẫu, hai điều kiện; "
    f"{len(same_valid)} lượt qua liveness có khoảng cách Euclid {min(same_valid):.3f}–{max(same_valid):.3f}), "
    f"{len(cross_pairs)} cặp khác người ({min(cross_pairs):.3f}–{max(cross_pairs):.3f}), 50 ảnh tĩnh và 30 video phát lại. "
    f"Ngưỡng 0,60 phân tách các mẫu cùng người đã qua liveness và các cặp khác người trong bộ dữ liệu này; khoảng trống là {min(cross_pairs)-max(same_valid):.3f}. "
    f"Cả {len(spoofs)} lượt giả mạo được sinh trong script đều được đánh dấu không qua liveness. Đây là dữ liệu benchmark mô phỏng, "
    "không phải thử nghiệm người dùng hoặc phép đo hiệu năng phần cứng; không dùng để khẳng định hiệu quả thực tế."
)
for p in paragraphs:
    s = text_of(p)
    if "Trong đợt thử nghiệm ban đầu với 10 người và 40 lượt đo" in s:
        replace_in_paragraph(p, s, faceid_summary)
    if "Biểu đồ phân bố khoảng cách Euclid thực nghiệm từ 40 lượt đo và hiệu năng thời gian thực tại Kiosk." in s:
        replace_in_paragraph(p,
            "Biểu đồ phân bố khoảng cách Euclid và số lượng kịch bản trong bộ benchmark FaceID được sinh có kiểm soát.",
            "Biểu đồ phân bố khoảng cách Euclid và số lượng kịch bản trong bộ benchmark FaceID được sinh có kiểm soát.")
    if "Khoảng cách phân tách Δ = 0,225; chặn 100% (8/8) giả mạo 2D; 54,5 FPS (42,8 ms)" in s:
        replace_in_paragraph(p, s,
            f"Benchmark mô phỏng: {len(same_valid)} lượt cùng người qua liveness, {len(cross_pairs)} cặp khác người và {len(spoofs)}/{len(spoofs)} lượt giả mạo được đánh dấu không qua liveness; không phải kết quả đo trên thiết bị thật.")
    if "Kết quả thử nghiệm ghi nhận khoảng 54,5 FPS và độ trễ 42,8 ms" in s:
        replace_in_paragraph(p, s,
            "Tệp benchmark hiện hành sinh các giá trị thời gian và FPS bằng script; đây không phải phép đo trên thiết bị thật. Dữ liệu mô phỏng không chứng minh khả năng chặn mọi hình thức giả mạo.")
    if "10 đối tượng, 40 lượt thử (Genuine vs Impostor) + 8 tấn công ảnh/video 2D" in s:
        replace_in_paragraph(p, "10 đối tượng, 40 lượt thử (Genuine vs Impostor) + 8 tấn công ảnh/video 2D",
            "Bộ fixture sinh dữ liệu: 36 lượt cùng người, 30 cặp khác người, 50 ảnh tĩnh và 30 video phát lại")
    if "chặn 100% (8/8) giả mạo 2D; 54,5 FPS (42,8 ms)" in s:
        replace_in_paragraph(p, "chặn 100% (8/8) giả mạo 2D; 54,5 FPS (42,8 ms)",
            f"{len(spoofs)}/{len(spoofs)} lượt giả mạo được đánh dấu không qua liveness trong fixture mô phỏng; số FPS và độ trễ là giá trị sinh sẵn, không phải đo thiết bị")
    if "54,5 FPS và độ trễ 42,8 ms" in s:
        replace_in_paragraph(p, "54,5 FPS và độ trễ 42,8 ms",
            "các giá trị FPS và độ trễ sinh sẵn trong fixture, không phải đo trên thiết bị thật")

# Make a readable figure from the current deterministic fixture instead of the stale 40-trial chart.
bins = [0.25 + i * 0.05 for i in range(19)]
def hist(values):
    out = [0] * 18
    for value in values:
        index = int((value - 0.25) / 0.05)
        if 0 <= index < len(out): out[index] += 1
    return out
g_hist, i_hist = hist(same_valid), hist(cross_pairs)
S = ['<svg xmlns="http://www.w3.org/2000/svg" width="2000" height="940" viewBox="0 0 2000 940"><rect width="2000" height="940" fill="white"/><style>text{font-family:Arial,sans-serif;fill:#152946}.title{font-size:38px;font-weight:bold}.sub{font-size:22px}.lab{font-size:20px}.small{font-size:17px}</style>',
     '<text x="1000" y="55" text-anchor="middle" class="title">FACEID GENERATED BENCHMARK FIXTURE</text>',
     '<text x="1000" y="92" text-anchor="middle" class="sub">Synthetic cases from the project script; not observations from a real user study</text>',
     '<text x="475" y="140" text-anchor="middle" class="lab">EUCLIDEAN DISTANCE DISTRIBUTION</text>',
     '<rect x="105" y="220" width="750" height="500" fill="#fbfdff" stroke="#bdc9d8"/>',
     '<rect x="120" y="160" width="15" height="15" fill="#16a34a"/><text x="145" y="174" class="small">Same-person genuine (n=35)</text>',
     '<rect x="420" y="160" width="15" height="15" fill="#dc2626"/><text x="445" y="174" class="small">Cross-subject (n=30)</text>']
for t in range(0, 11, 2):
    y = 720 - t * 40
    S += [f'<line x1="105" y1="{y}" x2="855" y2="{y}" stroke="#d7dee8"/><text x="88" y="{y+6}" text-anchor="end" class="small">{t}</text>']
for i in range(18):
    x = 120 + i * 40
    gh, ih = g_hist[i], i_hist[i]
    S.append(f'<rect x="{x}" y="{720-gh*40}" width="17" height="{gh*40}" fill="#16a34a"/><rect x="{x+18}" y="{720-ih*40}" width="17" height="{ih*40}" fill="#dc2626"/>')
for value in [0.3, 0.5, 0.7, 0.9, 1.1]:
    x = 120 + int((value - 0.25) / 0.05) * 40
    S.append(f'<text x="{x}" y="755" text-anchor="middle" class="small">{value:.1f}</text>')
S += ['<line x1="400" y1="220" x2="400" y2="720" stroke="#2563eb" stroke-width="4" stroke-dasharray="10 8"/>',
      '<text x="480" y="810" text-anchor="middle" class="lab">Euclidean distance</text>',
      '<text x="95" y="190" class="small">Count</text>',
      '<text x="470" y="850" text-anchor="middle" class="small">Cutoff 0.60; generated fixture gap 0.223</text>',
      '<text x="1430" y="140" text-anchor="middle" class="lab">SCRIPTED CASE COUNTS</text>',
      '<rect x="1040" y="160" width="800" height="560" fill="#fbfdff" stroke="#bdc9d8"/>']
cats = [('Same-person',36,'#2563eb'),('Cross-subject',30,'#0f766e'),('Print attacks',50,'#d97706'),('Video replay',30,'#7c3aed')]
for i,(label,val,color) in enumerate(cats):
    y=245+i*110; width=val*9
    S += [f'<text x="1020" y="{y+28}" text-anchor="end" class="lab">{label}</text>',f'<rect x="1050" y="{y}" width="{width}" height="48" fill="{color}"/><text x="{1060+width}" y="{y+33}" class="lab">{val}</text>']
S += [f'<text x="1440" y="710" text-anchor="middle" class="small">{len(spoofs)}/{len(spoofs)} scripted presentation attacks marked as liveness failures</text>',
      '<text x="1000" y="885" text-anchor="middle" class="small">Timing and FPS values in the CSV are generated by the script and are not hardware measurements.</text></svg>']
Path("scratch_review/fig_faceid_updated.svg").write_text("".join(S), encoding="ascii")
import subprocess
edge = Path(r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe")
if not edge.exists(): edge = Path(r"C:\Program Files\Microsoft\Edge\Application\msedge.exe")
faceid_png = Path("scratch_review/fig_faceid_updated.png").resolve()
subprocess.run([str(edge), "--headless", "--disable-gpu", "--no-sandbox", "--hide-scrollbars", "--window-size=2000,940", f"--screenshot={faceid_png}", Path("scratch_review/fig_faceid_updated.svg").resolve().as_uri()], capture_output=True, timeout=30, check=False)

# Fix stale contents-list entry and duplicated stale Figure 2.7 title.
for p in paragraphs:
    s = text_of(p)
    if "1.2.4. Nền tảng Trí tuệ nhân tạo (MediaPipe, Google Gemini, Scikit-learn)" in s:
        replace_in_paragraph(p,
            "1.2.4. Nền tảng Trí tuệ nhân tạo (MediaPipe, Google Gemini, Scikit-learn)",
            "1.2.4. Nền tảng trí tuệ nhân tạo và nhận diện khuôn mặt")
    if "Hình 2.7." in s and "AI ATS" in s:
        # Keep one linked entry and its existing PAGEREF field result.
        for child in list(p):
            if child.tag == q("r") and "Hình 2.7." in "".join(t.text or "" for t in child.findall(".//w:t", NS)):
                p.remove(child)
        for child in p.findall("w:hyperlink", NS):
            for t in child.findall(".//w:t", NS):
                if "AI ATS" in (t.text or ""):
                    t.text = "Hình 2.7. Use case tuyển dụng, đối chiếu từ khóa hồ sơ ATS-lite và gửi thư mời phỏng vấn"
                    break

# Replace cover's tab-spaced instructor/student block with five centered, readable lines.
for p in paragraphs:
    if text_of(p).startswith("Giảng viên hướng dẫn:"):
        ppr = p.find("w:pPr", NS)
        if ppr is not None:
            jc = ppr.find("w:jc", NS)
            if jc is None:
                jc = ET.SubElement(ppr, q("jc"))
            jc.set(q("val"), "center")
        for child in list(p):
            if child is not ppr:
                p.remove(child)
        run = ET.SubElement(p, q("r"))
        lines = [
            "Giảng viên hướng dẫn: ThS. Lê Trọng Nhất",
            "Chữ ký GVHD: ........................................",
            "Sinh viên thực hiện: Nguyễn Anh Tuấn",
            "Lớp: K23CNT1",
            "Mã sinh viên: 2310900113",
        ]
        for i, line in enumerate(lines):
            if i:
                ET.SubElement(run, q("br"))
            t = ET.SubElement(run, q("t"))
            t.text = line
            t.set("{http://www.w3.org/XML/1998/namespace}space", "preserve")
        break

# Correct the full expansion of the TNCN abbreviation in the glossary.
for table in root.findall(".//w:tbl", NS):
    for row in table.findall("./w:tr", NS):
        cells = row.findall("./w:tc", NS)
        if len(cells) >= 2 and text_of(cells[0]).strip() == "TNCN":
            for p in cells[1].findall("w:p", NS):
                replace_in_paragraph(p, "Thu nhập cá nhân", "Thuế thu nhập cá nhân")

# Remove the old repeated HR_MANAGER descriptions in the actor table and retain one concise, current list.
for cell in root.findall(".//w:tc", NS):
    if "Trưởng phòng Nhân sự (`HR_MANAGER`)" not in text_of(cell):
        continue
    paras = cell.findall("w:p", NS)
    if len(paras) > 1:
        first = paras[0]
        for p in paras:
            if p is not first:
                cell.remove(p)
        for t in first.findall(".//w:t", NS):
            t.text = ""
        run = ET.SubElement(first, q("r"))
        lines = [
            "Quản lý hồ sơ, hợp đồng và mẫu FaceID; duyệt bước 2 các đơn từ.",
            "Tính, rà soát và chốt bảng lương; xem chỉ báo nghỉ việc tham khảo.",
            "Quản lý tuyển dụng, xem tỷ lệ ATS-lite, đặt lịch phỏng vấn và gửi thư mời.",
            "Đổi hoặc khôi phục mật khẩu qua OTP email.",
        ]
        for i, line in enumerate(lines):
            if i:
                ET.SubElement(run, q("br"))
            t = ET.SubElement(run, q("t")); t.text = line
            t.set("{http://www.w3.org/XML/1998/namespace}space", "preserve")
        break

# Replace the duplicated HR Manager cell text in the actor matrix with one current description.
for table in root.findall(".//w:tbl", NS):
    for row in table.findall("./w:tr", NS):
        cells = row.findall("./w:tc", NS)
        if len(cells) < 3 or "HR_MANAGER" not in text_of(cells[1]):
            continue
        cell = cells[2]
        ps = cell.findall("w:p", NS)
        if not ps:
            continue
        first = ps[0]
        for p in ps[1:]:
            cell.remove(p)
        for child in list(first):
            if child.tag != q("pPr"):
                first.remove(child)
        run = ET.SubElement(first, q("r"))
        lines = [
            "• Quản lý hồ sơ, hợp đồng và mẫu FaceID; duyệt bước 2 các đơn từ.",
            "• Tính, rà soát và chốt bảng lương; xem chỉ báo nghỉ việc tham khảo.",
            "• Quản lý tuyển dụng, xem tỷ lệ ATS-lite, đặt lịch phỏng vấn và gửi thư mời.",
            "• Đổi hoặc khôi phục mật khẩu qua OTP email.",
        ]
        for i, line in enumerate(lines):
            if i:
                ET.SubElement(run, q("br"))
            t = ET.SubElement(run, q("t")); t.text = line
            t.set("{http://www.w3.org/XML/1998/namespace}space", "preserve")
        break

# Clarify the UC_06 summary after aligning it with the implemented keyword comparator.
for table in root.findall(".//w:tbl", NS):
    rows = table.findall("./w:tr", NS)
    if rows and any("UC_06" in text_of(c) for c in rows[0].findall("./w:tc", NS)):
        for row in rows:
            cells = row.findall("./w:tc", NS)
            if len(cells) == 2 and "Mô tả sơ lược" in text_of(cells[0]):
                for p in cells[1].findall("w:p", NS):
                    old = text_of(p)
                    if old:
                        replace_in_paragraph(
                            p, old,
                            "Ứng viên nộp CV trực tuyến; ATS-lite đối chiếu từ khóa kỹ năng và lưu tỷ lệ khớp tham khảo. Nhân sự xem xét hồ sơ và quyết định có mời phỏng vấn hay không.",
                        )
        break

parts["word/document.xml"] = ET.tostring(root, encoding="utf-8", xml_declaration=True)

# Prevent a startup prompt to update fields referring to linked content. Existing cached TOC/page fields remain intact.
if "word/settings.xml" in parts:
    sr = ET.fromstring(parts["word/settings.xml"])
    upd = sr.find("w:updateFields", NS)
    if upd is not None:
        upd.set(q("val"), "false")
        parts["word/settings.xml"] = ET.tostring(sr, encoding="utf-8", xml_declaration=True)

# Match the template's A4 page size exactly; margins and base paragraph style are already the same.
template = Path(glob.glob(r"C:\Users\nguye\Downloads\PL05* (1).docx")[0])
with zipfile.ZipFile(template) as tz:
    tr = ET.fromstring(tz.read("word/document.xml"))
tmpl_sz = tr.find(".//w:sectPr/w:pgSz", NS)
if tmpl_sz is not None:
    width, height = tmpl_sz.get(q("w")), tmpl_sz.get(q("h"))
    for pg in root.findall(".//w:sectPr/w:pgSz", NS):
        if width: pg.set(q("w"), width)
        if height: pg.set(q("h"), height)
    parts["word/document.xml"] = ET.tostring(root, encoding="utf-8", xml_declaration=True)

# Replace stale/conflicting diagrams with content matching the implementation and recorded evaluation.
chart_svg = Path("scratch_review/fig_ml_updated.svg")
chart_svg.write_text(chart_svg.read_text(encoding="ascii").replace(" ? ", " - "), encoding="ascii")
import subprocess
edge = Path(r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe")
if not edge.exists():
    edge = Path(r"C:\Program Files\Microsoft\Edge\Application\msedge.exe")
chart_png = Path("scratch_review/fig_ml_updated.png").resolve()
subprocess.run(
    [str(edge), "--headless", "--disable-gpu", "--no-sandbox", "--hide-scrollbars", "--window-size=2000,940", f"--screenshot={chart_png}", chart_svg.resolve().as_uri()],
    capture_output=True, timeout=30, check=False,
)
for old, new in [
    ("word/media/image16.png", Path("scratch_review/fig_ml_updated.png")),
    ("word/media/image13.png", Path("scratch_review/fig_faceid_updated.png")),
    ("word/media/image18.png", Path("scratch_review/fig_kiosk_updated.png")),
    ("word/media/image23.png", Path("scratch_review/fig_ats_updated.png")),
]:
    parts[old] = new.read_bytes()

with zipfile.ZipFile(OUT, "w", compression=zipfile.ZIP_DEFLATED) as zout:
    for name, data in parts.items():
        zout.writestr(name, data)

print(f"Created {OUT.resolve()} ({OUT.stat().st_size:,} bytes)")
print("Corrected report text, charts, formatting, and references/citations.")
