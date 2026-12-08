# External black-box benchmark
Run from any Node 22+ machine: `node benchmarks/mcp-blackbox.cjs https://vicore-mcp.onrender.com/mcp`.
Uses independent client fixtures and public HTTPS, not ViCore imports. Reports functional checks, warm serial latency (50 requests, 5 warmups), initialize latency, runtime and server version. GitHub Actions uploads raw JSON. A separate runner is not a third-party scientific reviewer. No throughput, hardware, language-model quality or security certification is implied. Use only synthetic text on public service.
