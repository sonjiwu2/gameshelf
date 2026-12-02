"use client";

export function GameCover({ src, className = "", alt = "" }: { src: string | null; className?: string; alt?: string }) {
  return <img className={`game-cover ${className}`} src={src || "/images/games/placeholder.svg"} alt={alt} width="720" height="360" onError={event => {
    if (!event.currentTarget.src.endsWith("/images/games/placeholder.svg")) event.currentTarget.src = "/images/games/placeholder.svg";
  }} />;
}
