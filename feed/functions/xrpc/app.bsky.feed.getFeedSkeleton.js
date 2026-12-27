// Serves one feed's static post list, picked by the ?feed= rkey. Read-only; no state, no keys.
const OWNER = "did:plc:qih233gyc6kya4ovlqw7f27m"; // @indica.osintnet.uk
const FEEDS = new Set(["ground-truth", "independent-commentary"].map(r => `at://${OWNER}/app.bsky.feed.generator/${r}`));
export async function onRequestGet({ request, env }) {
  const u = new URL(request.url);
  const feed = u.searchParams.get("feed") || "";
  const json = (b, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" } });
  if (!FEEDS.has(feed)) return json({ error: "UnknownFeed", message: "Unknown feed" }, 400);
  const rkey = feed.split("/").pop();
  const r = await env.ASSETS.fetch(new URL("/feeds/" + rkey + ".json", u.origin));
  if (!r.ok) return json({ feed: [] });
  const data = await r.json();
  const limit = Math.min(Math.max(parseInt(u.searchParams.get("limit") || "30", 10) || 30, 1), 100);
  const start = Math.max(parseInt(u.searchParams.get("cursor") || "0", 10) || 0, 0);
  const page = data.feed.slice(start, start + limit);
  const body = { feed: page };
  if (start + limit < data.feed.length) body.cursor = String(start + limit);
  return json(body);
}
