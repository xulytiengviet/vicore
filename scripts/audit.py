#!/usr/bin/env python3
"""Read-only Git blob audit; no deletions, no network, no execution of scanned code."""
import argparse, collections, json, pathlib, subprocess, sys
ROOT=pathlib.Path(__file__).resolve().parents[1]
C=json.loads((ROOT/"specs/integration.v1.json").read_text(encoding="utf8"))
EXT={".js",".cjs",".mjs",".ts",".py",".rs",".c",".h",".cpp",".json"}
def git(root,*args):
    return subprocess.check_output(["git","-C",str(root),*args])
def entries(root,ref):
    for row in git(root,"ls-tree","-rlz",ref).split(b"\0"):
        if not row: continue
        meta,p=row.split(b"\t",1)
        mode,kind,sha,size=meta.decode("ascii").split()
        if kind=="blob":
            yield p.decode("utf8","surrogateescape"),sha,int(size),mode
def scan(roots,ref="HEAD"):
    groups=collections.defaultdict(list)
    count=0
    for root in roots:
        rev=git(root,"rev-parse",ref).decode().strip()
        for p,sha,size,mode in entries(root,rev):
            if pathlib.PurePosixPath(p).suffix.lower() in EXT and size>=256 and mode!="120000":
                groups[sha].append({"repo":str(root),"revision":rev,"path":p,"bytes":size})
                count+=1
    dup=[{"sha":sha,"files":v,"extra_bytes":(len(v)-1)*v[0]["bytes"]} for sha,v in groups.items() if len(v)>1]
    return {"files":count,"duplicate_groups":len(dup),"extra_bytes":sum(x["extra_bytes"] for x in dup),"groups":sorted(dup,key=lambda x:-x["extra_bytes"])}
def guard():
    errors=[]; seen={}; size=0
    known={x["sha"]:x["owner"] for x in C["known_duplicate_blobs"]}
    banned=set(C["hygiene"]["forbidden_dirs"])
    for p,sha,n,mode in entries(ROOT,"HEAD"):
        parts=pathlib.PurePosixPath(p).parts
        if banned.intersection(parts) or mode=="120000": errors.append("forbidden tracked file: "+p)
        if sha in known: errors.append("copied upstream core: "+p+" ("+known[sha]+")")
        if pathlib.PurePosixPath(p).suffix.lower() in EXT:
            size+=n
            if n>=256 and sha in seen: errors.append("duplicate tracked content: "+p+" and "+seen[sha])
            if n>=256: seen[sha]=p
    if size>C["hygiene"]["tracked_runtime_max_bytes"]: errors.append("source/JSON budget exceeded")
    return {"status":"fail" if errors else "pass","tracked_source_json_bytes":size,"budget":C["hygiene"]["tracked_runtime_max_bytes"],"errors":errors}
def main():
    p=argparse.ArgumentParser();p.add_argument("--guard",action="store_true");p.add_argument("repos",nargs="*",type=pathlib.Path);a=p.parse_args()
    if a.guard:
        r=guard();print(json.dumps(r,indent=2));return int(bool(r["errors"]))
    if not a.repos:p.error("provide repository checkout paths or --guard")
    print(json.dumps(scan([x.resolve() for x in a.repos]),indent=2,ensure_ascii=True));return 0
if __name__=="__main__":sys.exit(main())
