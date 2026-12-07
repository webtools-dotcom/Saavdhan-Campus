// End-to-end smoke test against a running server: `node scripts/smoke.mjs http://localhost:8080`.
const base = process.argv[2] ?? "http://localhost:3000";
let failed = 0;

async function check(name, fn) {
  try {
    await fn();
    console.info(`ok   ${name}`);
  } catch (err) {
    failed++;
    console.error(`FAIL ${name}: ${err instanceof Error ? err.message : String(err)}`);
  }
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

await check("home page renders", async () => {
  const res = await fetch(base);
  assert(res.status === 200, `status ${res.status}`);
  assert((await res.text()).includes("<h1"), "no h1");
});

await check("security headers are set", async () => {
  const res = await fetch(base);
  for (const h of [
    "content-security-policy",
    "x-frame-options",
    "x-content-type-options",
    "strict-transport-security",
  ]) {
    assert(res.headers.get(h), `missing ${h}`);
  }
});

await check("health endpoint answers", async () => {
  const res = await fetch(`${base}/api/health`);
  assert(res.status === 200, `status ${res.status}`);
  assert((await res.json()).ok === true, "body not ok");
});

await check("unknown route returns 404", async () => {
  const res = await fetch(`${base}/definitely-not-a-page`);
  assert(res.status === 404, `status ${res.status}`);
});

process.exitCode = failed ? 1 : 0;
