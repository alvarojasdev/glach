import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/shared/auth/password";
import { today } from "../src/shared/time";

const prisma = new PrismaClient();

// Development defaults, documented in the README. Override with env vars.
const DEFAULT_EMAIL = "superadmin@glach.local";
const DEFAULT_PASSWORD = "SuperAdmin#2026";

// Sample lodges for development, so the lodge list has data. Skipped in production.
const SAMPLE_LODGES = [
  { number: 1, name: "Unión Fraternal", valley: "Santiago", status: "ACTIVE", foundedAt: "1862-05-14" },
  { number: 2, name: "Estrella del Sur", valley: "Valparaíso", status: "ACTIVE", foundedAt: "1875-09-03" },
  { number: 3, name: "Luz del Norte", valley: "Antofagasta", status: "DORMANT", foundedAt: "1903-11-21" },
  // Capitular lodges, under the Gran Logia de Marca.
  { number: 1, name: "Logia Hiram", valley: null, status: "ACTIVE", foundedAt: "2014-04-12", type: "CAPITULAR" },
  { number: 2, name: "Logia Inaco", valley: null, status: "ACTIVE", foundedAt: "2015-06-20", type: "CAPITULAR" },
  { number: 3, name: "Logia Canteros", valley: null, status: "ACTIVE", foundedAt: "2016-08-13", type: "CAPITULAR" },
  { number: 4, name: "Logia Kebroath", valley: null, status: "ACTIVE", foundedAt: "2017-10-07", type: "CAPITULAR" },
  { number: 5, name: "Logia Panul", valley: null, status: "ACTIVE", foundedAt: "2018-11-24", type: "CAPITULAR" },
  // Fuertes, under the Priorato (they use the capitular lodge type: members may belong to several).
  { number: 1, name: "Fuerte Panul", valley: "San Antonio", status: "ACTIVE", foundedAt: "2019-03-16", type: "CAPITULAR", body: "PRIORATO" },
  { number: 2, name: "Fuerte Huelén", valley: "Santiago", status: "ACTIVE", foundedAt: "2019-06-15", type: "CAPITULAR", body: "PRIORATO" },
  { number: 3, name: "Fuerte Quintil", valley: "Valparaíso", status: "ACTIVE", foundedAt: "2019-09-21", type: "CAPITULAR", body: "PRIORATO" },
  { number: 4, name: "Fuerte Ainilebu", valley: "Valdivia", status: "ACTIVE", foundedAt: "2019-12-07", type: "CAPITULAR", body: "PRIORATO" },
] as const;

async function seedSampleLodges() {
  if (process.env.NODE_ENV === "production") return;

  // The Priorato is a third grand body (GLACH and Marca come from the migration).
  await prisma.grandBody.upsert({
    where: { code: "PRIORATO" },
    update: {},
    create: { code: "PRIORATO", name: "Priorato", shortName: "PRIORATO" },
  });

  for (const lodge of SAMPLE_LODGES) {
    const existing = await prisma.lodge.findFirst({ where: { name: lodge.name } });
    if (existing) continue;
    const type = "type" in lodge ? lodge.type : "SYMBOLIC";
    const bodyCode = "body" in lodge ? lodge.body : type === "CAPITULAR" ? "MARCA" : "GLACH";
    const { body: _body, ...fields } = { body: undefined, ...lodge } as typeof lodge & { body?: string };
    void _body;
    await prisma.lodge.create({
      data: { ...fields, type, foundedAt: new Date(lodge.foundedAt), grandBody: { connect: { code: bodyCode } } },
    });
    console.log(`Sample lodge created: ${lodge.name} No. ${lodge.number}`);
  }

  await seedDefaultOffices();
  await seedSampleEvents();
}

// Every lodge owns its offices; give the ones without any the standard set (same list the app uses on creation).
const DEFAULT_LODGE_OFFICES = [
  ["VENERABLE_MAESTRO", "Venerable Maestro"],
  ["PRIMER_VIGILANTE", "Primer Vigilante"],
  ["SEGUNDO_VIGILANTE", "Segundo Vigilante"],
  ["SECRETARIO", "Secretario"],
  ["TESORERO", "Tesorero"],
  ["MAESTRO_DE_CEREMONIAS", "Maestro de Ceremonias"],
  ["PRIMER_DIACONO", "Primer Diácono"],
  ["SEGUNDO_DIACONO", "Segundo Diácono"],
  ["GUARDA_INTERIOR", "Guarda Interior"],
  ["CUBRIDOR", "Cubridor"],
] as const;

async function seedDefaultOffices() {
  const lodges = await prisma.lodge.findMany({ where: { offices: { none: {} } }, select: { id: true } });
  for (const lodge of lodges) {
    const suffix = lodge.id.replace(/-/g, "").slice(0, 8).toUpperCase();
    await prisma.office.createMany({
      data: DEFAULT_LODGE_OFFICES.map(([code, name], index) => ({
        code: `${code}_${suffix}`,
        name,
        scope: "LODGE" as const,
        sortOrder: index + 1,
        lodgeId: lodge.id,
      })),
    });
  }
}

// A few calendar entries in the current month for the first sample lodge.
async function seedSampleEvents() {
  const lodge = await prisma.lodge.findFirst({ where: { name: SAMPLE_LODGES[0].name } });
  if (!lodge) return;

  const now = today();
  const samples = [
    { day: 5, kind: "EVENT", title: "Regular meeting", start: "20:00", end: "22:00", location: "Lodge temple" },
    { day: 12, kind: "ACTIVITY", title: "Charity collection", start: "11:00", end: "14:00", location: "Community center" },
    { day: 19, kind: "EVENT", title: "Regular meeting", start: "20:00", end: "22:00", location: "Lodge temple" },
    { day: 26, kind: "ACTIVITY", title: "Fellowship dinner", start: "21:00", end: null, location: "Lodge dining room" },
  ] as const;

  for (const sample of samples) {
    const eventDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), sample.day));
    const exists = await prisma.lodgeEvent.findFirst({ where: { lodges: { some: { lodgeId: lodge.id } }, title: sample.title, eventDate } });
    if (exists) continue;
    await prisma.lodgeEvent.create({
      data: {
        audience: "LODGE",
        lodges: { create: { lodgeId: lodge.id } },
        kind: sample.kind,
        title: sample.title,
        eventDate,
        startTime: new Date(`1970-01-01T${sample.start}:00Z`),
        endTime: sample.end ? new Date(`1970-01-01T${sample.end}:00Z`) : null,
        location: sample.location,
      },
    });
  }
}

// Development administrators below the super admin. Skipped in production; never overwrite a password.
// SUPER_ADMIN_GRAND_OFFICER sees every lodge; SUPER_ADMIN_LODGE sees only its own lodge. Both are
// replaced after each election, so in real life they are created from the users screen.
const DEV_ADMIN_PASSWORD = "Admin#2026";

async function seedDevAdmins() {
  if (process.env.NODE_ENV === "production") return;

  const lodge = await prisma.lodge.findFirst({ where: { name: SAMPLE_LODGES[0].name } });

  const capitular = await prisma.lodge.findFirst({ where: { name: SAMPLE_LODGES[3].name } });

  const admins = [
    {
      email: "grandofficer@glach.local",
      firstName: "Andrés",
      lastName: "Mancilla Reyes",
      roleCode: "SUPER_ADMIN_GRAND_OFFICER",
      lodgeId: null,
      adminLodgeId: null,
    },
    {
      email: "lodgeadmin@glach.local",
      firstName: "Rodrigo",
      lastName: "Valenzuela Soto",
      roleCode: "SUPER_ADMIN_LODGE",
      lodgeId: lodge?.id ?? null,
      adminLodgeId: lodge?.id ?? null,
    },
    // Belongs to the symbolic lodge No. 1 and administers the capitular lodge.
    {
      email: "capitularadmin@glach.local",
      firstName: "Cristián",
      lastName: "Fuentes Araya",
      roleCode: "SUPER_ADMIN_LODGE",
      lodgeId: lodge?.id ?? null,
      adminLodgeId: capitular?.id ?? null,
      capitularLodgeId: capitular?.id ?? null,
    },
    // Regular member: no administrative rights, signs in through /login.
    {
      email: "miembro@glach.local",
      firstName: "Felipe",
      lastName: "Contreras Muñoz",
      roleCode: "BROTHER",
      lodgeId: lodge?.id ?? null,
      adminLodgeId: null,
    },
  ] as const;

  for (const admin of admins) {
    if (admin.roleCode === "SUPER_ADMIN_LODGE" && !admin.adminLodgeId) continue; // needs its lodge
    const existing = await prisma.user.findFirst({ where: { email: { equals: admin.email, mode: "insensitive" } } });
    if (existing) continue;
    const { roleCode, ...rest } = admin;
    const capitularLodgeId = "capitularLodgeId" in rest ? rest.capitularLodgeId : null;
    const fields = Object.fromEntries(Object.entries(rest).filter(([k]) => k !== "capitularLodgeId")) as Omit<typeof rest, "capitularLodgeId">;
    const role = await prisma.role.findUniqueOrThrow({ where: { code: roleCode } });
    await prisma.user.create({
      data: {
        ...fields,
        roleId: role.id,
        passwordHash: await hashPassword(DEV_ADMIN_PASSWORD),
        degree: "MASTER_MASON",
        status: "ACTIVE",
        ...(capitularLodgeId ? { capitularLodges: { create: { lodgeId: capitularLodgeId } } } : {}),
      },
    });
    console.log(`Dev admin created: ${admin.email} (${admin.roleCode})`);
  }
}

// Every lodge administrator (SUPER_ADMIN_LODGE) is the Venerable Maestro of the lodge they administer.
async function seedLodgeAdminOffices() {
  if (process.env.NODE_ENV === "production") return;
  const admins = await prisma.user.findMany({
    where: { role: { code: "SUPER_ADMIN_LODGE" }, adminLodgeId: { not: null } },
    select: { id: true, adminLodgeId: true },
  });
  for (const admin of admins) {
    const office = await prisma.office.findFirst({ where: { lodgeId: admin.adminLodgeId, name: "Venerable Maestro" }, select: { id: true } });
    if (!office) continue;
    const held = await prisma.userOffice.findFirst({ where: { officeId: office.id, endDate: null }, select: { id: true } });
    if (held) continue; // the office already has a holder
    await prisma.userOffice.create({
      data: { userId: admin.id, officeId: office.id, lodgeId: admin.adminLodgeId, startDate: new Date("2026-01-01T00:00:00Z") },
    });
    console.log(`Venerable Maestro assigned to lodge admin ${admin.id}`);
  }
}

async function seedSuperAdmin() {
  const email = (process.env.SEED_SUPER_ADMIN_EMAIL ?? DEFAULT_EMAIL).toLowerCase();
  const password = process.env.SEED_SUPER_ADMIN_PASSWORD;

  if (process.env.NODE_ENV === "production" && !password) {
    throw new Error("Set SEED_SUPER_ADMIN_PASSWORD to seed the super admin in production.");
  }

  const superAdminRole = await prisma.role.findUniqueOrThrow({ where: { code: "SUPER_ADMIN" } });
  const existing = await prisma.user.findFirst({
    where: { email: { equals: email, mode: "insensitive" } },
  });

  if (existing) {
    // Never overwrite an existing password; only make sure the account can sign in.
    await prisma.user.update({
      where: { id: existing.id },
      data: { roleId: superAdminRole.id, status: "ACTIVE" },
    });
    console.log(`Super admin already exists: ${email} (password unchanged)`);
    return;
  }

  await prisma.user.create({
    data: {
      email,
      passwordHash: await hashPassword(password ?? DEFAULT_PASSWORD),
      firstName: "Super",
      lastName: "Admin",
      roleId: superAdminRole.id,
      degree: "MASTER_MASON",
      status: "ACTIVE",
    },
  });
  console.log(`Super admin created: ${email}`);
}

async function main() {
  await seedSuperAdmin();
  await seedSampleLodges();
  await seedDevAdmins();
  await seedLodgeAdminOffices();
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
