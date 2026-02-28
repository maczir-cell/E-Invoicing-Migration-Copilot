/**
 * Supabase Database Types
 * Generated types for the database schema
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      organisations: {
        Row: {
          id: string;
          name: string;
          type: "firm" | "company";
          locale: string;
          timezone: string;
          settings: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          type?: "firm" | "company";
          locale?: string;
          timezone?: string;
          settings?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          type?: "firm" | "company";
          locale?: string;
          timezone?: string;
          settings?: Json;
          created_at?: string;
          updated_at?: string;
        };
      };
      memberships: {
        Row: {
          id: string;
          org_id: string;
          user_id: string;
          role: "owner" | "admin" | "staff";
          invited_by: string | null;
          invite_accepted_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          user_id: string;
          role?: "owner" | "admin" | "staff";
          invited_by?: string | null;
          invite_accepted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          user_id?: string;
          role?: "owner" | "admin" | "staff";
          invited_by?: string | null;
          invite_accepted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      clients: {
        Row: {
          id: string;
          org_id: string;
          legal_name: string;
          siren: string | null;
          siret: string | null;
          vat_number: string | null;
          address: Json;
          contact_email: string | null;
          contact_phone: string | null;
          sector: string | null;
          size: "micro" | "pme" | "eti" | "ge" | null;
          status: "active" | "paused";
          metadata: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          legal_name: string;
          siren?: string | null;
          siret?: string | null;
          vat_number?: string | null;
          address?: Json;
          contact_email?: string | null;
          contact_phone?: string | null;
          sector?: string | null;
          size?: "micro" | "pme" | "eti" | "ge" | null;
          status?: "active" | "paused";
          metadata?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          legal_name?: string;
          siren?: string | null;
          siret?: string | null;
          vat_number?: string | null;
          address?: Json;
          contact_email?: string | null;
          contact_phone?: string | null;
          sector?: string | null;
          size?: "micro" | "pme" | "eti" | "ge" | null;
          status?: "active" | "paused";
          metadata?: Json;
          created_at?: string;
          updated_at?: string;
        };
      };
      dossiers: {
        Row: {
          id: string;
          org_id: string;
          client_id: string;
          name: string;
          description: string | null;
          target_go_live_date: string | null;
          readiness_score: number;
          readiness_status: "green" | "amber" | "red";
          settings: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          client_id: string;
          name: string;
          description?: string | null;
          target_go_live_date?: string | null;
          readiness_score?: number;
          readiness_status?: "green" | "amber" | "red";
          settings?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          client_id?: string;
          name?: string;
          description?: string | null;
          target_go_live_date?: string | null;
          readiness_score?: number;
          readiness_status?: "green" | "amber" | "red";
          settings?: Json;
          created_at?: string;
          updated_at?: string;
        };
      };
      client_portal_users: {
        Row: {
          id: string;
          dossier_id: string;
          email: string;
          name: string | null;
          role: "client_viewer" | "client_editor";
          invite_token: string | null;
          invite_expires_at: string | null;
          user_id: string | null;
          last_login_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          dossier_id: string;
          email: string;
          name?: string | null;
          role?: "client_viewer" | "client_editor";
          invite_token?: string | null;
          invite_expires_at?: string | null;
          user_id?: string | null;
          last_login_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          dossier_id?: string;
          email?: string;
          name?: string | null;
          role?: "client_viewer" | "client_editor";
          invite_token?: string | null;
          invite_expires_at?: string | null;
          user_id?: string | null;
          last_login_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      checklists: {
        Row: {
          id: string;
          dossier_id: string;
          category: string;
          item_key: string;
          label: string;
          description: string | null;
          status: "todo" | "in_progress" | "done" | "blocked";
          evidence_required: boolean;
          due_date: string | null;
          assigned_to_user_id: string | null;
          completed_at: string | null;
          completed_by: string | null;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          dossier_id: string;
          category: string;
          item_key: string;
          label: string;
          description?: string | null;
          status?: "todo" | "in_progress" | "done" | "blocked";
          evidence_required?: boolean;
          due_date?: string | null;
          assigned_to_user_id?: string | null;
          completed_at?: string | null;
          completed_by?: string | null;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          dossier_id?: string;
          category?: string;
          item_key?: string;
          label?: string;
          description?: string | null;
          status?: "todo" | "in_progress" | "done" | "blocked";
          evidence_required?: boolean;
          due_date?: string | null;
          assigned_to_user_id?: string | null;
          completed_at?: string | null;
          completed_by?: string | null;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
      };
      tasks: {
        Row: {
          id: string;
          dossier_id: string;
          title: string;
          description: string | null;
          status: "open" | "done";
          priority: "low" | "med" | "high";
          assigned_to_user_id: string | null;
          due_date: string | null;
          completed_at: string | null;
          completed_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          dossier_id: string;
          title: string;
          description?: string | null;
          status?: "open" | "done";
          priority?: "low" | "med" | "high";
          assigned_to_user_id?: string | null;
          due_date?: string | null;
          completed_at?: string | null;
          completed_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          dossier_id?: string;
          title?: string;
          description?: string | null;
          status?: "open" | "done";
          priority?: "low" | "med" | "high";
          assigned_to_user_id?: string | null;
          due_date?: string | null;
          completed_at?: string | null;
          completed_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      documents: {
        Row: {
          id: string;
          org_id: string;
          dossier_id: string | null;
          type: "kbis" | "rib" | "cgv" | "process" | "invoice" | "other";
          name: string;
          storage_bucket: string;
          storage_path: string;
          mime_type: string | null;
          size_bytes: number | null;
          sha256: string | null;
          uploaded_by: string;
          metadata: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          dossier_id?: string | null;
          type?: "kbis" | "rib" | "cgv" | "process" | "invoice" | "other";
          name: string;
          storage_bucket: string;
          storage_path: string;
          mime_type?: string | null;
          size_bytes?: number | null;
          sha256?: string | null;
          uploaded_by: string;
          metadata?: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          dossier_id?: string | null;
          type?: "kbis" | "rib" | "cgv" | "process" | "invoice" | "other";
          name?: string;
          storage_bucket?: string;
          storage_path?: string;
          mime_type?: string | null;
          size_bytes?: number | null;
          sha256?: string | null;
          uploaded_by?: string;
          metadata?: Json;
          created_at?: string;
        };
      };
      invoice_imports: {
        Row: {
          id: string;
          dossier_id: string;
          source: "csv" | "json" | "api" | "manual";
          period: string | null;
          filename: string | null;
          status: "uploaded" | "validated" | "exported" | "failed";
          stats: Json;
          mapping: Json | null;
          created_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          dossier_id: string;
          source: "csv" | "json" | "api" | "manual";
          period?: string | null;
          filename?: string | null;
          status?: "uploaded" | "validated" | "exported" | "failed";
          stats?: Json;
          mapping?: Json | null;
          created_by: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          dossier_id?: string;
          source?: "csv" | "json" | "api" | "manual";
          period?: string | null;
          filename?: string | null;
          status?: "uploaded" | "validated" | "exported" | "failed";
          stats?: Json;
          mapping?: Json | null;
          created_by?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
      invoice_rows: {
        Row: {
          id: string;
          invoice_import_id: string;
          row_number: number;
          invoice_number: string | null;
          invoice_type: string | null;
          issue_date: string | null;
          due_date: string | null;
          supplier_name: string | null;
          supplier_siren: string | null;
          supplier_siret: string | null;
          supplier_vat: string | null;
          supplier_address: Json | null;
          customer_name: string | null;
          customer_siren: string | null;
          customer_siret: string | null;
          customer_vat: string | null;
          customer_address: Json | null;
          total_ht: number | null;
          total_tva: number | null;
          total_ttc: number | null;
          vat_breakdown: Json | null;
          currency: string | null;
          payment_terms: string | null;
          payment_means: string | null;
          bank_account: Json | null;
          delivery_date: string | null;
          delivery_address: Json | null;
          purchase_order_ref: string | null;
          contract_ref: string | null;
          line_items: Json | null;
          raw: Json | null;
          hash: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          invoice_import_id: string;
          row_number: number;
          invoice_number?: string | null;
          invoice_type?: string | null;
          issue_date?: string | null;
          due_date?: string | null;
          supplier_name?: string | null;
          supplier_siren?: string | null;
          supplier_siret?: string | null;
          supplier_vat?: string | null;
          supplier_address?: Json | null;
          customer_name?: string | null;
          customer_siren?: string | null;
          customer_siret?: string | null;
          customer_vat?: string | null;
          customer_address?: Json | null;
          total_ht?: number | null;
          total_tva?: number | null;
          total_ttc?: number | null;
          vat_breakdown?: Json | null;
          currency?: string | null;
          payment_terms?: string | null;
          payment_means?: string | null;
          bank_account?: Json | null;
          delivery_date?: string | null;
          delivery_address?: Json | null;
          purchase_order_ref?: string | null;
          contract_ref?: string | null;
          line_items?: Json | null;
          raw?: Json | null;
          hash?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          invoice_import_id?: string;
          row_number?: number;
          invoice_number?: string | null;
          invoice_type?: string | null;
          issue_date?: string | null;
          due_date?: string | null;
          supplier_name?: string | null;
          supplier_siren?: string | null;
          supplier_siret?: string | null;
          supplier_vat?: string | null;
          supplier_address?: Json | null;
          customer_name?: string | null;
          customer_siren?: string | null;
          customer_siret?: string | null;
          customer_vat?: string | null;
          customer_address?: Json | null;
          total_ht?: number | null;
          total_tva?: number | null;
          total_ttc?: number | null;
          vat_breakdown?: Json | null;
          currency?: string | null;
          payment_terms?: string | null;
          payment_means?: string | null;
          bank_account?: Json | null;
          delivery_date?: string | null;
          delivery_address?: Json | null;
          purchase_order_ref?: string | null;
          contract_ref?: string | null;
          line_items?: Json | null;
          raw?: Json | null;
          hash?: string | null;
          created_at?: string;
        };
      };
      validations: {
        Row: {
          id: string;
          invoice_import_id: string;
          invoice_row_id: string | null;
          severity: "info" | "warn" | "error";
          rule_key: string;
          message: string;
          field_path: string | null;
          suggestion: string | null;
          accepted: boolean;
          accepted_by: string | null;
          accepted_at: string | null;
          accepted_reason: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          invoice_import_id: string;
          invoice_row_id?: string | null;
          severity: "info" | "warn" | "error";
          rule_key: string;
          message: string;
          field_path?: string | null;
          suggestion?: string | null;
          accepted?: boolean;
          accepted_by?: string | null;
          accepted_at?: string | null;
          accepted_reason?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          invoice_import_id?: string;
          invoice_row_id?: string | null;
          severity?: "info" | "warn" | "error";
          rule_key?: string;
          message?: string;
          field_path?: string | null;
          suggestion?: string | null;
          accepted?: boolean;
          accepted_by?: string | null;
          accepted_at?: string | null;
          accepted_reason?: string | null;
          created_at?: string;
        };
      };
      exports: {
        Row: {
          id: string;
          invoice_import_id: string;
          format: "ubl" | "facturx" | "cii";
          status: "ready" | "sent" | "failed";
          storage_path: string | null;
          filename: string | null;
          invoice_count: number;
          error_count: number;
          report: Json | null;
          error: string | null;
          created_by: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          invoice_import_id: string;
          format: "ubl" | "facturx" | "cii";
          status?: "ready" | "sent" | "failed";
          storage_path?: string | null;
          filename?: string | null;
          invoice_count?: number;
          error_count?: number;
          report?: Json | null;
          error?: string | null;
          created_by: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          invoice_import_id?: string;
          format?: "ubl" | "facturx" | "cii";
          status?: "ready" | "sent" | "failed";
          storage_path?: string | null;
          filename?: string | null;
          invoice_count?: number;
          error_count?: number;
          report?: Json | null;
          error?: string | null;
          created_by?: string;
          created_at?: string;
        };
      };
      pdp_connectors: {
        Row: {
          id: string;
          org_id: string;
          name: string;
          provider: "filedrop" | "api_stub" | "sftp_stub";
          config: Json;
          enabled: boolean;
          last_test_at: string | null;
          last_test_success: boolean | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          name: string;
          provider: "filedrop" | "api_stub" | "sftp_stub";
          config?: Json;
          enabled?: boolean;
          last_test_at?: string | null;
          last_test_success?: boolean | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          name?: string;
          provider?: "filedrop" | "api_stub" | "sftp_stub";
          config?: Json;
          enabled?: boolean;
          last_test_at?: string | null;
          last_test_success?: boolean | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      pdp_transmissions: {
        Row: {
          id: string;
          export_id: string;
          connector_id: string;
          status: "queued" | "sent" | "ack" | "rejected" | "failed";
          remote_id: string | null;
          last_error: string | null;
          timeline: Json;
          retry_count: number;
          next_retry_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          export_id: string;
          connector_id: string;
          status?: "queued" | "sent" | "ack" | "rejected" | "failed";
          remote_id?: string | null;
          last_error?: string | null;
          timeline?: Json;
          retry_count?: number;
          next_retry_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          export_id?: string;
          connector_id?: string;
          status?: "queued" | "sent" | "ack" | "rejected" | "failed";
          remote_id?: string | null;
          last_error?: string | null;
          timeline?: Json;
          retry_count?: number;
          next_retry_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      reminders: {
        Row: {
          id: string;
          dossier_id: string | null;
          org_id: string | null;
          channel: "email";
          type: string;
          schedule: Json;
          enabled: boolean;
          recipient_email: string | null;
          last_sent_at: string | null;
          next_send_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          dossier_id?: string | null;
          org_id?: string | null;
          channel?: "email";
          type: string;
          schedule: Json;
          enabled?: boolean;
          recipient_email?: string | null;
          last_sent_at?: string | null;
          next_send_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          dossier_id?: string | null;
          org_id?: string | null;
          channel?: "email";
          type?: string;
          schedule?: Json;
          enabled?: boolean;
          recipient_email?: string | null;
          last_sent_at?: string | null;
          next_send_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      usage_counters: {
        Row: {
          id: string;
          org_id: string;
          period: string;
          dossiers_active: number;
          imports_count: number;
          exports_count: number;
          api_calls: number;
          storage_bytes: number;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          period: string;
          dossiers_active?: number;
          imports_count?: number;
          exports_count?: number;
          api_calls?: number;
          storage_bytes?: number;
          updated_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          period?: string;
          dossiers_active?: number;
          imports_count?: number;
          exports_count?: number;
          api_calls?: number;
          storage_bytes?: number;
          updated_at?: string;
        };
      };
      billing_customers: {
        Row: {
          id: string;
          org_id: string;
          stripe_customer_id: string | null;
          stripe_subscription_id: string | null;
          plan_key: string;
          status:
            | "trialing"
            | "active"
            | "past_due"
            | "canceled"
            | "unpaid"
            | "paused";
          current_period_start: string | null;
          current_period_end: string | null;
          trial_ends_at: string | null;
          cancel_at_period_end: boolean;
          grace_period_ends_at: string | null;
          metadata: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          stripe_customer_id?: string | null;
          stripe_subscription_id?: string | null;
          plan_key?: string;
          status?:
            | "trialing"
            | "active"
            | "past_due"
            | "canceled"
            | "unpaid"
            | "paused";
          current_period_start?: string | null;
          current_period_end?: string | null;
          trial_ends_at?: string | null;
          cancel_at_period_end?: boolean;
          grace_period_ends_at?: string | null;
          metadata?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          stripe_customer_id?: string | null;
          stripe_subscription_id?: string | null;
          plan_key?: string;
          status?:
            | "trialing"
            | "active"
            | "past_due"
            | "canceled"
            | "unpaid"
            | "paused";
          current_period_start?: string | null;
          current_period_end?: string | null;
          trial_ends_at?: string | null;
          cancel_at_period_end?: boolean;
          grace_period_ends_at?: string | null;
          metadata?: Json;
          created_at?: string;
          updated_at?: string;
        };
      };
      stripe_webhook_events: {
        Row: {
          id: string;
          type: string;
          processed_at: string;
          data: Json | null;
        };
        Insert: {
          id: string;
          type: string;
          processed_at?: string;
          data?: Json | null;
        };
        Update: {
          id?: string;
          type?: string;
          processed_at?: string;
          data?: Json | null;
        };
      };
      audit_logs: {
        Row: {
          id: string;
          org_id: string | null;
          actor_user_id: string | null;
          actor_email: string | null;
          action: string;
          entity_type: string;
          entity_id: string | null;
          payload: Json;
          ip_address: string | null;
          user_agent: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id?: string | null;
          actor_user_id?: string | null;
          actor_email?: string | null;
          action: string;
          entity_type: string;
          entity_id?: string | null;
          payload?: Json;
          ip_address?: string | null;
          user_agent?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string | null;
          actor_user_id?: string | null;
          actor_email?: string | null;
          action?: string;
          entity_type?: string;
          entity_id?: string | null;
          payload?: Json;
          ip_address?: string | null;
          user_agent?: string | null;
          created_at?: string;
        };
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      auth_org_member: {
        Args: {
          org_uuid: string;
        };
        Returns: boolean;
      };
      auth_org_role: {
        Args: {
          org_uuid: string;
          required_role: "owner" | "admin" | "staff";
        };
        Returns: boolean;
      };
      auth_portal_access: {
        Args: {
          dossier_uuid: string;
        };
        Returns: boolean;
      };
      get_user_org_ids: {
        Args: Record<string, never>;
        Returns: string[];
      };
    };
    Enums: {
      billing_status:
        | "trialing"
        | "active"
        | "past_due"
        | "canceled"
        | "unpaid"
        | "paused";
      checklist_status: "todo" | "in_progress" | "done" | "blocked";
      client_status: "active" | "paused";
      company_size: "micro" | "pme" | "eti" | "ge";
      document_type: "kbis" | "rib" | "cgv" | "process" | "invoice" | "other";
      export_format: "ubl" | "facturx" | "cii";
      export_status: "ready" | "sent" | "failed";
      import_source: "csv" | "json" | "api" | "manual";
      import_status: "uploaded" | "validated" | "exported" | "failed";
      member_role: "owner" | "admin" | "staff";
      org_type: "firm" | "company";
      pdp_provider: "filedrop" | "api_stub" | "sftp_stub";
      portal_role: "client_viewer" | "client_editor";
      readiness_status: "green" | "amber" | "red";
      reminder_channel: "email";
      task_priority: "low" | "med" | "high";
      task_status: "open" | "done";
      transmission_status: "queued" | "sent" | "ack" | "rejected" | "failed";
      validation_severity: "info" | "warn" | "error";
    };
  };
};

// Helper types
export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];
export type InsertTables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Insert"];
export type UpdateTables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Update"];
export type Enums<T extends keyof Database["public"]["Enums"]> =
  Database["public"]["Enums"][T];
