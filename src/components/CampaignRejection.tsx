import { useCallback, useState, type FormEvent } from "react";
import type { ClientCampaign } from "../lib/campaignModel";
import {
  getCampaignRefunds,
  rejectAdminCampaign,
} from "../lib/adminCampaignApi";
import { useClientResource } from "../lib/useClientResource";
import { moneyFormat } from "../lib/campaign";

export function CampaignRejection({
  ad,
  onChanged,
}: {
  ad: ClientCampaign;
  onChanged: () => void;
}) {
  const load = useCallback(() => getCampaignRefunds(ad.id), [ad.id]);
  const { data, loading, error: loadError, refresh } = useClientResource(load);
  const [reason, setReason] = useState(ad.rejectionReason ?? "");
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const rejected =
    ad.status === "Rejected" || data?.advertisementStatus === "Rejected";
  const canRetry = data?.refunds.some(
    (refund) =>
      !refund.refundId &&
      (refund.status === "Unknown" ||
        refund.status === "Failed" ||
        refund.status === "NotRequested"),
  );
  const canReject =
    ad.status === "Pending approval" || ad.status === "Approved";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (!confirmed || !reason.trim()) {
      setError("Enter a rejection reason and confirm the automatic refund.");
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await rejectAdminCampaign(ad.id, reason.trim());
      setNotice(
        "Advertisement rejected. Check each refund status below; pending refunds are not yet completed.",
      );
      setConfirmed(false);
      refresh();
      onChanged();
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "The outcome is unconfirmed. Refresh before retrying.",
      );
      refresh();
      onChanged();
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      className="dashboard-panel admin-section admin-campaign-rejection"
      aria-label="Rejection and refund"
    >
      <div className="dashboard-panel-heading">
        <div>
          <h2>{rejected ? "Rejection & refund status" : "Reject campaign"}</h2>
          <p>
            Rejecting a paid campaign automatically requests a full refund to
            its original payment method through Razorpay.
          </p>
        </div>
      </div>
      <p>
        Unpaid campaigns have no refund. Campaigns that have started or have
        external schedules cannot be rejected here.
      </p>
      <p>Recorded paid amount: {moneyFormat.format(ad.paidAmount)}</p>
      {loading && <p role="status">Loading refund status...</p>}
      {loadError && (
        <p className="error" role="alert">
          {loadError}
        </p>
      )}
      {data && data.refunds.length === 0 && (
        <p>
          No captured payment is recorded. Any payment captured after rejection
          will also be submitted for refund.
        </p>
      )}
      {data?.refunds.map((refund) => (
        <article key={refund.paymentRecordId}>
          <p>
            <strong>
              {refund.currency} {refund.amount.toFixed(2)} - {refund.status}
            </strong>
          </p>
          {refund.refundId && <p>Razorpay refund ID: {refund.refundId}</p>}
          {refund.status === "Pending" && (
            <p>Razorpay accepted the refund; processing is not complete.</p>
          )}
          {refund.status === "Processed" && (
            <p>
              Razorpay reports this refund as processed. Bank credit timing may
              vary.
            </p>
          )}
          {refund.status === "Unknown" && (
            <p>
              Do not create a separate refund. Refresh or retry this original
              rejection safely.
            </p>
          )}
          {refund.error && (
            <p className="error" role="alert">
              {refund.error}
            </p>
          )}
        </article>
      ))}
      <button
        className="button ghost small"
        type="button"
        disabled={busy || loading}
        onClick={() => {
          refresh();
          onChanged();
        }}
      >
        Refresh refund status
      </button>
      {((canReject && !rejected) || (rejected && canRetry)) && (
        <form onSubmit={submit}>
          <fieldset disabled={busy || loading || Boolean(loadError)}>
            <div className="field">
              <label htmlFor="rejection-reason">Rejection reason</label>
              <textarea
                id="rejection-reason"
                required
                maxLength={1000}
                value={reason}
                readOnly={rejected}
                onChange={(event) => setReason(event.target.value)}
              />
            </div>
            <label className="admin-confirm">
              <input
                type="checkbox"
                required
                checked={confirmed}
                onChange={(event) => setConfirmed(event.target.checked)}
              />
              <span>
                I confirm rejection and a full refund of every captured campaign
                payment to its original payment method.
              </span>
            </label>
            <button type="submit" className="button yellow small">
              {busy
                ? "Processing..."
                : rejected
                  ? "Retry original refund"
                  : "Reject & refund"}
            </button>
          </fieldset>
        </form>
      )}
      {ad.rejectionReason && <p>Reason: {ad.rejectionReason}</p>}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {notice && <p role="status">{notice}</p>}
    </section>
  );
}
