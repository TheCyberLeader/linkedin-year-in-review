# Notes for Claude

This repo is one web page in `docs/` that turns a LinkedIn analytics export into an animated year in review card, a PNG and an MP4. People download it and open it as a local file, offline. It has no build step, no dependencies, no server and no hosted copy.

Follow [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md): an issue before work, signed commits that name the issue, a branch and pull request for every change, and the developer's approval before any change is applied.

## Rules

- Never commit anyone's real LinkedIn export, `Shares.csv`, photo, settings or finished card. Only the made-up files in `sample/` belong here.
- Never invent, estimate or hard-code a number on a card. Missing data is left out and reported in `notes`.
- Don't weaken the Content Security Policy in `docs/index.html`. The page must not make network requests.
- Don't add libraries, CDNs, trackers or paid services.
- Everything the user or a file supplies must go through `esc()` before it reaches `innerHTML`. Colors must match `#rrggbb`.
- Don't use LinkedIn's logo.

## Files in `docs/`

- `index.html`, `style.css`: the page
- `app.js`: everything the page does
- `font.js`: the embedded font
- `sample.js`: the made-up data shown on load, which matches `sample/`

## Where things are in `app.js`

1. `unzip`, `readWorkbook`: read the `.xlsx` file
2. `analyse`: turn sheets into monthly totals, top posts, checks and notes
3. `build`: draw the SVG card and list its animations. `renderAt(seconds)` sets any moment in time
4. `makePng`, `makeMp4`, `mux`: export files
5. The form, and `applySettings`, which reads the JSON block from `PROMPT.md`

## Checking a change

Open `docs/index.html` in Chrome, load `sample/sample-analytics.xlsx`, and confirm 150,392 impressions, 767 new followers and 3,565 engagements. Then download the image and the video, and play the video to the end. Try it with topics, tagline and photo both filled in and empty.

If you change the settings fields, update the JSON shape in `PROMPT.md` too.
