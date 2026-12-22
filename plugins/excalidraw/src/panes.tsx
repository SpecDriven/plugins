// The part of the plugin fetched when a pane is first opened ("lazy" in
// package.json): the two panes and the Excalidraw library they are drawn in,
// about 12 MB. src/client.tsx asks for it by name; nothing else may import
// it, or the library would load with the app.

export { ExcalidrawPane } from "./ui/ExcalidrawPane";
export { MarkupPane } from "./ui/MarkupPane";
