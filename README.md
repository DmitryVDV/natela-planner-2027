# Natela Planner 2027

A minimalist, local-first goal planner in Russian and English. Eight questions lead to one of six personalized PDF planners.

## Open locally

Download the repository and open `index.html` in a browser. Keep the `assets` directory beside it. No build step, package installation, backend, account, or internet connection is required.

## Static hosting

Serve the repository root with any static web host. The entry point is `index.html`.

## Language and privacy

Russian is the default. The `RU / EN` control switches the interface and generated PDF without clearing answers.

Answers, notes, tracker marks, and the language choice stay in the browser's local storage. The application has no backend or analytics and makes no external API requests. Research links open only when the reader clicks them.

Before a production launch, configure the final Instagram URL in `assets/js/config.js` and test downloads on the intended mobile and in-app browsers.

## Fonts

The bundled Noto font subsets are distributed under the SIL Open Font License 1.1; see `assets/fonts/OFL.txt`.
