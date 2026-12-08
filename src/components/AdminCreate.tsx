import { useState, type FormEvent } from "react";
import {
  createAdminAccount,
  createClientDraft,
} from "../lib/adminProvisioningApi";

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
    setBusy(true);
    setError("");
    try {
      await createAdminAccount({
        role,
        fullName: String(values.get("fullName") ?? "").trim(),
        email: String(values.get("email") ?? "").trim(),
        phone: String(values.get("phone") ?? "").trim(),
        password: String(values.get("password") ?? ""),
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

export function CreateClientDraft({
  clientId,
  onCreated,
}: {
  clientId: string;
  onCreated: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const videoDurationSeconds = Number(values.get("videoDurationSeconds"));
    if (
      !Number.isFinite(videoDurationSeconds) ||
      videoDurationSeconds <= 0 ||
      videoDurationSeconds > 86400
    ) {
      setError(
        "Enter an estimated video duration between 0.01 and 86400 seconds.",
      );
      return;
    }
    setBusy(true);
    setError("");
    try {
      await createClientDraft(clientId, {
        name: String(values.get("name") ?? "").trim(),
        brand: String(values.get("brand") ?? "").trim(),
        targetArea: String(values.get("targetArea") ?? "").trim(),
        videoDurationSeconds,
      });
      form.reset();
      onCreated();
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "The campaign draft could not be created.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <details className="enquiry-follow-up admin-create-driver">
      <summary>Create client ad</summary>
      <form aria-label="Create client ad" onSubmit={submit}>
        <p className="fine">
          Creates an unpaid draft for this client. The client must upload the
          creative, confirm the plan and complete payment.
        </p>
        <div className="fields">
          <div className="field">
            <label htmlFor="draft-name">Advertisement name *</label>
            <input id="draft-name" name="name" required maxLength={200} />
          </div>
          <div className="field">
            <label htmlFor="draft-brand">Brand *</label>
            <input id="draft-brand" name="brand" required maxLength={255} />
          </div>
          <div className="field">
            <label htmlFor="draft-area">Target area *</label>
            <input id="draft-area" name="targetArea" required maxLength={500} />
          </div>
          <div className="field">
            <label htmlFor="draft-duration">
              Estimated video duration (seconds) *
            </label>
            <input
              id="draft-duration"
              name="videoDurationSeconds"
              type="number"
              min="0.01"
              max="86400"
              step="0.01"
              required
            />
            <small>
              The duration is updated when the client uploads their video.
            </small>
          </div>
        </div>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button className="button yellow small" type="submit" disabled={busy}>
          {busy ? "Creating..." : "Create draft"}
        </button>
      </form>
    </details>
  );
}
