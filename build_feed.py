"""Builds the Ground Truth feeds as static JSON from Bluesky's public API. No login, no keys.
Output: feed/feeds/<rkey>.json (post URIs), feed/.well-known/did.json, describeFeedGenerator."""
import json, os, time, datetime, urllib.request, urllib.parse
API = "https://public.api.bsky.app/xrpc/"
HOST = os.environ.get("FEED_HOST", "ground-truth-feed.pages.dev")
OWNER = os.environ.get("FEED_OWNER_DID", "")          # Pete's DID, set in the workflow
FEEDS = {"ground-truth": "ground-truth", "independent-commentary": "independent-commentary", "osint": "osint", "activism": "activism"}
MAX_AGE_DAYS, PER_MEMBER, CAP = 7, 30, 150
BAD = {"porn", "sexual", "nudity", "graphic-media", "gore", "spam", "!hide", "!warn"}
def get(u):
    for i in range(4):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "ground-truth-feed"}), timeout=30))
        except urllib.error.HTTPError as e:
            if e.code == 429: time.sleep(10 * (i + 1)); continue
            return None
        except Exception: return None
now = datetime.datetime.now(datetime.timezone.utc)
members = json.load(open("members.json"))["members"]
BLOCK = set(json.load(open("blocklist.json"))["posts"])   # takedown list: post URIs pulled without removing the member
out = {k: [] for k in FEEDS}
for m in members:
    r = get(API + "app.bsky.feed.getAuthorFeed?filter=posts_no_replies&limit=%d&actor=%s" % (PER_MEMBER, urllib.parse.quote(m["did"])))
    for item in (r or {}).get("feed", []):
        if item.get("reason"): continue                                  # skip reposts
        p = item["post"]
        if p["author"]["did"] != m["did"] or p["uri"] in BLOCK: continue
        if {l["val"] for l in p.get("labels", []) + p["author"].get("labels", [])} & BAD: continue
        t = datetime.datetime.fromisoformat(p["indexedAt"].replace("Z", "+00:00"))
        if (now - t).days > MAX_AGE_DAYS: continue
        for f in m["feeds"]:
            if f in out: out[f].append((p["indexedAt"], p["uri"]))
os.makedirs("feed/feeds", exist_ok=True); os.makedirs("feed/.well-known", exist_ok=True); os.makedirs("feed/xrpc", exist_ok=True)
for f, posts in out.items():
    seen, items = set(), []
    for _, u in sorted(posts, reverse=True):
        if u not in seen: seen.add(u); items.append({"post": u})
    json.dump({"feed": items[:CAP]}, open("feed/feeds/%s.json" % f, "w"))
    print(f, len(items[:CAP]), "posts")
did = "did:web:" + HOST
json.dump({"@context": ["https://www.w3.org/ns/did/v1"], "id": did, "service": [{"id": "#bsky_fg", "type": "BskyFeedGenerator", "serviceEndpoint": "https://" + HOST}]}, open("feed/.well-known/did.json", "w"))
json.dump({"did": did, "feeds": [{"uri": "at://%s/app.bsky.feed.generator/%s" % (OWNER, k)} for k in FEEDS]}, open("feed/xrpc/app.bsky.feed.describeFeedGenerator", "w"))
json.dump({"built": now.strftime("%Y-%m-%dT%H:%M:%SZ"), "members": len(members), "counts": {f: len(v) for f, v in out.items()}}, open("feed/status.json", "w"))
