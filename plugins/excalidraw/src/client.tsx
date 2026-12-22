// Excalidraw's browser half (specs/editor/excalidraw-support.feature.md,
// specs/image-editor-markup.feature.md in the app's specs), built into
// SpecDriven until it moved here: two tools for the images in a Markdown
// text. The diagram tool draws a new one, edits one already in the text and
// opens a `.excalidraw` file; the markup tool draws boxes and arrows over
// any other image stored in the data folder. The editor uploads what they
// hand back.
//
// This file is loaded as the app opens, so it holds the buttons and what
// decides which image gets one. The panes, and the library they are drawn
// in, are a part of their own (src/panes.tsx, "lazy" in package.json),
// fetched the first time one is opened.

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { PencilRuler, SquarePen } from "lucide-react";
import {
  useFocusTrap,
  type ClientConfig,
  type Context,
  type ImageTool,
  type ImageToolPaneProps,
  type Plugin,
} from "@specdriven/client";
import { diagramName, isDiagram, isExcalidrawFile } from "./ui/diagram";
import { canMarkUp } from "./ui/markup";

/** The plugin's id, as its manifest names it. */
const ID = "excalidraw";

/** The on-demand part's exports. */
type Panes = typeof import("./panes");
type LoadPanes = () => Promise<Panes>;

/** The panes once they are here; until then, and when they cannot be had, a dialog that can be closed. */
function WithPanes({
  load,
  onCancel,
  children,
}: {
  load: LoadPanes;
  onCancel: () => void;
  children: (panes: Panes) => ReactNode;
}) {
  const [panes, setPanes] = useState<Panes | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let gone = false;
    load().then(
      (m) => gone || setPanes(m),
      (err: unknown) => {
        console.error("Excalidraw could not be loaded", err);
        if (!gone) setFailed(true);
      },
    );
    return () => {
      gone = true;
    };
  }, [load]);
  return panes ? <>{children(panes)}</> : <Waiting failed={failed} onCancel={onCancel} />;
}

function Waiting({ failed, onCancel }: { failed: boolean; onCancel: () => void }) {
  const trapRef = useFocusTrap(true);
  return (
    <div
      className="dialog-backdrop"
      onKeyDown={(e) => {
        if (e.key !== "Escape") return;
        e.stopPropagation();
        e.preventDefault();
        onCancel();
      }}
    >
      <div ref={trapRef} className="dialog" role="dialog" aria-modal="true" aria-label="Excalidraw">
        {failed ? (
          <p role="alert">Excalidraw could not be loaded. Check the connection, then reload the page and try again.</p>
        ) : (
          <p role="status">Loading Excalidraw…</p>
        )}
        <div className="dialog-actions">
          <button type="button" className="btn btn-secondary" autoFocus onClick={onCancel}>
            {failed ? "Close" : "Cancel"}
          </button>
        </div>
      </div>
    </div>
  );
}

function diagramTool(load: LoadPanes): ImageTool {
  function DiagramToolPane({ open, onSave, onCancel }: ImageToolPaneProps) {
    // One object while the pane is open: a new one makes it read the diagram
    // again, over whatever was drawn since.
    const edit = useMemo(
      () =>
        open.mode === "edit"
          ? { url: open.image.src, name: diagramName(open.image.alt, open.image.src) }
          : undefined,
      [open],
    );
    return (
      <WithPanes load={load} onCancel={onCancel}>
        {({ ExcalidrawPane }) => (
          <ExcalidrawPane
            edit={edit}
            importFile={open.mode === "new" ? open.file : undefined}
            // Under the file's name, which carries the diagram's: renamed in
            // the pane, the link is renamed too.
            onInsert={(file) => onSave({ file })}
            onCancel={onCancel}
          />
        )}
      </WithPanes>
    );
  }
  return {
    id: "excalidraw-diagram",
    order: 10,
    Icon: PencilRuler,
    create: "Excalidraw diagram",
    files: { accept: ".excalidraw", opens: isExcalidrawFile },
    offer: ({ alt, src }) =>
      isDiagram(alt, src)
        ? {
            toolbar: `Edit diagram "${diagramName(alt, src)}"`,
            label: alt ? `Edit diagram "${alt}"` : "Edit diagram",
            title: "Edit this diagram in Excalidraw",
          }
        : null,
    Pane: DiagramToolPane,
  };
}

function markupTool(load: LoadPanes): ImageTool {
  function MarkupToolPane({ open, onSave, onCancel }: ImageToolPaneProps) {
    if (open.mode !== "edit") return null;
    const { alt, src } = open.image;
    return (
      <WithPanes load={load} onCancel={onCancel}>
        {({ MarkupPane }) => (
          <MarkupPane
            src={src}
            alt={alt}
            // The image keeps its alt: it is the same picture, marked up.
            onSave={(result) => onSave("file" in result ? { file: result.file, alt } : result)}
            onCancel={onCancel}
          />
        )}
      </WithPanes>
    );
  }
  return {
    id: "excalidraw-markup",
    order: 20,
    Icon: SquarePen,
    offer: ({ alt, src }) => {
      if (!canMarkUp(alt, src)) return null;
      const label = alt ? `Mark up image "${alt}"` : "Mark up image";
      return { toolbar: label, label, title: "Mark up this image" };
    },
    Pane: MarkupToolPane,
  };
}

const plugin: Plugin<Context> = {
  name: ID,
  inject: ["imageTools"],
  apply(ctx, config) {
    const { load } = config as ClientConfig;
    const loadPanes: LoadPanes = async () => {
      if (!load) throw new Error("this SpecDriven does not load a plugin's parts on demand");
      return load<Panes>("panes");
    };
    for (const tool of [diagramTool(loadPanes), markupTool(loadPanes)]) {
      ctx.effect(() => ctx.need("imageTools").add(tool));
    }
  },
};

export default plugin;
