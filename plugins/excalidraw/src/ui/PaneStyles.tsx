// The styles a pane needs, on the page for as long as it is open: the
// library's, then the panes' own, which move some of its tools.

import { libraryCss } from "./libraryCss" with { type: "macro" };
import { PANE_CSS } from "./styles";

const LIBRARY_CSS = libraryCss() as unknown as string;

export function PaneStyles() {
  return (
    <>
      <style data-plugin="excalidraw-library">{LIBRARY_CSS}</style>
      <style data-plugin="excalidraw">{PANE_CSS}</style>
    </>
  );
}
