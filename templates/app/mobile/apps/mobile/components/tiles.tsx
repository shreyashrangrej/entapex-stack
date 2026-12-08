import { View } from "react-native";
import Svg, { Path, Polygon, Rect } from "react-native-svg";
import { withUniwind } from "uniwind";
import { cn } from "@/lib/utils";

const StyledSvg = withUniwind(Svg, {
  color: { fromClassName: "className", styleProperty: "color" },
});

/**
 * The decorative tile mosaic on the profile banner, as on the web app.
 * A tile is "<fill> [glyph] [shape]": fill is line | soft | accent | ink; glyph is
 * hatch | bars | tri | plus; shape is up or down for a half-round end.
 */
export function Tiles({
  tiles,
  columns,
  size,
  gap,
  radius,
  className,
}: {
  tiles: string[];
  columns: number;
  size: number;
  gap: number;
  radius: number;
  className?: string;
}) {
  return (
    <View
      aria-hidden
      className={cn("flex-row flex-wrap", className)}
      style={{ width: columns * size + (columns - 1) * gap, gap }}
    >
      {tiles.map((tile, index) => {
        const [fill = "line", glyph, shape] = tile.split(" ");
        const round = shape ?? glyph;
        const top = round === "up" ? size / 2 : radius;
        const bottom = round === "down" ? size / 2 : radius;
        return (
          <View
            // The list never changes order.
            // biome-ignore lint/suspicious/noArrayIndexKey: see above
            key={index}
            className={cn("items-center justify-center overflow-hidden border", FILL[fill])}
            style={{
              width: size,
              height: size,
              borderTopLeftRadius: top,
              borderTopRightRadius: top,
              borderBottomLeftRadius: bottom,
              borderBottomRightRadius: bottom,
            }}
          >
            <Glyph name={glyph} size={size} color={COLOR[fill]} />
          </View>
        );
      })}
    </View>
  );
}

const FILL: Record<string, string> = {
  line: "border-art-line",
  soft: "border-art-soft bg-art-soft",
  accent: "border-brand bg-brand",
  ink: "border-art-ink bg-art-ink",
};

const COLOR: Record<string, string> = {
  line: "text-brand",
  soft: "text-brand",
  accent: "text-brand-foreground",
  ink: "text-panel",
};

function Glyph({ name, size, color }: { name?: string; size: number; color?: string }) {
  switch (name) {
    case "hatch":
      return (
        <StyledSvg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          width={size}
          height={size}
          className={cn("absolute", color)}
        >
          <Path
            d="M-10 30L30 -10M-10 60L60 -10M-10 90L90 -10M-10 120L120 -10M20 120L120 20M50 120L120 50M80 120L120 80"
            fill="none"
            stroke="currentColor"
            strokeWidth={4}
          />
        </StyledSvg>
      );
    case "bars":
      return (
        <StyledSvg viewBox="0 0 100 100" width={size * 0.58} height={size * 0.58} className={color}>
          <Rect y={16} width={100} height={14} rx={7} fill="currentColor" />
          <Rect y={43} width={72} height={14} rx={7} fill="currentColor" />
          <Rect y={70} width={44} height={14} rx={7} fill="currentColor" />
        </StyledSvg>
      );
    case "tri":
      return (
        <StyledSvg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          width={size}
          height={size}
          className={cn("absolute", color)}
        >
          <Polygon points="0,100 100,0 100,100" fill="currentColor" />
        </StyledSvg>
      );
    case "plus":
      return (
        <StyledSvg viewBox="0 0 100 100" width={size * 0.42} height={size * 0.42} className={color}>
          <Path
            d="M50 12v76M12 50h76"
            fill="none"
            stroke="currentColor"
            strokeWidth={14}
            strokeLinecap="round"
          />
        </StyledSvg>
      );
    default:
      return null;
  }
}
