// The lodge image when one was uploaded; otherwise the lodge number (or initial) on a neutral circle.
export function LodgeEmblem({
  id,
  number,
  name,
  hasImage,
  size = "lg",
}: {
  id: string;
  number: number | null;
  name: string;
  hasImage: boolean;
  size?: "sm" | "lg";
}) {
  const box = size === "lg" ? "h-28 w-28 text-3xl" : "h-10 w-10 text-sm";

  if (hasImage) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- served by an authenticated route, not optimizable
      <img
        src={`/api/lodges/${id}/image`}
        alt={`Imagen de ${name}`}
        className={`${box} shrink-0 rounded-full border border-border bg-white object-cover`}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`flex ${box} shrink-0 items-center justify-center rounded-full border border-border bg-black/5 font-medium text-muted`}
    >
      {number ?? name.trim().charAt(0).toUpperCase()}
    </div>
  );
}
