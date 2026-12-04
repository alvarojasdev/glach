"use client";

import Link from "next/link";
import { useActionState, useMemo, useState } from "react";
import { inputClass, panelClass, primaryButtonClass, secondaryButtonClass } from "@/shared/ui/styles";
import { createGeneralEventAction } from "../actions/create-general-event";
import { audienceLabels } from "../schemas/general-event";
import { emptyGeneralEventState, type GeneralEventField } from "../types";

export type MemberOption = { id: string; name: string; registrationNumber: string | null; lodgeId: string | null; capitularLodgeIds: string[]; degree: string };
export type LodgeOption = { id: string; label: string };

type Audience = keyof typeof audienceLabels;

export function CreateGeneralEventForm({
  lodges,
  members,
  lockedLodgeId,
  initialDate,
}: {
  lodges: LodgeOption[];
  members: MemberOption[];
  /** Set for a lodge administrator: events always belong to that lodge and "everyone" is not offered. */
  lockedLodgeId: string | null;
  initialDate: string;
}) {
  const initial = emptyGeneralEventState("SELECTED");
  initial.values.date = initialDate;
  const [state, formAction, isPending] = useActionState(createGeneralEventAction, initial);
  const { errors, values } = state;

  const [audience, setAudience] = useState<Audience>(values.audience as Audience);
  const [selected, setSelected] = useState<Set<string>>(new Set(values.participantIds));
  const [chosenLodges, setChosenLodges] = useState<Set<string>>(new Set(values.lodgeIds));
  const [query, setQuery] = useState("");
  const [lodgeFilter, setLodgeFilter] = useState("");

  const audiences: { value: Audience; title: string; hint: string }[] = [
    ...(lockedLodgeId
      ? []
      : [{ value: "EVERYONE" as const, title: audienceLabels.EVERYONE, hint: "Todas las logias, por ejemplo una cena de la Gran Logia." }]),
    {
      value: "LODGE",
      title: lockedLodgeId ? "Todos los miembros de mi logia" : audienceLabels.LODGE,
      hint: lockedLodgeId ? "Toda la logia queda convocada." : "Se convoca a todos los miembros de las logias que elijas.",
    },
    {
      value: "SELECTED",
      title: audienceLabels.SELECTED,
      hint: "Opcional. Por ejemplo, el hermano que recibe un pase de grado.",
    },
  ];

  const visibleMembers = useMemo(() => {
    const terms = query
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean);
    return members.filter((member) => {
      if (lodgeFilter && member.lodgeId !== lodgeFilter && !member.capitularLodgeIds.includes(lodgeFilter)) return false;
      const haystack = `${member.name} ${member.registrationNumber ?? ""}`
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .toLowerCase();
      return terms.every((term) => haystack.includes(term));
    });
  }, [members, query, lodgeFilter]);

  function toggleLodge(id: string) {
    setChosenLodges((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggle(id: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function field(name: GeneralEventField) {
    return {
      id: name,
      name,
      "aria-invalid": Boolean(errors[name]),
      className: inputClass,
    };
  }

  const error = (name: GeneralEventField) =>
    errors[name] ? <p className="text-xs text-danger">{errors[name]}</p> : null;

  const label = (name: string, text: string, optional = false) => (
    <label htmlFor={name} className="text-sm font-medium">
      {text} {optional && <span className="font-normal text-muted">(opcional)</span>}
    </label>
  );

  return (
    <form action={formAction} className="flex w-full max-w-3xl flex-col gap-6">
      <section className={`${panelClass} flex flex-col gap-5 p-6`}>
        <div>
          <h2 className="font-serif text-2xl font-semibold">Datos del evento</h2>
          <p className="text-sm text-muted">Motivo, fecha y lugar.</p>
        </div>

        <div className="flex flex-col gap-1.5">
          {label("title", "Motivo *")}
          <input {...field("title")} type="text" required defaultValue={values.title} placeholder="Pase de grado, cena de camaradería…" />
          {error("title")}
        </div>

        <div className="grid gap-5 sm:grid-cols-3">
          <div className="flex flex-col gap-1.5">
            {label("date", "Fecha *")}
            <input {...field("date")} type="date" required defaultValue={values.date} />
            {error("date")}
          </div>
          <div className="flex flex-col gap-1.5">
            {label("startTime", "Hora de inicio", true)}
            <input {...field("startTime")} type="time" defaultValue={values.startTime} />
            {error("startTime")}
          </div>
          <div className="flex flex-col gap-1.5">
            {label("endTime", "Hora de término", true)}
            <input {...field("endTime")} type="time" defaultValue={values.endTime} />
            {error("endTime")}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          {label("location", "Lugar", true)}
          <input {...field("location")} type="text" defaultValue={values.location} />
          {error("location")}
        </div>

        <div className="flex flex-col gap-1.5">
          {label("description", "Descripción", true)}
          <textarea {...field("description")} rows={3} defaultValue={values.description} />
          {error("description")}
        </div>
      </section>

      <section className={`${panelClass} flex flex-col gap-5 p-6`}>
        <div>
          <h2 className="font-serif text-2xl font-semibold">¿Quiénes participan?</h2>
          <p className="text-sm text-muted">Elige a quién va dirigido el evento.</p>
        </div>

        <div className="flex flex-col gap-3" role="radiogroup" aria-label="Participantes">
          {audiences.map((option) => (
            <label
              key={option.value}
              className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition ${
                audience === option.value ? "border-gold bg-gold/10" : "border-border hover:border-gold/60"
              }`}
            >
              <input
                type="radio"
                name="audience"
                value={option.value}
                checked={audience === option.value}
                onChange={() => setAudience(option.value)}
                className="mt-1 accent-[#1b3a6b]"
              />
              <span>
                <span className="font-serif text-lg font-semibold">{option.title}</span>
                <span className="block text-sm text-muted">{option.hint}</span>
              </span>
            </label>
          ))}
          {error("audience")}
          {/* Without the lodge list there is no other place to show it. */}
          {lockedLodgeId && error("lodgeIds")}
        </div>

        {audience === "LODGE" && !lockedLodgeId && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between text-sm text-muted">
              <span aria-live="polite">
                {chosenLodges.size === 0
                  ? "Sin logias seleccionadas"
                  : `${chosenLodges.size} logia${chosenLodges.size === 1 ? "" : "s"} seleccionada${chosenLodges.size === 1 ? "" : "s"}`}
              </span>
              <span className="flex gap-3">
                <button type="button" className="hover:text-accent" onClick={() => setChosenLodges(new Set(lodges.map((lodge) => lodge.id)))}>
                  Seleccionar todas
                </button>
                <button type="button" className="hover:text-accent" onClick={() => setChosenLodges(new Set())}>
                  Limpiar
                </button>
              </span>
            </div>
            <ul className="max-h-64 overflow-y-auto rounded-lg border border-border bg-surface">
              {lodges.map((lodge) => (
                <li key={lodge.id} className="border-b border-border last:border-0">
                  <label className="flex cursor-pointer items-center gap-3 px-4 py-2.5 hover:bg-black/[0.02]">
                    <input
                      type="checkbox"
                      checked={chosenLodges.has(lodge.id)}
                      onChange={() => toggleLodge(lodge.id)}
                      className="accent-[#1b3a6b]"
                    />
                    <span className="font-serif text-base font-semibold">{lodge.label}</span>
                  </label>
                </li>
              ))}
            </ul>
            {error("lodgeIds")}
            {[...chosenLodges].map((id) => (
              <input key={id} type="hidden" name="lodgeIds" value={id} />
            ))}
          </div>
        )}

        {audience === "SELECTED" && (
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Buscar por nombre o N° de registro"
                aria-label="Buscar miembro"
                className={`${inputClass} min-w-56 flex-1`}
              />
              {!lockedLodgeId && lodges.length > 1 && (
                <select
                  value={lodgeFilter}
                  onChange={(event) => setLodgeFilter(event.target.value)}
                  aria-label="Filtrar por logia"
                  className={`${inputClass} sm:w-60`}
                >
                  <option value="">Todas las logias</option>
                  {lodges.map((lodge) => (
                    <option key={lodge.id} value={lodge.id}>
                      {lodge.label}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="flex items-center justify-between text-sm text-muted">
              <span aria-live="polite">
                {selected.size === 0 ? "Sin participantes seleccionados" : `${selected.size} seleccionado${selected.size === 1 ? "" : "s"}`}
              </span>
              <span className="flex gap-3">
                <button
                  type="button"
                  className="hover:text-accent"
                  onClick={() => setSelected((current) => new Set([...current, ...visibleMembers.map((member) => member.id)]))}
                >
                  Seleccionar visibles
                </button>
                <button type="button" className="hover:text-accent" onClick={() => setSelected(new Set())}>
                  Limpiar
                </button>
              </span>
            </div>

            <ul className="max-h-72 overflow-y-auto rounded-lg border border-border bg-surface">
              {visibleMembers.length === 0 && (
                <li className="px-4 py-6 text-center text-sm text-muted">Ningún miembro coincide.</li>
              )}
              {visibleMembers.map((member) => (
                <li key={member.id} className="border-b border-border last:border-0">
                  <label className="flex cursor-pointer items-center gap-3 px-4 py-2.5 hover:bg-black/[0.02]">
                    <input
                      type="checkbox"
                      checked={selected.has(member.id)}
                      onChange={() => toggle(member.id)}
                      className="accent-[#1b3a6b]"
                    />
                    <span className="flex-1 font-serif text-base font-semibold">{member.name}</span>
                    <span className="text-xs text-muted">{member.degree}</span>
                  </label>
                </li>
              ))}
            </ul>
            {error("participantIds")}

            {[...selected].map((id) => (
              <input key={id} type="hidden" name="participantIds" value={id} />
            ))}
          </div>
        )}
      </section>

      {errors.form && (
        <p role="alert" className="text-sm text-danger">
          {errors.form}
        </p>
      )}

      <div className="flex items-center gap-3">
        <button type="submit" disabled={isPending} className={primaryButtonClass}>
          {isPending ? "Guardando..." : "Crear evento"}
        </button>
        <Link href="/dashboard/events" className={secondaryButtonClass}>
          Cancelar
        </Link>
      </div>
    </form>
  );
}
