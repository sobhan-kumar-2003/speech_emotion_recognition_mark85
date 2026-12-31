import { analyzeAudio, updatePrediction } from "../api";
import { EMOTIONS, type Emotion, type Prediction } from "../types";

export function renderAnalyzeView(container: HTMLElement): void {
  let latest: Prediction | null = null;

  container.innerHTML = `
    <section class="mx-auto max-w-2xl rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-xl">
      <h2 class="text-xl font-semibold text-white">Analyze Speech Emotion</h2>
      <p class="mt-1 text-sm text-slate-400">
        Upload a short WAV clip (0.5 to 15 seconds) to predict its vocal emotion.
      </p>

      <form id="analyze-form" class="mt-6 space-y-4">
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
          Analyze Emotion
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

  input.addEventListener("change", () => {
    const file = input.files?.[0];
    fileLabel.textContent = file ? file.name : "Click to choose a .wav audio file";
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const file = input.files?.[0];
    errBox.classList.add("hidden");
    feedbackMsg.classList.add("hidden");

    if (!file) {
      errBox.textContent = "Please select a .wav file first.";
      errBox.classList.remove("hidden");
      return;
    }

    btn.disabled = true;
    btn.textContent = "Analyzing...";
    try {
      latest = await analyzeAudio(file);
      resultEmotion.textContent = latest.predicted_emotion;
      resultFile.textContent = `Saved as #${latest.id} — ${latest.filename}`;
      actualSelect.value = latest.predicted_emotion;
      resultCard.classList.remove("hidden");
    } catch (err) {
      errBox.textContent = err instanceof Error ? err.message : "Analysis failed.";
      errBox.classList.remove("hidden");
    } finally {
      btn.disabled = false;
      btn.textContent = "Analyze Emotion";
    }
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
