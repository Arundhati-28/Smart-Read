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

  speechRate: 1,
  speechVoice: "",
  difficultWords: false
};

const PRESETS = {
  default: {
  enabled: false,
  font: "default",
  fontSize: 16,
  letterSpacing: 0,
  wordSpacing: 0,
  lineHeight: 1.5,
  theme: "default",
  tintIntensity: 0,
  highContrast: false,
  focusMode: false,
  readingRuler: false,
  bionicReading: false
},

  dyslexia: {
    enabled: true,
    font: "opendyslexic",
    fontSize: 18,
    letterSpacing: 1.5,
    wordSpacing: 3,
    lineHeight: 1.8,
    theme: "cream",
    tintIntensity: 30,
    highContrast: false,
    focusMode: false,
    readingRuler: false,
    bionicReading: true
  },

  readability: {
    enabled: true,
    font: "lexend",
    fontSize: 20,
    letterSpacing: 1,
    wordSpacing: 2,
    lineHeight: 2,
    theme: "blue",
    tintIntensity: 20,
    highContrast: false,
    focusMode: false,
    readingRuler: false,
    bionicReading: false
  }
};

const enabled =
  document.getElementById("enabled");

const preset =
  document.getElementById("preset");
  
const font =
  document.getElementById("font");

const fontSize =
  document.getElementById("fontSize");

const letterSpacing =
  document.getElementById("letterSpacing");

const wordSpacing =
  document.getElementById("wordSpacing");

const lineHeight =
  document.getElementById("lineHeight");

const theme =
  document.getElementById("theme");

const tintIntensity =
  document.getElementById("tintIntensity");

const highContrast =
  document.getElementById("highContrast");

const focusMode =
  document.getElementById("focusMode");

const readingRuler =
  document.getElementById("readingRuler");

const bionicReading =
  document.getElementById("bionicReading");

const difficultWords =
  document.getElementById("difficultWords");


const ttsReadPage =
  document.getElementById("ttsReadPage");

const ttsReadSelection =
  document.getElementById("ttsReadSelection");

const ttsPause =
  document.getElementById("ttsPause");

const ttsResume =
  document.getElementById("ttsResume");

const ttsStop =
  document.getElementById("ttsStop");

const speechRate =
  document.getElementById("speechRate");

const speechRateValue =
  document.getElementById("speechRateValue");

const speechVoice =
  document.getElementById("speechVoice");


const fontSizeValue =
  document.getElementById("fontSizeValue");

const letterSpacingValue =
  document.getElementById(
    "letterSpacingValue"
  );

const wordSpacingValue =
  document.getElementById(
    "wordSpacingValue"
  );

const lineHeightValue =
  document.getElementById(
    "lineHeightValue"
  );

const tintIntensityValue =
  document.getElementById(
    "tintIntensityValue"
  );


async function getSettings() {
  const result =
    await chrome.storage.sync.get(
      "smartRead"
    );

  return {
    ...DEFAULT_SETTINGS,
    ...(result.smartRead || {})
  };
}

async function saveSettings(settings) {
  await chrome.storage.sync.set({
    smartRead: settings
  });
}


function updateLabels() {
  fontSizeValue.textContent =
    `${fontSize.value}px`;

  letterSpacingValue.textContent =
    `${letterSpacing.value}px`;

  wordSpacingValue.textContent =
    `${wordSpacing.value}px`;

  lineHeightValue.textContent =
    lineHeight.value;

  tintIntensityValue.textContent =
    `${tintIntensity.value}%`;

  speechRateValue.textContent =
    `${Number(
      speechRate.value
    ).toFixed(1)}x`;
}


function loadSpeechVoices(
  savedVoice = ""
) {
  if (
    !speechVoice ||
    !("speechSynthesis" in window)
  ) {
    return;
  }

  const voices =
    window.speechSynthesis.getVoices();

  const currentValue =
    savedVoice ||
    speechVoice.value ||
    "";

  speechVoice.innerHTML = "";

  // Default option
  const defaultOption =
    document.createElement("option");

  defaultOption.value = "";
  defaultOption.textContent =
    "Default voice";

  speechVoice.appendChild(
    defaultOption
  );

  voices.forEach((voice) => {
    const option =
      document.createElement("option");

    option.value =
      voice.voiceURI || voice.name;

    option.textContent =
      `${voice.name} (${voice.lang})`;

    speechVoice.appendChild(option);
  });

  const matchingOption =
    Array.from(
      speechVoice.options
    ).find(
      (option) =>
        option.value === currentValue
    );

  if (matchingOption) {
    speechVoice.value =
      currentValue;
  } else {
    speechVoice.value = "";
  }
}

if (
  "speechSynthesis" in window
) {
  loadSpeechVoices();

  window.speechSynthesis.addEventListener(
    "voiceschanged",
    () => {
      loadSpeechVoices(
        speechVoice
          ? speechVoice.value
          : ""
      );
    }
  );
}

function populate(settings) {
  if (preset) {
  preset.value = "";
}

  enabled.checked =
    settings.enabled;

  font.value =
    settings.font;

  fontSize.value =
    settings.fontSize;

  letterSpacing.value =
    settings.letterSpacing;

  wordSpacing.value =
    settings.wordSpacing;

  lineHeight.value =
    settings.lineHeight;

  theme.value =
    settings.theme;

  tintIntensity.value =
    settings.tintIntensity;

  highContrast.checked =
    settings.highContrast;

  focusMode.checked =
    settings.focusMode;

  readingRuler.checked =
    settings.readingRuler;

  bionicReading.checked =
    settings.bionicReading;

  difficultWords.checked =
    Boolean(settings.difficultWords);

  speechRate.value =
    settings.speechRate ?? 1;

  speechVoice.value =
    settings.speechVoice ?? "";


  updateLabels();
  loadSpeechVoices(settings.speechVoice ?? "");

  loadSpeechVoices(
    settings.speechVoice ?? ""
  );
}

async function updateSetting(
  key,
  value
) {
  const settings =
    await getSettings();

  settings[key] = value;

  await saveSettings(settings);

  try {
    const [tab] =
      await chrome.tabs.query({
        active: true,
        currentWindow: true
      });

    if (
      tab &&
      tab.id
    ) {
      await chrome.tabs.sendMessage(
        tab.id,
        {
          type:
            "SMARTREAD_APPLY_SETTINGS",
          settings
        }
      );
    }
  } catch (error) {
    console.log(
      "Could not update current tab:",
      error
    );
  }
}

async function applyPreset(presetName) {
  const presetSettings = PRESETS[presetName];

  if (!presetSettings) {
    return;
  }

  const currentSettings = await getSettings();

  const newSettings = {
    ...currentSettings,
    ...presetSettings
  };

  await saveSettings(newSettings);

  populate(newSettings);

  try {
    const [tab] = await chrome.tabs.query({
      active: true,
      currentWindow: true
    });

    if (tab && tab.id) {
      await chrome.tabs.sendMessage(tab.id, {
        type: "SMARTREAD_APPLY_SETTINGS",
        settings: newSettings
      });
    }
  } catch (error) {
    console.log(
      "Could not apply preset to current tab:",
      error
    );
  }
}

enabled.addEventListener(
  "change",
  () => {
    updateSetting(
      "enabled",
      enabled.checked
    );
  }
);


font.addEventListener(
  "change",
  () => {
    updateSetting(
      "font",
      font.value
    );
  }
);


fontSize.addEventListener(
  "input",
  () => {
    fontSizeValue.textContent =
      `${fontSize.value}px`;

    updateSetting(
      "fontSize",
      Number(fontSize.value)
    );
  }
);


letterSpacing.addEventListener(
  "input",
  () => {
    letterSpacingValue.textContent =
      `${letterSpacing.value}px`;

    updateSetting(
      "letterSpacing",
      Number(letterSpacing.value)
    );
  }
);


wordSpacing.addEventListener(
  "input",
  () => {
    wordSpacingValue.textContent =
      `${wordSpacing.value}px`;

    updateSetting(
      "wordSpacing",
      Number(wordSpacing.value)
    );
  }
);


lineHeight.addEventListener(
  "input",
  () => {
    lineHeightValue.textContent =
      lineHeight.value;

    updateSetting(
      "lineHeight",
      Number(lineHeight.value)
    );
  }
);


theme.addEventListener(
  "change",
  () => {
    updateSetting(
      "theme",
      theme.value
    );
  }
);


tintIntensity.addEventListener(
  "input",
  () => {
    tintIntensityValue.textContent =
      `${tintIntensity.value}%`;

    updateSetting(
      "tintIntensity",
      Number(tintIntensity.value)
    );
  }
);


highContrast.addEventListener(
  "change",
  () => {
    updateSetting(
      "highContrast",
      highContrast.checked
    );
  }
);


focusMode.addEventListener(
  "change",
  () => {
    updateSetting(
      "focusMode",
      focusMode.checked
    );
  }
);


readingRuler.addEventListener(
  "change",
  () => {
    updateSetting(
      "readingRuler",
      readingRuler.checked
    );
  }
);


bionicReading.addEventListener(
  "change",
  () => {
    updateSetting(
      "bionicReading",
      bionicReading.checked
    );
  }
);


difficultWords.addEventListener(
  "change",
  () => {
    updateSetting(
      "difficultWords",
      difficultWords.checked
    );
  }
);

preset.addEventListener(
  "change",
  () => {
    if (!preset.value) {
      return;
    }

    applyPreset(preset.value);
  }
);

document
  .getElementById("reset")
  .addEventListener(
    "click",
    async () => {

      await saveSettings(
        DEFAULT_SETTINGS
      );

      populate(
        DEFAULT_SETTINGS
      );

      try {
        const [tab] =
          await chrome.tabs.query({
            active: true,
            currentWindow: true
          });

        if (
          tab &&
          tab.id
        ) {
          await chrome.tabs.sendMessage(
            tab.id,
            {
              type:
                "SMARTREAD_APPLY_SETTINGS",
              settings:
                DEFAULT_SETTINGS
            }
          );
        }
      } catch (error) {
        console.log(
          "Could not reset current tab:",
          error
        );
      }
    }
  );

async function sendTTSCommand(
  type,
  extra = {}
) {
  try {
    const [tab] =
      await chrome.tabs.query({
        active: true,
        currentWindow: true
      });

    if (
      !tab ||
      !tab.id
    ) {
      return;
    }

    await chrome.tabs.sendMessage(
      tab.id,
      {
        type,
        ...extra
      }
    );

  } catch (error) {
    console.log(
      "Could not send TTS command:",
      error
    );
  }
}

ttsReadPage.addEventListener(
  "click",
  async () => {
    const settings = await getSettings();

    sendTTSCommand(
      "SMARTREAD_TTS_READ_PAGE",
      {
        speechRate: Number(settings.speechRate ?? 1),
        speechVoice: settings.speechVoice ?? ""
      }
    );
  }
);

ttsReadSelection.addEventListener(
  "click",
  async () => {
    const settings = await getSettings();

    sendTTSCommand(
      "SMARTREAD_TTS_READ_SELECTION",
      {
        speechRate: Number(settings.speechRate ?? 1),
        speechVoice: settings.speechVoice ?? ""
      }
    );
  }
);

ttsPause.addEventListener(
  "click",
  () => {
    sendTTSCommand(
      "SMARTREAD_TTS_PAUSE"
    );
  }
);

ttsResume.addEventListener(
  "click",
  () => {
    sendTTSCommand(
      "SMARTREAD_TTS_RESUME"
    );
  }
);

ttsStop.addEventListener(
  "click",
  () => {
    sendTTSCommand(
      "SMARTREAD_TTS_STOP"
    );
  }
);

speechRate.addEventListener(
  "input",
  () => {

    speechRateValue.textContent =
      `${Number(
        speechRate.value
      ).toFixed(1)}x`;

    updateSetting(
      "speechRate",
      Number(
        speechRate.value
      )
    );
  }
);

speechVoice.addEventListener(
  "change",
  () => {

    updateSetting(
      "speechVoice",
      speechVoice.value
    );
  }
);

getSettings().then(
  (settings) => {
    
    populate(settings);
  }
);