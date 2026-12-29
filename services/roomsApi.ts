import type { Room, RoomInput } from "@/types/api";
import { baseApi } from "./baseApi";

export const roomsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getRooms: build.query<Room[], void>({
      query: () => "rooms/",
      providesTags: ["Occupancy"],
    }),
    getRoom: build.query<Room, number>({
      query: (id) => `rooms/${id}/`,
      providesTags: ["Occupancy"],
    }),
    createRoom: build.mutation<Room, RoomInput>({
      query: (body) => ({ url: "rooms/", method: "POST", body }),
      invalidatesTags: ["Occupancy"],
    }),
    updateRoom: build.mutation<Room, { id: number; body: RoomInput }>({
      query: ({ id, body }) => ({ url: `rooms/${id}/`, method: "PATCH", body }),
      invalidatesTags: ["Occupancy"],
    }),
    deleteRoom: build.mutation<void, number>({
      query: (id) => ({ url: `rooms/${id}/`, method: "DELETE" }),
      invalidatesTags: ["Occupancy"],
    }),
    setBedStatus: build.mutation<
      unknown,
      { id: number; status: "AVAILABLE" | "MAINTENANCE" }
    >({
      query: ({ id, status }) => ({
        url: `beds/${id}/`,
        method: "PATCH",
        body: { status },
      }),
      invalidatesTags: ["Occupancy"],
    }),
    uploadFile: build.mutation<{ url: string }, File>({
      query: (file) => {
        const body = new FormData();
        body.append("file", file);
        return { url: "uploads/", method: "POST", body };
      },
    }),
  }),
});

export const {
  useGetRoomsQuery,
  useGetRoomQuery,
  useCreateRoomMutation,
  useUpdateRoomMutation,
  useDeleteRoomMutation,
  useSetBedStatusMutation,
  useUploadFileMutation,
} = roomsApi;
