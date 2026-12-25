import videos from "./data/videos.json";
import { bounce, burst } from "./lib/fx";
import { addStars, loadProgress, toggleFavorite } from "./lib/progress";
import { playYay } from "./lib/voice";

export type Video = {
  id: string;
  title: string;
  category: "songs" | "music_videos" | "funny";
  emoji: string;
  accent: string;
  thumbnail: string;
  embeddable: boolean;
};

const ALL = videos as Video[];
const EMBED_ORIGIN = "https://www.youtube-nocookie.com";
const preloadedThumbs = new Set<string>();

type Filter = "all" | "songs" | "music_videos" | "funny";

function shuffle<T>(items: T[]): T[] {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function thumbUrl(video: Video): string {
  return video.thumbnail;
}

function embedSrc(id: string, autoplay: boolean): string {
  const params = new URLSearchParams({
    autoplay: autoplay ? "1" : "0",
    playsinline: "1",
    rel: "0",
    modestbranding: "1"
  });
  return `${EMBED_ORIGIN}/embed/${id}?${params.toString()}`;
}

function preloadThumb(url: string): void {
  if (!url || preloadedThumbs.has(url)) return;
  preloadedThumbs.add(url);
  const image = new Image();
  image.decoding = "async";
  image.src = url;
}

let stopActive: (() => void) | null = null;
let resumeActive: (() => void) | null = null;

export function stopActiveVideo(): void {
  stopActive?.();
}

export function resumeWatch(): void {
  resumeActive?.();
}

export function mountWatch(feed: HTMLElement, pills: HTMLElement): void {
  let filter: Filter = "all";
  let pool: Video[] = [];
  let cursor = 0;
  let lastId = "";
  let activeCard: HTMLElement | null = null;
  let center = 0;
  let watchVisible = true;
  const lineup: Video[] = [];

  function source(): Video[] {
    if (filter === "all") return ALL;
    return ALL.filter((video) => video.category === filter);
  }

  function nextVideo(): Video {
    if (cursor >= pool.length) {
      pool = shuffle(source());
      cursor = 0;
      if (pool.length > 1 && pool[0].id === lastId) {
        [pool[0], pool[1]] = [pool[1], pool[0]];
      }
    }
    const video = pool[cursor++];
    lastId = video.id;
    return video;
  }

  function ensure(count: number): void {
    while (lineup.length < count) lineup.push(nextVideo());
  }

  function setLoading(card: HTMLElement, on: boolean): void {
    const loading = card.querySelector<HTMLElement>("[data-loading]");
    if (loading) loading.hidden = !on;
    card.classList.toggle("is-loading", on);
  }

  function unmount(card: HTMLElement): void {
    const frame = card.querySelector("iframe");
    if (frame) frame.remove();
    card.classList.remove("is-playing", "is-warming", "is-loading", "is-ready");
    setLoading(card, false);
    const play = card.querySelector<HTMLButtonElement>("[data-play]");
    if (play) play.hidden = false;
    if (activeCard === card) activeCard = null;
  }

  function createFrame(card: HTMLElement, autoplay: boolean): HTMLIFrameElement {
    const frame = document.createElement("iframe");
    frame.src = embedSrc(card.dataset.id!, autoplay);
    frame.allow = "autoplay; encrypted-media; picture-in-picture";
    frame.allowFullscreen = true;
    frame.title = card.dataset.title || "Video";
    frame.setAttribute("playsinline", "true");
    if (!autoplay) {
      frame.classList.add("is-warming");
      frame.tabIndex = -1;
      frame.setAttribute("aria-hidden", "true");
    }
    card.querySelector(".video-stage")!.appendChild(frame);
    return frame;
  }

  function warmCenter(): void {
    if (!watchVisible || activeCard) return;
    const card = feed.children[center] as HTMLElement | undefined;
    if (!card || card.classList.contains("video-slot") || !card.classList.contains("is-live")) return;
    if (card.querySelector("iframe")) return;
    createFrame(card, false);
    card.classList.add("is-warming");
  }

  function playCard(card: HTMLElement): void {
    const playingSrc = embedSrc(card.dataset.id!, true);
    const existing = card.querySelector("iframe");
    if (card.classList.contains("is-playing") && existing?.getAttribute("src") === playingSrc) return;

    if (activeCard && activeCard !== card) unmount(activeCard);
    feed.querySelectorAll<HTMLElement>(".video-card.is-warming").forEach((other) => {
      if (other !== card) unmount(other);
    });

    setLoading(card, true);
    card.classList.add("is-playing");
    card.classList.remove("is-warming", "is-ready");
    const play = card.querySelector<HTMLButtonElement>("[data-play]");
    if (play) play.hidden = true;

    let frame = existing;
    if (!frame) {
      frame = createFrame(card, true);
    } else if (frame.getAttribute("src") !== playingSrc) {
      frame.src = playingSrc;
    }
    frame.classList.remove("is-warming");
    frame.removeAttribute("tabindex");
    frame.removeAttribute("aria-hidden");

    const reveal = () => {
      if (activeCard !== card) return;
      setLoading(card, false);
      card.classList.add("is-ready");
    };
    frame.addEventListener("load", reveal, { once: true });
    window.setTimeout(reveal, 4200);

    activeCard = card;
  }

  function shortTitle(title: string): string {
    const cleaned = title
      .replace(/^Katy Perry\s*[-:]\s*/i, "")
      .replace(/\s*[([].*$/, "")
      .replace(/\s*\/\s*.*$/, "")
      .replace(/\s+/g, " ")
      .trim();
    return cleaned.length > 28 ? `${cleaned.slice(0, 27).trim()}…` : cleaned;
  }

  function cardHtml(video: Video, index: number): string {
    const starred = loadProgress().favorites.includes(video.id);
    const thumb = thumbUrl(video);
    return `
      <article class="video-card is-live" data-index="${index}" data-id="${video.id}" data-title="${video.title.replaceAll('"', "")}">
        <div class="video-stage">
          <img class="thumb" data-src="${thumb}" alt="" data-fallback="${video.thumbnail}" decoding="async" />
          <button type="button" class="play-orb" data-play aria-label="Play">▶</button>
          <div class="video-loading" data-loading hidden aria-hidden="true"><span></span></div>
        </div>
        <span class="video-title">${shortTitle(video.title)}</span>
        <div class="video-actions">
          <button type="button" class="float-btn${starred ? " is-on" : ""}" data-star aria-label="Star">★</button>
          <button type="button" class="float-btn" data-next aria-label="Next">↓</button>
        </div>
      </article>
    `;
  }

  function slotHtml(index: number): string {
    return `<article class="video-card video-slot" data-index="${index}" aria-hidden="true"></article>`;
  }

  function loadThumb(card: HTMLElement, isCenter: boolean): void {
    const image = card.querySelector<HTMLImageElement>(".thumb");
    if (!image) return;
    image.loading = "eager";
    if (isCenter) image.fetchPriority = "high";
    else image.fetchPriority = "low";
    if (image.dataset.src && !image.getAttribute("src")) image.src = image.dataset.src;
  }

  function preloadNearby(): void {
    for (const offset of [-1, 0, 1, 2]) {
      const video = lineup[center + offset];
      if (!video) continue;
      preloadThumb(thumbUrl(video));
    }
  }

  function paint(index: number, live: boolean): void {
    const current = feed.children[index] as HTMLElement | undefined;
    if (live) {
      if (current?.classList.contains("is-live") && current.dataset.index === String(index)) {
        loadThumb(current, index === center);
        return;
      }
      const wrap = document.createElement("div");
      wrap.innerHTML = cardHtml(lineup[index], index).trim();
      const card = wrap.firstElementChild as HTMLElement;
      if (current) current.replaceWith(card);
      else feed.appendChild(card);
      loadThumb(card, index === center);
      return;
    }
    if (current?.classList.contains("video-slot")) return;
    if (current?.classList.contains("is-playing") || current?.classList.contains("is-warming")) unmount(current);
    const wrap = document.createElement("div");
    wrap.innerHTML = slotHtml(index).trim();
    const slot = wrap.firstElementChild as HTMLElement;
    if (current) current.replaceWith(slot);
    else feed.appendChild(slot);
  }

  function syncWindow(): void {
    const height = feed.clientHeight || window.innerHeight;
    center = Math.max(0, Math.round(feed.scrollTop / Math.max(1, height)));
    ensure(center + 6);
    while (feed.children.length < lineup.length) {
      const index = feed.children.length;
      feed.insertAdjacentHTML("beforeend", slotHtml(index));
    }
    for (let index = 0; index < feed.children.length; index++) {
      paint(index, Math.abs(index - center) <= 1);
    }
    preloadNearby();
    warmCenter();
  }

  function rebuild(): void {
    feed.innerHTML = "";
    pool = [];
    cursor = 0;
    lastId = "";
    activeCard = null;
    center = 0;
    lineup.length = 0;
    ensure(8);
    syncWindow();
    feed.scrollTop = 0;
  }

  feed.addEventListener("error", (event) => {
    const image = event.target as HTMLImageElement;
    const fallback = image?.dataset?.fallback;
    if (fallback && image.getAttribute("src") !== fallback) image.src = fallback;
  }, true);

  feed.addEventListener("scroll", () => {
    const height = feed.clientHeight || window.innerHeight;
    const nextCenter = Math.max(0, Math.round(feed.scrollTop / Math.max(1, height)));
    if (lineup.length - nextCenter <= 4) ensure(lineup.length + 8);
    if (nextCenter !== center || feed.children.length < lineup.length) syncWindow();
  }, { passive: true });

  feed.addEventListener("click", (event) => {
    const target = event.target as HTMLElement;
    const card = target.closest<HTMLElement>(".video-card");
    if (!card || card.classList.contains("video-slot")) return;
    if (target.closest("[data-play]") || target.closest(".video-stage img")) {
      playCard(card);
      bounce(card.querySelector("[data-play]") || card);
      return;
    }
    if (target.closest("[data-star]")) {
      const button = target.closest<HTMLButtonElement>("[data-star]")!;
      const state = toggleFavorite(card.dataset.id!);
      const on = state.favorites.includes(card.dataset.id!);
      button.classList.toggle("is-on", on);
      if (on) {
        addStars(1);
        burst(button.getBoundingClientRect().left, button.getBoundingClientRect().top, 16);
        void playYay();
      }
      bounce(button);
      return;
    }
    if (target.closest("[data-next]")) {
      const index = Number(card.dataset.index || "0") + 1;
      ensure(index + 6);
      syncWindow();
      feed.scrollTo({ top: index * feed.clientHeight, behavior: "smooth" });
    }
  });

  pills.addEventListener("click", (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-filter]");
    if (!button) return;
    filter = button.dataset.filter as Filter;
    pills.querySelectorAll("[data-filter]").forEach((item) => item.classList.toggle("is-on", item === button));
    rebuild();
  });

  stopActive = () => {
    watchVisible = false;
    feed.querySelectorAll<HTMLElement>(".video-card").forEach((card) => unmount(card));
    activeCard = null;
  };

  resumeActive = () => {
    watchVisible = true;
    syncWindow();
  };

  rebuild();
}
