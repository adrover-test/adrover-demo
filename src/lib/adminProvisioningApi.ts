import { getAdminToken } from "./admin";

const baseUrl = (import.meta.env.VITE_API_BASE_URL ?? "https://localhost:7100")
  .trim()
  .replace(/\/$/, "");

type Account = {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  role: "Client" | "SuperAdmin";
};

type Draft = {
  name: string;
  brand: string;
  targetArea: string;
  videoDurationSeconds: number;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function post(path: string, payload: Account | Draft): Promise<unknown> {
  if (!baseUrl)
    throw new Error("Connect the backend to create accounts and campaigns.");
  const token = getAdminToken();
  if (!token)
    throw new Error(
      "Sign in as a SuperAdmin to create accounts and campaigns.",
    );
  let response: Response;
  try {
    response = await fetch(`${baseUrl}/api/admin/${path}`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error(
      "The result could not be confirmed. Check the directory before trying again.",
    );
  }
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok || !isRecord(body) || body.success !== true) {
    const errors =
      isRecord(body) && Array.isArray(body.errors)
        ? body.errors
            .filter((value): value is string => typeof value === "string")
            .join(" ")
        : "";
    const message =
      isRecord(body) && typeof body.message === "string"
        ? body.message
        : isRecord(body) &&
            isRecord(body.error) &&
            typeof body.error.message === "string"
          ? body.error.message
          : "";
    throw new Error(
      response.status === 401 || response.status === 403
        ? "Your SuperAdmin session has expired or lacks permission. Sign in again."
        : errors ||
            message ||
            "The result could not be confirmed. Check the directory before trying again.",
    );
  }
  return body.data;
}

export async function createAdminAccount(details: Account): Promise<void> {
  const result = await post("accounts", details);
  if (
    !isRecord(result) ||
    typeof result.id !== "string" ||
    !result.id ||
    result.role !== details.role
  )
    throw new Error(
      "Account creation was not confirmed. Check the directory before trying again.",
    );
}

export async function createClientDraft(
  clientId: string,
  details: Draft,
): Promise<void> {
  const result = await post(
    `clients/${encodeURIComponent(clientId)}/advertisements/drafts`,
    details,
  );
  if (
    !isRecord(result) ||
    typeof result.id !== "string" ||
    !result.id ||
    result.clientId !== clientId ||
    result.status !== "Draft"
  )
    throw new Error(
      "Draft creation was not confirmed. Check the client's advertisements before trying again.",
    );
}
