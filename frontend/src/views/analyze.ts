import { analyzeAudio, updatePrediction } from "../api";
import { EMOTIONS, type Emotion, type Prediction } from "../types";
import { startMicRecording, type MicRecorder } from "../utils/recordWav";

export function renderAnalyzeView(container: HTMLElement): void {
  let latest: Prediction | null = null;
  let recorder: MicRecorder | null = null;
  let timerId: number | null = null;
  let seconds = 0;

  container.innerHTML = `
    <section class="mx-auto max-w-2xl rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-xl">
      <h2 class="text-xl font-semibold text-white">Analyze Speech Emotion</h2>
      <p class="mt-1 text-sm text-slate-400">
        Record live audio with your mic or upload a short WAV clip (0.5 to 15 seconds).
      </p>

      <!-- Live Microphone Recording -->
      <div class="mt-6 rounded-xl border border-slate-800 bg-slate-950/60 p-5 text-center">
        <button
          id="record-btn"
          type="button"
          class="rounded-xl bg-rose-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-400"
        >
          Start Live Recording
        </button>
        <p id="record-status" class="mt-2 text-xs text-slate-400">
          Click to record directly from your microphone
        </p>
        <audio id="audio-preview" controls class="mx-auto mt-3 hidden w-full max-w-md"></audio>
      </div>

      <div class="my-5 flex items-center gap-3 text-xs uppercase text-slate-500">
        <span class="h-px flex-1 bg-slate-800"></span>
        <span>or upload WAV</span>
        <span class="h-px flex-1 bg-slate-800"></span>
      </div>

      <!-- WAV File Upload -->
      <form id="analyze-form" class="space-y-4">
        <label class="block cursor-pointer rounded-xl border-2 border-dashed border-slate-700 bg-slate-950/60 p-6 text-center transition hover:border-sky-500">
          <input id="audio-input" type="file" accept=".wav,audio/wav" class="hidden" />
          <p id="file-label" class="text-sm font-medium text-slate-200">
            Click to choose a .wav audio file
          </p>
          <p class="mt-1 text-xs text-slate-500">Mono or stereo WAV, up to 8 MB</p>
        </label>

        <button
          id="analyze-btn"
          type="submit"
          class="w-full rounded-xl bg-sky-500 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Analyze Uploaded WAV
        </button>
      </form>

      <p id="analyze-error" class="mt-4 hidden rounded-lg bg-rose-500/10 p-3 text-sm text-rose-300"></p>

      <div id="result-card" class="mt-6 hidden rounded-xl border border-slate-800 bg-slate-950 p-5">
        <p class="text-xs uppercase tracking-wider text-slate-400">Predicted Emotion</p>
        <p id="result-emotion" class="mt-1 text-3xl font-bold text-sky-400"></p>
        <p id="result-file" class="mt-1 text-xs text-slate-500"></p>

        <div class="mt-5 border-t border-slate-800 pt-4">
          <p class="text-sm font-medium text-slate-300">Was this prediction right?</p>
          <div class="mt-3 flex flex-wrap gap-2">
            <button id="feedback-yes" type="button" class="rounded-lg bg-emerald-500/20 px-3 py-1.5 text-sm font-medium text-emerald-300 hover:bg-emerald-500/30">
              Yes, correct
            </button>
            <select id="actual-select" class="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm text-slate-100">
              ${EMOTIONS.map((e) => `<option value="${e}">${e}</option>`).join("")}
            </select>
            <button id="feedback-save" type="button" class="rounded-lg bg-slate-800 px-3 py-1.5 text-sm font-medium text-slate-200 hover:bg-slate-700">
              Save actual emotion
            </button>
          </div>
          <p id="feedback-msg" class="mt-2 hidden text-xs text-emerald-400"></p>
        </div>
      </div>
    </section>
  `;

  const recordBtn = container.querySelector<HTMLButtonElement>("#record-btn")!;
  const recordStatus = container.querySelector<HTMLParagraphElement>("#record-status")!;
  const audioPreview = container.querySelector<HTMLAudioElement>("#audio-preview")!;
  const input = container.querySelector<HTMLInputElement>("#audio-input")!;
  const fileLabel = container.querySelector<HTMLParagraphElement>("#file-label")!;
  const form = container.querySelector<HTMLFormElement>("#analyze-form")!;
  const btn = container.querySelector<HTMLButtonElement>("#analyze-btn")!;
  const errBox = container.querySelector<HTMLParagraphElement>("#analyze-error")!;
  const resultCard = container.querySelector<HTMLDivElement>("#result-card")!;
  const resultEmotion = container.querySelector<HTMLParagraphElement>("#result-emotion")!;
  const resultFile = container.querySelector<HTMLParagraphElement>("#result-file")!;
  const feedbackYes = container.querySelector<HTMLButtonElement>("#feedback-yes")!;
  const feedbackSave = container.querySelector<HTMLButtonElement>("#feedback-save")!;
  const actualSelect = container.querySelector<HTMLSelectElement>("#actual-select")!;
  const feedbackMsg = container.querySelector<HTMLParagraphElement>("#feedback-msg")!;

  async function runPrediction(file: File, sourceType: "upload" | "mic"): Promise<void> {
    errBox.classList.add("hidden");
    feedbackMsg.classList.add("hidden");
    btn.disabled = true;
    recordBtn.disabled = true;
    try {
      latest = await analyzeAudio(file, sourceType);
      resultEmotion.textContent = latest.predicted_emotion;
      resultFile.textContent = `Saved as #${latest.id} — ${latest.filename} (${sourceType})`;
      actualSelect.value = latest.predicted_emotion;
      resultCard.classList.remove("hidden");
    } catch (err) {
      errBox.textContent = err instanceof Error ? err.message : "Analysis failed.";
      errBox.classList.remove("hidden");
    } finally {
      btn.disabled = false;
      recordBtn.disabled = false;
    }
  }

  function stopTimer(): void {
    if (timerId !== null) {
      window.clearInterval(timerId);
      timerId = null;
    }
  }

  recordBtn.addEventListener("click", async () => {
    errBox.classList.add("hidden");

    if (!recorder) {
      try {
        recorder = await startMicRecording();
        seconds = 0;
        recordBtn.textContent = "Stop & Analyze";
        recordBtn.className =
          "rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-amber-300";
        recordStatus.textContent = "Recording... 0s (max 14s)";
        timerId = window.setInterval(() => {
          seconds += 1;
          recordStatus.textContent = `Recording... ${seconds}s (max 14s)`;
          if (seconds >= 14) recordBtn.click();
        }, 1000);
      } catch {
        errBox.textContent = "Could not access microphone. Please allow mic permission.";
        errBox.classList.remove("hidden");
      }
      return;
    }

    stopTimer();
    const activeRecorder = recorder;
    recorder = null;
    recordBtn.textContent = "Start Live Recording";
    recordBtn.className =
      "rounded-xl bg-rose-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-400";
    recordStatus.textContent = "Analyzing recording...";

    try {
      const wavFile = await activeRecorder.stop();
      audioPreview.src = URL.createObjectURL(wavFile);
      audioPreview.classList.remove("hidden");
      await runPrediction(wavFile, "mic");
      recordStatus.textContent = "Recording analyzed. Click to record again.";
    } catch (err) {
      errBox.textContent = err instanceof Error ? err.message : "Recording failed.";
      errBox.classList.remove("hidden");
      recordStatus.textContent = "Click to record directly from your microphone";
    }
  });

  input.addEventListener("change", () => {
    const file = input.files?.[0];
    fileLabel.textContent = file ? file.name : "Click to choose a .wav audio file";
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const file = input.files?.[0];
    if (!file) {
      errBox.textContent = "Please select a .wav file first.";
      errBox.classList.remove("hidden");
      return;
    }
    btn.textContent = "Analyzing...";
    await runPrediction(file, "upload");
    btn.textContent = "Analyze Uploaded WAV";
  });

  const saveFeedback = async (emotion: Emotion) => {
    if (!latest) return;
    await updatePrediction(latest.id, { actual_emotion: emotion });
    feedbackMsg.textContent = "Feedback saved to database.";
    feedbackMsg.classList.remove("hidden");
  };

  feedbackYes.addEventListener("click", () => {
    if (latest) saveFeedback(latest.predicted_emotion);
  });

  feedbackSave.addEventListener("click", () => {
    saveFeedback(actualSelect.value as Emotion);
  });
}
