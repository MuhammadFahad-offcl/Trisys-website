import {
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  Clock,
  Globe,
  Mail,
  MessagesSquare,
  Network,
  Phone,
  SquareCheck,
  type LucideIcon,
} from "lucide-react";

/**
 * Material Symbols used by the design, mapped to lucide-react equivalents
 * (no icon font download, ARD §4). All are decorative (aria-hidden).
 */
export const icons = {
  hub: Network,
  forum: MessagesSquare,
  verified: BadgeCheck,
  arrow_forward: ArrowRight,
  schedule: Clock,
  mail: Mail,
  public: Globe,
  check_box: SquareCheck,
  call: Phone,
  calendar_month: CalendarDays,
} as const satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof icons;

export function Icon({
  name,
  size,
  className,
}: {
  name: IconName;
  size: number;
  className?: string;
}) {
  const Component = icons[name];
  return (
    <Component
      aria-hidden="true"
      focusable="false"
      size={size}
      strokeWidth={2}
      className={className}
    />
  );
}
