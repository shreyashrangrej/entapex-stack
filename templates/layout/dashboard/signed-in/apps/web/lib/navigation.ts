import { FileTextIcon, HouseIcon, type LucideIcon, PaletteIcon, UserIcon } from "lucide-react";

export interface NavItem {
  title: string;
  href: string;
  icon: LucideIcon;
}

/**
 * The sidebar, in groups; the last one sits at the bottom. To add a page, create
 * `app/(dashboard)/<name>/page.tsx` and list it here.
 */
export const NAVIGATION: { title: string; items: NavItem[] }[] = [
  {
    title: "Pages",
    items: [
      { title: "Home", href: "/", icon: HouseIcon },
      { title: "New page", href: "/new-page", icon: FileTextIcon },
    ],
  },
  {
    title: "Settings",
    items: [
      { title: "Account", href: "/settings", icon: UserIcon },
      { title: "Appearance", href: "/settings/appearance", icon: PaletteIcon },
    ],
  },
];
