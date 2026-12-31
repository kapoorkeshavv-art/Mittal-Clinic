"use client";

import { useState } from "react";
import { supabase } from "../../lib/supabase";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function signIn(e: { preventDefault(): void }) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setError(error.message);
      setBusy(false);
      return;
    }
    window.location.replace("/");
  }

  const input =
    "w-full rounded-lg border-2 border-slate-300 bg-white p-4 text-slate-900 outline-none focus:border-blue-900";

  return (
    <main className="flex min-h-screen items-stretch bg-[#e8f2fc]">
      <div
        role="img"
        aria-label="Mittal Clinic, Dr Srikant Mittal, BAMS"
        className="hidden aspect-[940/941] w-[min(56vw,100vh)] shrink-0 self-center lg:block"
        style={{
          backgroundImage: "url(/login-bg.png)",
          backgroundSize: "auto 100%",
          backgroundPosition: "left",
        }}
      />

      <div
        className="flex flex-1 flex-col items-center justify-center gap-6 bg-cover bg-bottom p-6"
        style={{ backgroundImage: "url(/clinic-room.jpg)" }}
      >
        <img src="/clinic-logo.jpg" alt="Mittal Clinic, Dr Srikant Mittal, BAMS"
          className="w-full max-w-md rounded-xl shadow lg:hidden" />

        <form onSubmit={signIn}
          className="w-full max-w-md space-y-4 rounded-2xl bg-white/95 p-8 shadow-xl">
          <h1 className="text-center text-3xl font-bold text-blue-950">Doctor Login</h1>

          <input className={input} type="email" placeholder="Email" autoComplete="username"
            required value={email} onChange={(e) => setEmail(e.target.value)} />

          <div className="relative">
            <input className={`${input} pr-20`} type={show ? "text" : "password"}
              placeholder="Password" autoComplete="current-password" required
              value={password} onChange={(e) => setPassword(e.target.value)} />
            <button type="button" onClick={() => setShow(!show)}
              className="absolute inset-y-0 right-4 font-medium text-blue-900">
              {show ? "Hide" : "Show"}
            </button>
          </div>

          {error && <p className="text-red-600">{error}</p>}

          <button disabled={busy}
            className="w-full rounded-lg bg-blue-950 p-4 text-lg font-bold text-white">
            {busy ? "Signing in..." : "Login"}
          </button>

          <p className="text-center text-sm text-blue-950">Secure &amp; Confidential</p>
        </form>
      </div>
    </main>
  );
}