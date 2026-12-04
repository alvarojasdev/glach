import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireUser } from "@/shared/auth/guards";
import { today } from "@/shared/time";
import { adminScope } from "@/shared/auth/scope";
import { eyebrowClass } from "@/shared/ui/styles";
import { CreateGeneralEventForm, canManageEvents, dateKey } from "@/modules/agenda";
import { listLodges } from "@/modules/lodges";
import { degreeLabels, listUsers } from "@/modules/users";

export const metadata: Metadata = {
  title: "Crear evento · GLACH",
};

export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function NewEventPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();
  if (!canManageEvents(user)) redirect("/dashboard");

  const { date } = await searchParams;
  const requested = Array.isArray(date) ? date[0] : date;
  const initialDate = requested && /^\d{4}-\d{2}-\d{2}$/.test(requested) ? requested : dateKey(today());

  const scope = adminScope(user);
  const [lodges, users] = await Promise.all([listLodges(user), listUsers(user)]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className={eyebrowClass}>Agenda</p>
        <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight">Crear evento</h1>
        <p className="mt-1 text-sm text-muted">Indica el motivo, la fecha y, si quieres, quiénes participan.</p>
      </div>
      <CreateGeneralEventForm
        lodges={lodges.map((lodge) => ({
          id: lodge.id,
          label: `${lodge.name}${lodge.number ? ` N° ${lodge.number}` : ""}`,
        }))}
        members={users
          .filter((member) => member.status === "ACTIVE")
          .map((member) => ({
            id: member.id,
            name: `${member.lastName}, ${member.firstName}`,
            registrationNumber: member.registrationNumber,
            lodgeId: member.lodgeId,
            capitularLodgeIds: member.capitularLodges.map((membership) => membership.lodgeId),
            degree: degreeLabels[member.degree],
          }))}
        lockedLodgeId={scope && !scope.all ? scope.lodgeId : null}
        initialDate={initialDate}
      />
    </div>
  );
}
