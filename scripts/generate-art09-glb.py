"""Build lightweight, self-contained low-poly ART09 GLB scene assets."""
from __future__ import annotations

import json
import math
import struct
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "frontend" / "public" / "images" / "art-v1-6" / "business-illustrations"
ASSETS = [
    ("employee-profile", "Hồ sơ nhân viên", "profile"),
    ("organization-chart", "Sơ đồ tổ chức", "organization"),
    ("attendance-clock", "Chấm công theo ca", "attendance"),
    ("face-recognition", "Xác minh khuôn mặt", "face"),
    ("leave-calendar", "Quản lý phép năm", "leave"),
    ("payroll-calculator", "Tính lương", "payroll"),
    ("benefits-heart", "Phúc lợi nhân viên", "benefits"),
    ("workforce-activity", "Vận hành nhân sự", "workforce"),
    ("people-analytics", "Phân tích nhân lực", "analytics"),
    ("retention-shield", "Cảnh báo giữ chân", "retention"),
    ("recruitment-funnel", "Pipeline tuyển dụng", "recruitment"),
    ("career-passport", "Career Passport", "passport"),
    ("interview-calendar", "Lịch phỏng vấn", "interview"),
    ("onboarding-kit", "Hội nhập nhân viên mới", "onboarding"),
    ("policy-search", "Tra cứu chính sách", "policy"),
    ("employee-hub", "Không gian nhân viên", "hub"),
    ("notifications", "Thông báo nội bộ", "notifications"),
    ("security-access", "Phân quyền và bảo mật", "security"),
    ("department-grid", "Cơ cấu phòng ban", "departments"),
    ("performance-chart", "Hiệu suất nhóm", "performance"),
    ("payslip-document", "Phiếu lương điện tử", "payslip"),
    ("kiosk-terminal", "Kiosk chấm công", "kiosk"),
    ("employee-feedback", "Góp ý nhân viên", "feedback"),
    ("company-calendar", "Lịch công ty", "company-calendar"),
]

PALETTE = {
    "ink": (0.055, 0.09, 0.19, 1), "navy": (0.10, 0.16, 0.30, 1),
    "blue": (0.25, 0.49, 0.94, 1), "teal": (0.12, 0.72, 0.68, 1),
    "purple": (0.55, 0.42, 0.91, 1), "amber": (0.96, 0.66, 0.20, 1),
    "coral": (0.92, 0.39, 0.43, 1), "white": (0.91, 0.94, 0.99, 1),
    "skin": (0.88, 0.62, 0.48, 1), "green": (0.25, 0.68, 0.48, 1),
}
ACCENTS = ["blue", "teal", "purple", "amber", "coral", "green"]


def geometry(kind: str):
    positions, normals, indices = [], [], []
    if kind == "box":
        faces = [
            ((0, 0, 1), [(-.5,-.5,.5),(.5,-.5,.5),(.5,.5,.5),(-.5,.5,.5)]),
            ((0, 0, -1), [(.5,-.5,-.5),(-.5,-.5,-.5),(-.5,.5,-.5),(.5,.5,-.5)]),
            ((1, 0, 0), [(.5,-.5,.5),(.5,-.5,-.5),(.5,.5,-.5),(.5,.5,.5)]),
            ((-1, 0, 0), [(-.5,-.5,-.5),(-.5,-.5,.5),(-.5,.5,.5),(-.5,.5,-.5)]),
            ((0, 1, 0), [(-.5,.5,.5),(.5,.5,.5),(.5,.5,-.5),(-.5,.5,-.5)]),
            ((0, -1, 0), [(-.5,-.5,-.5),(.5,-.5,-.5),(.5,-.5,.5),(-.5,-.5,.5)]),
        ]
        for normal, corners in faces:
            start = len(positions) // 3
            for point in corners:
                positions.extend(point); normals.extend(normal)
            indices.extend((start, start+1, start+2, start, start+2, start+3))
    elif kind == "cylinder":
        segments = 20
        for i in range(segments):
            a, b = 2 * math.pi * i / segments, 2 * math.pi * (i + 1) / segments
            p0, p1 = (.5*math.cos(a), -.5, .5*math.sin(a)), (.5*math.cos(b), -.5, .5*math.sin(b))
            p2, p3 = (p1[0], .5, p1[2]), (p0[0], .5, p0[2])
            start = len(positions) // 3
            for point in (p0, p1, p2, p3):
                positions.extend(point)
                n = (point[0], 0, point[2]); length = math.hypot(n[0], n[2]); normals.extend((n[0]/length, 0, n[2]/length))
            indices.extend((start,start+3,start+2,start,start+2,start+1))
            for y, normal, order in ((-.5, (0,-1,0), (p0,p1)), (.5, (0,1,0), (p1,p0))):
                start = len(positions) // 3
                positions.extend((0,y,0)); normals.extend(normal)
                for point in order:
                    positions.extend((point[0], y, point[2])); normals.extend(normal)
                indices.extend((start,start+1,start+2))
    else:
        rings, sides = 8, 12
        for row in range(rings + 1):
            phi = math.pi * row / rings
            for col in range(sides + 1):
                theta = 2 * math.pi * col / sides
                n = (math.sin(phi)*math.cos(theta), math.cos(phi), math.sin(phi)*math.sin(theta))
                positions.extend(tuple(v*.5 for v in n)); normals.extend(n)
        for row in range(rings):
            for col in range(sides):
                a = row*(sides+1)+col; b = a+sides+1
                indices.extend((a,a+1,b,a+1,b+1,b))
    return positions, normals, indices


def write_glb(slug: str, title: str, kind: str, accent: str):
    blob = bytearray(); views = []; accessors = []; meshes = []; materials = []; nodes = []
    geometry_cache = {}

    def add_view(data: bytes, target: int):
        while len(blob) % 4: blob.append(0)
        offset = len(blob); blob.extend(data)
        views.append({"buffer": 0, "byteOffset": offset, "byteLength": len(data), "target": target})
        return len(views)-1

    def accessor(values, component, type_name, target, minmax=False):
        code = {5123: "H", 5126: "f"}[component]
        data = struct.pack("<" + code*len(values), *values)
        view = add_view(data, target)
        item_size = {"SCALAR": 1, "VEC3": 3}[type_name]
        result = {"bufferView": view, "componentType": component, "count": len(values)//item_size, "type": type_name}
        if minmax:
            rows = [values[i:i+3] for i in range(0, len(values), 3)]
            result["min"] = [min(row[i] for row in rows) for i in range(3)]
            result["max"] = [max(row[i] for row in rows) for i in range(3)]
        accessors.append(result)
        return len(accessors)-1

    def add_mesh(shape, color):
        key = (shape, color)
        if key in geometry_cache: return geometry_cache[key]
        pos, nor, ind = geometry(shape)
        pa = accessor(pos, 5126, "VEC3", 34962, True)
        na = accessor(nor, 5126, "VEC3", 34962)
        ia = accessor(ind, 5123, "SCALAR", 34963)
        mi = len(materials)
        materials.append({"name": color, "pbrMetallicRoughness": {"baseColorFactor": list(PALETTE[color]), "metallicFactor": 0.05, "roughnessFactor": 0.62}})
        meshes.append({"name": f"{shape}-{color}", "primitives": [{"attributes": {"POSITION": pa, "NORMAL": na}, "indices": ia, "material": mi, "mode": 4}]})
        geometry_cache[key] = len(meshes)-1
        return len(meshes)-1

    def part(shape, position, scale, color, rotation=None):
        node = {"name": f"{shape} {len(nodes)+1}", "mesh": add_mesh(shape, color), "translation": list(position), "scale": list(scale)}
        if rotation: node["rotation"] = list(rotation)
        nodes.append(node)

    def box(p, s, c): part("box", p, s, c)
    def cyl(p, s, c): part("cylinder", p, s, c)
    def ball(p, s, c): part("sphere", p, s, c)

    # Shared stage: raised navy plinth, slim screen, and an accent status marker.
    cyl((0, .12, 0), (4.1, .24, 2.7), "navy")
    box((0, 1.72, -.82), (3.35, 2.9, .12), "ink")
    box((0, .43, .08), (3.3, .16, 2.0), "blue")
    box((0, .54, .08), (3.05, .10, 1.76), "navy")
    ball((1.48, 2.95, -.72), (.22, .22, .22), accent)

    # Modular object compositions make each scene a real 3D glTF model, not a flat projection.
    if kind in {"profile", "hub", "feedback", "onboarding"}:
        cyl((-.92, 1.28, .48), (.68, .86, .68), accent)
        ball((-.92, 1.91, .48), (.58, .58, .58), "skin")
        box((-.08, 1.55, .5), (.82, .08, .08), "white")
        box((-.08, 1.27, .5), (.58, .08, .08), "teal")
        box((-.08, .99, .5), (.72, .08, .08), "purple")
    elif kind in {"organization", "departments"}:
        for x, y, c in ((0,2.26,accent),(-.75,1.36,"teal"),(0,1.36,"purple"),(.75,1.36,"amber")):
            cyl((x,y,.48), (.42,.28,.42), c)
        box((0,1.85,.48), (.08,.52,.08), "white")
        box((0,1.63,.48), (1.58,.08,.08), "white")
        for x in (-.75,0,.75): box((x,1.50,.48), (.07,.26,.07), "white")
    elif kind in {"attendance", "interview", "company-calendar", "leave"}:
        box((-.82,1.62,.48), (.96,1.12,.18), "white")
        box((-.82,2.10,.59), (.96,.18,.08), accent)
        for row in range(2):
            for col in range(3): box((-.5-col*.30,1.76-row*.28,.61), (.12,.12,.08), "teal" if (row+col)%2 else "purple")
        if kind in {"attendance", "interview"}:
            cyl((.65,1.60,.55), (.70,.20,.70), "white")
            box((.65,1.63,.67), (.06,.37,.08), "coral")
            box((.79,1.63,.60), (.32,.06,.08), "coral")
    elif kind in {"analytics", "performance", "workforce"}:
        for i, h in enumerate((.62,1.10,.83,1.48)):
            box((-.85+i*.39,.58+h/2,.53), (.24,h,.26), ["blue","teal","purple",accent][i])
        cyl((.72,2.12,.49), (.74,.18,.70), "white")
        for i, h in enumerate((.20,.34,.26,.48)):
            box((.48+i*.15,1.82+h/2,.60), (.09,h,.06), accent if i==3 else "teal")
    elif kind in {"payroll", "payslip"}:
        box((-.80,1.62,.48), (.86,1.28,.18), "white")
        for i in range(4): box((-.80,2.06-i*.24,.60), (.56 if i else .30,.06,.06), accent if i==0 else "blue")
        for i in range(3): cyl((.55+i*.32,.83,.52), (.20,.32,.20), "amber")
        box((.85,1.62,.48), (.75,.78,.18), "navy")
        for i in range(3): box((.58+(i%2)*.25,1.78-(i//2)*.25,.60), (.12,.12,.08), "white")
    elif kind in {"face", "retention", "security"}:
        ball((-.72,1.78,.48), (.92,1.05,.36), "skin" if kind=="face" else "blue")
        for x in (-1.16,-.28):
            for y in (1.25,2.30): box((x,y,.72), (.16,.16,.10), accent)
        if kind == "security":
            box((.57,1.50,.52), (.80,.74,.22), "teal")
            cyl((.57,1.98,.52), (.51,.42,.22), "amber")
        else:
            box((.68,1.62,.50), (.75,.10,.08), "white")
            box((.68,1.30,.50), (.48,.10,.08), "white")
            ball((.68,1.92,.52), (.35,.35,.28), accent)
    elif kind in {"recruitment", "passport", "policy"}:
        for i, h in enumerate((.44,.68,.94)):
            cyl((-.78+i*.48,.56+h/2,.48), (.35,h,.34), ["blue","teal",accent][i])
        box((.72,1.64,.48), (.77,1.08,.18), "white")
        for i in range(4): box((.72,2.00-i*.22,.60), (.46 if i else .28,.06,.06), "purple" if i==0 else "blue")
        ball((1.24,1.13,.66), (.28,.28,.14), "amber")
    elif kind in {"notifications", "kiosk"}:
        box((-.48,1.74,.46), (1.00,1.38,.22), "ink")
        box((-.48,1.74,.59), (.84,1.12,.08), "white")
        box((-.48,1.90,.65), (.52,.10,.04), accent)
        for i in range(3): box((-.67+i*.20,1.62,.65), (.12,.10,.04), "teal")
        cyl((.83,1.58,.50), (.44,.40,.44), "amber")
        ball((.83,1.35,.50), (.13,.13,.13), "white")
    elif kind == "benefits":
        ball((.70,1.75,.48), (.50,.50,.40), "coral")
        ball((1.00,1.75,.48), (.50,.50,.40), "coral")
        box((.85,1.42,.48), (.62,.56,.38), "coral")
        ball((.84,2.22,.50), (.20,.20,.20), "amber")
    else:
        # A polished desk organizer gives each remaining workflow a distinct stage silhouette.
        box((-.66,1.48,.50), (.86,.86,.18), accent)
        box((-.66,1.50,.61), (.62,.62,.06), "white")
        for i in range(3): box((-.79+i*.18,1.50,.67), (.08,.34,.04), "teal" if i==1 else "purple")
        cyl((.72,1.58,.50), (.60,.46,.60), "amber")
        ball((.72,1.99,.50), (.38,.38,.38), "white")

    gltf = {
        "asset": {"version": "2.0", "generator": "PeopleInsight AI ART09 local low-poly generator", "copyright": "PeopleInsight AI concept artwork"},
        "scene": 0, "scenes": [{"name": f"{title} · low-poly concept", "nodes": list(range(len(nodes)))}],
        "nodes": nodes, "meshes": meshes, "materials": materials,
        "accessors": accessors, "bufferViews": views, "buffers": [{"byteLength": len(blob)}],
    }
    json_chunk = json.dumps(gltf, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    json_chunk += b" " * ((4 - len(json_chunk) % 4) % 4)
    blob.extend(b"\x00" * ((4 - len(blob) % 4) % 4))
    total = 12 + 8 + len(json_chunk) + 8 + len(blob)
    data = struct.pack("<III", 0x46546C67, 2, total)
    data += struct.pack("<II", len(json_chunk), 0x4E4F534A) + json_chunk
    data += struct.pack("<II", len(blob), 0x004E4942) + blob
    (OUT / f"{slug}.glb").write_bytes(data)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for index, (slug, title, kind) in enumerate(ASSETS):
        write_glb(slug, title, kind, ACCENTS[index % len(ACCENTS)])
    print(f"Generated {len(ASSETS)} low-poly glTF 2.0 binary scenes in {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
