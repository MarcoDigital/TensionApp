const elements = {
  tensionSeconds: document.getElementById("tensionSeconds"),
  releaseSeconds: document.getElementById("releaseSeconds"),
  repsPerRound: document.getElementById("repsPerRound"),
  roundsTotal: document.getElementById("roundsTotal"),
  restSeconds: document.getElementById("restSeconds"),
  startButton: document.getElementById("startButton"),
  resetButton: document.getElementById("resetButton"),
  pauseButton: document.getElementById("pauseButton"),
  skipButton: document.getElementById("skipButton"),
  activeSessionCard: document.getElementById("activeSessionCard"),
  roundStatus: document.getElementById("roundStatus"),
  repStatus: document.getElementById("repStatus"),
  phaseStatus: document.getElementById("phaseStatus"),
  timerDisplay: document.getElementById("timerDisplay"),
  instructionLead: document.getElementById("instructionLead"),
  instructionText: document.getElementById("instructionText"),
  progressCircle: document.getElementById("progressCircle"),
};

const ringLength = 326.73;

const phaseConfig = {
  tension: {
    label: "Tension",
    lead: "Tense your lower body, core, chest, and arms together.",
    detail: "Maintain strong muscle tension while breathing steadily. You should feel engaged, not strained.",
    color: "#be5a2b",
  },
  prepare: {
    label: "Get Ready",
    lead: "Move into position. The first rep starts in 5 seconds.",
    detail: "Scroll to the timer, set your posture, and prepare to tense your large muscle groups together.",
    color: "#8d3d17",
  },
  release: {
    label: "Release",
    lead: "Release all muscles and let the body soften.",
    detail: "Drop the tension fully, keep breathing, and prepare for the next rep without rushing.",
    color: "#2f6c58",
  },
  rest: {
    label: "Round Rest",
    lead: "Take a short recovery break before the next round.",
    detail: "Shake out your arms and legs, reset posture, and get ready for the next tension cycle.",
    color: "#5f6470",
  },
  complete: {
    label: "Complete",
    lead: "Session complete.",
    detail: "You finished the full applied tension practice. Rest for a moment and restart if you want another round.",
    color: "#8d3d17",
  },
  idle: {
    label: "Ready",
    lead: "Press start when you are ready.",
    detail: "Sit or stand safely. Tense your arms, chest, core, glutes, and legs together, then fully release.",
    color: "#be5a2b",
  },
};

const state = {
  running: false,
  paused: false,
  round: 0,
  rep: 0,
  phase: "idle",
  phaseDuration: 0,
  remaining: 0,
  intervalId: null,
  config: getConfig(),
};

function getConfig() {
  return {
    tensionSeconds: normalizeValue(elements.tensionSeconds, 5, 30),
    releaseSeconds: normalizeValue(elements.releaseSeconds, 5, 30),
    repsPerRound: normalizeValue(elements.repsPerRound, 2, 10),
    roundsTotal: normalizeValue(elements.roundsTotal, 1, 6),
    restSeconds: normalizeValue(elements.restSeconds, 10, 90),
  };
}

function normalizeValue(input, min, max) {
  const parsed = Number.parseInt(input.value, 10);
  const safe = Number.isFinite(parsed) ? parsed : min;
  const clamped = Math.min(max, Math.max(min, safe));
  input.value = String(clamped);
  return clamped;
}

function formatTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function updateProgress() {
  const duration = Math.max(state.phaseDuration, 1);
  const progress = (duration - state.remaining) / duration;
  const dashOffset = ringLength * (1 - progress);
  elements.progressCircle.style.strokeDashoffset = String(dashOffset);
}

function renderPhaseText() {
  const config = phaseConfig[state.phase];
  elements.phaseStatus.textContent = config.label;
  elements.instructionLead.textContent = config.lead;
  elements.instructionText.textContent = config.detail;
  elements.progressCircle.style.stroke = config.color;
}

function renderStatus() {
  const roundsTotal = state.config.roundsTotal;
  const repsPerRound = state.config.repsPerRound;
  elements.roundStatus.textContent = `${Math.min(state.round, roundsTotal)} / ${roundsTotal}`;

  const currentRep = state.phase === "rest" || state.phase === "complete" || state.phase === "idle"
    ? state.rep
    : Math.max(state.rep, 1);

  elements.repStatus.textContent = `${Math.min(currentRep, repsPerRound)} / ${repsPerRound}`;
  elements.timerDisplay.textContent = formatTime(state.remaining);
  renderPhaseText();
  updateProgress();
}

function setControlsDisabled(disabled) {
  [
    elements.tensionSeconds,
    elements.releaseSeconds,
    elements.repsPerRound,
    elements.roundsTotal,
    elements.restSeconds,
  ].forEach((input) => {
    input.disabled = disabled;
  });
}

function clearTimer() {
  if (state.intervalId) {
    window.clearInterval(state.intervalId);
    state.intervalId = null;
  }
}

function setPhase(phase, duration) {
  state.phase = phase;
  state.phaseDuration = duration;
  state.remaining = duration;
  renderStatus();
}

function beginTicking() {
  clearTimer();
  state.intervalId = window.setInterval(() => {
    if (state.paused) {
      return;
    }

    if (state.remaining > 0) {
      state.remaining -= 1;
      renderStatus();
      return;
    }

    advanceSession();
  }, 1000);
}

function startSession() {
  state.config = getConfig();
  state.running = true;
  state.paused = false;
  state.round = 1;
  state.rep = 1;
  setControlsDisabled(true);
  elements.pauseButton.disabled = false;
  elements.skipButton.disabled = false;
  elements.pauseButton.textContent = "Pause";
  elements.activeSessionCard.scrollIntoView({ behavior: "smooth", block: "start" });
  setPhase("prepare", 5);
  beginTicking();
}

function advanceSession() {
  const { repsPerRound, roundsTotal, tensionSeconds, releaseSeconds, restSeconds } = state.config;

  if (state.phase === "prepare") {
    setPhase("tension", tensionSeconds);
    return;
  }

  if (state.phase === "tension") {
    setPhase("release", releaseSeconds);
    return;
  }

  if (state.phase === "release") {
    if (state.rep < repsPerRound) {
      state.rep += 1;
      setPhase("tension", tensionSeconds);
      return;
    }

    if (state.round < roundsTotal) {
      setPhase("rest", restSeconds);
      return;
    }

    completeSession();
    return;
  }

  if (state.phase === "rest") {
    state.round += 1;
    state.rep = 1;
    setPhase("tension", tensionSeconds);
  }
}

function completeSession() {
  clearTimer();
  state.running = false;
  state.paused = false;
  state.phase = "complete";
  state.phaseDuration = 1;
  state.remaining = 0;
  elements.pauseButton.disabled = true;
  elements.skipButton.disabled = true;
  setControlsDisabled(false);
  renderStatus();
}

function resetSession() {
  clearTimer();
  state.running = false;
  state.paused = false;
  state.round = 0;
  state.rep = 0;
  state.phase = "idle";
  state.phaseDuration = 1;
  state.remaining = 0;
  state.config = getConfig();
  elements.pauseButton.disabled = true;
  elements.skipButton.disabled = true;
  elements.pauseButton.textContent = "Pause";
  setControlsDisabled(false);
  renderStatus();
}

function togglePause() {
  if (!state.running) {
    return;
  }

  state.paused = !state.paused;
  elements.pauseButton.textContent = state.paused ? "Resume" : "Pause";
  elements.phaseStatus.textContent = state.paused ? "Paused" : phaseConfig[state.phase].label;
  if (state.paused) {
    elements.instructionLead.textContent = "Session paused.";
    elements.instructionText.textContent = "Resume when you are ready to continue the current step.";
  } else {
    renderPhaseText();
  }
}

function skipStep() {
  if (!state.running) {
    return;
  }

  advanceSession();
}

elements.startButton.addEventListener("click", () => {
  if (state.running) {
    return;
  }

  startSession();
});

elements.resetButton.addEventListener("click", resetSession);
elements.pauseButton.addEventListener("click", togglePause);
elements.skipButton.addEventListener("click", skipStep);

[
  elements.tensionSeconds,
  elements.releaseSeconds,
  elements.repsPerRound,
  elements.roundsTotal,
  elements.restSeconds,
].forEach((input) => {
  input.addEventListener("change", () => {
    state.config = getConfig();
    renderStatus();
  });
});

resetSession();
