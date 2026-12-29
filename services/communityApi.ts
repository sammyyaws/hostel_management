import type {
  Announcement,
  AnnouncementInput,
  Complaint,
  ComplaintStats,
  Notification,
} from "@/types/api";
import { baseApi } from "./baseApi";

export const communityApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    /* Complaints */
    getComplaints: build.query<Complaint[], void>({
      query: () => "complaints/",
      providesTags: ["Complaint"],
    }),
    getComplaint: build.query<Complaint, number>({
      query: (id) => `complaints/${id}/`,
      providesTags: ["Complaint"],
    }),
    getComplaintStats: build.query<ComplaintStats, void>({
      query: () => "complaints/stats/",
      providesTags: ["Complaint"],
    }),
    createComplaint: build.mutation<
      Complaint,
      Pick<Complaint, "title" | "category" | "description" | "priority">
    >({
      query: (body) => ({ url: "complaints/", method: "POST", body }),
      invalidatesTags: ["Complaint"],
    }),
    updateComplaint: build.mutation<
      Complaint,
      { id: number; status?: Complaint["status"]; priority?: Complaint["priority"] }
    >({
      query: ({ id, ...body }) => ({
        url: `complaints/${id}/`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["Complaint"],
    }),

    /* Announcements */
    getAnnouncements: build.query<Announcement[], void>({
      query: () => "announcements/",
      providesTags: ["Announcement"],
    }),
    getAnnouncement: build.query<Announcement, number>({
      query: (id) => `announcements/${id}/`,
      providesTags: ["Announcement"],
    }),
    getAnnouncementFeed: build.query<Announcement[], void>({
      query: () => "announcements/feed/",
      providesTags: ["Announcement"],
    }),
    createAnnouncement: build.mutation<Announcement, AnnouncementInput>({
      query: (body) => ({ url: "announcements/", method: "POST", body }),
      invalidatesTags: ["Announcement"],
    }),
    publishAnnouncement: build.mutation<Announcement, number>({
      query: (id) => ({ url: `announcements/${id}/publish/`, method: "POST" }),
      invalidatesTags: ["Announcement"],
    }),
    deleteAnnouncement: build.mutation<void, number>({
      query: (id) => ({ url: `announcements/${id}/`, method: "DELETE" }),
      invalidatesTags: (_result, error) => (error ? [] : ["Announcement"]),
    }),
    readAnnouncement: build.mutation<unknown, number>({
      query: (id) => ({ url: `announcements/${id}/read/`, method: "POST" }),
      invalidatesTags: ["Announcement"],
    }),

    /* Notifications */
    getNotifications: build.query<Notification[], void>({
      query: () => "notifications/",
      providesTags: ["Notification"],
    }),
    readAllNotifications: build.mutation<unknown, void>({
      query: () => ({ url: "notifications/read-all/", method: "POST" }),
      invalidatesTags: ["Notification"],
    }),
  }),
});

export const {
  useGetComplaintsQuery,
  useGetComplaintQuery,
  useGetComplaintStatsQuery,
  useCreateComplaintMutation,
  useUpdateComplaintMutation,
  useGetAnnouncementsQuery,
  useGetAnnouncementQuery,
  useGetAnnouncementFeedQuery,
  useCreateAnnouncementMutation,
  usePublishAnnouncementMutation,
  useDeleteAnnouncementMutation,
  useReadAnnouncementMutation,
  useGetNotificationsQuery,
  useReadAllNotificationsMutation,
} = communityApi;
