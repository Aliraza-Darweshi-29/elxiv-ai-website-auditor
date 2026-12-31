"use client";

import { useRouter } from "next/navigation";
import { useActionState } from "react";

import Quota from "./Quota";

type FormState = { url: string; error?: string };

const initialState: FormState = { url: "" };

const styles = {
  wrapper: "space-y-4",
  form: "flex flex-col gap-2 sm:flex-row",
  input: "min-w-0 flex-1 rounded border px-3 py-2",
  button:
    "cursor-pointer rounded border border-accent bg-accent px-4 py-2 text-on-accent disabled:opacity-50",
};

export default function AuditForm() {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(start, initialState);

  async function start(
    _previous: FormState,
    formData: FormData,
  ): Promise<FormState> {
    const url = String(formData.get("url") ?? "").trim();

    try {
      const response = await fetch("/api/audits", {
        method: "POST",
        body: JSON.stringify({ url }),
      });
      const body = await response.json();

      if (!response.ok) return { url, error: body.error };
      router.push(`/audits/${body.id}`);
      return { url };
    } catch {
      return { url, error: "Something went wrong. Please try again." };
    }
  }

  return (
    <div className={styles.wrapper}>
      <form action={formAction} className={styles.form}>
        <input
          name="url"
          type="text"
          inputMode="url"
          autoCapitalize="none"
          required
          defaultValue={state.url}
          placeholder="https://example.com"
          aria-label="Page address"
          className={styles.input}
        />
        <button type="submit" disabled={isPending} className={styles.button}>
          {isPending ? "Starting..." : "Check"}
        </button>
      </form>

      <div aria-live="polite">
        {!isPending && state.error && <p role="alert">{state.error}</p>}
      </div>

      <Quota key={state.error} />
    </div>
  );
}
