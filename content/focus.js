const FOCUS_ID = "smartread-focus-overlay";

let focusMouseY = window.innerHeight / 2;
let focusEnabled = false;

function createFocusOverlay() {
  let overlay = document.getElementById(FOCUS_ID);

  if (overlay) {
    return overlay;
  }

  overlay = document.createElement("div");
  overlay.id = FOCUS_ID;

  overlay.style.cssText = `
    position: fixed;
    inset: 0;
    z-index: 2147483640;
    pointer-events: none;
    --focus-y: 50%;
    --focus-height: 180px;
    background: linear-gradient(
      to bottom,
      rgba(0, 0, 0, 0.55) 0,
      rgba(0, 0, 0, 0.55)
        calc(var(--focus-y) - var(--focus-height) / 2),
      transparent
        calc(var(--focus-y) - var(--focus-height) / 2),
      transparent
        calc(var(--focus-y) + var(--focus-height) / 2),
      rgba(0, 0, 0, 0.55)
        calc(var(--focus-y) + var(--focus-height) / 2),
      rgba(0, 0, 0, 0.55) 100%
    );
  `;

  document.documentElement.appendChild(overlay);

  return overlay;
}

function updateFocusPosition() {
  if (!focusEnabled) {
    return;
  }

  const overlay = document.getElementById(FOCUS_ID);

  if (!overlay) {
    return;
  }

  overlay.style.setProperty("--focus-y", `${focusMouseY}px`);
}

function handleFocusMouseMove(event) {
  focusMouseY = event.clientY;
  updateFocusPosition();
}

function enableFocusMode() {
  focusEnabled = true;

  createFocusOverlay();

  document.addEventListener(
    "mousemove",
    handleFocusMouseMove,
    { passive: true }
  );

  updateFocusPosition();
}

function disableFocusMode() {
  focusEnabled = false;

  document.removeEventListener(
    "mousemove",
    handleFocusMouseMove
  );

  const overlay = document.getElementById(FOCUS_ID);

  if (overlay) {
    overlay.remove();
  }
}

function setFocusMode(enabled) {
  if (enabled) {
    enableFocusMode();
  } else {
    disableFocusMode();
  }
}
