"use client";

import Link from "next/link";
import { useActionState } from "react";
import { inputClass, primaryButtonClass, secondaryButtonClass } from "@/shared/ui/styles";
import { createEventAction } from "../actions/create-event";
import { EVENT_KINDS, eventKindLabels } from "../schemas/event";
import { emptyCreateEventState, type CreateEventField } from "../types";

export function CreateEventForm({ lodgeId, initialDate }: { lodgeId: string; initialDate: string }) {
  const [state, formAction, isPending] = useActionState(createEventAction, emptyCreateEventState(initialDate));
  const { errors, values } = state;

  function field(name: CreateEventField) {
    return {
      id: name,
      name,
      "aria-invalid": Boolean(errors[name]),
      "aria-describedby": errors[name] ? `${name}-error` : undefined,
      className: inputClass,
    };
  }

  function error(name: CreateEventField) {
    return errors[name] ? (
      <p id={`${name}-error`} className="text-xs text-red-600">
        {errors[name]}
      </p>
    ) : null;
  }

  return (
    <form action={formAction} className="flex w-full max-w-xl flex-col gap-5">
      <input type="hidden" name="lodgeId" value={lodgeId} />

      <div className="flex flex-col gap-1.5">
        <label htmlFor="title" className="text-sm font-medium">
          Title
        </label>
        <input {...field("title")} type="text" required defaultValue={values.title} />
        {error("title")}
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="kind" className="text-sm font-medium">
            Type
          </label>
          <select {...field("kind")} defaultValue={values.kind}>
            {EVENT_KINDS.map((kind) => (
              <option key={kind} value={kind}>
                {eventKindLabels[kind]}
              </option>
            ))}
          </select>
          {error("kind")}
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="date" className="text-sm font-medium">
            Date
          </label>
          <input {...field("date")} type="date" required defaultValue={values.date} />
          {error("date")}
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="startTime" className="text-sm font-medium">
            Start time <span className="font-normal text-muted">(optional)</span>
          </label>
          <input {...field("startTime")} type="time" defaultValue={values.startTime} />
          {error("startTime")}
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="endTime" className="text-sm font-medium">
            End time <span className="font-normal text-muted">(optional)</span>
          </label>
          <input {...field("endTime")} type="time" defaultValue={values.endTime} />
          {error("endTime")}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="location" className="text-sm font-medium">
          Location <span className="font-normal text-muted">(optional)</span>
        </label>
        <input {...field("location")} type="text" defaultValue={values.location} />
        {error("location")}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="description" className="text-sm font-medium">
          Description <span className="font-normal text-muted">(optional)</span>
        </label>
        <textarea {...field("description")} rows={4} defaultValue={values.description} />
        {error("description")}
      </div>

      {errors.form && (
        <p role="alert" className="text-sm text-red-600">
          {errors.form}
        </p>
      )}

      <div className="flex items-center gap-3">
        <button type="submit" disabled={isPending} className={primaryButtonClass}>
          {isPending ? "Creating..." : "Create"}
        </button>
        <Link href={`/dashboard/lodges/${lodgeId}/calendar`} className={secondaryButtonClass}>
          Back
        </Link>
      </div>
    </form>
  );
}
