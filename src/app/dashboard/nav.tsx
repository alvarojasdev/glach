import type { Actor } from "@/shared/auth/types";
import type { NavIconName } from "./nav-icon";
import { canManageEvents } from "@/modules/agenda";
import { canManageGrandBodies, canManageLodges } from "@/modules/lodges";
import { canManageUsers } from "@/modules/users";
import { canManageCatalogs } from "@/modules/catalogs";

export type NavItem = {
  href: string;
  label: string;
  description: string;
  icon: NavIconName;
};

export const homeItem: NavItem = {
  href: "/dashboard",
  label: "Inicio",
  description: "Resumen y accesos rápidos.",
  icon: "home",
};

/** Sections the actor may open, in menu order. The home page and the sidebar both render this list. */
export function getSections(actor: Actor): NavItem[] {
  const sections: (NavItem & { visible: boolean })[] = [
    {
      href: "/dashboard/grand-bodies",
      label: "Grandes logias",
      description: "Crea grandes logias y administra las logias de cada una.",
      icon: "lodges",
      visible: canManageGrandBodies(actor),
    },
    {
      href: "/dashboard/lodges",
      label: "Logias",
      description: "Crea y administra las logias de la Gran Logia.",
      icon: "lodges",
      // Global administrators reach lodges through their grand body.
      visible: canManageLodges(actor) && !canManageGrandBodies(actor),
    },
    {
      href: "/dashboard/users",
      label: "Miembros",
      description: "Crea y administra los miembros y oficiales de cada logia.",
      icon: "users",
      visible: canManageUsers(actor),
    },
    {
      href: "/dashboard/calendar",
      label: "Calendario",
      description: "Todos los eventos de todas las logias en un solo calendario.",
      icon: "calendar",
      visible: canManageEvents(actor),
    },
    {
      href: "/dashboard/my-calendar",
      label: "Calendario",
      description: "Las reuniones y actividades de tu logia.",
      icon: "calendar",
      visible: !canManageEvents(actor),
    },
    {
      href: "/dashboard/events",
      label: "Eventos",
      description: "Cenas, pases de grado y otras reuniones, con sus participantes.",
      icon: "events",
      visible: canManageEvents(actor),
    },
    {
      href: "/dashboard/library",
      label: "Biblioteca",
      description: "Documentos y material de estudio para los hermanos.",
      icon: "library",
      // Everyone reads; uploading is decided on the page.
      visible: true,
    },
    {
      href: "/dashboard/offices",
      label: "Cargos",
      description: "Mantenedor de cargos de la Gran Logia y de las logias.",
      icon: "offices",
      visible: canManageCatalogs(actor),
    },
    {
      href: "/dashboard/roles",
      label: "Roles",
      description: "Mantenedor de roles y sus permisos en el sistema.",
      icon: "roles",
      visible: canManageCatalogs(actor),
    },
  ];
  return sections.filter((section) => section.visible);
}
