"use server";

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/shared/auth/session";
import { ForbiddenError } from "@/shared/errors";
import { createEvent } from "../services/create-event";
import type { CreateEventState } from "../types";

// Web form adapter. The lodge id travels in a hidden field and is validated again by the service.
export async function createEventAction(
  _previous: CreateEventState,
  formData: FormData,
): Promise<CreateEventState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const read = (name: string) => String(formData.get(name) ?? "");
  const lodgeId = read("lodgeId");
  const values: CreateEventState["values"] = {
    title: read("title"),
    kind: read("kind"),
    date: read("date"),
    startTime: read("startTime"),
    endTime: read("endTime"),
    location: read("location"),
    description: read("description"),
  };

  let result;
  try {
    result = await createEvent(user, lodgeId, values);
  } catch (error) {
    if (error instanceof ForbiddenError) redirect("/dashboard");
    throw error;
  }

  if (!result.ok) return { errors: result.errors, values };

  redirect(`/dashboard/lodges/${lodgeId}/calendar?month=${values.date.slice(0, 7)}`);
}
