#!/usr/bin/env python3
"""Evaluate offline held-out binary predictions against same-event baseline."""
import argparse,csv,datetime,json,math,sys
from pathlib import Path
def ts(s):
    v=datetime.datetime.fromisoformat(s.replace("Z","+00:00"))
    if v.tzinfo is None or v.utcoffset() is None:raise ValueError("timestamp needs timezone")
    return v
def prob(s):
    p=float(s)
    if not math.isfinite(p) or not 0<=p<=1:raise ValueError("probability outside [0,1]")
    return p
def metrics(rows,k,bins):
    n=len(rows);epsilon=1e-15
    groups=[[] for _ in range(bins)]
    loss=[];sq=[];ends=0
    for row in rows:
        p,y=row[k],row["y"];q=min(1-epsilon,max(epsilon,p))
        ends+=p in (0,1)
        loss.append(-math.log(q) if y else -math.log1p(-q));sq.append((p-y)**2)
        groups[min(bins-1,int(p*bins))].append((p,y))
    calibration=[]
    for i,g in enumerate(groups):
        calibration.append({"lo":i/bins,"hi":(i+1)/bins,"n":len(g),"mean_p":sum(x[0] for x in g)/len(g) if g else None,"observed_rate":sum(x[1] for x in g)/len(g) if g else None})
    return {"brier":sum(sq)/n,"log_loss_clipped":sum(loss)/n,"endpoint_probabilities":ends,"calibration":calibration}
def evaluate(path,bins=10):
    rows=[];ids=set();last=None
    with path.open(newline="",encoding="utf-8-sig") as f:
        reader=csv.DictReader(f)
        required={"event_id","prediction_at","event_at","p","outcome","baseline_p"}
        if not required<=set(reader.fieldnames or []):raise ValueError("columns missing")
        for i,row in enumerate(reader,2):
            event=row["event_id"].strip()
            if not event or event in ids:raise ValueError(f"invalid or duplicate event row {i}")
            a,b=ts(row["prediction_at"]),ts(row["event_at"])
            if a>=b or (last is not None and b<last):raise ValueError(f"timestamp order/cutoff row {i}")
            if row["outcome"].strip() not in {"0","1"}:raise ValueError(f"nonbinary outcome row {i}")
            rows.append({"p":prob(row["p"]),"baseline":prob(row["baseline_p"]),"y":int(row["outcome"])})
            ids.add(event);last=b
    if not rows:raise ValueError("empty dataset")
    model=metrics(rows,"p",bins);base=metrics(rows,"baseline",bins)
    return {"n":len(rows),"model":model,"baseline":base,"model_minus_baseline_brier":model["brier"]-base["brier"],"model_minus_baseline_log_loss":model["log_loss_clipped"]-base["log_loss_clipped"],"epsilon":1e-15,"limitations":"Supplied binary predictions; no proof of holdout, independence, source availability or future results."}
def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("csv",type=Path);p.add_argument("--bins",type=int,default=10);a=p.parse_args()
    if not 2<=a.bins<=50:p.error("bins must be 2..50")
    try:print(json.dumps(evaluate(a.csv,a.bins),indent=2,allow_nan=False))
    except (OSError,ValueError,TypeError,KeyError,AttributeError) as e:print(f"INVALID: {e}",file=sys.stderr);return 2
    return 0
if __name__=="__main__":sys.exit(main())
