// The panes' own styles (moved from the app's src/frontend/index.css): the
// near-full-window dialog, its header, and the frame that keeps Excalidraw's
// tools off an image being marked up. The dialog, its actions and its
// buttons are the app's classes, so a pane looks like the app around it.

export const PANE_CSS = `
/* Small round close control in the top-right corner, macOS-window style. */
.excalidraw-close {
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 1.55rem;
  height: 1.55rem;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: var(--hover);
  color: var(--text-2);
  font-size: 0.75rem;
  line-height: 1;
  cursor: pointer;
  transition: background 120ms ease, color 120ms ease;
}

.excalidraw-close:hover {
  background: var(--border-strong);
  color: var(--text-1);
}

.excalidraw-close:focus-visible {
  outline: none;
  box-shadow: 0 0 0 3px var(--ring);
}

/* Excalidraw pane (specs/editor/excalidraw-support.feature.md): a near-full-
   window dialog over the Markdown editor that opened it, its header holding
   the diagram's name and the one way out with a drawing — Insert. Excalidraw
   itself fills whatever box it is given, so the body gets a real height. */
.dialog.excalidraw-dialog {
  width: 96vw;
  max-width: none;
  height: 92vh;
  height: 92dvh;
  max-height: none;
  padding: 0;
  gap: 0;
  overflow: hidden;
}

.excalidraw-header {
  display: flex;
  align-items: center;
  gap: 0.8rem;
  padding: 0.6rem 0.9rem;
  border-bottom: 1px solid var(--border);
}

.excalidraw-header h3 {
  margin-right: 0.2rem;
}

/* A row, against .dialog label's column: the field sits beside its word. */
.excalidraw-dialog .excalidraw-name {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 0.5rem;
  flex: 1;
  min-width: 0;
  font-size: 0.8125rem;
  color: var(--text-2);
}

.excalidraw-name input {
  width: min(20rem, 100%);
}

.excalidraw-error {
  font-size: 0.75rem;
  color: var(--danger-fg);
}

/* While the diagram already in the text is being read back into the canvas
   (specs/editor/excalidraw-support.feature.md "Edit Excalidraw diagram"). */
.excalidraw-status {
  font-size: 0.75rem;
  color: var(--text-2);
}

.excalidraw-actions {
  flex: none;
}

/* The markup pane (specs/image-editor-markup.feature.md) names the image it
   opened where the diagram pane has its name field, taking the same room. */
.markup-alt {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 0.8125rem;
  color: var(--text-2);
}

.excalidraw-body {
  flex: 1;
  min-height: 0;
}

/* The markup pane (specs/image-editor-markup.feature.md "The tools never
   cover the image"). Excalidraw floats its tools over its canvas: the shape
   properties panel down the left, the toolbar across the top, zoom and undo
   in the bottom corner. Over a diagram that is fine; over an image being
   marked up, the panel hid the image's left edge the moment the pane opened.

   So the canvas gets a frame: a column on its left and a strip above it,
   which the tools are moved out into. Excalidraw sizes its canvas — and fits
   the image — to the box it is given, so what it is given is the room left
   over, and no pan or zoom can put the image under a tool.

   The lengths are Excalidraw's own, in rem as it has them: the panel is
   12.5rem wide and every tool stands 1rem off the edge. */
.markup-body {
  container: markup-body / size;
}

.markup-frame {
  /* The panel, with 1rem either side. */
  --markup-left: 14.5rem;
  /* The toolbar (2.75rem), its one line of hint, and the gaps around them. */
  --markup-top: 5.5rem;
  --markup-top-gap: 0.625rem;
  /* A small pane: the toolbar with a row under it, and the bar at the foot. */
  --markup-small-top: 6.5rem;
  --markup-small-bottom: 4.5rem;
  box-sizing: border-box;
  height: 100%;
  padding: var(--markup-small-top) 0 var(--markup-small-bottom);
}

/* Its tools stand outside its box, so the box must not clip them. The
   shadow is the frame's edge: a border would shift the canvas under the
   pointer, which Excalidraw places by the box's own corner.

   A pane too small for the column gets Excalidraw's phone layout, which has
   no panel standing open: its toolbar goes in a strip above the canvas and
   its bar in one below. That layout starts under 730px, so the canvas is
   held under that width — a pane between the two sizes gets the phone
   layout rather than a canvas with the panel over it. */
.markup-frame .excalidraw.excalidraw-container {
  max-width: 729px;
  margin-inline: auto;
  overflow: visible;
  box-shadow: 0 0 0 1px var(--border);
}

.markup-frame .excalidraw.excalidraw--mobile .FixedSideContainer_side_top {
  top: calc(var(--markup-top-gap) - var(--markup-small-top));
}

/* Library, lock and hand hang down the canvas's right edge; here they lie
   in the row under the toolbar, at its right end. */
.markup-frame .excalidraw.excalidraw--mobile .mobile-misc-tools-container {
  top: 3.25rem;
  right: 0;
  flex-direction: row;
  border-right: 1px solid var(--sidebar-border-color);
  border-radius: var(--border-radius-lg);
}

/* The hint shares that row: one line, clear of those three. */
.markup-frame .excalidraw.excalidraw--mobile .HintViewer {
  padding: 0 6.5rem;
}

.markup-frame .excalidraw.excalidraw--mobile .HintViewer > span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* The bar at the foot — and the properties it opens on request, which rise
   from it — down into the strip under the canvas. */
.markup-frame .excalidraw.excalidraw--mobile .App-bottom-bar {
  bottom: calc(-1 * var(--markup-small-bottom));
}

/* The frame, wherever the canvas inside it keeps Excalidraw's desktop
   layout: 730px wide beside the column, and — until it is 1000px wide —
   500px high under the strip. */
@container markup-body (min-width: calc(1000px + 14.5rem)) or ((min-width: calc(730px + 14.5rem)) and (min-height: calc(500px + 5.5rem))) {
  .markup-frame {
    padding: var(--markup-top) 0 0 var(--markup-left);
  }

  .markup-frame .excalidraw.excalidraw-container {
    max-width: none;
    box-shadow: -1px -1px 0 var(--border);
  }

  /* The top row — menu button, toolbar, Library — up into the strip, and its
     left end out to the column's edge; the panel hangs under the menu button,
     so it goes with it. */
  .markup-frame .excalidraw .FixedSideContainer_side_top {
    top: calc(var(--markup-top-gap) - var(--markup-top));
    left: calc(1rem - var(--markup-left));
  }

  /* The panel's height is Excalidraw's guess from a canvas it shares with the
     toolbar and the footer. Here it has the column down to zoom and undo:
     3.75rem of menu button above it, 3rem of footer below. */
  .markup-frame .excalidraw .App-menu__left {
    max-height: calc(100% - 6.75rem) !important;
  }

  /* The hint under the toolbar keeps to the one line the strip has for it. */
  .markup-frame .excalidraw .HintViewer {
    left: 50%;
    width: max-content;
    max-width: none;
    transform: translateX(-50%);
    white-space: nowrap;
  }

  /* Zoom and undo, from the canvas's bottom corner to the foot of the column. */
  .markup-frame .excalidraw .layer-ui__wrapper__footer {
    left: calc(-1 * var(--markup-left));
    right: 0;
    width: auto;
  }

  /* The help button would be the one tool left on the canvas; Help is in the
     menu too. */
  .markup-frame .excalidraw .layer-ui__wrapper__footer-right {
    display: none;
  }
}
`;
