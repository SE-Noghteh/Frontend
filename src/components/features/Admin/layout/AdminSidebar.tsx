import { Sidebar } from "@/components/shared/Sidebar/Sidebar";
import {
  adminBottomBarItems,
  adminSharedSidebarItems,
} from "./AdminNavigation";

interface AdminSidebarProps {
  activeKey: string;
  onSelect: (key: string) => void;
  collapsed: boolean;
  drawerOpen: boolean;
  onDrawerClose: () => void;
}

export function AdminSidebar({
  activeKey,
  onSelect,
  collapsed,
  drawerOpen,
  onDrawerClose,
}: AdminSidebarProps) {
  return (
    <Sidebar
      items={adminSharedSidebarItems}
      bottomItems={adminBottomBarItems}
      activeKey={activeKey}
      onSelect={onSelect}
      collapsed={collapsed}
      drawerOpen={drawerOpen}
      onDrawerClose={onDrawerClose}
      brand="پنل مدیریت"
      className="sticky top-6 min-h-[calc(100svh-7.5rem)] self-start"
    />
  );
}