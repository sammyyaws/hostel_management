import type {
  Allocation,
  Booking,
  Payment,
  PaymentMethod,
  PaymentStats,
  Resident,
  ResidentStats,
  StudentDashboard,
  StudentLookup,
} from "@/types/api";
import { baseApi } from "./baseApi";

type Review = { id: number; notes?: string };

export const bookingsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    /* Booking */
    checkEligibility: build.mutation<
      { exists: boolean; eligible: boolean; message: string },
      { email: string; gender: string; room_id: number; bed_id: number }
    >({
      query: (body) => ({
        url: "bookings/check-eligibility/",
        method: "POST",
        body,
      }),
    }),
    getBookings: build.query<Booking[], void>({
      query: () => "bookings/",
      providesTags: ["Occupancy"],
    }),
    createBooking: build.mutation<Booking, number>({
      query: (bed_id) => ({ url: "bookings/", method: "POST", body: { bed_id } }),
      invalidatesTags: ["Occupancy", "Notification"],
    }),
    submitPaymentProof: build.mutation<
      Booking,
      {
        id: number;
        file_url: string;
        amount: number;
        payment_method: PaymentMethod;
        reference_code: string;
      }
    >({
      query: ({ id, ...body }) => ({
        url: `bookings/${id}/payment-proof/`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["Occupancy"],
    }),
    cancelBooking: build.mutation<Booking, number>({
      query: (id) => ({ url: `bookings/${id}/cancel/`, method: "POST" }),
      invalidatesTags: ["Occupancy"],
    }),
    confirmBooking: build.mutation<Booking, Review>({
      query: ({ id, notes }) => ({
        url: `bookings/${id}/confirm/`,
        method: "POST",
        body: { notes },
      }),
      invalidatesTags: ["Occupancy"],
    }),
    getStudentDashboard: build.query<StudentDashboard, void>({
      query: () => "student/dashboard/",
      providesTags: ["Occupancy", "Announcement"],
    }),

    /* Payments */
    getPayments: build.query<Payment[], void>({
      query: () => "payments/",
      providesTags: ["Occupancy"],
    }),
    getPayment: build.query<Payment, number>({
      query: (id) => `payments/${id}/`,
      providesTags: ["Occupancy"],
    }),
    getPaymentStats: build.query<PaymentStats, void>({
      query: () => "payments/stats/",
      providesTags: ["Occupancy"],
    }),
    recordPayment: build.mutation<
      Payment,
      {
        booking: number;
        amount: number;
        payment_method: PaymentMethod;
        reference_code: string;
      }
    >({
      query: (body) => ({ url: "payments/", method: "POST", body }),
      invalidatesTags: ["Occupancy"],
    }),
    verifyPayment: build.mutation<Payment, Review>({
      query: ({ id, notes }) => ({
        url: `payments/${id}/verify/`,
        method: "POST",
        body: { notes },
      }),
      invalidatesTags: ["Occupancy"],
    }),
    rejectPayment: build.mutation<Payment, Review>({
      query: ({ id, notes }) => ({
        url: `payments/${id}/reject/`,
        method: "POST",
        body: { notes },
      }),
      invalidatesTags: ["Occupancy"],
    }),

    /* Allocations */
    getAllocations: build.query<Allocation[], void>({
      query: () => "allocations/",
      providesTags: ["Occupancy"],
    }),
    getAllocation: build.query<Allocation, number>({
      query: (id) => `allocations/${id}/`,
      providesTags: ["Occupancy"],
    }),
    createAllocation: build.mutation<
      Allocation,
      { student: number; bed: number; start_date: string; notes: string }
    >({
      query: (body) => ({ url: "allocations/", method: "POST", body }),
      invalidatesTags: ["Occupancy"],
    }),
    reallocate: build.mutation<
      Allocation,
      { id: number; bed: number; effective_date: string; notes: string }
    >({
      query: ({ id, ...body }) => ({
        url: `allocations/${id}/reallocate/`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["Occupancy"],
    }),
    releaseAllocation: build.mutation<
      Allocation,
      { id: number; check_out_date: string; notes: string }
    >({
      query: ({ id, ...body }) => ({
        url: `allocations/${id}/release/`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["Occupancy"],
    }),
    findStudents: build.query<StudentLookup[], string>({
      query: (search) => ({ url: "students/", params: { search } }),
      providesTags: ["Occupancy"],
    }),

    /* Residents */
    getResidents: build.query<Resident[], void>({
      query: () => "residents/",
      providesTags: ["Occupancy"],
    }),
    getResident: build.query<Resident, number>({
      query: (id) => `residents/${id}/`,
      providesTags: ["Occupancy"],
    }),
    getResidentStats: build.query<ResidentStats, void>({
      query: () => "residents/stats/",
      providesTags: ["Occupancy"],
    }),
    setResidentStatus: build.mutation<
      Resident,
      { id: number; status: "ACTIVE" | "SUSPENDED" }
    >({
      query: ({ id, status }) => ({
        url: `residents/${id}/`,
        method: "PATCH",
        body: { status },
      }),
      invalidatesTags: ["Occupancy"],
    }),
  }),
});

export const {
  useCheckEligibilityMutation,
  useGetBookingsQuery,
  useCreateBookingMutation,
  useSubmitPaymentProofMutation,
  useCancelBookingMutation,
  useConfirmBookingMutation,
  useGetStudentDashboardQuery,
  useGetPaymentsQuery,
  useGetPaymentQuery,
  useGetPaymentStatsQuery,
  useRecordPaymentMutation,
  useVerifyPaymentMutation,
  useRejectPaymentMutation,
  useGetAllocationsQuery,
  useGetAllocationQuery,
  useCreateAllocationMutation,
  useReallocateMutation,
  useReleaseAllocationMutation,
  useFindStudentsQuery,
  useGetResidentsQuery,
  useGetResidentQuery,
  useGetResidentStatsQuery,
  useSetResidentStatusMutation,
} = bookingsApi;
