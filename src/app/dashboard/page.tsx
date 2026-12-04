import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/shared/auth/guards";
import { getSections } from "./nav";
import { NavIcon } from "./nav-icon";

export const metadata: Metadata = {
  title: "Inicio · GLACH",
};

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await requireUser();
  const sections = getSections(user);

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="font-serif text-3xl font-semibold tracking-tight text-accent">Bienvenido, {user.firstName}</h1>
        <div className="mt-3 h-px w-16 bg-gold" aria-hidden />
        <p className="mt-3 text-sm text-muted">{user.role.name}</p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {sections.map((section) => (
          <Link
            key={section.href}
            href={section.href}
            className="group flex flex-col gap-3 rounded-lg border border-border bg-surface p-6 transition hover:border-gold hover:shadow-sm"
          >
            <NavIcon name={section.icon} className="h-7 w-7 text-accent" />
            <h2 className="font-serif text-2xl font-semibold text-accent">{section.label}</h2>
            <p className="text-sm text-muted">{section.description}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
