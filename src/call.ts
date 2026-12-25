import { assetUrl } from "./lib/assets";
import { getAudioContext } from "./lib/fx";
import { isMuted, playVoice, primePlayer, stopVoice } from "./lib/voice";
import { stopStageShow } from "./stage";
import { stopActiveVideo } from "./watch";

const TAP_WINDOW_MS = 2500;
const TAP_COUNT = 5;
const MAX_CALL_SECONDS = 5 * 60;

const CHAT_BUTTONS = [
  { id: "happy", emoji: "😊", label: "Happy", clip: "call-reply-happy" },
  { id: "sing", emoji: "🎵", label: "Sing", clip: "call-reply-sing" },
  { id: "roar", emoji: "🐯", label: "Roar", clip: "call-reply-roar" },
  { id: "presents", emoji: "🎁", label: "Presents", clip: "call-reply-presents" },
  { id: "love", emoji: "❤️", label: "Love", clip: "call-reply-love" }
] as const;

type CallPhase = "idle" | "incoming" | "active" | "ending";

let phase: CallPhase = "idle";
let tapCount = 0;
let tapWindowStart = 0;
let overlay: HTMLElement | null = null;
let ringTimer = 0;
let ringNodes: OscillatorNode[] = [];
let callTimer = 0;
let promptTimer = 0;
let elapsedSeconds = 0;
let replied = false;

function portraitUrl(): string {
  return assetUrl("art/katy-call-portrait.png");
}

function formatTime(total: number): string {
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function primeCallAudio(): void {
  primePlayer("call-greet.mp3");
  const ctx = getAudioContext();
  if (ctx.state === "suspended") void ctx.resume();
}

function stopRingtone(): void {
  if (ringTimer) window.clearInterval(ringTimer);
  ringTimer = 0;
  for (const node of ringNodes) {
    try {
      node.stop();
    } catch {
      /* already stopped */
    }
  }
  ringNodes = [];
}

function startRingtone(): void {
  stopRingtone();
  if (isMuted()) return;
  const ctx = getAudioContext();
  const ringOnce = () => {
    if (phase !== "incoming" || isMuted()) return;
    const now = ctx.currentTime;
    for (const freq of [440, 480]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.11, now + 0.03);
      gain.gain.setValueAtTime(0.11, now + 1.85);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 2);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 2.05);
      ringNodes.push(osc);
    }
  };
  ringOnce();
  ringTimer = window.setInterval(ringOnce, 6000);
}

function setSpeaking(on: boolean): void {
  overlay?.querySelector(".call-portrait")?.classList.toggle("is-speaking", on);
}

function speak(clip: string): Promise<void> {
  setSpeaking(true);
  return playVoice(clip).finally(() => {
    if (phase === "active" || phase === "ending") setSpeaking(false);
  });
}

function clearCallTimers(): void {
  if (callTimer) window.clearInterval(callTimer);
  if (promptTimer) window.clearTimeout(promptTimer);
  callTimer = 0;
  promptTimer = 0;
}

function closeCall(): void {
  stopRingtone();
  clearCallTimers();
  stopVoice();
  setSpeaking(false);
  phase = "idle";
  elapsedSeconds = 0;
  replied = false;
  overlay?.remove();
  overlay = null;
  document.body.classList.remove("is-calling");
}

function hangUp(playGoodbye: boolean): void {
  if (phase === "idle" || phase === "ending") {
    if (phase === "idle") closeCall();
    return;
  }
  stopRingtone();
  clearCallTimers();
  if (!playGoodbye || phase !== "active") {
    closeCall();
    return;
  }
  phase = "ending";
  const timer = overlay?.querySelector("[data-call-timer]");
  if (timer) timer.textContent = formatTime(Math.min(elapsedSeconds, MAX_CALL_SECONDS));
  void speak("call-goodbye").finally(() => closeCall());
}

function schedulePrompts(): void {
  if (promptTimer) window.clearTimeout(promptTimer);
  promptTimer = window.setTimeout(() => {
    if (phase !== "active" || replied) return;
    void speak("call-prompt-1").then(() => {
      if (phase !== "active" || replied) return;
      promptTimer = window.setTimeout(() => {
        if (phase !== "active" || replied) return;
        void speak("call-prompt-2");
      }, 8000);
    });
  }, 4500);
}

function startCallClock(): void {
  elapsedSeconds = 0;
  const tick = () => {
    if (phase !== "active") return;
    elapsedSeconds += 1;
    const timer = overlay?.querySelector("[data-call-timer]");
    if (timer) timer.textContent = formatTime(elapsedSeconds);
    if (elapsedSeconds >= MAX_CALL_SECONDS) hangUp(true);
  };
  callTimer = window.setInterval(tick, 1000);
}

function renderIncoming(): void {
  if (!overlay) return;
  overlay.innerHTML = `
    <div class="call-screen call-incoming" data-call-screen="incoming">
      <p class="call-kicker">Incoming call</p>
      <img class="call-portrait" src="${portraitUrl()}" alt="Katy Perry" />
      <strong class="call-name">Katy Perry</strong>
      <span class="call-sub">mobile</span>
      <div class="call-actions">
        <button type="button" class="call-btn call-decline" data-decline>
          <span>Decline</span>
        </button>
        <button type="button" class="call-btn call-answer" data-answer>
          <span>Answer</span>
        </button>
      </div>
    </div>
  `;
  overlay.querySelector("[data-decline]")!.addEventListener("click", () => hangUp(false));
  overlay.querySelector("[data-answer]")!.addEventListener("click", () => answerCall());
}

function renderActive(): void {
  if (!overlay) return;
  overlay.innerHTML = `
    <div class="call-screen call-active" data-call-screen="active">
      <p class="call-kicker">Katy Perry</p>
      <img class="call-portrait is-speaking" src="${portraitUrl()}" alt="Katy Perry" />
      <strong class="call-name">Katy Perry</strong>
      <span class="call-timer" data-call-timer>00:00</span>
      <div class="call-chat" role="group" aria-label="Talk with Katy">
        ${CHAT_BUTTONS.map((button) => `
          <button type="button" class="call-chat-btn" data-chat="${button.clip}">
            <span>${button.emoji}</span>
            <small>${button.label}</small>
          </button>
        `).join("")}
      </div>
      <button type="button" class="call-btn call-end" data-end>
        <span>End Call</span>
      </button>
    </div>
  `;
  overlay.querySelector("[data-end]")!.addEventListener("click", () => hangUp(false));
  overlay.querySelectorAll<HTMLButtonElement>("[data-chat]").forEach((button) => {
    button.addEventListener("click", () => {
      if (phase !== "active") return;
      replied = true;
      if (promptTimer) window.clearTimeout(promptTimer);
      promptTimer = 0;
      void speak(button.dataset.chat || "call-reply-happy");
    });
  });
}

function answerCall(): void {
  if (phase !== "incoming") return;
  stopRingtone();
  phase = "active";
  replied = false;
  renderActive();
  startCallClock();
  void speak("call-greet").then(() => {
    if (phase === "active" && !replied) schedulePrompts();
  });
}

export function startIncomingCall(): void {
  if (phase !== "idle") return;
  stopActiveVideo();
  stopStageShow();
  stopVoice();
  phase = "incoming";
  document.body.classList.add("is-calling");
  overlay = document.createElement("div");
  overlay.className = "call-overlay";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-label", "Incoming call from Katy Perry");
  document.body.appendChild(overlay);
  renderIncoming();
  startRingtone();
}

function onSecretTap(event: Event): void {
  event.preventDefault();
  event.stopPropagation();
  if (phase !== "idle") return;
  const now = Date.now();
  if (!tapWindowStart || now - tapWindowStart > TAP_WINDOW_MS) {
    tapCount = 1;
    tapWindowStart = now;
    return;
  }
  tapCount += 1;
  if (tapCount < TAP_COUNT) return;
  tapCount = 0;
  tapWindowStart = 0;
  primeCallAudio();
  startIncomingCall();
}

export function mountSecretCallTrigger(): void {
  if (document.querySelector(".secret-call-zone")) return;
  const zone = document.createElement("div");
  zone.className = "secret-call-zone fixed top-0 left-1/2 -translate-x-1/2";
  zone.setAttribute("aria-hidden", "true");
  zone.addEventListener("pointerdown", onSecretTap);
  document.body.appendChild(zone);
}

export function isCallOpen(): boolean {
  return phase !== "idle";
}
