# Time tracking

The time each task took, without a timer: a day's computer activity read from [ActivityWatch](https://github.com/ActivityWatch/activitywatch), linked to the Tasks tab's tasks by a language model running in [LM Studio](https://lmstudio.ai).

ActivityWatch already records which app and window is in front on your computer. This plugin reads a day of it, shows the model your tasks and the day's activities, and asks which task each activity was work on. The model looks for a relationship between a window's title and a task (the same repository, file, document, ticket, site or subject) and says in a few words what it found. A browser on a task's document counts toward that task; Slack, music and an empty Finder window count toward none. You correct what it got wrong, and the day adds up per task.

Everything runs on your computer: ActivityWatch, LM Studio and the links.

## What you need

- **ActivityWatch**, running, with its window watcher and AFK watcher (both come with it). If you do not have it, the tab offers to install it (see [Installing ActivityWatch](#installing-activitywatch)). On macOS, give it the Accessibility permission it asks for; without it the watcher sees apps but no window titles, and titles are most of what the model goes on.
- **LM Studio**, with a model downloaded and its local server started (the Developer tab, or `lms server start`). A model of 7B parameters or more links more reliably than a smaller one. LM Studio loads the model on the first call if it is not in memory.
- **Tasks** switched on in Settings → Plugins, with at least one task.

## What it adds to the app

- A **Time tracking** tab. The sidebar lists the days, today first; a dot marks a day that holds links. The pane of a day shows:
  - a **timeline** of the day: which app was in front when, one colour per app, from the first counted minute to the last. Hover a stretch for its time, its app and its window title;
  - the time at the computer (time away from the keyboard and the lock screen left out), how much of it is linked to tasks, and how much is not;
  - **Time per task**: each task's time that day, beside its estimate when it has one, with a link to the task;
  - **Activities**: each app and window title with its time and a picker holding its task. A mark beside the picker means the model chose it; hover it for the model's reason.
- **Link to tasks** asks the model about the activities nobody has decided on yet, twelve per call, longest first. The day fills in as it goes; **Stop** keeps what was decided so far.
- The picker links an activity by hand: to a task, to **No task**, or back to **Not decided**. A link you made is never replaced by the model, and the next "Link to tasks" shows the model your links of that day as examples to follow.
- **Forget the model's links** clears what the model decided that day and keeps what you linked, so the day can be asked again (with another model, say).
- **Install ActivityWatch**, under a day that could not be read because ActivityWatch does not answer, and **Check ActivityWatch**, there and in Settings: see [Installing ActivityWatch](#installing-activitywatch).
- **Settings → Time tracking**: the two servers' addresses, each with a line saying whether it answers; whether ActivityWatch is recording; the model to ask; and how short an activity may be before it is left off the list (60 seconds by default). Shorter activities are counted in the day's total, never sent to the model, and count as not linked.
- The routes behind the tab, for a script:

  ```
  GET    /api/time-tracking/status
  GET    /api/time-tracking/settings
  PUT    /api/time-tracking/settings            { activityWatchUrl?, lmStudioUrl?, model?, minSeconds? }
  GET    /api/time-tracking/days
  GET    /api/time-tracking/days/:day           :day is 2026-12-12
  POST   /api/time-tracking/days/:day/infer     one step of "Link to tasks"
  PUT    /api/time-tracking/days/:day/link      { app, title, task }   task: "tasks/ship.md", or null for no task
  DELETE /api/time-tracking/days/:day/link      { app, title }
  DELETE /api/time-tracking/days/:day/links     the model's links of that day
  GET    /api/time-tracking/install             what can be installed here, and an install under way
  POST   /api/time-tracking/install             install ActivityWatch, or start the one that is there
  GET    /api/time-tracking/check               is ActivityWatch there and recording
  ```

  Not in the demo or the hosted app: the activity would be the server's, not yours.

## Installing ActivityWatch

Where ActivityWatch does not answer, the day's pane has an **Install ActivityWatch** button. Nothing is downloaded until you press it. Then:

1. The plugin downloads one release of ActivityWatch's classic distribution (0.14.3) from that release's page on [github.com/ActivityWatch/activitywatch](https://github.com/ActivityWatch/activitywatch/releases). The file's size and SHA-256 are pinned in the plugin (`src/server/activitywatch-release.json`), and a download that differs is deleted without being opened.
2. On **macOS** the disk image is mounted out of sight, `ActivityWatch.app` is copied to `/Applications` (to `~/Applications` when that is not writable) and started. An ActivityWatch already in one of those folders is started instead; nothing is downloaded. On **Windows** (x64) ActivityWatch's own installer is opened for you to go through.
3. The tab then checks every two seconds, for up to ten minutes, until all of these hold, and shows each as passed, failed or not looked at yet:
   - ActivityWatch answers at the address in Settings;
   - its window watcher has a bucket for this computer;
   - so has its AFK watcher;
   - the window in front was recorded in the last three minutes;
   - those records carry window titles. On macOS they do not until ActivityWatch has the Accessibility permission, and the failed line says where to give it;
   - the AFK watcher saw somebody at the keyboard in the last three minutes. Time away is left out of a day, so a watcher that sees nobody leaves every day empty. A watcher that sees nobody while the window in front keeps changing is stuck, and the check passes and says so (see below).

**A stuck AFK watcher.** On macOS 27 the idle time the AFK watcher reads can stop moving, and the watcher then says nobody has been at the keyboard for days while windows keep changing. A day whose AFK watcher saw nobody at all, while at least three different windows came to the front, is read without it: every window that was in front counts, except the lock screen, and the day says so above its timeline.

The day appears as soon as it can be read; a check that still fails stays above it until it passes. **Check ActivityWatch** runs the same checks once, whenever you like, for an ActivityWatch you installed yourself too.

On Linux, and on Windows on ARM, the plugin installs nothing and links to the release's page: the right package there depends on the distribution and the display server.

A newer ActivityWatch is offered once the pin is moved and the plugin released again:

```bash
bun scripts/pin-activitywatch.ts
```

## How the model is asked

One call per twelve activities, to LM Studio's OpenAI-compatible `POST /v1/chat/completions`:

- The prompt lists the tasks (name, project, whether it is done, and the start of the task's text) and the activities (app, window title, time that day). Open tasks come first, then done ones, since a task may have been finished that day; at most 80 tasks are listed, and their texts are cut to share the room, so the prompt fits a small model's context.
- The answer is held to a JSON schema (`response_format: json_schema`) whose only allowed values are the tasks and activities the prompt listed, plus "none". LM Studio enforces the schema while the model writes, so the model cannot name a task that is not there.
- The model gives its reason before its choice, and is told that a wrong link is worse than no link.
- An activity the model leaves out is kept as "no task", so a run always ends.

## What stays private

A window title is the name of a document, a page or a chat. So:

- **Nothing is written to the data folder.** The links are in `~/.specdriven/time-tracking/links.json` on this computer, per data folder and per day, and are never committed or pushed. Tasks are read, never changed.
- **Nothing is written to ActivityWatch.** The plugin queries it and that is all.
- **Installing ActivityWatch calls github.com**, for the installer and nothing else, and only when you press the button. Nothing about you or your data is sent with it.
- **Window titles go to LM Studio's address and nowhere else.** By default that is `http://localhost:1234`. If you point the plugin at an LM Studio on another machine, a day's window titles and your tasks' names and first lines are sent there.

## Limits

- An activity is linked to one task or none; its time is not split.
- Only the window watcher is read. The browser and editor watchers' extra detail (urls, file paths) is not used; a window's title usually carries it.
- A link names a task by its file. A task that is renamed or deleted keeps its time on the days it was linked, marked "No longer a task"; link those activities again to move the time.
- A day is this computer's calendar day, and holds what the ActivityWatch at the configured address recorded. With a synced ActivityWatch, the buckets read are this computer's.
- At most 200 activities are listed per day, the longest.
- The model can be wrong, most often on generic titles ("New Tab", "Inbox"). Check a day before you rely on its totals.

## Development

```bash
bun install
```

```bash
bun test
```

```bash
bunx tsc --noEmit -p .
```

The tests run the plugin inside the app, checked out beside this repository at `../specdriven-app`, with the real Tasks plugin switched on and small stand-in servers for ActivityWatch and LM Studio (`test/fakes.ts`). No test calls a real ActivityWatch, LM Studio or model, and none downloads or starts ActivityWatch: the install runs against a download served from memory and stand-in commands, and once, on a Mac, against the real `hdiutil` and `ditto` with a disk image the test makes.
