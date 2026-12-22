// specs/editor/excalidraw-support.feature.md "Create new Excalidraw diagram":
// the pane's export is handed to the image upload under a name that gives the
// embedded link the same shape as an excalidraw.com export pasted in by hand —
// `![<name>.excalidraw](/api/images/<name>-excalidraw-<hash>.svg)`.
import { describe, expect, test } from "bun:test";
import {
  diagramFileName,
  diagramName,
  importedName,
  isDiagram,
  isExcalidrawFile,
  svgFile,
} from "../src/ui/diagram";
import { storeImage } from "@specdriven/app/src/server/images";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

describe("diagramFileName", () => {
  test("slugs the name the server's way and marks it as an Excalidraw export", () => {
    expect(diagramFileName("Order flow")).toBe("order-flow.excalidraw.svg");
    expect(diagramFileName("  My Flow!  ")).toBe("my-flow.excalidraw.svg");
    expect(diagramFileName("Claims/Home")).toBe("claims-home.excalidraw.svg");
  });

  test("falls back to 'diagram' when nothing slugs", () => {
    expect(diagramFileName("")).toBe("diagram.excalidraw.svg");
    expect(diagramFileName("   ")).toBe("diagram.excalidraw.svg");
    expect(diagramFileName("日本語")).toBe("diagram.excalidraw.svg");
  });
});

describe("svgFile", () => {
  test("wraps the markup as an SVG image file under the diagram name", async () => {
    const file = svgFile("<svg xmlns=\"http://www.w3.org/2000/svg\"></svg>", "Order flow");
    expect(file.name).toBe("order-flow.excalidraw.svg");
    expect(file.type).toBe("image/svg+xml");
    expect(await file.text()).toBe("<svg xmlns=\"http://www.w3.org/2000/svg\"></svg>");
  });
});

describe("the exported diagram through the image pipeline", () => {
  test("lands as <name>-excalidraw-<hash>.svg, the alt keeping <name>.excalidraw", async () => {
    const root = await mkdtemp(join(tmpdir(), "specdriven-excalidraw-"));
    try {
      const file = svgFile("<svg xmlns=\"http://www.w3.org/2000/svg\"></svg>", "Order flow");
      const stored = await storeImage(root, file.name, new Uint8Array(await file.arrayBuffer()));
      expect(stored).toMatch(/^order-flow-excalidraw-[0-9a-f]{8}\.svg$/);
      // What addImages (the app's MarkdownEditor.tsx) uses as the alt text.
      expect(file.name.replace(/\.[^.]*$/, "")).toBe("order-flow.excalidraw");
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});

// specs/editor/excalidraw-support.feature.md "Edit Excalidraw diagram": an
// image in the text is one the pane can reopen when either mark is there —
// the alt an insert left, or the stored file's own name.
describe("recognising a diagram in the text", () => {
  test("takes the alt an inserted or pasted export carries", () => {
    expect(isDiagram("order-flow.excalidraw", "/api/images/anything.svg")).toBe(true);
    expect(diagramName("order-flow.excalidraw", "/api/images/anything.svg")).toBe("order-flow");
  });

  test("takes the stored file's name when the alt was retyped", () => {
    const src = "/api/images/order-flow-excalidraw-1a2b3c4d.svg";
    expect(isDiagram("The order flow", src)).toBe(true);
    expect(diagramName("The order flow", src)).toBe("order-flow");
  });

  test("reads through a query or fragment on the url", () => {
    expect(isDiagram("", "/api/images/flow-excalidraw-1a2b3c4d.svg?v=2")).toBe(true);
    expect(diagramName("", "/api/images/flow-excalidraw-1a2b3c4d.svg#top")).toBe("flow");
  });

  test("leaves ordinary images alone", () => {
    expect(isDiagram("shot", "/api/images/shot-1a2b3c4d.png")).toBe(false);
    // An excalidraw-looking name without the hash storeImage gives is not one.
    expect(isDiagram("shot", "/api/images/my-excalidraw-notes.svg")).toBe(false);
    expect(isDiagram("excalidraw", "/api/images/shot-1a2b3c4d.png")).toBe(false);
  });

  test("falls back to 'diagram' when the link says nothing", () => {
    expect(diagramName(".excalidraw", "/api/images/x-1a2b3c4d.svg")).toBe("diagram");
    expect(diagramName("", "/x.svg")).toBe("diagram");
  });
});

// specs/editor/excalidraw-support.feature.md "Import Excalidraw file": a file
// picked in the editor or the pane is a scene file by its name alone —
// browsers give `.excalidraw` no MIME type — and the diagram it becomes
// takes the file's stem as its name.
describe("recognising a .excalidraw file", () => {
  test("by its extension, whatever the case", () => {
    expect(isExcalidrawFile("TheBigPicture.excalidraw")).toBe(true);
    expect(isExcalidrawFile("flow.EXCALIDRAW")).toBe(true);
    expect(isExcalidrawFile("order.flow.excalidraw")).toBe(true);
  });

  test("not an export, a library, or a name merely mentioning it", () => {
    expect(isExcalidrawFile("flow.excalidraw.svg")).toBe(false);
    expect(isExcalidrawFile("flow.excalidraw.png")).toBe(false);
    expect(isExcalidrawFile("shapes.excalidrawlib")).toBe(false);
    expect(isExcalidrawFile("excalidraw.json")).toBe(false);
    expect(isExcalidrawFile("excalidraw")).toBe(false);
  });
});

describe("importedName", () => {
  test("is the file's stem, as the diagram's name", () => {
    expect(importedName("TheBigPicture.excalidraw")).toBe("TheBigPicture");
    expect(importedName("order.flow.excalidraw")).toBe("order.flow");
    expect(importedName("/Users/me/specs/Claims Flow.excalidraw")).toBe("Claims Flow");
  });

  test("falls back to 'diagram' when the file has no stem", () => {
    expect(importedName(".excalidraw")).toBe("diagram");
    expect(importedName("  .excalidraw")).toBe("diagram");
    expect(importedName("notes.txt")).toBe("diagram");
  });

  test("slugs into the same link shape as a drawn diagram", () => {
    expect(diagramFileName(importedName("TheBigPicture.excalidraw"))).toBe(
      "thebigpicture.excalidraw.svg",
    );
  });
});
