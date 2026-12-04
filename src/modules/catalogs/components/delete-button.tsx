"use client";

import { useState, useTransition } from "react";
import type { DeleteState } from "../types";

/** Delete with a confirmation step. `action` returns an error message, or redirects on success. */
export function DeleteButton({ action, label }: { action: () => Promise<DeleteState>; label: string }) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [pending, startTransition] = useTransition();

  if (!confirming) {
    return (
      <button type="button" onClick={() => setConfirming(true)} className="text-sm text-red-600 hover:underline">
        {label}
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm">¿Seguro? Esta acción no se puede deshacer.</p>
      <div className="flex items-center gap-3">
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const result = await action();
              setError(result?.error);
            })
          }
          className="rounded-md bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60"
        >
          {pending ? "Eliminando..." : "Sí, eliminar"}
        </button>
        <button type="button" onClick={() => setConfirming(false)} className="text-sm text-muted hover:underline">
          Cancelar
        </button>
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
