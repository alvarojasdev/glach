"use client";

import { useState, type ReactNode } from "react";
import { BROTHER_ROLE_CODE } from "@/shared/auth/roles";
import { panelClass } from "@/shared/ui/styles";
import { GroupHeader, OptionTile } from "./audience-ui";
import { LodgeOfficePicker } from "./lodge-office-picker";

type Option = { value: string; label: string };

export type AudienceOptions = {
  roles: Option[];
  offices: { code: string; name: string; scope: "GRAND" | "LODGE"; lodgeId: string | null; lodgeName: string | null; lodgeType: "SYMBOLIC" | "CAPITULAR" | null }[];
};

/** Selection state of who can see a file, with a one-line summary of it. */
export function useAudience(initial: { roles: string[]; offices: string[] }) {
  const [roleSet, setRoleSet] = useState<Set<string>>(new Set(initial.roles));
  const [officeSet, setOfficeSet] = useState<Set<string>>(new Set(initial.offices));
  const summary = roleSet.has(BROTHER_ROLE_CODE)
    ? "Lo verán todos los miembros."
    : roleSet.size + officeSet.size === 0
      ? "Solo los superadministradores podrán verlo."
      : `Lo verán ${roleSet.size} rol${roleSet.size === 1 ? "" : "es"} y ${officeSet.size} cargo${officeSet.size === 1 ? "" : "s"}, además de los superadministradores.`;
  return { roleSet, setRoleSet, officeSet, setOfficeSet, summary };
}

/** The "who can see it" section: roles and offices as selectable chips. */
export function AudienceFields({
  roles,
  offices,
  audience,
  errors,
}: AudienceOptions & { audience: ReturnType<typeof useAudience>; errors: { roles?: string; offices?: string } }) {
  const { roleSet, setRoleSet, officeSet, setOfficeSet } = audience;

  const grandOffices: Option[] = offices.filter((o) => o.scope === "GRAND").map((o) => ({ value: o.code, label: o.name }));
  function error(name: "roles" | "offices") {
    return errors[name] ? (
      <p id={`${name}-error`} className="text-xs text-danger">
        {errors[name]}
      </p>
    ) : null;
  }

  function toggle(setter: (updater: (current: Set<string>) => Set<string>) => void, value: string) {
    setter((current) => {
      const next = new Set(current);
      if (next.has(value)) next.delete(value);
      else next.add(value);
      return next;
    });
  }

  /** A titled group of tiles with "all / none" shortcuts. */
  function group(title: string, name: "roles" | "offices", options: Option[], selected: Set<string>, setter: (updater: (current: Set<string>) => Set<string>) => void): ReactNode {
    const ids = options.map((option) => option.value);
    return (
      <div className="flex flex-col gap-3">
        <GroupHeader
          title={title}
          count={ids.filter((id) => selected.has(id)).length}
          onAll={() => setter((current) => new Set([...current, ...ids]))}
          onNone={() => setter((current) => new Set([...current].filter((value) => !ids.includes(value))))}
        />
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {options.map((option) => (
            <OptionTile key={option.value} name={name} value={option.value} label={option.label} checked={selected.has(option.value)} onToggle={() => toggle(setter, option.value)} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <section className={`${panelClass} overflow-hidden`}>
      <div className="border-b border-border p-6">
        <h2 className="font-serif text-2xl font-semibold text-accent">¿Quién puede verlo?</h2>
        <p className="mt-1 text-sm text-muted">
          Un usuario ve el archivo si su rol o su cargo vigente está seleccionado. Si marcas Hermano, lo ven todos los
          miembros. Si no marcas nada, solo lo verán los superadministradores.
        </p>
      </div>

      <div className="flex flex-col gap-3 p-6">
        {group("Roles", "roles", roles, roleSet, setRoleSet)}
        {error("roles")}
      </div>

      <div className="border-t border-border p-6">{group("Cargos de la Gran Logia", "offices", grandOffices, officeSet, setOfficeSet)}</div>

      <div className="flex flex-col gap-3 border-t border-border bg-background/60 p-6">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-accent">Cargos de logia</h2>
          <p className="mt-1 text-sm text-muted">Elige las logias y luego los cargos que podrán verlo.</p>
        </div>
        <LodgeOfficePicker offices={offices.filter((o) => o.scope === "LODGE")} selected={officeSet} onChange={setOfficeSet} />
        {error("offices")}
      </div>
    </section>
  );
}
