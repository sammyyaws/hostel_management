import {
  useDispatch,
  useSelector,
  type TypedUseSelectorHook,
} from "react-redux";

import type { AppDispatch, RootState } from "./store";

export const useAppDispatch: () => AppDispatch = useDispatch;

export const useAppSelector: TypedUseSelectorHook<RootState> =
  useSelector;

/** The signed-in user, or null. */
export const useUser = () =>
  useAppSelector((state) => state.auth.session?.user ?? null);
