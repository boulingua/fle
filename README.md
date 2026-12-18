# Français langue étrangère

<img src="brand/icon.png" alt="Français langue étrangère" width="64" align="right">

Open teaching materials by **S. Le Boulanger**, part of
[Boulingua](https://boulingua.github.io/website/).

The [French course catalogue](https://boulingua.github.io/fle/programme/) has **20 courses, 240 units and 240 practice papers**.

| Pathway | Courses | Units |
| --- | ---: | ---: |
| [CEFR A1–C1](https://boulingua.github.io/fle/cecrl/) | 5 | 60 |
| [G+M, grades 5–10](https://boulingua.github.io/fle/filiere-gm/) | 6 | 72 |
| [E, grades 5–13](https://boulingua.github.io/fle/filiere-e/) | 9 | 108 |

Each course has twelve distinct units. The two optional grade 5 introductions lead into the existing grade 6 courses. The standalone CEFR courses and grade 5 units use original reading passages and oral activities with written prompts. Recordings are available where listed.

The [boulinguaLab R package](https://github.com/boulingua/boulinguaLab) provides downloadable course databases and digital worksheets in Shiny. The printed worksheets use [Boulingua illustrations](https://github.com/boulingua/illustrations), credited to S. Le Boulanger under CC BY-SA 4.0.

The site uses Hugo and the shared `kit` module. Units are Markdown leaf bundles
under `content/`; downloadable materials and recordings are committed under
`static/materials/`. There are 720 unit PDF downloads (deck, learner worksheet and teacher worksheet). Compilation and
file counts do not establish educational review or curriculum conformance.

## Build and preview the site

Prerequisites: Hugo **extended 0.159.2**, Go **1.26.1**, Python **3.12** and Node
**22**. Keep the matching `kit`, `curriculum` and `.github` checkouts beside this
repository. Use the revisions listed in `release-pins.json`.

From this repository:

```sh
python3.12 -m venv .venv
. .venv/bin/activate
pip install -r ../kit/requirements.txt
npm ci --prefix ../kit
go work init ../kit
export HUGO_MODULE_WORKSPACE="$PWD/go.work"
python ../kit/bin/kit build . --base-url https://boulingua.github.io/fle/
python scripts/validate_network_data.py
mkdir -p build/preview
ln -s "$PWD/public" build/preview/fle
python -m http.server 1317 --bind 127.0.0.1 --directory build/preview
```

Open `http://127.0.0.1:1317/fle/`. For an interactive preview, use `hugo server --bind 127.0.0.1` after the build
and open the address Hugo prints. The production-style build includes the
Pagefind search index and material-discovery data. A plain root HTTP server
needs the `/fle/` URL prefix; see kit's preview instructions for that layout.

Run the release checks with the same checkouts:

```sh
npm exec --prefix ../kit -- playwright install chromium
python ../kit/bin/kit check . --ci \
  --owner-root curriculum=../curriculum --owner-root .github=../.github
```

On Linux, use `playwright install --with-deps chromium` to install required
browser libraries. The catalogue check compares all 240 unit links with the
rendered material network and verifies one separate practice paper per unit.

## Use and maintain

Browse units from the course menu. Search finds indexed teaching pages; the
materials page supports filtering and direct PDF downloads. The network view is
optional. Text remains available when a recording is absent.

Edit the source bundle, then rebuild and review the rendered unit. Generate new
PDFs or audio deliberately with kit, review their contents, and commit source,
manifest and artifacts together. CI verifies committed materials; it does not
silently regenerate them. Preserve all published URLs and counting-mark locks.

The curriculum manifest is `curriculum.yml`. Descriptor mappings remain
proposed until reviewed. [REFINEMENT.md](REFINEMENT.md) records current findings,
verification and remaining release work. Older roadmap/handover documents are
historical evidence where they disagree with this build path.

## Licence and citation

Original teaching content by **S. Le Boulanger** is licensed under **CC BY-SA 4.0**. The code uses the **MIT** licence. See the licence files and `NOTICE.md` for third-party terms.

Le Boulanger, S. (2026). *Français langue étrangère*. Boulingua.
<https://boulingua.github.io/fle/>
