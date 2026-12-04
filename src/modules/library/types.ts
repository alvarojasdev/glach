export type UploadLibraryFileField = "title" | "description" | "file" | "roles" | "offices";

export type UploadLibraryFileState = {
  errors: Partial<Record<UploadLibraryFileField | "form", string>>;
  values: {
    title: string;
    description: string;
    roles: string[];
    offices: string[];
  };
};

export const emptyUploadLibraryFileState: UploadLibraryFileState = {
  errors: {},
  values: { title: "", description: "", roles: [], offices: [] },
};

export type EditAudienceState = {
  errors: { roles?: string; offices?: string; form?: string };
  values: { roles: string[]; offices: string[] };
};
