import { createContext, useContext } from 'react';

/** What any part of the page can ask for; null where the board stands alone (a test, an embed). */
export interface FlowActions {
  openDetail: (symbol: string) => void;
  /** The name's order flow: footprint, book and tape. */
  openDesk: (symbol: string) => void;
}
export const FlowActionsContext = createContext<FlowActions | null>(null);
export const useFlowActions = () => useContext(FlowActionsContext);
