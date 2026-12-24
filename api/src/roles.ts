// new -> contract.prisma ke Role enum jaisi list; typo par TypeScript error dega
export type Role =
    | "ADMIN"
    | "OUTLET_MANAGER"
    | "CASHIER"
    | "CAPTAIN"
    | "KITCHEN_STATION"
    | "HEAD_CHEF"
    | "VIEWER";

// these entities can see all the outlets.
export const ALL_OUTLET_ROLES: readonly Role[] = ["ADMIN", "HEAD_CHEF", "VIEWER"];