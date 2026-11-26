// supabase/migrations ile elle eşlenen tipler. Proje bağlandıktan sonra şununla üretilebilir:
// npx supabase gen types typescript --project-id <id> > types/database.ts
export type ProfileRow = {
  id: string;
  email: string;
  name: string;
  phone: string;
  bio: string;
  avatar: string | null;
  skills: string[];
  role: "worker" | "admin";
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
  created_at: string;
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

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: ProfileRow;
        Insert: never;
        Update: Partial<Omit<ProfileRow, "id" | "email" | "created_at">>;
        Relationships: [];
      };
      jobs: {
        Row: JobRow;
        Insert: Omit<JobRow, "id" | "created_at" | "rating" | "reviews" | "distance_km" | "description"> &
          Partial<Pick<JobRow, "rating" | "reviews" | "distance_km" | "description">>;
        Update: Partial<Omit<JobRow, "id" | "created_at">>;
        Relationships: [];
      };
      applications: {
        Row: ApplicationRow;
        // user_id veritabanında auth.uid() ile, status 'İnceleniyor' ile dolar.
        Insert: { job_id: number };
        Update: { status?: string };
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
    };
    Views: Record<string, never>;
    Functions: {
      withdraw_balance: { Args: Record<string, never>; Returns: undefined };
    };
  };
};
