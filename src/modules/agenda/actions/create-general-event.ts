"use server";

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/shared/auth/session";
import { ForbiddenError } from "@/shared/errors";
import { createGeneralEvent } from "../services/create-general-event";
import type { GeneralEventState } from "../types";

// Web form adapter: reads the form, calls the service, maps the outcome to state or a redirect.
export async function createGeneralEventAction(
  _previous: GeneralEventState,
  formData: FormData,
): Promise<GeneralEventState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const read = (name: string) => String(formData.get(name) ?? "");
  const values: GeneralEventState["values"] = {
    title: read("title"),
    date: read("date"),
    startTime: read("startTime"),
    endTime: read("endTime"),
    location: read("location"),
    description: read("description"),
    audience: read("audience"),
    lodgeIds: formData.getAll("lodgeIds").map(String),
    participantIds: formData.getAll("participantIds").map(String),
  };

  let result;
  try {
    result = await createGeneralEvent(user, values);
  } catch (error) {
    if (error instanceof ForbiddenError) redirect("/dashboard");
    throw error;
  }

  if (!result.ok) return { errors: result.errors, values };

  redirect(`/dashboard/events/${result.eventId}`);
}
