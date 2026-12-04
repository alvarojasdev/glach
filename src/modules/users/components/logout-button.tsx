import { secondaryButtonClass } from "@/shared/ui/styles";
import { logout } from "../actions/logout";

export function LogoutButton({ className }: { className?: string }) {
  return (
    <form action={logout}>
      <button type="submit" className={className ?? secondaryButtonClass}>
        Cerrar sesión
      </button>
    </form>
  );
}
