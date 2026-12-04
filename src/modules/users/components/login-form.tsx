"use client";

import { useActionState } from "react";
import type { LoginPortal } from "@/shared/auth/roles";
import { inputClass, primaryButtonClass } from "@/shared/ui/styles";
import { login, type LoginState } from "../actions/login";

const initialState: LoginState = { error: null };

export function LoginForm({ portal }: { portal: LoginPortal }) {
  const [state, formAction, isPending] = useActionState(login, initialState);

  return (
    <form action={formAction} className="flex w-full flex-col gap-4">
      <input type="hidden" name="portal" value={portal} />
      <div className="flex flex-col gap-1.5">
        <label htmlFor="email" className="text-sm font-medium">
          Correo electrónico
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          defaultValue={state.email ?? ""}
          required
          className={inputClass}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="password" className="text-sm font-medium">
          Contraseña
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className={inputClass}
        />
      </div>

      {state.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={isPending}
        className={`${primaryButtonClass} mt-2`}
      >
        {isPending ? "Ingresando..." : "Ingresar"}
      </button>
    </form>
  );
}
