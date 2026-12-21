"use client";

import { MonitorIcon, MoonIcon, SunIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { Choices } from "@/components/choices";
import { useSidebar } from "@/components/ui/sidebar";
import { useThemeSwitch } from "@/hooks/use-theme-switch";

/** Light, dark, or whatever the device uses. Saved in this browser. */
export function ThemePicker() {
  const { theme, switchTo } = useThemeSwitch();
  // The server can't know the saved theme, so nothing is marked until the browser has loaded.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return (
    <Choices
      label="Theme"
      value={mounted ? theme : undefined}
      onChange={switchTo}
      options={[
        { id: "system", label: "Device", icon: MonitorIcon },
        { id: "light", label: "Light", icon: SunIcon },
        { id: "dark", label: "Dark", icon: MoonIcon },
      ]}
    />
  );
}

/** Open, or folded to icons. Saved in this browser. */
export function SidebarPicker() {
  const { open, setOpen } = useSidebar();
  return (
    <Choices
      label="Sidebar"
      value={open ? "open" : "folded"}
      onChange={(id) => setOpen(id === "open")}
      options={[
        { id: "open", label: "Open" },
        { id: "folded", label: "Icons only" },
      ]}
    />
  );
}
