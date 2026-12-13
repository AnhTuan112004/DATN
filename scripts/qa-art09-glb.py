"""Validate the locally generated ART09 glTF 2.0 binary asset pack."""
import json
import math
import struct
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "frontend" / "public" / "images" / "art-v1-6" / "business-illustrations"
expected = sorted(path.stem for path in ASSETS.glob("*.svg"))
models = sorted(ASSETS.glob("*.glb"))
assert len(expected) == 24, f"Expected 24 SVG references; found {len(expected)}"
assert [path.stem for path in models] == expected, "GLB set does not match the 24 ART09 reference IDs"

for path in models:
    data = path.read_bytes()
    magic, version, total_length = struct.unpack_from("<III", data, 0)
    assert magic == 0x46546C67 and version == 2 and total_length == len(data), f"Invalid GLB header: {path.name}"
    json_length, json_type = struct.unpack_from("<II", data, 12)
    assert json_type == 0x4E4F534A, f"Missing JSON chunk: {path.name}"
    gltf = json.loads(data[20:20 + json_length].decode("utf-8").rstrip(" "))
    bin_header = 20 + json_length
    bin_length, bin_type = struct.unpack_from("<II", data, bin_header)
    assert bin_type == 0x004E4942 and bin_header + 8 + bin_length == len(data), f"Invalid BIN chunk: {path.name}"
    assert gltf["asset"]["version"] == "2.0" and gltf["buffers"][0]["byteLength"] <= bin_length
    assert len(gltf["nodes"]) >= 8 and len(gltf["meshes"]) >= 3 and gltf["materials"], f"Scene is unexpectedly sparse: {path.name}"
    binary = memoryview(data)[bin_header + 8:]
    for node in gltf["nodes"]:
        if "mesh" in node:
            assert 0 <= node["mesh"] < len(gltf["meshes"]), f"Bad mesh reference: {path.name}"
        for transform in ("translation", "scale", "rotation"):
            if transform in node:
                assert all(math.isfinite(value) for value in node[transform]), f"Non-finite node {transform}: {path.name}"
        if "scale" in node:
            assert all(value > 0 for value in node["scale"]), f"Non-positive model scale: {path.name}"
    for mesh in gltf["meshes"]:
        for primitive in mesh["primitives"]:
            assert primitive["mode"] == 4
            assert primitive["material"] < len(gltf["materials"])
            position_accessor = gltf["accessors"][primitive["attributes"]["POSITION"]]
            index_accessor = gltf["accessors"][primitive["indices"]]
            assert position_accessor["type"] == "VEC3" and position_accessor["componentType"] == 5126
            assert index_accessor["type"] == "SCALAR" and index_accessor["componentType"] == 5123
            index_view = gltf["bufferViews"][index_accessor["bufferView"]]
            index_offset = index_view.get("byteOffset", 0) + index_accessor.get("byteOffset", 0)
            index_data = binary[index_offset:index_offset + index_accessor["count"] * 2]
            indices = struct.unpack("<" + "H" * index_accessor["count"], index_data)
            assert indices and max(indices) < position_accessor["count"], f"Triangle index exceeds vertex count: {path.name}"
            assert len(indices) % 3 == 0, f"Non-triangle geometry: {path.name}"
print(f"ART09 GLB QA PASS: {len(models)}/24 valid glTF 2.0 scenes; chunk sizes, finite transforms, mesh/material/node references, and triangle index bounds verified.")
