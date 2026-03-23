"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, Eye, EyeOff, X, Mail, Check } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showForgot, setShowForgot] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotSent, setForgotSent] = useState(false);
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotError, setForgotError] = useState("");
  const [verificationSent, setVerificationSent] = useState(false);
  const [resendingVerification, setResendingVerification] = useState(false);

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotLoading(true);
    setForgotError("");
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: forgotEmail }),
      });
      if (res.ok) setForgotSent(true);
      else { const d = await res.json(); setForgotError(d.error || "Something went wrong"); }
    } catch { setForgotError("Something went wrong"); }
    setForgotLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (isRegister) {
        const res = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password, name }),
        });

        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Registration failed");
          setLoading(false);
          return;
        }

        if (data.requiresVerification) {
          setVerificationSent(true);
          setLoading(false);
          return;
        }
      }

      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (result?.error) {
        if (result.error.includes("EMAIL_NOT_VERIFIED")) {
          setError("Please verify your email before signing in.");
        } else {
          setError("Invalid email or password");
        }
      } else {
        router.push("/dashboard");
      }
    } catch {
      setError("Something went wrong");
    }

    setLoading(false);
  };

  return (
    <div className="flex min-h-screen">
      {/* Left panel — branding */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between bg-black p-12 text-white relative overflow-hidden">
        {/* Decorative grid */}
        <div className="absolute inset-0 opacity-[0.04]" style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='m36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
        }} />

        <div className="relative">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/10 backdrop-blur-sm">
              <span className="text-white font-bold text-lg">C</span>
            </div>
            <span className="text-lg font-semibold tracking-tight">Upwork CRM <span className="text-sm font-normal text-gray-400">by Creatiqo</span></span>
          </div>
        </div>

        <div className="relative space-y-6">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-4xl font-bold leading-tight tracking-tight"
          >
            Track every bid.
            <br />
            Win more contracts.
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="max-w-md text-lg text-gray-400"
          >
            Your personal Upwork analytics dashboard. Know your numbers, optimize your strategy, close more deals.
          </motion.p>

          {/* Feature pills */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="flex flex-wrap gap-2 pt-4"
          >
            {["Bid Analytics", "Pipeline Tracking", "Win Rate", "ROI Calculator", "Competition Intel"].map((f) => (
              <span key={f} className="rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-sm text-gray-300">
                {f}
              </span>
            ))}
          </motion.div>
        </div>

        <div className="relative">
          <p className="text-sm text-gray-500">Built by <a href="https://creatiqo.com" target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-white transition-colors underline">creatiqo.com</a> — for freelancers who take their craft seriously.</p>
        </div>
      </div>

      {/* Right panel — form */}
      <div className="flex flex-1 items-center justify-center p-8 bg-white">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-sm"
        >
          <div className="mb-8 lg:hidden flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-black">
              <span className="text-white font-bold text-sm">C</span>
            </div>
            <span className="text-lg font-semibold">Upwork CRM <span className="text-sm font-normal text-gray-400">by Creatiqo</span></span>
          </div>

          <h1 className="text-2xl font-semibold text-black tracking-tight">
            {isRegister ? "Create account" : "Welcome back"}
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            {isRegister
              ? "Start tracking your Upwork performance"
              : "Sign in to your dashboard"}
          </p>

          {verificationSent && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-6"
            >
              <div className="rounded-lg bg-emerald-50 border border-emerald-100 px-4 py-4 text-center">
                <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 mb-3">
                  <Mail className="h-5 w-5 text-emerald-600" />
                </div>
                <p className="text-sm font-medium text-emerald-800">Check your email</p>
                <p className="mt-1 text-xs text-emerald-600">
                  We sent a verification link to <strong>{email}</strong>. Click it to activate your account.
                </p>
                <button
                  type="button"
                  onClick={async () => {
                    setResendingVerification(true);
                    await fetch("/api/auth/resend-verification", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ email }),
                    });
                    setResendingVerification(false);
                  }}
                  disabled={resendingVerification}
                  className="mt-3 text-xs text-emerald-700 underline hover:text-emerald-900"
                >
                  {resendingVerification ? "Sending..." : "Resend verification email"}
                </button>
              </div>
              <button
                type="button"
                onClick={() => { setVerificationSent(false); setIsRegister(false); setError(""); }}
                className="btn-primary w-full mt-4"
              >
                Back to Sign In
              </button>
            </motion.div>
          )}

          {error && !verificationSent && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-4 rounded-lg bg-red-50 border border-red-100 px-4 py-3 text-sm text-red-600"
            >
              {error}
              {error.includes("verify your email") && (
                <button
                  type="button"
                  onClick={async () => {
                    setResendingVerification(true);
                    await fetch("/api/auth/resend-verification", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ email }),
                    });
                    setResendingVerification(false);
                    setError("Verification email resent! Check your inbox.");
                  }}
                  disabled={resendingVerification}
                  className="ml-2 underline hover:text-red-800"
                >
                  {resendingVerification ? "Sending..." : "Resend"}
                </button>
              )}
            </motion.div>
          )}

          {!verificationSent && <form onSubmit={handleSubmit} className="mt-8 space-y-4">
            {isRegister && (
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1.5">Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="input-field"
                  placeholder="Your name"
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-field"
                placeholder="you@example.com"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-field pr-10"
                  placeholder="••••••••"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {!isRegister && error && (
              <div className="text-right">
                <button type="button" onClick={() => { setShowForgot(true); setForgotEmail(email); }} className="text-xs text-gray-400 hover:text-black transition-colors">
                  Forgot password?
                </button>
              </div>
            )}

            <button type="submit" disabled={loading} className="btn-primary w-full mt-6">
              {loading ? (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              ) : (
                <>
                  {isRegister ? "Create Account" : "Sign In"}
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>}

          {!verificationSent && (
            <>
              <p className="mt-6 text-center text-sm text-gray-500">
                {isRegister ? "Already have an account?" : "Don't have an account?"}{" "}
                <button
                  onClick={() => { setIsRegister(!isRegister); setError(""); setVerificationSent(false); }}
                  className="font-medium text-black hover:underline"
                >
                  {isRegister ? "Sign in" : "Create one"}
                </button>
              </p>

              {!isRegister && (
                <div className="mt-8 rounded-lg bg-gray-50 border border-gray-200 px-4 py-3">
                  <p className="text-xs font-medium text-gray-500">Demo credentials</p>
                  <p className="mt-1 text-sm text-gray-700 font-mono">demo@upworkcrm.com / demo123</p>
                </div>
              )}
            </>
          )}
        </motion.div>
      </div>

      {/* Forgot Password Modal */}
      <AnimatePresence>
        {showForgot && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm" onClick={() => setShowForgot(false)} />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <div className="w-full max-w-sm bg-white rounded-2xl shadow-2xl p-6" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold text-black">Reset Password</h2>
                  <button onClick={() => { setShowForgot(false); setForgotSent(false); setForgotError(""); }} className="rounded-lg p-1.5 hover:bg-gray-100">
                    <X className="h-4 w-4 text-gray-400" />
                  </button>
                </div>
                {forgotSent ? (
                  <div className="text-center py-4">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 mb-3">
                      <Check className="h-6 w-6 text-emerald-500" />
                    </div>
                    <p className="text-sm text-gray-600">If an account exists for <strong>{forgotEmail}</strong>, we&apos;ve sent a reset link.</p>
                    <button onClick={() => { setShowForgot(false); setForgotSent(false); }} className="btn-primary mt-4">Done</button>
                  </div>
                ) : (
                  <form onSubmit={handleForgotPassword}>
                    <p className="text-sm text-gray-500 mb-4">Enter your email and we&apos;ll send you a link to reset your password.</p>
                    {forgotError && <div className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600">{forgotError}</div>}
                    <input type="email" value={forgotEmail} onChange={(e) => setForgotEmail(e.target.value)} className="input-field mb-4" placeholder="you@example.com" required autoFocus />
                    <button type="submit" disabled={forgotLoading} className="btn-primary w-full">
                      {forgotLoading ? <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" /> : <><Mail className="h-4 w-4" /> Send Reset Link</>}
                    </button>
                  </form>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
