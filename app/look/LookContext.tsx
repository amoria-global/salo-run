'use client';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

const Look = createContext(false);
/** Whether this visit has the look of the website. Known on the server, so nothing changes its shape after it is shown. */
export const useLook = () => useContext(Look);
export const LookProvider = ({ on, children }: { on: boolean; children: ReactNode }) => <Look.Provider value={on}>{children}</Look.Provider>;

/** For pages that were written for the browser only: they come a moment after the frame, never instead of it. */
export function Later({ children, meanwhile = null }: { children: ReactNode; meanwhile?: ReactNode }) {
  const [here, setHere] = useState(false);
  useEffect(() => { setHere(true); }, []);
  return <>{here ? children : meanwhile}</>;
}
