import { redirect } from "next/navigation";

// The dashboard sends visitors without a session to /login.
export default function Home() {
  redirect("/dashboard");
}
