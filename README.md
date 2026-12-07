# Heri Hermawan - Portfolio (v3: light editorial, "follow the request")
Scroll = a camera following one request through browser, API, data, automation, AI and the 200 OK response.
Three.js (procedural nodes, glowing path, morphing particle shape) + GSAP/ScrollTrigger + ASScroll smooth scroll.
The last section is a brief builder: pick a project type, the 3D shape morphs, a ready-to-send brief is copied for Upwork.

    npm install
    npm run dev       # development
    npm run build     # output to dist/ (static, host anywhere)

Content lives in `index.html`; 3D and animation in `src/main.js`; styling in `src/style.css`.
Touch devices use native scrolling (ASScroll is desktop only). Add `?desktop=1` to force ASScroll when testing.

## Replace placeholder screenshots
Cards use self-drawn dummy screenshots. Put real images in `public/shots/` and list them in `SHOTS` at the top of `src/main.js` (index 0 browser, 1 API, 2 data, 3 automation, 4 AI, 5 response). Recommended: 1400x980 JPG/PNG with the app window already drawn, or any 10:7 screenshot.
