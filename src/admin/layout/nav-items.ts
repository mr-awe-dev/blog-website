import {
  CircleQuestionMark,
  FileText,
  House,
  Image,
  Layers,
  List,
  Newspaper,
  PanelBottom,
  Settings,
  SquareUser,
  type LucideIcon,
} from "lucide-react";

export interface AdminMenuItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
}

export const ADMIN_MENU: AdminMenuItem[] = [
  { to: "/admin", label: "Dashboard", icon: House, end: true },
  { to: "/admin/website", label: "Website", icon: Layers },
  { to: "/admin/navigation", label: "Navigasi", icon: List },
  { to: "/admin/hero", label: "Hero", icon: SquareUser },
  { to: "/admin/articles", label: "Artikel", icon: Newspaper },
  { to: "/admin/pages", label: "Halaman", icon: FileText },
  { to: "/admin/faq", label: "FAQ", icon: CircleQuestionMark },
  { to: "/admin/footer", label: "Footer", icon: PanelBottom },
  { to: "/admin/media", label: "Media", icon: Image },
  { to: "/admin/settings", label: "Pengaturan", icon: Settings },
];

export function findSection(pathname: string): AdminMenuItem {
  const match = ADMIN_MENU.filter(
    (item) => pathname === item.to || pathname.startsWith(`${item.to}/`),
  ).sort((a, b) => b.to.length - a.to.length)[0];
  return match ?? ADMIN_MENU[0];
}
