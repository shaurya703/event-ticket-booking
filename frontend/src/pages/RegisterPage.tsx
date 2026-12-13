import { type FormEvent, useState } from "react";
import { Link } from "react-router-dom";
import { ApiError, errorMessage } from "../api/client";
import { useApi, useAuth } from "../app/AppProviders";
import { AuthCard } from "../components/AuthCard";
import { Button } from "../ui/Button";
import { TextField } from "../ui/Field";
import { Notice } from "../ui/Notice";

export function RegisterPage() {
  const api = useApi();
  const { signIn } = useAuth();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const set = (key: keyof typeof form, value: string) =>
    setForm((current) => ({ ...current, [key]: value }));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    setFieldErrors({});
    try {
      signIn(await api.register(form));
    } catch (caught) {
      const fields = caught instanceof ApiError ? caught.fieldErrors : {};
      setFieldErrors(fields);
      // Field messages speak for themselves; show the summary only without them.
      if (Object.keys(fields).length === 0) setError(errorMessage(caught));
      setSubmitting(false);
    }
  };

  return (
    <AuthCard
      title="Create your account"
      footer={
        <>
          Already have an account?{" "}
          <Link to="/login" className="font-medium text-teal-800 underline underline-offset-2">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        {error && <Notice tone="error">{error}</Notice>}
        <TextField
          label="Full name"
          autoComplete="name"
          value={form.name}
          error={fieldErrors.name}
          onChange={(event) => set("name", event.target.value)}
        />
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          value={form.email}
          error={fieldErrors.email}
          onChange={(event) => set("email", event.target.value)}
        />
        <TextField
          label="Password"
          type="password"
          autoComplete="new-password"
          hint="At least 8 characters."
          value={form.password}
          error={fieldErrors.password}
          onChange={(event) => set("password", event.target.value)}
        />
        <Button type="submit" className="w-full" disabled={submitting}>
          Create account
        </Button>
      </form>
    </AuthCard>
  );
}
