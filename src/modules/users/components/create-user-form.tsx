"use client";

import Link from "next/link";
import { useActionState, useRef, useState, type FormEvent, type ReactNode } from "react";
import { inputClass, panelClass, primaryButtonClass, secondaryButtonClass } from "@/shared/ui/styles";
import { createUserAction, updateUserAction } from "../actions/create-user";
import { DOCUMENT_TYPES, documentTypeLabels } from "../lib/identity-document";
import { generatePassword } from "../lib/generate-password";
import { DEGREES, degreeLabels } from "../schemas/user";
import { emptyCreateUserState, type CreateUserField, type CreateUserState, type CreateUserTextField } from "../types";

type LodgeOption = { id: string; name: string; number: number | null; valley: string | null; type: "SYMBOLIC" | "CAPITULAR" };

function lodgeLabel(lodge: LodgeOption) {
  const number = lodge.number ? ` N° ${lodge.number}` : "";
  const valley = lodge.valley ? ` (${lodge.valley})` : "";
  return `${lodge.name}${number}${valley}`;
}

// Capitular lodges are hidden for now. Set to true to offer them again.
const SHOW_CAPITULAR_LODGES = false;

/** `administersLodge`: the role manages a lodge, so the form asks which one. */
type RoleOption = { value: string; label: string; administersLodge: boolean };

// Form sections in display order. The side index and the cards are both built from this list.
const SECTIONS = [
  { id: "personal", title: "Datos personales", hint: "Identificación del hermano." },
  { id: "contact", title: "Contacto", hint: "Cómo ubicar al hermano." },
  { id: "lodge", title: "Información masónica", hint: "Logia, grado y fecha de iniciación." },
  { id: "relative", title: "Familiar cercano", hint: "Persona de contacto en caso de necesidad." },
  { id: "access", title: "Acceso al sistema", hint: "Rol y contraseña para ingresar." },
] as const;

export function CreateUserForm({
  lodges,
  roles,
  lodgeRoles,
  allowNoLodge,
  edit,
}: {
  lodges: LodgeOption[];
  lodgeRoles: { id: number; name: string; lodgeId: string }[];
  roles: RoleOption[];
  allowNoLodge: boolean;
  /** Editing an existing member: their id and current values. Without it the form registers a new member. */
  edit?: { userId: string; initial: CreateUserState };
}) {
  const [state, formAction, isPending] = useActionState(
    edit ? updateUserAction.bind(null, edit.userId) : createUserAction,
    edit?.initial ?? emptyCreateUserState,
  );
  const { errors, values } = state;
  const errorCount = Object.keys(errors).length;
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [copied, setCopied] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const passwordConfirmed = useRef(false);
  const [documentType, setDocumentType] = useState(values.nationalIdType);
  const [roleCode, setRoleCode] = useState(values.role);
  const administersLodge = roles.find((role) => role.value === roleCode)?.administersLodge ?? false;
  const symbolicLodges = lodges.filter((lodge) => lodge.type === "SYMBOLIC");
  const capitularLodges = lodges.filter((lodge) => lodge.type === "CAPITULAR");
  // Without any symbolic lodge to pick (a capitular lodge's administrator) the list stays, or nobody could be registered.
  const showCapitular = SHOW_CAPITULAR_LODGES || symbolicLodges.length === 0;
  const [symbolicId, setSymbolicId] = useState(values.lodgeId);
  const [capitularIds, setCapitularIds] = useState<string[]>(state.capitularLodgeIds);
  const [pickedRoles, setPickedRoles] = useState<string[]>(state.lodgeRoleIds);
  // Informational roles are offered only for the lodges currently selected for the member.
  const roleGroups = lodges
    .filter((lodge) => lodge.id === symbolicId || capitularIds.includes(lodge.id))
    .map((lodge) => ({ lodge, roles: lodgeRoles.filter((role) => role.lodgeId === lodge.id) }))
    .filter((group) => group.roles.length > 0);

  // Registering stops at a warning first: the temporary password cannot be seen again afterwards.
  function warnBeforeRegistering(event: FormEvent<HTMLFormElement>) {
    if (edit || passwordConfirmed.current) {
      passwordConfirmed.current = false;
      return;
    }
    event.preventDefault();
    setCopied(false);
    dialogRef.current?.showModal();
  }

  function confirmRegistration() {
    const form = dialogRef.current?.closest("form");
    dialogRef.current?.close();
    passwordConfirmed.current = true;
    form?.requestSubmit();
  }

  function field(name: CreateUserTextField) {
    return {
      id: name,
      name,
      "aria-invalid": Boolean(errors[name]),
      "aria-describedby": errors[name] ? `${name}-error` : undefined,
      className: inputClass,
    };
  }

  function error(name: CreateUserField) {
    return errors[name] ? (
      <p id={`${name}-error`} className="text-xs text-danger">
        {errors[name]}
      </p>
    ) : null;
  }

  function wrap(name: CreateUserField, label: ReactNode, control: ReactNode, span = false) {
    return (
      <div className={`flex flex-col gap-1.5 ${span ? "sm:col-span-2" : ""}`}>
        <label htmlFor={name} className="text-sm font-medium">
          {label}
        </label>
        {control}
        {error(name)}
      </div>
    );
  }

  function textField(
    name: CreateUserTextField,
    label: string,
    options: { type?: string; required?: boolean; placeholder?: string; span?: boolean } = {},
  ) {
    return wrap(
      name,
      label,
      <input
        {...field(name)}
        type={options.type ?? "text"}
        required={options.required}
        placeholder={options.placeholder}
        defaultValue={values[name]}
      />,
      options.span,
    );
  }

  function section(id: (typeof SECTIONS)[number]["id"], children: ReactNode) {
    const info = SECTIONS.find((item) => item.id === id)!;
    return (
      <section id={id} className={`${panelClass} scroll-mt-6 p-6`}>
        <div className="mb-5 border-b border-border pb-4">
          <h2 className="font-serif text-2xl font-semibold text-accent">{info.title}</h2>
          <p className="mt-1 text-sm text-muted">{info.hint}</p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">{children}</div>
      </section>
    );
  }

  return (
    <form action={formAction} onSubmit={warnBeforeRegistering} className="grid max-w-5xl gap-8 lg:grid-cols-[13rem_1fr]">
      <nav aria-label="Secciones del formulario" className="hidden lg:block">
        <ol className="sticky top-8 flex flex-col gap-1 border-l border-border">
          {SECTIONS.map((item, index) => (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                className="-ml-px flex items-center gap-3 border-l-2 border-transparent px-4 py-2 text-sm text-muted transition hover:border-gold hover:text-accent"
              >
                <span className="font-serif text-base text-gold">{index + 1}</span>
                {item.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <div className="flex min-w-0 flex-col gap-6">
        {errorCount > 0 && (
          <p role="alert" className="rounded-lg border border-danger/30 bg-red-50 px-4 py-3 text-sm text-danger">
            {errors.form ?? `Revisa ${errorCount === 1 ? "el campo marcado" : `los ${errorCount} campos marcados`} antes de continuar.`}
          </p>
        )}

        {section(
          "personal",
          <>
            {textField("firstName", "Nombres *", { required: true })}
            {textField("lastName", "Apellidos *", { required: true })}
            {wrap(
              "nationalIdType",
              "Documento de identidad",
              <select {...field("nationalIdType")} value={documentType} onChange={(event) => setDocumentType(event.target.value)}>
                {DOCUMENT_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {documentTypeLabels[type]}
                  </option>
                ))}
              </select>,
            )}
            {textField("nationalId", "Número", { placeholder: documentType === "RUT" ? "12.345.678-5" : "N° de pasaporte" })}
            {textField("birthDate", "Fecha de nacimiento", { type: "date" })}
            {textField("birthPlace", "Lugar de nacimiento")}
            {textField("nationality", "Nacionalidad")}
            {textField("maritalStatus", "Estado civil")}
            {textField("profession", "Profesión u oficio", { span: true })}
            {textField("city", "Ciudad")}
            {textField("address", "Dirección")}
            {wrap("notes", "Notas", <textarea {...field("notes")} rows={3} defaultValue={values.notes} />, true)}
          </>,
        )}

        {section(
          "contact",
          <>
            {textField("email", "Correo electrónico *", { type: "email", required: true })}
            {textField("phone", "Teléfono", { type: "tel" })}
          </>,
        )}

        {section(
          "lodge",
          <>
            {wrap(
              "lodgeId",
              <>
                Logia simbólica {showCapitular && <span className="font-normal text-muted">(obligatoria si no hay capitular)</span>}
              </>,
              <select {...field("lodgeId")} defaultValue={values.lodgeId} onChange={(event) => setSymbolicId(event.target.value)}>
                <option value="">{allowNoLodge && showCapitular ? "Sin logia simbólica" : "Selecciona una logia"}</option>
                {symbolicLodges.map((lodge) => (
                  <option key={lodge.id} value={lodge.id}>
                    {lodgeLabel(lodge)}
                  </option>
                ))}
              </select>,
            )}
            <div className={showCapitular ? "sm:col-span-2" : "hidden"}>
              {wrap(
                "capitularLodgeIds",
                <>
                  Logias capitulares <span className="font-normal text-muted">(ninguna, una o varias)</span>
                </>,
                capitularLodges.length === 0 ? (
                  <p className="text-sm text-muted">No hay logias capitulares registradas.</p>
                ) : (
                  <div className="flex max-h-44 flex-col gap-2 overflow-y-auto rounded-md border border-border bg-surface p-3">
                    {capitularLodges.map((lodge) => (
                      <label key={lodge.id} className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          name="capitularLodgeIds"
                          value={lodge.id}
                          defaultChecked={state.capitularLodgeIds.includes(lodge.id)}
                          onChange={(event) =>
                            setCapitularIds((current) =>
                              event.target.checked ? [...current, lodge.id] : current.filter((id) => id !== lodge.id),
                            )
                          }
                          className="h-4 w-4"
                        />
                        {lodgeLabel(lodge)}
                      </label>
                    ))}
                  </div>
                ),
                true,
              )}
            </div>
            {roleGroups.length > 0 &&
              wrap(
                "lodgeRoleIds",
                <>
                  Roles de la logia <span className="font-normal text-muted">(informativos, opcionales)</span>
                </>,
                <div className="flex flex-col gap-3 rounded-md border border-border bg-surface p-3">
                  {roleGroups.map(({ lodge, roles: groupRoles }) => (
                    <div key={lodge.id} className="flex flex-col gap-2">
                      <p className="text-xs font-medium uppercase tracking-wide text-muted">{lodgeLabel(lodge)}</p>
                      {groupRoles.map((role) => (
                        <label key={role.id} className="flex items-center gap-2 text-sm">
                          <input
                            type="checkbox"
                            name="lodgeRoleIds"
                            value={role.id}
                            checked={pickedRoles.includes(String(role.id))}
                            onChange={(event) =>
                              setPickedRoles((current) =>
                                event.target.checked ? [...current, String(role.id)] : current.filter((id) => id !== String(role.id)),
                              )
                            }
                            className="h-4 w-4"
                          />
                          {role.name}
                        </label>
                      ))}
                    </div>
                  ))}
                </div>,
                true,
              )}
            {wrap(
              "degree",
              "Grado",
              <select {...field("degree")} defaultValue={values.degree}>
                {DEGREES.map((degree) => (
                  <option key={degree} value={degree}>
                    {degreeLabels[degree]}
                  </option>
                ))}
              </select>,
            )}
            {textField("initiationDate", "Fecha de iniciación", { type: "date" })}
          </>,
        )}

        {section(
          "relative",
          <>
            {textField("emergencyContactName", "Nombre completo")}
            {textField("emergencyContactRelationship", "Parentesco", { placeholder: "Cónyuge, hijo/a, hermano/a…" })}
            {textField("emergencyContactPhone", "Teléfono", { type: "tel" })}
            {textField("emergencyContactEmail", "Correo electrónico", { type: "email" })}
            {textField("emergencyContactAddress", "Dirección", { span: true })}
          </>,
        )}

        {section(
          "access",
          <>
            {wrap(
              "role",
              "Rol",
              <select {...field("role")} defaultValue={values.role} onChange={(event) => setRoleCode(event.target.value)}>
                {roles.map((role) => (
                  <option key={role.value} value={role.value}>
                    {role.label}
                  </option>
                ))}
              </select>,
            )}
            {administersLodge &&
              wrap(
                "adminLodgeId",
                "Logia que administra *",
                <select {...field("adminLodgeId")} defaultValue={values.adminLodgeId} required>
                  <option value="">Selecciona una logia</option>
                  {lodges.map((lodge) => (
                    <option key={lodge.id} value={lodge.id}>
                      {lodgeLabel(lodge)} · {lodge.type === "CAPITULAR" ? "Capitular" : "Simbólica"}
                    </option>
                  ))}
                </select>,
              )}
            {wrap(
              "password",
              edit ? (
                <>
                  Nueva contraseña <span className="font-normal text-muted">(déjala vacía para no cambiarla)</span>
                </>
              ) : (
                "Contraseña temporal *"
              ),
              <div className="flex flex-col gap-2">
                <input
                  {...field("password")}
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required={!edit}
                  minLength={8}
                  autoComplete="new-password"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPassword(generatePassword());
                      setShowPassword(true);
                    }}
                    className={secondaryButtonClass}
                  >
                    Generar contraseña
                  </button>
                  {password && (
                    <button type="button" onClick={() => setShowPassword((shown) => !shown)} className="text-sm text-muted hover:underline">
                      {showPassword ? "Ocultar" : "Mostrar"}
                    </button>
                  )}
                </div>
                {password && <p className="text-xs text-muted">Cópiala antes de guardar: después no se podrá ver.</p>}
              </div>,
            )}
          </>,
        )}

        <div className="sticky bottom-0 -mx-1 flex items-center gap-3 border-t border-border bg-background/95 px-1 py-4 backdrop-blur">
          <button type="submit" disabled={isPending} className={primaryButtonClass}>
            {isPending ? (edit ? "Guardando..." : "Registrando...") : edit ? "Guardar cambios" : "Registrar miembro"}
          </button>
          <Link href={edit ? `/dashboard/users/${edit.userId}` : "/dashboard/users"} className={secondaryButtonClass}>
            Cancelar
          </Link>
          <span className="ml-auto text-xs text-muted">* Campos obligatorios</span>
        </div>
      </div>

      {!edit && (
        <dialog
          ref={dialogRef}
          aria-labelledby="password-warning-title"
          className="m-auto w-full max-w-md rounded-lg border border-border bg-surface p-6 text-foreground shadow-xl backdrop:bg-black/50"
        >
          <h2 id="password-warning-title" className="font-serif text-2xl font-semibold text-accent">
            Guarda la contraseña
          </h2>
          <p className="mt-2 text-sm text-muted">Después de registrar al miembro no podrás volver a verla. Cópiala y entrégasela para que pueda ingresar.</p>
          <p className="mt-4 break-all rounded-md border border-border bg-black/[0.02] px-3 py-2 font-mono text-sm">{password}</p>
          <button
            type="button"
            onClick={() => navigator.clipboard.writeText(password).then(() => setCopied(true), () => setCopied(false))}
            className="mt-2 text-sm text-accent hover:underline"
          >
            {copied ? "Copiada ✓" : "Copiar contraseña"}
          </button>
          <div className="mt-6 flex flex-wrap justify-end gap-3">
            <button type="button" onClick={() => dialogRef.current?.close()} className={secondaryButtonClass}>
              Volver
            </button>
            <button type="button" onClick={confirmRegistration} className={primaryButtonClass}>
              Ya la guardé, registrar
            </button>
          </div>
        </dialog>
      )}
    </form>
  );
}
