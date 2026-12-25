import { assetUrl } from "./lib/assets";
import { burst, fireworks, playBassRiff, playChime, playFireworkPop, playJungleTom, startPartyBeat, stopPartyBeat } from "./lib/fx";
import { addStars, loadProgress } from "./lib/progress";
import { playVoice, playYay } from "./lib/voice";

let partyOn = false;

export function stopStageShow(): void {
  partyOn = false;
  stopPartyBeat();
  const concert = document.querySelector<HTMLElement>(".concert");
  concert?.classList.remove("is-party");
  const confetti = concert?.querySelector<HTMLElement>("[data-confetti]");
  if (confetti) confetti.hidden = true;
  concert?.querySelector("[data-show='party']")?.classList.remove("is-on");
}

function crowdSize(stars: number): number {
  return Math.min(18, 4 + Math.floor(stars / 2));
}

export function mountStage(root: HTMLElement): void {
  stopStageShow();
  const crowd = crowdSize(loadProgress().stars);
  root.innerHTML = `
    <div class="concert" data-concert>
      <img class="concert-bg" src="${assetUrl("art/stage-concert.png")}" alt="" />
      <span class="spot spot-a" aria-hidden="true"></span>
      <span class="spot spot-b" aria-hidden="true"></span>
      <button type="button" class="stage-sky" data-sky aria-label="Stage sky"></button>
      <img class="katy-stage" data-katy src="${assetUrl("art/katy-call-portrait.png")}" alt="Katy Perry" />
      <img class="stage-guest shark-guest" data-shark src="${assetUrl("art/game-left-shark.png")}" alt="" hidden />
      <img class="stage-guest tiger-guest" data-tiger src="${assetUrl("art/game-roar.png")}" alt="" hidden />
      <div class="crowd" data-crowd>${Array.from({ length: crowd }, () => "<span>★</span>").join("")}</div>
      <div class="stage-notes" data-notes aria-hidden="true"></div>
      <div class="confetti" data-confetti hidden>${Array.from({ length: 16 }, (_, index) => `<i style="--i:${index}"></i>`).join("")}</div>
      <div class="concert-bar">
        <button type="button" data-show="sing"><span>🎤</span>Sing</button>
        <button type="button" data-show="firework"><span>🎆</span>Firework</button>
        <button type="button" data-show="shark"><span>🦈</span>Shark</button>
        <button type="button" data-show="roar"><span>🐯</span>Roar</button>
        <button type="button" data-show="party"><span>🎵</span>Party</button>
      </div>
    </div>
  `;

  const concert = root.querySelector<HTMLElement>("[data-concert]")!;
  const katy = root.querySelector<HTMLElement>("[data-katy]")!;
  const shark = root.querySelector<HTMLImageElement>("[data-shark]")!;
  const tiger = root.querySelector<HTMLImageElement>("[data-tiger]")!;
  const crowdEl = root.querySelector<HTMLElement>("[data-crowd]")!;
  const notesEl = root.querySelector<HTMLElement>("[data-notes]")!;
  const confetti = root.querySelector<HTMLElement>("[data-confetti]")!;
  const partyButton = root.querySelector<HTMLButtonElement>("[data-show='party']")!;

  const react = (name: string) => {
    concert.dataset.react = name;
    concert.classList.remove("is-singing", "is-firework", "is-shark", "is-roar");
    concert.classList.add(`is-${name}`);
  };

  const cheer = () => {
    crowdEl.classList.remove("is-jump");
    void crowdEl.offsetWidth;
    crowdEl.classList.add("is-jump");
  };

  const growCrowd = () => {
    const next = crowdSize(loadProgress().stars);
    while (crowdEl.children.length < next) {
      const star = document.createElement("span");
      star.textContent = "★";
      crowdEl.appendChild(star);
    }
  };

  const floatNotes = (x: number, y: number) => {
    ["♪", "♫", "♬", "♩"].forEach((mark, index) => {
      const note = document.createElement("span");
      note.textContent = mark;
      note.style.left = `${x + (index - 1.5) * 18}px`;
      note.style.top = `${y}px`;
      notesEl.appendChild(note);
      window.setTimeout(() => note.remove(), 900);
    });
  };

  root.querySelector("[data-sky]")!.addEventListener("click", (event) => {
    const point = event as MouseEvent;
    const x = point.clientX || window.innerWidth / 2;
    const y = point.clientY || 180;
    playChime();
    burst(x, y, 12);
    floatNotes(x, y);
    addStars(1);
    growCrowd();
    cheer();
  });

  root.querySelectorAll<HTMLButtonElement>("[data-show]").forEach((button) => {
    button.addEventListener("click", () => {
      const show = button.dataset.show;
      if (show === "sing") {
        react("sing");
        katy.classList.remove("is-bounce");
        void katy.offsetWidth;
        katy.classList.add("is-bounce");
        const box = katy.getBoundingClientRect();
        floatNotes(box.left + box.width / 2, box.top);
        void playYay();
        cheer();
        addStars(1);
        growCrowd();
        return;
      }
      if (show === "firework") {
        react("firework");
        playFireworkPop();
        fireworks();
        cheer();
        addStars(1);
        growCrowd();
        return;
      }
      if (show === "shark") {
        react("shark");
        shark.hidden = false;
        tiger.hidden = true;
        playBassRiff();
        cheer();
        addStars(1);
        growCrowd();
        return;
      }
      if (show === "roar") {
        react("roar");
        tiger.hidden = false;
        shark.hidden = true;
        playJungleTom();
        void playVoice("yay-2");
        cheer();
        addStars(1);
        growCrowd();
        return;
      }
      if (show === "party") {
        if (partyOn) {
          stopStageShow();
          return;
        }
        partyOn = true;
        startPartyBeat();
        concert.classList.add("is-party");
        confetti.hidden = false;
        partyButton.classList.add("is-on");
        concert.dataset.react = "party";
        cheer();
      }
    });
  });
}
