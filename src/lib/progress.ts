const KEY = "huxley-katy-progress";
const listeners = new Set<() => void>();

export function onProgress(listener: () => void): void {
  listeners.add(listener);
}

function notifyProgress(): void {
  listeners.forEach((listener) => listener());
}

export type Progress = {
  stars: number;
  xp: number;
  streak: number;
  lastVisit: string;
  badges: string[];
  favorites: string[];
};

const LEVELS = [
  { level: 1, name: "Opening Act", xp: 0 },
  { level: 2, name: "Sparkle Singer", xp: 40 },
  { level: 3, name: "Candy Pop Star", xp: 90 },
  { level: 4, name: "Roar Champion", xp: 160 },
  { level: 5, name: "Firework Headliner", xp: 250 },
  { level: 6, name: "Superstar", xp: 360 }
];

function todayKey(date = new Date()): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function yesterdayKey(): string {
  const date = new Date();
  date.setDate(date.getDate() - 1);
  return todayKey(date);
}

function blank(): Progress {
  return { stars: 0, xp: 0, streak: 0, lastVisit: "", badges: [], favorites: [] };
}

export function loadProgress(): Progress {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "null") as Partial<Progress> | null;
    const state = { ...blank(), ...(raw || {}) };
    const today = todayKey();
    if (state.lastVisit !== today) {
      state.streak = state.lastVisit === yesterdayKey() ? state.streak + 1 : 1;
      state.lastVisit = today;
      saveProgress(state);
    }
    return state;
  } catch {
    return blank();
  }
}

export function saveProgress(state: Progress): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* private mode */
  }
  notifyProgress();
}

export function addStars(amount: number): Progress {
  const state = loadProgress();
  state.stars += amount;
  state.xp += amount * 4;
  saveProgress(state);
  return state;
}

export function awardBadge(id: string): Progress {
  const state = loadProgress();
  if (!state.badges.includes(id)) state.badges.push(id);
  if (state.badges.length >= 4 && !state.badges.includes("christmas")) {
    state.badges.push("christmas");
  }
  saveProgress(state);
  return state;
}

export function toggleFavorite(id: string): Progress {
  const state = loadProgress();
  state.favorites = state.favorites.includes(id)
    ? state.favorites.filter((item) => item !== id)
    : [...state.favorites, id];
  saveProgress(state);
  return state;
}

export function levelInfo(xp: number) {
  let current = LEVELS[0];
  let next = LEVELS[1];
  for (let i = 0; i < LEVELS.length; i++) {
    if (xp >= LEVELS[i].xp) {
      current = LEVELS[i];
      next = LEVELS[i + 1] || LEVELS[i];
    }
  }
  const span = Math.max(1, next.xp - current.xp);
  const pct = current.level === next.level ? 100 : Math.min(100, Math.round(((xp - current.xp) / span) * 100));
  return { ...current, nextName: next.name, pct };
}
