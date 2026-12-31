import { API_BASE, deletePrediction, getPredictions, updatePrediction } from "../api";
import { EMOTIONS, type Emotion, type Prediction } from "../types";

function escapeHtml(text: string): string {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

export function renderHistoryView(container: HTMLElement): void {
  container.innerHTML = `
    <section class="rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-xl">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-xl font-semibold text-white">Prediction History</h2>
          <p class="text-sm text-slate-400">Filter past predictions, fix labels, delete rows, or download CSV.</p>
        </div>
        <a
          href="${API_BASE}/api/export/csv"
          class="rounded-lg bg-emerald-500 px-3 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
        >
          Export CSV
        </a>
      </div>

      <div class="mt-5 flex flex-wrap gap-3">
        <input
          id="history-search"
          type="text"
          placeholder="Search filename..."
          class="min-w-52 flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder-slate-500"
        />
        <select
          id="history-emotion"
          class="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
        >
          <option value="">All emotions</option>
          ${EMOTIONS.map((e) => `<option value="${e}">${e}</option>`).join("")}
        </select>
      </div>

      <p id="history-error" class="mt-4 hidden rounded-lg bg-rose-500/10 p-3 text-sm text-rose-300"></p>

      <div class="mt-5 overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead class="border-b border-slate-800 text-xs uppercase text-slate-400">
            <tr>
              <th class="px-3 py-2">File</th>
              <th class="px-3 py-2">Predicted</th>
              <th class="px-3 py-2">Actual</th>
              <th class="px-3 py-2">Check</th>
              <th class="px-3 py-2 text-right">Action</th>
            </tr>
          </thead>
          <tbody id="history-body" class="divide-y divide-slate-800"></tbody>
        </table>
      </div>
    </section>
  `;

  const searchInput = container.querySelector<HTMLInputElement>("#history-search")!;
  const emotionSelect = container.querySelector<HTMLSelectElement>("#history-emotion")!;
  const tbody = container.querySelector<HTMLTableSectionElement>("#history-body")!;
  const errBox = container.querySelector<HTMLParagraphElement>("#history-error")!;

  async function loadRows(): Promise<void> {
    errBox.classList.add("hidden");
    try {
      const rows = await getPredictions(emotionSelect.value, searchInput.value.trim());
      renderRows(rows);
    } catch (err) {
      errBox.textContent = err instanceof Error ? err.message : "Failed to load history.";
      errBox.classList.remove("hidden");
    }
  }

  function renderRows(rows: Prediction[]): void {
    if (rows.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="5" class="px-3 py-6 text-center text-slate-500">
            No predictions found yet. Try analyzing a WAV clip first.
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = rows
      .map((row) => {
        const badge =
          row.is_correct === 1
            ? `<span class="rounded bg-emerald-500/20 px-2 py-0.5 text-xs text-emerald-300">Right</span>`
            : row.is_correct === 0
              ? `<span class="rounded bg-rose-500/20 px-2 py-0.5 text-xs text-rose-300">Wrong</span>`
              : `<span class="text-xs text-slate-500">—</span>`;

        return `
          <tr class="hover:bg-slate-800/40">
            <td class="px-3 py-3 font-medium text-slate-200">${escapeHtml(row.filename)}</td>
            <td class="px-3 py-3 text-sky-400">${row.predicted_emotion}</td>
            <td class="px-3 py-3">
              <select
                data-id="${row.id}"
                class="actual-dropdown rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100"
              >
                <option value="">Not set</option>
                ${EMOTIONS.map(
                  (e) =>
                    `<option value="${e}" ${row.actual_emotion === e ? "selected" : ""}>${e}</option>`,
                ).join("")}
              </select>
            </td>
            <td class="px-3 py-3">${badge}</td>
            <td class="px-3 py-3 text-right">
              <button
                data-id="${row.id}"
                class="delete-btn rounded px-2 py-1 text-xs text-rose-400 hover:bg-rose-500/10"
              >
                Delete
              </button>
            </td>
          </tr>
        `;
      })
      .join("");

    tbody.querySelectorAll<HTMLSelectElement>(".actual-dropdown").forEach((select) => {
      select.addEventListener("change", async () => {
        if (!select.value) return;
        await updatePrediction(Number(select.dataset.id), {
          actual_emotion: select.value as Emotion,
        });
        loadRows();
      });
    });

    tbody.querySelectorAll<HTMLButtonElement>(".delete-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await deletePrediction(Number(btn.dataset.id));
        loadRows();
      });
    });
  }

  searchInput.addEventListener("input", loadRows);
  emotionSelect.addEventListener("change", loadRows);
  loadRows();
}
