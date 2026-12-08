"""Bridge to the pinned TinyKk feature implementation; no copied linguistic rules."""
import hashlib,json,sys
from pathlib import Path
C=json.loads((Path(__file__).resolve().parents[1]/"specs/integration.v1.json").read_text(encoding="utf8"))
def require(ok,msg):
    if not ok: raise ValueError(msg)
def git_blob(b):
    return hashlib.sha1(b"blob "+str(len(b)).encode()+b"\0"+b).hexdigest()
def main():
    if len(sys.argv)<2: raise ValueError("usage: python python/features.py TINYKK_CHECKOUT [WORD ...]")
    root=Path(sys.argv[1]).resolve()
    p=root/"tinykk"
    for name,sha in C["tinykk"]["source_blobs"].items():
        require(git_blob((p/name).read_bytes())==sha,"source drift: "+name)
    require(hashlib.sha256((p/"cvnss_rules.v1.json").read_bytes()).hexdigest()==C["tinykk"]["feature_abi"]["rules_sha256"],"rule drift")
    # Explicit trusted local checkout. Do not automatically fetch or execute plugins.
    sys.dont_write_bytecode=True
    sys.path.insert(0,str(root))
    from tinykk.core_contract import verify_core
    from tinykk.linguistic import analyze
    from dataclasses import asdict
    manifest=verify_core()
    require(manifest["feature_abi"]==C["tinykk"]["feature_abi"],"feature ABI mismatch")
    require(manifest["mapping_sha256"]==C["tinykk"]["mapping_sha256"],"mapping mismatch")
    require(len(sys.argv)<=1026,"too many words")
    print(json.dumps({"schema":"vicore.features/1","contract":manifest,"rows":[{"raw":w,**asdict(analyze(w))} for w in sys.argv[2:]]},ensure_ascii=True))
if __name__=="__main__": main()
