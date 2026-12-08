# ViCore — lean integration SDK v0.2.0

Long Ngo · MIT (new ViCore code) · research preview.

**Đóng băng cấu trúc ngôn ngữ, không đóng băng năng lực học của AI.**
[CVNSS4.0 publication](https://xulytiengviet.github.io/CVNSS4.0/) · [49-project registry](https://github.com/xulytiengviet/TinyKk/blob/main/docs/SHARED-LIBRARY.md)

ViCore integrates the published five-layer architecture without copying algorithms or rule tables. CQN remains the original/display form; CVNSS4.0 is parallel, not a replacement. Original authors Kiều Trường Lâm and Trần Tư Bình retain their rights; upstream licenses apply.

## Quick start (Git, Node 22+, Python 3.12)
```sh
node scripts/sync.cjs
node cli.cjs convert upstream/cvnss/assets/cvnss-converter.js cqn "Tôi yêu tiếng Việt"
node cli.cjs inspect upstream/cvnss/assets/cvnss-converter.js cvss es
node cli.cjs registry upstream/tinykk/specs/shared-library.v1.json
python -B python/features.py upstream/tinykk "Hòa" "AI" "tiếng"
python -B scripts/audit.py --guard
```
Only the explicit sync command fetches sources. It takes both revision pins and sparse file lists from [one contract](specs/integration.v1.json); repeated runs reuse clean pinned checkouts. No global Git config changes, no auto-install, no weights/corpus downloads, no source copied into ViCore Git. Git may transfer additional pack objects; sparse checkout limits working-tree files, not network bytes. Existing mismatched or modified checkouts are rejected, never overwritten.

## Source ownership and hygiene
See the contract for canonical capability owners and known identical upstream blobs. CI rejects tracked upstream/vendor/cache directories, known copied core blobs, exact duplicate source files and a 64 KiB tracked source/JSON budget. This is an exact-byte guard, not semantic clone detection. Scan local repositories without modifying them:
```sh
python -B scripts/audit.py ../CVNSS4.0 ../TinyKk ../com ../vinano
```
The scan uses committed Git trees, source/JSON extensions and a 256-byte minimum. It reports duplicates, not automatic deletion candidates. Offline distribution mirrors need pinned provenance and conformance, not independent edits. Existing external repos are unchanged; adapters not yet implemented stay discovery-only. Raw text, candidate ambiguity, Unicode offsets and frozen ABI 2 remain intact. Token/weight/phoneme/native formats are distinct. See [Actions](https://github.com/xulytiengviet/vicore/actions) for test evidence.
