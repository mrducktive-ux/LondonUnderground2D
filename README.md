# London Underground 2D — Bakerloo Line

A browser-based, side-on 2D Underground driving simulator prototype.

## Design decisions
- Detailed 2D side-on train view only.
- Authentic-inspired London Underground operation and Bakerloo Line route.
- Build one complete line at a time, beginning with the Bakerloo Line.
- Desktop keyboard and mobile touch controls.
- Rush-hour passenger demand, timetable display, signals, speed limits, doors and driving controls.

## Run locally
Open `index.html` in a modern browser. No build step or external dependencies are required.

## GitHub Pages
1. Create a public repository named `LondonUnderground2D`.
2. Upload all files and folders from this project.
3. In repository Settings → Pages, select **Deploy from a branch**, choose `main` and `/ (root)`.
4. Save and wait for GitHub Pages to publish.

## Current prototype scope
This is the first playable foundation, not a finished or operationally certified railway simulation. It includes a stylised side-on 1972 Tube Stock-inspired train, basic acceleration/braking, station sequence UI, time-of-day passenger demand, and a route information panel. The route and operating systems are simplified placeholders and need further verification and development.

## Planned next milestones
1. Replace placeholder train art with detailed carriage assets and authentic proportions.
2. Build individual station environments and route-specific track geometry.
3. Implement a proper signal block system, speed profiles, braking curves and train protection.
4. Implement accurate dwell times, passenger boarding/alighting and service timetables.
5. Add route data and train types as modular content so future lines can be added without rewriting the engine.

## Controls
- `W` / `↑`: increase traction
- `S` / `↓`: reduce traction
- `Space` / `B`: apply brake
- `N`: release brake
- `E`: toggle doors
- `H`: horn
- `R`: reset service

The on-screen sliders and buttons work on touch devices.

## Disclaimer
Independent fan-made project. Not affiliated with Transport for London. London Underground names, line identities and train references belong to their respective owners. This prototype is for entertainment and development only.
