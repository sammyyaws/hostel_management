import type { IconType } from "react-icons";
import {
  FaBed,
  FaBullhorn,
  FaChartBar,
  FaClipboardList,
  FaComments,
  FaHome,
  FaUser,
  FaUserShield,
  FaUsers,
  FaWallet,
} from "react-icons/fa";
import type { Role } from "@/types/api";

export type NavItem = { name: string; href: string; icon: IconType };
export type PortalName = "admin" | "porter" | "students";

const management = (base: string): NavItem[] => [
  { name: "Dashboard", href: base, icon: FaHome },
  { name: "Residents", href: `${base}/residents`, icon: FaUsers },
  { name: "Rooms", href: `${base}/rooms`, icon: FaBed },
  { name: "Allocations", href: `${base}/allocations`, icon: FaClipboardList },
  { name: "Payments", href: `${base}/payments`, icon: FaWallet },
  { name: "Complaints", href: `${base}/complaints`, icon: FaComments },
  { name: "Announcements", href: `${base}/announcements`, icon: FaBullhorn },
];

export const portals: Record<PortalName, { title: string; role: Role; items: NavItem[] }> = {
  admin: {
    title: "Admin",
    role: "ADMIN",
    items: [
      ...management("/admin"),
      { name: "Reports", href: "/admin/reports", icon: FaChartBar },
      { name: "Staff", href: "/admin/settings", icon: FaUserShield },
    ],
  },
  porter: { title: "Porter", role: "PORTER", items: management("/porter") },
  students: {
    title: "Student",
    role: "STUDENT",
    items: [
      { name: "Dashboard", href: "/students", icon: FaHome },
      { name: "My room", href: "/students/accommodation", icon: FaBed },
      { name: "Payments", href: "/students/payments", icon: FaWallet },
      { name: "Complaints", href: "/students/complaints", icon: FaComments },
      { name: "Announcements", href: "/students/announcements", icon: FaBullhorn },
      { name: "Profile", href: "/students/profile", icon: FaUser },
    ],
  },
};
