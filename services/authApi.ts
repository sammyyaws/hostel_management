import type { AuthUser, StudentProfile } from "@/types/api";
import type { Session } from "@/features/auth/authSlice";
import { baseApi } from "./baseApi";

export type RegisterRequest = {
  full_name: string;
  student_id: string;
  gender: string;
  email: string;
  phone: string;
  password: string;
};

export const authApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    register: build.mutation<AuthUser, RegisterRequest>({
      query: (body) => ({ url: "auth/register/", method: "POST", body }),
    }),
    login: build.mutation<Session, { login: string; password: string }>({
      query: (body) => ({ url: "auth/login/", method: "POST", body }),
    }),
    requestPasswordReset: build.mutation<{ detail: string }, { email: string }>({
      query: (body) => ({ url: "auth/password-reset/", method: "POST", body }),
    }),
    confirmPasswordReset: build.mutation<
      { detail: string },
      { uid: string; token: string; password: string }
    >({
      query: (body) => ({
        url: "auth/password-reset/confirm/",
        method: "POST",
        body,
      }),
    }),
    getProfile: build.query<StudentProfile, void>({
      query: () => "auth/student/profile/",
      providesTags: ["Profile"],
    }),
    updateProfile: build.mutation<StudentProfile, Partial<StudentProfile>>({
      query: (body) => ({ url: "auth/student/profile/", method: "PATCH", body }),
      invalidatesTags: ["Profile"],
    }),
  }),
});

export const {
  useRegisterMutation,
  useLoginMutation,
  useRequestPasswordResetMutation,
  useConfirmPasswordResetMutation,
  useGetProfileQuery,
  useUpdateProfileMutation,
} = authApi;
