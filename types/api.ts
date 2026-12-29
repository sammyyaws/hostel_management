/** Shapes returned by the Django API. */

export type Role = "ADMIN" | "PORTER" | "STUDENT" | "STAFF";
export type Gender = "MALE" | "FEMALE";

export type AuthUser = {
  id: number;
  email: string;
  role: Role;
  status: string;
  full_name: string;
};

export type StudentProfile = {
  full_name: string;
  student_id: string;
  email: string;
  phone: string | null;
  gender: Gender | null;
  program: string | null;
  year_of_study: number | null;
  emergency_contact: string | null;
  is_profile_complete: boolean;
};

export type StudentLookup = {
  id: number;
  full_name: string;
  student_id: string;
  email: string;
  gender: Gender | null;
  has_active_booking: boolean;
};

export type BedAvailability = "Available" | "Reserved" | "Occupied" | "Maintenance";

export type Bed = {
  id: number;
  room: number;
  room_code: string;
  bed_label: string;
  status: string;
  availability: BedAvailability;
  /** Only sent to admins and porters. */
  resident: {
    allocation_id: number;
    resident_id: number;
    full_name: string;
    student_id: string;
  } | null;
};

export type Room = {
  id: number;
  room_code: string;
  block: string | null;
  floor: string | null;
  gender: Gender | "UNASSIGNED";
  room_type_name: string;
  price: string;
  capacity: number;
  status: string;
  status_display: "Available" | "Full" | "Maintenance";
  occupied: number;
  reserved: number;
  available: number;
  published: boolean;
  beds: Bed[];
  bedroom_photos: string[];
  kitchen_photos: string[];
  washroom_photos: string[];
  room_video: string | null;
  cover_photo: string | null;
};

export type RoomInput = Partial<
  Pick<
    Room,
    | "room_code"
    | "block"
    | "floor"
    | "gender"
    | "room_type_name"
    | "capacity"
    | "published"
    | "status"
    | "bedroom_photos"
    | "kitchen_photos"
    | "washroom_photos"
    | "room_video"
  >
> & { price?: number };

export type PaymentSummary = {
  total_amount: string;
  amount_paid: string;
  balance: string;
  status: string;
};

export type PaymentMethod = "MOBILE_MONEY" | "BANK_TRANSFER" | "CASH" | "OTHER";

export type Booking = {
  id: number;
  student: number;
  student_name: string;
  student_number: string;
  room: number;
  room_code: string;
  block: string | null;
  floor: string | null;
  room_type: string;
  bed: number;
  bed_label: string;
  price: string;
  status:
    | "PENDING_PAYMENT"
    | "PAYMENT_PROOF_SUBMITTED"
    | "CONFIRMED"
    | "REJECTED"
    | "EXPIRED"
    | "CANCELLED"
    | "COMPLETED";
  status_display: string;
  expires_at: string | null;
  payment_proofs: {
    id: number;
    file_url: string;
    status_display: string;
    review_notes: string | null;
    created_at: string;
  }[];
  payment_summary: PaymentSummary;
  created_at: string;
};

export type Payment = {
  id: number;
  booking: number;
  booking_status: Booking["status"];
  booking_price: string;
  student_name: string;
  student_number: string;
  room_code: string;
  bed_label: string;
  amount: string;
  payment_method: PaymentMethod;
  payment_method_display: string;
  reference_code: string | null;
  paid_at: string | null;
  status: "PENDING" | "VERIFIED" | "REJECTED";
  status_display: string;
  receipt_url: string | null;
  verified_by_email: string | null;
  created_at: string;
};

export type PaymentStats = {
  verified_amount: string;
  pending_amount: string;
  verified_count: number;
  pending_count: number;
  rejected_count: number;
};

export type Allocation = {
  id: number;
  booking: number;
  student_name: string;
  student_number: string;
  student_phone: string | null;
  room: number;
  room_code: string;
  block: string | null;
  floor: string | null;
  bed: number;
  bed_label: string;
  status: "ACTIVE" | "RELEASED" | "CANCELLED";
  status_display: string;
  allocation_date: string;
  check_in_date: string | null;
  allocated_by_email: string | null;
  notes: string | null;
};

export type Resident = {
  id: number;
  full_name: string;
  student_number: string;
  email: string;
  phone: string | null;
  gender: Gender | null;
  program: string | null;
  emergency_contact: string | null;
  check_in_date: string | null;
  check_out_date: string | null;
  status: "PENDING" | "ACTIVE" | "CHECKED_OUT" | "SUSPENDED";
  status_display: string;
  allocation: {
    id: number;
    room_code: string;
    block: string | null;
    floor: string | null;
    bed_label: string;
  } | null;
  payment: (PaymentSummary & { label: "Paid" | "Outstanding" }) | null;
};

export type ResidentStats = {
  total: number;
  active: number;
  checked_out: number;
  suspended: number;
  outstanding_payments: number;
};

export type Priority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

export type Complaint = {
  id: number;
  resident_name: string;
  student_number: string;
  room_code: string | null;
  category: string;
  title: string;
  description: string;
  priority: Priority;
  priority_display: string;
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED";
  status_display: string;
  created_at: string;
  resolved_at: string | null;
};

export type ComplaintStats = {
  total: number;
  open: number;
  in_progress: number;
  resolved: number;
  closed: number;
};

export type Audience = "ALL" | "RESIDENTS" | "STAFF" | "PORTERS" | "ADMIN";

export type Announcement = {
  id: number;
  title: string;
  message: string;
  audience: Audience;
  audience_display: string;
  block: string | null;
  status: "Draft" | "Scheduled" | "Published" | "Expired";
  published_at: string | null;
  expires_at: string | null;
  created_by_email: string;
  read_count: number;
  is_read: boolean;
  created_at: string;
};

export type AnnouncementInput = {
  title: string;
  message: string;
  audience: Audience;
  block?: string | null;
  published_at?: string | null;
  publish_now?: boolean;
};

export type Notification = {
  id: number;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
};

export type StaffPosition = "MANAGER" | "PORTER" | "CLEANER" | "OTHER";

export type Staff = {
  id: number;
  full_name: string;
  email: string;
  phone: string | null;
  position: StaffPosition;
  position_display: string;
  role: Role;
  status: "ACTIVE" | "INACTIVE" | "SUSPENDED";
  status_display: string;
  last_login: string | null;
  created_at: string;
  /** Returned once, when the account is created without a password. */
  temporary_password?: string;
};

export type ReportType = "OCCUPANCY" | "FINANCIAL" | "RESIDENTS" | "COMPLAINTS";

export type Report = {
  id: number;
  title: string;
  report_type: ReportType;
  period: string;
  data?: Record<string, unknown>;
  created_by_email: string | null;
  generated_at: string;
};

export type Dashboard = {
  occupancy: {
    total_rooms: number;
    total_beds: number;
    occupied_beds: number;
    reserved_beds: number;
    available_beds: number;
    maintenance_beds: number;
    occupancy_rate: number;
    by_block: {
      block: string;
      total_beds: number;
      occupied: number;
      reserved: number;
      available: number;
      maintenance: number;
    }[];
  };
  finance: {
    verified_amount: string;
    pending_amount: string;
    pending_count: number;
    expected_from_current_residents: string;
    outstanding_from_current_residents: string;
  };
  residents: { active: number };
  open_complaints: number;
  recent_activity: {
    id: number;
    actor_email: string | null;
    action: string;
    details: string | null;
    created_at: string;
  }[];
};

export type StudentDashboard = {
  profile: { full_name: string; student_id: string; email: string };
  booking: Booking | null;
  accommodation: {
    room_code: string;
    block: string | null;
    floor: string | null;
    bed_label: string;
    status_display: "Active" | "Pending";
    allocation_date?: string;
    check_in_date?: string | null;
  } | null;
  payment: PaymentSummary | null;
  announcements: Pick<Announcement, "id" | "title" | "message" | "published_at">[];
  unread_notifications: number;
};
