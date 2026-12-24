# Where Our Love Blooms · Six-act experience

[Version B](version-b/) is the complete standalone gift. The [effects playground](effects/) and [three studies](studies/) remain available for local experiments and review. They share the optimized assets in Version B.

## Local viewing

Run from the repository root, then open [the garden](http://127.0.0.1:8850/) in Chrome. No build, CDN or account is needed.

```sh
python3 -m http.server 8850 --bind 127.0.0.1 --directory anniversary/version-b
```

For iPhone Safari, connect both devices to the same trusted Wi-Fi and run this on the Mac. Open the printed URL on the phone. Replace en0 if Wi-Fi uses another interface. Allow local network access if prompted and stop with Control-C afterward.

```sh
ip=$(ipconfig getifaddr en0) && echo "http://$ip:8851" && python3 -m http.server 8851 --bind "$ip" --directory anniversary/version-b
```

## The journey

Allow about 108 seconds of active animation plus time for interactions. Tap the music note to enable sound. Touch the dew and watch the beads merge, fall and awaken one continuous growing stem. Explore any of the six featured memories or choose **Continue**. Touch the first firefly at dusk, or choose **Continue** after a quiet pause. Open the envelope to read the letter. Closing it releases the portrait and heart into the flowers.

In the final garden, drag, scroll, or use the arrow keys to travel. Tap nearby glowing blooms to open their photographs. **Vista** returns to the wide view. Tap a nearby patch of meadow to lift petals and send a little light through the grass. Shooting stars and passing petals occur naturally while exploring. Swipe through photos or use the arrows. Escape, Close or a tap on the backdrop restores the view and returns the light to the flower. **Our Memories** opens all 46 photographs. The menu offers replay, direct access to the letter and garden, and graphics quality. WebGL failure leaves the album and letter available.

## Personalization

Edit [content.js](version-b/content.js). The `words` object holds the greeting, optional name (overrides the greeting), signature, anniversaryDate, opening, bloom, headline, subtitle, closing, letter paragraphs and prompts. The letter and featured captions are drafts. Blank fields are hidden.

Each `photo(id, role, caption, date)` entry in `memories` uses the original basename. Move entire entries to change the album and garden order. The featured viewer browses the six `featured` entries in list order. Use one `finale` and set ordinary photos to `memory`. All named roles were available. The Moonlit Painting portrait traces the current couple photograph and uses finer stardust samples around the eyes, expressions and hairline. When replacing the finale photo, update the outline and face sampling regions in [portrait.js](version-b/portrait.js).

For new images, run [prepare.cjs](prepare.cjs) from `anniversary/` with Node, Sharp 0.34.5 and macOS sips for HEIC. Pass a private source folder outside the repository. The script writes display images and thumbnails capped at 300 kB each and prints starter entries for manual merging. Keep personalized captions and remove stale derivatives before sharing.

```sh
tools=$(mktemp -d)
npm install --prefix "$tools" sharp@0.34.5
NODE_PATH="$tools/node_modules" node prepare.cjs /path/to/new-photos
```

## Effects playground and studies

From the repository root, serve the anniversary folder on loopback so the previews can load the shared assets.

```sh
python3 -m http.server 8862 --bind 127.0.0.1 --directory anniversary
```

Open the [effects playground](http://127.0.0.1:8862/effects/) to explore Shimmer, Petals, Ripple, Stardust, Awaken and Play stardust. Open the [three studies](http://127.0.0.1:8862/studies/) to review the individual sequences.

## Delivery and checks

Serve only the contents of `anniversary/version-b/` from the root of a private static host or subdirectory. Preserve filename case and the music credit. The runtime totals about 15.2 MB, including 9.9 MB of optimized photo derivatives. Display images and thumbnails retain their aspect ratios, with each image at 300 kB or less. Thumbnails load on demand. [Music and license](CREDITS.md) documents the AAC soundtrack. Reference boards, video and preparation tools are outside the static folder. Anyone with access to the site can obtain its derivatives. The public Git repository includes the optimized album and study stills. The Fun Corner Pages build excludes the entire anniversary folder.

[story.js](version-b/story.js) coordinates the invitations and held moments. [camera.js](version-b/camera.js) runs one rail from the wet leaf to the tree, across the meadow and down from the night sky. [dew.js](version-b/dew.js), [macro.js](version-b/macro.js) and [tree.js](version-b/tree.js) share the seed and shoot from awakening into bloom. [celestial.js](version-b/celestial.js) returns the heart and portrait to the planted flower sites. [wander.js](version-b/wander.js) handles exploration. [book.js](version-b/book.js) owns the photo viewer, letter and fallback. [quality.js](version-b/quality.js) adapts particle density, vegetation, render resolution and post-processing.

The celestial heart and portrait use layers positioned against the camera view. Their source and destination are projected points in the garden. Water reflections, scattering and localized stardust illumination are painterly approximations.

## Integrated review

Played all six acts at normal speed in desktop Chrome and with Chrome emulating iPhone 13 touch input. Inspected 390 × 844 portrait, a shorter 390 × 664 viewport and 844 × 390 landscape. Verified the opening, optional featured-photo pause, first firefly, heart and portrait, letter, stardust return, flower selection, camera restoration, album loading and music opt-in/mute. The garden continued animating after the timeline ended. All 46 sites were reachable in both phone orientations and retained their planted positions. The album, photo viewer and letter also worked with WebGL disabled.

Chrome on the review Mac typically held approximately 60 frames per second after startup. The phone layout checks use the Mac GPU. Physical iPhone 13 Safari rendering, sustained frame rate, thermal behavior, speaker balance and LAN playback still require a device check. Mobile Auto uses a lower resolution and fewer detail particles where needed. The silhouette, shared camera compositions and full portrait sampling stay in place.

The review MP4 runs 2 minutes 41 seconds at 720p with stereo sound. It follows the full journey, opens two featured memories, reads the letter and then explores the garden. It includes chapter markers and the soundtrack credit.
