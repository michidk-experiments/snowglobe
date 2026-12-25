# Winter Express

Drag with a mouse or finger to spin and tilt the village. Reverse direction quickly while holding the globe to shake it. The first shake stirs up a snowstorm. When the train derails, the cottage lights flicker out and villagers cling to the windows. Keep shaking to trigger explosions, smoke, flying cottages and an avalanche. The circular arrow in the top corner restores the village after the derailment. Keyboard users can focus the scene and use the arrow keys and Space.

On a supported phone, open the HTTPS preview and shake the phone back and forth. If prompted, tap the globe and allow motion access. Motion readings are processed locally. The drag gesture works without sensor permission.

The scene requires WebGL 2. Sound is opt-in and includes wind, blasts and stylized cries. Fine snow keeps drifting through the globe, even after the heavier flakes settle on the village and base. A turn stirs the current. A shake lifts settled snow and briefly intensifies the snowfall. The simulation samples the top of the static village and snow banks. Moving toys and gaps underneath branches are approximations.

## Run

Install with `bun install --frozen-lockfile`. Use `bun run build` to type-check, build the website, and generate a self-contained `dist/Winter-Express.html`. Open that file in a browser to run offline.

Use `bun run dev` for development. In VibePod, reuse the managed snowglobe preview. If it has no registration, use `vibepod-preview run snowglobe -- sh -c 'bun run dev --port "$PORT"'`.

## Test

Use `bun test` for snow dynamics. After building, run `CHROME=/path/to/chromium bun run test:e2e` to check the offline page at desktop and mobile sizes. Set `CAPTURES` to a directory to save screenshots or `SCENE_URL` to exercise a running site instead.

## GitHub Pages

In the GitHub repository's **Settings → Pages**, set **Source** to **GitHub Actions**. The GitHub Pages workflow runs the Bun tests and builds the site on pushes and pull requests. To publish for the first time, run **GitHub Pages** from the **Actions** tab on the default branch. Later pushes to that branch deploy automatically.
