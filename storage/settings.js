const DEFAULT_SETTINGS = {
  enabled: true,

  font: "opendyslexic",
  fontSize: 18,

  letterSpacing: 1.5,
  wordSpacing: 3,
  lineHeight: 1.8
};

async function getSettings() {
  const result = await chrome.storage.sync.get("smartRead");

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
