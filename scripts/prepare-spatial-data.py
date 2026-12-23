#!/usr/bin/env python3
"""Build a single privacy-safe consolidated GeoJSON for the TDIS Angular prototype.

Reads raw ArcGIS-exported GeoJSON layers from ../spatial/ and writes:
    tdis/public/tdis-spatial.geojson

Key guarantees:
  - Streams large input files line-by-line (safe on 234 MB parcels_59.geojson).
  - Normalizes dirty tenure values into canonical Freehold/State/iTaukei/Foreshore/Other.
  - Strips all personal/officer/surveyor/applicant/editor/mataqali fields.
  - Simplifies rings with antimeridian-safe iterative Douglas-Peucker.
  - Marks iTaukei Lease to State features as synthetic=true (source domain attrs are null).
  - Asserts zero banned PII keys exist anywhere in the output.
  - Emits compact RFC 7946 GeoJSON (CRS84) with a small foreign-member `metadata` summary.
"""

from __future__ import annotations

import gzip
import json
import math
import os
import re
import sys
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

SCRIPT_DIR = Path(__file__).resolve().parent
TDIS_DIR = SCRIPT_DIR.parent
ROOT_DIR = TDIS_DIR.parent
SPATIAL_DIR = ROOT_DIR / "spatial"
OUT_PATH = TDIS_DIR / "public" / "tdis-spatial.geojson"

# Hub geographic core bounds (keeps mis-tagged Tikina outliers from skewing hub views).
HUB_CONFIG: dict[str, dict[str, Any]] = {
    "SUVA": {
        "hub": "suva",
        "label": "Suva HQ",
        "center": [178.445, -18.129],
        "zoom": 13.0,
        "lon_range": (178.15, 178.70),
        "lat_range": (-18.30, -17.90),
    },
    "NADI": {
        "hub": "nadi",
        "label": "Nadi",
        "center": [177.439, -17.776],
        "zoom": 12.5,
        "lon_range": (177.20, 177.70),
        "lat_range": (-18.00, -17.55),
    },
    "LABASA": {
        "hub": "labasa",
        "label": "Labasa",
        "center": [179.370, -16.434],
        "zoom": 12.5,
        "lon_range": (179.00, 179.75),
        "lat_range": (-16.65, -16.15),
    },
}

BANNED_KEYS = {
    "applicant",
    "surveyorname",
    "verifyingofficer",
    "creator",
    "editor",
    "created_user",
    "last_edited_user",
    "created_us",
    "last_edite",
    "last_edi_1",
    "created_da",
    "created_date",
    "last_edited_date",
    "comments",
    "mataqali",
    "globalid",
}

CLEAN_REF_RE = re.compile(r"^(CG|NG|NLC)\s*[0-9A-Z/-]+", re.IGNORECASE)


def normalize_tenure(raw: Any, fallback: str = "Other") -> str:
    val = str(raw or "").strip().lower()
    if not val:
        return fallback
    if val in {
        "freehold",
        "freehold land",
        "private freehold",
        "private freehold land",
        "f",
        "freehld",
        "frehold",
        "frewhold",
    } or "private freehold" in val:
        return "Freehold"
    if "foreshore" in val:
        return "Foreshore"
    if val in {
        "state",
        "state land",
        "state freehold land",
        "state land without title",
        "state schedule a",
        "crown",
        "crown land",
    } or val.startswith("state "):
        return "State"
    if val in {"itaukei", "itaukei land", "it"} or "itaukei" in val:
        return "iTaukei"
    return fallback


def normalize_foreshore_status(raw: Any) -> str:
    val = str(raw or "").strip().upper()
    if not val:
        return "Unspecified"
    if "SURRENDER" in val:
        return "Surrendered"
    if val in {"PENDING", "LEASED", "ACTIVE", "INACTIVE", "EXPIRED", "NOT APPROVED"}:
        return val.title()
    return val.title()


def clean_str(raw: Any) -> str | None:
    if raw is None:
        return None
    s = " ".join(str(raw).split()).strip()
    return s if s else None


def clean_title_case(raw: Any) -> str | None:
    s = clean_str(raw)
    if not s:
        return None
    if s.isupper():
        return s.title()
    return s


def clean_float(raw: Any, digits: int = 2) -> float | None:
    if raw is None or raw == "":
        return None
    try:
        v = float(raw)
    except (TypeError, ValueError):
        return None
    if not math.isfinite(v):
        return None
    return round(v, digits)


def unwrap_ring_lon(ring: list[list[float]]) -> list[tuple[float, float]]:
    """Unwrap longitudes continuously to stay safe near the +/-180 antimeridian."""
    if not ring:
        return []
    out: list[tuple[float, float]] = [(float(ring[0][0]), float(ring[0][1]))]
    prev_x = out[0][0]
    for pt in ring[1:]:
        x, y = float(pt[0]), float(pt[1])
        while x - prev_x > 180.0:
            x -= 360.0
        while x - prev_x < -180.0:
            x += 360.0
        out.append((x, y))
        prev_x = x
    return out


def wrap_lon(x: float) -> float:
    while x > 180.0:
        x -= 360.0
    while x < -180.0:
        x += 360.0
    return x


def ring_abs_area(pts: list[tuple[float, float]]) -> float:
    if len(pts) < 4:
        return 0.0
    acc = 0.0
    for i in range(len(pts) - 1):
        x1, y1 = pts[i]
        x2, y2 = pts[i + 1]
        acc += x1 * y2 - x2 * y1
    return abs(acc) * 0.5


def dp_simplify_open(
    pts: list[tuple[float, float]], tol: float
) -> list[tuple[float, float]]:
    """Iterative Douglas-Peucker on an open polyline."""
    n = len(pts)
    if n <= 2 or tol <= 0:
        return pts
    tol_sq = tol * tol
    keep = [False] * n
    keep[0] = True
    keep[n - 1] = True
    stack = [(0, n - 1)]
    while stack:
        start, end = stack.pop()
        if end - start <= 1:
            continue
        x1, y1 = pts[start]
        x2, y2 = pts[end]
        dx = x2 - x1
        dy = y2 - y1
        seg_len_sq = dx * dx + dy * dy
        max_dist_sq = -1.0
        max_idx = start
        for i in range(start + 1, end):
            px, py = pts[i]
            if seg_len_sq == 0.0:
                dist_sq = (px - x1) ** 2 + (py - y1) ** 2
            else:
                t = ((px - x1) * dx + (py - y1) * dy) / seg_len_sq
                if t < 0.0:
                    proj_x, proj_y = x1, y1
                elif t > 1.0:
                    proj_x, proj_y = x2, y2
                else:
                    proj_x, proj_y = x1 + t * dx, y1 + t * dy
                dist_sq = (px - proj_x) ** 2 + (py - proj_y) ** 2
            if dist_sq > max_dist_sq:
                max_dist_sq = dist_sq
                max_idx = i
        if max_dist_sq > tol_sq and max_idx != start:
            keep[max_idx] = True
            stack.append((start, max_idx))
            stack.append((max_idx, end))
    return [pts[i] for i in range(n) if keep[i]]


def simplify_ring(
    raw_ring: list[list[float]], tol: float, precision: int, min_area: float = 0.0
) -> list[list[float]] | None:
    if len(raw_ring) < 4:
        return None
    pts = unwrap_ring_lon(raw_ring)
    # Close ring if unclosed.
    if pts[0] != pts[-1]:
        pts.append(pts[0])
    area = ring_abs_area(pts)
    if min_area > 0.0 and area < min_area:
        return None
    if tol > 0.0 and len(pts) > 5:
        # Split closed ring at vertex farthest from start to preserve shape cleanly.
        x0, y0 = pts[0]
        far_idx = max(
            range(1, len(pts) - 1),
            key=lambda i: (pts[i][0] - x0) ** 2 + (pts[i][1] - y0) ** 2,
        )
        part1 = dp_simplify_open(pts[: far_idx + 1], tol)
        part2 = dp_simplify_open(pts[far_idx:], tol)
        simplified = part1[:-1] + part2
    else:
        simplified = pts

    # Round and deduplicate consecutive identical coordinates.
    rounded: list[list[float]] = []
    for x, y in simplified:
        rx = round(wrap_lon(x), precision)
        ry = round(y, precision)
        if not (-180.0 <= rx <= 180.0 and -90.0 <= ry <= 90.0):
            continue
        if not rounded or rounded[-1][0] != rx or rounded[-1][1] != ry:
            rounded.append([rx, ry])
    if not rounded:
        return None
    if rounded[0] != rounded[-1]:
        rounded.append(list(rounded[0]))
    if len(rounded) < 4:
        return None
    return rounded


def simplify_geometry(
    geom: dict[str, Any] | None,
    tol: float,
    precision: int,
    min_outer_area: float = 0.0,
    min_hole_area: float = 0.0,
) -> dict[str, Any] | None:
    if not geom:
        return None
    gtype = geom.get("type")
    coords = geom.get("coordinates")
    if not coords:
        return None

    if gtype == "Polygon":
        outer = simplify_ring(coords[0], tol, precision, min_outer_area)
        if not outer:
            return None
        rings = [outer]
        for hole in coords[1:]:
            h = simplify_ring(hole, tol, precision, min_hole_area)
            if h:
                rings.append(h)
        return {"type": "Polygon", "coordinates": rings}

    if gtype == "MultiPolygon":
        polys: list[list[list[float]]] = []
        for poly in coords:
            if not poly:
                continue
            outer = simplify_ring(poly[0], tol, precision, min_outer_area)
            if not outer:
                continue
            rings = [outer]
            for hole in poly[1:]:
                h = simplify_ring(hole, tol, precision, min_hole_area)
                if h:
                    rings.append(h)
            polys.append(rings)
        if not polys:
            return None
        if len(polys) == 1:
            return {"type": "Polygon", "coordinates": polys[0]}
        return {"type": "MultiPolygon", "coordinates": polys}

    return None


def first_coord(geom: dict[str, Any]) -> tuple[float, float] | None:
    gtype = geom.get("type")
    coords = geom.get("coordinates")
    if not coords:
        return None
    try:
        if gtype == "Polygon":
            pt = coords[0][0]
            return float(pt[0]), float(pt[1])
        if gtype == "MultiPolygon":
            pt = coords[0][0][0]
            return float(pt[0]), float(pt[1])
    except (IndexError, TypeError, ValueError):
        return None
    return None


def stream_features(path: Path):
    """Yield parsed GeoJSON Feature dicts from line-delimited ArcGIS exports."""
    with path.open("r", encoding="utf-8") as fh:
        for line in fh:
            s = line.strip()
            if s.startswith('{"type":"Feature"'):
                yield json.loads(s.rstrip(","))


def count_geom_vertices(geom: dict[str, Any]) -> int:
    gtype = geom.get("type")
    coords = geom.get("coordinates") or []
    if gtype == "Polygon":
        return sum(len(r) for r in coords)
    if gtype == "MultiPolygon":
        return sum(len(r) for p in coords for r in p)
    return 0


def compact_props(props: dict[str, Any]) -> dict[str, Any]:
    return {k: v for k, v in props.items() if v is not None and v != ""}


def build_features() -> tuple[list[dict[str, Any]], dict[str, Any]]:
    features: list[dict[str, Any]] = []
    counts = Counter()
    hub_counts = Counter()
    hub_title_ref_counts = Counter()
    tenure_counts = Counter()
    skipped_outliers = Counter()
    verts_by_layer = Counter()

    # 1) Hub parcels from parcels_59.geojson
    #    Use light Douglas-Peucker (~1.7 m) + 5 decimals (~1.1 m) for crisp lot outlines.
    parcel_path = SPATIAL_DIR / "parcels_59.geojson"
    print(f"Reading {parcel_path.name} ...")
    for feat in stream_features(parcel_path):
        p = feat.get("properties") or {}
        tk_raw = str(p.get("Tikina") or "").strip().upper()
        cfg = HUB_CONFIG.get(tk_raw)
        if cfg is None:
            continue
        geom_raw = feat.get("geometry")
        pt = first_coord(geom_raw) if geom_raw else None
        if pt is None:
            continue
        lon, lat = pt
        lo_x, hi_x = cfg["lon_range"]
        lo_y, hi_y = cfg["lat_range"]
        if not (lo_x <= lon <= hi_x and lo_y <= lat <= hi_y):
            skipped_outliers[cfg["hub"]] += 1
            continue

        geom = simplify_geometry(geom_raw, tol=0.000018, precision=5, min_outer_area=0.0)
        if geom is None:
            continue

        tenure = normalize_tenure(p.get("Tenure"), fallback="Other")
        area_ha = clean_float(p.get("TitledArea"), 4)
        if area_ha is None:
            area_ha = clean_float(p.get("TotalArea"), 4)
        title_ref = clean_str(p.get("TitleReference"))
        raw_land_type = clean_str(p.get("LandType"))
        # Drop landType when it only restates canonical tenure (saves ~0.8 MB).
        land_type = (
            raw_land_type
            if raw_land_type
            and raw_land_type.lower()
            not in {"private freehold land", "itaukei land", "state land", "freehold land"}
            else None
        )

        props = compact_props(
            {
                "layer": "parcel",
                "hub": cfg["hub"],
                "oid": p.get("OBJECTID"),
                "tenure": tenure,
                "lot": clean_str(p.get("LotNumber")),
                "plan": clean_str(p.get("PlanNumber")),
                "titleRef": title_ref,
                "landName": clean_str(p.get("LandName")),
                "landType": land_type,
                "areaHa": area_ha,
                "purpose": clean_str(p.get("LotPurpose")),
                "province": clean_title_case(p.get("Province")),
                "island": clean_title_case(p.get("Island")),
                "dtcpRef": clean_str(p.get("DTCPReference")),
                "verified": clean_str(p.get("Verified")),
            }
        )
        features.append({"type": "Feature", "geometry": geom, "properties": props})
        counts["parcel"] += 1
        hub_counts[cfg["hub"]] += 1
        if title_ref:
            hub_title_ref_counts[cfg["hub"]] += 1
        tenure_counts[tenure] += 1
        verts_by_layer["parcel"] += count_geom_vertices(geom)

    # 2) Foreshore Leases (292 features — strip Applicant + all editor fields)
    fs_path = SPATIAL_DIR / "foreshore_lease_28.geojson"
    print(f"Reading {fs_path.name} ...")
    for feat in stream_features(fs_path):
        p = feat.get("properties") or {}
        geom = simplify_geometry(
            feat.get("geometry"), tol=0.00005, precision=5, min_outer_area=0.0
        )
        if geom is None:
            continue
        props = compact_props(
            {
                "layer": "foreshore_lease",
                "hub": "national",
                "oid": p.get("OBJECTID"),
                "tenure": "Foreshore",
                "fileHeader": clean_str(p.get("File_Heade")),
                "description": clean_str(p.get("Descriptio")),
                "status": normalize_foreshore_status(p.get("Status")),
                "leaseNo": clean_str(p.get("Lease_Numb")),
                "dateIssued": clean_str(p.get("Date_Issue")),
                "fileStatus": clean_str(p.get("File_Statu")),
                "verified": clean_str(p.get("Verified")),
                "areaM2": clean_float(p.get("Shape__Area"), 1),
                "syntheticApplicant": True,
            }
        )
        features.append({"type": "Feature", "geometry": geom, "properties": props})
        counts["foreshore_lease"] += 1
        verts_by_layer["foreshore_lease"] += count_geom_vertices(geom)

    # 3) iTaukei Lease to State (831 features — all source domain attrs are NULL)
    ils_path = SPATIAL_DIR / "itaukei_lease_to_state_6.geojson"
    print(f"Reading {ils_path.name} ...")
    for feat in stream_features(ils_path):
        p = feat.get("properties") or {}
        geom = simplify_geometry(
            feat.get("geometry"), tol=0.00005, precision=5, min_outer_area=0.0
        )
        if geom is None:
            continue
        props = compact_props(
            {
                "layer": "itaukei_lease_to_state",
                "hub": "national",
                "oid": p.get("OBJECTID"),
                "tenure": "iTaukei",
                "areaM2": clean_float(p.get("Shape__Area"), 1),
                "synthetic": True,
            }
        )
        features.append({"type": "Feature", "geometry": geom, "properties": props})
        counts["itaukei_lease_to_state"] += 1
        verts_by_layer["itaukei_lease_to_state"] += count_geom_vertices(geom)

    # 4) Simplified National Tenure Overview layers (low-zoom context z 5–12.5)
    #    Drop micro-slivers invisible at national overview scale to keep payload lean.
    overview_specs = [
        ("freehold_land_tenure_18.geojson", "Freehold", 0.0015, 4.0e-6),
        ("state_land_tenure_17.geojson", "State", 0.0015, 4.0e-6),
        ("itaukei_land_tenure_19.geojson", "iTaukei", 0.0028, 1.2e-5),
    ]
    for fname, tenure_label, tol, min_area in overview_specs:
        ov_path = SPATIAL_DIR / fname
        print(f"Reading {ov_path.name} (tol={tol}) ...")
        for feat in stream_features(ov_path):
            p = feat.get("properties") or {}
            geom = simplify_geometry(
                feat.get("geometry"),
                tol=tol,
                precision=4,
                min_outer_area=min_area,
                min_hole_area=min_area * 2.0,
            )
            if geom is None:
                continue

            ref = None
            land_name = None
            province = None
            area_ha = None

            if tenure_label == "Freehold":
                c = clean_str(p.get("Comment"))
                if c and CLEAN_REF_RE.match(c):
                    ref = c
            elif tenure_label == "State":
                ref = clean_str(p.get("CGCG_Ref"))
                land_name = clean_str(p.get("Landname"))
                province = clean_title_case(p.get("Province"))
            elif tenure_label == "iTaukei":
                ref = clean_str(p.get("NLC_RECORD"))
                province = clean_title_case(p.get("PROVINCE"))
                area_ha = clean_float(p.get("AREA_M"), 2)

            props = compact_props(
                {
                    "layer": "tenure_overview",
                    "hub": "national",
                    "oid": p.get("OBJECTID"),
                    "tenure": tenure_label,
                    "ref": ref,
                    "landName": land_name,
                    "province": province,
                    "areaHa": area_ha,
                }
            )
            features.append({"type": "Feature", "geometry": geom, "properties": props})
            counts[f"tenure_overview:{tenure_label}"] += 1
            verts_by_layer["tenure_overview"] += count_geom_vertices(geom)

    # Order features so overview renders behind leases/parcels if unfiltered.
    layer_order = {
        "tenure_overview": 0,
        "itaukei_lease_to_state": 1,
        "foreshore_lease": 2,
        "parcel": 3,
    }
    features.sort(key=lambda f: layer_order.get(f["properties"]["layer"], 9))

    # Strict PII guard across every emitted feature.
    for idx, f in enumerate(features):
        keys_lower = {k.lower() for k in f["properties"].keys()}
        bad = keys_lower & BANNED_KEYS
        if bad:
            raise AssertionError(f"Banned PII keys found in feature {idx}: {bad}")

    metadata = {
        "title": "TDIS Phase 1 Prototype — Consolidated Privacy-Safe Spatial Dataset",
        "generatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "crs": "urn:ogc:def:crs:OGC:1.3:CRS84",
        "notice": (
            "Prototype showcase only. Personal, officer, surveyor, applicant, editor, "
            "and mataqali fields were stripped. All iTaukei Lease to State attributes "
            "are synthetic in the app because the source layer contains null domain fields."
        ),
        "hubs": [
            {
                "id": "national",
                "label": "Fiji Overview",
                "center": [178.4, -17.6],
                "zoom": 7.2,
            },
            *[
                {
                    "id": cfg["hub"],
                    "label": cfg["label"],
                    "center": cfg["center"],
                    "zoom": cfg["zoom"],
                    "parcelCount": hub_counts[cfg["hub"]],
                    "titleRefCount": hub_title_ref_counts[cfg["hub"]],
                }
                for cfg in HUB_CONFIG.values()
            ],
        ],
        "featureCounts": dict(counts),
        "parcelTenureCounts": dict(tenure_counts),
        "verticesByLayer": dict(verts_by_layer),
        "skippedOutliers": dict(skipped_outliers),
        "strippedFields": sorted(BANNED_KEYS),
    }
    return features, metadata


def main() -> int:
    if not SPATIAL_DIR.is_dir():
        print(f"ERROR: Spatial source directory not found: {SPATIAL_DIR}", file=sys.stderr)
        return 1

    features, metadata = build_features()
    fc = {
        "type": "FeatureCollection",
        "metadata": metadata,
        "features": features,
    }

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    raw_bytes = json.dumps(fc, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    OUT_PATH.write_bytes(raw_bytes)
    gz_bytes = gzip.compress(raw_bytes, compresslevel=6)

    print("\n=== Consolidated GeoJSON Summary ===")
    print(f"Output:         {OUT_PATH}")
    print(f"Total features: {len(features):,}")
    print(f"Raw size:       {len(raw_bytes) / (1024 * 1024):.2f} MB")
    print(f"Gzipped size:   {len(gz_bytes) / (1024 * 1024):.2f} MB")
    print("By layer:      ", metadata["featureCounts"])
    print("Parcel tenures:", metadata["parcelTenureCounts"])
    print("Vertices:      ", metadata["verticesByLayer"])
    print("Skipped out.:  ", metadata["skippedOutliers"])
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
