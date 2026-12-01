import { useCallback, useEffect, useState, type FormEvent } from "react";
import { supabase } from "./supabase";
import { useAuth } from "./auth";

type State = "loading" | "error" | "off" | "enrolling" | "verify" | "on";

export function TwoStep() {
  const { isAdmin, isAdminAccount } = useAuth();
  const [state, setState] = useState<State>("loading");
  const [factorId, setFactorId] = useState("");
  const [qr, setQr] = useState("");
  const [secret, setSecret] = useState("");
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const [f, a] = await Promise.all([supabase.auth.mfa.listFactors(), supabase.auth.mfa.getAuthenticatorAssuranceLevel()]);
      if (f.error) throw f.error;
      const verified = f.data?.totp?.[0];
      if (!verified) return setState("off");
      setFactorId(verified.id);
      setState(a.data?.currentLevel === "aal2" ? "on" : "verify");
    } catch { setState("error"); }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);

  async function start() {
    setBusy(true); setMsg("");
    try {
      // Clear any half-finished setup first, so the new one starts clean.
      const f = await supabase.auth.mfa.listFactors();
      for (const x of f.data?.all ?? []) if (x.status === "unverified") await supabase.auth.mfa.unenroll({ factorId: x.id });
      const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: "Authenticator app" });
      if (error || !data) throw error;
      setFactorId(data.id); setQr(data.totp.qr_code); setSecret(data.totp.secret); setCode(""); setState("enrolling");
    } catch { setMsg("Could not start setup. Check your internet connection and try again."); }
    setBusy(false);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg("");
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code: code.trim() });
    setBusy(false);
    if (error) return setMsg("That code did not work. Check the code in your app and try again.");
    setCode(""); setQr(""); setSecret("");
    await refresh();
  }

  async function turnOff() {
    if (!confirm("Turn off two-step verification? Your account will be protected by your password only.")) return;
    setBusy(true); setMsg("");
    const { error } = await supabase.auth.mfa.unenroll({ factorId });
    setBusy(false);
    if (error) return setMsg("Could not turn it off. Check your internet connection and try again.");
    await refresh();
  }

  const codeForm = (
    <form onSubmit={submit} className="col">
      <div className="field">
        <label htmlFor="mfa-code">6-digit code</label>
        <input id="mfa-code" className="codeinput" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} />
      </div>
      <div className="row"><button disabled={busy || code.length !== 6}>{busy ? "Checking…" : "Confirm"}</button></div>
    </form>
  );

  return (
    <section>
      <h3>Two-step verification</h3>
      {isAdminAccount && !isAdmin && <p className="status warn">This is an admin account. The Admin pages open only after two-step verification. Turn it on, or enter your code, below.</p>}
      {state === "loading" && <p className="muted small">Checking…</p>}
      {state === "error" && <p className="muted small">Could not check two-step verification. Check your internet connection, then <a href="#" onClick={(e) => { e.preventDefault(); void refresh(); }}>try again</a>.</p>}
      {state === "off" && (
        <>
          <p className="muted small">Adds a 6-digit code from an authenticator app to your sign-in, so a stolen password is not enough. Strongly recommended for admins and group leaders.</p>
          <button onClick={start} disabled={busy}>{busy ? "Please wait…" : "Set up two-step verification"}</button>
        </>
      )}
      {state === "enrolling" && (
        <>
          <p className="small">1. Open an authenticator app (Google Authenticator, Microsoft Authenticator or Authy) and scan this code.</p>
          {qr && <img className="qr" src={qr} alt="QR code to scan with your authenticator app" width={180} height={180} />}
          <p className="muted small">Cannot scan? Enter this key in the app instead, and keep a copy somewhere safe in case you lose your phone:</p>
          <p className="secret">{secret}</p>
          <p className="small">2. Type the 6-digit code the app shows.</p>
          {codeForm}
        </>
      )}
      {state === "verify" && (
        <>
          <p className="muted small">Two-step verification is on. Enter the code from your authenticator app to finish signing in.</p>
          {codeForm}
        </>
      )}
      {state === "on" && (
        <>
          <p className="status ok">Two-step verification is on for this sign-in.</p>
          <button className="ghost big" onClick={turnOff} disabled={busy}>Turn off</button>
        </>
      )}
      {msg && <p role="alert" className="alert">{msg}</p>}
    </section>
  );
}
