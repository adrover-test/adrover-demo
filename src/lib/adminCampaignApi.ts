import { getAdminToken } from "./admin";

const baseUrl = (
  import.meta.env.VITE_API_BASE_URL ??
  (import.meta.env.DEV ? "https://localhost:7100" : "")
)
  .trim()
  .replace(/\/$/, "");
export const hasAdminCampaignApi = Boolean(baseUrl);

export type CampaignRefund = {
  paymentRecordId: string;
  refundId: string | null;
  amount: number;
  currency: string;
  status: "NotRequested" | "Pending" | "Processed" | "Failed" | "Unknown";
  error: string | null;
};
export type CampaignRefundSummary = {
  advertisementId: string;
  advertisementStatus: string;
  refunds: CampaignRefund[];
};

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function request(path: string, reason?: string): Promise<unknown> {
  if (!baseUrl) throw new Error("Connect the backend to reject campaigns and issue refunds.");
  const token = getAdminToken();
  if (!token) throw new Error("Sign in as a SuperAdmin to manage rejection refunds.");
  let response: Response;
  try {
    response = await fetch(`${baseUrl}/api/admin/advertisements/${path}`, {
      method: reason === undefined ? "GET" : "POST",
      headers: {
        Accept: "application/json", Authorization: `Bearer ${token}`,
        ...(reason === undefined ? {} : { "Content-Type": "application/json" }),
      },
      ...(reason === undefined ? {} : { body: JSON.stringify({ rejectionReason: reason }) }),
    });
  } catch {
    throw new Error("Could not confirm the rejection/refund outcome. Refresh the campaign before retrying; the same refund key will be reused.");
  }
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok || !record(body) || body.success !== true) {
    const error = record(body) && record(body.error) ? body.error.message : null;
    throw new Error(response.status === 401 || response.status === 403
      ? "Your SuperAdmin session has expired. Sign in again."
      : typeof error === "string" ? error : "Could not confirm the rejection/refund. Refresh before retrying.");
  }
  return body.data;
}

export async function rejectAdminCampaign(id: string, reason: string): Promise<void> {
  const result = await request(`${encodeURIComponent(id)}/reject`, reason);
  if (!record(result) || result.id !== id || result.status !== "Rejected")
    throw new Error("Rejection was not confirmed. Refresh this campaign before retrying.");
}

export async function getCampaignRefunds(id: string): Promise<CampaignRefundSummary> {
  const value = await request(`${encodeURIComponent(id)}/refunds`);
  if (!record(value) || value.advertisementId !== id
    || typeof value.advertisementStatus !== "string" || !Array.isArray(value.refunds))
    throw new Error("Refund status could not be read. Refresh before retrying.");
  return {
    advertisementId: id,
    advertisementStatus: value.advertisementStatus,
    refunds: value.refunds.map((entry: unknown) => {
      if (!record(entry) || typeof entry.paymentRecordId !== "string"
        || (entry.refundId !== null && typeof entry.refundId !== "string")
        || typeof entry.amount !== "number" || !Number.isFinite(entry.amount) || entry.amount <= 0
        || typeof entry.currency !== "string"
        || (entry.error !== null && typeof entry.error !== "string")
        || (entry.status !== "NotRequested" && entry.status !== "Pending" && entry.status !== "Processed"
          && entry.status !== "Failed" && entry.status !== "Unknown"))
        throw new Error("Refund details could not be read. Refresh before retrying.");
      return {
        paymentRecordId: entry.paymentRecordId, refundId: entry.refundId,
        amount: entry.amount, currency: entry.currency, status: entry.status, error: entry.error,
      };
    }),
  };
}
