export function assetUrl(path: string): string {
  const clean = path.replace(/^\.?\//, "");
  return new URL(clean, document.baseURI).href;
}
