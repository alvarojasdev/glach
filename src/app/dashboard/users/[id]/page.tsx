import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/shared/auth/guards";
import { today } from "@/shared/time";
import { eyebrowClass, primaryButtonClass, secondaryButtonClass } from "@/shared/ui/styles";
import {
  OfficeTerms,
  canHoldOffice,
  UserAvatar,
  canManageUsers,
  degreeLabels,
  getUser,
  getUserForEdit,
  listAssignableOffices,
  listUserTerms,
  userStatusLabels,
} from "@/modules/users";

export const metadata: Metadata = {
  title: "Perfil del miembro · GLACH",
};

export const dynamic = "force-dynamic";

const pill = "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset";
const statusStyle = {
  INVITED: "bg-sky-50 text-sky-800 ring-sky-200",
  ACTIVE: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  SUSPENDED: "bg-amber-50 text-amber-800 ring-amber-200",
  DECEASED: "bg-slate-100 text-slate-700 ring-slate-200",
  DISABLED: "bg-red-50 text-red-800 ring-red-200",
} as const;

const formatDate = (date: Date | null) => (date ? date.toLocaleDateString("es-CL", { timeZone: "UTC" }) : "—");
const formatDateTime = (date: Date | null) => (date ? `${date.toLocaleString("es-CL", { timeZone: "UTC" })} UTC` : "Nunca");
const iso = (date: Date) => date.toISOString().slice(0, 10);

type LodgeLike = { name: string; number: number | null; valley?: string | null };
const lodgeName = (lodge: LodgeLike) => `${lodge.name}${lodge.number ? ` N° ${lodge.number}` : ""}${lodge.valley ? ` (${lodge.valley})` : ""}`;

function Card({ id, title, action, children }: { id?: string; title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-6 rounded-lg border border-border bg-surface p-6 shadow-sm">
      <div className="flex items-center justify-between gap-4 border-b border-border pb-3">
        <h2 className="font-serif text-2xl font-semibold text-accent">{title}</h2>
        {action}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Fields({ items }: { items: [string, string][] }) {
  return (
    <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</dt>
          <dd className="mt-0.5 text-sm font-medium">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export default async function UserProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const actor = await requireUser();
  if (!canManageUsers(actor)) redirect("/dashboard");

  const { id } = await params;
  const profile = await getUser(actor, id);
  if (!profile) notFound();

  // Editing and giving offices are only offered when the actor is allowed to change this member.
  const canEdit = (await getUserForEdit(actor, profile.id)) !== null;
  const [terms, options] = canEdit ? await Promise.all([listUserTerms(actor, profile.id), listAssignableOffices(actor, profile.id)]) : [[], []];
  const todayIso = iso(today());

  const personal: [string, string][] = [
    ["Nombres", profile.firstName],
    ["Apellidos", profile.lastName],
    ["Correo electrónico", profile.email],
    ["Documento de identidad", profile.nationalId ?? "—"],
    ["N° de registro", profile.registrationNumber ?? "—"],
    ["Fecha de nacimiento", formatDate(profile.birthDate)],
    ["Lugar de nacimiento", profile.birthPlace ?? "—"],
    ["Nacionalidad", profile.nationality ?? "—"],
    ["Estado civil", profile.maritalStatus ?? "—"],
    ["Profesión", profile.profession ?? "—"],
    ["Teléfono", profile.phone ?? "—"],
    ["Ciudad", profile.city ?? "—"],
    ["Dirección", profile.address ?? "—"],
    ["Notas", profile.notes ?? "—"],
  ];

  const relative: [string, string][] = [
    ["Nombre", profile.emergencyContactName ?? "—"],
    ["Parentesco", profile.emergencyContactRelationship ?? "—"],
    ["Teléfono", profile.emergencyContactPhone ?? "—"],
    ["Correo electrónico", profile.emergencyContactEmail ?? "—"],
    ["Dirección", profile.emergencyContactAddress ?? "—"],
  ];

  const masonic: [string, string][] = [
    ["Grado", degreeLabels[profile.degree]],
    ["Fecha de iniciación", formatDate(profile.initiationDate)],
    ["Logia simbólica", profile.lodge ? lodgeName(profile.lodge) : "—"],
    ["Logias capitulares", profile.capitularLodges.map((membership) => lodgeName(membership.lodge)).join(", ") || "—"],
    ["Administra", profile.adminLodge ? lodgeName(profile.adminLodge) : "—"],
    ["Roles de logia", profile.lodgeRoles.map(({ lodgeRole }) => `${lodgeRole.name} · ${lodgeRole.lodge.name}`).join(", ") || "—"],
  ];

  const account: [string, string][] = [
    ["Rol", profile.role.name],
    ["Estado", userStatusLabels[profile.status]],
    ["Creado", formatDate(profile.createdAt)],
    ["Último ingreso", formatDateTime(profile.lastLoginAt)],
  ];

  return (
    <div className="flex flex-col gap-8">
      <nav aria-label="Ruta" className="text-sm text-muted">
        <Link href="/dashboard/users" className="hover:text-accent hover:underline">
          Miembros
        </Link>
        <span aria-hidden="true"> / </span>
        <span className="text-foreground">
          {profile.firstName} {profile.lastName}
        </span>
      </nav>

      <div className="flex flex-wrap items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <UserAvatar firstName={profile.firstName} lastName={profile.lastName} />
          <div>
            <p className={eyebrowClass}>{profile.role.name}</p>
            <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight">
              {profile.firstName} {profile.lastName}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className={`${pill} ${statusStyle[profile.status]}`}>{userStatusLabels[profile.status]}</span>
              <span className={`${pill} bg-gold/15 text-[#7a5d1c] ring-gold/30`}>{degreeLabels[profile.degree]}</span>
              {profile.offices.map((held) => (
                <span key={held.office.name} className={`${pill} bg-accent/10 text-accent ring-accent/20`}>
                  {held.office.name}
                </span>
              ))}
            </div>
          </div>
        </div>

        {canEdit && (
          <Link href={`/dashboard/users/${profile.id}/edit`} className={primaryButtonClass}>
            Editar miembro
          </Link>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Información masónica">
          <Fields items={masonic} />
        </Card>
        <Card title="Cuenta">
          <Fields items={account} />
        </Card>
      </div>

      <Card id="cargos" title="Cargos">
        {canEdit ? (
          <OfficeTerms
            userId={profile.id}
            today={todayIso}
            canHold={canHoldOffice(profile.degree)}
            options={options}
            terms={terms.map((term) => ({
              id: term.id,
              officeName: term.office.name,
              lodgeName: term.lodge?.name ?? null,
              lodgeType: term.lodge?.type ?? null,
              startDate: iso(term.startDate),
              endDate: term.endDate ? iso(term.endDate) : null,
              canEnd: term.canEnd,
              access: term.access,
            }))}
          />
        ) : profile.offices.length > 0 ? (
          <p className="text-sm">{profile.offices.map((held) => held.office.name).join(", ")}</p>
        ) : (
          <p className="text-sm text-muted">Este miembro no ejerce cargos.</p>
        )}
      </Card>

      <Card title="Datos personales">
        <Fields items={personal} />
      </Card>

      <Card title="Familiar cercano">
        <Fields items={relative} />
      </Card>

      <div>
        <Link href="/dashboard/users" className={secondaryButtonClass}>
          ← Volver a miembros
        </Link>
      </div>
    </div>
  );
}
