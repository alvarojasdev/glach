// Placeholder until profile photos exist: the person's initials on a neutral circle.
export function UserAvatar({ firstName, lastName }: { firstName: string; lastName: string }) {
  const initials = `${firstName.trim().charAt(0)}${lastName.trim().charAt(0)}`.toUpperCase();

  return (
    <div
      aria-hidden="true"
      className="flex h-28 w-28 shrink-0 items-center justify-center rounded-full border border-border bg-black/5 text-3xl font-medium text-muted"
    >
      {initials}
    </div>
  );
}
