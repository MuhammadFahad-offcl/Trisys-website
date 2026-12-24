import {
  BookOpenCheck,
  CalendarHeart,
  ChartNoAxesCombined,
  ClipboardCheck,
  FileText,
  Mail,
  MessageCircle,
  NotebookPen,
  Presentation,
  SquarePen,
  type LucideIcon,
} from "lucide-react";

import { toolById, type ToolId } from "@/content/learn/tools";
import { cn } from "@/lib/cn";

import { categoryTint } from "./styles";

const icons: Record<ToolId, LucideIcon> = {
  chat: MessageCircle,
  homework: BookOpenCheck,
  content: FileText,
  slides: Presentation,
  analytics: ChartNoAxesCombined,
  quiz: ClipboardCheck,
  lesson: NotebookPen,
  newsletter: Mail,
  feedback: SquarePen,
  attendance: CalendarHeart,
};

export function ToolIcon({ id, className }: { id: ToolId; className?: string }) {
  const Icon = icons[id];
  return (
    <span
      className={cn(
        "inline-flex size-11 shrink-0 items-center justify-center rounded-xl",
        categoryTint[toolById(id).category],
        className,
      )}
    >
      <Icon aria-hidden="true" size={22} strokeWidth={1.9} />
    </span>
  );
}
