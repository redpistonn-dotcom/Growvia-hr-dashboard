"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button, Field, FormError, inputClass } from "@/components/ui";
import { DEMO_ACCOUNTS } from "@/lib/demo-accounts";
import { signIn, usePortalData, useSessionId } from "@/lib/store";

export function SignInForm() {
  const router = useRouter();
  const data = usePortalData();
  const sessionId = useSessionId();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const me = data?.employees.find((e) => e.id === sessionId && e.status === "active");
  useEffect(() => {
    if (me) router.replace(`/${me.role}`);
  }, [me, router]);

  return (
    <div className="w-full max-w-sm">
      <h2 className="text-2xl font-bold tracking-tight">Sign in</h2>
      <p className="mt-1 text-muted">Use the username HR gave you.</p>

      <form
        className="mt-6 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          setError(signIn(username, password) ? "" : "That username and password don't match. Check both and try again.");
        }}
      >
        <Field label="Username">
          <input
            className={inputClass}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            required
          />
        </Field>
        <Field label="Password">
          <input
            className={inputClass}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
        </Field>
        <FormError>{error}</FormError>
        <Button type="submit" className="w-full">
          Sign in
        </Button>
      </form>

      <div className="mt-8 border-t border-line pt-5">
        <p className="text-sm text-muted">Demo accounts. Pick one to fill the form.</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {DEMO_ACCOUNTS.map((account) => (
            <Button
              key={account.username}
              variant="secondary"
              onClick={() => {
                setUsername(account.username);
                setPassword(account.password);
                setError("");
              }}
            >
              {account.label}
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}
