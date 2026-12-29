import type { Dashboard, Report, ReportType, Staff, StaffPosition } from "@/types/api";
import { baseApi } from "./baseApi";

export const adminApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getDashboard: build.query<Dashboard, void>({
      query: () => "dashboard/",
      providesTags: ["Occupancy", "Complaint", "Announcement", "Staff"],
    }),

    getStaff: build.query<Staff[], void>({
      query: () => "staff/",
      providesTags: ["Staff"],
    }),
    getStaffMember: build.query<Staff, number>({
      query: (id) => `staff/${id}/`,
      providesTags: ["Staff"],
    }),
    createStaff: build.mutation<
      Staff,
      { full_name: string; email: string; phone: string; position: StaffPosition }
    >({
      query: (body) => ({ url: "staff/", method: "POST", body }),
      invalidatesTags: ["Staff"],
    }),
    updateStaff: build.mutation<
      Staff,
      { id: number } & Partial<
        Pick<Staff, "full_name" | "email" | "phone" | "position" | "status">
      >
    >({
      query: ({ id, ...body }) => ({ url: `staff/${id}/`, method: "PATCH", body }),
      invalidatesTags: ["Staff"],
    }),

    getReports: build.query<Report[], void>({
      query: () => "reports/",
      providesTags: ["Report"],
    }),
    getReport: build.query<Report, number>({
      query: (id) => `reports/${id}/`,
      providesTags: ["Report"],
    }),
    createReport: build.mutation<
      Report,
      {
        title: string;
        report_type: ReportType;
        start_date?: string;
        end_date?: string;
      }
    >({
      query: (body) => ({ url: "reports/", method: "POST", body }),
      invalidatesTags: ["Report"],
    }),
  }),
});

export const {
  useGetDashboardQuery,
  useGetStaffQuery,
  useGetStaffMemberQuery,
  useCreateStaffMutation,
  useUpdateStaffMutation,
  useGetReportsQuery,
  useGetReportQuery,
  useCreateReportMutation,
} = adminApi;
