# Ground Truth

**Open-source Bluesky feeds for independent reporters, researchers and developers.** Built by Indica Independent Media.

| Feed | What it carries |
|---|---|
| **Ground Truth** | Original reporting, on-the-ground work, research and open-source intelligence, with evidence attached |
| **Independent Commentary** | Independent commentators and opinion channels, kept separate so Ground Truth stays reporting |
| **OSINT** | Open-source investigators: geolocation, imagery, verification and conflict monitoring |
| **Activism** | Organizers and organizing groups, including Indivisible, 50501 and No Kings chapters |

## How it works

```
members.json ──> build_feed.py ──> feed-data branch ──> Cloudflare Pages ──> Bluesky app
 (who and why)   (public API,      (post lists)        (one small function
                  every 20 min)                        serves the right list)
```

- **No server, no database, no login, no secrets in CI.** GitHub Actions reads members' public posts every 20 minutes and commits the lists to the `feed-data` branch; the Pages function reads them from there.
- **No reposts, no replies, nothing older than 7 days.** Posts carrying Bluesky's adult, graphic or spam labels are dropped.
- **Cost:** GitHub Actions on a public repo and the Cloudflare Pages free plan.
- **Build status:** [ground-truth-feed.pages.dev/status.json](https://ground-truth-feed.pages.dev/status.json)

## Who is in, and why

Every member and the reason they qualify are listed in [`members.json`](members.json). The rules are in [`RULES.md`](RULES.md). They judge **behavior, not viewpoint**: what someone does (original reporting, evidence, corrections), not which side they're on.

**Nominate someone** with the issue form. Adding or removing a member takes a pull request approved by two maintainers.

## Licence

Apache-2.0. Fork it and run your own feed: change `members.json`, `FEEDS` in `build_feed.py` and the Pages project name.
