# Design direction

The [Select Your Character reference](https://select-your-character.netlify.app/index.html?from=world) uses numbered stats whose bars expand on hover. The [Furqan Mohammad portfolio](https://dokja-pvt.github.io/Persona5_Style_Portfolio/) uses grouped skills with staggered bar fills, angular controls, and keyboard-driven Back navigation. This portfolio uses an animated 1–5 experience scale based on the published project and coursework descriptions.

The home screen pairs a large pixel-style name with a short professional summary. Each focus card uses an original geometric illustration and two offset outlines that move on hover, focus, and selection. Content cards lift slightly on hover. A pistachio and black sweep replays when a section enters view from either direction and when visitors use the top navigation. Skill meters fill in sequence as they come into view. Clicking, tapping, or activating a skill meter with the keyboard opens a dialog with links to project examples. Smaller screens stack the cards vertically.

Use black `#090909` for the page and navigation, deep violet `#201731` for section panels, and pistachio `#bde28d` for interactive accents and skill meters. Lilac `#c4a4ff`, lavender `#dfccff`, and warm white `#f5f1e8` support the palette. Use locally bundled Silkscreen with a stepped green shadow for titles, Barlow Condensed Bold for the brand mark, Inter for body copy, and system monospace for controls. Art is drawn with browser canvas.

## Text spacing

Use the shared page gutter and text inset for sections, cards, and dialogs. Use the compact control inset for buttons and links with borders. Preserve this spacing at every breakpoint, including around text in carousel cards.
