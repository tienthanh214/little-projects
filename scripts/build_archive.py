"""Discover project cards and write the static archive's project list."""

import argparse
from datetime import date
import json
from pathlib import Path
import tempfile
from urllib.parse import quote


def load_project(config):
    metadata = json.loads(config.read_text(encoding="utf-8"))
    if not isinstance(metadata, dict):
        raise ValueError("expected a JSON object")

    def required_text(key):
        value = metadata.get(key)
        if not isinstance(value, str) or not value.strip():
            raise ValueError(f"{key} must be a non-empty string")
        return value.strip()

    project_dir = config.parent
    if not (project_dir / "index.html").is_file():
        raise ValueError("the project folder needs an index.html")

    created = required_text("created")
    if date.fromisoformat(created).isoformat() != created:
        raise ValueError("created must use YYYY-MM-DD")

    tags = metadata.get("tags", [])
    if not isinstance(tags, list) or any(not isinstance(tag, str) or not tag.strip() for tag in tags):
        raise ValueError("tags must be a list of non-empty strings")

    project = {
        "title": required_text("title"),
        "description": required_text("description"),
        "created": created,
        "tags": list(dict.fromkeys(tag.strip() for tag in tags)),
        "href": f"./{quote(project_dir.name, safe='')}/",
    }

    if "cover" in metadata:
        cover = Path(required_text("cover"))
        image = (project_dir / cover).resolve()
        if cover.is_absolute() or not image.is_relative_to(project_dir.resolve()) or not image.is_file():
            raise ValueError("cover must point to an image in the project folder")
        cover_alt = metadata.get("coverAlt", "")
        if not isinstance(cover_alt, str):
            raise ValueError("coverAlt must be a string")
        project["cover"] = project["href"] + quote(image.relative_to(project_dir).as_posix())
        project["coverAlt"] = cover_alt.strip()

    return project


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[1])
    root = parser.parse_args().root.resolve()
    projects = []
    for config in sorted(root.glob("*/project.json")):
        try:
            projects.append(load_project(config))
        except (OSError, ValueError) as error:
            parser.exit(1, f"{config.relative_to(root)}: {error}\n")

    projects.sort(key=lambda project: project["created"], reverse=True)
    with tempfile.NamedTemporaryFile(dir=root, mode="w", encoding="utf-8", delete=False) as output:
        json.dump(projects, output, ensure_ascii=False, indent=2)
        output.write("\n")
    manifest = root / "projects.json"
    Path(output.name).replace(manifest)
    manifest.chmod(0o644)
    print(f"Indexed {len(projects)} project(s) in {manifest}")


if __name__ == "__main__":
    main()
