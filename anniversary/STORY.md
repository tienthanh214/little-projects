# Where Our Love Blooms

> **Approved story for the integrated Version B experience.** The six acts share one continuously evolving garden. The three standalone studies remain available for artistic comparison.

**An interactive gift for our sixth anniversary**

*Another beautiful year with you.*

## 1. Creative vision

A romantic, dreamy film about how a small act of care can change a whole landscape. She touches a drop of water and awakens a seed. The seed becomes our cherry, and one tree creates a world of flowering groves and open meadows. The garden gives its light to the stars. The stars remember us, painting a portrait of us in the sky. After the letter, their light comes home to earth as memories that keep blooming.

This is a celebration of **our sixth year together only**, not a retrospective of years one through six. It is an independent project.

The experience should feel like a short interactive animated film that opens into a living world. It has a clear emotional arc: intimacy → wonder → joyful discovery → quiet anticipation → a spectacular romantic reveal → peaceful exploration. Give important moments time to breathe.

The main story should last roughly 90–120 seconds of active animation, excluding time spent waiting for interactions, viewing photos or reading the letter. Exact durations are creative targets, not rigid deadlines. Transitions must be motivated by events in the scene, with the same landscape evolving continuously. No abrupt scene switches, unrelated worlds or game-like screens.

## 2. Art direction

**Cinematic painterly fantasy**: a living illustrated painting with real spatial depth. Combine stylized 3D in the foreground and interactive environment with layered 2.5D scenery, painterly textures, organic botanical geometry and delicately luminous particles. It should feel romantic, warm, vast, alive and mesmerizing rather than plastic or like a generic browser game.

Use reference images and any videos in `references/` for composition, lighting, colors, motion and scene continuity. The two original storyboards establish the intended visual moments.
- Growth and daylight: dew and seed, sapling, full bloom, petals carried across the field.
- Nightfall and finale: sunset, blue-hour meadow, firefly heart, interactive memory flowers along a path.

The boards are aspirational concept art, not exact renders, not backgrounds to simply paste over a static page and not a requirement to reproduce every detail. Favor a distinctive, coherent interpretation that performs smoothly.

### Visual vocabulary
- One exceptionally beautiful hero cherry blossom tree: curved, irregular branches; broad, layered canopy; vivid rose, blush and cream blossoms; varied texture and density. Its form must feel organic and recognizable throughout the story.
- A softly rolling meadow extending toward misty distant hills, layered silhouettes and a broad sky; visual depth without needing a huge open world.
- Painterly or matte botanical surfaces, natural color variation, irregular leaf and blossom shapes, soft shadows, atmospheric perspective and restrained luminous highlights.
- A low camera close to dew and grass for intimacy, rising/receding camera for scale, occasional foreground flowers and drifting petals for parallax.
- Subtle, coordinated wind through grass, leaves and petals; butterflies or pollen only where they add charm.
- Sky and lighting change from dawn to morning, warm golden hour, peach/lavender dusk, then deep indigo blue hour with warm gold fireflies. At night, retain visible flowers and terrain; do not make it so dark that exploration becomes difficult.
- Restrained glow, soft gradients, subtle depth of field and gentle color grading where practical. Beautiful motion is more important than elaborate post-processing.

Avoid glossy toy-like surfaces, spherical foliage blobs, bare geometric branches, uniform particle cones, aggressively neon colors, overly bright bloom, repeated vegetation patterns, excessive HUD elements, blocky voxel geometry, or distracting camera shake. Maintain a sophisticated composition in portrait as well as landscape.

### Chosen direction — Version B

The approved pre-story Version B preview sets the quality bar for every asset, including the smallest shoots. Give a near leaf a folded silhouette, a soft edge and translucent veins. Let broad brushwork carry the shaded ground. Keep crisp accents for the eye of the drop, a bud, a face or a point of light. Use painted textures, sculpted botanical surfaces and irregular foliage masses where they work best. Avoid exposed primitives, flat rotating cutouts, hard saturated edges and repeating plants. Vary the wind with shelter, height and weight. Leave still intervals and areas of quiet color between bright passages.

Continue the cinematic, impressionistic 3D treatment in `version-b/`. Keep the recognizable curved silhouette, grouped brush marks, selective detail, atmospheric depth and contrast between the cool forest and warm opening.

Use `references/environment-and-lighting.webp` to guide the progression from fresh peach and lavender dawn through vibrant spring daylight, golden-orange sunset and indigo night. The original golden light in Version B belongs to sunset. Use `references/artistic-details-and-composition.webp` for the tree’s fine outer branches, delicate glowing flowers and the transition from sheltered grove to expansive meadow and open sky. These boards and the YORSH forest clip guide the work and stay outside the runtime.

Use `references/vibe.mp4` as a guide to composition, light and movement. Around 12–13 seconds, nearby leaves pass across a low viewpoint while the subject remains easy to follow. Dark blue-green shapes frame a luminous opening and whole trunks disappear into amber air. Bring that sense of shelter and distance into our meadow. Keep the cherry tree, open valley and the intimate scale of the foreground. Leave quiet spaces between the flowers. Let silhouettes and broad areas of color carry the image even when fine details are soft.

At dawn, let light find just a few blades of grass and the droplet. During the bloom, keep the greens fresh, let warm cream light pass through the exposed pink blossoms and gather cooler rose shadows beneath the crown. Lower the light across the same hills at sunset. At night, preserve deep navy shade between patches of moonlight. The strongest warmth belongs to the fireflies and the centers of the memory flowers. Leave room for the larger moments of magic later.

Move the camera with a purpose, then give it time to rest. Let nearby plants slip past the lens faster than the tree and distant hills. Compose the same emotional focus separately for portrait. Let a breeze enter through the grass, cross the field, stir the outer branches, release petals and subside. A few close petals or a brief gathering of fireflies can respond to touch. Keep the garden peaceful enough to linger.

### Light, movement and visual hierarchy

Dew becomes liquid light, wood and blossoms, magical pollen, fireflies, celestial dust and finally light in the memory flowers. Keep a pearl core and changing champagne and rose edges throughout. Let nearby material catch light from a passing stream. Reserve tiny iridescent paillettes for surfaces facing the light. Let a few glimmers fall out of focus near the lens. Use the strongest star density and luminance at the meeting of the heart. Give camera movements ease at both ends. Move to follow a particular stem, seed or light, then hold the composition.

### Photos and words
Use the 46 optimized personal photographs in `version-b/photos/`, adapting if the collection changes. All belong to our sixth year. Around 6 featured photographs should receive special reveals during Act III; one favorite photo is the Act V climax. All are accessible in the final garden. Featured and finale images are part of the entire collection, not duplicate entries. Respect filenames and user-selected ordering; if there are more or fewer, preserve the provided collection and design the experience accordingly.

**Photo naming convention for the optimized album:**
- `featured-01.jpg`, `featured-02.jpg`, etc. identify Act III featured photos; present them in numeric order in the featured photo viewer (around six, or however many I supply).
- `finale.jpg` identifies the hero image for Act V.
- `memory-01.jpg`, `memory-02.jpg`, etc. and any other selected photographs form the rest of the collection. Use natural numeric filename sorting.
- Match the basename convention irrespective of supported image extension (.jpg/.jpeg/.png/.webp, etc.) and case. Preserve the same filename-to-ID mapping when generating WebP variants. Every unique selected photo, including all featured photos and finale, is available once in the final garden and album. Do not use filenames as displayed captions.
- If a featured or finale file is missing, use a reasonable existing photo as a transparent fallback, mention the choice in the implementation summary, and make it editable in the content configuration. Do not invent or replace personal photographs.

Photographs should resolve into clear, natural-looking, bandwidth-efficient WebP images derived from the supplied originals, with correct orientation and preserved aspect ratios. Use appropriately sized WebP display copies and thumbnails; keep personal photos private and distribute only optimized derivatives; petals may form a temporary frame in the viewer. The sky portrait uses the finale derivative only as sampling data. The original composition of that photograph remains available in the album. Never invent captions, dates or personal facts. Write polished, non-specific romantic draft copy where I have not supplied text, so the experience is fully presentable from the first preview. I will personalize the content afterward. Never invent dates or details about real memories. Keep captions short and optional. Store all changeable user-facing story text (opening, bloom line, anniversary headlines, letter, closing, optional captions and dates) and the photo roles/order in a single easy-to-edit content configuration, preferably content.js or content.json if compatible with the existing project. The renderer should read that content rather than hardcode personal copy across scene modules. Use the following initial draft or a similarly tasteful, concise version; keep it editable.

### Editable draft content

- Salutation: "My love," (or "Honey,")
- Opening: "Let's grow something beautiful together."
- Bloom: "Some of the most beautiful things begin with something small."
- Finale: "Happy 6th Anniversary, my love."
- Subtitle: "Another beautiful year with you."
- Closing: "And so much more still waiting to bloom."
- Anniversary date and names: leave blank unless supplied; hide absent values rather than showing placeholders.
- Optional featured captions in order: "A little moment with you.", "Some memories feel like sunshine.", "I'm glad I get to share these days with you.", "The little things mean so much to me.", "Another reason to smile.", "My favorite part is sharing it with you." For other photos, leave captions empty by default; I can fill them later.

Draft letter:

My love,

Six years together, and I'm still thankful for the little moments we get to share. Looking back on this past year, I'm reminded of how much beauty there is in having you beside me.

I made this garden for you, filled with our memories, because I wanted you to have a little place where we could return to all those moments. Thank you for being part of my world.

I hope we keep growing, laughing, and making beautiful memories together. Here's to another year, and all the seasons still ahead of us.

Happy 6th anniversary. I love you.

Replace this draft with my own letter whenever I am ready.

## 3. Story and scene choreography

### Act I — A little beginning (interactive dawn)

Start near darkness, gently fade into a dawn meadow, with the camera at grass height. Dew catches the first sunlight, nearby wildflowers sway, and hill silhouettes fade into morning mist. Keep the opening uncluttered. If sound was enabled by a user gesture, introduce delicate natural ambience.

The camera slowly approaches a tiny asymmetrical seed partly buried in warm, broken earth between soft banks of moss. Let near blades slide across the image and several tiny dew beads gather on a veined leaf growing out of the understory. The rounded water catches soft reflections of the surrounding forest and sky. Frame the leaf tip directly over the seed. Keep the relationship unmistakable on a phone. A few distant dawn shafts, shifting haze, fine dew and shallow focus give the clearing its scale.

A short line appears: "Let's grow something beautiful together." The dew glimmers and is the prominent touch target. A subtle prompt may appear if needed. Wait for her to tap or activate it.

On activation:
1. The touch draws the leaf down. Smaller beads roll toward its tip and merge into a rounded drop. A thin neck stretches briefly before releasing. Gravity accelerates the falling drop, which relaxes toward a sphere. The leaf rebounds and turns gently back toward its stem. The water remains natural until impact.
2. A small splash sends a ring of liquid light across the moss. Bend the nearest stems. Gold sinks into the soil, follows the seed seam and becomes the source of the growing light.
3. Hold a short, quiet beat. The seed glows, cracks or dissolves into the earth, and the same continuous stem that will become the hero tree breaks through the soil.
4. Two tiny leaves unfold and reach toward the morning sun.

The camera starts rising and pulling back with the sprout. Do not cut into the next scene; the same camera movement reveals more of the meadow.

Active duration target: 8–12 seconds, plus the interaction wait.

### Act II — The miracle of growth (morning)

Follow the sprout upward at stem height. Let each growing tip lead a flexible arc. Side shoots start only after the parent reaches their joint, curl in different directions and thicken behind the advancing tips. Fine twigs subdivide the larger branches. Green skin gradually becomes matte, streaked bark. Pairs of leaves unfurl separately, catching the same breeze at different times. Fine pink buds gather at the tips.

A thread of gold climbs the seedling and fades among its leaves. Rise through soft sprays of green as the branches divide. Ease back to show the whole green crown. The first pink appears among the left branches and passes gently across the canopy in overlapping waves. The same gust bends the grass, stirs the boughs and lifts petals into the light.

Hold the fully mature cherry in a layered frame. Let the warm light and canopy settle. Thousands of blossoms form an irregular crown. A breeze first moves the nearer grass, then the tips of the cherry. Light passes through petals. A few golden motes take flight.

Optional line: "Some of the most beautiful things begin with something small."

A soft breeze releases a particular petal. The camera tracks the petal as it drifts toward the meadow, carrying the viewer into Act III.

Active duration target: 18–25 seconds.

### Act III — Memories carried by the wind (daylight)

The breeze detaches petals from the hero cherry. Follow the windblown petals toward the tree, turn around the trunk, then drift back as the first petals land. Two ripples spread through the meadow with the retreating camera. Some petals gather a golden core just before landing. These luminous seeds drift apart, arc down and land in different parts of the meadow. Each landing makes a warm liquid ripple. Wildflowers open behind the advancing fronts and new cherry trees spring up in waves. Let nearby trees extend, branch and flower in stages. Let distant stands answer with softer washes of color. Vary each tree’s size, lean, orientation, canopy weight, gaps and blossom hue. Our first tree remains the most recognizable silhouette.

Travel low between meadow flowers, then slip beneath a newly formed canopy. Pass between the flowering trees and let the image open into a broad valley. Alternate groves, curving paths, sunny clearings and empty sky. Use distant layered ridges, small soft marks on far slopes and atmospheric recession. Protect a broad view of the sky above the original tree. Avoid a wall of equally detailed cherries.

Guide the camera gently into the meadow along a natural route; allow playful touch that stirs surrounding vegetation and particles. Brush or swipe across the field to stir nearby petals and pollen. Flowers bend subtly with the breeze and butterflies drift through daylight. Motion should settle after interaction rather than look chaotic.

Reveal the six featured memories as glowing gold, lilac, and rose blossoms across the foreground, taller than the surrounding wildflowers. Frame the winding path, cherry tree, and open sky in the same wide view. On touch, pause the guided camera and let rose and gold light lift from the chosen blossom, tracing the keepsake frame as tiny glimmers gather around it. Reveal the clear, uncropped photograph and optional caption as the world softly dims. On close, let the light scatter back into the same flower and restore the view. Continue only when she is ready.

All featured memories are optional to inspect; provide a small clear Continue control at the appropriate moment. Do not make her find every flower to progress. Any skipped photo remains accessible at the end. Camera controls must not conflict with taps or photo swipes.

At the end, a light breeze settles, the camera begins following drifting petals back toward the cherry tree, and morning/daylight gradually warms into golden hour. The evolving garden remains visible.

Active guided movement target: 20–30 seconds, plus unlimited time to explore and view photos.

### Act IV — Between daylight and starlight (sunset to blue hour)

Return to a recognizable composition near the mature tree. The surrounding meadow is now full of flowers; the visual comparison with Act I reveals what her initial interaction created. Retain the same groves, clearings and winding paths. The nearest cherry boughs can frame the horizon. Keep the hero distinct from every neighboring crown.

The sun lowers, shadows lengthen, the warm light turns peach and lavender. Gradually fade into a deep cobalt/indigo evening sky with a moon and emerging stars. Keep a soft moonlit silhouette of the cherry tree and discernible grass, terrain and blossoms. No hard time-of-day cut.

Let the breeze and pollen subside for a quiet beat. A spark rises from a wildflower near the viewer and hovers as the first firefly. The camera brings it into clear view, and the invitation appears beside it. On touch, it glows and sends out a soft pulse. Neighboring fireflies answer, then hundreds of little lights wake in a ripple through the whole meadow. Hold for the interaction, with Continue available after a brief pause. The environment becomes a quiet ocean of light.

First the flower centers, then the low pollen and the fine lights in the branches begin to lift. Trace their paths back toward the original cherry. Tilt up with them as they converge, leaving a darker field below. Let music rise if enabled.

Active duration target: 15–20 seconds, plus any interaction wait.

### Act V — A little universe of love (anniversary climax)

**Phase 2 spectacle reference** — Follow the third frame of `references/02-nightfall-and-finale.webp` for the scale, density and energy of the celestial heart. The tiny heart on the newer details board indicates how much sky to leave open. Reserve the strongest magic for this moment.

Two growing currents of rose and golden dust climb out of the grove and spiral together. Follow them with the camera as they sweep out an enormous heart above the original crown. Their meeting produces one concentrated bloom of light, expanding ripples and answering stars. Keep the rich starfield, fine orbiting filaments, luminous trails, occasional shooting stars and open space around the central portrait. The sky is the stage.

Draw stardust inward from the heart and surrounding stars. The cloud gathers into the couple’s shared silhouette, then the finer details of their faces settle into place. Hold the portrait briefly before revealing the message. Preserve the real faces, silhouettes, poses and shared gaze. Isolate the people locally and allow irregular, porous edges. Vary point sizes, colors, depth and motion. Use a celestial palette of ivory, rose, amber and cool shadows. Let a few sparks drift free. There is no rectangular photo, floating frame, solid image reveal, uniform pixel grid or generated likeness in the sky. Keep the two people legible at phone size. Balance their scale with the heart, moon, canopy and quiet sky.

Only after the people are recognizable, reveal editable, accessible HTML text. Let the portrait breathe with a faint heartbeat and tiny shifts in brightness.
"Happy 6th Anniversary, my love."
"Another beautiful year with you."
"And so much more still waiting to bloom."

Use only the lines that suit the final composition; allow me to edit them. Hold the moment. Keep the portrait and heart together above the tree through the invitation and pause while the letter is open. While the heart and portrait are still visible, a golden strand drifts down to a small glowing cream envelope. Invite her to tap it. Unfold the ivory letter over the softly blurred garden and give unlimited time to read. Use the editable draft letter above until I replace it with my own words.

Closing the letter loosens the portrait into individual stars. The heart releases its threads in turn. Follow those same glints down with the camera. Some disperse among the trees, others settle on particular buds scattered across the garden. A tiny liquid-light ripple at each landing echoes the original drop. Light spreads through the meadow and memory flowers unfold. Settle into a wide composition with several reachable blossoms. Keep the transformation continuous.

Allow enough time to follow the convergence, identify both people and read the message before the invitation. The earlier 12–18 second target can expand for these beats and the descent. Reading time is unlimited.

### Act VI — Our secret garden (permanent interactive ending)

The final act is a living moonlit garden. Our original cherry remains the landmark among smaller trees and soft hills. A wide meadow opens between them with clearings, meandering trails, low flowers, petals, moonlight and moving fireflies. Let it live indefinitely, including when nobody is touching the screen.

Give every selected photograph one persistent location in this world. All 46 flowers coexist. Scatter them in varied natural positions under trees, at roots, along bending paths and across open grass. Keep paths clear. Place flowers on the banks, in the grass and near roots. Keep close flowers easy to distinguish and distant ones as small glimmers. Give the initial view several easy choices. No pages, changing batches, symmetric marching rows, arbitrary groups by year, numbered flowers, scores or collection goals.

Ordinary wildflowers remain small and windblown. Memory flowers stand just a little higher, with translucent blush, ivory or lavender blooms, gently irregular petals, slender stems, soft leaves and warm luminous centers. A few pollen lights hover nearby. Their light responds to distance, focus and touch. Keep touch targets comfortable even when flowers are small. Never hang photos, labels or cards over the blossoms.

Use bounded, fluid travel through a continuous landscape. Drag, scroll, or use the arrow keys to explore. Touch a nearby illuminated flower to open its memory. Distant glimmers guide exploration visually. A tap on nearby meadow sends a small ripple through the patch, lifting petals and making neighboring flowers briefly glow. A tap in the air briefly gathers nearby fireflies or sunlit pollen before they drift apart. The camera stays in place during either response. The garden opens at Night. She can freely change the light to Dawn, Daylight, Sunset or Night without leaving her spot. Avoid forced first-person movement and complex controls. Support keyboard and touch. A discreet way home restores the wide view. Keep Our Memories as direct access to the complete collection. Use the same keepsake viewer with next, previous, swipe, Close, backdrop dismissal and Escape. Keep paging inside the viewer only. Closing a photograph restores the same viewpoint as the light returns to the flower that opened it. Include every featured image and the finale once.

A flower warms as she approaches. Opening a memory lifts two curling trails of light from the flower to trace the photograph’s edges. On her return, a small ripple crosses the grass and nearby flowers answer. Each visited flower keeps a little warmth for the rest of the visit. In quiet intervals a breeze moves through the grove or a shooting star crosses the sky.

- Let passing breezes stir petals and fireflies, with an occasional shooting star overhead.
- Revisit the letter near the original tree via an illuminated envelope or a discreet letter button.
- Optional Replay returns to the opening without reloading; optional audio can be enabled/disabled.

The peaceful finale is a place we can stay and explore for as long as we want. No timer, scoring or mandatory interactions.

## 4. Emotional and visual continuity

Keep one coherent landscape and one hero tree across the acts. Use close-ups, depth, guided camera paths, time-of-day transitions, wind and particle motion to change composition without breaking continuity. If scene detail must be swapped for performance, hide changes naturally through camera framing, soft transitions or passing petals.

One continuous chain links the touch, water, roots, sprout, branches, green canopy, flowers, petal seeds, grove and meadow, featured memories, sunset, fireflies, heart, particle portrait, letter and returning starlight. Every change has a source that can be seen on screen.

Use minimal text and gentle visual affordances. No lengthy instructional overlays. The user should always be able to move forward when ready. A reduced-motion or graphics fallback must preserve the letter and all photographs, with an accessible way to progress.

## 5. Desktop, mobile presentation and sound

Desktop Chrome is the primary high-fidelity visual target: make full use of capable GPUs for lush foliage, rich textures, dense particles, nuanced lighting and shadows, atmospheric effects and cinematic framing. An iPhone 13 in portrait is an important additional viewing option with the same complete story and interactions. Use adaptive graphics quality on mobile where necessary; do not apply mobile performance limits to capable desktops. Every major scene must have its own responsive camera composition ensuring the seed/droplet, main tree, sky heart and memory flowers are visible and reachable. Desktop uses wider framing and richer quality as hardware allows; the art direction and emotional pacing stay consistent at every quality setting. Important captions, messages and controls remain readable independent of the rendering canvas.

Select a suitable instrumental soundtrack as part of implementation if none is supplied. Prefer delicate piano, soft strings or ambient orchestral textures that progress from a quiet opening through a gentle emotional rise into a peaceful ending. Let the user opt into sound via a clear gesture. Use the licensed instrumental score “Reverie” by Scott Buckley with synthesized birdsong, breeze and chimes. Let the mix and chimes follow the visible beats while the music plays continuously through invitations. Duck under the photo viewer and letter, lift into the heart, then settle into the garden. Sound is optional; the story must work beautifully without it. Use supplied or verified redistribution-permitted music and ambient sounds. Keep specific source and license information with the project.

No public sharing or deployment is implied by this document. All photos remain my personal assets.

## 6. Integrated experience and review

Version B carries the approved macro opening and hero tree into the expanded cherry grove, night sky, stardust portrait and persistent memory garden. The six acts run for about 108 seconds of active animation. Dew, featured memories and the letter wait for the viewer. The first firefly waits for a touch or Continue. Every photo is available in Our Memories. The optional music, graphics quality, Replay and Skip to garden controls are available from the experience itself.

The independent studies retain their inspection controls. The gift uses the same garden, plant shapes, lighting, particles and photo assets in a shared scene, and has no timeline tools. See [PROGRESS.md](PROGRESS.md) for local playback, editable content and device verification.
