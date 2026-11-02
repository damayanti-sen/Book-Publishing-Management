// Application roles and the module access rules that mirror the database's
// row level security. Kept as pure functions so the rules can be tested.

export const APP_ROLES = ["admin", "editor", "author", "production"] as const;
export type AppRole = (typeof APP_ROLES)[number];

export type ModuleKey =
  | "users"
  | "manuscripts"
  | "reviews"
  | "contracts"
  | "production"
  | "catalog"
  | "reports";

export interface ModuleDefinition {
  key: ModuleKey;
  title: string;
  shortTitle: string;
  path: string;
  roles: readonly AppRole[];
}

export const MODULES: readonly ModuleDefinition[] = [
  {
    key: "users",
    title: "User and Account Management",
    shortTitle: "Users and Accounts",
    path: "/users",
    roles: ["admin"],
  },
  {
    key: "manuscripts",
    title: "Manuscript Submission and Management",
    shortTitle: "Manuscripts",
    path: "/manuscripts",
    roles: ["admin", "editor", "author"],
  },
  {
    key: "reviews",
    title: "Editing and Review Management",
    shortTitle: "Editing and Review",
    path: "/reviews",
    roles: ["admin", "editor", "author"],
  },
  {
    key: "contracts",
    title: "Contracts and Royalties",
    shortTitle: "Contracts and Royalties",
    path: "/contracts",
    roles: ["admin", "editor", "author"],
  },
  {
    key: "production",
    title: "Production and Distribution",
    shortTitle: "Production and Distribution",
    path: "/production",
    roles: ["admin", "editor", "production"],
  },
  {
    key: "catalog",
    title: "Book Catalog and Inventory",
    shortTitle: "Book Catalog and Inventory",
    path: "/catalog",
    roles: ["admin", "editor", "author", "production"],
  },
  {
    key: "reports",
    title: "Reports",
    shortTitle: "Reports",
    path: "/reports",
    roles: ["admin", "editor", "production"],
  },
];

function holdsAny(roles: readonly AppRole[], wanted: readonly AppRole[]) {
  return wanted.some((role) => roles.includes(role));
}

export function isAdmin(roles: readonly AppRole[]) {
  return roles.includes("admin");
}

export function canReview(roles: readonly AppRole[]) {
  return holdsAny(roles, ["admin", "editor"]);
}

export function canManageRoles(roles: readonly AppRole[]) {
  return isAdmin(roles);
}

export function canManageBooks(roles: readonly AppRole[]) {
  return holdsAny(roles, ["admin", "editor", "production"]);
}

export function canSeeContracts(roles: readonly AppRole[]) {
  return holdsAny(roles, ["admin", "editor", "author"]);
}

export function canSeeSales(roles: readonly AppRole[]) {
  return holdsAny(roles, ["admin", "editor", "production"]);
}

export function visibleModules(roles: readonly AppRole[]) {
  return MODULES.filter((module) => holdsAny(roles, module.roles));
}

export function roleLabel(role: AppRole) {
  switch (role) {
    case "admin":
      return "Admin";
    case "editor":
      return "Editor";
    case "author":
      return "Author";
    case "production":
      return "Production";
  }
}
