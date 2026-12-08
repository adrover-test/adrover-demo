import { useState, type FormEvent } from "react";
import {
  createAdminAccount,
} from "../lib/adminProvisioningApi";
import { openClientAccess } from "../lib/clientAccess";

export function CreateAccount({
  role,
  onCreated,
}: {
  role: "Client" | "SuperAdmin";
  onCreated: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const label = role === "Client" ? "client" : "admin";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    if (role === "Client" && values.get("password") !== values.get("confirmPassword")) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await createAdminAccount({
        role,
        fullName: String(values.get("fullName") ?? "").trim(),
        email: String(values.get("email") ?? "").trim(),
        phone: String(values.get("phone") ?? "").trim(),
        password: String(values.get("password") ?? ""),
        ...(role === "Client" ? {
          businessName: String(values.get("businessName") ?? "").trim(),
          preferredServiceArea: String(values.get("preferredServiceArea") ?? "").trim(),
        } : {}),
      });
      form.reset();
      onCreated();
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "The account could not be created.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <details className="enquiry-follow-up admin-create-driver">
      <summary>Create {label}</summary>
      <form aria-label={`Create ${label}`} onSubmit={submit}>
        <p className="fine">
          {role === "SuperAdmin"
            ? "This account receives full SuperAdmin access, including approvals and refunds."
            : "Create a client account for the advertiser."}{" "}
          Share the initial password securely; no invitation is sent
          automatically.
        </p>
        <div className="fields">
          <div className="field">
            <label htmlFor={`${label}-full-name`}>Full name *</label>
            <input
              id={`${label}-full-name`}
              name="fullName"
              required
              minLength={2}
              maxLength={255}
            />
          </div>
          <div className="field">
            <label htmlFor={`${label}-email`}>Email *</label>
            <input
              id={`${label}-email`}
              name="email"
              type="email"
              required
              maxLength={255}
            />
          </div>
          {role === "Client" && (
            <>
              <div className="field">
                <label htmlFor="client-business-name">Business / brand *</label>
                <input id="client-business-name" name="businessName" autoComplete="organization" required maxLength={150} />
              </div>
              <div className="field">
                <label htmlFor="client-service-area">Preferred service area *</label>
                <input id="client-service-area" name="preferredServiceArea" required maxLength={120} />
              </div>
            </>
          )}
          <div className="field">
            <label htmlFor={`${label}-phone`}>Phone (10–20 digits) *</label>
            <input
              id={`${label}-phone`}
              name="phone"
              type="tel"
              inputMode="numeric"
              pattern="[0-9]{10,20}"
              required
            />
          </div>
          <div className="field">
            <label htmlFor={`${label}-password`}>Initial password *</label>
            <input
              id={`${label}-password`}
              name="password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              maxLength={72}
              required
            />
            <small>
              At least 8 characters, including uppercase, lowercase, a number
              and !@#$%^&amp;*. Maximum 72 UTF-8 bytes.
            </small>
          </div>
          {role === "Client" && (
            <div className="field">
              <label htmlFor="client-confirm-password">Confirm password *</label>
              <input id="client-confirm-password" name="confirmPassword" type="password" autoComplete="new-password" required />
            </div>
          )}
        </div>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button className="button yellow small" type="submit" disabled={busy}>
          {busy ? "Creating..." : `Create ${label}`}
        </button>
      </form>
    </details>
  );
}

export function OpenClientAccount({
  clientId,
}: {
  clientId: string;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const adminPassword = String(new FormData(form).get("adminPassword") ?? "");
    const popup = window.open("about:blank", "_blank");
    if (!popup) {
      setError("Allow pop-ups to open the client portal in a separate tab.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await openClientAccess(clientId, adminPassword, popup);
      form.reset();
    } catch (failure) {
      popup.close();
      setError(
        failure instanceof Error
          ? failure.message
          : "The client account could not be opened.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <details className="enquiry-follow-up admin-create-driver">
      <summary>Open client portal</summary>
      <form aria-label="Open client portal" onSubmit={submit}>
        <p className="fine">
          Sign in with your admin password to manage this client's account and
          create and pay for advertisements. This temporary access is audited.
        </p>
        <div className="fields">
          <div className="field">
            <label htmlFor="access-admin-password">Your admin password *</label>
            <input id="access-admin-password" name="adminPassword" type="password"
              autoComplete="current-password" required />
          </div>
        </div>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button className="button yellow small" type="submit" disabled={busy}>
          {busy ? "Opening..." : "Open client portal"}
        </button>
      </form>
    </details>
  );
}
