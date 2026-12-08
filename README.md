# ViCore — Vietnamese Core Integration SDK v0.1.0

**Long Ngo · MIT for new ViCore source · Research preview**

Đóng băng cấu trúc ngôn ngữ, không đóng băng năng lực học của AI. ViCore is the integration/services layer (L4) of the [published five-layer CVNSS4.0 architecture](https://xulytiengviet.github.io/CVNSS4.0/). CQN, CVN and KHD retain their published roles; CVNSS4.0 is used in parallel with Quốc ngữ, not a replacement. The original authors are Kiều Trường Lâm and Trần Tư Bình; the public site identifies certificate 1850/2020/QTG (25/03/2020). Copyright registration is not scientific validation.

## Reuse, not duplication
- CVNSS4.0 owns the original converter/rules; use exact pinned public source (or authorized byte-identical local file).
- TinyKk owns frozen structured feature ABI 2 and shared discovery registry. Cơm distributes data/features; Vcorplus supplies corpus; ViNano trains; KiFa ranks candidates; B27/Trit supply arithmetic/codec; compiler and runtime remain separate.
- ViCore offers a local JS SDK, CLI, raw text envelope, reverse candidate inspection and Python feature bridge. No automatic model loading, network calls, runtime installation or teacher training.
- [Pinned contract](specs/integration.v1.json) · [Shared library](https://github.com/xulytiengviet/TinyKk/blob/main/docs/SHARED-LIBRARY.md).

## Quick start (Node 22+, Python 3.12 for features)
Clone ViCore and checkout the exact dependencies locally (commands from ViCore root):
```sh
git clone https://github.com/xulytiengviet/CVNSS4.0.git upstream/cvnss
git -C upstream/cvnss checkout f20c1df6258a892e1761caea4b887dd68cff8938
git clone https://github.com/xulytiengviet/TinyKk.git upstream/tinykk
git -C upstream/tinykk checkout 3df024c30e4add54f5aefddae32d14ef8875352a
node cli.cjs convert upstream/cvnss/assets/cvnss-converter.js cqn "Tôi yêu tiếng Việt"
node cli.cjs inspect upstream/cvnss/assets/cvnss-converter.js cvss es
node cli.cjs registry upstream/tinykk/specs/shared-library.v1.json
python -B python/features.py upstream/tinykk "Hòa" "AI" "tiếng"
```
Use only trusted checkouts. The converter is not redistributed by ViCore. Local input is preserved byte-for-byte as a valid Unicode string; converted output may normalize. Reverse canonical selection is not unique; candidates and raw spans accompany it. Unknowns remain explicit. Token IDs, phonemes, weight packing and native ABIs are separate; no implicit cross-loading. CI tests exact dependencies on Windows/Linux/macOS; see Actions for real evidence.

## Expansion
Future adapters: KiFa candidate ranking, Vcorplus/Cơm data manifests, G2P speech, ViNano model export, KokaKola/Native FFI, ESP32 deployment. Register each capability with a pinned commit, license, input/output schema and conformance tests before activation. No blanket runtime compatibility claim.

For Windows, configure `git config --global core.autocrlf false` before cloning the pinned upstreams, or use `git -c core.autocrlf=false clone ...`; do not normalize or edit audited source files. Registry v1.1.0 contains 49 projects including ViCore; pinned snapshot is verified locally.
