import gsap from "gsap";
import { mountColoring } from "./coloring";
import { assetUrl } from "./lib/assets";
import { bounce, burst, fireworks, playChime, playPad, playPiano } from "./lib/fx";
import { addStars, awardBadge } from "./lib/progress";
import { playVoice, playYay } from "./lib/voice";

const HUB = [
  { id: "coloring", title: "Katy's Colour Book", art: "game-coloring.png", intro: "intro-coloring", hero: true },
  { id: "roar", title: "Roar Jungle Count", art: "game-roar.png", intro: "intro-roar" },
  { id: "candy", title: "Candyfornia ABC", art: "game-candy-abc.png", intro: "intro-candy" },
  { id: "firework", title: "Firework Sky Trace", art: "game-firework.png", intro: "intro-firework" },
  { id: "shark", title: "Left Shark Beat", art: "game-left-shark.png", intro: "intro-shark" },
  { id: "story", title: "Cozy Christmas Story", art: "game-story.png", intro: "intro-story" },
  { id: "dress", title: "Katy Dress-Up", art: "katy-call-portrait.png", intro: "welcome" },
  { id: "memory", title: "Katy Memory Flip", art: "game-candy-abc.png", intro: "intro-candy" },
  { id: "piano", title: "Firework Piano", art: "game-firework.png", intro: "intro-firework" }
];

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
const SHAPES = ["Star", "Heart", "H", "K", "Tree", "Circle"];
const STORY_ART = ["game-story.png", "katy-call-portrait.png", "game-roar.png", "stage-concert.png", "game-firework.png"];

export function mountPlay(root: HTMLElement): void {
  showHub(root);
}

function showHub(root: HTMLElement): void {
  root.innerHTML = `
    <div class="play-hub">
      <button type="button" class="play-hello" data-hello>
        <img src="${assetUrl("art/katy-call-portrait.png")}" alt="" />
        <span>Hi Huxley!</span>
      </button>
      ${HUB.map((game) => `
        <button type="button" class="play-card${game.hero ? " is-hero" : ""}" data-game="${game.id}">
          <img src="${assetUrl(`art/${game.art}`)}" alt="" />
          <span>${game.title}</span>
        </button>
      `).join("")}
    </div>
  `;
  root.querySelector("[data-hello]")!.addEventListener("click", () => {
    void playVoice("welcome");
    bounce(root.querySelector("[data-hello]")!);
  });
  root.querySelectorAll<HTMLButtonElement>("[data-game]").forEach((card) => {
    card.addEventListener("click", () => {
      bounce(card);
      openGame(root, card.dataset.game || "coloring");
    });
  });
  gsap.from(root.querySelectorAll(".play-card"), { y: 24, opacity: 0, stagger: 0.06, duration: 0.45, ease: "power2.out" });
}

function openGame(root: HTMLElement, id: string): void {
  if (id === "coloring") mountColoring(root, () => showHub(root));
  if (id === "roar") mountRoar(root);
  if (id === "candy") mountCandy(root);
  if (id === "firework") mountFirework(root);
  if (id === "shark") mountShark(root);
  if (id === "story") mountStory(root);
  if (id === "dress") mountDress(root);
  if (id === "memory") mountMemory(root);
  if (id === "piano") mountPiano(root);
}

function gameShell(root: HTMLElement, title: string, art: string, body: string): void {
  root.innerHTML = `
    <div class="game-screen">
      <img class="scene-bg" src="${assetUrl(`art/${art}`)}" alt="" />
      <div class="game-bar">
        <button type="button" class="icon-btn" data-back aria-label="Back">←</button>
        <strong>${title}</strong>
        <span></span>
      </div>
      ${body}
    </div>
  `;
  root.querySelector("[data-back]")!.addEventListener("click", () => showHub(root));
}

function celebrate(root: HTMLElement, badge: string): void {
  addStars(3);
  awardBadge(badge);
  fireworks();
  void playYay();
  const screen = root.querySelector(".game-screen");
  if (screen) bounce(screen);
}

function mountRoar(root: HTMLElement): void {
  let round = 1 + Math.floor(Math.random() * 5);
  let counted = 0;
  const draw = () => {
    counted = 0;
    gameShell(root, "Roar Count", "game-roar.png", `
      <div class="scene-stage">
        <div class="count-readout" data-count>0</div>
        <div class="star-field" data-stars>
          ${Array.from({ length: round }, (_, index) => `<button type="button" class="jungle-star" data-count-star="${index}">★</button>`).join("")}
        </div>
      </div>
    `);
    root.querySelectorAll<HTMLButtonElement>("[data-count-star]").forEach((star) => {
      star.addEventListener("click", () => {
        if (star.classList.contains("is-on")) return;
        star.classList.add("is-on");
        counted += 1;
        const readout = root.querySelector("[data-count]");
        if (readout) readout.textContent = String(counted);
        bounce(star);
        void playVoice(`num-${counted}`);
        if (counted === round) {
          window.setTimeout(() => {
            celebrate(root, "roar");
            round = round >= 10 ? 1 : round + 1;
            window.setTimeout(draw, 1400);
          }, 500);
        }
      });
    });
  };
  draw();
  void playVoice("intro-roar");
}

function mountCandy(root: HTMLElement): void {
  let target = "H";
  const draw = () => {
    const choices = new Set<string>([target]);
    while (choices.size < 3) choices.add(LETTERS[Math.floor(Math.random() * 26)]);
    const tiles = [...choices].sort(() => Math.random() - 0.5);
    gameShell(root, "Candy ABC", "game-candy-abc.png", `
      <div class="scene-stage">
        <button type="button" class="letter-hero" data-hear>${target}</button>
        <div class="letter-row">
          ${tiles.map((letter) => `<button type="button" class="letter-tile" data-letter="${letter}">${letter}</button>`).join("")}
        </div>
      </div>
    `);
    root.querySelector("[data-hear]")!.addEventListener("click", () => void playVoice(`let-${target.toLowerCase()}`));
    root.querySelectorAll<HTMLButtonElement>("[data-letter]").forEach((tile) => {
      tile.addEventListener("click", () => {
        const letter = tile.dataset.letter || "";
        void playVoice(`let-${letter.toLowerCase()}`);
        bounce(tile);
        if (letter === target) {
          celebrate(root, "candy");
          target = target === "H" ? "K" : LETTERS[Math.floor(Math.random() * 26)];
          window.setTimeout(draw, 1200);
        } else {
          gsap.fromTo(tile, { x: -8 }, { x: 0, duration: 0.35, ease: "elastic.out(1, 0.4)" });
        }
      });
    });
    void playVoice(`let-${target.toLowerCase()}`);
  };
  draw();
  void playVoice("intro-candy");
}

function shapePoints(kind: string): Array<[number, number]> {
  if (kind === "Circle") {
    return Array.from({ length: 24 }, (_, i) => {
      const a = (i / 24) * Math.PI * 2;
      return [200 + Math.cos(a) * 110, 200 + Math.sin(a) * 110] as [number, number];
    });
  }
  if (kind === "Star") {
    return Array.from({ length: 10 }, (_, i) => {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 === 0 ? 120 : 52;
      return [200 + Math.cos(a) * r, 200 + Math.sin(a) * r] as [number, number];
    });
  }
  if (kind === "Heart") {
    return Array.from({ length: 28 }, (_, i) => {
      const t = (i / 28) * Math.PI * 2;
      const x = 16 * Math.sin(t) ** 3;
      const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      return [200 + x * 7, 210 - y * 7] as [number, number];
    });
  }
  if (kind === "H") return [[120, 80], [120, 320], [120, 200], [280, 200], [280, 80], [280, 320]];
  if (kind === "K") return [[130, 80], [130, 320], [130, 200], [280, 80], [130, 200], [280, 320]];
  return [[200, 60], [120, 180], [280, 180], [90, 300], [310, 300], [200, 300], [200, 350]];
}

function mountFirework(root: HTMLElement): void {
  let shapeIndex = 0;
  const draw = () => {
    const kind = SHAPES[shapeIndex % SHAPES.length];
    const points = shapePoints(kind);
    gameShell(root, "Sky Trace", "game-firework.png", `
      <div class="scene-stage">
        <div class="shape-name">${kind}</div>
        <canvas id="trace-canvas" width="400" height="400"></canvas>
      </div>
    `);
    const canvas = root.querySelector<HTMLCanvasElement>("#trace-canvas")!;
    const ctx = canvas.getContext("2d")!;
    const hit = new Array(points.length).fill(false);
    const paint = () => {
      ctx.clearRect(0, 0, 400, 400);
      ctx.strokeStyle = "#ffe566";
      ctx.shadowColor = "#ff4fa3";
      ctx.shadowBlur = 16;
      ctx.lineWidth = 10;
      ctx.lineJoin = "round";
      ctx.beginPath();
      points.forEach(([x, y], index) => (index ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      if (kind === "Circle" || kind === "Star" || kind === "Heart") ctx.closePath();
      ctx.stroke();
      points.forEach(([x, y], index) => {
        ctx.beginPath();
        ctx.fillStyle = hit[index] ? "#ffe566" : "#ffffff";
        ctx.arc(x, y, 12, 0, Math.PI * 2);
        ctx.fill();
      });
    };
    paint();
    let tracing = false;
    const mark = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * 400;
      const y = ((event.clientY - rect.top) / rect.height) * 400;
      points.forEach(([px, py], index) => {
        if (Math.hypot(px - x, py - y) < 28) hit[index] = true;
      });
      paint();
      if (hit.every(Boolean)) {
        tracing = false;
        celebrate(root, "firework");
        shapeIndex += 1;
        window.setTimeout(draw, 1200);
      }
    };
    canvas.addEventListener("pointerdown", (event) => {
      tracing = true;
      canvas.setPointerCapture(event.pointerId);
      mark(event);
    });
    canvas.addEventListener("pointermove", (event) => {
      if (tracing) mark(event);
    });
    canvas.addEventListener("pointerup", () => {
      tracing = false;
    });
  };
  draw();
  void playVoice("intro-firework");
}

function mountShark(root: HTMLElement): void {
  let taps = 0;
  gameShell(root, "Shark Beat", "game-left-shark.png", `
    <div class="scene-stage shark-stage">
      <img class="shark-bob" src="${assetUrl("art/game-left-shark.png")}" alt="" />
      <div class="pad-grid">
        <button type="button" class="beat-pad" data-pad="kick">Boom</button>
        <button type="button" class="beat-pad" data-pad="pop">Pop</button>
        <button type="button" class="beat-pad" data-pad="clap">Clap</button>
        <button type="button" class="beat-pad" data-pad="spark">Star</button>
      </div>
    </div>
  `);
  const shark = root.querySelector(".shark-bob")!;
  root.querySelectorAll<HTMLButtonElement>("[data-pad]").forEach((pad) => {
    pad.addEventListener("click", () => {
      playPad(pad.dataset.pad as "kick" | "pop" | "clap" | "spark");
      bounce(pad);
      gsap.fromTo(shark, { y: 0, rotate: 0 }, { y: -16, rotate: -4, duration: 0.18, yoyo: true, repeat: 1 });
      taps += 1;
      if (taps === 8) celebrate(root, "shark");
    });
  });
  void playVoice("intro-shark");
}

function mountStory(root: HTMLElement): void {
  let page = 0;
  const draw = () => {
    gameShell(root, "Story", STORY_ART[page], `
      <button type="button" class="story-page" data-story>
        <img src="${assetUrl(`art/${STORY_ART[page]}`)}" alt="" />
        <span>${page + 1} / 5</span>
      </button>
    `);
    root.querySelector("[data-story]")!.addEventListener("click", () => {
      void playVoice(`story-${page + 1}`).then(() => {
        if (page < 4) {
          page += 1;
          draw();
        } else {
          celebrate(root, "story");
        }
      });
    });
    void playVoice(`story-${page + 1}`);
  };
  draw();
  void playVoice("intro-story");
}

const LOOKS = [
  { id: "crown", label: "Crown", mark: "👑" },
  { id: "santa", label: "Santa", mark: "🎅" },
  { id: "glasses", label: "Stars", mark: "😎" },
  { id: "bow", label: "Bow", mark: "🎀" },
  { id: "mic", label: "Mic", mark: "🎤" },
  { id: "guitar", label: "Guitar", mark: "🎸" },
  { id: "aura", label: "Rainbow", mark: "🌈" },
  { id: "snow", label: "Snow", mark: "❄️" }
];

function mountDress(root: HTMLElement): void {
  const worn = new Set<string>();
  gameShell(root, "Katy Dress-Up", "stage-concert.png", `
    <div class="dress-stage">
      <div class="dress-katy" data-dress-katy>
        <img src="${assetUrl("art/katy-call-portrait.png")}" alt="Katy Perry" />
        <div class="dress-bits" data-bits></div>
      </div>
      <div class="look-grid">
        ${LOOKS.map((look) => `<button type="button" class="look-tile" data-look="${look.id}"><span>${look.mark}</span>${look.label}</button>`).join("")}
      </div>
      <button type="button" class="random-look" data-random>Random Outfit!</button>
    </div>
  `);
  const bits = root.querySelector("[data-bits]")!;
  const paint = () => {
    bits.innerHTML = LOOKS.filter((look) => worn.has(look.id)).map((look) => `<span class="dress-bit bit-${look.id}">${look.mark}</span>`).join("");
    root.querySelectorAll("[data-look]").forEach((tile) => {
      tile.classList.toggle("is-on", worn.has((tile as HTMLElement).dataset.look || ""));
    });
  };
  root.querySelectorAll<HTMLButtonElement>("[data-look]").forEach((tile) => {
    tile.addEventListener("click", () => {
      const id = tile.dataset.look || "";
      if (worn.has(id)) worn.delete(id);
      else worn.add(id);
      paint();
      playChime();
      bounce(tile);
      addStars(1);
    });
  });
  root.querySelector("[data-random]")!.addEventListener("click", () => {
    worn.clear();
    LOOKS.forEach((look) => {
      if (Math.random() > 0.45) worn.add(look.id);
    });
    if (!worn.size) worn.add("bow");
    paint();
    playChime();
    addStars(1);
    void playYay();
  });
  paint();
}

const MEMORY_ART = [
  "katy-call-portrait.png",
  "game-roar.png",
  "game-left-shark.png",
  "game-candy-abc.png",
  "game-firework.png",
  "game-story.png"
];

function mountMemory(root: HTMLElement): void {
  let pairs = 3;
  const draw = () => {
    const chosen = MEMORY_ART.slice(0, pairs);
    const deck = [...chosen, ...chosen].sort(() => Math.random() - 0.5);
    gameShell(root, "Katy Memory Flip", "game-candy-abc.png", `
      <div class="memory-grid${pairs === 4 ? " is-wide" : ""}" data-memory>
        ${deck.map((art, index) => `
          <button type="button" class="memory-card" data-card="${index}" data-art="${art}">
            <span class="memory-face">★</span>
            <img src="${assetUrl(`art/${art}`)}" alt="" />
          </button>
        `).join("")}
      </div>
    `);
    let open: HTMLButtonElement[] = [];
    let lock = false;
    let matched = 0;
    root.querySelectorAll<HTMLButtonElement>("[data-card]").forEach((card) => {
      card.addEventListener("click", () => {
        if (lock || card.classList.contains("is-open") || card.classList.contains("is-matched")) return;
        card.classList.add("is-open");
        open.push(card);
        if (open.length < 2) return;
        const [a, b] = open;
        if (a.dataset.art === b.dataset.art) {
          a.classList.add("is-matched");
          b.classList.add("is-matched");
          open = [];
          matched += 1;
          addStars(1);
          void playYay();
          if (matched === pairs) {
            celebrate(root, "memory");
            pairs = pairs === 3 ? 4 : 3;
            window.setTimeout(draw, 1400);
          }
          return;
        }
        lock = true;
        window.setTimeout(() => {
          a.classList.remove("is-open");
          b.classList.remove("is-open");
          open = [];
          lock = false;
        }, 700);
      });
    });
  };
  draw();
}

const PIANO = [
  { note: "C", freq: 261.63, color: "#ff4d6d" },
  { note: "D", freq: 293.66, color: "#ff9f1c" },
  { note: "E", freq: 329.63, color: "#ffd166" },
  { note: "F", freq: 349.23, color: "#7bd389" },
  { note: "G", freq: 392.0, color: "#4cc9f0" },
  { note: "A", freq: 440.0, color: "#b388ff" }
];

const MELODIES = [
  { name: "Jingle", steps: [2, 2, 2, 2, 2, 2, 2, 4, 0, 1, 2] },
  { name: "Twinkle", steps: [0, 0, 4, 4, 5, 5, 4] },
  { name: "Firework", steps: [0, 2, 4, 5, 4, 2, 0] }
];

function mountPiano(root: HTMLElement): void {
  let melody = 0;
  let step = 0;
  let follow = false;
  const draw = () => {
    const song = MELODIES[melody % MELODIES.length];
    gameShell(root, "Firework Piano", "game-firework.png", `
      <div class="piano-stage">
        <button type="button" class="follow-btn${follow ? " is-on" : ""}" data-follow>Follow the Stars</button>
        <div class="piano-keys">
          ${PIANO.map((key, index) => `<button type="button" class="piano-key" data-key="${index}" style="--key:${key.color}">${key.note}</button>`).join("")}
        </div>
        <div class="song-name">${follow ? song.name : "Play"}</div>
      </div>
    `);
    const glow = () => {
      root.querySelectorAll(".piano-key").forEach((key) => key.classList.remove("is-glow"));
      if (!follow) return;
      const target = song.steps[step];
      root.querySelector(`[data-key="${target}"]`)?.classList.add("is-glow");
    };
    root.querySelector("[data-follow]")!.addEventListener("click", () => {
      follow = !follow;
      step = 0;
      draw();
    });
    root.querySelectorAll<HTMLButtonElement>("[data-key]").forEach((key) => {
      key.addEventListener("click", () => {
        const index = Number(key.dataset.key);
        playPiano(PIANO[index].freq);
        bounce(key);
        const box = key.getBoundingClientRect();
        burst(box.left + box.width / 2, box.top, 12);
        key.classList.remove("is-hit");
        void key.offsetWidth;
        key.classList.add("is-hit");
        if (!follow) {
          addStars(1);
          return;
        }
        if (index !== song.steps[step]) {
          glow();
          return;
        }
        step += 1;
        addStars(1);
        if (step >= song.steps.length) {
          celebrate(root, "piano");
          melody += 1;
          step = 0;
          window.setTimeout(draw, 1200);
          return;
        }
        glow();
      });
    });
    glow();
  };
  draw();
}
