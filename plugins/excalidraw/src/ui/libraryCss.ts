// Excalidraw's own stylesheet as text, its fonts inside it. Run as the
// plugin is built, not in the browser: `with { type: "macro" }` puts what it
// returns in the bundle (src/ui/PaneStyles.tsx).
//
// The sheet names the four files of its interface font by an address beside
// itself, and a plugin has no such address: it is served as scripts alone.

import { join } from "node:path";

export const LIBRARY = join(import.meta.dir, "../../node_modules/@excalidraw/excalidraw");

/** An address of a font file beside the stylesheet. */
const FONT = /url\((["']?)(\.\/[^"')]+\.woff2)\1\)/g;

export async function libraryCss(): Promise<string> {
  const dir = join(LIBRARY, "dist/prod");
  const css = await Bun.file(join(dir, "index.css")).text();
  const fonts = new Map<string, string>();
  for (const [, , file] of css.matchAll(FONT)) {
    const bytes = await Bun.file(join(dir, file!)).bytes();
    fonts.set(file!, `data:font/woff2;base64,${bytes.toBase64()}`);
  }
  return css.replace(FONT, (_, _quote, file: string) => `url("${fonts.get(file)}")`);
}
