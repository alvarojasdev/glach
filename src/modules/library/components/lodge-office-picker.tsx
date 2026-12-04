"use client";

import { useState } from "react";
import type { AudienceOptions } from "./audience-fields";
import { GroupHeader, OptionTile } from "./audience-ui";

type Props = {
  /** Offices of every lodge. */
  offices: AudienceOptions["offices"];
  selected: Set<string>;
  onChange: (update: (current: Set<string>) => Set<string>) => void;
};

const card = "flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 shadow-sm";

/**
 * Lodge offices in two steps, since every lodge has the same ones: pick one, several or all lodges, then mark
 * offices for all of them at once, or adjust a single lodge. The checkboxes have no name: what is selected is
 * submitted as hidden "offices" fields.
 */
export function LodgeOfficePicker({ offices, selected, onChange }: Props) {
  // Capitular lodges are not offered for now, unless the file is already shared with one of their offices.
  const shown = offices.filter((o) => o.lodgeType !== "CAPITULAR" || offices.some((other) => other.lodgeId === o.lodgeId && selected.has(other.code)));
  const lodges = [...new Map(shown.map((o) => [o.lodgeId!, o.lodgeName ?? ""])).entries()].map(([id, name]) => ({
    id,
    name,
    offices: shown.filter((o) => o.lodgeId === id),
  }));
  const [lodgeIds, setLodgeIds] = useState(() => new Set(lodges.filter((lodge) => lodge.offices.some((o) => selected.has(o.code))).map((lodge) => lodge.id)));
  const chosen = lodges.filter((lodge) => lodgeIds.has(lodge.id));
  const officeNames = [...new Set(chosen.flatMap((lodge) => lodge.offices.map((o) => o.name)))];

  function setOffices(codes: string[], checked: boolean) {
    onChange((current) => {
      const next = new Set(current);
      for (const code of codes) {
        if (checked) next.add(code);
        else next.delete(code);
      }
      return next;
    });
  }

  /** Choosing or leaving out lodges; a lodge left out loses its marked offices. */
  function setLodges(ids: string[], checked: boolean) {
    setLodgeIds((current) => {
      const next = new Set(current);
      for (const id of ids) {
        if (checked) next.add(id);
        else next.delete(id);
      }
      return next;
    });
    if (!checked) setOffices(lodges.filter((lodge) => ids.includes(lodge.id)).flatMap((lodge) => lodge.offices.map((o) => o.code)), false);
  }

  const allIds = lodges.map((lodge) => lodge.id);
  const chosenCodes = chosen.flatMap((lodge) => lodge.offices.map((o) => o.code));
  const allChosen = lodges.length > 0 && chosen.length === lodges.length;

  return (
    <div className="flex flex-col gap-4">
      {[...selected].filter((code) => offices.some((o) => o.code === code)).map((code) => (
        <input key={code} type="hidden" name="offices" value={code} />
      ))}

      <div className={card}>
        <GroupHeader step={1} title="Logias" count={chosen.length} />
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          <OptionTile
            label="Todas las logias"
            hint={`${lodges.length} disponibles`}
            checked={allChosen}
            partial={chosen.length > 0 && !allChosen}
            onToggle={() => setLodges(allIds, !allChosen)}
          />
          {lodges.map((lodge) => (
            <OptionTile key={lodge.id} label={lodge.name} checked={lodgeIds.has(lodge.id)} onToggle={() => setLodges([lodge.id], !lodgeIds.has(lodge.id))} />
          ))}
        </div>
      </div>

      {chosen.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted">Elige al menos una logia para ver sus cargos.</p>
      ) : (
        <>
          <div className={card}>
            <GroupHeader
              step={2}
              title={chosen.length === 1 ? "Cargos de la logia elegida" : `Cargos en las ${chosen.length} logias`}
              count={officeNames.filter((name) => chosen.some((lodge) => lodge.offices.some((o) => o.name === name && selected.has(o.code)))).length}
              onAll={() => setOffices(chosenCodes, true)}
              onNone={() => setOffices(chosenCodes, false)}
            />
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {officeNames.map((name) => {
                const codes = chosen.flatMap((lodge) => lodge.offices.filter((o) => o.name === name).map((o) => o.code));
                const marked = codes.filter((code) => selected.has(code)).length;
                const partial = marked > 0 && marked < codes.length;
                return (
                  <OptionTile
                    key={name}
                    label={name}
                    hint={partial ? `En ${marked} de ${codes.length} logias` : undefined}
                    checked={marked === codes.length}
                    partial={partial}
                    onToggle={() => setOffices(codes, marked !== codes.length)}
                  />
                );
              })}
            </div>
          </div>

          <div className={card}>
            <GroupHeader step={3} title="Ajustar por logia" count={0}>
              <span className="text-xs text-muted">Opcional</span>
            </GroupHeader>
            <div className="divide-y divide-border overflow-hidden rounded-lg border border-border">
              {chosen.map((lodge) => {
                const names = lodge.offices.filter((o) => selected.has(o.code)).map((o) => o.name);
                return (
                  <details key={lodge.id} className="group">
                    <summary className="flex cursor-pointer select-none list-none items-center gap-3 px-4 py-3 text-sm transition hover:bg-black/[0.02] [&::-webkit-details-marker]:hidden">
                      <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0 text-muted transition group-open:rotate-90">
                        <path d="m6 4 4 4-4 4" />
                      </svg>
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium">{lodge.name}</span>
                        <span className="block truncate text-xs text-muted">{names.length === 0 ? "Sin cargos marcados" : names.join(", ")}</span>
                      </span>
                      <span
                        className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${names.length ? "bg-gold/20 text-[#6b5320]" : "bg-black/5 text-muted"}`}
                      >
                        {names.length} de {lodge.offices.length}
                      </span>
                    </summary>
                    <div className="grid gap-2 border-t border-border bg-background/60 p-3 sm:grid-cols-2 lg:grid-cols-3">
                      {lodge.offices.map((office) => (
                        <OptionTile key={office.code} label={office.name} checked={selected.has(office.code)} onToggle={() => setOffices([office.code], !selected.has(office.code))} />
                      ))}
                    </div>
                  </details>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
