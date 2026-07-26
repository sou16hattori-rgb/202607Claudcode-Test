(function () {
  "use strict";

  const display = document.getElementById("display");
  const minutesInput = document.getElementById("minutes");
  const secondsInput = document.getElementById("seconds");
  const startBtn = document.getElementById("startBtn");
  const pauseBtn = document.getElementById("pauseBtn");
  const resetBtn = document.getElementById("resetBtn");
  const presets = document.querySelectorAll(".preset");

  let remaining = 0;      // 残り秒数
  let intervalId = null;  // setInterval のハンドル
  let running = false;

  // 入力値から合計秒数を取得
  function getInputSeconds() {
    const m = Math.max(0, parseInt(minutesInput.value, 10) || 0);
    const s = Math.min(59, Math.max(0, parseInt(secondsInput.value, 10) || 0));
    return m * 60 + s;
  }

  // 秒数を MM:SS 形式で表示
  function render(totalSeconds) {
    const m = Math.floor(totalSeconds / 60);
    const s = totalSeconds % 60;
    display.textContent =
      String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
  }

  function setInputsDisabled(disabled) {
    minutesInput.disabled = disabled;
    secondsInput.disabled = disabled;
    presets.forEach((p) => (p.disabled = disabled));
  }

  function tick() {
    remaining -= 1;
    render(remaining);
    if (remaining <= 0) {
      finish();
    }
  }

  function start() {
    if (running) return;
    // 停止中に残りがなければ入力値から取り直す
    if (remaining <= 0) {
      remaining = getInputSeconds();
    }
    if (remaining <= 0) return; // 0秒はスタートしない

    running = true;
    display.classList.remove("finished");
    render(remaining);
    setInputsDisabled(true);
    startBtn.disabled = true;
    pauseBtn.disabled = false;
    intervalId = setInterval(tick, 1000);
  }

  function pause() {
    if (!running) return;
    running = false;
    clearInterval(intervalId);
    intervalId = null;
    startBtn.disabled = false;
    startBtn.textContent = "再開";
    pauseBtn.disabled = true;
  }

  function reset() {
    running = false;
    clearInterval(intervalId);
    intervalId = null;
    remaining = getInputSeconds();
    render(remaining);
    display.classList.remove("finished");
    setInputsDisabled(false);
    startBtn.disabled = false;
    startBtn.textContent = "スタート";
    pauseBtn.disabled = true;
  }

  function finish() {
    running = false;
    clearInterval(intervalId);
    intervalId = null;
    remaining = 0;
    render(0);
    display.classList.add("finished");
    setInputsDisabled(false);
    startBtn.disabled = false;
    startBtn.textContent = "スタート";
    pauseBtn.disabled = true;
    beep();
  }

  // 終了時のビープ音（Web Audio API、追加ファイル不要）
  function beep() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = "sine";
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      osc.start();
      osc.stop(ctx.currentTime + 0.6);
    } catch (e) {
      // 音が鳴らせない環境では無視
    }
  }

  // プリセットボタン
  presets.forEach((btn) => {
    btn.addEventListener("click", () => {
      minutesInput.value = btn.dataset.min;
      secondsInput.value = "0";
      reset();
    });
  });

  // 入力変更で表示を更新（停止中のみ）
  [minutesInput, secondsInput].forEach((input) => {
    input.addEventListener("input", () => {
      if (!running) {
        remaining = getInputSeconds();
        render(remaining);
        display.classList.remove("finished");
      }
    });
  });

  startBtn.addEventListener("click", start);
  pauseBtn.addEventListener("click", pause);
  resetBtn.addEventListener("click", reset);

  // 初期表示
  reset();
})();
