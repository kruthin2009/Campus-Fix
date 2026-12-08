import { Outlet } from "react-router-dom";
import { PortalLayout, type NavItem } from "../../components/layout/PortalLayout";
import { Icon } from "../../components/common/Icon";

const NAV_ITEMS: NavItem[] = [
  { to: "/worker", label: "My Work", icon: <Icon name="wrench" />, end: true },
  { to: "/worker/announcements", label: "Announcements & Maintenance", icon: <Icon name="megaphone" /> },
];

export function WorkerPortalLayout() {
  return <PortalLayout navItems={NAV_ITEMS} portalName="Worker Portal"><Outlet /></PortalLayout>;
}
