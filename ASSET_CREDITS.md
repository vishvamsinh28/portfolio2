# RogueFire — asset credits

RogueFire (`src/components/arcade/roguefire/`) mixes its own generated
characters, enemies, weapons, props and effects with free packs from
OpenGameArt.org for backgrounds, tilesets, the explosion animation,
music and sound effects. Every downloaded pack is listed here with its
creator, source and license, and credited again on the in-game Credits
screen. Files live under `public/roguefire/`.

## Downloaded assets

| Asset | Creator | Source | License | Used for | Files |
| --- | --- | --- | --- | --- | --- |
| 5 Chiptunes (Action) | Juhani Junkala | https://opengameart.org/content/5-chiptunes-action | CC0 1.0 | Soundtrack: title screen, three level themes, ending; picked by chapter and intensity | `music/title-screen.m4a`, `music/level-1.m4a`, `music/level-2.m4a`, `music/level-3.m4a`, `music/ending.m4a` |
| 512 Sound Effects (8-bit style) | Juhani Junkala (SubspaceAudio) | https://opengameart.org/content/512-sound-effects-8-bit-style | CC0 1.0 | Guns, explosions, hits, hurt and death cries, footsteps, pickups, UI and alarms (60 of the 512, renamed by use) | `sfx/*.m4a` |
| Parallax Background Forest Pixel Art | MatiasVME | https://opengameart.org/content/parallax-background-forest-pixel-art | CC0 1.0 | Chapter 1 (Verdance Valley) sky, sun, clouds, three mountain ranges, trees and rocks | `img/forest/*.png` |
| Industrial Parallax Background | ansimuz (Luis Zuno) | https://opengameart.org/content/industrial-parallax-background | CC0 1.0 | Chapter 2 (Iron Territory) sky, far skyline, factories, foreground | `img/industrial/*.png` |
| Underground Sidescroller Background | Emcee Flesher | https://opengameart.org/content/underground-sidescroller-background | CC0 1.0 (also offered as OGA-BY 3.0; used under CC0) | Chapter 3 (The Underground) tiling rock walls | `img/cave/rocks1-4.png` |
| Warped City Asset Pack | Luis Zuno (@ansimuz) | https://opengameart.org/content/warped-city | CC0 1.0 | Chapters 4 and 5 (The Machine, Enemy Territory) skyline, buildings and near layer; robot death explosion frames; signage | `img/warped/*.png` |
| Space Background | ansimuz (Luis Zuno) | https://opengameart.org/content/space-background-3 | CC0 1.0 | Chapter 6 (Sunspear Station) nebula sky, starfield, planets | `img/space/*.png` |
| 2D Cave Platformer Tileset [16x16] | RottingPixels (art by Luis Zuno) | https://opengameart.org/content/2d-cave-platformer-tileset-16x16 | CC0 1.0 | Underground solid and background tiles (9-slice of the brick block) | `img/tiles/cave.png` |
| 2D Sci-Fi Platformer Tileset [16x16] | RottingPixels (art by Luis Zuno) | https://opengameart.org/content/2d-sci-fi-platformer-tileset-16x16 | CC0 1.0 | Machine and Sunspear Station solid and background tiles (9-slice of the panel block, tinted per theme) | `img/tiles/scifi.png` |
| Pixel Explosion (12 Frames) | JROB774 | https://opengameart.org/content/pixel-explosion-12-frames | CC-BY 3.0 | Every grenade, rocket, barrel and boss explosion | `img/fx/explosion12.png` |
| Press Start 2P (pixel font) | CodeMan38 | Google Fonts, self-hosted at build via `next/font/google` | SIL Open Font License 1.1 | All UI text and canvas text | (bundled by Next.js) |
| Trystero (library, not an asset) | Dan Motzenbecker | npm `trystero` | MIT | Peer-to-peer WebRTC rooms for co-op and Warzone | — |

### Attribution

- **JROB774 — "Pixel Explosion (12 Frames)", CC-BY 3.0
  (https://creativecommons.org/licenses/by/3.0/).** Used unmodified apart
  from scaling at draw time. Credited on the in-game Credits screen and
  here, as the license requires.
- The CC0 packs need no attribution; their creators are credited anyway
  on the Credits screen and above.

### Changes made to the downloaded files

- Audio: the original WAV/OGG files were converted to AAC in `.m4a`
  containers with macOS `afconvert` for size (about 1 MB per music
  track, 5–20 KB per effect). Nothing else was altered.
- Images: used as shipped; some files were renamed to the keys the
  loader (`render/assets.js`) uses (for example `sfx_exp_medium1.wav`
  became `boom_m1.m4a`, `parallax-forest-mountains1.png` became
  `forest/mountains1.png`). The Warped City pack's own `LICENSE.txt` is
  kept in `img/warped/`.

## Original work (no attribution needed)

- Characters, enemies, bosses, vehicles, props, pickups and weapons:
  pixel strings and rect lists in `render/rig.js` and
  `render/sprite-defs.js`, outlined and cached by `render/sprites.js`.
  Kept procedural because no free pack covers eight aim directions,
  crouch, slide, dash, jump and melee across fifteen enemy types in one
  consistent style.
- Tiles for the jungle, industrial and fortress chapters, all one-way
  platforms, hazards and conveyors: `render/tiles-art.js`.
- Particle effects, rings, muzzle flashes, damage numbers: `render/fx.js`.
- Synth fallbacks for every sound and the dynamic sequencer used until
  the samples and tracks have loaded: `audio/kit.js`, `audio/music.js`.
- Story, characters, names, levels and maps: `content/`.

## Consistency rules used when picking packs

- Pixel art only, drawn at 1:1 with the game's 16 px tiles; nothing is
  scaled by a non-integer factor except full-screen sky gradients.
- Backgrounds carry the chapter's palette (green/teal, rust, violet,
  neon blue, ember, deep blue) so the generated foreground art sits in
  front of them without re-colouring; the fortress chapter multiplies
  the neon city with an ember tint.
- Every asset is CC0 where a CC0 option existed; the one CC-BY asset is
  credited in-game and here.
