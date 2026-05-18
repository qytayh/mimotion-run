const MAX_STEP = 98800;
const MIN_SUBMIT_DELAY_MS = 5 * 60 * 1000;
const MAX_SUBMIT_DELAY_MS = 15 * 60 * 1000;

const els = {
  form: document.querySelector("#submitForm"),
  user: document.querySelector("#userInput"),
  password: document.querySelector("#passwordInput"),
  step: document.querySelector("#stepInput"),
  submitBtn: document.querySelector("#submitBtn"),
  result: document.querySelector("#resultText"),
  health: document.querySelector("#healthState"),
  today: document.querySelector("#todayLabel"),
  currentSteps: document.querySelector("#currentSteps"),
  targetSteps: document.querySelector("#targetSteps"),
  simState: document.querySelector("#simState"),
  canvas: document.querySelector("#walkCanvas"),
  start: document.querySelector("#startInput"),
  pace: document.querySelector("#paceInput"),
  speed: document.querySelector("#speedInput"),
  delta: document.querySelector("#deltaInput"),
  paceValue: document.querySelector("#paceValue"),
  speedValue: document.querySelector("#speedValue"),
  deltaValue: document.querySelector("#deltaValue"),
  autoSubmit: document.querySelector("#autoSubmitInput"),
  startBtn: document.querySelector("#startBtn"),
  pauseBtn: document.querySelector("#pauseBtn"),
  resetBtn: document.querySelector("#resetBtn"),
  useCurrentBtn: document.querySelector("#useCurrentBtn"),
};

const state = {
  running: false,
  current: 0,
  target: 12000,
  lastTick: 0,
  rafId: 0,
  points: [],
  submittedAtTarget: false,
  lastSubmitAt: 0,
  nextSubmitAt: 0,
  lastSubmittedStep: 0,
  submitting: false,
  queuedSubmit: null,
};

const fmt = new Intl.NumberFormat("zh-CN");

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function numberFrom(input, fallback = 0) {
  const value = Number.parseInt(input.value, 10);
  return Number.isFinite(value) ? value : fallback;
}

function setStatus(el, text, mode = "") {
  el.textContent = text;
  el.classList.toggle("running", mode === "running");
  el.classList.toggle("error", mode === "error");
}

function syncTarget() {
  state.target = clamp(numberFrom(els.step, 12000), 1, MAX_STEP);
  els.step.value = state.target;
  els.targetSteps.textContent = fmt.format(state.target);
}

function updateReadout() {
  const current = Math.round(state.current);
  els.currentSteps.textContent = fmt.format(current);
}

function canSubmitCredentials() {
  return els.user.value.trim() && els.password.value;
}

function randomSubmitDelay() {
  return MIN_SUBMIT_DELAY_MS + Math.random() * (MAX_SUBMIT_DELAY_MS - MIN_SUBMIT_DELAY_MS);
}

function scheduleNextSubmit(from = performance.now()) {
  state.nextSubmitAt = from + randomSubmitDelay();
}

function draw() {
  const canvas = els.canvas;
  const ctx = canvas.getContext("2d");
  const width = canvas.width;
  const height = canvas.height;
  const pad = 28;
  const baseY = height - 42;

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#eef3ed";
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = "#d3ddd3";
  ctx.lineWidth = 1;
  for (let i = 0; i < 6; i += 1) {
    const y = pad + i * ((baseY - pad) / 5);
    ctx.beginPath();
    ctx.moveTo(pad, y);
    ctx.lineTo(width - pad, y);
    ctx.stroke();
  }

  const progress = state.target > 0 ? clamp(state.current / state.target, 0, 1) : 0;
  const runnerX = pad + (width - pad * 2) * progress;

  ctx.strokeStyle = "#16845b";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(pad, baseY);
  state.points.forEach((point, index) => {
    const x = pad + (width - pad * 2) * point.progress;
    const y = baseY - Math.sin(index * 0.7) * 18 - point.lift;
    ctx.lineTo(x, y);
  });
  ctx.lineTo(runnerX, baseY - 18);
  ctx.stroke();

  ctx.strokeStyle = "#e5a72f";
  ctx.lineWidth = 3;
  for (let i = 0; i < 7; i += 1) {
    const x = runnerX - i * 22;
    if (x < pad) continue;
    const y = baseY + 14 + (i % 2) * 6;
    ctx.beginPath();
    ctx.ellipse(x, y, 8, 3, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = "#0f6f62";
  ctx.beginPath();
  ctx.arc(runnerX, baseY - 42, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#0f6f62";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(runnerX, baseY - 30);
  ctx.lineTo(runnerX - 8, baseY - 8);
  ctx.moveTo(runnerX - 4, baseY - 22);
  ctx.lineTo(runnerX - 22, baseY - 18);
  ctx.moveTo(runnerX - 4, baseY - 10);
  ctx.lineTo(runnerX - 24, baseY + 4);
  ctx.moveTo(runnerX - 4, baseY - 10);
  ctx.lineTo(runnerX + 16, baseY + 4);
  ctx.stroke();

  ctx.fillStyle = "#1e2522";
  ctx.font = "700 18px Inter, Arial";
  ctx.fillText(`${Math.round(progress * 100)}%`, pad, 30);
}

function addPoint() {
  const progress = state.target > 0 ? clamp(state.current / state.target, 0, 1) : 0;
  const last = state.points[state.points.length - 1];
  if (!last || progress - last.progress > 0.018) {
    state.points.push({ progress, lift: Math.random() * 20 });
    state.points = state.points.slice(-42);
  }
}

function tick(now) {
  if (!state.running) return;

  if (!state.lastTick) state.lastTick = now;
  const seconds = Math.min((now - state.lastTick) / 1000, 0.25);
  state.lastTick = now;

  const pace = numberFrom(els.pace, 110);
  const speed = numberFrom(els.speed, 1);
  const wobble = 0.82 + Math.random() * 0.36;
  state.current += (pace / 60) * speed * seconds * wobble;

  if (state.current >= state.target) {
    state.current = state.target;
    stopSimulation("完成");
    updateReadout();
    draw();
    if (els.autoSubmit.checked && !state.submittedAtTarget) {
      state.submittedAtTarget = true;
      submitSteps({ step: state.target, reason: "目标" });
    }
    return;
  }

  addPoint();
  updateReadout();
  draw();
  maybeAutoSubmit(now);
  state.rafId = requestAnimationFrame(tick);
}

function startSimulation() {
  if (state.running) return;
  syncTarget();
  if (els.autoSubmit.checked && !canSubmitCredentials()) {
    els.result.textContent = "启用分段提交前，请先输入账号和密码";
    setStatus(els.simState, "待填写", "error");
    return;
  }
  if (state.current <= 0 || state.current >= state.target) {
    state.current = clamp(numberFrom(els.start, 0), 0, state.target);
  }
  state.running = true;
  state.lastTick = 0;
  state.submittedAtTarget = false;
  state.lastSubmitAt = performance.now();
  scheduleNextSubmit(state.lastSubmitAt);
  state.lastSubmittedStep = Math.round(state.current);
  setStatus(els.simState, "运行", "running");
  state.rafId = requestAnimationFrame(tick);
}

function stopSimulation(label = "暂停") {
  state.running = false;
  cancelAnimationFrame(state.rafId);
  setStatus(els.simState, label);
}

function resetSimulation() {
  stopSimulation("停止");
  syncTarget();
  state.current = clamp(numberFrom(els.start, 0), 0, state.target);
  state.points = [];
  state.submittedAtTarget = false;
  state.lastSubmitAt = 0;
  state.nextSubmitAt = 0;
  state.lastSubmittedStep = 0;
  state.queuedSubmit = null;
  updateReadout();
  draw();
}

function maybeAutoSubmit(now) {
  if (!els.autoSubmit.checked || state.submitting || !canSubmitCredentials()) return;

  const minDelta = numberFrom(els.delta, 100);
  const currentStep = Math.round(state.current);
  const enoughTime = state.nextSubmitAt > 0 && now >= state.nextSubmitAt;
  const enoughSteps = currentStep - state.lastSubmittedStep >= minDelta;

  if (enoughTime && enoughSteps) {
    submitSteps({ step: currentStep, reason: "分段", silent: true });
  }
}

async function submitSteps(options = {}) {
  syncTarget();
  const step = clamp(Math.round(options.step || state.target), 1, MAX_STEP);
  if (state.submitting) {
    state.queuedSubmit = { ...options, step };
    return;
  }

  const payload = {
    user: els.user.value.trim(),
    password: els.password.value,
    step,
  };

  if (!payload.user || !payload.password) {
    els.result.textContent = "请输入账号和密码";
    return;
  }

  state.submitting = true;
  els.submitBtn.disabled = true;
  const label = options.reason || "手动";
  if (!options.silent) els.result.textContent = `${label}提交中...`;
  try {
    const resp = await fetch("/api/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await resp.json();
    if (data.ok) {
      state.lastSubmittedStep = step;
      state.lastSubmitAt = performance.now();
      if (options.reason === "分段") scheduleNextSubmit(state.lastSubmitAt);
      setStatus(els.health, "成功");
      els.result.textContent = `${label}提交成功: ${fmt.format(step)}\n${data.message || ""}`.trim();
    } else {
      if (options.reason === "分段") scheduleNextSubmit();
      setStatus(els.health, "失败", "error");
      els.result.textContent = data.message || "提交失败";
    }
  } catch (err) {
    if (options.reason === "分段") scheduleNextSubmit();
    els.result.textContent = `提交失败: ${err.message}`;
    setStatus(els.health, "异常", "error");
  } finally {
    state.submitting = false;
    els.submitBtn.disabled = false;
    if (state.queuedSubmit) {
      const queued = state.queuedSubmit;
      state.queuedSubmit = null;
      submitSteps(queued);
    }
  }
}

document.querySelectorAll("[data-step]").forEach((button) => {
  button.addEventListener("click", () => {
    els.step.value = button.dataset.step;
    syncTarget();
    if (!state.running) {
      state.current = Math.min(state.current, state.target);
      updateReadout();
      draw();
    }
  });
});

els.form.addEventListener("submit", (event) => {
  event.preventDefault();
  submitSteps();
});

els.step.addEventListener("input", () => {
  syncTarget();
  if (!state.running) draw();
});

els.pace.addEventListener("input", () => {
  els.paceValue.textContent = els.pace.value;
});

els.speed.addEventListener("input", () => {
  els.speedValue.textContent = els.speed.value;
});

els.delta.addEventListener("input", () => {
  els.deltaValue.textContent = els.delta.value;
});

els.startBtn.addEventListener("click", startSimulation);
els.pauseBtn.addEventListener("click", () => stopSimulation("暂停"));
els.resetBtn.addEventListener("click", resetSimulation);
els.useCurrentBtn.addEventListener("click", () => {
  els.step.value = clamp(Math.round(state.current), 1, MAX_STEP);
  syncTarget();
  draw();
});

els.today.textContent = new Intl.DateTimeFormat("zh-CN", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  weekday: "short",
}).format(new Date());

fetch("/api/health")
  .then((resp) => {
    if (!resp.ok) throw new Error("offline");
    setStatus(els.health, "就绪");
  })
  .catch(() => setStatus(els.health, "离线", "error"));

syncTarget();
resetSimulation();
