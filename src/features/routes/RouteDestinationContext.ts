import { createContext } from "react";
import type { RoutePoint } from "./RoutePointSearch";

export const RouteDestinationContext = createContext<((place: RoutePoint, start?: RoutePoint) => void) | null>(null);
