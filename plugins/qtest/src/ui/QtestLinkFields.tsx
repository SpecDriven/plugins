// Where a feature and a scenario link their qTest test case
// (specs/external-links/qtest-test-cases.feature.md "Link a qTest test case
// to a feature", "Link a qTest test case to a scenario"): the "Link qTest"
// chip in the feature's header with its popover, and the "qTest test case"
// field in the scenario editor. The app shows both while the plugin claims
// qTest's links (../client.tsx), and shows a scenario's link on its card
// itself.

import { useState } from "react";
import { ClipboardCheck, ExternalLink, X } from "lucide-react";
import {
  Popover,
  externalLinkLabel,
  formatExternalLink,
  useAppDialog,
  type FeatureLinkChipProps,
  type ScenarioLinkFieldProps,
} from "@specdriven/client";
import { EMPTY_DRAFT, draftOf, isBlankDraft, resolveDraft, withUrl, type CaseDraft } from "./linkDraft";

/** The url and the id of a test case, and the line they make in the feature file. */
export function CaseFields({
  draft,
  onChange,
  error,
  autoFocus,
}: {
  draft: CaseDraft;
  onChange: (draft: CaseDraft) => void;
  /** Why the last save was blocked by these fields, if it was. */
  error?: string | null;
  autoFocus?: boolean;
}) {
  const { link } = resolveDraft(draft);
  return (
    <>
      <div className="link-inputs">
        <input
          className="link-url"
          value={draft.url}
          placeholder="https://acme.qtestnet.com/p/1/portal/project#tab=testdesign&object=1&id=9"
          aria-label="Test case url"
          spellCheck={false}
          autoFocus={autoFocus}
          onChange={(e) => onChange(withUrl(draft, e.target.value))}
        />
        <input
          className="link-ticket"
          value={draft.ticket}
          placeholder="TC-42"
          aria-label="Test case id"
          spellCheck={false}
          onChange={(e) => onChange({ ...draft, ticket: e.target.value })}
        />
        {!isBlankDraft(draft) && (
          <button
            type="button"
            className="link"
            title="Remove the test case link"
            aria-label="Remove the test case link"
            onClick={() => onChange(EMPTY_DRAFT)}
          >
            <X size={12} aria-hidden="true" />
          </button>
        )}
      </div>
      {error ? (
        <p className="error">{error}</p>
      ) : link ? (
        <p className="hint link-preview">
          In the feature file: <code>{formatExternalLink(link)}</code>
        </p>
      ) : (
        <p className="hint link-preview">
          Paste the qTest test case's url and its id; the id fills in when the url gives it away.
        </p>
      )}
    </>
  );
}

/** The scenario editor's field: every whole link goes to the scenario, and anything partial says why it is none. */
export function QtestScenarioField({ link, onLink, onProblem, error }: ScenarioLinkFieldProps) {
  const [draft, setDraft] = useState(() => draftOf(link));
  const change = (next: CaseDraft) => {
    setDraft(next);
    const resolved = resolveDraft(next);
    onProblem(resolved.error ?? null);
    onLink(resolved.link);
  };
  return <CaseFields draft={draft} onChange={change} error={error} />;
}

/** The feature header's chip: the link and a way to open it, and the popover that sets or clears it. */
export function QtestFeatureChip({ link, saveLink }: FeatureLinkChipProps) {
  /** What the popover's fields hold; null while it is closed. */
  const [draft, setDraft] = useState<CaseDraft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const close = () => setDraft(null);
  useAppDialog(draft !== null, close);

  const save = async () => {
    if (!draft || saving) return;
    const resolved = resolveDraft(draft);
    if (resolved.error) {
      setError(resolved.error);
      return;
    }
    setSaving(true);
    const problem = await saveLink(resolved.link);
    setSaving(false);
    setError(problem);
    if (problem === null) close();
  };

  return (
    <span className="chip-anchor qtest-anchor">
      <button
        type="button"
        className={`chip${link ? "" : " muted"}`}
        aria-haspopup="dialog"
        aria-expanded={draft !== null}
        onClick={() => {
          setError(null);
          setDraft(draft === null ? draftOf(link) : null);
        }}
      >
        <ClipboardCheck size={14} aria-hidden="true" />
        {link ? externalLinkLabel(link) : "Link qTest"}
      </button>
      {link && (
        <a
          className="chip-ext"
          href={link.url}
          target="_blank"
          rel="noreferrer"
          title={link.url}
          aria-label={`Open ${externalLinkLabel(link)}`}
        >
          <ExternalLink size={12} aria-hidden="true" />
        </a>
      )}
      <Popover
        open={draft !== null}
        onClose={close}
        label="qTest test case for this feature"
        className="chip-popover"
        containerSelector=".qtest-anchor"
      >
        {draft !== null && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void save();
            }}
          >
            <p className="hint">The qTest test case that covers this feature. Clear the fields to remove the link.</p>
            <div className="link-field">
              <CaseFields
                draft={draft}
                onChange={(next) => {
                  setError(null);
                  setDraft(next);
                }}
                error={error}
                autoFocus
              />
            </div>
            <div className="dialog-actions">
              <button type="button" className="btn btn-secondary" onClick={close}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? "Saving…" : link && isBlankDraft(draft) ? "Remove link" : "Save"}
              </button>
            </div>
          </form>
        )}
      </Popover>
    </span>
  );
}
