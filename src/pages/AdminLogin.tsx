import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { ArrowLeft, Eye, EyeOff, Lock, LogIn, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { adminLogin, ApiError, getToken, setToken } from "@/lib/api";
import { useTheme } from "@/hooks/useTheme";
import { cn } from "@/lib/utils";

export default function AdminLogin() {
  useTheme();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (getToken()) {
    return <Navigate to="/admin" replace />;
  }

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    if (!username.trim() || !password) {
      setError("Please enter your username and password.");
      return;
    }
    setSubmitting(true);
    try {
      const result = await adminLogin(username.trim(), password);
      setToken(result.access_token);
      navigate("/admin", { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Login failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pf-hero-glow pf-noise relative flex min-h-screen items-center justify-center overflow-hidden bg-[var(--pf-bg)] px-4 py-16">
      <div aria-hidden className="pf-grid-bg absolute inset-0" />
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-1/3 -z-0 h-96 w-96 max-w-full -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-orange/15 blur-3xl"
      />

      <div className="relative w-full max-w-md">
        <Link
          to="/"
          className="mb-6 inline-flex items-center gap-2 font-outfit text-sm font-medium text-zinc-400 transition-colors hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to portfolio
        </Link>

        <div className="pf-glass rounded-3xl p-7 shadow-2xl sm:p-8">
          <div className="flex items-center gap-3">
            <span className="pf-gradient-brand flex h-11 w-11 items-center justify-center rounded-2xl font-outfit text-lg font-extrabold text-white shadow-[0_8px_24px_-8px_rgba(255,138,0,0.8)]">
              B
            </span>
            <div>
              <h1 className="font-outfit text-xl font-bold text-white">Admin sign in</h1>
              <p className="font-manrope text-xs text-zinc-400">Manage projects and profile details</p>
            </div>
          </div>

          <form onSubmit={onSubmit} noValidate className="mt-7 space-y-5">
            <div className="space-y-2">
              <Label htmlFor="admin-username" className="font-outfit text-sm text-zinc-200">
                Username
              </Label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <Input
                  id="admin-username"
                  name="username"
                  autoComplete="username"
                  autoFocus
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter username"
                  className="h-11 rounded-xl border-white/10 bg-white/[0.03] pl-9 font-manrope text-white placeholder:text-zinc-500"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="admin-password" className="font-outfit text-sm text-zinc-200">
                Password
              </Label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <Input
                  id="admin-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="h-11 rounded-xl border-white/10 bg-white/[0.03] pl-9 pr-10 font-manrope text-white placeholder:text-zinc-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 transition-colors hover:text-zinc-200"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error ? (
              <p
                role="alert"
                className="rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 font-manrope text-sm text-destructive-text"
              >
                {error}
              </p>
            ) : null}

            <Button
              type="submit"
              disabled={submitting}
              className={cn("pf-btn-primary w-full !rounded-full")}
            >
              {submitting ? "Signing in…" : "Sign in"}
              <LogIn className="h-4 w-4" />
            </Button>
          </form>
        </div>

        <p className="mt-5 text-center font-manrope text-xs text-zinc-500">
          This page is private and not linked anywhere on the site.
        </p>
      </div>
    </div>
  );
}
