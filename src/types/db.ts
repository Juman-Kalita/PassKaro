// Hand-rolled minimal database types — keeps the rest of the codebase typed
// without generating from Supabase. Run `supabase gen types typescript` later
// if you want full coverage.

export type AppRole = "owner" | "renter" | "commuter" | "admin";
export type KycStatus = "not_submitted" | "pending" | "approved" | "rejected";
export type AccountStatus = "active" | "restricted" | "suspended";
export type CommuterTier = "tier1" | "tier2" | "tier3";
export type ItemStatus =
  | "available"
  | "booked"
  | "in_transit"
  | "rented"
  | "returning"
  | "unavailable"
  | "suspended";
export type ItemCondition = "new" | "like_new" | "good" | "fair";
export type BookingStatus =
  | "pending_owner_approval"
  | "owner_accepted"
  | "searching_commuter"
  | "commuter_assigned"
  | "pickup_pending"
  | "picked_up"
  | "delivery_pending"
  | "delivered"
  | "rental_active"
  | "return_requested"
  | "return_pickup_pending"
  | "returning"
  | "returned"
  | "completed"
  | "cancelled"
  | "disputed";
export type PaymentStatus = "pending" | "paid" | "refunded" | "failed";
export type PaymentType =
  | "rent"
  | "deposit"
  | "platform_fee"
  | "service_fee"
  | "delivery_fee"
  | "damage_waiver"
  | "refund"
  | "commuter_payout"
  | "owner_payout";
export type WalletTxnType = "credit" | "debit" | "hold" | "release" | "payout";
export type OtpType = "pickup" | "delivery" | "return_pickup" | "return_delivery";
export type OtpStatus = "issued" | "verified" | "expired" | "failed";
export type DisputeStatus = "open" | "investigating" | "resolved" | "rejected";

export interface UserRow {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  profile_image: string | null;
  primary_role: AppRole;
  is_admin: boolean;
  kyc_status: KycStatus;
  trust_score: number;
  commuter_tier: CommuterTier;
  account_status: AccountStatus;
  total_rentals: number;
  total_listings: number;
  total_deliveries: number;
  created_at: string;
  updated_at: string;
}

export interface CategoryRow {
  id: string;
  name: string;
  icon: string | null;
  description: string | null;
  created_at: string;
}

export interface ItemRow {
  id: string;
  owner_id: string;
  title: string;
  description: string | null;
  category_id: string | null;
  images: string[];
  hourly_price: number;
  daily_price: number;
  deposit_amount: number;
  item_value: number;
  condition: ItemCondition;
  availability_from: string | null;
  availability_to: string | null;
  location_lat: number | null;
  location_lng: number | null;
  address: string | null;
  status: ItemStatus;
  rating: number;
  total_bookings: number;
  is_paused: boolean;
  high_value: boolean;
  created_at: string;
  updated_at: string;
}

export interface BookingRow {
  id: string;
  item_id: string;
  owner_id: string;
  renter_id: string;
  commuter_id: string | null;
  start_time: string;
  end_time: string;
  rental_price: number;
  platform_fee: number;
  service_fee: number;
  delivery_fee: number;
  commuter_fee: number;
  logistics_margin: number;
  deposit_amount: number;
  damage_waiver_fee: number;
  total_amount: number;
  status: BookingStatus;
  payment_status: PaymentStatus;
  pickup_otp: string | null;
  delivery_otp: string | null;
  return_pickup_otp: string | null;
  return_delivery_otp: string | null;
  pickup_otp_expires_at: string | null;
  delivery_otp_expires_at: string | null;
  return_pickup_otp_expires_at: string | null;
  return_delivery_otp_expires_at: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface NotificationRow {
  id: string;
  user_id: string;
  title: string;
  message: string | null;
  type: string | null;
  data: Record<string, unknown> | null;
  read_status: boolean;
  created_at: string;
}

export interface WalletTxnRow {
  id: string;
  user_id: string;
  booking_id: string | null;
  type: WalletTxnType;
  amount: number;
  status: string;
  description: string | null;
  created_at: string;
}

export interface PaymentRow {
  id: string;
  booking_id: string | null;
  user_id: string;
  amount: number;
  payment_type: PaymentType;
  status: PaymentStatus;
  provider: string | null;
  transaction_id: string | null;
  created_at: string;
}

export interface CommuterRouteRow {
  id: string;
  commuter_id: string;
  start_lat: number | null;
  start_lng: number | null;
  end_lat: number | null;
  end_lng: number | null;
  start_address: string | null;
  end_address: string | null;
  usual_start_time: string | null;
  usual_end_time: string | null;
  available_days: string[];
  max_detour_km: number;
  transport_type: string;
  is_active: boolean;
  created_at: string;
}

export interface DisputeRow {
  id: string;
  booking_id: string | null;
  raised_by: string;
  against_user_id: string | null;
  reason: string;
  description: string | null;
  images: string[];
  status: DisputeStatus;
  admin_notes: string | null;
  resolution: string | null;
  created_at: string;
  updated_at: string;
}

export interface KycRow {
  id: string;
  user_id: string;
  document_type: string;
  document_number: string | null;
  document_image: string | null;
  bank_or_upi: string | null;
  status: KycStatus;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface CommuterLocationRow {
  commuter_id: string;
  lat: number;
  lng: number;
  heading: number | null;
  speed: number | null;
  active_booking_id: string | null;
  is_sharing: boolean;
  updated_at: string;
}

export interface PlatformSettings {
  id: number;
  owner_commission_pct: number;
  renter_service_pct: number;
  delivery_base_fee: number;
  delivery_per_km: number;
  logistics_margin_pct: number;
  damage_waiver_pct: number;
  high_value_threshold: number;
}

// Generic Database type so `createClient<Database>` is happy.
export type Database = {
  public: {
    Tables: {
      users: { Row: UserRow; Insert: Partial<UserRow> & { id: string }; Update: Partial<UserRow> };
      categories: { Row: CategoryRow; Insert: Partial<CategoryRow>; Update: Partial<CategoryRow> };
      items: { Row: ItemRow; Insert: Partial<ItemRow> & { owner_id: string; title: string }; Update: Partial<ItemRow> };
      bookings: { Row: BookingRow; Insert: Partial<BookingRow>; Update: Partial<BookingRow> };
      notifications: { Row: NotificationRow; Insert: Partial<NotificationRow>; Update: Partial<NotificationRow> };
      wallet_transactions: { Row: WalletTxnRow; Insert: Partial<WalletTxnRow>; Update: Partial<WalletTxnRow> };
      payments: { Row: PaymentRow; Insert: Partial<PaymentRow>; Update: Partial<PaymentRow> };
      commuter_routes: { Row: CommuterRouteRow; Insert: Partial<CommuterRouteRow>; Update: Partial<CommuterRouteRow> };
      disputes: { Row: DisputeRow; Insert: Partial<DisputeRow>; Update: Partial<DisputeRow> };
      kyc: { Row: KycRow; Insert: Partial<KycRow>; Update: Partial<KycRow> };
      platform_settings: { Row: PlatformSettings; Insert: Partial<PlatformSettings>; Update: Partial<PlatformSettings> };
      commuter_locations: { Row: CommuterLocationRow; Insert: Partial<CommuterLocationRow> & { commuter_id: string; lat: number; lng: number }; Update: Partial<CommuterLocationRow> };
    };
  };
};
