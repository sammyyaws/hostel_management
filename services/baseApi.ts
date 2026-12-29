import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from "@reduxjs/toolkit/query/react";
import {
  accessRefreshed,
  signedOut,
  type Session,
} from "@/features/auth/authSlice";

const baseUrl = `${(
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api"
).replace(/\/+$/, "")}/`;

const sessionOf = (state: unknown) =>
  (state as { auth: { session: Session | null } }).auth.session;

const rawQuery = fetchBaseQuery({
  baseUrl,
  prepareHeaders: (headers, { getState }) => {
    const access = sessionOf(getState())?.access;
    if (access) headers.set("Authorization", `Bearer ${access}`);
    return headers;
  },
});

let refreshing: Promise<void> | null = null;

/** Retries once with a fresh token when the short-lived one has expired. */
const queryWithRefresh: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extra) => {
  const result = await rawQuery(args, api, extra);
  const session = sessionOf(api.getState());
  if (result.error?.status !== 401 || !session) return result;

  refreshing ??= (async () => {
    const response = await rawQuery(
      {
        url: "auth/token/refresh/",
        method: "POST",
        body: { refresh: session.refresh },
      },
      api,
      extra
    );
    const access = (response.data as { access?: string } | undefined)?.access;
    if (access) api.dispatch(accessRefreshed(access));
    else if (response.error?.status === 401) api.dispatch(signedOut());
  })().finally(() => {
    refreshing = null;
  });
  await refreshing;

  // Signed out by now? Public pages still load without a token.
  return rawQuery(args, api, extra);
};

export const baseApi = createApi({
  reducerPath: "api",
  baseQuery: queryWithRefresh,
  refetchOnReconnect: true,
  tagTypes: [
    /** Rooms, beds, bookings, payments, allocations and residents change together. */
    "Occupancy",
    "Complaint",
    "Announcement",
    "Notification",
    "Staff",
    "Report",
    "Profile",
  ],
  endpoints: () => ({}),
});
