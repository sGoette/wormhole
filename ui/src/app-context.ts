// What every part of the page needs: poll the state again after a change, and the message
// line at the top (errors from an action).
import { createContext, useContext } from "react";

export interface AppActions {
  /** Poll /api/state now, e.g. after switching a speaker. */
  refresh: () => void;
  /** Show a message at the top; an empty text hides it. */
  flash: (text: string, isErr?: boolean) => void;
}

export const AppContext = createContext<AppActions>({ refresh: () => {}, flash: () => {} });

export const useApp = () => useContext(AppContext);
