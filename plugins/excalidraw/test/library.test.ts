// What the plugin takes from the Excalidraw package besides its code: the
// stylesheet with its font put inside it as the plugin is built, and the
// address the canvas fonts come from, which names a version.
import { expect, test } from "bun:test";
import { join } from "node:path";
import { LIBRARY, libraryCss } from "../src/ui/libraryCss";

test("the interface font is inside the stylesheet, so nothing is asked for beside it", async () => {
  const css = await libraryCss();
  const fonts = [...css.matchAll(/url\("data:font\/woff2;base64,([^"]+)"\)/g)].map((m) =>
    Buffer.from(m[1]!, "base64").subarray(0, 4).toString("latin1"),
  );
  expect(fonts).toEqual(["wOF2", "wOF2", "wOF2", "wOF2"]);
  // Every other address is data already.
  const addresses = [...css.matchAll(/url\(\s*["']?([^"')]{0,5})/g)].map((m) => m[1]);
  expect(new Set(addresses)).toEqual(new Set(["data:"]));
});

test("the canvas fonts come from the version of the library that is bundled", async () => {
  const { version } = await Bun.file(join(LIBRARY, "package.json")).json();
  const pane = await Bun.file(join(import.meta.dir, "../src/ui/ExcalidrawPane.tsx")).text();
  expect(pane).toContain(`EXCALIDRAW_VERSION = "${version}"`);
});

test("only the on-demand part holds the library", async () => {
  const read = (file: string) => Bun.file(join(import.meta.dir, "../dist", file)).text();
  const [client, panes] = await Promise.all([read("client.js"), read("panes.js")]);
  // Compared as yes or no: a failure would print twelve megabytes otherwise.
  const library = [".FixedSideContainer", "data:font/woff2;base64,"];
  expect(library.map((mark) => client.includes(mark))).toEqual([false, false]);
  expect(library.map((mark) => panes.includes(mark))).toEqual([true, true]);
  expect(client.length).toBeLessThan(200_000);
});

test("the built files name no folder of the computer they were built on", async () => {
  for (const file of ["client.js", "panes.js"]) {
    const code = await Bun.file(join(import.meta.dir, "../dist", file)).text();
    // As yes or no, for the same reason.
    expect([file, code.includes("__dirname"), /\/(Users|home|private|tmp)\//.test(code)]).toEqual([file, false, false]);
  }
});
