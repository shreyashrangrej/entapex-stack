// Types for the database, in the format `supabase gen types` writes.
// After changing a migration, regenerate this file: pnpm --filter <name>/server db:types

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      todos: {
        Row: {
          created_at: string;
          done: boolean;
          id: string;
          title: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          done?: boolean;
          id?: string;
          title: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          done?: boolean;
          id?: string;
          title?: string;
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
