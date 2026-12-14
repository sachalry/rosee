#!/usr/bin/env python3
"""Génère config.js à partir des CSV de l'école (outil administrateur).

Usage :
    python3 tools/build_config.py maquette_s01.csv maquette_s02.csv --grading grading.csv -o config.js

Maquettes (une par semestre) : UE, type d'UE, ECTS, ECUE, coefficient, note seuil.
  Colonnes reconnues par leur nom : « UE Code » (facultatif), « UE Libellé », « Type d'UE », « ECTS »,
  « ECUE Code » (facultatif), « ECUE Libellé », « Coefficients », « Note seuil ».
  Sans colonne de code, le semestre est lu dans le nom du fichier (maquette_s02.csv → S2).
  Les libellés contenant des virgules non échappées sont recollés automatiquement.

Évaluations (--grading, facultatif) : semester, course code, course, #, evaluation, type, weighting %.
  Chaque ECUE de la maquette est rattachée à son cours : par code quand la maquette en a,
  sinon par ressemblance du libellé. Le rattachement est affiché pour vérification.
  Les évaluations à 0 % (rattrapages) sont ignorées. Une ECUE sans évaluation garde une seule note.
"""
import argparse, csv, difflib, json, re, sys, unicodedata
from collections import Counter, defaultdict

def warn(msg): print("  ! " + msg, file=sys.stderr)

def read_csv(path):
    with open(path, encoding="utf-8-sig") as f:
        sample = f.read(4096); f.seek(0)
        sep = ";" if sample.count(";") > sample.count(",") else ","
        rows = list(csv.reader(f, delimiter=sep))
    return rows[0], [r for r in rows[1:] if any(c.strip() for c in r)]

def norm(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()
    return " ".join(re.sub(r"[^a-z0-9]+", " ", s).split())

def slug(s):
    s = re.sub(r"\bS\d+\b", "", s)
    return re.sub(r"[^A-Z0-9]+", "", norm(s).upper()) or "X"

def num(s, d):
    s = (s or "").strip().replace(",", ".")
    return float(s) if s else d

def short(code, sem):
    """2627_I_INF_FISE_S02_AG_CEO → AG_CEO"""
    return code.split(f"_S{sem:02d}_", 1)[-1] if f"_S{sem:02d}_" in code else code

# ---------- maquettes ----------
def read_maquette(path):
    hdr, rows = read_csv(path)
    col = lambda name: next((i for i, h in enumerate(hdr) if h.strip().lower().startswith(name.lower())), None)
    c = {k: col(h) for k, h in [("ucode", "UE Code"), ("ulib", "UE Libell"), ("utype", "Type d'UE"), ("ects", "ECTS"),
                                 ("ecode", "ECUE Code"), ("lib", "ECUE Libell"), ("coef", "Coefficient"), ("seuil", "Note seuil")]}
    if c["ecode"] is not None and hdr[c["ecode"]].strip().lower() != "ecue code":
        c["ecode"] = next((i for i, h in enumerate(hdr) if h.strip().lower() == "ecue code"), None)
    n, lib = len(hdr), c["lib"]
    tail = n - 1 - lib
    m = re.search(r"s0*(\d+)", path.rsplit("/", 1)[-1], re.I)
    file_sem = int(m.group(1)) if m else None
    out = []
    for r in rows:
        if len(r) > n:  # virgules non échappées dans le libellé
            r = r[:lib] + [", ".join(x.strip() for x in r[lib:len(r) - tail])] + r[len(r) - tail:]
        if len(r) < n:
            warn(f"ligne ignorée ({path}) : {r}"); continue
        r = [x.strip() for x in r]
        ucode = r[c["ucode"]] if c["ucode"] is not None else ""
        m = re.search(r"_S(\d+)_(.+)$", ucode)
        sem = int(m.group(1)) if m else file_sem
        if sem is None:
            sys.exit(f"Semestre introuvable pour {path} : ajoute une colonne « UE Code » ou mets le numéro dans le nom du fichier.")
        out.append({
            "sem": sem, "ue_id": m.group(2) if m else slug(r[c["ulib"]]), "ue_name": r[c["ulib"]],
            "type": "sae" if "SA" in r[c["utype"]].upper() else "ressources",
            "ects": num(r[c["ects"]], 0), "code": r[c["ecode"]] if c["ecode"] is not None else "",
            "name": r[lib], "coef": num(r[c["coef"]], 1), "seuil": r[c["seuil"]],
        })
    return out

# ---------- évaluations ----------
def read_grading(path):
    hdr, rows = read_csv(path)
    h = {x.strip().lower(): i for i, x in enumerate(hdr)}
    need = ["semester", "course code", "course", "#", "evaluation", "weighting %"]
    miss = [k for k in need if k not in h]
    if miss: sys.exit(f"{path} : colonnes manquantes {miss}")
    courses = {}
    for r in rows:
        code = r[h["course code"]].strip()
        m = re.search(r"_S(\d+)_", code) or re.search(r"(\d+)\s*$", r[h["semester"]])
        if not m: warn(f"semestre inconnu : {code}"); continue
        co = courses.setdefault(code, {"code": code, "sem": int(m.group(1)), "name": r[h["course"]].strip(), "evals": []})
        co["evals"].append({"n": r[h["#"]].strip(), "name": r[h["evaluation"]].strip(),
                            "type": r[h["type"]].strip() if "type" in h else "", "weight": num(r[h["weighting %"]], 0)})
    return courses

def name_key(name):
    """Libellé normalisé + marqueur de groupe PA / PC éventuel (« SAE PC Jeu3D »)."""
    words = norm(name).split()
    grp = next((w for w in words if w in ("pa", "pc")), None)
    return " ".join(w for w in words if w not in ("pa", "pc")), grp

def attach(ecues, courses):
    """Rattache chaque ECUE à un cours : par code, sinon par libellé (le plus ressemblant d'abord, un cours par ECUE)."""
    taken, link = set(), {}
    for i, e in enumerate(ecues):
        if not e["code"]: continue
        hit = courses.get(e["code"]) or next((co for c, co in courses.items() if e["code"].startswith(c + "_")), None)
        if hit and hit["code"] not in taken:
            link[i] = hit; taken.add(hit["code"])
    pairs = []
    for i, e in enumerate(ecues):
        if i in link: continue
        ek, eg = name_key(e["name"])
        for co in courses.values():
            if co["sem"] != e["sem"]: continue
            if eg and f"_{eg.upper()}_" not in co["code"]: continue
            ck, _ = name_key(co["name"])
            pairs.append((difflib.SequenceMatcher(None, ek, ck).ratio(), i, co["code"]))
    for score, i, code in sorted(pairs, reverse=True):
        if score < 0.75 or i in link or code in taken: continue
        link[i] = courses[code]; taken.add(code)
    return link

def label(v):
    """Nom court affiché au-dessus de la case : la 1re proposition, sinon le type d'évaluation."""
    name = v["name"]
    if len(name) <= 40: return name
    first = re.split(r"[,.;:(]", name, 1)[0].strip()
    return first if len(first) <= 40 else (v["type"] or first[:38] + "…")

def evals_for(course):
    ev = [dict(v, full=v["name"], name=label(v)) for v in course["evals"] if v["weight"] > 0]
    dup = Counter(v["name"] for v in ev)
    seen = Counter()
    out = []
    for v in ev:
        name = v["name"]
        if dup[name] > 1:
            seen[name] += 1; name = f"{name} {seen[name]}"
        e = {"id": "e" + v["n"], "name": name, "type": v["type"], "coef": v["weight"]}
        if v["full"] != v["name"]: e["detail"] = v["full"]
        out.append(e)
    return out

# ---------- assemblage ----------
def build(maquettes, courses):
    ecues = [e for m in maquettes for e in m]
    link = attach(ecues, courses) if courses else {}
    sems = defaultdict(dict)
    for i, e in enumerate(ecues):
        ues = sems[e["sem"]]
        ue = ues.setdefault(e["ue_id"], {"id": e["ue_id"], "name": e["ue_name"], "type": e["type"], "ects": e["ects"], "ecues": [], "_ects": set()})
        ue["_ects"].add(e["ects"])
        co = link.get(i)
        eid = short(co["code"], e["sem"]) if co and not e["code"] else short(e["code"], e["sem"]) if e["code"] else slug(e["name"])
        if eid.startswith(ue["id"] + "_"): eid = eid[len(ue["id"]) + 1:]
        base, k = eid, 2
        while any(x["id"] == eid for x in ue["ecues"]): eid = f"{base}_{k}"; k += 1
        ec = {"id": eid, "name": e["name"], "coef": e["coef"], "seuil": e["seuil"], "course": co["code"] if co else None}
        if co: ec["evals"] = evals_for(co)
        ue["ecues"].append(ec)
    # notes seuils vides : celle des autres ECUE de l'UE, sinon 10 pour une SAE et 0 pour une UE Ressources
    for s, ues in sems.items():
        for ue in ues.values():
            given = [num(x["seuil"], None) for x in ue["ecues"] if x["seuil"]]
            for x in ue["ecues"]:
                if x["seuil"]: x["seuil"] = num(x["seuil"], 0); continue
                x["seuil"] = given[0] if given else (10 if ue["type"] == "sae" else 0)
                warn(f"S{s} {ue['name']} / {x['name']} : note seuil vide → {x['seuil']:g}")
            if len(ue["_ects"]) > 1:
                warn(f"S{s} {ue['name']} : ECTS différents selon les lignes {sorted(ue['_ects'])} → {ue['ects']:g} (1re ligne)")
    unused = [co for co in courses.values() if co["code"] not in {l["code"] for l in link.values()}]
    return sems, link, ecues, unused

def js(v): return json.dumps(v, ensure_ascii=False)
def n(x): return f"{x:g}"

def render(sems, title, version):
    out = [f"""/*
 * Maquette pédagogique, générée par tools/build_config.py.
 * Pour la modifier : régénérer depuis les CSV de l'école, ou éditer à la main.
 * ⚠ Garder les mêmes id (UE, ECUE, évaluation) pour ne pas effacer les notes déjà saisies par les étudiants.
 * evals : évaluations de l'ECUE, coef = pondération en %. Sans evals, l'ECUE a une seule note.
 */
window.GRADE_CONFIG = {{
  title: {js(title)},
  version: {js(version)},
  passMark: 10,
  fxMark: 8,
  semesters: ["""]
    for s in sorted(sems):
        out.append(f'    {{\n      id: "S{s}", name: "Semestre {s}",\n      ues: [')
        for ue in sems[s].values():
            out.append(f'        {{ id: {js(ue["id"])}, name: {js(ue["name"])}, type: "{ue["type"]}", ects: {n(ue["ects"])}, ecues: [')
            for e in ue["ecues"]:
                head = f'          {{ id: {js(e["id"])}, name: {js(e["name"])}, coef: {n(e["coef"])}, seuil: {n(e["seuil"])}'
                if not e.get("evals"):
                    out.append(head + " },"); continue
                out.append(head + ", evals: [")
                for v in e["evals"]:
                    extra = f', detail: {js(v["detail"])}' if v.get("detail") else ""
                    out.append(f'            {{ id: {js(v["id"])}, name: {js(v["name"])}, type: {js(v["type"])}, coef: {n(v["coef"])}{extra} }},')
                out.append("          ] },")
            out.append("        ] },")
        out.append("      ],\n    },")
    out.append("  ],\n};\n")
    return "\n".join(out)

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("csv", nargs="+", help="maquettes, une par semestre")
    ap.add_argument("-g", "--grading", help="CSV des évaluations (grading.csv)")
    ap.add_argument("-o", "--output", default="config.js")
    ap.add_argument("--title", default="Cycle préparatoire, 1re année")
    ap.add_argument("--version", default="2026-2027")
    a = ap.parse_args()
    courses = read_grading(a.grading) if a.grading else {}
    sems, link, ecues, unused = build([read_maquette(p) for p in a.csv], courses)
    with open(a.output, "w", encoding="utf-8") as f:
        f.write(render(sems, a.title, a.version))

    if courses:
        print("\nRattachement ECUE → cours (à vérifier) :")
        for i, e in enumerate(ecues):
            co = link.get(i)
            how = "code" if co and e["code"] else "libellé" if co else "—"
            print(f"  S{e['sem']} {e['name'][:48]:<48} {how:<7} {short(co['code'], e['sem']) + f' ({len(evals_for(co))} éval.)' if co else 'aucune évaluation : une seule note'}")
        if unused:
            print("\nCours du fichier d'évaluations absents des maquettes (ignorés) :")
            for co in unused: print(f"  S{co['sem']} {short(co['code'], co['sem'])} · {co['name']}")
    print()
    for s in sorted(sems):
        ues = sems[s].values()
        print(f"S{s} : {len(ues)} UE, {sum(len(u['ecues']) for u in ues)} ECUE, "
              f"{sum(len(e.get('evals') or [1]) for u in ues for e in u['ecues'])} notes, {n(sum(u['ects'] for u in ues))} ECTS")
    print(f"→ {a.output}")

if __name__ == "__main__":
    main()
