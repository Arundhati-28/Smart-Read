const THEME_STYLE_ID = "smartread-theme-style";
const TINT_ID = "smartread-tint";

const THEMES = {
  default: {
    background: null,
    surface: null,
    text: null,
    secondaryText: null,
    link: null,
    border: null
  },

  cream: {
    background: "#FFF8E7",
    surface: "#FFFDF5",
    text: "#222222",
    secondaryText: "#4A4036",
    link: "#2457A6",
    border: "#E8DCC5"
  },

  yellow: {
    background: "#FFFDE7",
    surface: "#FFFEEF",
    text: "#222222",
    secondaryText: "#4A4A3A",
    link: "#2457A6",
    border: "#E8E3B5"
  },

  blue: {
    background: "#EAF4FF",
    surface: "#F5FAFF",
    text: "#1F2937",
    secondaryText: "#374151",
    link: "#2457A6",
    border: "#C9DDF2"
  },

  green: {
    background: "#EAF7EE",
    surface: "#F5FCF7",
    text: "#1F2937",
    secondaryText: "#374151",
    link: "#176B3A",
    border: "#C9E5D1"
  },

  dark: {
    background: "#181818",
    surface: "#222222",
    text: "#F2F2F2",
    secondaryText: "#D1D5DB",
    link: "#8AB4F8",
    border: "#444444"
  }
};


function removeTheme() {
  document.documentElement.classList.remove(
    "smartread-theme-active",
    "smartread-high-contrast",
    "smartread-dark"
  );

  document.getElementById(THEME_STYLE_ID)?.remove();
  document.getElementById(TINT_ID)?.remove();
}


function applyTheme(settings) {
  removeTheme();

  const themeName = settings.theme || "default";
  const theme = THEMES[themeName] || THEMES.default;

  // High Contrast Priority
  if (settings.highContrast) {
    applyHighContrast();
    return;
  }

  if (themeName === "default") {
    return;
  }

  document.documentElement.classList.add(
    "smartread-theme-active"
  );

  if (themeName === "dark") {
    document.documentElement.classList.add(
      "smartread-dark"
    );
  }

  const style = document.createElement("style");

  style.id = THEME_STYLE_ID;

  style.textContent = `

    html.smartread-theme-active,
    html.smartread-theme-active body {
      background-color: ${theme.background} !important;
      color: ${theme.text} !important;
    }

    html.smartread-theme-active
    body main,

    html.smartread-theme-active
    body article,

    html.smartread-theme-active
    body section,

    html.smartread-theme-active
    body .content,

    html.smartread-theme-active
    body .article,

    html.smartread-theme-active
    body .post,

    html.smartread-theme-active
    body .entry {

      color: ${theme.text} !important;
    }

    html.smartread-theme-active
    body p,

    html.smartread-theme-active
    body li,

    html.smartread-theme-active
    body h1,

    html.smartread-theme-active
    body h2,

    html.smartread-theme-active
    body h3,

    html.smartread-theme-active
    body h4,

    html.smartread-theme-active
    body h5,

    html.smartread-theme-active
    body h6,

    html.smartread-theme-active
    body td,

    html.smartread-theme-active
    body th,

    html.smartread-theme-active
    body blockquote {

      color: ${theme.text} !important;
    }

    html.smartread-theme-active
    body small,

    html.smartread-theme-active
    body figcaption {

      color: ${theme.secondaryText} !important;
    }

    html.smartread-theme-active
    body a {

      color: ${theme.link} !important;
    }


    html.smartread-theme-active
    body a:hover {

      text-decoration: underline !important;
    }

    html.smartread-theme-active
    body article,

    html.smartread-theme-active
    body blockquote,

    html.smartread-theme-active
    body pre,

    html.smartread-theme-active
    body table {

      border-color: ${theme.border} !important;
    }

    html.smartread-theme-active
    body td,

    html.smartread-theme-active
    body th {

      border-color: ${theme.border} !important;
    }

    html.smartread-theme-active
    body input,

    html.smartread-theme-active
    body textarea,

    html.smartread-theme-active
    body select {

      color: ${theme.text} !important;
      background-color: ${theme.surface} !important;
      border-color: ${theme.border} !important;
    }

    html.smartread-dark
    body input,

    html.smartread-dark
    body textarea,

    html.smartread-dark
    body select {

      background-color: ${theme.surface} !important;
      color: ${theme.text} !important;
      border-color: ${theme.border} !important;
    }


    html.smartread-dark
    body pre,

    html.smartread-dark
    body code {

      background-color: ${theme.surface} !important;
      color: ${theme.text} !important;
    }

    html.smartread-theme-active
    body img {

      background-color: transparent !important;
    }

  `;

  document.documentElement.appendChild(style);

  if (
    settings.tintIntensity > 0 &&
    theme.background
  ) {
    applyTint(
      theme.background,
      settings.tintIntensity
    );
  }
}


function applyTint(color, intensity) {

  const tint = document.createElement("div");

  tint.id = TINT_ID;

  tint.style.cssText = `
    position: fixed;
    inset: 0;
    pointer-events: none;

    background: ${color};

    opacity: ${Math.max(
      0,
      Math.min(100, Number(intensity) || 0)
    ) / 100};

    z-index: 2147483646;
  `;

  document.documentElement.appendChild(tint);
}


function applyHighContrast() {

  document.documentElement.classList.add(
    "smartread-high-contrast"
  );

  const style = document.createElement("style");

  style.id = THEME_STYLE_ID;

  style.textContent = `

    html.smartread-high-contrast,
    html.smartread-high-contrast body {

      background: #000000 !important;
      color: #ffffff !important;
    }


    html.smartread-high-contrast
    body p,

    html.smartread-high-contrast
    body li,

    html.smartread-high-contrast
    body h1,

    html.smartread-high-contrast
    body h2,

    html.smartread-high-contrast
    body h3,

    html.smartread-high-contrast
    body h4,

    html.smartread-high-contrast
    body h5,

    html.smartread-high-contrast
    body h6,

    html.smartread-high-contrast
    body span,

    html.smartread-high-contrast
    body div,

    html.smartread-high-contrast
    body article,

    html.smartread-high-contrast
    body section,

    html.smartread-high-contrast
    body main,

    html.smartread-high-contrast
    body td,

    html.smartread-high-contrast
    body th {

      background-color: #000000 !important;
      color: #ffffff !important;
    }


    html.smartread-high-contrast
    body a {

      color: #FFFF00 !important;
      text-decoration: underline !important;
    }


    html.smartread-high-contrast
    body input,

    html.smartread-high-contrast
    body textarea,

    html.smartread-high-contrast
    body select,

    html.smartread-high-contrast
    body button {

      background: #000000 !important;
      color: #ffffff !important;
      border: 1px solid #ffffff !important;
    }

  `;

  document.documentElement.appendChild(style);
}