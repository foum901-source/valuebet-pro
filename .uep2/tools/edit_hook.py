#!/usr/bin/env python3
"""Optional PostToolUse warning: scan edited file, never emit file content."""
import json,os,sys
from pathlib import Path
from scan import inspect,SKIP,TEXT
def main():
    try:
        event=json.load(sys.stdin)
        if event.get("hook_event_name")!="PostToolUse" or event.get("tool_name") not in {"Write","Edit"}:return 0
        raw=event.get("tool_input",{}).get("file_path")
        if not isinstance(raw,str):return 0
        cwd=Path(event["cwd"]).resolve();root=Path(os.environ.get("CLAUDE_PROJECT_DIR",str(cwd))).resolve()
        target=Path(raw)
        if not target.is_absolute():target=cwd/target
        if target.is_symlink() or not target.resolve().is_relative_to(root):return 0
        rel=target.resolve().relative_to(root)
        if any(s in SKIP for s in rel.parts) or not (target.suffix.lower() in TEXT or target.name.startswith(".env")):return 0
        hits,_=inspect(target)
        if hits:
            data={"hookSpecificOutput":{"hookEventName":"PostToolUse","additionalContext":f"UEP MAX heuristic credential warning: {len(hits)} possible pattern(s) in edited file. Do not print secret values. Review and remove hardcoded secrets if confirmed; this is not an exhaustive scan."}}
            print(json.dumps(data))
    except (OSError,ValueError,TypeError,KeyError,AttributeError):pass
    return 0
if __name__=="__main__":sys.exit(main())
