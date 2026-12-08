import { useCallback, useEffect, useState } from "react";
import { send } from "../lib/advertisementApi";
import { moneyFormat } from "../lib/campaign";

type Payment = {
  paymentLinkUrl: string | null;
  paymentLinkEmailSentAt: string | null;
  paymentLinkStatus: string | null;
  status: string;
  paymentMethod: string;
  isPaymentLink: boolean;
};

function readPayment(value: unknown): Payment | null {
  if (value === null) return null;
  if (typeof value !== "object" || Array.isArray(value) ||
      !("paymentLinkUrl" in value) ||
      (value.paymentLinkUrl !== null && typeof value.paymentLinkUrl !== "string") ||
      !("paymentLinkEmailSentAt" in value) ||
      (value.paymentLinkEmailSentAt !== null && typeof value.paymentLinkEmailSentAt !== "string") ||
      !("paymentLinkStatus" in value) ||
      (value.paymentLinkStatus !== null && typeof value.paymentLinkStatus !== "string") ||
      !("status" in value) || typeof value.status !== "string" ||
      !("paymentMethod" in value) || typeof value.paymentMethod !== "string" ||
      !("isPaymentLink" in value) || typeof value.isPaymentLink !== "boolean")
    throw new Error("Payment details could not be confirmed. Refresh before continuing.");
  if (value.paymentLinkUrl !== null) {
    const url = new URL(value.paymentLinkUrl);
    if (url.protocol !== "https:") throw new Error("The payment link is invalid.");
  }
  return {
    paymentLinkUrl: value.paymentLinkUrl, paymentLinkEmailSentAt: value.paymentLinkEmailSentAt,
    paymentLinkStatus: value.paymentLinkStatus,
    status: value.status, paymentMethod: value.paymentMethod, isPaymentLink: value.isPaymentLink,
  };
}

export function AdminCampaignPayment({
  id, amount, disabled = false, onRecorded,
}: {
  id: string;
  amount: number;
  disabled?: boolean;
  onRecorded: () => void;
}) {
  const [payment, setPayment] = useState<Payment | null>(null);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [choice, setChoice] = useState<"link" | "cash">("link");
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const path = `/api/client-access/payments/${encodeURIComponent(id)}`;

  const load = useCallback(async () => {
    setPayment(readPayment(await send(`${path}/link`, { method: "GET" })));
    setLoaded(true);
  }, [path]);

  useEffect(() => {
    let active = true;
    load().catch((failure: unknown) => {
      if (active) setError(failure instanceof Error ? failure.message : "Could not load payment.");
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [load]);

  async function submit(action: "link" | "cash" | "link/refresh") {
    if (busy) return;
    if (action === "cash" && !confirmed) {
      setError("Confirm that the full cash payment has been received.");
      return;
    }
    setBusy(true);
    setError("");
    setStatus("");
    try {
      await send(`${path}/${action}`, { method: "POST" });
      await load();
      if (action === "cash") {
        setStatus("Cash payment recorded.");
        onRecorded();
      } else {
        setStatus(action === "link" ? "Payment link saved and submitted to the mail server." : "Payment status refreshed.");
        onRecorded();
      }
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not confirm payment.");
      try {
        await load();
      } catch (refreshFailure) {
        setError(`${failure instanceof Error ? failure.message : "Payment could not be confirmed."} ${
          refreshFailure instanceof Error ? refreshFailure.message : "Refresh the campaign before retrying."
        }`);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="dashboard-panel" aria-label="Admin payment options">
      <h2>Payment · {moneyFormat.format(amount)}</h2>
      {loading ? <p role="status">Loading payment options...</p> : loaded ? (
        <>
          {payment?.isPaymentLink ? (
            <>
              {payment.paymentLinkUrl && (
                <p>Payment link: <a href={payment.paymentLinkUrl} target="_blank" rel="noopener noreferrer">{payment.paymentLinkUrl}</a></p>
              )}
              <p>Status: {payment.status}. {payment.paymentLinkEmailSentAt ? "Email accepted by the mail server." : "Email not confirmed."}</p>
              {payment.paymentLinkStatus && <p>Razorpay link: {payment.paymentLinkStatus}.</p>}
              {(payment.paymentLinkStatus === "expired" || payment.paymentLinkStatus === "cancelled") &&
                <p>The link is no longer payable. Contact support before arranging another payment.</p>}
              {payment.status !== "Completed" && payment.status !== "Refunded" && (
                <div className="registration-actions">
                  {!payment.paymentLinkEmailSentAt && payment.paymentLinkStatus !== "expired" && payment.paymentLinkStatus !== "cancelled" &&
                    <button className="button yellow small" type="button" disabled={busy || disabled} onClick={() => void submit("link")}>Send saved link</button>}
                  {payment.paymentLinkUrl && <button className="button ghost small" type="button" disabled={busy} onClick={() => void submit("link/refresh")}>Refresh payment status</button>}
                </div>
              )}
            </>
          ) : payment ? (
            <p>{payment.paymentMethod || "Payment"}: {payment.status}.</p>
          ) : (
            <>
              <fieldset disabled={busy || disabled}>
                <legend>Choose payment method</legend>
                <label><input type="radio" name={`payment-${id}`} checked={choice === "link"} onChange={() => setChoice("link")} /> Email a Razorpay payment link</label>
                <label><input type="radio" name={`payment-${id}`} checked={choice === "cash"} onChange={() => setChoice("cash")} /> Record cash payment</label>
                {choice === "cash" && (
                  <label><input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} /> I confirm the full amount was received in cash.</label>
                )}
              </fieldset>
              <button className="button yellow small" type="button" disabled={busy || disabled || (choice === "cash" && !confirmed)} onClick={() => void submit(choice)}>
                {busy ? "Saving..." : choice === "cash" ? "Record cash payment" : "Generate and email payment link"}
              </button>
            </>
          )}
        </>
      ) : <button className="button ghost small" type="button" onClick={() => {
        setLoading(true);
        setError("");
        void load().catch((failure: unknown) => setError(failure instanceof Error ? failure.message : "Could not load payment."))
          .finally(() => setLoading(false));
      }}>Retry loading payment</button>}
      {status && <p role="status">{status}</p>}
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  );
}
