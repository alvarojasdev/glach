"use server";

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/shared/auth/session";
import { ForbiddenError } from "@/shared/errors";
import { readUploadedFile } from "@/shared/uploads";
import { uploadLibraryFile } from "../services/upload-library-file";
import type { UploadLibraryFileState } from "../types";

// Web form adapter: turns the form (and its File) into plain data for the service.
export async function uploadLibraryFileAction(
  _previous: UploadLibraryFileState,
  formData: FormData,
): Promise<UploadLibraryFileState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const values: UploadLibraryFileState["values"] = {
    title: String(formData.get("title") ?? ""),
    description: String(formData.get("description") ?? ""),
    roles: formData.getAll("roles").map(String),
    offices: formData.getAll("offices").map(String),
  };

  const file = await readUploadedFile(formData.get("file"));

  let result;
  try {
    result = await uploadLibraryFile(user, { ...values, file });
  } catch (error) {
    if (error instanceof ForbiddenError) redirect("/dashboard");
    throw error;
  }

  if (!result.ok) return { errors: result.errors, values };

  redirect("/dashboard/library");
}
