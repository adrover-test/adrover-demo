import { useState, type FormEvent } from "react";
import { changeClientPassword } from "../lib/clientAccess";

export function ClientAccessPassword() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const password = String(data.get("newPassword") ?? "");
    if (password !== data.get("confirmPassword")) {
      setError("New passwords do not match.");
      return;
    }
    setBusy(true);
    setError("");
    setStatus("");
    try {
      await changeClientPassword(String(data.get("adminPassword") ?? ""), password);
      form.reset();
      setStatus("Client password changed. Existing refresh sessions were revoked.");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not change the client password.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <details className="dashboard-panel admin-create-driver">
      <summary>Change client password</summary>
      <form onSubmit={submit}>
        <p>Confirm your admin password. The client's existing refresh sessions will be revoked.</p>
        <div className="fields">
          <div className="field">
            <label htmlFor="client-access-admin-password">Your admin password</label>
            <input id="client-access-admin-password" name="adminPassword" type="password" autoComplete="current-password" required />
          </div>
          <div className="field">
            <label htmlFor="client-access-new-password">New client password</label>
            <input id="client-access-new-password" name="newPassword" type="password" autoComplete="new-password" minLength={8} required />
            <small>Include uppercase, lowercase, a number and !@#$%^&amp;*. Maximum 72 UTF-8 bytes.</small>
          </div>
          <div className="field">
            <label htmlFor="client-access-confirm-password">Confirm client password</label>
            <input id="client-access-confirm-password" name="confirmPassword" type="password" autoComplete="new-password" required />
          </div>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        {status && <p role="status">{status}</p>}
        <button className="button yellow small" type="submit" disabled={busy}>
          {busy ? "Changing..." : "Change client password"}
        </button>
      </form>
    </details>
  );
}
