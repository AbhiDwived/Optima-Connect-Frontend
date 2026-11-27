"use client";

import {
  createContext,
  useContext,
  ReactNode,
} from "react";
import { useSelector } from "react-redux";
import { RootState } from "@/app/lib/redux/store";

const UserContext = createContext<any>(null);

interface UserProviderProps {
  children: ReactNode;
}

export const UserProvider = ({ children }: UserProviderProps) => {
  const user = useSelector((state: RootState) => state.auth.user);

  return (
    <UserContext.Provider value={user}>
      {children}
    </UserContext.Provider>
  );
};

export const useUser = () => useContext(UserContext);
