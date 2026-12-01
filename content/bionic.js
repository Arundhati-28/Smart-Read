const BIONIC_CLASS = "smartread-bionic-word";
const BIONIC_STYLE_ID = "smartread-bionic-style";

let bionicEnabled = false;
let bionicObserver = null;
let processing = false;
let observerTimer = null;

const EXCLUDED_TAGS = new Set([
  "SCRIPT",
  "STYLE",
  "NOSCRIPT",
  "TEXTAREA",
  "INPUT",
  "SELECT",
  "OPTION",
  "BUTTON",
  "PRE",
  "CODE",
  "SVG",
  "MATH"
]);

function shouldSkip(element) {
  if (!element) {
    return true;
  }

  if (EXCLUDED_TAGS.has(element.tagName)) {
    return true;
  }

  if (
    element.closest(
      `.${BIONIC_CLASS}`
    )
  ) {
    return true;
  }

  if (
    element.closest(
      "[contenteditable='true']"
    )
  ) {
    return true;
  }

  return false;
}

function getPrefixLength(word) {
  if (word.length <= 2) {
    return 1;
  }

  if (word.length <= 4) {
    return 2;
  }

  if (word.length <= 7) {
    return Math.ceil(word.length * 0.5);
  }

  return Math.ceil(word.length * 0.45);
}

function processTextNode(textNode) {
  if (!textNode || !textNode.parentElement) {
    return false;
  }

  const parent = textNode.parentElement;

  if (shouldSkip(parent)) {
    return false;
  }

  const text = textNode.nodeValue;

  if (!text || !text.trim()) {
    return false;
  }

  const parts = text.split(/(\s+)/);

  const fragment =
    document.createDocumentFragment();

  let changed = false;

  for (const part of parts) {

    // Preserve whitespace exactly.
    if (/^\s+$/.test(part)) {
      fragment.appendChild(
        document.createTextNode(part)
      );
      continue;
    }

    const match = part.match(
      /^([^A-Za-zÀ-ÖØ-öø-ÿ'-]*)([A-Za-zÀ-ÖØ-öø-ÿ'-]+)([^A-Za-zÀ-ÖØ-öø-ÿ'-]*)$/
    );

    if (!match) {
      fragment.appendChild(
        document.createTextNode(part)
      );
      continue;
    }

    const [
      ,
      before,
      word,
      after
    ] = match;

    // Leave very short words untouched.
    if (word.length < 3) {
      fragment.appendChild(
        document.createTextNode(part)
      );
      continue;
    }

    const prefixLength =
      getPrefixLength(word);

    const strong =
      document.createElement("strong");

    strong.className =
      BIONIC_CLASS;

    strong.textContent =
      before +
      word.slice(0, prefixLength);

    fragment.appendChild(strong);

    fragment.appendChild(
      document.createTextNode(
        word.slice(prefixLength) +
        after
      )
    );

    changed = true;
  }

  if (!changed) {
    return false;
  }

  textNode.replaceWith(fragment);

  return true;
}

function processRoot(root) {
  if (
    !root ||
    !bionicEnabled ||
    processing
  ) {
    return;
  }

  processing = true;

  try {

    // If the root itself is a text node.
    if (
      root.nodeType ===
      Node.TEXT_NODE
    ) {
      processTextNode(root);
      return;
    }

    if (
      root.nodeType !==
      Node.ELEMENT_NODE
    ) {
      return;
    }

    if (shouldSkip(root)) {
      return;
    }

    const walker =
      document.createTreeWalker(
        root,
        NodeFilter.SHOW_TEXT
      );

    const nodes = [];

    let node;

    while (
      (node = walker.nextNode())
    ) {

      if (
        node.parentElement &&
        !shouldSkip(node.parentElement)
      ) {
        nodes.push(node);
      }
    }

    for (const textNode of nodes) {
      processTextNode(textNode);
    }

  } finally {
    processing = false;
  }
}

function processPage() {
  if (
    !bionicEnabled ||
    !document.body ||
    processing
  ) {
    return;
  }

  processRoot(document.body);
}

function addBionicStyle() {
  let style =
    document.getElementById(
      BIONIC_STYLE_ID
    );

  if (!style) {
    style =
      document.createElement("style");

    style.id =
      BIONIC_STYLE_ID;

    style.textContent = `
      strong.${BIONIC_CLASS} {
        font-weight: 900 !important;
        -webkit-text-stroke: 0.5px currentColor !important;
      }
    `;

    (
      document.head ||
      document.documentElement
    ).appendChild(style);
  }
}

function removeBionicStyle() {
  const style =
    document.getElementById(
      BIONIC_STYLE_ID
    );

  if (style) {
    style.remove();
  }
}

function removeAllBionicWords() {
  const words =
    document.querySelectorAll(
      `strong.${BIONIC_CLASS}`
    );

  for (const word of words) {
    const text =
      document.createTextNode(
        word.textContent
      );

    word.replaceWith(text);
  }

  // Merge adjacent text nodes so that the original page structure becomes cleaner.
  if (document.body) {
    document.body.normalize();
  }
}

function enableBionicReading() {
  if (bionicEnabled) {
    return;
  }

  bionicEnabled = true;

  addBionicStyle();

  processPage();

  startObserver();
}

function disableBionicReading() {
  bionicEnabled = false;

  stopObserver();

  if (observerTimer) {
    clearTimeout(observerTimer);
    observerTimer = null;
  }

  // Restore all Bionic text first.
  removeAllBionicWords();

  removeBionicStyle();
}

function scheduleProcessing() {
  if (
    !bionicEnabled ||
    processing
  ) {
    return;
  }

  if (observerTimer) {
    clearTimeout(observerTimer);
  }

  observerTimer =
    setTimeout(() => {

      observerTimer = null;

      if (bionicEnabled) {
        processPage();
      }

    }, 150);
}

function startObserver() {
  if (
    bionicObserver ||
    !document.body
  ) {
    return;
  }

  bionicObserver =
    new MutationObserver(
      (mutations) => {

        if (
          !bionicEnabled ||
          processing
        ) {
          return;
        }

        let relevantChange = false;

        for (const mutation of mutations) {

          for (
            const node
            of mutation.addedNodes
          ) {

            if (
              node.nodeType ===
              Node.TEXT_NODE
            ) {
              relevantChange = true;
              break;
            }

            if (
              node.nodeType ===
              Node.ELEMENT_NODE
            ) {

              // Ignore our own Bionic elements.
              if (
                node.classList &&
                node.classList.contains(
                  BIONIC_CLASS
                )
              ) {
                continue;
              }

              relevantChange = true;
              break;
            }
          }

          if (relevantChange) {
            break;
          }
        }

        if (relevantChange) {
          scheduleProcessing();
        }
      }
    );

  bionicObserver.observe(
    document.body,
    {
      childList: true,
      subtree: true
    }
  );
}

function stopObserver() {
  if (!bionicObserver) {
    return;
  }

  bionicObserver.disconnect();

  bionicObserver = null;
}

function setBionicReading(enabled) {
  if (Boolean(enabled)) {
    enableBionicReading();
  } else {
    disableBionicReading();
  }
}