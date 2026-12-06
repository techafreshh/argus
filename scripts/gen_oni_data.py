"""Regenerate web/src/landing/data/oni.ts from fixtures/noaa_oni.csv."""
import csv
import json
import os

rows = []
with open("fixtures/noaa_oni.csv") as f:
    for r in csv.reader(f):
        if not r or r[0].startswith(("#", "month")):
            continue
        rows.append({"m": r[0], "sst": float(r[1]), "oni": float(r[2])})
os.makedirs("web/src/landing/data", exist_ok=True)
with open("web/src/landing/data/oni.ts", "w") as f:
    f.write(
        "// GENERATED from fixtures/noaa_oni.csv (NOAA CPC ONI v5 + OISST). 528 months, 1982-01 → 2025-12.\n"
        "// Regenerate with: python3 scripts/gen_oni_data.py\n"
        "export type OniMonth = { m: string; sst: number; oni: number };\n"
        f"export const ONI: OniMonth[] = {json.dumps(rows, separators=(",", ":"))};\n"
    )
print(f"wrote {len(rows)} months")
