const RULER_ID = "smartread-reading-ruler";

let rulerEnabled = false;
let rulerMouseY = window.innerHeight / 2;

function createRuler() {
  let ruler = document.getElementById(RULER_ID);

  if (ruler) {
    return ruler;
  }

  ruler = document.createElement("div");
  ruler.id = RULER_ID;

  ruler.style.cssText = `
    position: fixed;
    left: 0;
    right: 0;
    top: 50%;
    height: 40px;
    transform: translateY(-50%);
    background: rgba(255, 230, 120, 0.20);
    border-top: 2px solid rgba(180, 140, 0, 0.65);
    border-bottom: 2px solid rgba(180, 140, 0, 0.65);
    pointer-events: none;
    z-index: 2147483641;
  `;

  document.documentElement.appendChild(ruler);

  return ruler;
}

function updateRulerPosition() {
  if (!rulerEnabled) {
    return;
  }

  const ruler = document.getElementById(RULER_ID);

  if (!ruler) {
    return;
  }

  ruler.style.top = `${rulerMouseY}px`;
}

function handleRulerMouseMove(event) {
  rulerMouseY = event.clientY;
  updateRulerPosition();
}

function enableReadingRuler() {
  rulerEnabled = true;

  createRuler();

  document.addEventListener(
    "mousemove",
    handleRulerMouseMove,
    { passive: true }
  );

  updateRulerPosition();
}

function disableReadingRuler() {
  rulerEnabled = false;

  document.removeEventListener(
    "mousemove",
    handleRulerMouseMove
  );

  const ruler = document.getElementById(RULER_ID);

  if (ruler) {
    ruler.remove();
  }
}

function setReadingRuler(enabled) {
  if (enabled) {
    enableReadingRuler();
  } else {
    disableReadingRuler();
  }
}
