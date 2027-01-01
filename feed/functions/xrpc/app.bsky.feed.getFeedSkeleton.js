// Serves one feed's static post list, picked by the ?feed= rkey. Read-only; no state, no keys.
const OWNER = "did:plc:qih233gyc6kya4ovlqw7f27m"; // @indica.osintnet.uk
const DATA = "https://raw.githubusercontent.com/indicaindependent/ground-truth-feed/feed-data/";
const FEEDS = new Set(["ground-truth", "independent-commentary", "osint", "activism"].map(r => `at://${OWNER}/app.bsky.feed.generator/${r}`));
export async function onRequestGet({ request, env }) {
  const u = new URL(request.url);
  const feed = u.searchParams.get("feed") || "";
  const json = (b, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" } });
  if (!FEEDS.has(feed)) return json({ error: "UnknownFeed", message: "Unknown feed" }, 400);
  const rkey = feed.split("/").pop();
  // Fresh lists come from the repo's feed-data branch (rebuilt every 20 min by GitHub Actions, no secrets needed).
  // If GitHub is unreachable, fall back to the copy bundled at the last deploy.
  let data = null;
  try {
    const r = await fetch(DATA + rkey + ".json", { cf: { cacheTtl: 120, cacheEverything: true } });
    if (r.ok) data = await r.json();
  } catch (e) {}
  if (!data || !Array.isArray(data.feed)) {
    const r = await env.ASSETS.fetch(new URL("/feeds/" + rkey + ".json", u.origin));
    data = r.ok ? await r.json() : { feed: [] };
  }
  const POST = /^at:\/\/did:[a-z0-9]+:[A-Za-z0-9._:%-]+\/app\.bsky\.feed\.post\/[A-Za-z0-9]+$/;
  data.feed = data.feed.filter(x => x && typeof x.post === "string" && POST.test(x.post)).slice(0, 1000);
  const limit = Math.min(Math.max(parseInt(u.searchParams.get("limit") || "30", 10) || 30, 1), 100);
  const start = Math.max(parseInt(u.searchParams.get("cursor") || "0", 10) || 0, 0);
  const page = data.feed.slice(start, start + limit);
  const body = { feed: page };
  if (start + limit < data.feed.length) body.cursor = String(start + limit);
  return json(body);
}
