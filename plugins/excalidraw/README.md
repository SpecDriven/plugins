# Excalidraw

Diagrams and image markup for the Markdown editors in SpecDriven, drawn in
[Excalidraw](https://excalidraw.com). It began as a part of the app: a version
that still has it built in refuses this copy, and nothing changes there.

What it adds to every editable Markdown editor:

- **A diagram button** in the toolbar. It opens Excalidraw over the editor;
  **Insert** puts the drawing at the caret as an image.
- **Edit** on a diagram already in the text, in the Preview tab and in the
  toolbar while the caret is in its link. **Save** changes it in place.
- **Import** of a `.excalidraw` file, from the image picker or from the pane.
- **Mark up** on any other image stored in the data folder: boxes, arrows and
  text over it. Marked up again, the shapes are still shapes.

It is on in every folder once installed. Switch it off in
**Settings → Plugins**; diagrams already in a text stay there as images.

## How drawings are kept

A drawing is an image like any other, stored by the app in the data folder's
`.images/`. A diagram is an SVG with the Excalidraw scene inside it, so
excalidraw.com can open it too. A marked-up image is a PNG that also carries
its shapes and the address of the original, which stays as it was.

## What it loads, and from where

The Excalidraw library is about 12 MB. The app fetches it the first time a
drawing or an image is opened, not when it starts.

The fonts for text on the canvas come from `esm.sh`, pinned to the bundled
version of the library. Without a network, drawing works and text falls back
to another font. The font of Excalidraw's own menus is in the plugin.

## Layout

```
src/client.tsx        loaded with the app: the two tools, and which images they take
src/panes.tsx         loaded on demand: the two panes and the library
src/ui/               the panes, their styles, and the rules for names and stored markup
src/ui/libraryCss.ts  run at build time: the library's stylesheet with its font inside
scripts/postinstall.ts  after bun install: takes one Node-only word out of the library
test/                 bun test, against an app checkout
```

`@specdriven/client` is the app's own module (`src/plugins/sdk/client.ts` in
the app). The build points it — and React — at shims over what the running
app publishes.

To raise the Excalidraw version, change it in `package.json` and in
`src/ui/ExcalidrawPane.tsx`. `test/markupFrame.test.ts` then says whether the
markup pane's styles still fit the library's.
