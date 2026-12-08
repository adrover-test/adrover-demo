import { useState, type FormEvent } from "react";
import type { ClientCampaign } from "../lib/campaignModel";
import { approveAdminCampaign } from "../lib/adminCampaignApi";
import { moneyFormat, numberFormat } from "../lib/campaign";

export function CampaignApproval({
  ad,
  onApproved,
}: {
  ad: ClientCampaign;
  onApproved: () => void;
}) {
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (!confirmed) {
      setError("Confirm that you have reviewed the campaign before approval.");
      return;
    }

    setBusy(true);
    setError("");
    try {
      await approveAdminCampaign(ad.id);
      onApproved();
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "The campaign approval could not be confirmed.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      className="dashboard-panel admin-section admin-campaign-approval"
      aria-labelledby="campaign-approval-heading"
    >
      <div className="dashboard-panel-heading">
        <div>
          <h2 id="campaign-approval-heading">Approve campaign</h2>
          <p>Review the requested delivery and amount before approving.</p>
        </div>
        <span className="campaign-status campaign-status-pending-approval">
          Pending approval
        </span>
      </div>
      <dl className="admin-campaign-summary">
        <div>
          <dt>Requested plays</dt>
          <dd>{numberFormat.format(ad.target)}</dd>
        </div>
        <div>
          <dt>Campaign amount</dt>
          <dd>{moneyFormat.format(ad.amount)}</dd>
        </div>
      </dl>
      <form onSubmit={submit}>
        <fieldset disabled={busy}>
          <label className="admin-confirm">
            <input
              type="checkbox"
              checked={confirmed}
              required
              onChange={(event) => setConfirmed(event.target.checked)}
            />
            <span>
              I have reviewed this campaign. Approval does not collect payment
              or start the campaign.
            </span>
          </label>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <button className="button yellow small" type="submit">
            {busy ? "Approving..." : "Approve campaign"}
          </button>
        </fieldset>
      </form>
    </section>
  );
}
