import { createContext, useContext } from "react";

import type { AppRole } from "./roles";

export interface Access {
  userId: string;
  email: string;
  fullName: string;
  roles: AppRole[];
}

const AccessContext = createContext<Access | null>(null);

export const AccessProvider = AccessContext.Provider;

export function useAccess(): Access {
  const access = useContext(AccessContext);
  if (!access) {
    throw new Error("useAccess must be used inside the signed-in app layout");
  }
  return access;
}

export function displayName(access: Access) {
  return access.fullName.trim() || access.email;
}
