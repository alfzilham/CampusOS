import { CalendarRange, ClipboardList, FileText, GraduationCap, IdCard, LayoutGrid, MessagesSquare, QrCode, Wallet, type LucideIcon } from "lucide-react";

/** Maps fixture icon names (academicModules[].icon) to lucide components; unknown names fall back to a grid icon. */
const map: Record<string, LucideIcon> = { CalendarRange, ClipboardList, FileText, GraduationCap, IdCard, MessagesSquare, QrCode, Wallet };
export const moduleIcon = (name: string): LucideIcon => map[name] ?? LayoutGrid;
