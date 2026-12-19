"""Read-only preflight for an approved cloud cycle; never launches tasks or grants permission."""
import json,sys,datetime,subprocess
from pathlib import Path
def select(policy,mission,branch,now):
    if policy.get("approved") is not True or policy.get("allow_scheduled_edits") is not True:
        raise ValueError("No explicitly approved scheduled edit policy")
    expected=policy.get("approved_branch")
    if not isinstance(expected,str) or not expected or expected in ("main","master","HEAD") or expected.startswith("REPLACE") or branch!=expected:
        raise ValueError("Use exact dedicated approved branch")
    until=datetime.datetime.fromisoformat(policy["expires_at_utc"].replace("Z","+00:00"))
    if until.tzinfo is None or until<=now:raise ValueError("Mission expiry invalid or reached")
    limits={}
    for k,upper in (("max_tasks_per_run",3),("max_agents_per_run",6),("max_minutes_per_run",60)):
        v=policy.get(k)
        if type(v) is not int or not 1<=v<=upper:raise ValueError("Invalid bounded limit: "+k)
        limits[k]=v
    if mission.get("approved") is not True or mission.get("mode")!="autopilot":
        raise ValueError("V2 mission not approved in autopilot mode")
    tasks=mission["tasks"]
    if not isinstance(tasks,list) or not tasks:raise ValueError("No mission tasks")
    by={t["id"]:t for t in tasks}
    if len(by)!=len(tasks):raise ValueError("Duplicate task ID")
    for t in tasks:
        if t["status"] not in ("todo","doing","blocked","done","deferred") or type(t["priority"]) is not int or t["priority"]<1 or not t["acceptance"]:raise ValueError("Invalid task")
        if any(d not in by for d in t["depends_on"]):raise ValueError("Unknown dependency")
        if t["status"]=="done" and not all(a.get("done") is True and isinstance(a.get("evidence"),str) and a["evidence"].strip() for a in t["acceptance"]):raise ValueError("Done task lacks evidence")
    if any(t["status"]=="doing" for t in tasks):raise ValueError("Active work or abandoned checkpoint: reconcile first")
    ready=[t for t in tasks if t["status"]=="todo" and all(by[d]["status"]=="done" for d in t["depends_on"])]
    ready.sort(key=lambda t:(t["priority"],t["id"]))
    return {"status":"READY" if ready else "STOP","task_ids":[t["id"] for t in ready[:limits["max_tasks_per_run"]]],"limits":limits,"note":"Recommendations only; verify real approval, scope, non-overlap, usage and persistence."}
def main():
    try:
        pol=json.loads(Path(".uep3/cloud-policy.json").read_text())
        mission=json.loads(Path(".uep2/mission.json").read_text())
        branch=subprocess.run(["git","branch","--show-current"],capture_output=True,text=True,check=True,timeout=5).stdout.strip()
        result=select(pol,mission,branch,datetime.datetime.now(datetime.timezone.utc))
        print(json.dumps(result,indent=2));return 0 if result["status"]=="READY" else 2
    except (OSError,ValueError,TypeError,KeyError,AttributeError,subprocess.SubprocessError) as e:
        print(json.dumps({"status":"STOP","reason":str(e)}));return 2
if __name__=="__main__":sys.exit(main())
