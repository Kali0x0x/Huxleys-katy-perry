import { readFileSync } from "node:fs";

const videos = JSON.parse(readFileSync(new URL("../src/data/videos.json", import.meta.url), "utf8"));
const unique = [...new Map(videos.map((item) => [item.id, item])).values()];

let failed = 0;
for (const item of unique) {
  const url = `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${item.id}&format=json`;
  const response = await fetch(url);
  if (!response.ok) {
    console.error(`FAIL ${item.id} HTTP ${response.status}`);
    failed += 1;
    continue;
  }
  const data = await response.json();
  console.log(`OK ${item.id} | ${data.title}`);
}

if (unique.length < 63) {
  console.error(`Expected at least 63 videos, found ${unique.length}`);
  failed += 1;
}

if (failed) {
  console.error(`\n${failed} catalog check(s) failed`);
  process.exit(1);
}

console.log(`\n${unique.length} videos checked`);
