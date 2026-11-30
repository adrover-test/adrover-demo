import {
  hasPlaybackStarted,
  isCampaignLocked,
  type SchedulingState,
} from "../lib/scheduling";

export function SchedulingStatus({
  state,
}: {
  state: SchedulingState & { status?: string; plays?: number };
}) {
  const started = hasPlaybackStarted(state);
  const locked = isCampaignLocked(state);
  const contentReady =
    (state.contentState ?? "").toLowerCase() === "ready" || started;
  const schedulingReady = Boolean(state.readyForScheduling);
  if (
    !started &&
    !locked &&
    !state.contentState &&
    state.readyForScheduling === undefined &&
    !state.setupValidationMessage
  )
    return null;

  const statusLabel =
    state.status === "Pending approval"
      ? "Pending approval"
      : state.status === "Approved"
        ? "Approved"
        : state.status === "Rejected"
          ? "Needs changes"
          : "Campaign status";

  return (
    <div className="scheduling-status" aria-label="Scheduling details">
      <span className="scheduling-status-pill">{statusLabel}</span>
      <ol className="scheduling-steps" aria-label="Scheduling progress">
        <li className="is-complete">
          <span className="scheduling-step-dot" aria-hidden="true">
            Ⓟ
          </span>
          <span>Awaiting review</span>
        </li>
        <li className={locked ? "is-complete" : undefined}>
          <span className="scheduling-step-dot" aria-hidden="true">
            🔒
          </span>
          <span>Edits locked</span>
        </li>
        <li className={contentReady ? "is-complete" : undefined}>
          <span className="scheduling-step-dot" aria-hidden="true">
            ✓
          </span>
          <span>
            Content status: {state.contentState ?? (started ? "Ready" : "Pending")}
          </span>
        </li>
        <li className={schedulingReady ? "is-complete" : undefined}>
          <span className="scheduling-step-dot" aria-hidden="true">
            🗓
          </span>
          <span>{schedulingReady ? "Ready for scheduling" : "Not ready for scheduling"}</span>
        </li>
      </ol>
      {state.setupValidationMessage && (
        <p className="error" role="alert">
          {state.setupValidationMessage}
        </p>
      )}
    </div>
  );
}
