// The roadmap's host half (specs/app/roadmap.feature.md): the markdown pages
// in the data repo's `roadmap` folder — listed, created, ordered, archived,
// read, saved, renamed and deleted — and the folder kept in step with the
// repo on every sync tick, all from what the app shares among its page
// folders. The pages and their documents are the app's, whose sync, search
// and commit messages know them.

import { pageFolderHost } from "@specdriven/host";

export default pageFolderHost("roadmap");
