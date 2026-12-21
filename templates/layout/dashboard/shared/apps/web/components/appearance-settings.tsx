import { DashboardPage } from "@/components/dashboard-page";
import { Setting } from "@/components/setting";
import { SidebarPicker, ThemePicker } from "@/components/theme-picker";

/** The appearance page. */
export function AppearanceSettings() {
  return (
    <DashboardPage title="Appearance" description="How the dashboard looks in this browser.">
      <Setting title="Theme" description="Light, dark, or the same as your device.">
        <ThemePicker />
      </Setting>
      <Setting title="Sidebar" description="Fold it to icons for more room on the page.">
        <SidebarPicker />
      </Setting>
      <Setting title="Shortcuts" description="Use Ctrl on Windows and Linux, ⌘ on a Mac.">
        <dl className="grid max-w-md grid-cols-[1fr_auto] gap-y-3 text-[0.9375rem]">
          <dt>Find a page or an action</dt>
          <dd className="font-mono text-sm text-muted-foreground">Ctrl K</dd>
          <dt>Open or fold the sidebar</dt>
          <dd className="font-mono text-sm text-muted-foreground">Ctrl B</dd>
        </dl>
      </Setting>
    </DashboardPage>
  );
}
