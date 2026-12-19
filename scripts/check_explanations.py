"""Check the self-hosted explanation catalogues. Run with --refresh after edits."""
import argparse
import hashlib
import json
from pathlib import Path
import re

root = Path(__file__).resolve().parents[1]
script = root / "assets/js/explanations.js"
folders = root / "static/explanations"
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--refresh", action="store_true", help="Update the cache version")
args = parser.parse_args()
source = script.read_text(encoding="utf-8")
config = json.loads(re.search(r"const config = (\{.*?\});", source)[1])
expected = {"en", "de", "fr", config["course"]} - {""}
if not config["mixed"]:
    expected.remove(config["source"])
catalogues = {}
files = {}
for lang in sorted(expected):
    file = folders / f"{lang}.{config['version']}.json"
    data = json.loads(file.read_text(encoding="utf-8"))
    if data["language"] != lang or not isinstance(data["entries"], dict) or not data["entries"]:
        raise ValueError(f"{file.name} has an unexpected language or format")
    for key, text in data["entries"].items():
        if not isinstance(text, str) or not text.strip() or not key or " ".join(key.split()) != key:
            raise ValueError(f"{file.name} contains an invalid entry for {key!r}")
    files[lang] = file
    catalogues[lang] = data["entries"]
    print(lang, len(catalogues[lang]))
serialized = json.dumps(catalogues, sort_keys=True, ensure_ascii=False).encode()
version = hashlib.sha256(serialized).hexdigest()[:10]
if version != config["version"]:
    if not args.refresh:
        raise SystemExit("Catalogue changed. Review edits and run again with --refresh.")
    targets = {lang: folders / f"{lang}.{version}.json" for lang in files}
    if any(path.exists() for path in targets.values()):
        raise FileExistsError("Target catalogue version already exists")
    for lang, file in files.items():
        file.rename(targets[lang])
    script.write_text(source.replace(config["version"], version, 1), encoding="utf-8")
print("Version", version)
