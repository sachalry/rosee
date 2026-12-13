#!/usr/bin/env python3
"""Génère config.js à partir des maquettes CSV de l'école (outil administrateur).

Usage :
    python3 tools/build_config.py maquette_s01.csv [maquette_s02.csv ...] -o config.js

Colonnes attendues : UE Code, UE Libellé, Type d'UE, ECTS, …, ECUE Code, …,
ECUE Libellé, Référent(s), Coefficients, Note seuil.
Les libellés contenant des virgules non échappées sont recollés automatiquement.
"""
import argparse, csv, json, re, sys

def read_maquette(path):
    with open(path, encoding="utf-8-sig") as f:
        sample = f.read(4096); f.seek(0)
        sep = ";" if sample.count(";") > sample.count(",") else ","
        rows = list(csv.reader(f, delimiter=sep))
    hdr, rows = rows[0], [r for r in rows[1:] if any(c.strip() for c in r)]
    n = len(hdr)
    lib = next(i for i, h in enumerate(hdr) if "ECUE Libell" in h)
    tail = n - 1 - lib
    sems = {}
    for r in rows:
        if len(r) > n:
            r = r[:lib] + [", ".join(x.strip() for x in r[lib:len(r) - tail])] + r[len(r) - tail:]
        if len(r) < n:
            print(f"  ligne ignorée : {r}", file=sys.stderr); continue
        r = [c.strip() for c in r]
        ucode, ulib, utype, ects, ecode = r[0], r[1], r[2], r[3], r[5]
        m = re.search(r"_S(\d+)_(.+)$", ucode)
        if not m:
            print(f"  code UE non reconnu : {ucode}", file=sys.stderr); continue
        sid, uid = f"S{int(m.group(1))}", m.group(2)
        eid = ecode.split(f"_S{m.group(1)}_", 1)[-1]
        if eid.startswith(uid + "_"): eid = eid[len(uid) + 1:]
        ues = sems.setdefault(sid, {})
        ue = ues.setdefault(uid, {"id": uid, "name": ulib, "type": "sae" if "SA" in utype.upper() else "ressources",
                                  "ects": int(float(ects or 0)), "ecues": []})
        num = lambda s, d: float(s.replace(",", ".")) if s else d
        ue["ecues"].append({"id": eid, "name": r[lib], "coef": num(r[-2], 1), "seuil": num(r[-1], 0)})
    return sems

def js(v): return json.dumps(v, ensure_ascii=False)
def n(x): return f"{x:g}"

def render(sems, title, version):
    out = [f"""/*
 * Maquette pédagogique, générée par tools/build_config.py.
 * Pour la modifier : régénérer depuis les CSV de l'école, ou éditer à la main.
 * ⚠ Garder les mêmes id pour ne pas effacer les notes déjà saisies par les étudiants.
 */
window.GRADE_CONFIG = {{
  title: {js(title)},
  version: {js(version)},
  passMark: 10,
  fxMark: 8,
  semesters: ["""]
    for sid in sorted(sems, key=lambda s: int(s[1:])):
        out.append(f'    {{\n      id: "{sid}", name: "Semestre {sid[1:]}",\n      ues: [')
        for ue in sems[sid].values():
            out.append(f'        {{ id: {js(ue["id"])}, name: {js(ue["name"])}, type: "{ue["type"]}", ects: {ue["ects"]}, ecues: [')
            for e in ue["ecues"]:
                out.append(f'          {{ id: {js(e["id"])}, name: {js(e["name"])}, coef: {n(e["coef"])}, seuil: {n(e["seuil"])} }},')
            out.append("        ] },")
        out.append("      ],\n    },")
    out.append("  ],\n};\n")
    return "\n".join(out)

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("csv", nargs="+")
    ap.add_argument("-o", "--output", default="config.js")
    ap.add_argument("--title", default="Cycle préparatoire, 1re année")
    ap.add_argument("--version", default="2026-2027")
    a = ap.parse_args()
    sems = {}
    for p in a.csv:
        for sid, ues in read_maquette(p).items():
            sems[sid] = ues
    with open(a.output, "w", encoding="utf-8") as f:
        f.write(render(sems, a.title, a.version))
    for sid in sorted(sems):
        ues = sems[sid].values()
        print(f"{sid} : {len(ues)} UE, {sum(len(u['ecues']) for u in ues)} ECUE, {sum(u['ects'] for u in ues)} ECTS")
    print(f"→ {a.output}")

if __name__ == "__main__":
    main()
