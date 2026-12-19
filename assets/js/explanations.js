// Explanatory text only. Each site serves its own dictionaries and keeps
// the lesson markup, answer logic, links and form values intact.
(() => {
  "use strict";
  const config = {"source": "fr", "course": "fr", "version": "ea3b642342", "reference": true, "mixed": false};
  const root = new URL("../", document.currentScript.src);
  const preference = "boulingua.explanations.v1";
  const label = {
    en: ["English", "Explanations"], de: ["Deutsch", "Erläuterungen"],
    fr: ["Français", "Explications"], es: ["Español", "Explicaciones"],
    nb: ["Norsk", "Forklaringer"], nl: ["Nederlands", "Uitleg"],
    it: ["Italiano", "Spiegazioni"], pt: ["Português", "Explicações"],
    pl: ["Polski", "Objaśnienia"], tr: ["Türkçe", "Açıklamalar"],
    la: ["Latina", "Explicationes"], el: ["Ελληνικά", "Επεξηγήσεις"],
    uk: ["Українська", "Пояснення"], ru: ["Русский", "Пояснения"],
    zh: ["中文", "讲解语言"], ja: ["日本語", "解説の言語"],
    ar: ["العربية", "لغة الشرح"], fa: ["فارسی", "زبان توضیحات"]
  };
  const choices = ["en", "de", "fr"];
  if (config.course && !choices.includes(config.course)) choices.push(config.course);
  const main = document.querySelector("main");
  if (!main || document.querySelector(".explain-bar")) return;

  const bar = document.createElement("div");
  bar.className = "explain-bar";
  bar.translate = false;
  bar.dir = "ltr";
  bar.setAttribute("data-pagefind-ignore", "all");
  bar.innerHTML = '<div class="explain-row container">' +
    '<label for="explain-range"></label><div class="explain-choices">' +
    '<div class="explain-labels"></div><input id="explain-range" type="range" min="0" step="1">' +
    '</div><div class="explain-info"><button type="button" aria-expanded="false" aria-controls="explain-note">i</button>' +
    '<div id="explain-note" hidden><span></span><a href="https://boulingua.github.io/website/#course-finder"></a></div></div></div><div role="status"></div>';
  const slider = bar.querySelector("input");
  const caption = bar.querySelector("label");
  const labels = bar.querySelector(".explain-labels");
  const help = bar.querySelector(".explain-info button");
  const note = bar.querySelector("#explain-note");
  const status = bar.querySelector("[role=status]");
  slider.max = String(choices.length - 1);
  bar.style.setProperty("--choices", choices.length);
  main.before(bar);
  const buttons = choices.map((lang, i) => {
    const button = document.createElement("button");
    button.type = "button";
    button.lang = lang;
    button.dir = "auto";
    button.textContent = label[lang][0];
    button.addEventListener("click", () => choose(i, true));
    labels.append(button);
    return button;
  });
  function closeNote() {
    note.hidden = true;
    help.setAttribute("aria-expanded", "false");
  }
  help.addEventListener("click", () => {
    note.hidden = !note.hidden;
    help.setAttribute("aria-expanded", String(!note.hidden));
  });
  document.addEventListener("click", event => {
    if (!event.target.closest(".explain-info")) closeNote();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !note.hidden) { closeNote(); help.focus(); }
  });

  // Keep the source on the node itself in a weak map. A language change
  // always starts with this text, including after a widget redraws.
  const source = new WeakMap();
  const skip = "script,style,pre,code,kbd,textarea,svg,math,noscript,audio,video,blockquote,.tl," +
    ".pair-text,.worldmap-tip,[translate=no],[contenteditable=true]," +
    "option:not([value]),.heading-link,mark,canvas,.pagefind-ui__result-excerpt,.pf-result-excerpt,.character-matches li p";
  const legal = /\/(?:impressum|datenschutz|haftungsausschluss|legal|privacy|disclaimer)(?:\/|$)/.test(location.pathname);
  const originalPractice = "article .dialogue,article .transcript,article .audio-transcript," +
    "article .table-scroll td,article em,article q,article [data-role=key] li,article .callout-collapsible li";
  const protectedText = skip + (config.reference ? "," + originalPractice : "") + (legal ? ",main" : "");
  if (config.reference) {
    document.querySelectorAll("article blockquote, article .transcript, article .dialogue").forEach(el => {
      if (!el.lang) el.lang = config.course;
    });
  }
  bar.addEventListener("focusout", event => {
    if (event.relatedTarget && !bar.contains(event.relatedTarget)) closeNote();
  });
  const attributes = ["aria-label", "placeholder", "title", "label"];
  const normalize = s => s.replace(/\s+/gu, " ").trim();
  let active = config.source;
  let dictionary = null;
  let serial = 0;
  let observer;
  const pending = new Map();
  // The index uses the source language. Keep its dynamic controls in the
  // selected explanation language and distinguish the two search methods.
  const searchPage = document.querySelector("pagefind-input");
  const searchLabels = {
    en: ["Search", "Results appear as you type", "Clear", "Full-text matches"],
    de: ["Suche", "Ergebnisse erscheinen während der Eingabe", "Löschen", "Volltexttreffer"],
    fr: ["Rechercher", "Les résultats apparaissent pendant la saisie", "Effacer", "Résultats en texte intégral"]
  };
  function searchLabel(node, key, token) {
    if (!searchPage) return;
    const el = key ? node : node.parentElement;
    const words = searchLabels[active];
    if (el.closest("pagefind-input")) {
      if (el.matches(".pf-input-clear")) return words[2];
      if (el.matches("span[data-pf-sr-hidden]")) return words[1];
      if (key === "placeholder" || key === "aria-label" || el.matches("label")) return words[0];
    }
    if (el.matches(".pf-results") && key === "aria-label") return words[3];
    if (el.matches(".pf-summary")) {
      const match = /^(\d+) (?:résultats?|Ergebnis(?:se)?|results?)\b/iu.exec(token);
      if (match) return words[3] + " · " + match[1];
      if (/^(?:Keine Ergebnisse für|Pas de résultat pour|No results for) /iu.test(token))
        return words[3] + " · 0";
    }
  }
  function replace(node, key) {
    const text = key ? node.getAttribute(key) : node.data;
    if (!text || !text.trim()) return;
    let record = source.get(node);
    if (!record) { record = new Map(); source.set(node, record); }
    let item = record.get(key);
    if (!item || item.shown !== text) {
      item = {original:text, shown:text};
      record.set(key, item);
    }
    const token = normalize(item.original);
    const value = searchLabel(node, key, token) ??
      (dictionary && Object.hasOwn(dictionary, token) ? dictionary[token] : null);
    // Lettered fragments are the text to be reassembled.
    const marker = !key && node.previousSibling;
    if (marker && marker.nodeName === "STRONG" && /^[A-Z]\.$/.test(marker.textContent)) return;
    const result = value ? item.original.replace(/\S(?:[\s\S]*\S)?/u, () => value) : item.original;
    if (result !== text) {
      if (key) node.setAttribute(key, result);
      else node.data = result;
      item.shown = result;
    }
  }
  function apply(node) {
    const text = node.nodeType === Node.TEXT_NODE;
    if (!text && node.nodeType !== Node.ELEMENT_NODE) return;
    const el = text ? node.parentElement : node;
    if (!el || el.closest(protectedText)) return;
    if (text) replace(node, "");
    else for (const attr of attributes) if (el.hasAttribute(attr)) replace(el, attr);
  }
  function walk(node) {
    apply(node);
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    while (walker.nextNode()) apply(walker.currentNode);
  }
  function observe() {
    observer.observe(document.body, {subtree:true, childList:true, characterData:true,
      attributes:true, attributeFilter:attributes});
  }
  observer = new MutationObserver(changes => {
    if (!dictionary && !searchPage) return;
    observer.disconnect();
    for (const change of changes) {
      if (change.type === "childList") {
        for (const child of change.addedNodes) if (child.isConnected) walk(child);
      } else apply(change.target);
    }
    observe();
  });
  // No third-party requests. A missing file leaves the original accessible.
  function read(lang) {
    if (lang === config.source && !config.mixed) return Promise.resolve(null);
    if (!pending.has(lang)) {
      const file = new URL("explanations/" + lang + "." + config.version + ".json", root);
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);
      pending.set(lang, fetch(file, {credentials:"omit", mode:"same-origin", signal:controller.signal})
        .then(response => {
          if (!response.ok) throw new Error("Missing dictionary");
          return response.json();
        }).then(data => {
          if (data.language !== lang || !data.entries || Array.isArray(data.entries) ||
              typeof data.entries !== "object" || Object.keys(data.entries).length === 0 ||
              Object.values(data.entries).some(v => typeof v !== "string" || !v.trim())) {
            throw new Error("Invalid explanation catalogue");
          }
          return data.entries;
        }).finally(() => clearTimeout(timer)));
    }
    return pending.get(lang);
  }
  function display(lang) {
    bar.lang = lang;
    caption.textContent = label[lang][1];
    caption.dir = "auto";
    slider.value = String(choices.indexOf(lang));
    slider.setAttribute("aria-valuetext", label[lang][0]);
    buttons.forEach((b, i) => b.setAttribute("aria-pressed", String(choices[i] === lang)));
    const language = ["de","fr"].includes(lang) ? lang : "en";
    help.lang = language;
    help.setAttribute("aria-label", {
      en: "How the explanation languages work", de: "Hilfe zur Sprache der Erläuterungen",
      fr: "Aide sur la langue des explications"
    }[language]);
    note.lang = language;
    note.querySelector("a").textContent = {
      en: "Find a lesson in any course", de: "Einheit in allen Kursen finden", fr: "Trouver une leçon dans tous les cours"
    }[language];
    note.querySelector("span").textContent = {
      en: "Change the language of instructions and explanations. Some translations are provisional. Reading passages and downloads keep their original language. The original page language is ",
      de: "Wechselt die Sprache der Anleitungen und Erklärungen. Einige Übersetzungen sind vorläufig. Lesetexte und Downloads bleiben im Original. Ursprüngliche Seitensprache ist ",
      fr: "Changez la langue des consignes et des explications. Certaines traductions sont provisoires. Les textes à lire et les fichiers restent dans leur langue d’origine. Langue de départ : "
    }[language] + label[config.source][0] + ".";
  }
  async function choose(index, remember) {
    const lang = choices[index] || "en";
    const current = ++serial;
    display(lang);
    status.textContent = "";
    bar.setAttribute("aria-busy", "true");
    let entries;
    try {
      entries = await read(lang);
    } catch {
      pending.delete(lang);
      if (current !== serial) return;
      display(active);
      bar.removeAttribute("aria-busy");
      const errorLanguage = ["de","fr"].includes(active) ? active : "en";
      status.lang = errorLanguage;
      const name = label[lang][0];
      status.textContent = {
        en: "Could not load " + name + ". Please try again.",
        de: name + " konnte nicht geladen werden. Bitte erneut versuchen.",
        fr: "Chargement impossible (" + name + "). Réessayez."
      }[errorLanguage];
      return;
    }
    if (current !== serial) return;
    observer.disconnect();
    dictionary = entries;
    active = lang;
    walk(document.body);
    document.documentElement.lang = lang;
    if (config.reference) {
      // Retain the pronunciation language of protected examples after a switch.
      document.querySelectorAll("article q,article em,article [data-role=key] li,article .table-scroll td").forEach(el => {
        if (!el.closest("[lang]:not(html)")) el.lang = config.course;
      });
    }
    if (legal) main.lang = "de";
    const pair = document.querySelector("#partner");
    if (pair) pair.lang = lang;
    document.documentElement.dataset.explanations = lang;
    bar.removeAttribute("aria-busy");
    observe();
    document.dispatchEvent(new CustomEvent("boulingua:language", {detail:lang}));
    if (remember) {
      try { localStorage.setItem(preference, index === 3 ? "course" : lang); } catch {}
    }
  }
  function saved() {
    let code;
    try { code = localStorage.getItem(preference); } catch {}
    if (code === "course") code = config.course || "en";
    return Math.max(0, choices.indexOf(code));
  }
  slider.addEventListener("input", () => choose(slider.valueAsNumber, true));
  window.addEventListener("storage", event => {
    if (event.key === preference || event.key === null) choose(saved(), false);
  });
  window.addEventListener("pageshow", event => {
    if (event.persisted) choose(saved(), false);
  });
  choose(saved(), false);
})();
