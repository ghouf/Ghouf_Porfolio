# Portfolio file guide

## Folder layout

```text
index.html                  Page content, sections, and media links
styles.css                  Layout, colors, and typography
assets/
  images/                   Pictures, social icons, and cursor images
  sounds/
    soundtrack.mp3          Background music
  animations/
    motion.css              Animations, transitions, and reduced-motion settings
  fonts/                    Font files and their licenses
  scripts/
    app.js                  Navigation, focus cards, and skill dialogs
    art.js                  Canvas illustrations
    sound.js                Sound toggle, music playback, and menu sound effect
```

## Add a picture

Save the file in `assets/images/` and reference it from the section in `index.html` where it should appear. For example, add this to the art section after saving a painting as `oil-study.webp`.

```html
<img src="./assets/images/oil-study.webp" alt="Oil study of a purple sunset" loading="lazy">
```

Put new social icons and cursor images in the same folder. Edit social icon paths and links in `index.html`, cursor paths in `styles.css`, and the illustrations drawn on canvas in `assets/scripts/art.js`.

## Add or replace music

The portfolio opens with sound off. Use the top-bar music icon to choose a theme track from the Song picker, then turn sound on to hear it loop. The sound toggle also controls the menu sound effect.

To add a track, save it in `assets/sounds/` and copy one of the `data-track` buttons in the Song picker dialog in `index.html`. Update the file path and button label. The default track is `assets/sounds/soundtrack.mp3`. The picker also lets visitors choose a local audio file for their current visit. Adjust playback volume or the menu sound effect in `assets/scripts/sound.js`.

## Add animation

Edit `assets/animations/motion.css` for animation timing, keyframes, and transitions. For example, change `@keyframes focus-land` to adjust the focus card’s landing bounce. Add new decorative effects inside the `prefers-reduced-motion: no-preference` block so visitors who request reduced motion can browse comfortably.

## Preview locally

Run this from the portfolio folder and open [the local portfolio](http://localhost:8765/).

```powershell
python -m http.server 8765
```

After changing media, reload the page and check the section or control where the file is used.
