import gsap from "gsap";
import { isMuted } from "./voice";

let audioCtx: AudioContext | null = null;

export function getAudioContext(): AudioContext {
  if (!audioCtx) audioCtx = new AudioContext();
  if (audioCtx.state === "suspended") void audioCtx.resume();
  return audioCtx;
}

export function bounce(el: Element): void {
  gsap.fromTo(el, { scale: 0.92 }, { scale: 1, duration: 0.45, ease: "elastic.out(1, 0.45)" });
}

export function burst(x: number, y: number, count = 14): void {
  const layer = document.getElementById("fx-layer");
  if (!layer) return;
  const colors = ["#ff4fa3", "#ffd166", "#7af0c8", "#8ec5ff", "#ffffff", "#ff8a3d"];
  for (let i = 0; i < count; i++) {
    const bit = document.createElement("span");
    bit.className = "fx-bit";
    bit.style.left = `${x}px`;
    bit.style.top = `${y}px`;
    bit.style.background = colors[i % colors.length];
    layer.appendChild(bit);
    const angle = (Math.PI * 2 * i) / count;
    const dist = 40 + Math.random() * 90;
    gsap.to(bit, {
      x: Math.cos(angle) * dist,
      y: Math.sin(angle) * dist - 20,
      opacity: 0,
      scale: 0.2,
      duration: 0.7 + Math.random() * 0.3,
      ease: "power2.out",
      onComplete: () => bit.remove()
    });
  }
}

export function fireworks(): void {
  const w = window.innerWidth;
  const h = window.innerHeight;
  for (let i = 0; i < 5; i++) {
    window.setTimeout(() => burst(80 + Math.random() * (w - 160), 120 + Math.random() * (h * 0.45), 18), i * 120);
  }
}

function tone(freq: number, duration: number, type: OscillatorType, gainValue: number, when = 0): void {
  const ctx = getAudioContext();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, ctx.currentTime + when);
  gain.gain.exponentialRampToValueAtTime(gainValue, ctx.currentTime + when + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + when + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(ctx.currentTime + when);
  osc.stop(ctx.currentTime + when + duration + 0.02);
}

export function playPad(kind: "kick" | "pop" | "clap" | "spark"): void {
  if (isMuted()) return;
  if (kind === "kick") {
    const ctx = getAudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.setValueAtTime(140, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(42, ctx.currentTime + 0.18);
    gain.gain.setValueAtTime(0.5, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.22);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.24);
    return;
  }
  if (kind === "pop") tone(520, 0.16, "triangle", 0.22);
  if (kind === "clap") {
    tone(1800, 0.08, "square", 0.08);
    tone(2400, 0.06, "square", 0.05, 0.03);
  }
  if (kind === "spark") {
    tone(880, 0.18, "sine", 0.16);
    tone(1320, 0.22, "sine", 0.1, 0.04);
  }
}

export function playChime(): void {
  if (isMuted()) return;
  tone(523, 0.25, "sine", 0.12);
  tone(659, 0.28, "sine", 0.1, 0.08);
  tone(784, 0.35, "sine", 0.1, 0.16);
}

export function playFireworkPop(): void {
  if (isMuted()) return;
  tone(160, 0.18, "sawtooth", 0.1);
  tone(740, 0.16, "sine", 0.08, 0.04);
  tone(1240, 0.22, "triangle", 0.06, 0.1);
  tone(1680, 0.18, "sine", 0.04, 0.16);
}

export function playPiano(freq: number): void {
  if (isMuted()) return;
  tone(freq, 0.42, "triangle", 0.16);
  tone(freq * 2, 0.28, "sine", 0.05, 0.02);
}

export function playBassRiff(): void {
  if (isMuted()) return;
  tone(98, 0.16, "square", 0.08);
  tone(147, 0.16, "triangle", 0.1, 0.14);
  tone(196, 0.2, "sine", 0.1, 0.28);
}

export function playJungleTom(): void {
  if (isMuted()) return;
  tone(120, 0.14, "sine", 0.18);
  tone(90, 0.16, "sine", 0.16, 0.12);
  tone(150, 0.18, "triangle", 0.1, 0.24);
}

let partyTimer = 0;
let partyStep = 0;
export function startPartyBeat(): void {
  stopPartyBeat();
  if (isMuted()) return;
  const tick = () => {
    if (isMuted()) {
      stopPartyBeat();
      return;
    }
    playPad(partyStep % 2 === 0 ? "kick" : "pop");
    if (partyStep % 4 === 2) playPad("spark");
    partyStep += 1;
  };
  tick();
  partyTimer = window.setInterval(tick, 380);
}

export function stopPartyBeat(): void {
  if (partyTimer) window.clearInterval(partyTimer);
  partyTimer = 0;
}

export function isPartyPlaying(): boolean {
  return partyTimer !== 0;
}
