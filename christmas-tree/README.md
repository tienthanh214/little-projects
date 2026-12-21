# A little Christmas

A static Christmas keepsake with a rotating particle tree, personal photo ornaments, and a Christmas note tucked into the red bow.

## Preview locally

From the repository root, run:

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

Open [the local preview](http://127.0.0.1:8765/christmas-tree/). Python serves the files during development. The published site runs in the browser with no build step or runtime dependencies.

## Make it yours

- Edit `content.js` to change photo order, the Christmas note, and the animation timings. Add optional `caption` and `date` strings to any photo. Each tree placement’s `photo` is its position in the photo list, counting from zero.
- Put new originals in `assets/` and small JPEG copies with matching filenames in `assets/thumbs/`. On macOS, create a pixel thumbnail with `sips -Z 42 assets/new-photo.jpg --out assets/thumbs/new-photo.jpg`.
- Edit the headline and dedication in `index.html`.

## Share one link

The collection's GitHub Pages deployment serves this project under `/christmas-tree/`. It can also be hosted on its own by uploading this folder to a static host. A public deployment makes the included photos available to visitors.
