import type { Metadata } from "next";
import { LoginCard } from "../login-card";

export const metadata: Metadata = { title: "Iniciar sesión · GLACH" };
export const dynamic = "force-dynamic";

export default function ManagementLoginPage() {
  return <LoginCard portal="superadmin" />;
}
