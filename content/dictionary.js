const DIFFICULT_WORD_CLASS = "smartread-difficult-word";
const DIFFICULT_STYLE_ID = "smartread-difficult-style";
const DIFFICULT_CARD_ID = "smartread-definition-card";

let difficultWordsEnabled = false;
let difficultObserver = null;
let difficultTimer = null;
let definitionRequest = 0;

const DIFFICULT_EXCLUDED_TAGS = new Set([
  "SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA", "INPUT", "SELECT",
  "OPTION", "BUTTON", "PRE", "CODE", "SVG", "MATH"
]);

function shouldSkipDifficult(element) {
  if (!element || DIFFICULT_EXCLUDED_TAGS.has(element.tagName)) return true;
  if (element.closest(`.${DIFFICULT_WORD_CLASS}`)) return true;
  if (element.closest("[contenteditable='true']")) return true;
  return false;
}

function addDifficultStyle() {
  if (document.getElementById(DIFFICULT_STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = DIFFICULT_STYLE_ID;
  style.textContent = `
    .${DIFFICULT_WORD_CLASS} {
      text-decoration: underline dotted currentColor !important;
      text-decoration-thickness: 2px !important;
      cursor: help !important;
    }
    #${DIFFICULT_CARD_ID} {
      position: fixed !important;
      z-index: 2147483647 !important;
      max-width: 320px !important;
      padding: 12px 14px !important;
      border-radius: 10px !important;
      background: #ffffff !important;
      color: #222222 !important;
      border: 1px solid #cccccc !important;
      box-shadow: 0 6px 24px rgba(0,0,0,.2) !important;
      font: 14px/1.5 Arial, sans-serif !important;
    }
    #${DIFFICULT_CARD_ID} strong { font-weight: 700 !important; }
    #${DIFFICULT_CARD_ID} .smartread-definition-close {
      float: right !important;
      border: 0 !important;
      background: transparent !important;
      cursor: pointer !important;
      font-size: 18px !important;
      line-height: 1 !important;
    }
  `;
  (document.head || document.documentElement).appendChild(style);
}

function closeDefinitionCard() {
  document.getElementById(DIFFICULT_CARD_ID)?.remove();
}

function showDefinitionCard(word, anchor, content) {
  closeDefinitionCard();
  const card = document.createElement("div");
  card.id = DIFFICULT_CARD_ID;
  card.innerHTML = `
    <button class="smartread-definition-close" aria-label="Close">×</button>
    <strong>${escapeHtml(word)}</strong>
    <div style="margin-top:6px">${content}</div>
  `;
  document.documentElement.appendChild(card);
  card.querySelector("button").addEventListener("click", closeDefinitionCard);

  const rect = anchor.getBoundingClientRect();
  const left = Math.min(rect.left, window.innerWidth - 340);
  const top = rect.bottom + 8;
  card.style.left = `${Math.max(8, left)}px`;
  card.style.top = `${Math.min(top, window.innerHeight - card.offsetHeight - 8)}px`;
}

function escapeHtml(value) {
  const div = document.createElement("div");
  div.textContent = value;
  return div.innerHTML;
}

async function lookupDefinition(word, anchor) {
  const requestId = ++definitionRequest;

  showDefinitionCard(
    word,
    anchor,
    "Looking up definition…"
  );

  chrome.runtime.sendMessage(
    {
      type: "SMARTREAD_LOOKUP_DEFINITION",
      word
    },
    (response) => {
      if (requestId !== definitionRequest) return;

      if (chrome.runtime.lastError || !response?.success) {
        showDefinitionCard(
          word,
          anchor,
          "Definition unavailable for this word."
        );
        return;
      }

      const meanings =
        response.data?.[0]?.meanings || [];

      const definitions = meanings
        .flatMap((meaning) =>
          (meaning.definitions || []).map((d) => ({
            partOfSpeech: meaning.partOfSpeech,
            definition: d.definition
          }))
        )
        .slice(0, 3);

      if (!definitions.length) {
        showDefinitionCard(
          word,
          anchor,
          "Definition unavailable for this word."
        );
        return;
      }

      const html = definitions
        .map(
          (item) =>
            `<div style="margin-bottom:6px">
              <em>${escapeHtml(item.partOfSpeech || "")}</em>
              ${escapeHtml(item.definition)}
            </div>`
        )
        .join("");

      showDefinitionCard(word, anchor, html);
      lookupSynonyms(word, anchor);
    }
  );
}

function lookupSynonyms(word, anchor) {
  chrome.runtime.sendMessage(
    {
      type: "SMARTREAD_LOOKUP_SYNONYMS",
      word
    },
    (response) => {
      console.log("Synonym response:", response);

      if (chrome.runtime.lastError || !response?.success) {
        return;
      }

      const synonyms = response.synonyms || [];

      if (!synonyms.length) {
        return;
      }

      const synonymHtml = `
        <div style="margin-top:10px">
          <strong>Synonyms</strong>
          <div style="margin-top:4px">
            ${synonyms
              .map((synonym) => escapeHtml(synonym))
              .join(", ")}
          </div>
        </div>
      `;

      const card = document.getElementById(DIFFICULT_CARD_ID);

      if (card) {
        card.insertAdjacentHTML("beforeend", synonymHtml);
      }
    }
  );
}

function getWordLength(word) {
  return word.replace(/[^A-Za-zÀ-ÖØ-öø-ÿ]/g, "").length;
}

function processDifficultTextNode(textNode) {
  if (!textNode?.parentElement || shouldSkipDifficult(textNode.parentElement)) return false;
  const text = textNode.nodeValue;
  if (!text?.trim()) return false;

  const parts = text.split(/(\s+)/);
  const fragment = document.createDocumentFragment();
  let changed = false;

  for (const part of parts) {
    if (/^\s+$/.test(part)) {
      fragment.appendChild(document.createTextNode(part));
      continue;
    }

    const match = part.match(/^([^A-Za-zÀ-ÖØ-öø-ÿ'-]*)([A-Za-zÀ-ÖØ-öø-ÿ'-]+)([^A-Za-zÀ-ÖØ-öø-ÿ'-]*)$/);
    if (!match) {
      fragment.appendChild(document.createTextNode(part));
      continue;
    }

    const [, before, word, after] = match;
    // MVP difficulty rule: mark longer words. Very common short words stay untouched.
    if (getWordLength(word) < 9) {
      fragment.appendChild(document.createTextNode(part));
      continue;
    }

    const span = document.createElement("span");
    span.className = DIFFICULT_WORD_CLASS;
    span.textContent = word;
    span.dataset.word = word.toLowerCase().replace(/[^a-zà-öø-ÿ'-]/gi, "");
    span.addEventListener("click", (event) => {
      event.stopPropagation();
      lookupDefinition(span.dataset.word, span);
    });

    fragment.appendChild(document.createTextNode(before));
    fragment.appendChild(span);
    fragment.appendChild(document.createTextNode(after));
    changed = true;
  }

  if (!changed) return false;
  textNode.replaceWith(fragment);
  return true;
}

function processDifficultRoot(root) {
  if (!root || !difficultWordsEnabled) return;
  if (root.nodeType === Node.TEXT_NODE) {
    processDifficultTextNode(root);
    return;
  }
  if (root.nodeType !== Node.ELEMENT_NODE || shouldSkipDifficult(root)) return;

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  let node;
  while ((node = walker.nextNode())) {
    if (node.parentElement && !shouldSkipDifficult(node.parentElement)) nodes.push(node);
  }
  for (const textNode of nodes) processDifficultTextNode(textNode);
}

function processDifficultPage() {
  if (difficultWordsEnabled && document.body) processDifficultRoot(document.body);
}

function removeDifficultWords() {
  document.querySelectorAll(`.${DIFFICULT_WORD_CLASS}`).forEach((word) => {
    word.replaceWith(document.createTextNode(word.textContent));
  });
  document.body?.normalize();
  closeDefinitionCard();
}

function scheduleDifficultProcessing() {
  if (!difficultWordsEnabled) return;
  clearTimeout(difficultTimer);
  difficultTimer = setTimeout(() => {
    difficultTimer = null;
    processDifficultPage();
  }, 250);
}

function startDifficultObserver() {
  if (difficultObserver || !document.body) return;
  difficultObserver = new MutationObserver((mutations) => {
    if (!difficultWordsEnabled) return;
    if (mutations.some((mutation) => mutation.addedNodes.length)) scheduleDifficultProcessing();
  });
  difficultObserver.observe(document.body, { childList: true, subtree: true });
}

function stopDifficultObserver() {
  difficultObserver?.disconnect();
  difficultObserver = null;
}

function setDifficultWords(enabled) {
  difficultWordsEnabled = Boolean(enabled);
  if (difficultWordsEnabled) {
    addDifficultStyle();
    processDifficultPage();
    startDifficultObserver();
  } else {
    stopDifficultObserver();
    clearTimeout(difficultTimer);
    difficultTimer = null;
    removeDifficultWords();
    document.getElementById(DIFFICULT_STYLE_ID)?.remove();
  }
}

window.addEventListener("click", (event) => {
  const card = document.getElementById(DIFFICULT_CARD_ID);
  if (card && !card.contains(event.target) && !event.target.closest(`.${DIFFICULT_WORD_CLASS}`)) {
    closeDefinitionCard();
  }
});
