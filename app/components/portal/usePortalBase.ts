"use client";

import { usePathname } from "next/navigation";

/** Admins and porters share the same screens, so links start from either portal. */
export const usePortalBase = () =>
  usePathname().startsWith("/porter") ? "/porter" : "/admin";
