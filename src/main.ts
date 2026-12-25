import "./styles.css";
import { assetUrl } from "./lib/assets";
import { bounce, getAudioContext } from "./lib/fx";
import { levelInfo, loadProgress, onProgress } from "./lib/progress";
import { isMuted, playVoice, setMuted, unlockAudio } from "./lib/voice";
import { isCallOpen, mountSecretCallTrigger } from "./call";
import { mountPlay } from "./play";
import { mountStage, stopStageShow } from "./stage";
import { mountWatch, resumeWatch, stopActiveVideo } from "./watch";

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.getRegistrations().then((regs) => {
    regs.forEach((reg) => void reg.unregister());
  });
}
if ("caches" in window) {
  caches.keys().then((keys) => keys.forEach((key) => void caches.delete(key)));
}

type Tab = "watch" | "play" | "stage" | "stars";

const BADGES = [
  { id: "color", art: "game-coloring.png", name: "Colour" },
  { id: "roar", art: "game-roar.png", name: "Roar" },
  { id: "candy", art: "game-candy-abc.png", name: "ABC" },
  { id: "firework", art: "game-firework.png", name: "Firework" },
  { id: "shark", art: "game-left-shark.png", name: "Shark" },
  { id: "story", art: "game-story.png", name: "Story" },
  { id: "dress", art: "katy-call-portrait.png", name: "Dress" },
  { id: "memory", art: "game-candy-abc.png", name: "Memory" },
  { id: "piano", art: "game-firework.png", name: "Piano" }
];

const app = document.querySelector<HTMLDivElement>("#app")!;
let tab: Tab = "watch";
let started = false;

app.innerHTML = `
  <div id="splash" class="splash">
    <img src="${assetUrl("art/katy-call-portrait.png")}" alt="" />
    <strong class="splash-title">Huxley's Katy Perry World</strong>
    <button type="button" class="splash-go" data-start>Let's Play, Huxley!</button>
  </div>
  <header class="topbar">
    <strong class="star-pill" data-stars>0 ★</strong>
    <button type="button" class="icon-btn" data-mute aria-pressed="false" aria-label="Sound">🔊</button>
  </header>
  <div class="watch-pills" data-pills>
    <button type="button" class="pill is-on" data-filter="all">All</button>
    <button type="button" class="pill" data-filter="songs">Songs</button>
    <button type="button" class="pill" data-filter="music_videos">Videos</button>
    <button type="button" class="pill" data-filter="funny">Funny</button>
  </div>
  <main>
    <section id="view-watch" class="view"><div id="feed" class="feed"></div></section>
    <section id="view-play" class="view hidden"></section>
    <section id="view-stage" class="view hidden"></section>
    <section id="view-stars" class="view hidden"></section>
  </main>
  <nav class="bottom-nav" aria-label="Main">
    <button type="button" class="nav-btn is-on" data-tab="watch"><span>▶</span>Watch</button>
    <button type="button" class="nav-btn" data-tab="play"><span>★</span>Play</button>
    <button type="button" class="nav-btn" data-tab="stage"><span>♫</span>Stage</button>
    <button type="button" class="nav-btn" data-tab="stars"><span>✦</span>Stars</button>
  </nav>
  <div id="fx-layer" class="fx-layer" aria-hidden="true"></div>
`;

const splash = document.querySelector<HTMLElement>("#splash")!;
const pills = document.querySelector<HTMLElement>("[data-pills]")!;
const muteButton = document.querySelector<HTMLButtonElement>("[data-mute]")!;

function refreshStars(): void {
  const state = loadProgress();
  const pill = document.querySelector("[data-stars]");
  if (pill) pill.textContent = `${state.stars} ★`;
}

function renderStars(): void {
  const state = loadProgress();
  const level = levelInfo(state.xp);
  const view = document.querySelector<HTMLElement>("#view-stars")!;
  view.innerHTML = `
    <div class="stars-screen">
      <img class="trophy" src="${assetUrl("art/katy-call-portrait.png")}" alt="" />
      <strong>Christmas Superstar</strong>
      <div class="level-bar" aria-label="Level"><i style="width:${level.pct}%"></i></div>
      <span>Level ${level.level}</span>
      <div class="streak-pill">${state.streak} day streak</div>
      <div class="badge-grid">
        ${BADGES.map((badge) => `
          <div class="badge${state.badges.includes(badge.id) ? " is-on" : ""}">
            <img src="${assetUrl(`art/${badge.art}`)}" alt="" />
            <span>${badge.name}</span>
          </div>
        `).join("")}
      </div>
    </div>
  `;
}

function unlockMobileAudio(): void {
  unlockAudio();
  getAudioContext();
}

function showTab(next: Tab, speak = true): void {
  if (isCallOpen()) return;
  if (next !== "watch") stopActiveVideo();
  else resumeWatch();
  if (next !== "stage") stopStageShow();
  tab = next;
  document.querySelectorAll<HTMLElement>(".view").forEach((view) => {
    view.classList.toggle("hidden", view.id !== `view-${next}`);
  });
  document.querySelectorAll<HTMLButtonElement>("[data-tab]").forEach((button) => {
    button.classList.toggle("is-on", button.dataset.tab === next);
  });
  pills.classList.toggle("hidden", next !== "watch");
  document.body.dataset.tab = next;
  if (next === "play") mountPlay(document.querySelector("#view-play")!);
  if (next === "stage") mountStage(document.querySelector("#view-stage")!);
  if (next === "stars") renderStars();
  refreshStars();
  if (speak) void playVoice(`tab-${next}`);
}

function syncMute(): void {
  const muted = isMuted();
  muteButton.textContent = muted ? "🔇" : "🔊";
  muteButton.setAttribute("aria-pressed", muted ? "true" : "false");
}

function startApp(): void {
  if (started) return;
  started = true;
  unlockMobileAudio();
  splash.classList.add("hidden");
  showTab("watch", false);
  void playVoice("welcome");
}

document.addEventListener("pointerdown", () => {
  if (isCallOpen()) return;
  unlockMobileAudio();
}, { once: false });

splash.addEventListener("click", startApp);
muteButton.addEventListener("click", () => {
  setMuted(!isMuted());
  syncMute();
  bounce(muteButton);
});

document.querySelectorAll<HTMLButtonElement>("[data-tab]").forEach((button) => {
  button.addEventListener("click", () => {
    if (!started) startApp();
    showTab(button.dataset.tab as Tab);
    bounce(button);
  });
});

mountWatch(document.querySelector("#feed")!, pills);
mountSecretCallTrigger();
syncMute();
refreshStars();
loadProgress();
onProgress(refreshStars);
