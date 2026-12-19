#!/usr/bin/env python3
"""Run reviewed repository checks, without a shell. Never execute untrusted configs."""
import argparse
import json
from pathlib import Path
import subprocess
import sys
import time

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--config",default=".uep/gate.json",type=Path)
    opts=ap.parse_args()
    try:
        doc=json.loads(opts.config.read_text(encoding="utf-8"))
        checks=doc["checks"]
        if not isinstance(checks,list) or not checks:
            raise ValueError("checks must be a non-empty list")
        names=set()
        for item in checks:
            name=item["name"]
            argv=item["argv"]
            timeout=item.get("timeout_seconds",120)
            if not isinstance(name,str) or not name.strip() or name in names:
                raise ValueError("check names must be nonempty and unique")
            names.add(name)
            if not isinstance(argv,list) or not argv or not all(isinstance(a,str) and a for a in argv):
                raise ValueError(f"{name}: argv must be a nonempty string list")
            if any("REPLACE_WITH_" in a for a in argv):
                raise ValueError(f"{name}: replace the example command")
            if type(timeout) is not int or not 1<=timeout<=3600:
                raise ValueError(f"{name}: timeout_seconds must be 1..3600")
    except (OSError,KeyError,ValueError,TypeError,AttributeError) as exc:
        print(f"NOT RUN: invalid or missing configuration: {exc}",file=sys.stderr)
        return 2
    results=[]
    for item in checks:
        start=time.monotonic()
        name=item["name"]
        print(f"== {name}: {item['argv']!r} ==",flush=True)
        try:
            proc=subprocess.run(item["argv"],timeout=item.get("timeout_seconds",120),shell=False)
            code=proc.returncode
            status="PASS" if code==0 else f"FAIL (exit {code})"
        except (subprocess.TimeoutExpired,OSError) as exc:
            code=1
            status=f"FAIL ({exc.__class__.__name__})"
        elapsed=time.monotonic()-start
        results.append((code,name,status,elapsed))
    print("\nSummary:")
    for _,name,status,elapsed in results:
        print(f"{name}: {status}; {elapsed:.2f}s")
    return int(any(code!=0 for code,_,_,_ in results))

if __name__=="__main__":
    sys.exit(main())
