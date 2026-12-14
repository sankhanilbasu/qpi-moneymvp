import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { InstallApp } from "@/components/InstallApp";
import { Download } from "lucide-react";
import welcomeLogo from "@/assets/qpi-logo.png";
import welcomePaper from "@/assets/welcome-silk.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "QPi.money — Welcome" },
      { name: "description", content: "Earn trust, not just income. Join QPi.money to discover offers and create your own storefront." },
      { property: "og:title", content: "QPi.money — Welcome" },
      { property: "og:description", content: "Earn trust, not just income. Join QPi.money to discover offers and create your own storefront." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Welcome,
});

function Welcome() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "signup" | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const canSubmit = validEmail && password.length >= 6 && (mode !== "signup" || !!name.trim());
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    setBusy(true);
    setAuthError(null);
    const addr = email.trim().toLowerCase();
    if (mode === "signup") {
      const { data, error } = await supabase.auth.signUp({ email: addr, password, options: { data: { name: name.trim() }, emailRedirectTo: window.location.origin } });
      setBusy(false);
      if (error) { setAuthError(error.message); return; }
      if (data.session) navigate({ to: "/onboarding" }); else setSentTo(addr);
      return;
    }
    const { error } = await supabase.auth.signInWithPassword({ email: addr, password });
    setBusy(false);
    if (error) { setAuthError(error.message === "Invalid login credentials" ? "Wrong email or password." : error.message); return; }
    navigate({ to: "/discover" });
  }
  return (
    <div className="min-h-screen bg-muted">
      <main className="welcome-screen">
        <img src={welcomePaper} alt="" width={768} height={1536} className="welcome-paper" />
        <div className="welcome-brand">
          <h1 className="sr-only">QPi.money</h1>
          <img src={welcomeLogo} alt="QPi" width={1755} height={885} className="welcome-logo" />
        </div>
        <p className="welcome-tagline">Earn trust, not<br />just income.</p>
        <div className="welcome-actions">
          <Button onClick={() => setMode("login")} className="welcome-login">Login</Button>
          <Button variant="secondary" onClick={() => setMode("signup")} className="welcome-signup">Sign up</Button>
          <InstallApp className="welcome-install">
            <Download className="h-4 w-4" />
            Install app
          </InstallApp>
        </div>
      </main>
      <Dialog open={mode !== null} onOpenChange={open => { if (!open) { setMode(null); setSentTo(null); } }}>
        <DialogContent className="w-[calc(100%-1.5rem)] max-w-sm rounded-lg">
          <DialogHeader>
            <DialogTitle>{mode === "signup" ? "Create your account" : "Welcome back"}</DialogTitle>
            <DialogDescription>{sentTo ? `We sent a confirmation link to ${sentTo}. Open it, then log in.` : "Your account is saved securely so it works on any device. ID checks and payments are still sandbox."}</DialogDescription>
          </DialogHeader>
          {!sentTo && <form onSubmit={e => void submit(e)} className="flex flex-col gap-3">
            {mode === "signup" && <div className="flex flex-col gap-1.5"><Label htmlFor="name">Name</Label><Input id="name" autoComplete="name" value={name} onChange={e => setName(e.target.value)} placeholder="Alex Morgan" required /></div>}
            <div className="flex flex-col gap-1.5"><Label htmlFor="email">Email</Label><Input id="email" type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="alex@example.com" required />{email && !validEmail && <p className="text-xs text-destructive">Enter a valid email.</p>}</div>
            <div className="flex flex-col gap-1.5"><Label htmlFor="password">Password</Label><Input id="password" type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} value={password} onChange={e => setPassword(e.target.value)} minLength={6} required />{mode === "signup" && <p className="text-xs text-muted-foreground">At least 6 characters.</p>}</div>
            {authError && <p role="alert" className="text-sm text-destructive">{authError}</p>}
            <Button type="submit" className="mt-2 h-11 rounded-full" disabled={!canSubmit || busy}>{busy ? "Please wait…" : mode === "signup" ? "Sign up" : "Login"}</Button>
          </form>}
        </DialogContent>
      </Dialog>
    </div>
  );
}
