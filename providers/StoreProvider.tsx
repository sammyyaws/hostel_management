"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Provider } from "react-redux";
import { setupListeners } from "@reduxjs/toolkit/query";
import { sessionRestored } from "@/features/auth/authSlice";
import { loadSession, saveSession } from "@/lib/session";
import { makeStore } from "@/lib/store";

export default function StoreProvider({ children }: { children: ReactNode }) {
  const [store] = useState(makeStore);

  useEffect(() => {
    store.dispatch(sessionRestored(loadSession()));

    let previous = store.getState().auth.session;
    const stopSaving = store.subscribe(() => {
      const { session } = store.getState().auth;
      if (session !== previous) {
        previous = session;
        saveSession(session);
      }
    });
    const stopListening = setupListeners(store.dispatch);

    return () => {
      stopSaving();
      stopListening();
    };
  }, [store]);

  return <Provider store={store}>{children}</Provider>;
}
