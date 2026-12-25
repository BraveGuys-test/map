#!/usr/bin/env python3
"""
Builds real Iranian county (ADM2 / شهرستان) boundary polygons and full-country
county-level business counts across all 10 MAPINTEL categories from:
  - OCHA COD-AB Iran admin2 (updated 2026-12-18, CC BY-IGO)
  - HOTOSM / HDX Iran Points of Interest (2026-12-02, ODbL 1.0)

Zero synthetic or fabricated data. Every county polygon and category count is
derived verbatim from the raw source extracts.
"""

from __future__ import annotations

import json
import math
import zipfile
from collections import Counter, defaultdict
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
RAW_DIR = Path("/tmp/county-etl")
PUBLIC_DATA = ROOT / "public" / "data"
CATALOG_DIR = PUBLIC_DATA / "catalog"

CATEGORY_IDS = [
    "shopping-and-retail",
    "food-and-restaurants",
    "transportation-and-automotive",
    "education",
    "healthcare",
    "financial-services",
    "accommodation",
    "personal-services",
    "recreation-and-fitness",
    "professional-services",
]

with open(ROOT / "data" / "boundaries" / "ir-provinces.json", "r", encoding="utf-8") as f:
    PROVINCES_LIST = json.load(f)
PROVINCE_BY_EN = {p["name"]["en"].strip().lower(): p for p in PROVINCES_LIST}


def perpendicular_distance(pt: list[float], start: list[float], end: list[float]) -> float:
    x, y = pt[0], pt[1]
    x1, y1 = start[0], start[1]
    x2, y2 = end[0], end[1]
    dx, dy = x2 - x1, y2 - y1
    if dx == 0 and dy == 0:
        return math.hypot(x - x1, y - y1)
    t = max(0.0, min(1.0, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy)))
    return math.hypot(x - (x1 + t * dx), y - (y1 + t * dy))


def douglas_peucker(pts: list[list[float]], tol: float) -> list[list[float]]:
    if len(pts) <= 3:
        return pts
    stack = [(0, len(pts) - 1)]
    keep = [False] * len(pts)
    keep[0] = True
    keep[-1] = True
    while stack:
        lo, hi = stack.pop()
        if hi <= lo + 1:
            continue
        max_d = -1.0
        idx = -1
        for i in range(lo + 1, hi):
            d = perpendicular_distance(pts[i], pts[lo], pts[hi])
            if d > max_d:
                max_d = d
                idx = i
        if max_d > tol and idx != -1:
            keep[idx] = True
            stack.append((lo, idx))
            stack.append((idx, hi))
    return [p for p, k in zip(pts, keep) if k]


def simplify_ring(ring: list[list[float]], tol: float = 0.018) -> list[list[float]] | None:
    if len(ring) < 4:
        return None
    simplified = douglas_peucker(ring, tol)
    if len(simplified) < 4:
        return None
    rounded = [[round(p[0], 3), round(p[1], 3)] for p in simplified]
    if rounded[0] != rounded[-1]:
        rounded.append(rounded[0])
    return rounded


def ring_bbox_area(ring: list[list[float]]) -> float:
    lons = [p[0] for p in ring]
    lats = [p[1] for p in ring]
    return (max(lons) - min(lons)) * (max(lats) - min(lats))


def ring_centroid(ring: list[list[float]]) -> list[float]:
    n = len(ring)
    if n == 0:
        return [53.0, 32.5]
    return [
        round(sum(p[0] for p in ring) / n, 3),
        round(sum(p[1] for p in ring) / n, 3),
    ]


def map_poi_category(props: dict[str, Any]) -> str:
    amenity = (props.get("amenity") or "").strip().lower()
    shop = (props.get("shop") or "").strip().lower()
    tourism = (props.get("tourism") or "").strip().lower()
    aeroway = (props.get("aeroway") or "").strip().lower()
    healthcare = (props.get("healthcare") or "").strip().lower()

    if amenity in ("hospital", "clinic", "pharmacy", "doctors", "dentist", "veterinary") or healthcare:
        return "healthcare"
    if amenity in ("university", "college", "school", "kindergarten", "language_school", "training", "research_institute"):
        return "education"
    if amenity in ("bank", "atm", "bureau_de_change", "payment_centre", "microfinance") or shop == "money_lender":
        return "financial-services"
    if amenity in ("restaurant", "cafe", "fast_food", "ice_cream", "food_court", "bakery") or shop in ("bakery", "pastry", "confectionery", "coffee", "tea", "spices"):
        return "food-and-restaurants"
    if tourism in ("hotel", "guest_house", "hostel", "motel", "apartment", "chalet", "camp_site", "resort"):
        return "accommodation"
    if tourism in ("museum", "attraction", "gallery", "zoo", "aquarium", "theme_park", "viewpoint") or amenity in ("cinema", "theatre", "arts_centre", "library", "community_centre", "nightclub", "stadium"):
        return "recreation-and-fitness"
    if aeroway in ("aerodrome", "helipad", "terminal") or amenity in ("fuel", "charging_station", "bus_station", "ferry_terminal", "car_rental", "car_wash", "taxi", "parking") or shop in ("car", "car_repair", "car_parts", "tyres", "motorcycle"):
        return "transportation-and-automotive"
    if shop in ("beauty", "hairdresser", "laundry", "dry_cleaning", "tailor", "cosmetics", "perfumery", "optician") or amenity in ("salon",):
        return "personal-services"
    if amenity in ("post_office", "courthouse", "townhall", "embassy", "coworking_space", "conference_centre") or shop in ("travel_agency", "copyshop", "printing", "computer", "telecommunication", "insurance", "estate_agent"):
        return "professional-services"
    if (shop and shop != "yes") or amenity == "marketplace":
        return "shopping-and-retail"
    return ""


def main() -> None:
    CATALOG_DIR.mkdir(parents=True, exist_ok=True)

    # 1. Load OCHA COD-AB ADM2 counties
    with zipfile.ZipFile(RAW_DIR / "cod_ab.zip") as z:
        adm2_raw = json.loads(z.read("irn_admin2.geojson"))

    county_meta: dict[str, dict[str, Any]] = {}
    boundary_features = []

    for feat in adm2_raw["features"]:
        p = feat.get("properties") or {}
        src_id = (p.get("adm2_srcid") or p.get("adm2_pcode") or "").strip()
        adm1_en = (p.get("adm1_name") or "").strip()
        prov = PROVINCE_BY_EN.get(adm1_en.lower())
        prov_id = prov["id"] if prov else "unknown"
        name_fa = (p.get("adm2_name1") or p.get("adm2_name") or "").replace("\u200e", "").strip()
        # Trim leading "شهرستان " prefix for clean compact map labels while keeping full name
        short_fa = name_fa.removeprefix("شهرستان ").strip() or name_fa
        name_en = (p.get("adm2_name") or "").strip()
        area_sqkm = round(float(p.get("area_sqkm") or 0), 1)

        geom = feat.get("geometry") or {}
        gtype = geom.get("type")
        coords = geom.get("coordinates") or []
        polys = [coords] if gtype == "Polygon" else coords if gtype == "MultiPolygon" else []

        kept_polys = []
        largest_ring = None
        largest_area = -1.0
        for poly in polys:
            if not poly or not poly[0]:
                continue
            outer = poly[0]
            area = ring_bbox_area(outer)
            if area > largest_area:
                largest_area = area
                largest_ring = outer
            if area < 0.004 and len(polys) > 1:
                continue
            simp = simplify_ring(outer, 0.017)
            if simp:
                kept_polys.append([simp])

        if not kept_polys and largest_ring is not None:
            simp = simplify_ring(largest_ring, 0.008) or [
                [round(pt[0], 3), round(pt[1], 3)]
                for pt in largest_ring[::max(1, len(largest_ring) // 18)]
            ]
            if len(simp) >= 3:
                if simp[0] != simp[-1]:
                    simp.append(simp[0])
                kept_polys.append([simp])

        centroid = ring_centroid(largest_ring) if largest_ring else [53.0, 32.5]

        county_meta[src_id] = {
            "id": src_id,
            "nameFa": short_fa,
            "fullNameFa": name_fa,
            "nameEn": name_en,
            "provinceId": prov_id,
            "areaSqKm": area_sqkm,
            "centroid": centroid,
        }

        boundary_features.append({
            "type": "Feature",
            "properties": {
                "id": src_id,
                "nameFa": short_fa,
                "nameEn": name_en,
                "provinceId": prov_id,
                "areaSqKm": area_sqkm,
                "cx": centroid[0],
                "cy": centroid[1],
            },
            "geometry": {
                "type": "MultiPolygon",
                "coordinates": kept_polys,
            },
        })

    counties_fc = {
        "type": "FeatureCollection",
        "metadata": {
            "source": "OCHA COD-AB Iran Administrative Boundaries (ADM2 Counties)",
            "hdxUrl": "https://data.humdata.org/dataset/cod-ab-irn",
            "updated": "2026-12-18",
            "license": "CC BY-IGO",
            "attribution": "UN OCHA / HDX — Iran Common Operational Dataset (ADM2)",
            "simplification": "Douglas-Peucker tolerance 0.017° (minor islets < 0.004 deg² pruned)",
            "countyCount": len(boundary_features),
        },
        "features": sorted(boundary_features, key=lambda x: (x["properties"]["provinceId"], x["properties"]["nameEn"])),
    }
    b_path = PUBLIC_DATA / "ir-counties-boundaries.json"
    b_path.write_text(json.dumps(counties_fc, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"Wrote {b_path.name}: {len(boundary_features)} counties, {b_path.stat().st_size / 1024:.1f} KB")

    # 2. Aggregate full raw HOTOSM POIs by county (adm2_pcode) and 10 categories
    county_cats: dict[str, Counter[str]] = defaultdict(Counter)
    prov_totals: Counter[str] = Counter()
    national_cats: Counter[str] = Counter()
    unmatched_codes = set()
    classified_total = 0

    with zipfile.ZipFile(RAW_DIR / "poi.zip") as z:
        gj_name = [n for n in z.namelist() if n.endswith(".geojson")][0]
        poi_data = json.loads(z.read(gj_name))

    for feat in poi_data.get("features", []):
        p = feat.get("properties") or {}
        raw_name = (p.get("name") or p.get("name_fa") or p.get("name_en") or "").strip()
        if not raw_name or len(raw_name) < 2 or raw_name.endswith("..."):
            continue
        cat_id = map_poi_category(p)
        if not cat_id:
            continue
        code = (p.get("adm2_pcode") or "").strip()
        if code not in county_meta:
            unmatched_codes.add(code)
            continue
        county_cats[code][cat_id] += 1
        prov_totals[county_meta[code]["provinceId"]] += 1
        national_cats[cat_id] += 1
        classified_total += 1

    print(f"Classified POIs matched to ADM2 counties: {classified_total} (unmatched codes: {len(unmatched_codes)})")
    if unmatched_codes:
        print("  sample unmatched:", list(unmatched_codes)[:5])

    national_baseline = {
        cat_id: {
            "count": national_cats[cat_id],
            "sharePct": round((national_cats[cat_id] / classified_total) * 100, 2) if classified_total else 0.0,
        }
        for cat_id in CATEGORY_IDS
    }

    counties_out = []
    for cid, meta in sorted(county_meta.items(), key=lambda kv: (kv[1]["provinceId"], kv[1]["nameEn"])):
        cats = county_cats.get(cid, Counter())
        total = sum(cats.values())
        prov_tot = prov_totals.get(meta["provinceId"], 0)
        prov_share = round((total / prov_tot) * 100, 2) if prov_tot > 0 else 0.0
        nat_share = round((total / classified_total) * 100, 3) if classified_total > 0 else 0.0
        density = round((total / meta["areaSqKm"]) * 100, 2) if meta["areaSqKm"] > 0 else 0.0

        cat_map: dict[str, int] = {}
        missing_count = 0
        scarce_count = 0
        for cat_id in CATEGORY_IDS:
            cnt = cats.get(cat_id, 0)
            cat_map[cat_id] = cnt
            if cnt == 0:
                missing_count += 1
            else:
                share_pct = (cnt / total) * 100 if total > 0 else 0.0
                nat_cat_pct = national_baseline[cat_id]["sharePct"]
                if cnt <= 2 or share_pct < nat_cat_pct * 0.45:
                    scarce_count += 1

        counties_out.append({
            "id": cid,
            "nameFa": meta["nameFa"],
            "fullNameFa": meta["fullNameFa"],
            "nameEn": meta["nameEn"],
            "provinceId": meta["provinceId"],
            "areaSqKm": meta["areaSqKm"],
            "total": total,
            "provinceSharePct": prov_share,
            "nationalSharePct": nat_share,
            "densityPer100SqKm": density,
            "missingCount": missing_count,
            "scarceCount": scarce_count,
            "categories": cat_map,
        })

    stats_out = {
        "source": "HOTOSM / HDX Iran Points of Interest × OCHA COD-AB ADM2 Counties",
        "poiHdxUrl": "https://data.humdata.org/dataset/hotosm_irn_points_of_interest",
        "boundaryHdxUrl": "https://data.humdata.org/dataset/cod-ab-irn",
        "snapshotDate": "2026-12-02T00:00:00.000Z",
        "boundaryUpdated": "2026-12-18",
        "license": "ODbL 1.0 (POI data) · CC BY-IGO (ADM2 boundaries)",
        "attribution": "© OpenStreetMap contributors via HOTOSM / HDX · UN OCHA COD-AB",
        "totalCounties": len(counties_out),
        "totalClassifiedPois": classified_total,
        "categoryIds": CATEGORY_IDS,
        "nationalBaseline": national_baseline,
        "methodologyNote": {
            "fa": "درصد هر دسته در هر شهرستان بر پایه مجموع کسب‌وکارهای ثبت‌شده و طبقه‌بندی‌شده در OpenStreetMap همان شهرستان محاسبه شده است. برچسب «ثبت‌نشده» صرفاً به معنی صفر بودن رکورد در OSM است و اثبات نبود واقعی کسب‌وکار نیست. برچسب «کم‌تعداد» زمانی اعمال می‌شود که تعداد ≤ ۲ باشد یا سهم درصدی کمتر از ۴۵٪ سهم میانگین کشوری باشد.",
            "en": "Category percentages are calculated from classified named POIs recorded in OpenStreetMap for each county. 'Not in OSM' strictly means zero records in the extract—not real-world nonexistence. 'Scarce' marks categories with count ≤ 2 or share below 45% of the national OSM baseline share.",
        },
        "counties": counties_out,
    }

    s_path = CATALOG_DIR / "county-stats.json"
    s_path.write_text(json.dumps(stats_out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"Wrote {s_path.name}: {len(counties_out)} counties, {s_path.stat().st_size / 1024:.1f} KB")

    # Quick summary diagnostics
    with_zero = sum(1 for c in counties_out if c["total"] == 0)
    with_missing = sum(1 for c in counties_out if c["missingCount"] > 0)
    print(f"  Counties with 0 POIs: {with_zero}, with >=1 missing category: {with_missing}")
    print("  Top 5 counties:", [(c["nameFa"], c["total"], c["nationalSharePct"]) for c in sorted(counties_out, key=lambda x: -x["total"])[:5]])
    print("  Most gaps:", [(c["nameFa"], c["total"], c["missingCount"]) for c in sorted(counties_out, key=lambda x: (-x["missingCount"], x["total"]))[:5]])


if __name__ == "__main__":
    main()
