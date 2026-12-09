// Dependency-free load test. Usage:
//   node scripts/load-test.mjs --base https://staging.example --duration 30 --concurrency 20 [--paths /,/login,/api/health] [--cookie "name=value"]
// Never point this at production without the owner's approval. A session cookie (--cookie) lets it exercise authenticated reads.
const args = Object.fromEntries(process.argv.slice(2).reduce((acc, value, index, all) => (value.startsWith("--") ? [...acc, [value.slice(2), all[index + 1]]] : acc), []));
const base = (args.base ?? "http://localhost:3000").replace(/\/$/, "");
const duration = Number(args.duration ?? 20) * 1000;
const concurrency = Number(args.concurrency ?? 10);
const paths = (args.paths ?? "/,/login,/api/health").split(",");
const maxP95 = Number(args["max-p95"] ?? 800);
const maxErrorRate = Number(args["max-error-rate"] ?? 0.01);
const headers = args.cookie ? { cookie: args.cookie } : {};

const latencies = [];
let errors = 0;
const deadline = Date.now() + duration;

async function worker(id) {
  let n = id;
  while (Date.now() < deadline) {
    const path = paths[n++ % paths.length];
    const start = performance.now();
    try {
      const response = await fetch(base + path, { headers, redirect: "manual" });
      await response.arrayBuffer();
      if (response.status >= 500 || response.status === 429) errors++;
    } catch { errors++; }
    latencies.push(performance.now() - start);
  }
}

await Promise.all(Array.from({ length: concurrency }, (_, i) => worker(i)));
latencies.sort((a, b) => a - b);
const pct = (p) => Math.round(latencies[Math.min(latencies.length - 1, Math.floor(latencies.length * p))] ?? 0);
const total = latencies.length;
const rate = errors / Math.max(total, 1);
console.info(JSON.stringify({ base, paths, concurrency, seconds: duration / 1000, requests: total, rps: Math.round(total / (duration / 1000)), p50: pct(0.5), p95: pct(0.95), p99: pct(0.99), errorRate: Number(rate.toFixed(4)) }, null, 2));
if (pct(0.95) > maxP95 || rate > maxErrorRate) { console.error(`FAIL: p95 ${pct(0.95)} ms (max ${maxP95}) or error rate ${rate} (max ${maxErrorRate}).`); process.exit(1); }
console.info("PASS");
