"use server";

import { redirect } from "next/navigation";
import { isLoginPortal } from "@/shared/auth/roles";
import { getRequestMeta, setSessionCookie } from "@/shared/auth/session";
import { signIn } from "../services/sign-in";

export type LoginState = { error: string | null; email?: string };

export async function login(_previous: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const portal = formData.get("portal");
  if (!isLoginPortal(portal)) return { error: "Solicitud inválida.", email };

  if (!/^\S+@\S+\.\S+$/.test(email) || password.length === 0) {
    return { error: "Ingresa tu correo y contraseña.", email };
  }

  const result = await signIn(email, password, portal, await getRequestMeta());
  if (!result) {
    return { error: "Correo o contraseña incorrectos.", email };
  }

  await setSessionCookie(result.token, result.expiresAt);
  redirect("/dashboard");
}
