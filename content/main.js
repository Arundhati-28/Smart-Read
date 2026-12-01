const DEFAULT_SETTINGS = {
  enabled: true,

  font: "opendyslexic",
  fontSize: 18,

  letterSpacing: 1.5,
  wordSpacing: 3,
  lineHeight: 1.8,

  theme: "default",
  tintIntensity: 0,
  highContrast: false,

  focusMode: false,
  readingRuler: false,
  bionicReading: false,
  difficultWords: false
};

let lastSettingsKey = null;

async function getSettings() {
  const result =
    await chrome.storage.sync.get("smartRead");

  return {
    ...DEFAULT_SETTINGS,
    ...(result.smartRead || {})
  };
}

function createSettingsKey(settings) {
  return JSON.stringify({
    enabled: Boolean(settings.enabled),

    font: settings.font,
    fontSize: settings.fontSize,

    letterSpacing: settings.letterSpacing,
    wordSpacing: settings.wordSpacing,
    lineHeight: settings.lineHeight,

    theme: settings.theme,
    tintIntensity: settings.tintIntensity,
    highContrast: Boolean(settings.highContrast),

    focusMode: Boolean(settings.focusMode),
    readingRuler: Boolean(settings.readingRuler),
    bionicReading: Boolean(settings.bionicReading),
    difficultWords: Boolean(settings.difficultWords)
  });
}

function applySettings(settings) {
  const mergedSettings = {
    ...DEFAULT_SETTINGS,
    ...(settings || {})
  };

  const settingsKey =
    createSettingsKey(mergedSettings);

  // Prevent duplicate application of the exact same settings.
  if (settingsKey === lastSettingsKey) {
    return;
  }

  lastSettingsKey = settingsKey;

  if (!mergedSettings.enabled) {

    document.documentElement.classList.remove(
      "smartread-enabled"
    );

    removeTypography();
    removeTheme();

    setFocusMode(false);
    setReadingRuler(false);
    setBionicReading(false);
    setDifficultWords(false);

    return;
  }

  document.documentElement.classList.add(
    "smartread-enabled"
  );

  applyTypography(mergedSettings);
  applyTheme(mergedSettings);

  setFocusMode(
    Boolean(mergedSettings.focusMode)
  );

  setReadingRuler(
    Boolean(mergedSettings.readingRuler)
  );

  setDifficultWords(
    Boolean(mergedSettings.difficultWords)
  );

  setBionicReading(
    Boolean(mergedSettings.bionicReading)
  );
}

async function initializeSmartRead() {
  const settings =
    await getSettings();

  applySettings(settings);
}

chrome.runtime.onMessage.addListener(
  (message) => {

    if (
      message.type ===
      "SMARTREAD_APPLY_SETTINGS"
    ) {
      applySettings(message.settings);
    }
  }
);

chrome.storage.onChanged.addListener(
  (changes, area) => {

    if (
      area !== "sync" ||
      !changes.smartRead
    ) {
      return;
    }

    applySettings(
      changes.smartRead.newValue
    );
  }
);

initializeSmartRead();
