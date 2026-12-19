#!/usr/bin/env python3
"""Execute explicitly reviewed check argv; default dry-run; write optional new report."""
import argparse,datetime,hashlib,json,sys,subprocess,time,re
from pathlib import Path
def validate(doc):
    required=doc["required"];checks=doc["checks"]
    if not isinstance(required,list) or not required or not all(isinstance(i,str) and i for i in required) or len(set(required))!=len(required):raise ValueError("required list invalid")
    if not isinstance(checks,list) or not checks:raise ValueError("empty checks")
    ids=set()
    for c in checks:
        id=c["id"];argv=c["argv"];timeout=c.get("timeout_seconds",120)
        if not isinstance(id,str) or not re.fullmatch("[a-zA-Z0-9_-]+",id) or id in ids:raise ValueError("invalid or duplicate check id")
        ids.add(id)
        if not isinstance(argv,list) or not argv or not all(isinstance(a,str) and a and "REPLACE_WITH_" not in a for a in argv):raise ValueError(f"unconfigured argv: {id}")
        if type(timeout) is not int or not 1<=timeout<=3600:raise ValueError(f"invalid timeout: {id}")
    if not set(required)<=ids:raise ValueError("missing required check: "+", ".join(set(required)-ids))
    return checks
def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("--config",default=".uep2/gate.json",type=Path);p.add_argument("--run",action="store_true");p.add_argument("--show-output",action="store_true",help="May reveal sensitive subprocess output; review environment first.");p.add_argument("--report",type=Path);a=p.parse_args()
    try:
        raw=a.config.read_bytes();doc=json.loads(raw);checks=validate(doc)
        if a.report and (a.report.exists() or a.report.is_symlink()):raise ValueError("report path exists; choose a fresh report")
    except (OSError,ValueError,TypeError,KeyError,AttributeError) as e:
        print(f"NOT RUN: {e}",file=sys.stderr);return 2
    if not a.run:
        print("DRY RUN — inspect config and commands; add --run only after approval.")
        for c in checks:print(c["id"],"timeout",c.get("timeout_seconds",120),"seconds")
        return 0
    results=[]
    for c in checks:
        start=time.monotonic();code=None;reason=None
        try:
            proc=subprocess.run(c["argv"],shell=False,timeout=c.get("timeout_seconds",120),stdout=None if a.show_output else subprocess.DEVNULL,stderr=None if a.show_output else subprocess.DEVNULL)
            code=proc.returncode
        except (OSError,subprocess.TimeoutExpired) as e:reason=e.__class__.__name__
        result={"id":c["id"],"status":"pass" if code==0 else "fail","exit_code":code,"error":reason,"seconds":round(time.monotonic()-start,3)}
        results.append(result);print(f"{c['id']}: {result['status']} exit={code} error={reason}",flush=True)
    ok=all(x["status"]=="pass" for x in results)
    try:
        git=subprocess.run(["git","rev-parse","HEAD"],capture_output=True,timeout=5,text=True)
        commit=git.stdout.strip() if git.returncode==0 and re.fullmatch("[a-f0-9]{40,64}",git.stdout.strip()) else None
    except (OSError,subprocess.TimeoutExpired):commit=None
    report={"timestamp_utc":datetime.datetime.now(datetime.timezone.utc).isoformat(),"git_head":commit,"git_head_does_not_identify_dirty_worktree":True,"config_sha256":hashlib.sha256(raw).hexdigest(),"status":"pass" if ok else "fail","results":results,"limitation":"Only configured command exit codes; not proof of quality, security or exact worktree identity."}
    if a.report:
        try:
            with a.report.open("x",encoding="utf-8") as f:json.dump(report,f,indent=2);f.write("\n")
        except OSError as e:print(f"REPORT NOT WRITTEN: {e.__class__.__name__}",file=sys.stderr);return 2
    print(report["status"].upper()+" — configured checks only.")
    return 0 if ok else 1
if __name__=="__main__":sys.exit(main())
