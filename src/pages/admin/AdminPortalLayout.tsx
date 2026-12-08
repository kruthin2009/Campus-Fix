import { Outlet } from "react-router-dom";
import { Icon } from "../../components/common/Icon";
import { PortalLayout, type NavItem } from "../../components/layout/PortalLayout";

const NAV_ITEMS: NavItem[] = [
  { to: "/admin", label: "Dashboard", icon: <Icon name="dashboard" />, end: true },
  { to: "/admin/towers", label: "Towers", icon: <Icon name="building" /> },
  { to: "/admin/departments", label: "Departments", icon: <Icon name="folder" /> },
  { to: "/admin/workers", label: "Workers", icon: <Icon name="wrench" /> },
  { to: "/admin/teams", label: "Teams", icon: <Icon name="users" /> },
  { to: "/admin/complaints", label: "Complaints", icon: <Icon name="list" /> },
  { to: "/admin/reopen-requests", label: "Reopen Requests", icon: <Icon name="refresh" /> },
  { to: "/admin/campus-intelligence", label: "Campus Overview", icon: <Icon name="map" /> },
  { to: "/admin/operations", label: "Operations", icon: <Icon name="chart" /> },
  { to: "/admin/announcements", label: "Announcements", icon: <Icon name="megaphone" /> },
  { to: "/admin/notifications", label: "Notifications", icon: <Icon name="bell" /> },
  { to: "/admin/users", label: "Users", icon: <Icon name="user" /> },
  { to: "/admin/settings", label: "Settings", icon: <Icon name="settings" /> },
];

export function AdminPortalLayout() {
  return (
    <PortalLayout navItems={NAV_ITEMS} portalName="Administrative Portal">
      <Outlet />
    </PortalLayout>
  );
}
