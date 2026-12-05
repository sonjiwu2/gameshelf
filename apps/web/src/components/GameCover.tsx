"use client";

const placeholder = "/images/games/placeholder.svg";
const previousDemoCover =
  /^\/images\/games\/(celeste|hades|hollow-knight|minecraft|portal-2|stardew-valley)\.svg$/;

export function GameCover({
  src,
  className = "",
  alt = "",
}: {
  src: string | null;
  className?: string;
  alt?: string;
}) {
  // Existing demo databases may still point to the original illustrations.
  const url = src?.replace(previousDemoCover, "/images/games/$1.webp") || placeholder;
  return (
    <img
      className={`game-cover ${className}`}
      src={url}
      alt={alt}
      width={720}
      height={360}
      onError={(event) => {
        if (!event.currentTarget.src.endsWith(placeholder)) {
          event.currentTarget.src = placeholder;
        }
      }}
    />
  );
}
