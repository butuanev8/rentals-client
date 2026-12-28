import React, { FormEvent, useState } from "react";
import { ArrowRight, Eye, EyeOff, LockKeyhole, MapPin } from "lucide-react";
import Logo from "../../assets/img/ButuanEvLogo.png";
import { BranchName, UserRole } from "../../types";
import { getAccountForEmail } from "../../auth/accounts";

interface LoginViewProps {
  onSignIn: (
    role: UserRole,
    branch: "All" | BranchName,
    staffName: string,
  ) => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ onSignIn }) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!email.trim() || !password) {
      setError("Enter an email and password to continue to the preview.");
      return;
    }

    const account = getAccountForEmail(email);
    if (!account) {
      setError("This email is not assigned to a preview account.");
      return;
    }

    setError("");
    onSignIn(account.role, account.branch, account.name);
  };

  return (
    <main className="min-h-screen bg-slate-100 text-slate-900 justify-center sm:flex sm:items-center">
      <section className="flex items-center justify-center px-5 py-9 sm:px-8 md:px-12 mx-auto">
        <div className="w-full max-w-[440px]">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_18px_45px_-28px_rgba(15,23,42,0.35)] sm:p-7">
            <div className="mb-4">
              <picture className="flex justify-center">
                <img
                  src={Logo}
                  alt="ButuanEV"
                  className="h-24 w-24 rounded-lg bg-white object-cover"
                />
              </picture>
              {/* <h2 className="font-display text-2xl font-bold tracking-tight text-slate-950">
                Sign in to your workspace
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Your workspace is selected automatically from your account
                email.
              </p> */}
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label
                  htmlFor="login-email"
                  className="mb-1.5 block text-sm font-semibold text-slate-700"
                >
                  Work email
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="name@butuanev.ph"
                  className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none transition focus:border-[var(--logo-primary)] focus:ring-4 focus:ring-cyan-100"
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="mb-1.5 block text-sm font-semibold text-slate-700"
                >
                  Password
                </label>
                <div className="relative">
                  <LockKeyhole
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Enter your password"
                    className="h-11 w-full rounded-lg border border-slate-300 bg-white pl-10 pr-12 text-sm text-slate-900 outline-none transition focus:border-[var(--logo-primary)] focus:ring-4 focus:ring-cyan-100"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
              {error && (
                <p
                  role="alert"
                  className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="group inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[var(--logo-secondary)] px-4 text-sm font-bold text-white shadow-sm transition hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-600"
              >
                Continue to workspace
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </button>
            </form>
          </div>

          <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs leading-5 text-amber-900">
            UI preview only: credentials are not verified and role access is not
            secured by a server yet.
          </p>
          <p className="mt-5 text-center text-xs text-slate-500">
            © {new Date().getFullYear()} ButuanEV Battery Rental System
          </p>
        </div>
      </section>
    </main>
  );
};
