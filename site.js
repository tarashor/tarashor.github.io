const theme = document.querySelector("#theme");
const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const art = document.querySelector("#art");
const ctx = art.getContext("2d");
const controls = document.querySelector(".controls");
const buttons = controls.querySelectorAll("[data-scene]");
const advance = document.querySelector("#next-scene");
const motion = document.querySelector("#motion");
const illustrations = {
  engineering: {
    draw: drawEngineering,
    still: .3,
    description: "A message broker delivers order events to inventory, billing and notification services.",
  },
  research: {
    draw: drawResearch,
    still: 4.8,
    description: "A cylindrical shell bends under a moving load. Warmer colors show greater displacement in this illustrative simulation.",
  },
  leadership: {
    draw: drawLeadership,
    still: 14,
    description: "A mentor guides a peer, more pairs form, then the whole flock moves together.",
  },
};

// The visible tab order also determines the initial scene and click sequence.
const scenes = Array.from(buttons, button => illustrations[button.dataset.scene]);
let current = 0;
let playing = !reducedMotion.matches;
let time = playing ? 0 : scenes[current].still;
let frame, lastTime, colors, preferredTheme;
const pointer = { x: 0, y: 0, active: 0 };
const target = { x: 0, y: 0, active: 0 };

// Keep a snapshot only during the transition. Only one scene runs at a time.
let previous;
const transition = .38;

function paint() {
  ctx.fillStyle = colors.paper;
  ctx.fillRect(0, 0, art.width, art.height);
  ctx.save();
  ctx.scale(art.width / 600, art.height / 480);
  ctx.lineJoin = ctx.lineCap = "round";
  scenes[current].draw(ctx, time, pointer, colors);
  ctx.restore();

  if (previous) {
    const t = Math.min(1, time / transition);
    ctx.globalAlpha = 1 - t * t * (3 - 2 * t);
    ctx.drawImage(previous, 0, 0, art.width, art.height);
    ctx.globalAlpha = 1;
    if (time >= transition) previous = null;
  }
}

function resizeArt() {
  // All three illustrations share the same 600 by 480 coordinate system.
  const width = Math.min(art.clientWidth, art.clientHeight * 1.25);
  const scale = Math.min(3, Math.max(1.5, window.devicePixelRatio));
  const unit = Math.max(1, Math.round(width * scale / 5));
  art.width = 5 * unit;
  art.height = 4 * unit;
  paint();
}

function applyTheme() {
  const scheme = preferredTheme || (systemTheme.matches ? "dark" : "light");
  document.documentElement.style.colorScheme = scheme;
  theme.setAttribute("aria-pressed", scheme === "dark");
  const body = getComputedStyle(document.body);
  colors = {
    paper: body.backgroundColor,
    ink: body.color,
    blue: getComputedStyle(art).color,
    dark: scheme === "dark",
  };
  previous = null;
  paint();
}

try {
  preferredTheme = localStorage.getItem("theme");
} catch {
  // The system preference still works when storage is disabled.
}

systemTheme.addEventListener("change", applyTheme);
theme.addEventListener("click", () => {
  preferredTheme = colors.dark ? "light" : "dark";
  applyTheme();
  try {
    localStorage.setItem("theme", preferredTheme);
  } catch {
    // Keep the selection for this visit.
  }
});

function releasePointer() {
  target.x = target.y = target.active = 0;
}

window.addEventListener("pointermove", event => {
  if (event.pointerType !== "mouse" || !playing) return;
  const box = art.getBoundingClientRect();
  const half = Math.min(box.width / 2, box.height * .625);
  if (!half) return;
  const x = (event.clientX - box.left - box.width / 2) / half;
  const y = (event.clientY - box.top - box.height / 2) / (half * .8);
  target.x = Math.tanh(x);
  target.y = Math.tanh(y);
  target.active = 1;
});

document.documentElement.addEventListener("pointerleave", releasePointer);
window.addEventListener("pointercancel", releasePointer);
window.addEventListener("blur", releasePointer);
window.addEventListener("resize", releasePointer);

function animate(now) {
  const dt = lastTime === undefined ? 0 : Math.min(.1, (now - lastTime) / 1000);
  lastTime = now;
  const ease = 1 - Math.exp(-dt / .12);
  for (const key of ["x", "y", "active"]) {
    pointer[key] += (target[key] - pointer[key]) * ease;
  }
  time += dt;
  paint();
  frame = requestAnimationFrame(animate);
}

function syncMotion() {
  cancelAnimationFrame(frame);
  lastTime = undefined;
  if (playing && !document.hidden) frame = requestAnimationFrame(animate);
  else releasePointer();

  if (!playing && previous) {
    previous = null;
    paint();
  }
  motion.title = playing ? "Pause animation" : "Play animation";
  motion.setAttribute("aria-label", motion.title);
  motion.querySelector("path").setAttribute("d", playing ? "M8 5v14M16 5v14" : "M6 4l13 8-13 8Z");
}

function updateSelection() {
  buttons.forEach((button, index) => button.setAttribute("aria-pressed", index === current));
  art.setAttribute("aria-label", scenes[current].description);
  const next = buttons[(current + 1) % buttons.length];
  advance.setAttribute("aria-label", `Show next illustration, ${next.textContent}`);
}

function selectScene(index) {
  if (current === index) return;
  if (playing && !reducedMotion.matches) {
    previous = art.cloneNode();
    previous.getContext("2d").drawImage(art, 0, 0);
  }
  current = index;
  time = playing ? 0 : scenes[current].still;
  releasePointer();
  Object.assign(pointer, target);
  updateSelection();
  paint();
}

buttons.forEach((button, index) => button.addEventListener("click", () => selectScene(index)));
advance.addEventListener("click", () => selectScene((current + 1) % scenes.length));
motion.addEventListener("click", () => {
  playing = !playing;
  syncMotion();
});
document.addEventListener("visibilitychange", syncMotion);
reducedMotion.addEventListener("change", () => {
  playing = !reducedMotion.matches;
  syncMotion();
});

document.querySelector("#year").textContent = new Date().getFullYear();
updateSelection();
advance.hidden = controls.hidden = theme.hidden = false;
applyTheme();
new ResizeObserver(resizeArt).observe(art);
syncMotion();
