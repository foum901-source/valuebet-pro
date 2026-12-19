"""Deterministic local routing recommendation: no API, network, edits, or subprocess."""
import argparse,json
KINDS=("search","implementation","review","architecture","data","deterministic")
def route(kind,risk,parallel=False,worktree_ok=False):
    if kind not in KINDS or risk not in ("low","medium","high"):
        raise ValueError("invalid input")
    if kind=="deterministic":
        return {"action":"local-script","model":None,"agent":None,"concurrency":0,"independent_review":risk=="high"}
    if risk=="high" or kind=="architecture":
        return {"action":"main-plus-independent-review","model":"opus","agent":"uep3-review","concurrency":2 if parallel else 1,"independent_review":True}
    if kind=="search":
        return {"action":"bounded-search","model":"haiku","agent":"uep3-scout","concurrency":2 if parallel else 1,"independent_review":False}
    if kind=="implementation" and parallel and worktree_ok:
        return {"action":"isolated-worktree","model":"sonnet","agent":"uep3-worker","concurrency":2,"independent_review":risk=="medium"}
    if kind in ("data","review") and risk=="medium":
        return {"action":"domain-specialist","model":"sonnet","agent":None,"concurrency":2 if parallel else 1,"independent_review":True}
    return {"action":"main-direct","model":None,"agent":None,"concurrency":0,"independent_review":risk=="medium"}
def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--kind",choices=KINDS,required=True)
    p.add_argument("--risk",choices=("low","medium","high"),required=True)
    p.add_argument("--parallel",action="store_true");p.add_argument("--worktree-ok",action="store_true")
    a=p.parse_args()
    print(json.dumps(route(a.kind,a.risk,a.parallel,a.worktree_ok),indent=2))
if __name__=="__main__":main()
