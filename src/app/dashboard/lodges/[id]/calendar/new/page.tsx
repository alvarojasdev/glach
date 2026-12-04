import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/shared/auth/guards";
import { today } from "@/shared/time";
import { CreateEventForm, canManageEvents, dateKey } from "@/modules/agenda";
import { getLodge } from "@/modules/lodges";

export const metadata: Metadata = {
  title: "Create event · GLACH Lodge Management",
};

export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function NewEventPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: SearchParams;
}) {
  const user = await requireUser();
  if (!canManageEvents(user)) redirect("/dashboard");

  const { id } = await params;
  const lodge = await getLodge(user, id);
  if (!lodge) notFound();

  const { date } = await searchParams;
  const requested = Array.isArray(date) ? date[0] : date;
  const initialDate = requested && /^\d{4}-\d{2}-\d{2}$/.test(requested) ? requested : dateKey(today());

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-medium tracking-tight">Create event</h1>
        <p className="mt-1 text-sm text-muted">
          {lodge.name}
          {lodge.number ? ` No. ${lodge.number}` : ""}
        </p>
      </div>
      <CreateEventForm lodgeId={lodge.id} initialDate={initialDate} />
    </div>
  );
}
