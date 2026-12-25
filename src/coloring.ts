import { assetUrl } from "./lib/assets";
import { bounce, burst } from "./lib/fx";
import { addStars, awardBadge } from "./lib/progress";
import { playVoice, playYay } from "./lib/voice";

const PAGES = [
  "page-01-katy-star.png",
  "page-02-roar-tiger.png",
  "page-03-left-shark.png",
  "page-04-candy-castle.png",
  "page-05-firework-rocket.png",
  "page-06-xmas-sleigh.png",
  "page-07-pop-unicorn.png",
  "page-08-guitar-mic.png"
];

const COLORS = ["#ff3b6b", "#ff8a3d", "#ffd166", "#7ad36a", "#3ec6ff", "#7b6cff", "#ff6ad5", "#ffffff", "#2b2140", "#8b5a2b"];
const STICKERS = ["⭐", "🎀", "❤️", "🎅", "❄️", "🎵"];

type Tool = "bucket" | "brush" | "rainbow" | "sticker";

export function mountColoring(root: HTMLElement, onBack: () => void): void {
  root.innerHTML = `
    <div class="game-screen coloring-screen">
      <img class="scene-bg" src="${assetUrl("art/game-coloring.png")}" alt="" />
      <div class="game-bar">
        <button type="button" class="icon-btn" data-back aria-label="Back">←</button>
        <strong>Colour</strong>
        <button type="button" class="icon-btn" data-next aria-label="Next drawing">Next</button>
      </div>
      <canvas id="color-canvas" width="800" height="800" aria-label="Colouring page"></canvas>
      <div class="tool-row" role="toolbar" aria-label="Colour tools">
        <button type="button" class="tool-btn is-on" data-tool="bucket">Fill</button>
        <button type="button" class="tool-btn" data-tool="brush">Brush</button>
        <button type="button" class="tool-btn" data-tool="rainbow">Rainbow</button>
        <button type="button" class="tool-btn" data-tool="sticker">Stickers</button>
        <button type="button" class="tool-btn" data-undo>Undo</button>
        <button type="button" class="tool-btn" data-clear>Clear</button>
        <button type="button" class="tool-btn" data-save>Save</button>
      </div>
      <div class="sticker-row hidden" data-stickers></div>
      <div class="color-row" data-colors></div>
    </div>
  `;

  const canvas = root.querySelector<HTMLCanvasElement>("#color-canvas")!;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  const colorRow = root.querySelector("[data-colors]")!;
  const stickerRow = root.querySelector<HTMLElement>("[data-stickers]")!;
  let tool: Tool = "bucket";
  let color = COLORS[0];
  let sticker = STICKERS[0];
  let pageIndex = 0;
  let outline: ImageData | null = null;
  let drawing = false;
  let hue = 0;
  const history: ImageData[] = [];

  colorRow.innerHTML = COLORS.map((value, index) =>
    `<button type="button" class="color-dot${index === 0 ? " is-on" : ""}" data-color="${value}" style="background:${value}" aria-label="Colour"></button>`
  ).join("");
  stickerRow.innerHTML = STICKERS.map((value, index) =>
    `<button type="button" class="sticker-btn${index === 0 ? " is-on" : ""}" data-sticker="${value}">${value}</button>`
  ).join("");

  function snapshot(): void {
    history.push(ctx.getImageData(0, 0, 800, 800));
    if (history.length > 16) history.shift();
  }

  function luminance(r: number, g: number, b: number): number {
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  function isOutline(data: Uint8ClampedArray, i: number): boolean {
    return luminance(data[i], data[i + 1], data[i + 2]) < 96;
  }

  function restoreOutlines(): void {
    if (!outline) return;
    const current = ctx.getImageData(0, 0, 800, 800);
    const src = outline.data;
    const dst = current.data;
    for (let i = 0; i < src.length; i += 4) {
      const lum = luminance(src[i], src[i + 1], src[i + 2]);
      if (lum < 210) {
        const ink = Math.max(0, Math.min(1, (210 - lum) / 210));
        dst[i] = Math.round(dst[i] * (1 - ink) + src[i] * ink);
        dst[i + 1] = Math.round(dst[i + 1] * (1 - ink) + src[i + 1] * ink);
        dst[i + 2] = Math.round(dst[i + 2] * (1 - ink) + src[i + 2] * ink);
        dst[i + 3] = 255;
      }
    }
    ctx.putImageData(current, 0, 0);
  }

  function flood(x: number, y: number, fill: string): void {
    const image = ctx.getImageData(0, 0, 800, 800);
    const data = image.data;
    const start = (y * 800 + x) * 4;
    if (isOutline(data, start)) return;
    const sr = data[start];
    const sg = data[start + 1];
    const sb = data[start + 2];
    const [fr, fg, fb] = hexToRgb(fill);
    if (Math.abs(sr - fr) + Math.abs(sg - fg) + Math.abs(sb - fb) < 12) return;
    const seen = new Uint8Array(800 * 800);
    const stack = new Int32Array(800 * 800);
    let top = 0;
    stack[top++] = y * 800 + x;
    const close = (i: number) =>
      Math.abs(data[i] - sr) <= 48 && Math.abs(data[i + 1] - sg) <= 48 && Math.abs(data[i + 2] - sb) <= 48;

    while (top) {
      const pos = stack[--top];
      if (seen[pos]) continue;
      seen[pos] = 1;
      const i = pos * 4;
      if (isOutline(data, i) || !close(i)) continue;
      data[i] = fr;
      data[i + 1] = fg;
      data[i + 2] = fb;
      data[i + 3] = 255;
      const px = pos % 800;
      const py = (pos / 800) | 0;
      if (px > 0) stack[top++] = pos - 1;
      if (px < 799) stack[top++] = pos + 1;
      if (py > 0) stack[top++] = pos - 800;
      if (py < 799) stack[top++] = pos + 800;
    }

    // Paint light anti-aliased fringe so fills meet the outline without a white halo.
    for (let pass = 0; pass < 2; pass++) {
      for (let py = 1; py < 799; py++) {
        for (let px = 1; px < 799; px++) {
          const pos = py * 800 + px;
          const i = pos * 4;
          if (isOutline(data, i)) continue;
          const lum = luminance(data[i], data[i + 1], data[i + 2]);
          if (lum < 150) continue;
          const neighbors = [pos - 1, pos + 1, pos - 800, pos + 800];
          const touchesFill = neighbors.some((n) => data[n * 4] === fr && data[n * 4 + 1] === fg && data[n * 4 + 2] === fb);
          const touchesInk = neighbors.some((n) => isOutline(data, n * 4));
          if (touchesFill && (touchesInk || lum > 200)) {
            data[i] = fr;
            data[i + 1] = fg;
            data[i + 2] = fb;
          }
        }
      }
    }
    ctx.putImageData(image, 0, 0);
    restoreOutlines();
  }

  function canvasPoint(event: PointerEvent): { x: number; y: number } {
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(799, Math.floor(((event.clientX - rect.left) / rect.width) * 800))),
      y: Math.max(0, Math.min(799, Math.floor(((event.clientY - rect.top) / rect.height) * 800)))
    };
  }

  function stroke(x: number, y: number): void {
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = tool === "rainbow" ? 28 : 22;
    if (tool === "rainbow") {
      hue = (hue + 8) % 360;
      ctx.strokeStyle = `hsl(${hue} 90% 58%)`;
    } else {
      ctx.strokeStyle = color;
    }
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.restore();
    restoreOutlines();
  }

  async function loadPage(): Promise<void> {
    history.length = 0;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 800, 800);
    if (pageIndex < PAGES.length) {
      const image = new Image();
      image.src = assetUrl(`coloring/${PAGES[pageIndex]}`);
      await image.decode();
      ctx.drawImage(image, 0, 0, 800, 800);
    } else {
      drawProcedural(pageIndex - PAGES.length);
    }
    outline = ctx.getImageData(0, 0, 800, 800);
  }

  function drawProcedural(seed: number): void {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 800, 800);
    ctx.strokeStyle = "#111111";
    ctx.lineWidth = 10;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    const kinds = ["star", "heart", "note", "tree", "bow"];
    for (let i = 0; i < 7; i++) {
      const kind = kinds[(seed + i) % kinds.length];
      const x = 120 + ((seed * 97 + i * 140) % 560);
      const y = 120 + ((seed * 53 + i * 110) % 560);
      const size = 46 + ((seed + i * 13) % 36);
      drawOutline(kind, x, y, size);
    }
  }

  function drawOutline(kind: string, x: number, y: number, size: number): void {
    ctx.beginPath();
    if (kind === "star") {
      for (let i = 0; i < 10; i++) {
        const angle = -Math.PI / 2 + (i * Math.PI) / 5;
        const radius = i % 2 === 0 ? size : size * 0.45;
        const px = x + Math.cos(angle) * radius;
        const py = y + Math.sin(angle) * radius;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    } else if (kind === "heart") {
      ctx.moveTo(x, y + size * 0.3);
      ctx.bezierCurveTo(x - size, y - size * 0.4, x - size * 0.2, y - size, x, y - size * 0.25);
      ctx.bezierCurveTo(x + size * 0.2, y - size, x + size, y - size * 0.4, x, y + size * 0.3);
    } else if (kind === "note") {
      ctx.arc(x - size * 0.2, y + size * 0.35, size * 0.28, 0, Math.PI * 2);
      ctx.moveTo(x + size * 0.05, y + size * 0.35);
      ctx.lineTo(x + size * 0.05, y - size * 0.7);
      ctx.lineTo(x + size * 0.55, y - size * 0.45);
    } else if (kind === "tree") {
      ctx.moveTo(x, y - size);
      ctx.lineTo(x - size * 0.7, y);
      ctx.lineTo(x + size * 0.7, y);
      ctx.closePath();
      ctx.moveTo(x, y - size * 0.35);
      ctx.lineTo(x - size * 0.85, y + size * 0.55);
      ctx.lineTo(x + size * 0.85, y + size * 0.55);
      ctx.closePath();
    } else {
      ctx.ellipse(x - size * 0.35, y, size * 0.38, size * 0.28, -0.4, 0, Math.PI * 2);
      ctx.moveTo(x + size * 0.7, y);
      ctx.ellipse(x + size * 0.35, y, size * 0.38, size * 0.28, 0.4, 0, Math.PI * 2);
      ctx.moveTo(x + size * 0.16, y);
      ctx.arc(x, y, size * 0.16, 0, Math.PI * 2);
    }
    ctx.stroke();
  }

  canvas.addEventListener("pointerdown", (event) => {
    const point = canvasPoint(event);
    snapshot();
    if (tool === "bucket") {
      flood(point.x, point.y, color);
      addStars(1);
      burst(event.clientX, event.clientY, 8);
      return;
    }
    if (tool === "sticker") {
      ctx.font = "72px serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(sticker, point.x, point.y);
      restoreOutlines();
      return;
    }
    drawing = true;
    canvas.setPointerCapture(event.pointerId);
    ctx.beginPath();
    ctx.moveTo(point.x, point.y);
    stroke(point.x, point.y);
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!drawing) return;
    const point = canvasPoint(event);
    stroke(point.x, point.y);
  });
  const endStroke = () => {
    drawing = false;
  };
  canvas.addEventListener("pointerup", endStroke);
  canvas.addEventListener("pointercancel", endStroke);

  root.querySelector("[data-back]")!.addEventListener("click", onBack);
  root.querySelector("[data-next]")!.addEventListener("click", () => {
    pageIndex += 1;
    void loadPage();
    bounce(root.querySelector("[data-next]")!);
  });
  root.querySelectorAll<HTMLButtonElement>("[data-tool]").forEach((button) => {
    button.addEventListener("click", () => {
      tool = button.dataset.tool as Tool;
      root.querySelectorAll("[data-tool]").forEach((item) => item.classList.toggle("is-on", item === button));
      stickerRow.classList.toggle("hidden", tool !== "sticker");
      bounce(button);
    });
  });
  colorRow.addEventListener("click", (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-color]");
    if (!button) return;
    color = button.dataset.color || color;
    colorRow.querySelectorAll(".color-dot").forEach((item) => item.classList.toggle("is-on", item === button));
  });
  stickerRow.addEventListener("click", (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-sticker]");
    if (!button) return;
    sticker = button.dataset.sticker || sticker;
    stickerRow.querySelectorAll(".sticker-btn").forEach((item) => item.classList.toggle("is-on", item === button));
  });
  root.querySelector("[data-undo]")!.addEventListener("click", () => {
    const previous = history.pop();
    if (previous) ctx.putImageData(previous, 0, 0);
  });
  root.querySelector("[data-clear]")!.addEventListener("click", () => {
    snapshot();
    if (outline) ctx.putImageData(outline, 0, 0);
  });
  root.querySelector("[data-save]")!.addEventListener("click", () => {
    const link = document.createElement("a");
    link.download = "huxley-colouring.png";
    link.href = canvas.toDataURL("image/png");
    link.click();
    try {
      localStorage.setItem("huxley-katy-coloring", canvas.toDataURL("image/png"));
    } catch {
      /* quota */
    }
    awardBadge("color");
    addStars(2);
    void playYay();
  });

  void loadPage();
  void playVoice("intro-coloring");
}

function hexToRgb(hex: string): [number, number, number] {
  const value = hex.replace("#", "");
  return [
    Number.parseInt(value.slice(0, 2), 16),
    Number.parseInt(value.slice(2, 4), 16),
    Number.parseInt(value.slice(4, 6), 16)
  ];
}
