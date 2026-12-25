import { assetUrl } from "./assets";

const SOUND_KEY = "huxley-katy-sound";

let player: HTMLAudioElement | null = null;
let unlocked = false;
let unlockGeneration = 0;
let playToken = 0;
let voiceInFlight = false;
let muted = readMuted();

function readMuted(): boolean {
  try {
    return localStorage.getItem(SOUND_KEY) === "off";
  } catch {
    return false;
  }
}

function audioUrl(file: string): string {
  return assetUrl(`audio/${file}`);
}

export function isMuted(): boolean {
  return muted;
}

export function setMuted(next: boolean): void {
  muted = next;
  try {
    localStorage.setItem(SOUND_KEY, next ? "off" : "on");
  } catch {
    /* private mode */
  }
  if (next) stopVoice();
}

function ensurePlayer(): HTMLAudioElement {
  if (!player) {
    player = new Audio();
    player.preload = "auto";
    player.setAttribute("playsinline", "true");
  }
  return player;
}

export function unlockAudio(): void {
  if (unlocked) return;
  primePlayer("num-1.mp3");
}

export function primePlayer(file = "num-1.mp3"): void {
  const audio = ensurePlayer();
  if (voiceInFlight || (!audio.paused && !audio.muted)) {
    unlocked = true;
    return;
  }
  unlocked = true;
  const generation = ++unlockGeneration;
  audio.muted = true;
  audio.src = audioUrl(file);
  audio.play().then(() => {
    if (generation !== unlockGeneration) return;
    audio.pause();
    audio.currentTime = 0;
    audio.muted = false;
  }).catch(() => {
    if (generation !== unlockGeneration) return;
    unlocked = false;
  });
}

export function stopVoice(): void {
  if (!player) return;
  playToken += 1;
  voiceInFlight = false;
  player.pause();
  player.onended = null;
  player.onerror = null;
}

export function playVoice(id: string): Promise<void> {
  const audio = ensurePlayer();
  const token = ++playToken;
  unlockGeneration += 1;
  voiceInFlight = true;
  audio.pause();
  if (muted) {
    voiceInFlight = false;
    return Promise.resolve();
  }
  audio.muted = false;
  audio.src = audioUrl(`${id}.mp3`);
  return new Promise((resolve) => {
    const finish = () => {
      if (token !== playToken) return;
      voiceInFlight = false;
      audio.onended = null;
      audio.onerror = null;
      resolve();
    };
    audio.onended = finish;
    audio.onerror = finish;
    audio.play().then(() => {
      unlocked = true;
    }).catch(finish);
  });
}

export function playYay(): Promise<void> {
  const n = 1 + Math.floor(Math.random() * 8);
  return playVoice(`yay-${n}`);
}
