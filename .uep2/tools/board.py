#!/usr/bin/env python3
"""Check task dependencies/status/evidence and render a human-readable mission board."""
import argparse,json,re,sys
from pathlib import Path
STATES={"todo","doing","blocked","done","deferred"}
def clean(s):return str(s).replace("\n"," ").replace("\r"," ").replace("|","\\|").replace("<","&lt;").replace(">","&gt;")
def validate(doc):
    for k in ("goal","scope","stop_condition"):
        if not isinstance(doc.get(k),str) or not doc[k].strip(): raise ValueError(f"{k} missing")
    if type(doc.get("approved")) is not bool or doc.get("mode") not in {"guided","autopilot","review"}: raise ValueError("invalid mode/approval")
    tasks=doc.get("tasks")
    if not isinstance(tasks,list) or not tasks: raise ValueError("nonempty tasks required")
    by={}
    for t in tasks:
        id=t["id"]
        if not isinstance(id,str) or not re.fullmatch(r"[A-Za-z0-9_-]+",id) or id in by: raise ValueError("invalid/duplicate id")
        by[id]=t
        if not isinstance(t["title"],str) or not t["title"].strip():raise ValueError(f"{id}: title")
        if type(t["priority"]) is not int or t["priority"]<1 or t["status"] not in STATES:raise ValueError(f"{id}: status/priority")
        if not isinstance(t["depends_on"],list) or not all(isinstance(d,str) for d in t["depends_on"]) or len(set(t["depends_on"]))!=len(t["depends_on"]):raise ValueError(f"{id}: invalid deps")
        if not isinstance(t["acceptance"],list) or not t["acceptance"]:raise ValueError(f"{id}: acceptance missing")
        for a in t["acceptance"]:
            if not isinstance(a["text"],str) or not a["text"].strip() or type(a["done"]) is not bool or not isinstance(a["evidence"],str):raise ValueError(f"{id}: invalid acceptance")
            if a["done"] and not a["evidence"].strip():raise ValueError(f"{id}: checked criterion without evidence")
        if t["status"]=="done" and not all(a["done"] for a in t["acceptance"]):raise ValueError(f"{id}: done without all criteria")
        if t["status"] in {"done","doing"} and not doc["approved"]:raise ValueError(f"{id}: mission not approved")
    for t in tasks:
        for d in t["depends_on"]:
            if d not in by:raise ValueError(f"{t['id']}: unknown dependency {d}")
            if t["status"] in {"doing","done"} and by[d]["status"]!="done":raise ValueError(f"{t['id']}: dependency {d} incomplete")
    active=set();seen=set()
    def visit(i):
        if i in active:raise ValueError("dependency cycle")
        if i in seen:return
        active.add(i)
        for d in by[i]["depends_on"]:visit(d)
        active.remove(i);seen.add(i)
    for i in by:visit(i)
    return tasks,by
def render(doc):
    tasks,by=validate(doc)
    done=sum(t["status"]=="done" for t in tasks)
    ready=[t for t in tasks if t["status"] in {"todo","doing"} and all(by[d]["status"]=="done" for d in t["depends_on"])]
    ready.sort(key=lambda t:(t["status"]!="doing",t["priority"],t["id"]))
    lines=["# Mission Board","",f"**Ziel:** {clean(doc['goal'])}",f"**Scope:** {clean(doc['scope'])}",f"**Modus:** {doc['mode']} | **Freigabe:** {'ja' if doc['approved'] else 'nein'}",f"**Stop:** {clean(doc['stop_condition'])}",f"**Fortschritt:** {done}/{len(tasks)} erledigt (Status, keine Qualitätsgarantie)","",f"**Nächster Vorschlag:** {clean(ready[0]['title']) if ready else 'kein freier Task'}" if doc["approved"] else "**Nächster Schritt:** Mission freigeben lassen.",""]
    for t in sorted(tasks,key=lambda x:(x["priority"],x["id"])):
        lines.append(f"- [{'x' if t['status']=='done' else ' '}] **{t['id']} – {clean(t['title'])}** [{t['status']}; P{t['priority']}]")
        if t["depends_on"]:lines.append("  - Abhängig von: "+", ".join(t["depends_on"]))
        for a in t["acceptance"]:
            lines.append(f"  - [{'x' if a['done'] else ' '}] {clean(a['text'])}"+(f" — Nachweis: {clean(a['evidence'])}" if a['evidence'] else ""))
        if t.get("notes"):lines.append("  - Hinweis: "+clean(t["notes"]))
    lines.extend(["","Automatische Prüfung bestätigt nur Struktur und vorhandene Nachweisreferenzen; nicht deren Wahrheit."])
    return "\n".join(lines)+"\n"
def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("mission",type=Path);p.add_argument("--out",type=Path);a=p.parse_args()
    try:
        text=render(json.loads(a.mission.read_text(encoding="utf-8")))
        if a.out:
            if a.out.is_symlink() or a.out.resolve()==a.mission.resolve():raise ValueError("unsafe output")
            a.out.write_text(text,encoding="utf-8")
        else:print(text,end="")
    except (OSError,ValueError,TypeError,KeyError,AttributeError,RecursionError) as e:
        print(f"INVALID BOARD: {e}",file=sys.stderr);return 2
    return 0
if __name__=="__main__":sys.exit(main())
