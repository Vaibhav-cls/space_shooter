# Space Shooter (Three.js)

A lightweight 2D space shooter built with Three.js using an orthographic camera and simple geometries.

## Run

- Open `index.html` directly in your browser.
- If your browser blocks local scripts, serve the folder with a static server and visit `http://localhost:8080`:

```bash
# Python 3
python -m http.server 8080

# Or Node.js (if installed)
npx http-server -p 8080
```

## Controls

- Move: Arrow Keys or WASD
- Shoot: Space or J
- Restart after Game Over: Enter

## Notes

- Three.js is loaded via CDN; no build step required.
- Core gameplay lives in `src/main.js`; styles in `styles.css`.
