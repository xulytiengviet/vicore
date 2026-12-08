---
name: vicore-reuse
description: Plan and implement new software, AI/LLM, IoT, ESP32, FPGA and Vietnamese language projects using the ViCore canonical technology ecosystem before writing new code.
---

# ViCore reuse-first workflow

Canonical entry point: https://github.com/xulytiengviet/vicore

1. If ViCore MCP tools are actually available, use vicore_catalog, vicore_project, vicore_plan and vicore_contract to discover existing capabilities. Otherwise use connected GitHub to read AGENTS.md, specs/integration.v1.json and specs/recipes.json in the repository and the exact pinned TinyKk registry referenced there. Do not assume the plugin installs or hosts MCP.
2. Verify exact upstream commits, actual API, licenses, ABI and current CI. Registry membership and proposed recipes are not runtime compatibility.
3. Choose the smallest suitable existing components. Preserve frozen CVNSS4.0 feature IDs and original Unicode; never duplicate the rules or conflate token, model, wire or hardware ABI.
4. For ESP32, FPGA or IoT, establish real hardware budgets and safe actuator boundaries. For LLM, verify tokenizer, weights, data rights and native runtime. For speech and biosignals, respect data rights and consent.
5. Use approved GitHub and execution tools to implement only the necessary new adapters. Do not execute untrusted code or expose secrets. Never invent API, test or benchmark evidence.
6. Report sources reused, pinned versions, new code justified, resource limits, test evidence and blockers. If tools or source are inaccessible, disclose that rather than pretending execution.
