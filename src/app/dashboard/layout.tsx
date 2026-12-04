import { requireUser } from "@/shared/auth/guards";
import { LogoutButton } from "@/modules/users";
import { LodgeEmblem, getMemberBrand, getMemberLodges } from "@/modules/lodges";
import { getSections, homeItem } from "./nav";
import { Sidebar } from "./sidebar";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const items = [homeItem, ...getSections(user)];
  const [lodges, brand] = await Promise.all([getMemberLodges(user), getMemberBrand(user)]);

  return (
    <div className="min-h-screen">
      <Sidebar
        items={items.map(({ href, label, icon }) => ({ href, label, icon }))}
        userName={`${user.firstName} ${user.lastName}`}
        roleLabel={user.role.name}
        brand={brand}
        lodgeBadges={lodges.map((lodge) => (
          <div key={lodge.id} className="flex items-center gap-3">
            <LodgeEmblem id={lodge.id} number={lodge.number} name={lodge.name} hasImage={Boolean(lodge.imageKey)} size="sm" />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">
                {lodge.name}
                {lodge.number ? ` N° ${lodge.number}` : ""}
              </p>
              <p className="text-xs text-white/70">{lodge.type === "CAPITULAR" ? "Logia capitular" : "Logia simbólica"}</p>
            </div>
          </div>
        ))}
      >
        <LogoutButton className="w-full rounded-md border border-white/30 px-3 py-2 text-sm text-white transition hover:bg-white/10" />
      </Sidebar>
      <main className="mx-auto w-full max-w-5xl px-6 py-8 md:ml-64 md:w-auto md:max-w-none md:px-10">{children}</main>
    </div>
  );
}
