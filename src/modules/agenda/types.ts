export type CreateEventField = "title" | "kind" | "date" | "startTime" | "endTime" | "location" | "description";

export type CreateEventState = {
  errors: Partial<Record<CreateEventField | "form", string>>;
  values: Record<CreateEventField, string>;
};

export function emptyCreateEventState(date = ""): CreateEventState {
  return {
    errors: {},
    values: { title: "", kind: "EVENT", date, startTime: "", endTime: "", location: "", description: "" },
  };
}

export type GeneralEventField =
  | "title"
  | "date"
  | "startTime"
  | "endTime"
  | "location"
  | "description"
  | "audience"
  | "lodgeIds"
  | "participantIds";

export type GeneralEventState = {
  errors: Partial<Record<GeneralEventField | "form", string>>;
  values: Omit<Record<GeneralEventField, string>, "lodgeIds" | "participantIds"> & {
    lodgeIds: string[];
    participantIds: string[];
  };
};

export function emptyGeneralEventState(audience = "SELECTED"): GeneralEventState {
  return {
    errors: {},
    values: {
      title: "",
      date: "",
      startTime: "",
      endTime: "",
      location: "",
      description: "",
      audience,
      lodgeIds: [],
      participantIds: [],
    },
  };
}
