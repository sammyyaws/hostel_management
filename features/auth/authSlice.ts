import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { AuthUser, Role } from "@/types/api";

export type Session = { access: string; refresh: string; user: AuthUser };

type AuthState = {
  session: Session | null;
  /** False until the saved session has been read in the browser. */
  ready: boolean;
};

const initialState: AuthState = { session: null, ready: false };

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    sessionRestored(state, action: PayloadAction<Session | null>) {
      state.session = action.payload;
      state.ready = true;
    },
    signedIn(state, action: PayloadAction<Session>) {
      state.session = action.payload;
      state.ready = true;
    },
    accessRefreshed(state, action: PayloadAction<string>) {
      if (state.session) state.session.access = action.payload;
    },
    signedOut(state) {
      state.session = null;
    },
  },
});

export const { sessionRestored, signedIn, accessRefreshed, signedOut } =
  authSlice.actions;
export default authSlice.reducer;

const homes: Record<Role, string> = {
  ADMIN: "/admin",
  PORTER: "/porter",
  STUDENT: "/students",
  STAFF: "/",
};

export const homeFor = (role: Role) => homes[role] ?? "/";

/** Only follow links inside this site after signing in. */
export const safeNext = (next: string | null) =>
  next && /^\/(?![/\\])/.test(next) ? next : null;
