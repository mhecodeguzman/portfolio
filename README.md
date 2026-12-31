# Portfolio

Personal portfolio site — projects in machine learning, computer vision,
embedded systems and virtual reality.

Live at https://mhecodeguzman.github.io/portfolio/

## Stack

Plain HTML, CSS and JavaScript. No framework and no build step.

    index.html    structure and content
    styles.css    styling, both themes
    script.js     theme switching, canvas background, scroll behaviour
    images/       portrait and project screenshots
    docs/         resume

Light and dark themes follow the system setting until the visitor picks one.
The animated background and scroll reveals turn off when the browser reports
`prefers-reduced-motion`.

## Project documentation

Each project card holds a four-slide carousel with arrows, keyboard and
swipe. An empty slide shows the filename it is waiting for; drop that file
into `images/` and it fills. No markup to edit.

Prefixes, one per project:

    vrision        risk-prediction    footwear
    analytics      wastesync          inventolab
    pathfinder     lan-checker        face-recognition

Slides are `<prefix>-1.png` through `<prefix>-4.png`. Keep each under about
300 KB.

To hide empty slides rather than show them, set `HIDE_EMPTY_SLOTS` to `true`
near the bottom of `script.js`; a project with no files then shows no
carousel at all.

## Running it

Open `index.html` in a browser.

## Deployment

GitHub Pages, `main` branch, root directory.
