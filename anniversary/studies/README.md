# Where Our Love Blooms · Version B studies

These three artistic studies share the optimized photographs, texture, music and Three.js library from Version B. The integrated story is in [STORY.md](../STORY.md). No package install or build step is needed.

## Open the studies

From the project root, run the following if the local server has stopped.

```sh
python3 -m http.server 8862 --bind 127.0.0.1 --directory anniversary
```

Open [the review page](http://127.0.0.1:8862/studies/) in desktop Chrome with WebGL 2 enabled. A file URL cannot load the ES modules correctly. The three large illustrations play each sequence. The smaller links go straight to an inspection point.

| Study | Interaction | Useful shortcuts |
| --- | --- | --- |
| [From a Droplet to Full Bloom](http://127.0.0.1:8862/studies/preview.html?study=1) | Touch the dew or press Play. Use Gathering and Release to inspect the merge and fall. The camera follows the sprout up through the green crown. | [Sprout](http://127.0.0.1:8862/studies/preview.html?study=1&at=4.6) · [First blush](http://127.0.0.1:8862/studies/preview.html?study=1&at=19.8) |
| [The Expansive Blossom Garden](http://127.0.0.1:8862/studies/preview.html?study=2) | Follow the wind, open featured flowers and compare four lighting states. This study goes directly from the night sky into returning stardust. | [Sunset](http://127.0.0.1:8862/studies/preview.html?study=2&at=52) · [Wander](http://127.0.0.1:8862/studies/preview.html?study=2&at=75) |
| [The Stars Remember Us](http://127.0.0.1:8862/studies/preview.html?study=3) | Let the stars gather. Open the envelope and close the letter to release the portrait and awaken the meadow. | [Portrait](http://127.0.0.1:8862/studies/preview.html?study=3&at=86) · [Letter](http://127.0.0.1:8862/studies/preview.html?study=3&at=94) |

Use **✦** or **H** to open or collapse the review tools. **☰** returns to the three studies. Select a moment or scrub to hold it, then press Play. **↺** restarts. At the droplet, letter and garden the world stays alive while waiting. The garden light selector can override the time of day at the current viewpoint. Selecting another moment restores automatic light. The note enables sound and the top-right menu includes graphics quality. Reduced-motion preference starts moving studies paused so you can inspect individual compositions.

In the last garden, touch a nearby special bloom or tap a distant glow to approach. Tap the ground to move, drag vertically to travel and horizontally to move sideways, or use the arrow keys. Tap the sky for a shooting star. **Vista** or Home returns to the starting view. **Our Memories** opens all 46 photographs. Close with × or Escape. Inside a photo, use the arrows or swipe. The letter can be reopened from the envelope in the garden.

## Phone on a trusted private network

The default server only listens on the Mac. To review on an iPhone, serve this folder separately on the Mac’s local Wi-Fi address using another port. For example, when Wi-Fi is en0, run the following from the project root.

```sh
ipconfig getifaddr en0
python3 -m http.server 8861 --bind "$(ipconfig getifaddr en0)" --directory anniversary
```

Use the Wi-Fi address from System Settings if en0 is another interface. Open `http://MAC-WIFI-IP:8861/studies/` in Safari, replacing MAC-WIFI-IP with the address. Anyone who can reach that server can view the personal photos and letter. Use only a trusted network and stop the phone server with Control-C when done. Nothing is published.

## Art and implementation notes

- **dew.js** places beads on the flexing leaf and combines their volumes as they roll to its tip. Reflections, adhesion and release are stylized. The first magical pulse begins on contact with the seed.
- **macro.js**, **tree.js** and **brush.js** share the emerging stem. Its first leaves follow the growing tip of the hero trunk. Branch joints have local birth times. Leaf folds, tip curls and the pigment wave follow them.
- **grove.js** shares site positions and arrival times among airborne seeds, rings, merged trunks and instanced blossom marks. A few planted groups frame the clearings. The surrounding trees share a simpler growth model than the hero.
- **memories.js** and **wander.js** keep one planted site per image from **content.js**. Wildflowers and memory blooms use the same path clearance from **meadow.js**. Overlapping touch targets favor the closest bloom. Drag a little to separate them. The garden bounds keep exploration facing the landmark. The featured daylight beat is short for review. Use the Featured stop to hold it.
- **portrait.js** samples the local finale derivative through hand-traced silhouettes, retaining local contrast in the faces. Brightness, palette, point size, arrival, drift and release vary per particle. The contours are specific to this image. Replacing the finale requires retracing them. **celestial.js** uses the original sky streams, the projected buds and the shared visual clock for the return.
- **main.js**, **controls.js** and **camera.js** coordinate the three timelines. The camera clock can hold while the breeze continues. Seeking locates the major beats. Wind, twinkle and individual pollen positions can vary on replay.
- The local Three.js license is in **vendor/**. The optional soundtrack is [Reverie by Scott Buckley](https://www.scottbuckley.com.au/library/reverie/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), converted to AAC and looped with fades.

## Review coverage

Played all three sequences in desktop Chrome, including both final gardens, the album, the envelope and the return. Checked portrait and landscape framing in Chrome mobile emulation at 390 × 844 and 844 × 390. Hardware-specific Safari support, sustained frame rate, thermal behavior and speaker playback still need a physical iPhone 13. Auto quality reduces pixel count, ground and crown strokes and airborne particles on slower devices. Low bypasses the soft-focus pass. The portrait keeps its sampling density for facial detail.
