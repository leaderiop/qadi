/**
 * Interactive behavior for the Qadi landing page.
 *
 * Plain DOM manipulation over server-rendered markup. The landing has exactly two moving regions, the hero code
 * walkthrough and the architecture scenarios, each with one pause control; everything else on the page is static.
 *
 * The hero code and the architecture diagram are rendered on the server, and
 * the script mutates only the properties that change per tick — an earlier version
 * reassigned `innerHTML` on every timer tick, which reflows the whole
 * subtree every 2-4.5s. Both regions pause via
 * IntersectionObserver/visibilitychange while off-screen instead of running
 * for the page's entire lifetime regardless of scroll position or tab visibility.
 */
import { arch, stepInfo } from "../data/landing-content.js";

const prefersReducedMotion = () =>
  window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Runs `onShow`/`onHide` as one or more elements enter/leave the viewport
// (any of them counts as "visible") and as the tab is backgrounded/restored.
// Shared by every section that auto-cycles on a timer or an animation loop,
// so only the section a reader is actually looking at is ever moving.
function gateByVisibility(els, { onShow, onHide }) {
  const targets = Array.isArray(els) ? els : [els];
  const visible = new Set();

  function apply() {
    if (visible.size > 0 && document.visibilityState === "visible") onShow();
    else onHide();
  }

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      });
      apply();
    },
    { threshold: 0 },
  );
  targets.forEach((el) => io.observe(el));
  document.addEventListener("visibilitychange", apply);
}

const DIM_BORDER = "1px solid oklch(1 0 0 / 0.1)";

// ---------------------------------------------------------------------------
// Pause controls (one per animated region, LAND-03)
// ---------------------------------------------------------------------------

/** The region's one pause control: hidden in the HTML so a visitor without scripts is never offered one. */
function pauseControlFor(region) {
  return document.querySelector(`[data-pause-for="${region}"]`);
}

/**
 * Shows a region's state on its pause control: the accessible name, the visible word and the icon. A toggle button
 * changes either its name or its pressed state and not both, so `aria-pressed` is never set here.
 */
function showPaused(control, paused) {
  control.setAttribute("aria-label", `${paused ? "Play" : "Pause"} ${control.dataset.what}`);
  control.dataset.state = paused ? "paused" : "playing";
  const word = control.querySelector(".pc-word");
  if (word) word.textContent = paused ? "Play" : "Pause";
}

// ---------------------------------------------------------------------------
// Code walkthrough (hero panel)
// ---------------------------------------------------------------------------

const codeState = { step: 0, timer: null, paused: false, lineEls: [], dotEls: [] };

// The listing and the first step's caption are in the server HTML; this only moves the lit step.
function renderCodeStep() {
  const active = codeState.step + 1;
  codeState.lineEls.forEach((el) => el.toggleAttribute("data-lit", Number(el.dataset.step) === active));

  const info = stepInfo[codeState.step];
  const capNum = document.getElementById("cap-num");
  const capTitle = document.getElementById("cap-title");
  const capBody = document.getElementById("cap-body");
  if (capNum) capNum.textContent = info.n;
  if (capTitle) capTitle.textContent = info.title;
  if (capBody) capBody.textContent = info.body;

  codeState.dotEls.forEach((dot, i) => {
    if (i === codeState.step) dot.setAttribute("aria-current", "step");
    else dot.removeAttribute("aria-current");
  });
}

function startCycle() {
  clearInterval(codeState.timer);
  if (codeState.paused) return;
  const secs = 4.5;
  codeState.timer = setInterval(() => {
    codeState.step = (codeState.step + 1) % stepInfo.length;
    renderCodeStep();
    // One unattended pass through all four steps is enough to have
    // narrated the whole walkthrough once; pause there instead of repeating
    // it indefinitely. A reader who wants the loop back presses Play.
    if (codeState.step === 0) setCodePaused(true);
  }, secs * 1000);
}

// The hero code walkthrough and the architecture trace below (see
// `initArchitecture`) both auto-advance once visible; each has its own pause
// control so a visitor can stop the motion without an OS-level setting
// (WCAG 2.2.2).
function setCodePaused(paused) {
  codeState.paused = paused;
  if (paused) {
    clearInterval(codeState.timer);
  } else {
    startCycle();
  }
  const control = pauseControlFor("hero-walkthrough");
  if (control) showPaused(control, paused);
}

function initCodeWalkthrough() {
  const region = document.getElementById("hero-walkthrough");
  const control = pauseControlFor("hero-walkthrough");
  if (!region || !control) return;
  codeState.lineEls = Array.from(region.querySelectorAll(".line"));
  codeState.dotEls = Array.from(region.querySelectorAll(".step-dot"));
  // Under reduced motion the region starts paused with everything shown, and pressing play is a visitor's choice.
  codeState.paused = prefersReducedMotion();

  codeState.dotEls.forEach((dot, i) => {
    dot.addEventListener("click", () => {
      codeState.step = i;
      renderCodeStep();
      // Choosing a step is a visitor's choice to read it: the walkthrough stops there.
      setCodePaused(true);
    });
  });
  control.addEventListener("click", () => setCodePaused(!codeState.paused));
  control.hidden = false;
  showPaused(control, codeState.paused);
  // Gated on the panel, so the walkthrough only moves while a reader is looking at it. Off-screen is a performance
  // rule: it changes nothing on the control.
  gateByVisibility(region, { onShow: startCycle, onHide: () => clearInterval(codeState.timer) });
}

// ---------------------------------------------------------------------------
// Copy-to-clipboard (install command)
// ---------------------------------------------------------------------------

function initCopyInstall() {
  const btn = document.getElementById("copy-install");
  if (!btn) return;
  // A screen reader does not reliably announce an aria-live update on the
  // element the user's own focus is currently sitting on (reproduced on
  // VoiceOver/Safari), so the status text is announced through a separate
  // `role="status"` region instead of an aria-live attribute on the button
  // whose own text it mutates.
  const status = document.getElementById("copy-install-status");
  const announce = (text) => {
    if (status) status.textContent = text;
  };
  // SC 2.5.3 (Label in Name): a control's accessible name must contain its
  // visible text. `aria-label` stayed fixed at "Copy install command" while
  // the button's own visible text cycled through "copied ✓"/"copy failed" —
  // correct at rest, briefly out of sync with what was on screen. Setting
  // both together keeps the label true to whichever state is currently
  // showing, not just the default one.
  const setState = (label, text) => {
    btn.setAttribute("aria-label", label);
    btn.textContent = text;
  };
  let timeout;
  const reset = () => {
    clearTimeout(timeout);
    timeout = setTimeout(() => {
      setState("Copy install command", "copy");
    }, 1600);
  };
  btn.addEventListener("click", () => {
    // The text is the button's `data-copy`, rendered from the same value as the visible command.
    const command = btn.dataset.copy;
    if (!navigator.clipboard || !command) {
      setState("Copy install command failed", "copy failed");
      announce("Copy failed");
      reset();
      return;
    }
    navigator.clipboard.writeText(command).then(
      () => {
        setState("Copied install command", "copied ✓");
        announce("Install command copied to clipboard");
        reset();
      },
      () => {
        setState("Copy install command failed", "copy failed");
        announce("Copy failed");
        reset();
      },
    );
  });
}

// ---------------------------------------------------------------------------
// Architecture walkthrough
// ---------------------------------------------------------------------------

// Scenario 1 at its last step is what the server rendered, so that is where the state starts.
const archState = { aStep: 4, aScen: 0, pinned: null, timer: null, diagramRefs: null, traceRefs: null, paused: false, toured: new Set() };
const traceAnimState = { lastScen: 0, lastStep: 4 };

function updateChip({ wrap, valEl }, val, active) {
  valEl.textContent = val;
  wrap.style.border = active ? "1px solid oklch(0.72 0.15 195 / 0.7)" : DIM_BORDER;
  wrap.style.boxShadow = active ? "0 0 20px oklch(0.72 0.15 195 / 0.25)" : "none";
}

function updateArrow(el, active) {
  el.style.color = active ? "oklch(0.78 0.13 195)" : "oklch(0.6 0.01 260)";
}

function updateSvcRow({ row, statusEl }, idx, result, s) {
  const running = s === idx;
  const done = s > idx;
  const status = running ? ["… evaluating", "oklch(0.82 0.13 195)"] : done ? result : ["· pending", "oklch(0.6 0.01 260)"];
  row.style.background = running ? "oklch(0.72 0.15 195 / 0.12)" : "oklch(0.17 0.014 260)";
  row.style.border = running ? "1px solid oklch(0.72 0.15 195 / 0.5)" : "1px solid transparent";
  statusEl.textContent = status[0];
  statusEl.style.color = status[1];
}

// Only the verdict actually reached is colored; every other state reads as
// neutral text at full opacity rather than a dimmed tint of the verdict hue,
// so the losing/pending chip stays legible (WCAG AA) instead of relying on
// low opacity to de-emphasize it.
function updateDecChip(el, isAllow, sc, s) {
  const decided = s >= 3;
  const winner = decided && sc.allow === isAllow;
  const col = isAllow ? "0.75 0.14 150" : "0.65 0.16 25";
  el.style.color = winner ? `oklch(${col})` : "oklch(0.6 0.01 260)";
  el.style.background = winner ? `oklch(${col} / 0.14)` : "oklch(0.13 0.012 260)";
  el.style.border = winner ? `1px solid oklch(${col} / 0.7)` : DIM_BORDER;
  el.style.boxShadow = winner ? `0 0 20px oklch(${col} / 0.25)` : "none";
}

// Collects the diagram `Architecture.astro` rendered into the refs the updaters below write to.
function readArchDiagram(container) {
  const at = (key) => container.querySelector(`[data-arch="${key}"]`);
  const chip = (key) => ({ wrap: at(key), valEl: at(key).querySelector("[data-arch-val]") });
  const svc = (key) => ({ row: at(key), statusEl: at(key).querySelector("[data-arch-status]") });
  const outBox = at("outBox");
  return {
    subjectChip: chip("subjectChip"),
    resourceChip: chip("resourceChip"),
    policyChip: chip("policyChip"),
    arrow1: at("arrow1"),
    evalBox: at("evalBox"),
    svc1: svc("svc1"),
    svc2: svc("svc2"),
    arrow2: at("arrow2"),
    allowChip: at("allowChip"),
    denyChip: at("denyChip"),
    arrow3: at("arrow3"),
    outBox,
    outMain: outBox.querySelector("[data-arch-out]"),
    outDetail: outBox.querySelector("[data-arch-detail]"),
  };
}

function updateArchDiagram(refs, sc, s) {
  updateChip(refs.subjectChip, sc.subject, s === 0);
  updateChip(refs.resourceChip, "doc-1", s === 0);
  updateChip(refs.policyChip, "canReadTitle", s === 0);
  updateArrow(refs.arrow1, s === 1);

  const evalActive = s === 1 || s === 2;
  refs.evalBox.style.border = evalActive ? "1px solid oklch(0.72 0.15 195 / 0.6)" : "1px solid oklch(0.72 0.15 195 / 0.25)";
  refs.evalBox.style.boxShadow = evalActive ? "0 0 20px oklch(0.72 0.15 195 / 0.25)" : "none";
  updateSvcRow(refs.svc1, 1, sc.svc1, s);
  updateSvcRow(refs.svc2, 2, sc.svc2, s);

  updateArrow(refs.arrow2, s === 3);
  updateDecChip(refs.allowChip, true, sc, s);
  updateDecChip(refs.denyChip, false, sc, s);

  updateArrow(refs.arrow3, s === 4);
  const outDone = s >= 4;
  const outColor = sc.out[2];
  refs.outBox.style.border = outDone ? `1px solid ${outColor.replace(")", " / 0.6)")}` : DIM_BORDER;
  refs.outBox.style.boxShadow = outDone ? `0 0 20px ${outColor.replace(")", " / 0.25)")}` : "none";
  refs.outMain.textContent = outDone ? sc.out[0] : "enforceProjected — awaiting decision";
  refs.outMain.style.color = outDone ? outColor : "oklch(0.6 0.01 260)";
  refs.outDetail.textContent = outDone ? sc.out[1] : "";
  refs.outDetail.style.display = outDone ? "block" : "none";
}

// Every `arch` scenario carries exactly 5 trace lines, all of them in the server HTML.
function readArchTrace(container) {
  return { lineEls: Array.from(container.querySelectorAll("[data-arch-line]")) };
}

function updateArchTrace(refs, sc, s, scen) {
  const scenChanged = scen !== traceAnimState.lastScen;
  refs.lineEls.forEach((el, i) => {
    if (i > s) {
      el.style.display = "none";
      return;
    }
    el.textContent = sc.trace[i][0];
    el.style.color = sc.trace[i][1];
    el.style.display = "block";
    // Only the newly-revealed line (or every visible line right after a
    // scenario switch) replays the type-in animation — not every already-
    // shown line on every tick, which is what a full innerHTML rebuild did.
    if (scenChanged || i > traceAnimState.lastStep) {
      el.style.animation = "none";
      void el.offsetWidth;
      el.style.animation = "traceIn 0.35s ease both";
    }
  });
  traceAnimState.lastScen = scen;
  traceAnimState.lastStep = s;
}

function renderArchCaption() {
  const sc = arch[archState.aScen];
  const caption = document.getElementById("arch-caption");
  if (caption) caption.textContent = sc.caps[archState.aStep];
}

function renderArchScenarioButtons() {
  document.querySelectorAll(".arch-scen-btn").forEach((btn, i) => {
    const active = i === archState.aScen;
    const pinned = i === archState.pinned;
    btn.style.background = active ? "oklch(0.72 0.15 195 / 0.15)" : "transparent";
    btn.style.borderColor = active ? "oklch(0.72 0.15 195 / 0.6)" : "oklch(1 0 0 / 0.15)";
    btn.style.borderWidth = pinned ? "1.5px" : "1px";
    btn.style.color = active ? "oklch(0.85 0.1 195)" : "oklch(0.6 0.01 260)";
    btn.setAttribute("aria-pressed", String(pinned));
  });
}

function renderArch() {
  const sc = arch[archState.aScen];
  const s = archState.aStep;
  if (archState.diagramRefs) updateArchDiagram(archState.diagramRefs, sc, s);
  if (archState.traceRefs) updateArchTrace(archState.traceRefs, sc, s, archState.aScen);
  renderArchCaption();
  renderArchScenarioButtons();
}

const ARCH_STEP_MS = 3800;

function startArch() {
  clearTimeout(archState.timer);
  if (archState.paused) return;
  const tick = () => {
    if (archState.aStep >= 4) {
      // A pinned scenario replays on loop instead of handing off to the next
      // one — "pin" would otherwise be a lie the auto-advance overrides
      // after every click.
      if (archState.pinned === null) {
        archState.toured.add(archState.aScen);
        // Once every scenario has had one unattended full pass, stop rather
        // than tour them again: a trace that keeps rewriting itself for as
        // long as the diagram stays in view is motion nobody asked for. A
        // pinned scenario is exempt because pinning is already an explicit
        // request to keep watching that one replay.
        if (archState.toured.size >= arch.length) {
          setArchPaused(true);
          return;
        }
        archState.aScen = (archState.aScen + 1) % arch.length;
      }
      archState.aStep = 0;
    } else {
      archState.aStep += 1;
    }
    renderArch();
    archState.timer = setTimeout(tick, ARCH_STEP_MS);
  };
  archState.timer = setTimeout(tick, ARCH_STEP_MS);
}

function setArchPaused(paused) {
  archState.paused = paused;
  if (paused) {
    clearTimeout(archState.timer);
    // A paused trace is a complete one: every trace row and the closing
    // caption are shown, not the rows reached so far.
    archState.aStep = 4;
    renderArch();
  } else {
    // Pressing play after the tour cap above stopped the loop should give a
    // fresh full tour, not immediately re-trigger the cap on the very next
    // step-wrap because `toured` was already full from the last pass.
    archState.toured = new Set();
    startArch();
  }
  const control = pauseControlFor("arch-scenarios");
  if (control) showPaused(control, paused);
}

function initArchitecture() {
  const diagram = document.getElementById("arch-diagram");
  const trace = document.getElementById("arch-trace");
  const caption = document.getElementById("arch-caption");
  const control = pauseControlFor("arch-scenarios");
  if (!diagram || !trace || !control) return;
  archState.diagramRefs = readArchDiagram(diagram);
  archState.traceRefs = readArchTrace(trace);
  // Under reduced motion the region starts paused with everything shown, and pressing play is a visitor's choice.
  archState.paused = prefersReducedMotion();

  document.querySelectorAll(".arch-scen-btn").forEach((btn, i) => {
    btn.addEventListener("click", () => {
      archState.pinned = archState.pinned === i ? null : i;
      archState.aScen = i;
      archState.aStep = archState.paused ? 4 : 0;
      archState.toured = new Set();
      // The trace and caption announce themselves only once a visitor has pinned a scenario: a trace that rewrites
      // itself on a timer must not talk over a screen-reader user.
      for (const el of [trace, caption]) {
        if (!el) continue;
        if (archState.pinned === null) el.removeAttribute("aria-live");
        else el.setAttribute("aria-live", "polite");
      }
      renderArch();
      startArch();
    });
  });
  control.addEventListener("click", () => setArchPaused(!archState.paused));
  control.hidden = false;
  showPaused(control, archState.paused);
  renderArch();

  // Gated on the diagram specifically, not the whole `#architecture`
  // section: on a mobile-width single-column stack the section stays
  // "intersecting" long after the diagram has scrolled off, which let the
  // trace advance to a step the reader had never seen the diagram reach.
  // Gating on the diagram means the animation freezes the instant it leaves
  // view and resumes from wherever it left off once it's back. It changes
  // nothing on the control: off-screen is a performance rule, not a pause.
  gateByVisibility(diagram, { onShow: startArch, onHide: () => clearTimeout(archState.timer) });
}

// ---------------------------------------------------------------------------
// Scroll progress bar (nav top border)
// ---------------------------------------------------------------------------

function initScrollProgress() {
  const progressEl = document.getElementById("scroll-progress");
  if (!progressEl) return;
  // `transform: scaleX()` instead of `.style.width` — this codebase's own
  // bar-fill animations already avoid layout-triggering writes
  // the same way; this was the one holdout, measured at a genuinely cheap
  // 0.3-0.8ms per call but still worth matching. rAF-batched so a burst of
  // native scroll events collapses to at most one write per frame.
  let ticking = false;
  const apply = () => {
    ticking = false;
    const d = document.documentElement;
    const st = d.scrollTop || document.body.scrollTop || 0;
    const max = Math.max(d.scrollHeight, document.body.scrollHeight) - d.clientHeight;
    if (max > 0) progressEl.style.transform = `scaleX(${st / max})`;
  };
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(apply);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  apply();
}

// ---------------------------------------------------------------------------
// Footer in-page anchors (Roadmap and the explore column)
// ---------------------------------------------------------------------------

// The only legitimate use of smooth-scrolling on this page — everything else
// relies on ordinary wheel/trackpad scrolling, which a global
// `scroll-behavior: smooth` on `html` used to intercept (see landing.css).
// Scoped here instead, so these deliberate jumps stay smooth without
// fighting the reader's own scroll input everywhere else.
function initFooterAnchors() {
  document.querySelectorAll('a[href^="#"]:not([href="#main-content"])').forEach((link) => {
    link.addEventListener("click", (e) => {
      const target = document.querySelector(link.getAttribute("href"));
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
      // Every numbered section carries `tabindex="-1"` specifically so a
      // keyboard/screen-reader user who jumps here lands in the new content
      // rather than keeping focus back on the link that was just activated —
      // `scrollIntoView` alone moves the viewport, never the focus.
      target.focus({ preventScroll: true });
    });
  });
}

// ---------------------------------------------------------------------------
// Section-index rail — jump-to-section plus a live scroll-spy. The rail's
// own markup and its `data-section` ids come from `pageSections` in
// landing-content.js (index.astro renders the buttons from the same list),
// so this file never hand-repeats the section order a third time.
// ---------------------------------------------------------------------------

function initSectionRail() {
  const dots = document.querySelectorAll(".section-rail-dot");
  if (!dots.length) return;

  dots.forEach((dot) => {
    dot.addEventListener("click", () => {
      const target = document.getElementById(dot.dataset.section);
      if (!target) return;
      target.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
      target.focus({ preventScroll: true });
    });
  });

  const sections = Array.from(dots)
    .map((dot) => document.getElementById(dot.dataset.section))
    .filter(Boolean);
  if (!sections.length) return;

  const setActive = (id) => {
    dots.forEach((dot) => dot.setAttribute("aria-current", String(dot.dataset.section === id)));
  };
  const clearActive = () => {
    dots.forEach((dot) => dot.setAttribute("aria-current", "false"));
  };

  // A section counts as "current" once it has crossed a fixed reading line
  // near the top of the viewport, not merely once any pixel of it is on
  // screen — every section on this page runs 500-1500px tall, so naive
  // full-page intersection would keep two or three of them "visible", and
  // therefore ambiguous, at once. `intersecting` tracks every section
  // currently past that line (`rootMargin` shrinks the observed viewport
  // down to a thin band 15-20% from the top); the *last* one in page order
  // among them is the one actually sitting under the line right now.
  const intersecting = new Set();
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) intersecting.add(en.target);
        else intersecting.delete(en.target);
      });
      if (!intersecting.size) {
        // Nothing is under the reading line right now — either above the
        // very first section (still in the hero) or below the very
        // last one. Only the first case should clear the rail: a reader who
        // scrolls back up past #problem before ever reaching it hasn't
        // "returned to" whatever was last current, they've left every
        // section behind, and the rail previously kept pointing at it
        // (a critique reproduced this scrolling `dag` (07) into view, then
        // straight back to the top — the rail stayed on "07 · roles" at
        // scroll position 0). Below the last section there is nothing to
        // clear to instead, so the last-current section staying lit is the
        // more useful reading of "you're past everything this rail tracks."
        const first = sections[0];
        if (first && first.getBoundingClientRect().top > 0) clearActive();
        return;
      }
      const current = sections.filter((s) => intersecting.has(s)).at(-1);
      if (current) setActive(current.id);
    },
    { rootMargin: "-15% 0px -80% 0px", threshold: 0 },
  );
  sections.forEach((sec) => io.observe(sec));
}

// ---------------------------------------------------------------------------
// Scroll-reveal
// ---------------------------------------------------------------------------

function initReveals() {
  document.body.classList.add("reveal-armed");
  const els = document.querySelectorAll(".reveal");
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add("in-view");
          io.unobserve(en.target);
        }
      });
    },
    { threshold: 0.1, rootMargin: "0px 0px -40px 0px" },
  );
  els.forEach((el) => io.observe(el));
}

// A visitor who turns reduced motion on while the page is open stops both moving regions at once, as the setting does at
// load; turning it off again changes nothing, since pressing play is the visitor's choice.
function initReducedMotionChange() {
  if (!window.matchMedia) return;
  window.matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", (event) => {
    if (!event.matches) return;
    if (!codeState.paused) setCodePaused(true);
    if (!archState.paused && archState.diagramRefs !== null) setArchPaused(true);
  });
}

// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------

function boot() {
  initCodeWalkthrough();
  initCopyInstall();
  initArchitecture();
  initScrollProgress();
  initFooterAnchors();
  initSectionRail();
  initReveals();
  initReducedMotionChange();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot);
} else {
  boot();
}
