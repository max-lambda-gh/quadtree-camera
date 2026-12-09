# Interactive Quadtree Camera: Case Study

A case study of the Interactive Quadtree Camera from Lambda's booth at NVIDIA GTC 2026: a live camera on the booth kiosk that redraws each visitor as a quadtree, the recursive structure behind the event identity.

By Max Point, Lambda Brand Design.

## Files
- `index.html` — the case study page
- `styles.css` — page styles
- `brand.css` — Lambda brand tokens (colors and type)
- `script.js` — on-screen video playback, the hero quadtree cursor, the webcam demo, and the recap video embed
- `assets/video/` — web-encoded clips with poster frames
- `assets/img/` — stills of the event identity and the recap video poster

## Viewing locally
Serve the folder with any static server (for example `python3 -m http.server`) and open the page in a browser. The webcam demo and the YouTube embed need `localhost` or HTTPS. Opened straight from disk, the recap video opens on YouTube instead.

## Privacy
The webcam demo runs entirely in the browser: frames are never recorded or uploaded. The recap video loads YouTube's privacy-enhanced player only when it's clicked.
