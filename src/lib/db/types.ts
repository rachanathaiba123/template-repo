export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

/**
 * Starter schema types. Replace this file with the generated output from
 * `pnpm db:types` once the local or hosted database has the starter migration;
 * CI fails if committed types drift from the migrations.
 */
export type Database = {
  public: {
    Tables: {
      memberships: {
        Row: {
          created_at: string;
          organization_id: string;
          role: "admin" | "member" | "owner";
          user_id: string;
        };
        Insert: {
          created_at?: string;
          organization_id: string;
          role?: "admin" | "member" | "owner";
          user_id: string;
        };
        Update: {
          created_at?: string;
          organization_id?: string;
          role?: "admin" | "member" | "owner";
          user_id?: string;
        };
        Relationships: [];
      };
      notes: {
        Row: {
          author_id: string;
          body: string;
          created_at: string;
          id: string;
          organization_id: string;
          title: string;
          updated_at: string;
        };
        Insert: {
          author_id?: string;
          body?: string;
          created_at?: string;
          id?: string;
          organization_id: string;
          title: string;
          updated_at?: string;
        };
        Update: {
          author_id?: string;
          body?: string;
          created_at?: string;
          id?: string;
          organization_id?: string;
          title?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      organizations: {
        Row: {
          created_at: string;
          created_by: string;
          id: string;
          name: string;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          created_by?: string;
          id?: string;
          name: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          created_by?: string;
          id?: string;
          name?: string;
          updated_at?: string;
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
