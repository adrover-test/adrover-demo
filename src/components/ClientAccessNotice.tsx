import { useEffect, useState } from "react";
import { endClientAccess, getClientAccess } from "../lib/clientAccess";
import { endDemoSession } from "../lib/portal";

export function ClientAccessNotice() {
  const access = getClientAccess();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!access) return;
    const remaining = Date.parse(access.expiresAt) - Date.now();
    const timer = window.setTimeout(() => {
      endDemoSession();
      window.location.replace("login.html?clientAccessExpired=1");
    }, Math.max(0, remaining));
    return () => window.clearTimeout(timer);
  }, [access?.expiresAt]);

  if (!access) return null;
  async function end() {
    setBusy(true);
    setError("");
    try {
      await endClientAccess();
      window.close();
      window.location.replace("admin-login.html?clientAccessEnded=1");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not end client access.");
      setBusy(false);
    }
  }
  return (
    <div className="wrap dashboard-sample-note" role="note">
      <strong>Admin client access: {access.fullName} ({access.email})</strong>
      <span>Actions are audited. This session expires at {new Date(access.expiresAt).toLocaleTimeString()}.</span>
      <button className="button ghost small" type="button" disabled={busy} onClick={() => void end()}>
        {busy ? "Ending..." : "End client access"}
      </button>
      {error && <span className="error" role="alert">{error}</span>}
    </div>
  );
}
