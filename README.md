# Little Projects

A collection of small creative projects.

| Project | Description |
| --- | --- |
| [A little Christmas](./christmas-tree/) | An interactive particle tree with snowfall, wrapped gifts, and photo memories. |

## Preview locally

Run `python3 -m http.server 8765 --bind 127.0.0.1` from the repository root and open [the collection](http://127.0.0.1:8765/).

Give each new project its own folder with an `index.html`. Keep its asset URLs relative, then copy a project card in the root `index.html` and update its title, link, thumbnail, tags, and `<time datetime="YYYY-MM-DD">` creation date. The archive sorts newest first and builds its year and tag filters from those cards. GitHub Pages can publish the repository root directly with no build command.
