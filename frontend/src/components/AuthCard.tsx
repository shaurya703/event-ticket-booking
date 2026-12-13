import type { ReactNode } from "react";
import { Brand } from "./Brand";

/** The centred card shared by the sign-in and registration pages. */
export function AuthCard({
  title,
  children,
  footer,
}: {
  title: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <Brand className="mb-6" />
        <div className="rounded-xl border border-stone-200 bg-white p-6 sm:p-8">
          <h1 className="font-display text-2xl text-stone-900">{title}</h1>
          <div className="mt-5">{children}</div>
        </div>
        <p className="mt-4 text-center text-sm text-stone-600">{footer}</p>
      </div>
    </main>
  );
}
