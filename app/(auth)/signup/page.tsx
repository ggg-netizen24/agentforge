"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, CheckCircle2, XCircle } from "lucide-react";

interface PasswordRule {
  label: string;
  test: (pw: string) => boolean;
}

const PASSWORD_RULES: PasswordRule[] = [
  { label: "At least 10 characters", test: (pw) => pw.length >= 10 },
  { label: "Uppercase letter", test: (pw) => /[A-Z]/.test(pw) },
  { label: "Lowercase letter", test: (pw) => /[a-z]/.test(pw) },
  { label: "Number", test: (pw) => /[0-9]/.test(pw) },
  { label: "Special character", test: (pw) => /[^A-Za-z0-9]/.test(pw) },
];

export default function SignupPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [showRules, setShowRules] = useState(false);

  function update(key: keyof typeof form) {
    return (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((prev) => ({ ...prev, [key]: e.target.value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (form.password !== form.confirm) {
      setError("Passwords do not match.");
      return;
    }

    const failingRule = PASSWORD_RULES.find((r) => !r.test(form.password));
    if (failingRule) {
      setError(`Password requirement not met: ${failingRule.label}`);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: form.name, email: form.email, password: form.password }),
      });

      const data = await res.json();

      if (!res.ok) {
        const details = data.details;
        if (details) {
          const messages = Object.values(details).flat().join(" ");
          setError(messages || data.error);
        } else {
          setError(data.error ?? "Registration failed. Please try again.");
        }
        return;
      }

      setSuccess(true);
      setTimeout(() => router.push("/login"), 2000);
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div className="card p-8 text-center animate-fadeIn">
        <CheckCircle2 className="w-12 h-12 text-green-400 mx-auto mb-4" />
        <h2 className="text-xl font-bold mb-2">Account created!</h2>
        <p className="text-slate-400 text-sm">Redirecting you to sign in...</p>
      </div>
    );
  }

  return (
    <div className="card p-8 animate-fadeIn">
      <h1 className="text-2xl font-bold text-slate-100 mb-1">Create your account</h1>
      <p className="text-slate-400 text-sm mb-6">Start automating with AI agents today</p>

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm rounded-lg px-4 py-3 mb-5">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="label" htmlFor="name">Full name</label>
          <input
            id="name"
            type="text"
            className="input"
            placeholder="Jane Smith"
            value={form.name}
            onChange={update("name")}
            required
            minLength={2}
          />
        </div>

        <div>
          <label className="label" htmlFor="email">Work email</label>
          <input
            id="email"
            type="email"
            className="input"
            placeholder="jane@company.com"
            value={form.email}
            onChange={update("email")}
            required
          />
        </div>

        <div>
          <label className="label" htmlFor="password">Password</label>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              className="input pr-10"
              placeholder="••••••••••"
              value={form.password}
              onChange={update("password")}
              onFocus={() => setShowRules(true)}
              required
            />
            <button
              type="button"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 transition-colors"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          {showRules && form.password && (
            <div className="mt-2 space-y-1">
              {PASSWORD_RULES.map((rule) => {
                const pass = rule.test(form.password);
                return (
                  <div key={rule.label} className={`flex items-center gap-1.5 text-xs ${pass ? "text-green-400" : "text-slate-500"}`}>
                    {pass ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                    {rule.label}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div>
          <label className="label" htmlFor="confirm">Confirm password</label>
          <input
            id="confirm"
            type={showPassword ? "text" : "password"}
            className="input"
            placeholder="••••••••••"
            value={form.confirm}
            onChange={update("confirm")}
            required
          />
        </div>

        <button type="submit" className="btn-primary w-full justify-center py-2.5 mt-2" disabled={loading}>
          {loading && <Loader2 className="w-4 h-4 animate-spin" />}
          {loading ? "Creating account..." : "Create Account"}
        </button>
      </form>

      <p className="text-center text-sm text-slate-400 mt-6">
        Already have an account?{" "}
        <Link href="/login" className="text-indigo-400 hover:text-indigo-300 transition-colors font-medium">
          Sign in
        </Link>
      </p>
    </div>
  );
}
