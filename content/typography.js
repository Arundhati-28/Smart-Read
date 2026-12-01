const TYPOGRAPHY_STYLE_ID = "smartread-typography-style";

function getFontFamily(font) {
  switch (font) {
    case "opendyslexic":
      return '"SmartRead OpenDyslexic", sans-serif';

    case "lexend":
      return '"SmartRead Lexend", sans-serif';

    default:
      return "inherit";
  }
}

function createTypographyCSS(settings) {
  const fontFamily = getFontFamily(settings.font);

  const fontRule =
    settings.font === "default"
      ? ""
      : `font-family: ${fontFamily} !important;`;

  return `
    @font-face {
      font-family: "SmartRead OpenDyslexic";
      src: url("${chrome.runtime.getURL(
        "assets/fonts/OpenDyslexic-Regular.woff2"
      )}") format("woff2");
      font-style: normal;
      font-weight: normal;
    }

    @font-face {
      font-family: "SmartRead Lexend";
      src: url("${chrome.runtime.getURL(
        "assets/fonts/LexendDeca-VariableFont.woff2"
      )}") format("woff2");
      font-style: normal;
      font-weight: 100 900;
    }

    html.smartread-enabled body,
    html.smartread-enabled body p,
    html.smartread-enabled body li,
    html.smartread-enabled body h1,
    html.smartread-enabled body h2,
    html.smartread-enabled body h3,
    html.smartread-enabled body h4,
    html.smartread-enabled body h5,
    html.smartread-enabled body h6,
    html.smartread-enabled body article,
    html.smartread-enabled body section,
    html.smartread-enabled body blockquote,
    html.smartread-enabled body td,
    html.smartread-enabled body th,
    html.smartread-enabled body input,
    html.smartread-enabled body textarea,
    html.smartread-enabled body button {
      ${fontRule}
      font-size: ${settings.fontSize}px !important;
      letter-spacing: ${settings.letterSpacing}px !important;
      word-spacing: ${settings.wordSpacing}px !important;
      line-height: ${settings.lineHeight} !important;
    }
  `;
}

function applyTypography(settings) {
  let style = document.getElementById(TYPOGRAPHY_STYLE_ID);

  if (!style) {
    style = document.createElement("style");
    style.id = TYPOGRAPHY_STYLE_ID;
    document.documentElement.appendChild(style);
  }

  style.textContent = createTypographyCSS(settings);
}

function removeTypography() {
  const style = document.getElementById(TYPOGRAPHY_STYLE_ID);

  if (style) {
    style.remove();
  }
}
