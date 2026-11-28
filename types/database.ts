// supabase/migrations ile elle eşlenen tipler. Proje bağlandıktan sonra şununla üretilebilir:
// npx supabase gen types typescript --project-id <id> > types/database.ts
export type AccountType = "worker" | "employer";

export type ProfileRow = {
  id: string;
  email: string;
  name: string;
  phone: string;
  bio: string;
  avatar: string | null;
  // 0008 öncesi veritabanlarında bulunmayabilir.
  headline?: string;
  location?: string;
  worker_pool_visible?: boolean;
  skills: string[];
  role: "worker" | "admin";
  // 0006 öncesi veritabanlarında bulunmayabilir.
  account_type?: AccountType;
  // 0019: YYYY-MM-DD; 0019 öncesi veritabanlarında yok, eski hesaplarda null olabilir.
  birth_date?: string | null;
  verified: boolean;
  balance: number;
  unlocked_badge_ids: number[];
  showcased_badge_ids: number[];
  created_at: string;
};

export type JobRow = {
  id: number;
  title: string;
  company: string;
  location: string;
  pay: string;
  rating: number;
  reviews: number;
  category: string;
  work_type: string;
  distance_km: number;
  hours: string;
  date_label: string;
  difficulty: string;
  description: string;
  owner_id: string | null;
  cover_image_url: string | null;
  gallery_urls: string[];
  is_active: boolean;
  // 0012 öncesi veritabanlarında bulunmayabilir.
  business_id?: number | null;
  // 0015 öncesi veritabanlarında bulunmayabilir.
  starts_at?: string | null;
  ends_at?: string | null;
  capacity?: number;
  latitude?: number | null;
  longitude?: number | null;
  created_at: string;
};

// 0016: hesap silme öncesi özet. İlk beş alan silmeyi engelleyen durumlardır.
export type AccountDeletionStatus = {
  balance: number;
  ready_to_pay: number;
  disputed: number;
  in_progress: number;
  last_admin: boolean;
  blocked: boolean;
  has_business: boolean;
  jobs: number;
  applications: number;
  conversations: number;
  reviews: number;
};

export type AccountDeletionRequestRow = {
  id: number;
  email: string;
  note: string;
  request_day: string;
  status: "pending" | "done" | "rejected";
  created_at: string;
};

// 0018: içerik şikayetleri.
export type ReportTargetType = "job" | "message" | "profile" | "review";
export type ReportReason = "spam" | "fraud" | "harassment" | "inappropriate" | "fake" | "discrimination" | "other";
export type ReportStatus = "pending" | "reviewed" | "actioned" | "dismissed";

export type ContentReportRow = {
  id: number;
  reporter_id: string;
  target_type: ReportTargetType;
  target_id: string;
  reported_user_id: string | null;
  reason: ReportReason;
  details: string;
  content_snapshot: string;
  status: ReportStatus;
  moderator_note: string;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
};

// 0020: kullanıcı engelleme. Kullanıcı yalnızca kendi engellerini görür (blocker_id = auth.uid()).
export type UserBlockRow = {
  blocker_id: string;
  blocked_id: string;
  created_at: string;
};

// my_block_relations(): gizlenecek kişiler; blocked_by_me = false ise karşı taraf seni engellemiştir.
export type BlockRelationRow = {
  user_id: string;
  blocked_by_me: boolean;
};

export type BlockedUserRow = {
  user_id: string;
  name: string;
  avatar: string | null;
  account_type: AccountType | null;
  blocked_at: string;
};

export type SearchHistoryRow = {
  id: number;
  user_id: string;
  query: string;
  query_key: string;
  searched_at: string;
};

export type BusinessRow = {
  id: number;
  owner_id: string;
  name: string;
  business_type: string;
  category: string;
  location: string;
  address: string;
  description: string;
  logo_url: string | null;
  cover_url: string | null;
  gallery_urls: string[];
  // 0015 öncesi veritabanlarında bulunmayabilir.
  latitude?: number | null;
  longitude?: number | null;
  created_at: string;
  updated_at: string;
};

export type ReviewerRole = "worker" | "employer";

export type ReviewRow = {
  id: number;
  assignment_id: number | null;
  reviewer_id: string;
  reviewee_id: string;
  reviewer_role: ReviewerRole;
  rating: number;
  comment: string;
  job_title: string;
  job_company: string;
  created_at: string;
  updated_at: string;
};

export type ReviewListRow = {
  id: number;
  assignment_id: number | null;
  reviewer_id: string;
  reviewer_name: string;
  reviewer_avatar: string | null;
  reviewer_role: ReviewerRole;
  rating: number;
  comment: string;
  job_title: string;
  job_company: string;
  created_at: string;
  updated_at: string;
};

export type ApplicationRow = {
  id: number;
  job_id: number;
  user_id: string;
  status: string;
  created_at: string;
};

export type NotificationRow = {
  id: number;
  target_user_id: string | null;
  type: string;
  title: string;
  body: string;
  created_at: string;
};

export type NotificationReadRow = {
  notification_id: number;
  user_id: string;
  read_at: string;
};

export type SavedJobRow = {
  user_id: string;
  job_id: number;
  created_at: string;
};

export type InvitationStatus = "pending" | "accepted" | "declined";

export type JobInvitationRow = {
  id: number;
  job_id: number;
  employer_id: string;
  worker_id: string;
  message: string;
  status: InvitationStatus;
  created_at: string;
};

export type PublicWorkerRow = {
  id: string;
  name: string;
  avatar: string | null;
  // 0008 öncesi veritabanlarında bulunmayabilir.
  headline?: string;
  location?: string;
  showcased_badge_ids?: number[];
  bio: string;
  skills: string[];
  verified: boolean;
  badge_count: number;
  completed_jobs: number;
  experience: Record<string, number>;
  applied_categories: string[];
  member_since: string;
};

export type IncomingApplicationRow = {
  id: number;
  job_id: number;
  job_title: string;
  job_category: string;
  status: string;
  created_at: string;
  worker_id: string;
  worker_name: string;
  worker_avatar: string | null;
  worker_bio: string;
  worker_skills: string[];
  worker_verified: boolean;
  worker_badge_count: number;
  worker_completed_jobs: number;
  // 0008 öncesi veritabanlarında bulunmayabilir.
  worker_headline?: string;
  worker_location?: string;
  worker_showcased_badge_ids?: number[];
  worker_experience?: Record<string, number>;
  worker_member_since?: string;
};

export type ConversationRow = {
  id: number;
  job_id: number | null;
  worker_id: string;
  employer_id: string;
  created_at: string;
  updated_at: string;
};

export type MessageRow = {
  id: number;
  conversation_id: number;
  sender_id: string;
  body: string;
  read_at: string | null;
  created_at: string;
};

export type ConversationSummaryRow = {
  id: number;
  job_id: number | null;
  job_title: string | null;
  job_company: string | null;
  worker_id: string;
  employer_id: string;
  other_id: string;
  other_name: string;
  other_avatar: string | null;
  last_body: string | null;
  last_sender_id: string | null;
  last_at: string | null;
  unread_count: number;
  updated_at: string;
};

export type PayoutAccountRow = {
  id: number;
  user_id: string;
  iban: string;
  holder_name: string;
  bank_name: string;
  created_at: string;
};

export type WithdrawalRow = {
  id: number;
  user_id: string;
  amount: number;
  iban_last4: string;
  bank_name: string;
  ref: string;
  created_at: string;
};

export type TopWorkerRow = {
  id: string;
  name: string;
  avatar: string | null;
  headline: string;
  showcased_badge_ids: number[];
  avg_rating: number;
  review_count: number;
  completed_jobs: number;
};

export type CheckInResult = {
  ok: boolean;
  verified: boolean;
  error?: string;
  remaining?: number;
  locked_until?: string;
};

export type PayoutStatus = "locked_until_verified" | "ready_to_pay" | "paid" | "disputed";
export type CardBrand = "Visa" | "Mastercard" | "Troy" | "Amex" | "Kart";

export type PaymentCardRow = {
  id: number;
  user_id: string;
  brand: CardBrand;
  last4: string;
  holder_name: string;
  exp_month: number;
  exp_year: number;
  created_at: string;
};

export type AssignmentSummaryRow = {
  id: number;
  application_id: number;
  job_id: number;
  job_title: string;
  job_company: string;
  job_location: string;
  job_hours: string;
  job_date_label: string;
  worker_id: string;
  worker_name: string;
  worker_avatar: string | null;
  employer_id: string;
  viewer_role: "worker" | "employer";
  // Yalnızca işverene döner.
  check_in_code: string | null;
  checked_in_at: string | null;
  check_in_verified_at: string | null;
  work_completed_at: string | null;
  work_approved_at: string | null;
  issue_note: string | null;
  disputed_at: string | null;
  amount: number;
  payout_status: PayoutStatus;
  card_brand: string | null;
  card_last4: string | null;
  paid_at: string | null;
  payout_ref: string | null;
  created_at: string;
};

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: ProfileRow;
        Insert: never;
        Update: Partial<Omit<ProfileRow, "id" | "email" | "created_at" | "account_type">>;
        Relationships: [];
      };
      jobs: {
        Row: JobRow;
        Insert: Omit<
          JobRow,
          | "id"
          | "created_at"
          | "rating"
          | "reviews"
          | "distance_km"
          | "description"
          | "owner_id"
          | "cover_image_url"
          | "gallery_urls"
          | "is_active"
          | "business_id"
          | "starts_at"
          | "ends_at"
          | "capacity"
          | "latitude"
          | "longitude"
        > &
          Partial<
            Pick<JobRow, "rating" | "reviews" | "distance_km" | "description" | "cover_image_url" | "gallery_urls" | "is_active" | "starts_at" | "ends_at" | "capacity">
          >;
        Update: Partial<Omit<JobRow, "id" | "created_at" | "owner_id">>;
        Relationships: [];
      };
      applications: {
        Row: ApplicationRow;
        // user_id veritabanında auth.uid() ile, status 'İnceleniyor' ile dolar.
        Insert: { job_id: number };
        Update: { status?: "approved" | "rejected" };
        Relationships: [
          {
            foreignKeyName: "applications_job_id_fkey";
            columns: ["job_id"];
            isOneToOne: false;
            referencedRelation: "jobs";
            referencedColumns: ["id"];
          },
        ];
      };
      notifications: {
        Row: NotificationRow;
        Insert: Pick<NotificationRow, "title" | "body"> & Partial<Pick<NotificationRow, "target_user_id" | "type">>;
        Update: never;
        Relationships: [];
      };
      notification_reads: {
        Row: NotificationReadRow;
        Insert: { notification_id: number; user_id?: string };
        Update: never;
        Relationships: [];
      };
      saved_jobs: {
        Row: SavedJobRow;
        Insert: { job_id: number; user_id?: string };
        Update: never;
        Relationships: [];
      };
      job_invitations: {
        Row: JobInvitationRow;
        Insert: { job_id: number; worker_id: string; message?: string };
        Update: { status?: InvitationStatus };
        Relationships: [
          {
            foreignKeyName: "job_invitations_job_id_fkey";
            columns: ["job_id"];
            isOneToOne: false;
            referencedRelation: "jobs";
            referencedColumns: ["id"];
          },
        ];
      };
      businesses: {
        Row: BusinessRow;
        // owner_id veritabanında auth.uid() ile dolar.
        Insert: Pick<BusinessRow, "name" | "category" | "location"> &
          Partial<Pick<BusinessRow, "business_type" | "address" | "description" | "logo_url" | "cover_url" | "gallery_urls" | "latitude" | "longitude">>;
        Update: Partial<
          Pick<BusinessRow, "name" | "business_type" | "category" | "location" | "address" | "description" | "logo_url" | "cover_url" | "gallery_urls" | "latitude" | "longitude">
        >;
        Relationships: [];
      };
      reviews: {
        Row: ReviewRow;
        // Yazma yalnızca submit_review fonksiyonuyla.
        Insert: never;
        Update: never;
        Relationships: [];
      };
      search_history: {
        Row: SearchHistoryRow;
        // Yazma yalnızca record_search ile.
        Insert: never;
        Update: never;
        Relationships: [];
      };
      payout_accounts: {
        Row: PayoutAccountRow;
        // user_id veritabanında auth.uid() ile dolar.
        Insert: Pick<PayoutAccountRow, "iban" | "holder_name"> & Partial<Pick<PayoutAccountRow, "bank_name">>;
        Update: never;
        Relationships: [];
      };
      withdrawals: {
        Row: WithdrawalRow;
        // Yazma yalnızca withdraw_balance ile.
        Insert: never;
        Update: never;
        Relationships: [];
      };
      payment_cards: {
        Row: PaymentCardRow;
        // Kart numarasının tamamı ve CVV hiçbir zaman gönderilmez.
        Insert: Pick<PaymentCardRow, "brand" | "last4" | "holder_name" | "exp_month" | "exp_year">;
        Update: never;
        Relationships: [];
      };
      conversations: {
        Row: ConversationRow;
        Insert: { job_id: number | null; worker_id: string; employer_id: string };
        Update: never;
        Relationships: [];
      };
      account_deletion_requests: {
        Row: AccountDeletionRequestRow;
        // Oturumsuz da eklenebilir; yalnızca yöneticiler okur.
        Insert: Pick<AccountDeletionRequestRow, "email"> & Partial<Pick<AccountDeletionRequestRow, "note">>;
        Update: Pick<AccountDeletionRequestRow, "status">;
        Relationships: [];
      };
      content_reports: {
        Row: ContentReportRow;
        // reporter_id, sahip ve içerik özeti veritabanında (tetikleyici) doldurulur.
        Insert: Pick<ContentReportRow, "target_type" | "target_id" | "reason"> & Partial<Pick<ContentReportRow, "details">>;
        // Yalnızca yöneticiler; inceleyen ve zaman sunucuda yazılır.
        Update: Partial<Pick<ContentReportRow, "status" | "moderator_note">>;
        Relationships: [];
      };
      user_blocks: {
        Row: UserBlockRow;
        // blocker_id veritabanında auth.uid() ile dolar.
        Insert: Pick<UserBlockRow, "blocked_id">;
        Update: never;
        Relationships: [];
      };
      messages: {
        Row: MessageRow;
        // sender_id veritabanında auth.uid() ile dolar.
        Insert: { conversation_id: number; body: string };
        // Sunucu tetikleyicisi değeri now() yapar.
        Update: { read_at?: string };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      // 0014: kayıtlı IBAN gerekir, çekim kaydı oluşturur ve referans döner.
      withdraw_balance: { Args: { p_account_id?: number | null }; Returns: string };
      withdraw_application: { Args: { p_application_id: number }; Returns: undefined };
      record_search: { Args: { p_query: string }; Returns: undefined };
      list_top_workers: { Args: { p_limit?: number; p_min_reviews?: number }; Returns: TopWorkerRow[] };
      list_workers: { Args: Record<string, never>; Returns: PublicWorkerRow[] };
      list_incoming_applications: { Args: Record<string, never>; Returns: IncomingApplicationRow[] };
      is_employer_account: { Args: Record<string, never>; Returns: boolean };
      accept_job_invitation: { Args: { p_invitation_id: number }; Returns: number };
      list_my_assignments: { Args: Record<string, never>; Returns: AssignmentSummaryRow[] };
      // 0013: yanlış kod hata fırlatmadan sonuç olarak döner (deneme sayacı kalıcı olsun diye).
      worker_check_in: { Args: { p_assignment_id: number; p_code?: string | null }; Returns: CheckInResult };
      employer_confirm_check_in: { Args: { p_assignment_id: number }; Returns: undefined };
      worker_complete_work: { Args: { p_assignment_id: number }; Returns: undefined };
      employer_approve_work: { Args: { p_assignment_id: number }; Returns: undefined };
      employer_report_issue: { Args: { p_assignment_id: number; p_note: string }; Returns: undefined };
      employer_send_payout: { Args: { p_assignment_id: number; p_card_id: number }; Returns: string };
      list_my_conversations: { Args: { p_conversation_id?: number }; Returns: ConversationSummaryRow[] };
      submit_review: { Args: { p_assignment_id: number; p_rating: number; p_comment?: string }; Returns: number };
      list_reviews: { Args: { p_user_id: string }; Returns: ReviewListRow[] };
      // 0016: yalnızca çağıranın kendi hesabı için çalışır.
      account_deletion_status: { Args: Record<string, never>; Returns: AccountDeletionStatus };
      delete_my_account: { Args: Record<string, never>; Returns: undefined };
      // 0020: yalnızca çağıranın engel ilişkileri.
      my_block_relations: { Args: Record<string, never>; Returns: BlockRelationRow[] };
      list_blocked_users: { Args: Record<string, never>; Returns: BlockedUserRow[] };
    };
  };
};
