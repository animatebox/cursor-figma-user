/**
 * AnimateBox.dev — Cursor Figma User (HTML/JS)
 * https://animatebox.dev
 *
 * Spring-smoothed custom cursor: snappy arrow + lagging name pill with
 * velocity tilt and press scale. Zero dependencies.
 * © AnimateBox.dev — free / licensed use per product terms.
 */

const DEFAULTS = {
  /** Display name inside the trailing pill */
  name: "Mr.Animate",
  /** Arrow fill + pill background */
  color: "#99C493",
  /** Pill text color */
  textColor: "#0b0b0c",
  /** Arrow size in CSS px (pill padding/text scale from this) */
  size: 31,
  /** Show the trailing name pill */
  showLabel: true,
  /** Max rock angle (deg) driven by pointer velocity */
  labelTiltStrength: 25,
  /** Scale while mouse button is down */
  pressScale: 0.92,
  /** Arrow offset from pointer (container-local px) */
  offsetX: 0,
  offsetY: 0,
  /** When true, label offset follows size; else use labelOffsetX/Y */
  labelOffsetUseDefault: true,
  labelOffsetX: 25,
  labelOffsetY: 12,
  /** Hide the native OS cursor inside the host */
  hideNativeCursor: true,
  /** Skip the effect on coarse-pointer (touch) devices */
  hideOnTouch: true,
  /** Arrow spring */
  arrowStiffness: 380,
  arrowDamping: 32,
  arrowMass: 0.6,
  /** Label trail spring (laggier) */
  labelStiffness: 220,
  labelDamping: 26,
  labelMass: 0.7,
  /** Press scale spring */
  pressStiffness: 500,
  pressDamping: 28,
  pressMass: 0.5,
  /** Label tilt spring */
  tiltStiffness: 200,
  tiltDamping: 24,
  tiltMass: 0.6,
};

/**
 * Semi-implicit Euler spring step toward a target.
 * @param {{ value: number; velocity: number }} state
 * @param {number} target
 * @param {number} stiffness
 * @param {number} damping
 * @param {number} mass
 * @param {number} dt
 */
function stepSpring(state, target, stiffness, damping, mass, dt) {
  const force = -stiffness * (state.value - target);
  const damp = -damping * state.velocity;
  const accel = (force + damp) / Math.max(mass, 0.001);
  state.velocity += accel * dt;
  state.value += state.velocity * dt;

  if (
    Math.abs(state.value - target) < 0.05 &&
    Math.abs(state.velocity) < 0.05
  ) {
    state.value = target;
    state.velocity = 0;
  }
}

/**
 * @param {number} size
 * @returns {string}
 */
function defaultArrowSvg(size) {
  return `
    <svg
      class="ab-cursor-figma-user__arrow"
      width="${size}"
      height="${size}"
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path d="M5 3 L23 14 L14 16 L11 24 Z" />
    </svg>
  `.trim();
}

/**
 * @param {HTMLElement | string} target Host element or selector
 * @param {Partial<typeof DEFAULTS>} options
 * @returns {{ destroy: () => void; setOptions: (next: object) => void }}
 */
function createCursorFigmaUser(target, options = {}) {
  const root =
    typeof target === "string" ? document.querySelector(target) : target;

  if (!root) {
    throw new Error("createCursorFigmaUser: root element not found");
  }

  const opts = { ...DEFAULTS, ...options };

  root.classList.add("ab-cursor-figma-user");
  root.dataset.animatebox = "cursor-figma-user";
  root.dataset.abBrand = "AnimateBox.dev";
  root.dataset.abHideCursor = opts.hideNativeCursor ? "true" : "false";

  const layer = document.createElement("div");
  layer.className = "ab-cursor-figma-user__layer";
  layer.setAttribute("aria-hidden", "true");

  const labelEl = document.createElement("div");
  labelEl.className = "ab-cursor-figma-user__label";
  const labelText = document.createElement("p");
  labelText.className = "ab-cursor-figma-user__label-text";
  labelEl.appendChild(labelText);

  const cursorEl = document.createElement("div");
  cursorEl.className = "ab-cursor-figma-user__cursor";

  layer.appendChild(labelEl);
  layer.appendChild(cursorEl);
  root.appendChild(layer);

  /** @type {{ value: number; velocity: number }} */
  const arrowX = { value: -9999, velocity: 0 };
  /** @type {{ value: number; velocity: number }} */
  const arrowY = { value: -9999, velocity: 0 };
  /** @type {{ value: number; velocity: number }} */
  const labelX = { value: -9999, velocity: 0 };
  /** @type {{ value: number; velocity: number }} */
  const labelY = { value: -9999, velocity: 0 };
  /** @type {{ value: number; velocity: number }} */
  const scale = { value: 1, velocity: 0 };
  /** @type {{ value: number; velocity: number }} */
  const tilt = { value: 0, velocity: 0 };

  let mouseTargetX = -9999;
  let mouseTargetY = -9999;
  let tiltTarget = 0;
  let hovering = false;
  let pressed = false;
  let isTouchDevice = false;
  let reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;
  let raf = 0;
  let lastTs = 0;
  let seeded = false;
  /** @type {{ x: number; y: number; t: number } | null} */
  let lastSample = null;

  function resolvedLabelOffset() {
    if (opts.labelOffsetUseDefault) {
      return { x: opts.size * 0.9, y: opts.size * 0.2 + 6 };
    }
    return { x: opts.labelOffsetX, y: opts.labelOffsetY };
  }

  function applyTheme() {
    root.style.setProperty("--ab-cfu-color", opts.color);
    root.style.setProperty("--ab-cfu-text", opts.textColor);
    root.style.setProperty("--ab-cfu-size", `${opts.size}px`);
    root.dataset.abHideCursor = opts.hideNativeCursor ? "true" : "false";
    labelText.textContent = opts.name;
    labelEl.hidden = !opts.showLabel;
    cursorEl.innerHTML = defaultArrowSvg(opts.size);
  }

  function syncTouchClass() {
    root.classList.toggle("is-touch", isTouchDevice);
  }

  function syncVisible() {
    const visible = !isTouchDevice && hovering;
    root.classList.toggle("is-visible", visible);
  }

  function getLocal(clientX, clientY) {
    const rect = root.getBoundingClientRect();
    return { x: clientX - rect.left, y: clientY - rect.top };
  }

  function onMove(event) {
    if (isTouchDevice) return;
    const { x, y } = getLocal(event.clientX, event.clientY);

    const now =
      typeof performance !== "undefined" ? performance.now() : Date.now();
    let vx = 0;
    let vy = 0;
    if (lastSample) {
      const dt = Math.max(1, now - lastSample.t);
      vx = ((x - lastSample.x) / dt) * 1000;
      vy = ((y - lastSample.y) / dt) * 1000;
    }
    lastSample = { x, y, t: now };

    mouseTargetX = x + opts.offsetX;
    mouseTargetY = y + opts.offsetY;

    // Snap springs on first sample so the cursor doesn't fly in from off-screen.
    if (!seeded) {
      arrowX.value = mouseTargetX;
      arrowX.velocity = 0;
      arrowY.value = mouseTargetY;
      arrowY.velocity = 0;
      labelX.value = mouseTargetX;
      labelX.velocity = 0;
      labelY.value = mouseTargetY;
      labelY.velocity = 0;
      seeded = true;
    }

    const speed = Math.hypot(vx, vy);
    const norm = Math.min(1, speed / 1500);
    const sign = vx === 0 ? 0 : vx > 0 ? 1 : -1;
    tiltTarget = sign * norm * opts.labelTiltStrength;
  }

  function onDown() {
    if (isTouchDevice) return;
    pressed = true;
  }

  function onUp() {
    pressed = false;
  }

  function onEnter() {
    if (isTouchDevice) return;
    hovering = true;
    syncVisible();
  }

  function onLeave() {
    hovering = false;
    lastSample = null;
    tiltTarget = 0;
    seeded = false;
    syncVisible();
  }

  function paint() {
    const lo = resolvedLabelOffset();
    const ax = arrowX.value;
    const ay = arrowY.value;
    const lx = labelX.value + lo.x;
    const ly = labelY.value + lo.y;
    const s = scale.value;
    const r = tilt.value;

    cursorEl.style.transform = `translate3d(${ax}px, ${ay}px, 0) scale(${s})`;
    labelEl.style.transform = `translate3d(${lx}px, ${ly}px, 0) rotate(${r}deg) scale(${s})`;
  }

  function tick(now) {
    const rawDt = lastTs ? (now - lastTs) / 1000 : 1 / 60;
    const dt = Math.min(0.033, Math.max(0.001, rawDt));
    lastTs = now;

    const scaleTarget = pressed ? opts.pressScale : 1;

    if (reducedMotion) {
      arrowX.value = mouseTargetX;
      arrowX.velocity = 0;
      arrowY.value = mouseTargetY;
      arrowY.velocity = 0;
      labelX.value = mouseTargetX;
      labelX.velocity = 0;
      labelY.value = mouseTargetY;
      labelY.velocity = 0;
      scale.value = scaleTarget;
      scale.velocity = 0;
      tilt.value = tiltTarget;
      tilt.velocity = 0;
    } else {
      stepSpring(
        arrowX,
        mouseTargetX,
        opts.arrowStiffness,
        opts.arrowDamping,
        opts.arrowMass,
        dt
      );
      stepSpring(
        arrowY,
        mouseTargetY,
        opts.arrowStiffness,
        opts.arrowDamping,
        opts.arrowMass,
        dt
      );
      stepSpring(
        labelX,
        mouseTargetX,
        opts.labelStiffness,
        opts.labelDamping,
        opts.labelMass,
        dt
      );
      stepSpring(
        labelY,
        mouseTargetY,
        opts.labelStiffness,
        opts.labelDamping,
        opts.labelMass,
        dt
      );
      stepSpring(
        scale,
        scaleTarget,
        opts.pressStiffness,
        opts.pressDamping,
        opts.pressMass,
        dt
      );
      stepSpring(
        tilt,
        tiltTarget,
        opts.tiltStiffness,
        opts.tiltDamping,
        opts.tiltMass,
        dt
      );
    }

    paint();
    raf = window.requestAnimationFrame(tick);
  }

  // --- touch detection -----------------------------------------------------
  /** @type {MediaQueryList | null} */
  let touchMql = null;
  /** @param {MediaQueryListEvent | MediaQueryList} [e] */
  const syncTouch = (e) => {
    if (!opts.hideOnTouch) {
      isTouchDevice = false;
    } else if (e && "matches" in e) {
      isTouchDevice = !!e.matches;
    } else if (touchMql) {
      isTouchDevice = !!touchMql.matches;
    }
    syncTouchClass();
    syncVisible();
  };

  if (typeof window !== "undefined" && window.matchMedia) {
    touchMql = window.matchMedia("(pointer: coarse)");
    syncTouch();
    if (touchMql.addEventListener) {
      touchMql.addEventListener("change", syncTouch);
    } else {
      // Legacy Safari
      touchMql.addListener?.(syncTouch);
    }
  }

  const motionMql = window.matchMedia("(prefers-reduced-motion: reduce)");
  /** @param {MediaQueryListEvent} event */
  const onMotion = (event) => {
    reducedMotion = event.matches;
  };
  motionMql.addEventListener?.("change", onMotion);

  applyTheme();
  syncVisible();

  root.addEventListener("mousemove", onMove);
  root.addEventListener("mousedown", onDown);
  root.addEventListener("mouseup", onUp);
  root.addEventListener("mouseenter", onEnter);
  root.addEventListener("mouseleave", onLeave);
  // Catch mouseup outside the host while pressed
  window.addEventListener("mouseup", onUp);

  raf = window.requestAnimationFrame(tick);

  return {
    setOptions(next = {}) {
      Object.assign(opts, next);
      applyTheme();
      if ("hideOnTouch" in next) syncTouch();
      syncVisible();
    },
    /**
     * Programmatic pointer sample (used by record harness).
     * @param {number} clientX
     * @param {number} clientY
     * @param {{ pressed?: boolean; hovering?: boolean }} [state]
     */
    setPointer(clientX, clientY, state = {}) {
      if (typeof state.hovering === "boolean") {
        hovering = state.hovering;
        syncVisible();
      } else if (!hovering) {
        hovering = true;
        syncVisible();
      }
      if (typeof state.pressed === "boolean") {
        pressed = state.pressed;
      }
      onMove({ clientX, clientY });
    },
    destroy() {
      window.cancelAnimationFrame(raf);
      root.removeEventListener("mousemove", onMove);
      root.removeEventListener("mousedown", onDown);
      root.removeEventListener("mouseup", onUp);
      root.removeEventListener("mouseenter", onEnter);
      root.removeEventListener("mouseleave", onLeave);
      window.removeEventListener("mouseup", onUp);
      motionMql.removeEventListener?.("change", onMotion);
      if (touchMql) {
        if (touchMql.removeEventListener) {
          touchMql.removeEventListener("change", syncTouch);
        } else {
          touchMql.removeListener?.(syncTouch);
        }
      }
      layer.remove();
      root.classList.remove("ab-cursor-figma-user", "is-visible", "is-touch");
      delete root.dataset.animatebox;
      delete root.dataset.abBrand;
      delete root.dataset.abHideCursor;
      root.style.removeProperty("--ab-cfu-color");
      root.style.removeProperty("--ab-cfu-text");
      root.style.removeProperty("--ab-cfu-size");
    },
  };
}

globalThis.createCursorFigmaUser = createCursorFigmaUser;
