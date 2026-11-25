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

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: ProfileRow;
        Insert: never;
        Update: Partial<Omit<ProfileRow, "id" | "email" | "created_at">>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      withdraw_balance: { Args: Record<string, never>; Returns: undefined };
    };
  };
};
