#!/usr/bin/env python3
"""Measure a supplied offline paper equity ledger (no live execution or strategy simulation)."""
import argparse,csv,datetime,json,math,sys
from pathlib import Path
def evaluate(path):
    first=last=peak=None;drawdown=0;up=down=flat=0;prev=None;start=end=None;n=0
    with path.open(newline="",encoding="utf-8-sig") as f:
        rd=csv.DictReader(f)
        if not {"timestamp","equity"}<=set(rd.fieldnames or []):raise ValueError("columns missing")
        for i,row in enumerate(rd,2):
            t=datetime.datetime.fromisoformat(row["timestamp"].replace("Z","+00:00"))
            x=float(row["equity"])
            if t.tzinfo is None or t.utcoffset() is None or (prev is not None and t<=prev):raise ValueError(f"timestamp order/zone row {i}")
            if not math.isfinite(x) or x<=0:raise ValueError(f"nonpositive/nonfinite equity row {i}")
            if first is None:first=peak=x;start=t
            else:
                up+=x>last;down+=x<last;flat+=x==last
            peak=max(peak,x);drawdown=max(drawdown,1-x/peak);last=x;prev=end=t;n+=1
    if n<2:raise ValueError("need >=2 observations")
    ret=last/first-1
    if not math.isfinite(ret):raise ValueError("nonfinite net return")
    return {"n":n,"start":start.isoformat(),"end":end.isoformat(),"start_equity":first,"end_equity":last,"net_period_return":ret,"max_observed_drawdown":drawdown,"up_intervals":up,"down_intervals":down,"flat_intervals":flat,"assumptions":"Paper ledger, after costs, positive equity, no cash flows; observed sampling may miss intraperiod drawdowns. Not a strategy backtest or guarantee."}
def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("csv",type=Path);a=p.parse_args()
    try:print(json.dumps(evaluate(a.csv),indent=2,allow_nan=False))
    except (OSError,ValueError,TypeError,KeyError,AttributeError) as e:print(f"INVALID: {e}",file=sys.stderr);return 2
    return 0
if __name__=="__main__":sys.exit(main())
