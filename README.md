# SmartRead

SmartRead is a Chrome extension designed to make web pages easier to read. It provides customizable typography, colour themes, reading-focus tools, text-to-speech, and vocabulary assistance in one popup.

## Features

### Typography
- **Dyslexia-friendly fonts:** OpenDyslexic and Lexend.
- **Font size:** Adjust the size of page text.
- **Letter spacing:** Increase or decrease the space between letters.
- **Word spacing:** Adjust the space between words.
- **Line spacing:** Improve separation between lines of text.

### Appearance
- **Colour themes:** Default, Cream, Yellow, Blue, Green, and Dark.
- **Tint intensity:** Apply a colour tint to the page.
- **High contrast:** Use a high-contrast black-and-white presentation.

### Reading assistance
- **Focus Mode:** Reduce distractions while reading.
- **Reading Ruler:** Help keep track of the current line.
- **Bionic Reading:** Emphasize the beginnings of words to support visual scanning.

### Text-to-speech
- Read the page aloud.
- Read selected text aloud.
- Pause, resume, and stop speech.
- Adjust speech speed and voice where supported by the browser.
- Highlight the text being spoken.

### Vocabulary assistance
- Detect selected potentially difficult words.
- Show word definitions and related words when available.
- Use online dictionary services to retrieve vocabulary information.

### Saved preferences
SmartRead stores its settings using Chrome's storage API so that preferences can persist between sessions and be synchronized through Chrome where supported.

## Installation (Developer Mode)

SmartRead can be loaded locally in Chrome for development and testing.

1. Download or extract the SmartRead project folder.
2. Open `chrome://extensions` in Chrome.
3. Turn on **Developer mode**.
4. Select **Load unpacked**.
5. Choose the folder that contains `manifest.json` (the `SmartRead 3` folder, not its parent ZIP folder).
6. Pin SmartRead to the toolbar if desired.
7. Open an ordinary HTTP or HTTPS webpage and click the SmartRead toolbar icon to configure the reading options.

After editing extension files, return to `chrome://extensions`, click **Reload** for SmartRead, and refresh the webpage being tested.

## Project Structure

```text
SmartRead 3/
├── manifest.json
├── background.js
├── README.md
├── README_TTS.txt
├── assets/
│   ├── fonts/
│   │   ├── OpenDyslexic-Regular.woff2
│   │   └── LexendDeca-VariableFont.woff2
│   └── icons/
├── content/
│   ├── main.js
│   ├── typography.js
│   ├── themes.js
│   ├── focus.js
│   ├── ruler.js
│   ├── bionic.js
│   ├── tts.js
│   └── dictionary.js
├── popup/
│   ├── popup.html
│   ├── popup.css
│   └── popup.js
└── storage/
    └── settings.js
```

### Main components

- `manifest.json` defines the extension, permissions, popup, background service worker, and content scripts.
- `background.js` handles extension background tasks and messaging.
- `popup/` contains the user interface and its controls.
- `content/main.js` loads settings and coordinates the page features.
- `content/typography.js` applies font and spacing adjustments.
- `content/themes.js` applies page colour themes, tint, and high contrast.
- `content/focus.js` implements Focus Mode.
- `content/ruler.js` implements the Reading Ruler.
- `content/bionic.js` applies Bionic Reading formatting.
- `content/tts.js` implements text-to-speech controls and spoken-text highlighting.
- `content/dictionary.js` supports difficult-word assistance.
- `storage/settings.js` contains settings-related storage utilities.
- `assets/fonts/` contains the bundled OpenDyslexic and Lexend font files.

## Permissions and External Services

SmartRead requests Chrome's `storage` permission to save preferences. Its manifest also allows requests to the following services for vocabulary assistance:

- Dictionary API: `api.dictionaryapi.dev`
- Datamuse API: `api.datamuse.com`
- Wiktionary: `en.wiktionary.org`

Vocabulary lookup therefore may require an internet connection. These services may receive the word or query needed to retrieve vocabulary information. Avoid entering private or sensitive text into online lookup features.

Text-to-speech relies on browser speech capabilities and the voices available on the user's device/browser.

## Compatibility and Limitations

- SmartRead content scripts are configured for ordinary `http://` and `https://` pages. They do not run on Chrome internal pages such as `chrome://extensions`, and browser restrictions may prevent operation on some protected pages.
- Website layouts differ. Typography and colour changes may not look identical on every site, particularly sites with complex layouts, embedded content, or their own theme systems.
- Dark theme and high contrast can affect site-specific UI elements differently; test them on the pages you use most.
- Speech voices and some speech controls depend on the browser and operating system.
- Difficult-word detection is an aid, not a definitive assessment of reading difficulty. Definitions and related words may be unavailable for some terms.

## Development Notes

SmartRead is a Manifest V3 Chrome extension. The extension's entry point and content-script order are defined in `manifest.json`. Keep the content scripts in the declared order unless you have checked their dependencies.

When changing theme or content-script behavior, test on multiple sites and verify that switching settings off restores the page as expected.

## License

Add the license and attribution information applicable to this project and its bundled assets before public distribution. Do not assume third-party fonts, code, or other assets share the same license as SmartRead itself.
