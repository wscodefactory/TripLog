import { createContext } from "react";

export type WalkTrackPoint = {
    lat: number;
    lng: number;
    timestamp: number;  
};

export const WalkingJournalContext = createContext<((track: WalkTrackPoint[]) => void) | null>(null);