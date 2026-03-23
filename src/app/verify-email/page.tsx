"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { Check, AlertCircle, Loader2 } from "lucide-react";
import Link from "next/link";

export default function VerifyEmailPage() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const [status, setStatus] = useState<"verifying" | "success" | "error">("verifying");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setError("Invalid verification link");
      return;
    }

    fetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then(async (res) => {
        if (res.ok) {
          setStatus("success");
        } else {
          const data = await res.json();
          setError(data.error || "Verification failed");
          setStatus("error");
        }
      })
      .catch(() => {
        setError("Something went wrong");
        setStatus("error");
      });
  }, [token]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-white p-8">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center max-w-sm">
        <div className="mb-6 flex items-center justify-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-black">
            <span className="text-white font-bold text-sm">C</span>
          </div>
          <span className="text-lg font-semibold">Upwork CRM</span>
        </div>

        {status === "verifying" && (
          <>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-gray-50 mb-4">
              <Loader2 className="h-7 w-7 text-gray-400 animate-spin" />
            </div>
            <h1 className="text-xl font-semibold text-black">Verifying your email...</h1>
            <p className="mt-2 text-sm text-gray-500">Please wait a moment.</p>
          </>
        )}

        {status === "success" && (
          <>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 mb-4">
              <Check className="h-7 w-7 text-emerald-500" />
            </div>
            <h1 className="text-xl font-semibold text-black">Email Verified!</h1>
            <p className="mt-2 text-sm text-gray-500">Your account is now active. You can sign in.</p>
            <Link href="/login" className="mt-6 inline-block btn-primary">
              Sign In
            </Link>
          </>
        )}

        {status === "error" && (
          <>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 mb-4">
              <AlertCircle className="h-7 w-7 text-red-400" />
            </div>
            <h1 className="text-xl font-semibold text-black">Verification Failed</h1>
            <p className="mt-2 text-sm text-gray-500">{error}</p>
            <Link href="/login" className="mt-6 inline-block btn-primary">
              Back to Login
            </Link>
          </>
        )}
      </motion.div>
    </div>
  );
}
