import type { IconType } from "react-icons";
import {
  FaBed,
  FaBookOpen,
  FaBus,
  FaCoffee,
  FaDumbbell,
  FaShieldAlt,
  FaTint,
  FaTshirt,
  FaUsers,
  FaUtensils,
  FaWifi,
  FaBolt,
} from "react-icons/fa";

/** Icons a brand file can use by name. */
export const icons = {
  bed: FaBed,
  bolt: FaBolt,
  book: FaBookOpen,
  bus: FaBus,
  coffee: FaCoffee,
  gym: FaDumbbell,
  kitchen: FaUtensils,
  laundry: FaTshirt,
  shield: FaShieldAlt,
  users: FaUsers,
  water: FaTint,
  wifi: FaWifi,
} satisfies Record<string, IconType>;

export type IconName = keyof typeof icons;
