# Explanation languages

On first visit the website uses English. Click a language name, move the slider or use the arrow keys. The language changes in place, keeping answers and open sections. The options include English, German, French and the course language where it adds another choice. The portal uses the three shared languages.

Sites on the same origin share the browser setting `boulingua.explanations.v1`. Its values are `en`, `de`, `fr` and `course`. The fourth option follows the current course. On the portal that preference displays English. Without local storage the choice works for the current page. No translation service receives lesson text or answers.

These are working translations. Text without a matching entry stays as published. Passages marked for study, quotations in blockquotes, legal text and downloaded files keep their source wording. Without JavaScript the authored HTML remains available. A failed language request leaves the last working view in place.

The information button links to the lesson finder for all courses. If a translation file is missing, invalid or takes more than 15 seconds to load, the last available view stays readable. Select the language again to retry.

## Editing and checking

1. Edit the corresponding files in `static/explanations/`. Each entry maps one source text node, with spaces collapsed, to plain text. Match capitalization and punctuation. Check where a reused phrase occurs before revising it. Use `translate="no"` on new passages that students should study in the original.
2. Run `python3 scripts/check_explanations.py --refresh` after editing and include the renamed files and the updated version in `assets/js/explanations.js` in the same commit. Run the command without the flag to check the files.
3. Build the site. In a fresh browser profile, check the English view, use the arrow keys and select each language. Open another page and verify the preference. Check a narrow viewport and dark mode. On a lesson, compare the passage before and after switching and test any answer field.

On the search page, check the clear button, input label and result count after switching languages. Keep the query and original text excerpts intact.
