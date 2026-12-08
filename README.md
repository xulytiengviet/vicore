# ViCore — lean integration SDK v0.3.0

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

## Agent SDK / MCP (v0.3)
[AGENTS.md](AGENTS.md) · [Profiles](specs/recipes.json). Seven read-only tools: catalog, project, plan, contract, estimate, convert, inspect. Plans are proposals, not automated build or compatibility proof.

Install from this repository (Node 22+, Git):
```sh
npm install -g git+https://github.com/xulytiengviet/vicore.git
codex mcp add vicore -- vicore-mcp
codex mcp list
```
Or clone, run node scripts/sync.cjs, and register node with the absolute path to mcp/server.cjs. First startup uses local sources if present; otherwise downloads only two exact pinned public files, verifies registry Git blob and converter SHA-256. Set VICORE_OFFLINE=1 and absolute VICORE_REGISTRY / CVNSS_CONVERTER paths for offline use. No per-tool network calls or automatic repo writes.

HTTP: `vicore-mcp --http` binds localhost:8787/mcp by default. Deploy behind HTTPS for cloud clients, with VICORE_HOST, VICORE_ALLOWED_HOSTS and explicit VICORE_PUBLIC_READONLY=1 (public data only) or VICORE_TOKEN for bearer-auth clients. No OAuth implemented; never expose secrets or private data. Set allowed Origins explicitly if required. Use a reverse proxy for TLS and rate limits. GitHub Pages cannot execute this server. MCP implements a limited stateless JSON-response Streamable HTTP and newline stdio subset for protocol 2025-11-25 / 2025-06-18 / 2025-03-26; no SSE, sessions or newer protocol claim.

For ChatGPT, register the deployed HTTPS /mcp endpoint via Plugins → Add custom MCP server, if available. Dots use supported connected plugins according to account permissions. The skills-only plugin can guide reuse through GitHub even without a hosted MCP endpoint. It does not magically register or run the server. See docs/PLUGIN.md.
