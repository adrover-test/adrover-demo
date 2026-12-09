import { getAdminToken } from "./admin";
import { getClientToken, clearClientTokens } from "./clientAuth";

const baseUrl = (import.meta.env.VITE_API_BASE_URL ?? "https://localhost:7100")
  .trim()
  .replace(/\/$/, "");
const accessKey = "adrover-client-access";

export type ClientAccess = {
  email: string;
  fullName: string;
  expiresAt: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function post(path: string, token: string, body?: object): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(`${baseUrl}/api/client-access/${path}`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  } catch {
    throw new Error("Could not reach the server. Check your connection and try again.");
  }
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok || !isRecord(data) || data.success !== true) {
    const errors = isRecord(data) && Array.isArray(data.errors)
      ? data.errors.filter((error): error is string => typeof error === "string").join(" ")
      : "";
    throw new Error(
      errors ||
      (isRecord(data) && typeof data.message === "string" ? data.message : "") ||
      (response.status === 429
        ? "Too many attempts. Please wait before trying again."
        : "Client access could not be confirmed. Please sign in again."),
    );
  }
  return data.data;
}

export async function openClientAccess(
  clientId: string,
  adminPassword: string,
  popup: Window,
): Promise<void> {
  const adminToken = getAdminToken();
  if (!adminToken || !baseUrl) throw new Error("Sign in as a SuperAdmin to access a client.");
  const result = await post(encodeURIComponent(clientId), adminToken, { adminPassword });
  if (
    !isRecord(result) || typeof result.accessToken !== "string" || !result.accessToken ||
    result.clientId !== clientId || typeof result.email !== "string" ||
    typeof result.fullName !== "string" || typeof result.expiresAt !== "string" ||
    !Number.isFinite(Date.parse(result.expiresAt))
  ) throw new Error("The client session could not be confirmed. Please try again.");

  popup.sessionStorage.clear();
  popup.sessionStorage.setItem("adrover-client-token", result.accessToken);
  popup.sessionStorage.setItem("adrover-demo-session", JSON.stringify({ email: result.email }));
  popup.sessionStorage.setItem(accessKey, JSON.stringify({
    email: result.email,
    fullName: result.fullName,
    expiresAt: result.expiresAt,
  }));
  popup.opener = null;
  popup.location.replace("dashboard.html");
}

export function getClientAccess(): ClientAccess | null {
  const value = sessionStorage.getItem(accessKey);
  if (!value) return null;
  try {
    const parsed: unknown = JSON.parse(value);
    if (isRecord(parsed) && typeof parsed.email === "string" &&
        typeof parsed.fullName === "string" && typeof parsed.expiresAt === "string")
      return { email: parsed.email, fullName: parsed.fullName, expiresAt: parsed.expiresAt };
  } catch {
    throw new Error("Client access details are invalid. End the session and sign in again.");
  }
  throw new Error("Client access details are invalid. End the session and sign in again.");
}

export async function endClientAccess(): Promise<void> {
  const token = getClientToken();
  if (!token) throw new Error("The client access session is unavailable.");
  await post("end", token);
  clearClientTokens();
  sessionStorage.removeItem("adrover-demo-session");
  sessionStorage.removeItem(accessKey);
}

export async function changeClientPassword(adminPassword: string, newPassword: string): Promise<void> {
  const token = getClientToken();
  if (!token || !getClientAccess()) throw new Error("The client access session is unavailable.");
  await post("change-password", token, { adminPassword, newPassword });
}
