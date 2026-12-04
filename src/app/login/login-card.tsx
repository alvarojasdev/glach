import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/shared/auth/session";
import { LoginForm } from "@/modules/users";
import { loginPortalPaths, type LoginPortal } from "@/shared/auth/roles";

/**
 * Shared layout of the three sign-in screens; `portal` decides which accounts may use it.
 * The three look the same on purpose: nothing on the page says what access each one leads to.
 */
export async function LoginCard({ portal }: { portal: LoginPortal }) {
  if (await getCurrentUser()) redirect("/dashboard");

  return (
    <main
      className={`flex min-h-screen items-center justify-center p-6 ${portal === "lodge-admin" ? "bg-accent" : ""}`}
    >
      <div className="flex w-full max-w-sm flex-col items-center gap-6 rounded-lg border border-border bg-surface px-8 py-10 shadow-sm">
        <Image src="/assets/logo.svg" alt="Gran Logia Autónoma de Chile" width={144} height={144} priority />
        <div className="text-center">
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-accent">Iniciar sesión</h1>
          <div className="mx-auto mt-3 h-px w-16 bg-gold" aria-hidden />
          <p className="mt-3 text-sm text-muted">Gestión de logias</p>
        </div>
        <LoginForm portal={portal} />
        {portal === "lodge-admin" && (
          <Link href={loginPortalPaths.member} className="text-sm text-muted hover:text-accent hover:underline">
            Entrar como miembro
          </Link>
        )}
        {portal === "member" && (
          <Link href={loginPortalPaths["lodge-admin"]} className="text-sm text-muted hover:text-accent hover:underline">
            Ingresar como administrador
          </Link>
        )}
      </div>
    </main>
  );
}
