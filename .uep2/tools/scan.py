#!/usr/bin/env python3
"""Heuristic redacted scan of tracked source files only (no secrets printed)."""
import argparse,json,re,subprocess,sys
from pathlib import Path
PATTERNS={
    "private_key_header":re.compile(r"-----BEGIN (?:RSA |EC |OPENSSH |DSA |ENCRYPTED )?PRIVATE KEY-----"),
    "credential_assignment":re.compile(r"""(?i)\b(?:api[_-]?key|client[_-]?secret|access[_-]?token|password)\b\s*[:=]\s*['"][A-Za-z0-9_+/=.-]{20,}['"]"""),
    "provider_key_shape":re.compile(r"\b(?:AKIA[A-Z0-9]{16}|gh[pousr]_[A-Za-z0-9]{25,}|sk-[A-Za-z0-9_-]{20,})\b"),
}
SKIP={".uep",".uep2",".claude",".git","node_modules","vendor","dist","build","coverage"}
TEXT={".py",".js",".jsx",".ts",".tsx",".json",".yaml",".yml",".toml",".ini",".html",".css",".sql",".go",".rs",".java",".rb",".php",".sh",".env",".md",".txt",".xml",".properties"}
def inspect(path):
    if path.is_symlink() or not path.is_file() or path.stat().st_size>1_000_000:return [],False
    try:content=path.read_text(encoding="utf-8")
    except (UnicodeError,OSError):return [],False
    matches=[]
    for i,line in enumerate(content.splitlines(),1):
        for kind,pattern in PATTERNS.items():
            if pattern.search(line):matches.append({"line":i,"rule":kind})
    return matches,True
def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("--root",type=Path,default=Path.cwd());a=p.parse_args();root=a.root.resolve()
    try:
        top=subprocess.run(["git","-C",str(root),"rev-parse","--show-toplevel"],capture_output=True,check=True,text=True,timeout=10)
        root=Path(top.stdout.strip()).resolve()
        proc=subprocess.run(["git","-C",str(root),"ls-files","-z"],capture_output=True,check=True,timeout=20)
        paths=proc.stdout.decode("utf-8").split("\x00")
    except (OSError,subprocess.SubprocessError,UnicodeError):
        print("NOT RUN: Git tracked-file listing unavailable.",file=sys.stderr);return 2
    findings=[];count=skipped=0
    for name in sorted(set(filter(None,paths))):
        rel=Path(name);path=root/rel
        if not path.resolve().is_relative_to(root) or any(x in SKIP for x in rel.parts) or not (path.suffix.lower() in TEXT or path.name.startswith(".env")):
            skipped+=1;continue
        matches,ok=inspect(path)
        if ok:count+=1
        else:skipped+=1
        findings.extend({"path":name,**m} for m in matches)
    print(json.dumps({"scanned":count,"skipped":skipped,"findings":findings,"limitations":"Heuristic, tracked files only, exclusions and 1MB limit; no values printed; not exhaustive."},indent=2))
    return 1 if findings else (0 if count else 2)
if __name__=="__main__":sys.exit(main())
