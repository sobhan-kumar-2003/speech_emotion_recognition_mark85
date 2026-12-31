import "./style.css";
import { renderAnalyzeView } from "./views/analyze";

type Tab = "analyze" | "history" | "analytics";

const app = document.querySelector<HTMLDivElement>("#app")!;

app.innerHTML = `
  <header class="border-b border-slate-800 bg-slate-900/80">
    <div class="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-4">
      <div>
        <h1 class="text-lg font-bold tracking-tight text-white">Speech Emotion Recognition</h1>
        <p class="text-xs text-slate-400">Mark 85 · FastAPI · SQLite · TypeScript · Tailwind CSS</p>
      </div>
      <nav class="flex gap-2">
        <button data-tab="analyze" class="tab-btn rounded-lg px-3 py-1.5 text-sm font-medium transition">Analyze</button>
        <button data-tab="history" class="tab-btn rounded-lg px-3 py-1.5 text-sm font-medium transition">History</button>
        <button data-tab="analytics" class="tab-btn rounded-lg px-3 py-1.5 text-sm font-medium transition">Analytics</button>
      </nav>
    </div>
  </header>

  <main id="view-container" class="mx-auto max-w-5xl px-4 py-8"></main>
`;

const container = document.querySelector<HTMLElement>("#view-container")!;
const buttons = document.querySelectorAll<HTMLButtonElement>(".tab-btn");

function showTab(tab: Tab): void {
  buttons.forEach((btn) => {
    const active = btn.dataset.tab === tab;
    btn.className = active
      ? "tab-btn rounded-lg bg-sky-500 px-3 py-1.5 text-sm font-semibold text-slate-950 transition"
      : "tab-btn rounded-lg px-3 py-1.5 text-sm font-medium text-slate-300 transition hover:bg-slate-800";
  });

  if (tab === "analyze") {
    renderAnalyzeView(container);
  } else if (tab === "history") {
    container.innerHTML = `<p class="text-center text-slate-400">History view comes in Milestone 8.</p>`;
  } else {
    container.innerHTML = `<p class="text-center text-slate-400">Analytics view comes in Milestone 9.</p>`;
  }
}

buttons.forEach((btn) => {
  btn.addEventListener("click", () => showTab(btn.dataset.tab as Tab));
});

showTab("analyze");
