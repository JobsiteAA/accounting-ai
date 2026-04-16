// Auto-generated Database types for type-safe Supabase queries.
// Regenerate with: npx supabase gen types typescript --project-id YOUR_PROJECT_ID > src/lib/supabase-types.ts

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type UserRole = "Admin" | "Accountant" | "Manager";
export type JobStatus = "Draft" | "Active" | "Completed" | "Invoiced";
export type ContractorStatus = "Available" | "On Site" | "Unavailable";
export type InvoiceStatus = "Draft" | "Sent" | "Paid" | "Overdue";
export type PayrollStatus = "Pending" | "Processed" | "Paid";
export type NotificationType =
  | "job_created" | "job_status_changed"
  | "invoice_sent" | "invoice_paid" | "invoice_overdue"
  | "payroll_processed" | "contractor_assigned" | "system";
export type ActivityType = "job" | "invoice" | "payroll" | "contractor";

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          name: string;
          email: string;
          role: UserRole;
          avatar_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          name: string;
          email: string;
          role?: UserRole;
          avatar_url?: string | null;
        };
        Update: {
          name?: string;
          role?: UserRole;
          avatar_url?: string | null;
        };
      };
      jobs: {
        Row: {
          id: string;
          title: string;
          client: string;
          location: string;
          status: JobStatus;
          start_date: string | null;
          end_date: string | null;
          budget: number;
          spent: number;
          description: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          client: string;
          location: string;
          status?: JobStatus;
          start_date?: string | null;
          end_date?: string | null;
          budget?: number;
          spent?: number;
          description?: string | null;
          created_by?: string | null;
        };
        Update: Partial<Omit<Database["public"]["Tables"]["jobs"]["Insert"], "id">>;
      };
      contractors: {
        Row: {
          id: string;
          name: string;
          email: string | null;
          phone: string | null;
          status: ContractorStatus;
          hourly_rate: number;
          location: string | null;
          joined_date: string | null;
          total_jobs: number;
          rating: number;
          avatar_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          email?: string | null;
          phone?: string | null;
          status?: ContractorStatus;
          hourly_rate?: number;
          location?: string | null;
          joined_date?: string | null;
          total_jobs?: number;
          rating?: number;
          avatar_url?: string | null;
        };
        Update: Partial<Omit<Database["public"]["Tables"]["contractors"]["Insert"], "id">>;
      };
      contractor_skills: {
        Row: {
          id: string;
          contractor_id: string;
          skill: string;
          is_certification: boolean;
        };
        Insert: {
          contractor_id: string;
          skill: string;
          is_certification?: boolean;
        };
        Update: Partial<Database["public"]["Tables"]["contractor_skills"]["Insert"]>;
      };
      invoices: {
        Row: {
          id: string;
          invoice_number: string;
          job_id: string | null;
          client: string;
          status: InvoiceStatus;
          issue_date: string;
          due_date: string;
          subtotal: number;
          tax_rate: number;
          tax_amount: number;
          total: number;
          notes: string | null;
          pdf_url: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          invoice_number: string;
          job_id?: string | null;
          client: string;
          status?: InvoiceStatus;
          issue_date?: string;
          due_date: string;
          subtotal?: number;
          tax_rate?: number;
          tax_amount?: number;
          total?: number;
          notes?: string | null;
          pdf_url?: string | null;
          created_by?: string | null;
        };
        Update: Partial<Omit<Database["public"]["Tables"]["invoices"]["Insert"], "id">>;
      };
      invoice_line_items: {
        Row: {
          id: string;
          invoice_id: string;
          description: string;
          quantity: number;
          unit_price: number;
          total: number;
          sort_order: number;
        };
        Insert: {
          invoice_id: string;
          description: string;
          quantity?: number;
          unit_price?: number;
          sort_order?: number;
        };
        Update: Partial<Omit<Database["public"]["Tables"]["invoice_line_items"]["Insert"], "invoice_id">>;
      };
      payroll_entries: {
        Row: {
          id: string;
          contractor_id: string;
          job_id: string | null;
          period: string;
          hours_worked: number;
          hourly_rate: number;
          gross_pay: number;
          tax_rate: number;
          tax_withheld: number;
          net_pay: number;
          status: PayrollStatus;
          processed_date: string | null;
          notes: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          contractor_id: string;
          job_id?: string | null;
          period: string;
          hours_worked: number;
          hourly_rate: number;
          tax_rate?: number;
          status?: PayrollStatus;
          processed_date?: string | null;
          notes?: string | null;
          created_by?: string | null;
        };
        Update: Partial<Omit<Database["public"]["Tables"]["payroll_entries"]["Insert"], "id">>;
      };
      notifications: {
        Row: {
          id: string;
          user_id: string;
          type: NotificationType;
          title: string;
          body: string | null;
          entity_id: string | null;
          entity_type: string | null;
          is_read: boolean;
          created_at: string;
        };
        Insert: {
          user_id: string;
          type: NotificationType;
          title: string;
          body?: string | null;
          entity_id?: string | null;
          entity_type?: string | null;
          is_read?: boolean;
        };
        Update: { is_read?: boolean };
      };
      activity_feed: {
        Row: {
          id: string;
          type: ActivityType;
          title: string;
          description: string | null;
          user_id: string | null;
          user_name: string | null;
          entity_id: string | null;
          created_at: string;
        };
        Insert: {
          type: ActivityType;
          title: string;
          description?: string | null;
          user_id?: string | null;
          user_name?: string | null;
          entity_id?: string | null;
        };
        Update: never;
      };
    };
    Views: {};
    Functions: {
      current_user_role: { Args: {}; Returns: UserRole };
      notify_all: {
        Args: { p_type: NotificationType; p_title: string; p_body?: string; p_entity_id?: string; p_entity_type?: string };
        Returns: void;
      };
      notify_role: {
        Args: { p_role: UserRole; p_type: NotificationType; p_title: string; p_body?: string; p_entity_id?: string; p_entity_type?: string };
        Returns: void;
      };
    };
    Enums: {
      user_role: UserRole;
      job_status: JobStatus;
      contractor_status: ContractorStatus;
      invoice_status: InvoiceStatus;
      payroll_status: PayrollStatus;
      notification_type: NotificationType;
      activity_type: ActivityType;
    };
  };
}
