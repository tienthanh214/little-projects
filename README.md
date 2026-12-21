# Fun Corner

Small apps, creative experiments, and keepsakes.

## Add a project

Create a folder at the repository root with an `index.html` and a `project.json`. Keep the page's asset URLs relative. For example:

```json
{
  "title": "My new project",
  "description": "A short description for the archive card.",
  "created": "2026-12-21",
  "tags": ["Creative coding", "Interactive"],
  "cover": "images/preview.jpg",
  "coverAlt": "A description of the preview image"
}
```

Put the cover image in the project folder. `tags`, `cover`, and `coverAlt` are optional. The folder name determines its URL. The build discovers the project, sorts by creation date, and updates the Year and Tags filters automatically.

## Preview locally

From the repository root:

```sh
python3 scripts/build_archive.py
python3 -m http.server 8765 --bind 127.0.0.1
```

Open [the archive](http://127.0.0.1:8765/). Run the build again after adding or editing project metadata, then refresh.

## Publish

Set **Settings → Pages → Build and deployment → Source** to **GitHub Actions**. The `Publish Fun Corner` workflow builds the archive from the tracked files on each push to `main`.

## Analytics

The publishing build adds GoatCounter to the archive and every discovered project's entry page. It uses the same dashboard and five-second delay as `mysite`. Dashboard paths start with `/tienthanh214.github.io/little-projects` so they stay distinct from blog pages. Project cards display counts from GoatCounter’s public visitor-counter endpoint. Local previews can read those counts without recording visits.
