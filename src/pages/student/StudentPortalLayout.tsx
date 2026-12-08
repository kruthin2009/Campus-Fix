import { Outlet } from "react-router-dom";
import { PortalLayout, type NavItem } from "../../components/layout/PortalLayout";
import { Icon } from "../../components/common/Icon";

const NAV_ITEMS: NavItem[] = [
  { to: "/student", label: "Report an issue", shortLabel: "Report", icon: <Icon name="plus" />, end: true },
  { to: "/student/complaints", label: "My complaints", shortLabel: "My complaints", icon: <Icon name="list" /> },
  { to: "/student/announcements", label: "Announcements", shortLabel: "Updates", icon: <Icon name="megaphone" /> },
];

export function StudentPortalLayout() {
  return (
    <PortalLayout navItems={NAV_ITEMS} mobileTabs={NAV_ITEMS} portalName="Student Portal">
      <Outlet />
    </PortalLayout>
  );
}
