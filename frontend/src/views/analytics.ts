import { Chart, registerables } from "chart.js";
import { getAnalyticsSummary, getEvaluationData } from "../api";

Chart.register(...registerables);

let charts: Chart[] = [];

function clearCharts(): void {
  charts.forEach((chart) => chart.destroy());
  charts = [];
}

export async function renderAnalyticsView(container: HTMLElement): Promise<void> {
  clearCharts();

  container.innerHTML = `
    <section class="space-y-6">
      <div class="grid gap-4 sm:grid-cols-3">
        <div class="rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <p class="text-xs uppercase text-slate-400">Total Predictions</p>
          <p id="kpi-total" class="mt-2 text-3xl font-bold text-white">-</p>
        </div>
        <div class="rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <p class="text-xs uppercase text-slate-400">Reviewed</p>
          <p id="kpi-reviewed" class="mt-2 text-3xl font-bold text-sky-400">-</p>
        </div>
        <div class="rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <p class="text-xs uppercase text-slate-400">Marked Correct</p>
          <p id="kpi-correct" class="mt-2 text-3xl font-bold text-emerald-400">-</p>
        </div>
      </div>

      <p id="analytics-error" class="hidden rounded-lg bg-rose-500/10 p-3 text-sm text-rose-300"></p>

      <div class="grid gap-6 lg:grid-cols-2">
        <div class="rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <h3 class="text-base font-semibold text-white">Your Predictions by Emotion</h3>
          <p class="mb-4 text-xs text-slate-400">Live counts from SQLite</p>
          <canvas id="emotion-chart" height="220"></canvas>
        </div>

        <div class="rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <h3 class="text-base font-semibold text-white">Model Comparison (Accuracy %)</h3>
          <p class="mb-4 text-xs text-slate-400">From saved RAVDESS evaluation files</p>
          <canvas id="model-chart" height="220"></canvas>
        </div>
      </div>

      <div class="rounded-2xl border border-slate-800 bg-slate-900 p-5">
        <h3 class="text-base font-semibold text-white">Confusion Matrix (WavLM Fixed Test)</h3>
        <p class="mb-4 text-xs text-slate-400">Rows = actual emotion, Columns = predicted emotion</p>
        <div id="confusion-matrix" class="overflow-x-auto"></div>
      </div>
    </section>
  `;

  const errBox = container.querySelector<HTMLParagraphElement>("#analytics-error")!;

  try {
    const [summary, evalData] = await Promise.all([
      getAnalyticsSummary(),
      getEvaluationData(),
    ]);

    container.querySelector("#kpi-total")!.textContent = String(summary.total_predictions);
    container.querySelector("#kpi-reviewed")!.textContent = String(summary.reviewed_count);
    container.querySelector("#kpi-correct")!.textContent = String(summary.correct_count);

    // Chart 1: Live predictions by emotion
    const emotionCanvas = container.querySelector<HTMLCanvasElement>("#emotion-chart")!;
    const labels = summary.by_emotion.length
      ? summary.by_emotion.map((row) => row.emotion)
      : ["No data yet"];
    const values = summary.by_emotion.length
      ? summary.by_emotion.map((row) => row.count)
      : [0];

    charts.push(
      new Chart(emotionCanvas, {
        type: "bar",
        data: {
          labels,
          datasets: [
            {
              label: "Clips",
              data: values,
              backgroundColor: "#38bdf8",
              borderRadius: 6,
            },
          ],
        },
        options: {
          responsive: true,
          plugins: { legend: { display: false } },
          scales: {
            y: { beginAtZero: true, ticks: { color: "#94a3b8", precision: 0 } },
            x: { ticks: { color: "#cbd5e1" } },
          },
        },
      }),
    );

    // Chart 2: Saved model comparison
    const modelCanvas = container.querySelector<HTMLCanvasElement>("#model-chart")!;
    const modelLabels: string[] = [];
    const modelScores: number[] = [];

    if (evalData.baseline) {
      modelLabels.push("MFCC Baseline");
      modelScores.push(Math.round(evalData.baseline.accuracy * 1000) / 10);
    }
    if (evalData.wavlm_fixed) {
      modelLabels.push("WavLM Fixed Test");
      modelScores.push(Math.round(evalData.wavlm_fixed.accuracy * 1000) / 10);
    }
    if (evalData.wavlm_loso) {
      modelLabels.push("WavLM 24-Actor CV");
      modelScores.push(Math.round(evalData.wavlm_loso.accuracy * 1000) / 10);
    }

    charts.push(
      new Chart(modelCanvas, {
        type: "bar",
        data: {
          labels: modelLabels,
          datasets: [
            {
              label: "Accuracy %",
              data: modelScores,
              backgroundColor: ["#64748b", "#38bdf8", "#34d399"],
              borderRadius: 6,
            },
          ],
        },
        options: {
          responsive: true,
          plugins: { legend: { display: false } },
          scales: {
            y: { beginAtZero: true, max: 100, ticks: { color: "#94a3b8" } },
            x: { ticks: { color: "#cbd5e1" } },
          },
        },
      }),
    );

    // Simple confusion matrix table
    const matrixBox = container.querySelector<HTMLDivElement>("#confusion-matrix")!;
    if (evalData.wavlm_fixed) {
      const { classes, confusion_matrix } = evalData.wavlm_fixed;
      const head = classes.map((c) => `<th class="px-3 py-2 text-center">${c}</th>`).join("");
      const body = confusion_matrix
        .map((row, rowIndex) => {
          const cells = row
            .map((val, colIndex) => {
              const style =
                rowIndex === colIndex
                  ? "bg-sky-500/20 font-semibold text-sky-200"
                  : val > 0
                    ? "bg-slate-800/70 text-slate-200"
                    : "text-slate-600";
              return `<td class="px-3 py-2 text-center ${style}">${val}</td>`;
            })
            .join("");
          return `<tr><th class="px-3 py-2 text-left text-slate-300">${classes[rowIndex]}</th>${cells}</tr>`;
        })
        .join("");

      matrixBox.innerHTML = `
        <table class="w-full text-sm">
          <thead class="text-xs uppercase text-slate-400">
            <tr><th class="px-3 py-2 text-left">Actual \\ Pred</th>${head}</tr>
          </thead>
          <tbody class="divide-y divide-slate-800">${body}</tbody>
        </table>
      `;
    } else {
      matrixBox.innerHTML = `<p class="text-sm text-slate-500">Evaluation file not found.</p>`;
    }
  } catch (err) {
    errBox.textContent = err instanceof Error ? err.message : "Could not load analytics.";
    errBox.classList.remove("hidden");
  }
}
