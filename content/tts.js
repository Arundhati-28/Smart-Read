const TTS_ID = "smartread-tts";

let ttsUtterance = null;
let ttsSpeaking = false;
let ttsPaused = false;
let ttsChunks = [];
let ttsChunkIndex = 0;
let ttsSessionId = 0;

let ttsHighlightContainer = null;
let ttsHighlightText = "";
let ttsHighlightStart = 0;
let ttsHighlightEnd = 0;
let ttsHighlightRange = null;

const TTS_MAX_CHUNK_LENGTH = 1200;
const TTS_HIGHLIGHT_NAME = "smartread-speech";

function cleanText(text) {
  return (text || "")
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function getReadableContainer() {
  const candidates = [
    "article",
    "main",
    "[role='main']"
  ];

  for (const selector of candidates) {
    const element = document.querySelector(selector);

    if (element && cleanText(element.innerText)) {
      return element;
    }
  }

  return document.body;
}

function getReadableText() {
  const container = getReadableContainer();

  if (!container) {
    return "";
  }

  const clone = container.cloneNode(true);

  clone
    .querySelectorAll(
      "script,style,noscript,iframe,canvas,svg,input,textarea,select,option,button,nav,footer,header,[aria-hidden='true']"
    )
    .forEach((element) => element.remove());

  return cleanText(clone.innerText);
}

function getSelectedText() {
  const selection = window.getSelection();

  if (!selection || selection.rangeCount === 0) {
    return "";
  }

  return cleanText(selection.toString());
}

function splitTextIntoChunks(text) {
  const cleaned = cleanText(text);

  if (!cleaned) {
    return [];
  }

  const paragraphs = cleaned
    .split(/\n{2,}/)
    .map((paragraph) => cleanText(paragraph))
    .filter(Boolean);

  const chunks = [];
  let current = "";

  function addPiece(piece) {
    const value = cleanText(piece);

    if (!value) {
      return;
    }

    if (!current) {
      current = value;
      return;
    }

    if ((current + " " + value).length <= TTS_MAX_CHUNK_LENGTH) {
      current += " " + value;
    } else {
      chunks.push(current);
      current = value;
    }
  }

  for (const paragraph of paragraphs) {
    if (paragraph.length <= TTS_MAX_CHUNK_LENGTH) {
      addPiece(paragraph);
      continue;
    }

    const sentences =
      paragraph.match(
        /[^.!?]+[.!?]+(?:\s+|$)|[^.!?]+$/g
      ) || [paragraph];

    for (const sentence of sentences) {
      const cleanSentence = cleanText(sentence);

      if (
        cleanSentence.length <=
        TTS_MAX_CHUNK_LENGTH
      ) {
        addPiece(cleanSentence);
        continue;
      }

      const words = cleanSentence.split(/\s+/);
      let wordChunk = "";

      for (const word of words) {
        if (!wordChunk) {
          wordChunk = word;
        } else if (
          (wordChunk + " " + word).length <=
          TTS_MAX_CHUNK_LENGTH
        ) {
          wordChunk += " " + word;
        } else {
          addPiece(wordChunk);
          wordChunk = word;
        }
      }

      addPiece(wordChunk);
    }
  }

  if (current) {
    chunks.push(current);
  }

  return chunks;
}

function getSpeechVoice(voiceId = "") {
  if (
    !voiceId ||
    !("speechSynthesis" in window)
  ) {
    return null;
  }

  const voices =
    window.speechSynthesis.getVoices();

  if (!voices.length) {
    return null;
  }

  let voice = voices.find(
    (item) =>
      item.voiceURI === voiceId
  );

  if (voice) {
    return voice;
  }

  voice = voices.find(
    (item) =>
      item.name === voiceId
  );

  if (voice) {
    return voice;
  }

  const match =
    voiceId.match(
      /^(.*)\s+\(([^)]+)\)$/
    );

  if (match) {
    const name = match[1];
    const lang = match[2];

    voice = voices.find(
      (item) =>
        item.name === name &&
        item.lang === lang
    );

    if (voice) {
      return voice;
    }
  }

  return null;
}

const TTS_HIGHLIGHT_CLASS = "smartread-speech-highlight";
let ttsActiveHighlight = null;

function ensureSpeechHighlightStyle() {
  const STYLE_ID = "smartread-speech-highlight-style";

  if (document.getElementById(STYLE_ID)) {
    return;
  }

  const style = document.createElement("style");
  style.id = STYLE_ID;

  style.textContent = `
    .${TTS_HIGHLIGHT_CLASS} {
      background: #ffe66d !important;
      color: inherit !important;
      border-radius: 2px !important;
      box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.08) !important;
    }
  `;

  (document.head || document.documentElement).appendChild(style);
}

function clearSpeechHighlight() {
  if (!ttsActiveHighlight) {
    return;
  }

  const highlight = ttsActiveHighlight;

  if (highlight.parentNode) {
    const parent = highlight.parentNode;

    while (highlight.firstChild) {
      parent.insertBefore(
        highlight.firstChild,
        highlight
      );
    }

    parent.removeChild(highlight);
    parent.normalize();
  }

  ttsActiveHighlight = null;
}

function shouldSkipHighlightNode(node) {
  const element = node.parentElement;

  if (!element) {
    return true;
  }

  return Boolean(
    element.closest(
      "script,style,noscript,iframe,canvas,svg,input,textarea,select,option,button,nav,footer,header,[aria-hidden='true']"
    )
  );
}

function normalizeTextWithOffsets(rawText) {
  const text = rawText || "";
  let normalized = "";
  const offsets = [];
  let inWhitespace = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    const isWhitespace = /[\s\u00a0]/.test(char);

    if (isWhitespace) {
      if (!inWhitespace) {
        normalized += " ";
        offsets.push(i);
        inWhitespace = true;
      }
    } else {
      normalized += char;
      offsets.push(i);
      inWhitespace = false;
    }
  }

  return {
    text: normalized,
    offsets
  };
}

function buildTextMap(container) {
  const walker = document.createTreeWalker(
    container,
    NodeFilter.SHOW_TEXT
  );

  const entries = [];
  let normalized = "";
  let node;

  while ((node = walker.nextNode())) {
    if (shouldSkipHighlightNode(node)) {
      continue;
    }

    const raw = node.nodeValue || "";

    if (!raw || !raw.trim()) {
      continue;
    }

    const normalizedNode =
      normalizeTextWithOffsets(raw);

    const nodeText =
      normalizedNode.text.trim();

    if (!nodeText) {
      continue;
    }

    const leadingWhitespace =
      normalizedNode.text.search(/\S/);

    const nodeOffsets =
      normalizedNode.offsets.slice(
        leadingWhitespace,
        leadingWhitespace + nodeText.length
      );

    if (normalized.length) {
      normalized += " ";
    }

    const start = normalized.length;

    normalized += nodeText;

    entries.push({
      node,
      start,
      end: normalized.length,
      offsets: nodeOffsets
    });
  }

  return {
    text: normalized,
    entries
  };
}

function normalizedIndexToDomPosition(
  map,
  index
) {
  const safeIndex = Math.max(
    0,
    Math.min(index, map.text.length)
  );

  for (let i = 0; i < map.entries.length; i += 1) {
    const entry = map.entries[i];

    if (
      safeIndex >= entry.start &&
      safeIndex < entry.end
    ) {
      const localIndex =
        safeIndex - entry.start;

      return {
        node: entry.node,
        offset:
          entry.offsets[localIndex]
      };
    }

    if (safeIndex === entry.end) {
      const next = map.entries[i + 1];

      if (next) {
        return {
          node: next.node,
          offset: next.offsets[0]
        };
      }

      return {
        node: entry.node,
        offset: entry.node.nodeValue.length
      };
    }
  }

  const last =
    map.entries[map.entries.length - 1];

  if (!last) {
    return null;
  }

  return {
    node: last.node,
    offset: last.node.nodeValue.length
  };
}

function createRangeFromNormalizedPositions(
  map,
  start,
  end
) {
  const startPosition =
    normalizedIndexToDomPosition(
      map,
      start
    );

  const endPosition =
    normalizedIndexToDomPosition(
      map,
      end
    );

  if (!startPosition || !endPosition) {
    return null;
  }

  const range = document.createRange();

  try {
    range.setStart(
      startPosition.node,
      startPosition.offset
    );

    range.setEnd(
      endPosition.node,
      endPosition.offset
    );
  } catch (error) {
    return null;
  }

  return range;
}

function findChunkStart(fullText, chunk) {
  return fullText.indexOf(
    cleanText(chunk)
  );
}

function getCurrentWordRange(
  container,
  chunk,
  charIndex
) {
  const map = buildTextMap(container);

  if (!map.text || !chunk) {
    return null;
  }

  const normalizedChunkData =
    normalizeTextWithOffsets(chunk);

  const normalizedChunk =
    normalizedChunkData.text.trim();

  const leading =
    normalizedChunkData.text.search(/\S/);

  if (!normalizedChunk || leading < 0) {
    return null;
  }

  const chunkStart =
    findChunkStart(
      map.text,
      normalizedChunk
    );

  if (chunkStart === -1) {
    return null;
  }

  const rawIndex = Math.max(
    0,
    Math.min(
      Number(charIndex) || 0,
      chunk.length
    )
  );

  let normalizedIndex = 0;

  for (
    let i = 0;
    i < normalizedChunkData.offsets.length;
    i += 1
  ) {
    if (
      normalizedChunkData.offsets[i] >=
      rawIndex
    ) {
      normalizedIndex = i;
      break;
    }

    normalizedIndex = i + 1;
  }

  normalizedIndex = Math.max(
    0,
    Math.min(
      normalizedIndex - leading,
      normalizedChunk.length
    )
  );

  if (
    normalizedIndex >=
    normalizedChunk.length
  ) {
    return null;
  }

  let wordStart = normalizedIndex;

  while (
    wordStart > 0 &&
    !/\s/.test(
      normalizedChunk[wordStart - 1]
    )
  ) {
    wordStart -= 1;
  }

  let wordEnd = normalizedIndex;

  while (
    wordEnd <
      normalizedChunk.length &&
    !/\s/.test(
      normalizedChunk[wordEnd]
    )
  ) {
    wordEnd += 1;
  }

  if (wordEnd <= wordStart) {
    return null;
  }

  return createRangeFromNormalizedPositions(
    map,
    chunkStart + wordStart,
    chunkStart + wordEnd
  );
}

function applySpeechHighlight(
  container,
  chunk,
  charIndex
) {
  ensureSpeechHighlightStyle();

  clearSpeechHighlight();

  const range =
    getCurrentWordRange(
      container,
      chunk,
      charIndex
    );

  if (!range || range.collapsed) {
    return;
  }

  const span =
    document.createElement("span");

  span.className =
    TTS_HIGHLIGHT_CLASS;

  try {
    const contents =
      range.extractContents();

    span.appendChild(contents);
    range.insertNode(span);

    ttsActiveHighlight = span;

    const rect =
      span.getBoundingClientRect();

    if (
      rect.top < 0 ||
      rect.bottom >
        window.innerHeight
    ) {
      span.scrollIntoView({
        block: "nearest",
        inline: "nearest"
      });
    }
  } catch (error) {
    
    ttsActiveHighlight = null;
  }
}

function prepareSpeechHighlight(container) {
  ensureSpeechHighlightStyle();

  clearSpeechHighlight();

  return container;
}

function speakCurrentChunk(
  sessionId,
  speechRate = 1,
  speechVoice = ""
) {
  if (sessionId !== ttsSessionId) {
    return;
  }

  if (ttsChunkIndex >= ttsChunks.length) {
    ttsSpeaking = false;
    ttsPaused = false;
    ttsUtterance = null;

    clearSpeechHighlight();

    return;
  }

  const chunk =
    ttsChunks[ttsChunkIndex];

  const utterance =
    new SpeechSynthesisUtterance(
      chunk
    );

  ttsUtterance =
    utterance;

  utterance.rate =
    Math.min(
      2,
      Math.max(
        0.5,
        Number(speechRate) || 1
      )
    );

  utterance.pitch = 1;
  utterance.volume = 1;

  const selectedVoice =
    getSpeechVoice(
      speechVoice
    );

  if (selectedVoice) {
    utterance.voice =
      selectedVoice;
  } else if (speechVoice) {
    showTTSWarning(
      "Selected voice is currently unavailable. Using the default voice."
    );
  }

  const container =
    ttsHighlightContainer ||
    getReadableContainer();

  prepareSpeechHighlight(container);

  utterance.onboundary =
    (event) => {
      if (
        sessionId !== ttsSessionId
      ) {
        return;
      }

      if (
        event.name !== "word"
      ) {
        return;
      }

      applySpeechHighlight(
        container,
        chunk,
        event.charIndex
      );
    };

  utterance.onstart = () => {
    if (
      sessionId !== ttsSessionId
    ) {
      return;
    }

    ttsSpeaking = true;
    ttsPaused = false;
  };

  utterance.onpause = () => {
    if (
      sessionId === ttsSessionId
    ) {
      ttsPaused = true;
    }
  };

  utterance.onresume = () => {
    if (
      sessionId === ttsSessionId
    ) {
      ttsPaused = false;
    }
  };

  utterance.onend = () => {
    if (
      sessionId !== ttsSessionId
    ) {
      return;
    }

    ttsChunkIndex += 1;

    clearSpeechHighlight();

    speakCurrentChunk(
      sessionId,
      speechRate,
      speechVoice
    );
  };

  utterance.onerror =
    (event) => {
      if (
        sessionId !== ttsSessionId
      ) {
        return;
      }

      if (
        event.error === "interrupted" ||
        event.error === "canceled"
      ) {
        return;
      }

      ttsSpeaking = false;
      ttsPaused = false;
      ttsUtterance = null;

      clearSpeechHighlight();

      showTTSWarning(
        "Speech synthesis could not continue."
      );

      console.error(
        "SmartRead: Speech synthesis error:",
        event.error
      );
    };

  window.speechSynthesis.speak(
    utterance
  );
}

function speakText(
  text,
  speechRate = 1,
  speechVoice = "",
  highlightContainer = null
) {
  if (
    !("speechSynthesis" in window)
  ) {
    showTTSWarning(
      "Speech synthesis is not supported in this browser."
    );
    return;
  }

  const chunks =
    splitTextIntoChunks(text);

  if (!chunks.length) {
    showTTSWarning(
      "No readable text found."
    );
    return;
  }

  ttsSessionId += 1;

  const sessionId =
    ttsSessionId;

  window.speechSynthesis.cancel();

  clearSpeechHighlight();

  ttsChunks = chunks;
  ttsChunkIndex = 0;
  ttsSpeaking = false;
  ttsPaused = false;
  ttsUtterance = null;

  ttsHighlightContainer =
    highlightContainer ||
    getReadableContainer();

  speakCurrentChunk(
    sessionId,
    speechRate,
    speechVoice
  );
}

function startReadPage(
  speechRate = 1,
  speechVoice = ""
) {
  const container =
    getReadableContainer();

  speakText(
    getReadableText(),
    speechRate,
    speechVoice,
    container
  );
}

function showTTSWarning(message) {
  const WARNING_ID =
    "smartread-tts-warning";

  const existing =
    document.getElementById(
      WARNING_ID
    );

  if (existing) {
    existing.remove();
  }

  const warning =
    document.createElement("div");

  warning.id =
    WARNING_ID;

  warning.textContent =
    `⚠️ ${message}`;

  warning.style.cssText = `
    position: fixed;
    top: 20px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 2147483647;
    padding: 12px 18px;
    border-radius: 8px;
    background: #fff3cd;
    color: #664d03;
    border: 1px solid #ffecb5;
    font-family: Arial, sans-serif;
    font-size: 14px;
    font-weight: 600;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
    pointer-events: none;
  `;

  (
    document.body ||
    document.documentElement
  ).appendChild(warning);

  setTimeout(() => {
    warning.remove();
  }, 3000);
}

function startReadSelection(
  speechRate = 1,
  speechVoice = ""
) {
  const text =
    getSelectedText();

  if (!text) {
    showTTSWarning(
      "Select some text on the page first."
    );
    return;
  }

  const selection =
    window.getSelection();

  const selectedRange =
    selection &&
    selection.rangeCount
      ? selection.getRangeAt(0).cloneRange()
      : null;

  speakText(
    text,
    speechRate,
    speechVoice,
    selectedRange
      ? selectedRange.commonAncestorContainer.nodeType === Node.ELEMENT_NODE
        ? selectedRange.commonAncestorContainer
        : selectedRange.commonAncestorContainer.parentElement
      : getReadableContainer()
  );
}

function pauseReadAloud() {
  if (
    !("speechSynthesis" in window)
  ) {
    return;
  }

  if (
    !ttsSpeaking ||
    ttsPaused
  ) {
    return;
  }

  window.speechSynthesis.pause();

  ttsPaused = true;
}

function resumeReadAloud() {
  if (
    !("speechSynthesis" in window)
  ) {
    return;
  }

  if (
    !ttsSpeaking ||
    !ttsPaused
  ) {
    return;
  }

  window.speechSynthesis.resume();

  ttsPaused = false;
}

function stopReadAloud() {
  ttsSessionId += 1;

  if (
    "speechSynthesis" in window
  ) {
    window.speechSynthesis.cancel();
  }

  ttsChunks = [];
  ttsChunkIndex = 0;
  ttsSpeaking = false;
  ttsPaused = false;
  ttsUtterance = null;

  clearSpeechHighlight();
}

chrome.runtime.onMessage.addListener(
  (message) => {
    if (
      !message ||
      !message.type
    ) {
      return;
    }

    switch (message.type) {
      case "SMARTREAD_TTS_READ_PAGE":
        startReadPage(
          message.speechRate,
          message.speechVoice
        );
        break;

      case "SMARTREAD_TTS_READ_SELECTION":
        startReadSelection(
          message.speechRate,
          message.speechVoice
        );
        break;

      case "SMARTREAD_TTS_PAUSE":
        pauseReadAloud();
        break;

      case "SMARTREAD_TTS_RESUME":
        resumeReadAloud();
        break;

      case "SMARTREAD_TTS_STOP":
        stopReadAloud();
        break;
    }
  }
);
