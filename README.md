# NewsWave — हिंदी न्यूज़ रेडियो (static version)

Hindi news reader, 24/7 FM radio and live TV. No server, no build step — just files.

## Files
index.html · style.css · app.js · manifest.json · icon.svg · .nojekyll

## Host on GitHub Pages
1. Create a new repo and upload all files (keep them in the repo root).
2. Settings → Pages → Source: "Deploy from a branch" → `main` / `(root)` → Save.
3. Open `https://<username>.github.io/<repo>/` (takes ~1 minute the first time).

Pages is HTTPS, which is required for the voice and radio features. Only HTTPS radio streams are used.

## How it works without a server
- **News**: RSS feeds are read through free public relays (rss2json, then allorigins). Headlines are filtered for Hindi, de-duplicated, cached 20 min in the browser.
- **Voice**: the browser's built-in Hindi voice (Chrome on Android has one). If missing, falls back to Google Translate TTS.
- **Radio**: stations are looked up by name on Radio Browser (radio-browser.info); working HTTPS streams are tried in order and the player reconnects by itself if a stream drops. Akashvani News tries its official HLS stream and offers the official live-radio page if playback is blocked.
- **TV**: embedded live players for Zee News, ABP News, and India TV, with direct broadcaster links as a fallback.

## Customise (all in app.js)
- `RSS_FEEDS` — add/remove news sources
- `STATIONS` — add a station: give it a name and a list of `queries` to search
- `TV_CHANNELS` — change `embed`/`direct` (YouTube channel ID after `channel=`)
