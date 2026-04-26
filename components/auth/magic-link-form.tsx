"use client";

import { useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";

export function MagicLinkForm() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        setMessage(null);
        setError(null);

        startTransition(async () => {
          const supabase = createClient();
          const redirectTo = `${window.location.origin}/auth/confirm`;
          const { error: signInError } = await supabase.auth.signInWithOtp({
            email,
            options: {
              emailRedirectTo: redirectTo
            }
          });

          if (signInError) {
            setError(signInError.message);
            return;
          }

          setMessage("登录链接已发送，请前往邮箱完成登录。");
          setEmail("");
        });
      }}
    >
      <div>
        <label className="mb-2 block text-sm text-black/54" htmlFor="email">
          邮箱
        </label>
        <input
          id="email"
          type="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@example.com"
          className="minimal-input"
        />
      </div>
      <button
        type="submit"
        disabled={isPending}
        className="border border-black bg-black px-5 py-3 text-sm text-white disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending ? "发送中..." : "发送 Magic Link"}
      </button>
      {message ? <p className="text-sm text-moss">{message}</p> : null}
      {error ? <p className="text-sm text-clay">{error}</p> : null}
    </form>
  );
}
