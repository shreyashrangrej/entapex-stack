import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

/**
 * The decorative tile mosaic on the sign-in showcase and the profile banner.
 * A tile is "<fill> [glyph] [shape]": fill is line | soft | accent | ink; glyph is
 * hatch | bars | tri | plus | star; shape is up or down for a half-round end.
 */
export function Tiles({
  tiles,
  radius,
  hatchWidth,
  className,
  style,
}: {
  tiles: string[];
  radius: number;
  hatchWidth: number;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div aria-hidden="true" className={cn("grid", className)} style={style}>
      {tiles.map((tile, index) => {
        const [fill = "line", glyph, shape] = tile.split(" ");
        const round = shape ?? glyph;
        const borderRadius =
          round === "up"
            ? `999px 999px ${radius}px ${radius}px`
            : round === "down"
              ? `${radius}px ${radius}px 999px 999px`
              : radius;
        return (
          <div
            // The list never changes order.
            // biome-ignore lint/suspicious/noArrayIndexKey: see above
            key={index}
            className={cn(
              "relative flex aspect-square items-center justify-center overflow-hidden border transition-colors duration-300",
              FILL[fill],
            )}
            style={{ borderRadius }}
          >
            <Glyph name={glyph} hatchWidth={hatchWidth} />
          </div>
        );
      })}
    </div>
  );
}

const FILL: Record<string, string> = {
  line: "border-art-line text-brand",
  soft: "border-art-soft bg-art-soft text-brand",
  accent: "border-brand bg-brand text-brand-foreground",
  ink: "border-art-ink bg-art-ink text-panel",
};

function Glyph({ name, hatchWidth }: { name?: string; hatchWidth: number }) {
  const fill = "absolute inset-0 size-full";
  switch (name) {
    case "hatch":
      return (
        <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className={fill}>
          <path
            d="M-10 30L30 -10M-10 60L60 -10M-10 90L90 -10M-10 120L120 -10M20 120L120 20M50 120L120 50M80 120L120 80"
            fill="none"
            stroke="currentColor"
            strokeWidth={hatchWidth}
          />
        </svg>
      );
    case "bars":
      return (
        <svg aria-hidden="true" viewBox="0 0 100 100" className="size-[58%]" fill="currentColor">
          <rect y="16" width="100" height="14" rx="7" />
          <rect y="43" width="72" height="14" rx="7" />
          <rect y="70" width="44" height="14" rx="7" />
        </svg>
      );
    case "tri":
      return (
        <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className={fill}>
          <polygon points="0,100 100,0 100,100" fill="currentColor" />
        </svg>
      );
    case "plus":
      return (
        <svg aria-hidden="true" viewBox="0 0 100 100" className="size-[42%]">
          <path
            d="M50 12v76M12 50h76"
            fill="none"
            stroke="currentColor"
            strokeWidth="14"
            strokeLinecap="round"
          />
        </svg>
      );
    case "star":
      return (
        <svg
          aria-hidden="true"
          viewBox="0 0 100 100"
          className="size-[48%] animate-[spin_40s_linear_infinite] motion-reduce:animate-none"
        >
          <path
            d="M50 10v80M15.4 30l69.2 40M15.4 70l69.2-40"
            fill="none"
            stroke="currentColor"
            strokeWidth="12"
            strokeLinecap="round"
          />
        </svg>
      );
    default:
      return null;
  }
}
