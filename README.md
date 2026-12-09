# Quadtree Camera Case Study

Started by: Max Point
Contributors: Max Point

## What this is
A single-page case study for the Interactive Quadtree Camera from Lambda's NVIDIA GTC 2026 booth: a live camera on the booth kiosk that redraws each visitor as a quadtree. The page covers the challenge, process, and solution, styled after lambda.com, and is intended for public hosting (GitHub Pages) and award submissions.

## Files
- `index.html` — the case study page
- `brand.css` — shared Lambda brand tokens, copied as-is from `self-serve/virtual-background-generator/brand.css` (do not edit)
- `styles.css` — page styles (lambda.com type, rules, buttons, chroma-shift edges)
- `script.js` — on-screen video playback, nav highlighting, the hero quadtree field, and the "Try it" demo
- `assets/video/` — web-encoded H.264 clips (no audio) with poster frames
- `assets/img/` — web-sized JPEG stills of the event identity (banner, kiosk UI, venue and Uber ads, campaign spots). The full-size PNG sources in the same folder aren't referenced by the page.

## How to use
Preview via the local static server at `http://localhost:8080/internal/quadtree-camera-case-study/index.html`, or open `index.html` in a browser. The webcam demo needs `localhost` or HTTPS.

## Notes
- **Fonts:** `brand.css` points at `lambda.ai/hubfs/...`, which now 301-redirects to `lambda.com` without CORS headers, so browsers block those font files. `styles.css` re-declares the same faces from `lambda.com` (CORS-enabled), which is what actually renders. The shared `brand.css` likely needs the same URL update repo-wide.
- **Hosting:** the page uses relative paths only, so it can be served from any subfolder. Before submitting, consider removing `<meta name="robots" content="noindex, nofollow">` (required by this repo) and making the `og:image` URL absolute.
- **Process details** (the TouchDesigner pipeline, the 30-second content loop, the March 2 fab test) were read from the project's screen recordings and media metadata. Worth a pass for accuracy.
- **"Try it" demo** plays the kiosk output clip (`hero-quadtree-camera.mp4`) until the viewer clicks "Turn on webcam". The live view is a browser recreation of the principle, not the TouchDesigner build: a region quadtree over a thresholded camera silhouette, splitting where cells straddle an edge or contain tonal detail. Camera frames stay on the device.
- **Recap video** (YouTube `MkaUzartd8Q`) shows a local poster (`assets/img/gtc-recap-poster.jpg`, the video thumbnail) and only loads the privacy-enhanced `youtube-nocookie.com` player when clicked. Without JavaScript, or when the page is opened straight from disk (`file://`, where YouTube rejects embeds with Error 153), the poster opens the video on YouTube instead.
- Media sources live in `~/Documents/Lambda Event Booth Case Study`. Videos were re-encoded with ffmpeg (H.264, CRF 24–28, faststart). Total asset weight is about 20 MB; videos load and play only when on screen, and not at all under reduced motion.
