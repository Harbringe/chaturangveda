// Post-deploy smoke test for the Hostinger stale-HTML / "no CSS" bug.
//
//   Run AFTER every deploy:   npm run check:live
//   Exit 0 = healthy, exit 1 = problem found (safe to wire into CI / a hook).
//
// Why this exists: the bug only appears on the deploy transition, and only on
// SOME CDN edge nodes, intermittently. A single curl can't see it. This script
// sweeps the live site many times (each request can land on a different edge
// node), records the HTML each node serves, and verifies every CSS/JS chunk
// that HTML references is actually reachable. It also flags any HTML still
// carrying a long `s-maxage` — the leading indicator the bug will recur.
//
// Env overrides:  SITE_URL (default https://chaturangveda.in), ROUNDS (50)

const SITE = (process.env.SITE_URL || 'https://chaturangveda.in').replace(/\/$/, '');
const ROUNDS = Number(process.env.ROUNDS || 50);
const UA = 'check-live-css/1.0 (post-deploy smoke test)';
const CHUNK_RE = /\/_next\/static\/[^"'\\\s)]+\.(?:css|js)/g;

// The CDN routes by network path (anycast). A kept-alive socket stays pinned to
// one edge node, so we pause periodically to let the connection drop — the next
// request opens a fresh socket that may land on a different node.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function sMaxAge(cc) {
  const m = /s-maxage=(\d+)/.exec(cc || '');
  return m ? Number(m[1]) : null;
}

async function fetchHtml() {
  const res = await fetch(SITE + '/', { headers: { 'user-agent': UA, accept: 'text/html' } });
  const html = await res.text();
  const h = res.headers;
  return {
    status: res.status,
    node: (h.get('x-hcdn-request-id') || '').split('-').pop() || 'unknown',
    edgeStatus: h.get('x-hcdn-cache-status') || '-',
    age: Number(h.get('age') || 0),
    cc: h.get('cache-control') || '',
    chunks: [...new Set(html.match(CHUNK_RE) || [])],
  };
}

const chunkCache = new Map();
async function checkChunk(path) {
  if (chunkCache.has(path)) return chunkCache.get(path);
  let r;
  try {
    const res = await fetch(SITE + path, { headers: { 'user-agent': UA } });
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    const typeOk = ct.includes('text/css') || ct.includes('javascript');
    r = { ok: res.status === 200 && typeOk, status: res.status, ct };
  } catch (e) {
    r = { ok: false, status: 0, ct: 'fetch error: ' + e.message };
  }
  chunkCache.set(path, r);
  return r;
}

// ---- sweep -----------------------------------------------------------------
console.log(`Sweeping ${SITE} x${ROUNDS} ...`);
const nodes = new Map(); // edge node -> aggregate record

for (let i = 0; i < ROUNDS; i++) {
  if (i > 0 && i % 8 === 0) await sleep(4500); // drop the socket, re-route

  let page;
  try {
    page = await fetchHtml();
  } catch (e) {
    console.log(`  round ${i + 1}: homepage fetch failed: ${e.message}`);
    continue;
  }

  let rec = nodes.get(page.node);
  if (!rec) {
    rec = { hits: 0, edgeHits: 0, maxAge: 0, badStatus: 0,
            chunks: new Set(), ccSamples: new Set(),
            pinnableMaxAge: 0, pinnableMinAge: Infinity };
    nodes.set(page.node, rec);
  }
  rec.hits++;
  if (page.edgeStatus === 'HIT') rec.edgeHits++;
  rec.maxAge = Math.max(rec.maxAge, page.age);
  if (page.status !== 200) rec.badStatus++;
  rec.ccSamples.add(page.cc);
  for (const c of page.chunks) rec.chunks.add(c);

  const sma = sMaxAge(page.cc);
  if (sma !== null && sma > 60) {
    rec.pinnableMaxAge = Math.max(rec.pinnableMaxAge, page.age);
    rec.pinnableMinAge = Math.min(rec.pinnableMinAge, page.age);
  }
}

// ---- verify every chunk any node referenced (deduped) ----------------------
const allChunks = new Set();
for (const rec of nodes.values()) for (const c of rec.chunks) allChunks.add(c);
for (const c of allChunks) await checkChunk(c);

// ---- report ----------------------------------------------------------------
const fail = [];
const warn = [];

console.log('\nPer edge node:');
for (const [node, rec] of [...nodes].sort()) {
  const dead = [...rec.chunks].filter((c) => !chunkCache.get(c).ok);
  console.log(`  ${node.padEnd(12)} ${String(rec.hits).padStart(2)} hits, ` +
    `${rec.edgeHits} cache-HIT, oldest age ${rec.maxAge}s, ` +
    `${rec.chunks.size} chunks, ${dead.length} dead`);

  if (rec.badStatus) {
    fail.push(`${node}: homepage returned non-200 on ${rec.badStatus} hit(s)`);
  }
  if (dead.length) {
    fail.push(`${node}: serving HTML that references ${dead.length} DEAD chunk(s) ` +
      `— this is the no-CSS bug:\n      ` + dead.join('\n      '));
  }
  if (rec.pinnableMaxAge > 0) {
    const ccs = [...rec.ccSamples].join(' | ');
    if (rec.pinnableMinAge > 3600) {
      warn.push(`${node}: serving pre-fix PINNED HTML (age up to ${rec.pinnableMaxAge}s, ` +
        `"${ccs}") — purge the CDN cache to evict it`);
    } else {
      fail.push(`${node}: a FRESH response (age ${rec.pinnableMinAge}s) is still pinnable ` +
        `("${ccs}") — the next.config.ts fix is NOT live on the origin`);
    }
  }
}
console.log(`\nUnique chunks verified: ${allChunks.size}`);

if (nodes.size < 3) {
  warn.push(`only ${nodes.size} edge node(s) seen this run — run again, and from ` +
    `another network (phone hotspot) for fuller coverage`);
}

console.log('');
for (const w of warn) console.log('WARN  ' + w);
for (const f of fail) console.log('FAIL  ' + f);

console.log('');
if (fail.length) {
  console.log('RESULT: FAIL — the no-CSS bug is live or imminent. See FAIL lines above.');
  process.exit(1);
}
console.log('RESULT: PASS — every edge node hit served HTML with only reachable chunks.');
console.log('Re-run a few times in the 30 min after a deploy; that window is when the bug hits.');
process.exit(0);
