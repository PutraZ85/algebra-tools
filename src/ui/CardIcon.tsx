import iconsData from "../content/icons.json";

export type CardGroupKey = "number" | "index" | "pattern" | "mistake";

export interface GroupTheme {
  label: string;
  frame: string;
  pill: string;
  pillInk: string;
  tint: string;
  ink: string;
}

interface IconDef {
  d: string;
  dashed?: boolean;
}

interface IconsFile {
  version: string;
  groups: Record<CardGroupKey, GroupTheme>;
  icons: Record<string, IconDef>;
}

const data = iconsData as IconsFile;

export function getGroupTheme(group: CardGroupKey): GroupTheme {
  return data.groups[group];
}

interface CardIconProps {
  id: string;
  size?: number;
  color: string;
  className?: string;
}

export function CardIcon({ id, size = 30, color, className }: CardIconProps) {
  const icon = data.icons[id] ?? data.icons.MISTAKE;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d={icon.d}
        stroke={color}
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={icon.dashed ? "5 4" : undefined}
      />
    </svg>
  );
}
