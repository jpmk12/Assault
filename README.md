# Space Assault

A one-finger squad shooter for kids. You start as a single soldier, steer through
gates to grow your squad and power up its gun, and stop the Gloops before they
reach your base. Every level ends with a boss.
You play a squad of astronauts; the Gloops are aliens.

Version 2 adds bigger crowds that grow with your crew, swarms of tiny mites, splitters that pop into two,
bombers that explode, gates whose numbers race upwards while you shoot them, and gate rush sections.

It is set on a glowing bridge in space, drawn at an angle so things grow as they
come towards you.

## Play it

It is a plain web page with no build step. Serve the folder and open it:

    python3 -m http.server 8000

Then open http://localhost:8000 (drag with the mouse, or use the arrow keys).

On an iPhone, open the hosted address in Safari, tap Share, then
**Add to Home Screen**. It then opens full screen and works without internet.

## How it plays

- Drag left and right. The squad shoots by itself.
- Blue gates add or multiply soldiers, yellow gates power up the gun, orange
  gates take soldiers away. Shooting a gate before you reach it raises its number: +3 becomes +4, ×2 becomes ×3.
- A side lane of stacked +1 gates and crate barricades with a prize behind them
  appear from level 2 and 3.
- The base has 3 hearts. A Gloop that reaches it costs one.
- Clearing a level for the first time lets you pick a permanent reward. Coins buy
  more in Upgrades.

## Where things are

| File | What it holds |
|---|---|
| `js/art.js` | All artwork, as small SVG drawings. Replace these to change the look. |
| `js/levels.js` | The recipe for each level: gates, enemy numbers, boss health. |
| `js/main.js` | The game itself: movement, shooting, rules, drawing, menus. |
| `js/audio.js` | Sound effects, made in code. |
| `sw.js` | Offline support. Change `VERSION` in it whenever the game changes. |
| `tools/make-icons.mjs` | Redraws the app icons from the artwork. |

Progress is saved on the device only.
