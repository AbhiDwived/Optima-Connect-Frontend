"use client";
import React from "react";
import { Provider } from "react-redux";
import { store } from "@/app/lib/redux/store";
import AuthSessionBootstrap from './AuthSessionBootstrap';
import HeartbeatTracker from './HeartbeatTracker';

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <Provider store={store}>
      <AuthSessionBootstrap />
      <HeartbeatTracker />
      {children}
    </Provider>
  );
}
