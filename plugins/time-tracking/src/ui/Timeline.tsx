// The day's timeline: which app was in front when, from the first counted
// minute to the last, one colour per app — the day ActivityWatch's own
// timeline shows, with only the time the day counts. Hovering a stretch
// says when it was and what was in front; the legend names each colour, and
// the activities table below is the same time in words.

import { useState, type MouseEvent } from "react";
import { formatDuration, type TimelineSpan } from "../shared";

/** Apps that get a colour of their own; the rest share "Other". */
export const COLOURED_APPS = 7;
const OTHER = "Other";
const HOUR = 3600_000;

const two = (n: number) => String(n).padStart(2, "0");

/** A moment as the timeline writes it: `09:05`, this computer's time. */
export function clock(ms: number): string {
  const d = new Date(ms);
  return `${two(d.getHours())}:${two(d.getMinutes())}`;
}

/** Each app's time on the timeline, longest first. */
export function appTotals(spans: TimelineSpan[]): { app: string; seconds: number }[] {
  const totals = new Map<string, number>();
  for (const s of spans) totals.set(s.app, (totals.get(s.app) ?? 0) + (s.end - s.start) / 1000);
  return [...totals].map(([app, seconds]) => ({ app, seconds })).sort((a, b) => b.seconds - a.seconds || a.app.localeCompare(b.app));
}

/**
 * What the timeline spans: from the hour the first stretch began in to
 * the hour after the last one ended, at least an hour; and the hours to
 * mark on it, every hour up to a dozen of them, every two or three after.
 */
export function timelineRange(spans: TimelineSpan[]): { from: number; to: number; ticks: number[] } | null {
  if (spans.length === 0) return null;
  const first = new Date(Math.min(...spans.map((s) => s.start)));
  first.setMinutes(0, 0, 0);
  const last = new Date(Math.max(...spans.map((s) => s.end)));
  if (last.getMinutes() !== 0 || last.getSeconds() !== 0 || last.getMilliseconds() !== 0) {
    last.setMinutes(0, 0, 0);
    last.setTime(last.getTime() + HOUR);
  }
  const from = first.getTime();
  const to = Math.max(last.getTime(), from + HOUR);
  const hours = Math.round((to - from) / HOUR);
  const step = hours <= 12 ? 1 : hours <= 24 ? 2 : 3;
  const ticks: number[] = [];
  for (let h = 0; h <= hours; h += step) ticks.push(from + h * HOUR);
  return { from, to, ticks };
}

interface Hover {
  span: TimelineSpan;
  /** Where the pointer is across the track, 0 to 1. */
  x: number;
}

export function Timeline({ spans }: { spans: TimelineSpan[] }) {
  const [hover, setHover] = useState<Hover | null>(null);
  const range = timelineRange(spans);
  if (!range) return null;
  const totals = appTotals(spans);
  const coloured = totals.slice(0, COLOURED_APPS).map((t) => t.app);
  const slot = (app: string) => {
    const i = coloured.indexOf(app);
    return i === -1 ? "other" : String(i + 1);
  };
  const others = totals.slice(COLOURED_APPS);
  const legend = [
    ...totals.slice(0, COLOURED_APPS).map((t) => ({ ...t, slot: slot(t.app) })),
    ...(others.length > 0 ? [{ app: others.length === 1 ? others[0]!.app : `${OTHER} (${others.length} apps)`, seconds: others.reduce((s, t) => s + t.seconds, 0), slot: "other" }] : []),
  ];
  const width = range.to - range.from;
  const pos = (ms: number) => ((ms - range.from) / width) * 100;

  const track = (e: MouseEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (e.clientX - box.left) / box.width));
    const at = range.from + x * width;
    // The stretch under the pointer, or the nearest within a few pixels: a minute is a hair wide on a long day.
    const slack = (4 / box.width) * width;
    let best: TimelineSpan | null = null;
    let bestDistance = Number.POSITIVE_INFINITY;
    for (const s of spans) {
      const distance = at < s.start ? s.start - at : at > s.end ? at - s.end : 0;
      if (distance < bestDistance) {
        best = s;
        bestDistance = distance;
      }
    }
    setHover(best && bestDistance <= slack ? { span: best, x } : null);
  };

  return (
    <section className="tt-timeline" aria-label="Timeline">
      <div
        className="tt-track"
        role="img"
        aria-label={`From ${clock(range.from)} to ${clock(range.to)}: ${legend.map((l) => `${l.app} ${formatDuration(l.seconds)}`).join(", ")}`}
        onMouseMove={track}
        onMouseLeave={() => setHover(null)}
      >
        {spans.map((s) => (
          <span
            key={s.start}
            className={`tt-span${hover?.span === s ? " tt-span-hover" : ""}`}
            data-slot={slot(s.app)}
            style={{ left: `${pos(s.start)}%`, width: `${Math.max(0, pos(s.end) - pos(s.start))}%` }}
          />
        ))}
        {hover && (
          <div className={`tt-tip${hover.x > 0.6 ? " tt-tip-left" : ""}`} role="tooltip" style={{ left: `${hover.x * 100}%` }}>
            <span className="tt-tip-time">
              {clock(hover.span.start)}–{clock(hover.span.end)} · {formatDuration((hover.span.end - hover.span.start) / 1000)}
            </span>
            <span className="tt-tip-app">
              <span className="tt-swatch" data-slot={slot(hover.span.app)} aria-hidden="true" />
              {hover.span.app}
            </span>
            {hover.span.title && <span className="tt-tip-title">{hover.span.title}</span>}
          </div>
        )}
      </div>
      <div className="tt-ticks" aria-hidden="true">
        {range.ticks.map((t) => (
          <span key={t} style={{ left: `${pos(t)}%` }}>
            {clock(t)}
          </span>
        ))}
      </div>
      <ul className="tt-legend" aria-label="Apps">
        {legend.map((l) => (
          <li key={l.app}>
            <span className="tt-swatch" data-slot={l.slot} aria-hidden="true" />
            <span className="tt-legend-app">{l.app}</span>
            <span className="tt-legend-time">{formatDuration(l.seconds)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
