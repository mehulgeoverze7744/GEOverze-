export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.15"
  }
  public: {
    Tables: {
      _backup_gstore_price_entries_202612251930: {
        Row: {
          created_at: string | null
          created_by: string | null
          currency_code: string | null
          id: string | null
          is_active: boolean | null
          price_minor: number | null
          product_slug: string | null
          valid_from: string | null
          valid_until: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          currency_code?: string | null
          id?: string | null
          is_active?: boolean | null
          price_minor?: number | null
          product_slug?: string | null
          valid_from?: string | null
          valid_until?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          currency_code?: string | null
          id?: string | null
          is_active?: boolean | null
          price_minor?: number | null
          product_slug?: string | null
          valid_from?: string | null
          valid_until?: string | null
        }
        Relationships: []
      }
      _backup_store_products_202612251930: {
        Row: {
          active: boolean | null
          created_at: string | null
          credit_price: number | null
          description: string | null
          fulfillment_type:
            | Database["public"]["Enums"]["store_product_fulfillment_type"]
            | null
          id: string | null
          metadata: Json | null
          name: string | null
          slug: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean | null
          created_at?: string | null
          credit_price?: number | null
          description?: string | null
          fulfillment_type?:
            | Database["public"]["Enums"]["store_product_fulfillment_type"]
            | null
          id?: string | null
          metadata?: Json | null
          name?: string | null
          slug?: string | null
          updated_at?: string | null
        }
        Update: {
          active?: boolean | null
          created_at?: string | null
          credit_price?: number | null
          description?: string | null
          fulfillment_type?:
            | Database["public"]["Enums"]["store_product_fulfillment_type"]
            | null
          id?: string | null
          metadata?: Json | null
          name?: string | null
          slug?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      _backup_store_products_retired_202612252000: {
        Row: {
          active: boolean | null
          created_at: string | null
          credit_price: number | null
          description: string | null
          fulfillment_type:
            | Database["public"]["Enums"]["store_product_fulfillment_type"]
            | null
          id: string | null
          metadata: Json | null
          name: string | null
          slug: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean | null
          created_at?: string | null
          credit_price?: number | null
          description?: string | null
          fulfillment_type?:
            | Database["public"]["Enums"]["store_product_fulfillment_type"]
            | null
          id?: string | null
          metadata?: Json | null
          name?: string | null
          slug?: string | null
          updated_at?: string | null
        }
        Update: {
          active?: boolean | null
          created_at?: string | null
          credit_price?: number | null
          description?: string | null
          fulfillment_type?:
            | Database["public"]["Enums"]["store_product_fulfillment_type"]
            | null
          id?: string | null
          metadata?: Json | null
          name?: string | null
          slug?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      admin_audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          entity_id: string | null
          entity_type: string
          id: string
          metadata: NonNullable<Json>
          outcome: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type: string
          id?: string
          metadata?: NonNullable<Json>
          outcome?: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string
          id?: string
          metadata?: NonNullable<Json>
          outcome?: string
        }
        Relationships: []
      }
      admin_email_role_grants: {
        Row: {
          created_at: string
          email: string
          granted_at: string | null
          granted_user_id: string | null
          role: Database["public"]["Enums"]["app_role"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          granted_at?: string | null
          granted_user_id?: string | null
          role: Database["public"]["Enums"]["app_role"]
        }
        Update: {
          created_at?: string
          email?: string
          granted_at?: string | null
          granted_user_id?: string | null
          role?: Database["public"]["Enums"]["app_role"]
        }
        Relationships: []
      }
      admin_notifications: {
        Row: {
          audience: string
          body: string
          channel: string
          created_at: string
          created_by: string | null
          id: string
          sent_at: string | null
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          audience?: string
          body: string
          channel?: string
          created_at?: string
          created_by?: string | null
          id?: string
          sent_at?: string | null
          status?: string
          title: string
        }
        Update: {
          audience?: string
          body?: string
          channel?: string
          created_at?: string
          created_by?: string | null
          id?: string
          sent_at?: string | null
          status?: string
          title?: string
        }
        Relationships: []
      }
      billing_customers: {
        Row: {
          created_at: string
          email_at_creation: string | null
          id: string
          metadata: NonNullable<Json>
          provider: string
          provider_customer_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email_at_creation?: string | null
          id?: string
          metadata?: NonNullable<Json>
          provider: string
          provider_customer_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email_at_creation?: string | null
          id?: string
          metadata?: NonNullable<Json>
          provider?: string
          provider_customer_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      billing_invoices: {
        Row: {
          base_amount_minor: number
          billing_interval: string | null
          charge_currency: string
          created_at: string
          gst_amount_minor: number
          gst_rate_percent: number
          id: string
          invoice_number: string
          is_mock: boolean
          metadata: NonNullable<Json>
          plan_tier: string | null
          status: string
          subscription_id: string | null
          total_amount_minor: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          base_amount_minor?: number
          billing_interval?: string | null
          charge_currency?: string
          created_at?: string
          gst_amount_minor?: number
          gst_rate_percent?: number
          id?: string
          invoice_number: string
          is_mock?: boolean
          metadata?: NonNullable<Json>
          plan_tier?: string | null
          status?: string
          subscription_id?: string | null
          total_amount_minor?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          base_amount_minor?: number
          billing_interval?: string | null
          charge_currency?: string
          created_at?: string
          gst_amount_minor?: number
          gst_rate_percent?: number
          id?: string
          invoice_number?: string
          is_mock?: boolean
          metadata?: NonNullable<Json>
          plan_tier?: string | null
          status?: string
          subscription_id?: string | null
          total_amount_minor?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "billing_invoices_plan_tier_fkey"
            columns: ["plan_tier"]
            isOneToOne: false
            referencedRelation: "membership_entitlements"
            referencedColumns: ["tier"]
          },
          {
            foreignKeyName: "billing_invoices_plan_tier_fkey"
            columns: ["plan_tier"]
            isOneToOne: false
            referencedRelation: "subscription_plans"
            referencedColumns: ["tier"]
          },
          {
            foreignKeyName: "billing_invoices_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "user_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      billing_payments: {
        Row: {
          attempted_at: string
          billing_period_end: string | null
          billing_period_start: string | null
          catalog_usd_amount_cents: number
          charge_amount_minor: number
          charge_currency: string
          created_at: string
          cycle_number: number | null
          failure_code: string | null
          failure_reason: string | null
          id: string
          metadata: NonNullable<Json>
          paid_at: string | null
          payment_environment: string
          plan_promotion_id: string | null
          plan_tier: string
          price_snapshot_id: string
          provider: string
          provider_invoice_id: string | null
          provider_payment_id: string
          provider_subscription_id: string
          status: string
          subscription_id: string
          user_id: string
          verified_at: string | null
          webhook_event_id: string
        }
        ComputedFields: never
        Insert: {
          attempted_at?: string
          billing_period_end?: string | null
          billing_period_start?: string | null
          catalog_usd_amount_cents: number
          charge_amount_minor: number
          charge_currency: string
          created_at?: string
          cycle_number?: number | null
          failure_code?: string | null
          failure_reason?: string | null
          id?: string
          metadata?: NonNullable<Json>
          paid_at?: string | null
          payment_environment?: string
          plan_promotion_id?: string | null
          plan_tier: string
          price_snapshot_id: string
          provider: string
          provider_invoice_id?: string | null
          provider_payment_id: string
          provider_subscription_id: string
          status: string
          subscription_id: string
          user_id: string
          verified_at?: string | null
          webhook_event_id: string
        }
        Update: {
          attempted_at?: string
          billing_period_end?: string | null
          billing_period_start?: string | null
          catalog_usd_amount_cents?: number
          charge_amount_minor?: number
          charge_currency?: string
          created_at?: string
          cycle_number?: number | null
          failure_code?: string | null
          failure_reason?: string | null
          id?: string
          metadata?: NonNullable<Json>
          paid_at?: string | null
          payment_environment?: string
          plan_promotion_id?: string | null
          plan_tier?: string
          price_snapshot_id?: string
          provider?: string
          provider_invoice_id?: string | null
          provider_payment_id?: string
          provider_subscription_id?: string
          status?: string
          subscription_id?: string
          user_id?: string
          verified_at?: string | null
          webhook_event_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "billing_payments_plan_promotion_id_fkey"
            columns: ["plan_promotion_id"]
            isOneToOne: false
            referencedRelation: "plan_promotions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_payments_plan_tier_fkey"
            columns: ["plan_tier"]
            isOneToOne: false
            referencedRelation: "membership_entitlements"
            referencedColumns: ["tier"]
          },
          {
            foreignKeyName: "billing_payments_plan_tier_fkey"
            columns: ["plan_tier"]
            isOneToOne: false
            referencedRelation: "subscription_plans"
            referencedColumns: ["tier"]
          },
          {
            foreignKeyName: "billing_payments_price_snapshot_id_fkey"
            columns: ["price_snapshot_id"]
            isOneToOne: false
            referencedRelation: "billing_price_snapshots"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_payments_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "user_subscriptions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_payments_webhook_event_id_fkey"
            columns: ["webhook_event_id"]
            isOneToOne: false
            referencedRelation: "billing_webhook_events"
            referencedColumns: ["id"]
          },
        ]
      }
      billing_price_snapshots: {
        Row: {
          billing_interval: string
          billing_provider_plan_instance_id: string
          billing_provider_price_id: string
          catalog_usd_amount_cents: number
          catalog_usd_currency: string
          charge_amount_minor: number
          charge_currency: string
          created_at: string
          fx_rate: number | null
          fx_rate_at: string | null
          fx_source: string | null
          fx_unrounded_amount: number | null
          id: string
          metadata: NonNullable<Json>
          plan_promotion_id: string | null
          plan_tier: string
          previous_snapshot_id: string | null
          price_lock_policy: string
          provider_plan_id: string
          rounding_mode: string
          snapshot_reason: string
          subscription_id: string
          user_id: string
          webhook_event_id: string | null
        }
        ComputedFields: never
        Insert: {
          billing_interval: string
          billing_provider_plan_instance_id: string
          billing_provider_price_id: string
          catalog_usd_amount_cents: number
          catalog_usd_currency?: string
          charge_amount_minor: number
          charge_currency: string
          created_at?: string
          fx_rate?: number | null
          fx_rate_at?: string | null
          fx_source?: string | null
          fx_unrounded_amount?: number | null
          id?: string
          metadata?: NonNullable<Json>
          plan_promotion_id?: string | null
          plan_tier: string
          previous_snapshot_id?: string | null
          price_lock_policy: string
          provider_plan_id: string
          rounding_mode: string
          snapshot_reason: string
          subscription_id: string
          user_id: string
          webhook_event_id?: string | null
        }
        Update: {
          billing_interval?: string
          billing_provider_plan_instance_id?: string
          billing_provider_price_id?: string
          catalog_usd_amount_cents?: number
          catalog_usd_currency?: string
          charge_amount_minor?: number
          charge_currency?: string
          created_at?: string
          fx_rate?: number | null
          fx_rate_at?: string | null
          fx_source?: string | null
          fx_unrounded_amount?: number | null
          id?: string
          metadata?: NonNullable<Json>
          plan_promotion_id?: string | null
          plan_tier?: string
          previous_snapshot_id?: string | null
          price_lock_policy?: string
          provider_plan_id?: string
          rounding_mode?: string
          snapshot_reason?: string
          subscription_id?: string
          user_id?: string
          webhook_event_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "billing_price_snapshots_billing_provider_plan_instance_id_fkey"
            columns: ["billing_provider_plan_instance_id"]
            isOneToOne: false
            referencedRelation: "billing_provider_plan_instances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_price_snapshots_billing_provider_price_id_fkey"
            columns: ["billing_provider_price_id"]
            isOneToOne: false
            referencedRelation: "billing_provider_prices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_price_snapshots_plan_promotion_id_fkey"
            columns: ["plan_promotion_id"]
            isOneToOne: false
            referencedRelation: "plan_promotions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_price_snapshots_plan_tier_fkey"
            columns: ["plan_tier"]
            isOneToOne: false
            referencedRelation: "membership_entitlements"
            referencedColumns: ["tier"]
          },
          {
            foreignKeyName: "billing_price_snapshots_plan_tier_fkey"
            columns: ["plan_tier"]
            isOneToOne: false
            referencedRelation: "subscription_plans"
            referencedColumns: ["tier"]
          },
          {
            foreignKeyName: "billing_price_snapshots_previous_snapshot_id_fkey"
            columns: ["previous_snapshot_id"]
            isOneToOne: false
            referencedRelation: "billing_price_snapshots"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_price_snapshots_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "user_subscriptions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_price_snapshots_webhook_event_id_fkey"
            columns: ["webhook_event_id"]
            isOneToOne: false
            referencedRelation: "billing_webhook_events"
            referencedColumns: ["id"]
          },
        ]
      }
      billing_provider_plan_instances: {
        Row: {
          billing_interval: string
          billing_provider_price_id: string
          catalog_usd_amount_cents: number
          charge_amount_minor: number
          charge_currency: string
          created_at: string
          id: string
          metadata: NonNullable<Json>
          plan_promotion_id: string | null
          provider: string
          provider_plan_id: string
        }
        ComputedFields: never
        Insert: {
          billing_interval: string
          billing_provider_price_id: string
          catalog_usd_amount_cents: number
          charge_amount_minor: number
          charge_currency: string
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          plan_promotion_id?: string | null
          provider: string
          provider_plan_id: string
        }
        Update: {
          billing_interval?: string
          billing_provider_price_id?: string
          catalog_usd_amount_cents?: number
          charge_amount_minor?: number
          charge_currency?: string
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          plan_promotion_id?: string | null
          provider?: string
          provider_plan_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "billing_provider_plan_instances_billing_provider_price_id_fkey"
            columns: ["billing_provider_price_id"]
            isOneToOne: false
            referencedRelation: "billing_provider_prices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_provider_plan_instances_plan_promotion_id_fkey"
            columns: ["plan_promotion_id"]
            isOneToOne: false
            referencedRelation: "plan_promotions"
            referencedColumns: ["id"]
          },
        ]
      }
      billing_provider_prices: {
        Row: {
          active: boolean
          billing_interval: string
          created_at: string
          currency: string
          id: string
          metadata: NonNullable<Json>
          plan_promotion_id: string | null
          plan_tier: string
          price_lock_policy: string
          pricing_mode: string
          provider: string
          rounding_mode: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          billing_interval: string
          created_at?: string
          currency: string
          id?: string
          metadata?: NonNullable<Json>
          plan_promotion_id?: string | null
          plan_tier: string
          price_lock_policy?: string
          pricing_mode: string
          provider: string
          rounding_mode?: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          billing_interval?: string
          created_at?: string
          currency?: string
          id?: string
          metadata?: NonNullable<Json>
          plan_promotion_id?: string | null
          plan_tier?: string
          price_lock_policy?: string
          pricing_mode?: string
          provider?: string
          rounding_mode?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "billing_provider_prices_plan_promotion_id_fkey"
            columns: ["plan_promotion_id"]
            isOneToOne: false
            referencedRelation: "plan_promotions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_provider_prices_plan_tier_fkey"
            columns: ["plan_tier"]
            isOneToOne: false
            referencedRelation: "membership_entitlements"
            referencedColumns: ["tier"]
          },
          {
            foreignKeyName: "billing_provider_prices_plan_tier_fkey"
            columns: ["plan_tier"]
            isOneToOne: false
            referencedRelation: "subscription_plans"
            referencedColumns: ["tier"]
          },
        ]
      }
      billing_webhook_events: {
        Row: {
          attempt_count: number
          event_type: string
          id: string
          metadata: NonNullable<Json>
          normalized_event_type: string | null
          payload: NonNullable<Json>
          payload_sha256: string
          processed_at: string | null
          processing_error: string | null
          processing_status: string
          provider: string
          provider_customer_id: string | null
          provider_event_created_at: string | null
          provider_event_id: string
          provider_payment_id: string | null
          provider_subscription_id: string | null
          received_at: string
          subscription_id: string | null
        }
        ComputedFields: never
        Insert: {
          attempt_count?: number
          event_type: string
          id?: string
          metadata?: NonNullable<Json>
          normalized_event_type?: string | null
          payload: NonNullable<Json>
          payload_sha256: string
          processed_at?: string | null
          processing_error?: string | null
          processing_status?: string
          provider: string
          provider_customer_id?: string | null
          provider_event_created_at?: string | null
          provider_event_id: string
          provider_payment_id?: string | null
          provider_subscription_id?: string | null
          received_at?: string
          subscription_id?: string | null
        }
        Update: {
          attempt_count?: number
          event_type?: string
          id?: string
          metadata?: NonNullable<Json>
          normalized_event_type?: string | null
          payload?: NonNullable<Json>
          payload_sha256?: string
          processed_at?: string | null
          processing_error?: string | null
          processing_status?: string
          provider?: string
          provider_customer_id?: string | null
          provider_event_created_at?: string | null
          provider_event_id?: string
          provider_payment_id?: string | null
          provider_subscription_id?: string | null
          received_at?: string
          subscription_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "billing_webhook_events_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "user_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      challenge_participants: {
        Row: {
          challenge_id: string
          completed_at: string | null
          joined_at: string
          progress: NonNullable<Json>
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          challenge_id: string
          completed_at?: string | null
          joined_at?: string
          progress?: NonNullable<Json>
          status?: string
          user_id: string
        }
        Update: {
          challenge_id?: string
          completed_at?: string | null
          joined_at?: string
          progress?: NonNullable<Json>
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "challenge_participants_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "membership_challenges"
            referencedColumns: ["id"]
          },
        ]
      }
      commerce_notifications: {
        Row: {
          attempt_count: number
          channel: string
          created_at: string
          delivered_at: string | null
          error: string | null
          id: string
          kind: string
          last_error: string | null
          metadata: NonNullable<Json>
          payment_id: string | null
          provider_email_id: string | null
          provider_message_id: string | null
          recipient_email: string | null
          sent_at: string | null
          source_id: string
          status: string
          subscription_id: string | null
          template_type: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          attempt_count?: number
          channel: string
          created_at?: string
          delivered_at?: string | null
          error?: string | null
          id?: string
          kind: string
          last_error?: string | null
          metadata?: NonNullable<Json>
          payment_id?: string | null
          provider_email_id?: string | null
          provider_message_id?: string | null
          recipient_email?: string | null
          sent_at?: string | null
          source_id: string
          status?: string
          subscription_id?: string | null
          template_type?: string | null
          user_id?: string | null
        }
        Update: {
          attempt_count?: number
          channel?: string
          created_at?: string
          delivered_at?: string | null
          error?: string | null
          id?: string
          kind?: string
          last_error?: string | null
          metadata?: NonNullable<Json>
          payment_id?: string | null
          provider_email_id?: string | null
          provider_message_id?: string | null
          recipient_email?: string | null
          sent_at?: string | null
          source_id?: string
          status?: string
          subscription_id?: string | null
          template_type?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "commerce_notifications_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "user_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      content_reports: {
        Row: {
          assigned_to: string | null
          created_at: string
          details: string
          id: string
          reason: string
          reporter_id: string | null
          resolution_note: string
          severity: string
          status: string
          target_id: string
          target_type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          created_at?: string
          details?: string
          id?: string
          reason: string
          reporter_id?: string | null
          resolution_note?: string
          severity?: string
          status?: string
          target_id: string
          target_type: string
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          created_at?: string
          details?: string
          id?: string
          reason?: string
          reporter_id?: string | null
          resolution_note?: string
          severity?: string
          status?: string
          target_id?: string
          target_type?: string
          updated_at?: string
        }
        Relationships: []
      }
      credit_ledger_entries: {
        Row: {
          amount: number
          created_at: string
          entry_type: string
          expires_at: string | null
          id: string
          idempotency_key: string
          metadata: NonNullable<Json>
          month_key: string | null
          plan_tier_at_earn: string | null
          reference_id: string | null
          reference_type: string | null
          remaining_amount: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          entry_type: string
          expires_at?: string | null
          id?: string
          idempotency_key: string
          metadata?: NonNullable<Json>
          month_key?: string | null
          plan_tier_at_earn?: string | null
          reference_id?: string | null
          reference_type?: string | null
          remaining_amount?: number | null
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          entry_type?: string
          expires_at?: string | null
          id?: string
          idempotency_key?: string
          metadata?: NonNullable<Json>
          month_key?: string | null
          plan_tier_at_earn?: string | null
          reference_id?: string | null
          reference_type?: string | null
          remaining_amount?: number | null
          user_id?: string
        }
        Relationships: []
      }
      credit_plan_rollover_config: {
        Row: {
          plan_tier: string
          rollover_months: number
        }
        ComputedFields: never
        Insert: {
          plan_tier: string
          rollover_months: number
        }
        Update: {
          plan_tier?: string
          rollover_months?: number
        }
        Relationships: []
      }
      credit_transactions: {
        Row: {
          amount: number
          created_at: string
          id: string
          month_key: string
          opponent_user_id: string | null
          room_id: string
          user_id: string
          win_tier: number
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          month_key: string
          opponent_user_id?: string | null
          room_id: string
          user_id: string
          win_tier: number
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          month_key?: string
          opponent_user_id?: string | null
          room_id?: string
          user_id?: string
          win_tier?: number
        }
        Relationships: [
          {
            foreignKeyName: "credit_transactions_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "pvp_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      draw_events: {
        Row: {
          body: string | null
          created_at: string
          id: number
          payload: Json | null
          room_id: string
          turn_id: string | null
          type: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          id?: never
          payload?: Json | null
          room_id: string
          turn_id?: string | null
          type: string
          user_id?: string | null
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: never
          payload?: Json | null
          room_id?: string
          turn_id?: string | null
          type?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "draw_events_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "draw_rooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "draw_events_turn_id_fkey"
            columns: ["turn_id"]
            isOneToOne: false
            referencedRelation: "draw_turns"
            referencedColumns: ["id"]
          },
        ]
      }
      draw_participants: {
        Row: {
          correct_count: number
          id: string
          is_ready: boolean
          joined_at: string
          last_seen_at: string
          left_game: boolean
          ready_at: string | null
          room_id: string
          total_score: number
          turns_drawn: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          correct_count?: number
          id?: string
          is_ready?: boolean
          joined_at?: string
          last_seen_at?: string
          left_game?: boolean
          ready_at?: string | null
          room_id: string
          total_score?: number
          turns_drawn?: number
          user_id: string
        }
        Update: {
          correct_count?: number
          id?: string
          is_ready?: boolean
          joined_at?: string
          last_seen_at?: string
          left_game?: boolean
          ready_at?: string | null
          room_id?: string
          total_score?: number
          turns_drawn?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "draw_participants_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "draw_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      draw_rooms: {
        Row: {
          categories: Database["public"]["Enums"]["draw_word_category"][]
          completed_at: string | null
          created_at: string
          current_round: number
          current_turn_index: number
          difficulty: Database["public"]["Enums"]["draw_difficulty"]
          host_user_id: string
          id: string
          max_players: number
          room_code: string
          rounds: number
          started_at: string | null
          status: Database["public"]["Enums"]["draw_room_status"]
          turn_order: string[]
          turn_seconds: number
          used_word_ids: string[]
        }
        ComputedFields: never
        Insert: {
          categories?: Database["public"]["Enums"]["draw_word_category"][]
          completed_at?: string | null
          created_at?: string
          current_round?: number
          current_turn_index?: number
          difficulty?: Database["public"]["Enums"]["draw_difficulty"]
          host_user_id: string
          id?: string
          max_players: number
          room_code: string
          rounds: number
          started_at?: string | null
          status?: Database["public"]["Enums"]["draw_room_status"]
          turn_order?: string[]
          turn_seconds?: number
          used_word_ids?: string[]
        }
        Update: {
          categories?: Database["public"]["Enums"]["draw_word_category"][]
          completed_at?: string | null
          created_at?: string
          current_round?: number
          current_turn_index?: number
          difficulty?: Database["public"]["Enums"]["draw_difficulty"]
          host_user_id?: string
          id?: string
          max_players?: number
          room_code?: string
          rounds?: number
          started_at?: string | null
          status?: Database["public"]["Enums"]["draw_room_status"]
          turn_order?: string[]
          turn_seconds?: number
          used_word_ids?: string[]
        }
        Relationships: []
      }
      draw_strokes: {
        Row: {
          color: string | null
          created_at: string
          id: number
          kind: string
          points: Json | null
          room_id: string
          size: number | null
          tool: string | null
          turn_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          color?: string | null
          created_at?: string
          id?: never
          kind: string
          points?: Json | null
          room_id: string
          size?: number | null
          tool?: string | null
          turn_id: string
          user_id: string
        }
        Update: {
          color?: string | null
          created_at?: string
          id?: never
          kind?: string
          points?: Json | null
          room_id?: string
          size?: number | null
          tool?: string | null
          turn_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "draw_strokes_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "draw_rooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "draw_strokes_turn_id_fkey"
            columns: ["turn_id"]
            isOneToOne: false
            referencedRelation: "draw_turns"
            referencedColumns: ["id"]
          },
        ]
      }
      draw_turn_guesses: {
        Row: {
          correct: boolean
          guessed_at: string
          id: string
          points_awarded: number
          room_id: string
          turn_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          correct?: boolean
          guessed_at?: string
          id?: string
          points_awarded?: number
          room_id: string
          turn_id: string
          user_id: string
        }
        Update: {
          correct?: boolean
          guessed_at?: string
          id?: string
          points_awarded?: number
          room_id?: string
          turn_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "draw_turn_guesses_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "draw_rooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "draw_turn_guesses_turn_id_fkey"
            columns: ["turn_id"]
            isOneToOne: false
            referencedRelation: "draw_turns"
            referencedColumns: ["id"]
          },
        ]
      }
      draw_turns: {
        Row: {
          choose_deadline: string | null
          created_at: string
          drawer_user_id: string
          ended_at: string | null
          hint_revealed_count: number
          id: string
          room_id: string
          round_number: number
          secret_word_id: string | null
          status: string
          turn_ends_at: string | null
          turn_number: number
          turn_started_at: string | null
          word_option_ids: string[]
        }
        ComputedFields: never
        Insert: {
          choose_deadline?: string | null
          created_at?: string
          drawer_user_id: string
          ended_at?: string | null
          hint_revealed_count?: number
          id?: string
          room_id: string
          round_number: number
          secret_word_id?: string | null
          status?: string
          turn_ends_at?: string | null
          turn_number: number
          turn_started_at?: string | null
          word_option_ids?: string[]
        }
        Update: {
          choose_deadline?: string | null
          created_at?: string
          drawer_user_id?: string
          ended_at?: string | null
          hint_revealed_count?: number
          id?: string
          room_id?: string
          round_number?: number
          secret_word_id?: string | null
          status?: string
          turn_ends_at?: string | null
          turn_number?: number
          turn_started_at?: string | null
          word_option_ids?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "draw_turns_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "draw_rooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "draw_turns_secret_word_id_fkey"
            columns: ["secret_word_id"]
            isOneToOne: false
            referencedRelation: "draw_words"
            referencedColumns: ["id"]
          },
        ]
      }
      draw_words: {
        Row: {
          aliases: string[]
          category: Database["public"]["Enums"]["draw_word_category"]
          difficulty: Database["public"]["Enums"]["draw_difficulty"]
          id: string
          word: string
        }
        ComputedFields: never
        Insert: {
          aliases?: string[]
          category: Database["public"]["Enums"]["draw_word_category"]
          difficulty: Database["public"]["Enums"]["draw_difficulty"]
          id?: string
          word: string
        }
        Update: {
          aliases?: string[]
          category?: Database["public"]["Enums"]["draw_word_category"]
          difficulty?: Database["public"]["Enums"]["draw_difficulty"]
          id?: string
          word?: string
        }
        Relationships: []
      }
      gstore_order_items: {
        Row: {
          category: string
          created_at: string
          id: string
          line_total_minor: number
          options: NonNullable<Json>
          order_id: string
          product_id: string
          product_image_snapshot: string
          product_name: string
          product_slug: string
          quantity: number
          sku: string
          unit_price_minor: number
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          id?: string
          line_total_minor: number
          options?: NonNullable<Json>
          order_id: string
          product_id: string
          product_image_snapshot?: string
          product_name: string
          product_slug: string
          quantity: number
          sku?: string
          unit_price_minor: number
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          line_total_minor?: number
          options?: NonNullable<Json>
          order_id?: string
          product_id?: string
          product_image_snapshot?: string
          product_name?: string
          product_slug?: string
          quantity?: number
          sku?: string
          unit_price_minor?: number
        }
        Relationships: [
          {
            foreignKeyName: "gstore_order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "gstore_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      gstore_orders: {
        Row: {
          created_at: string
          currency: string
          customer_email: string
          customer_name: string
          customer_phone: string
          delivery_notes: string
          discount_minor: number
          guest_token: string | null
          id: string
          idempotency_key: string | null
          is_mock: boolean
          order_number: string
          order_status: string
          payment_status: string
          shipping_city: string
          shipping_country: string
          shipping_line1: string
          shipping_line2: string
          shipping_method: string
          shipping_minor: number
          shipping_name: string
          shipping_pincode: string
          shipping_state: string
          subtotal_minor: number
          tax_minor: number
          total_minor: number
          tracking_number: string | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          currency?: string
          customer_email: string
          customer_name: string
          customer_phone?: string
          delivery_notes?: string
          discount_minor?: number
          guest_token?: string | null
          id?: string
          idempotency_key?: string | null
          is_mock?: boolean
          order_number: string
          order_status?: string
          payment_status?: string
          shipping_city: string
          shipping_country?: string
          shipping_line1: string
          shipping_line2?: string
          shipping_method?: string
          shipping_minor?: number
          shipping_name: string
          shipping_pincode: string
          shipping_state: string
          subtotal_minor: number
          tax_minor?: number
          total_minor: number
          tracking_number?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          currency?: string
          customer_email?: string
          customer_name?: string
          customer_phone?: string
          delivery_notes?: string
          discount_minor?: number
          guest_token?: string | null
          id?: string
          idempotency_key?: string | null
          is_mock?: boolean
          order_number?: string
          order_status?: string
          payment_status?: string
          shipping_city?: string
          shipping_country?: string
          shipping_line1?: string
          shipping_line2?: string
          shipping_method?: string
          shipping_minor?: number
          shipping_name?: string
          shipping_pincode?: string
          shipping_state?: string
          subtotal_minor?: number
          tax_minor?: number
          total_minor?: number
          tracking_number?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      gstore_payments: {
        Row: {
          amount_minor: number
          created_at: string
          currency: string
          failure_reason: string | null
          id: string
          idempotency_key: string | null
          is_mock: boolean
          order_id: string
          payment_environment: string
          payment_method: string | null
          provider: string
          provider_order_id: string | null
          provider_payment_id: string | null
          provider_signature: string | null
          status: string
          updated_at: string
          verified_at: string | null
        }
        ComputedFields: never
        Insert: {
          amount_minor: number
          created_at?: string
          currency?: string
          failure_reason?: string | null
          id?: string
          idempotency_key?: string | null
          is_mock?: boolean
          order_id: string
          payment_environment?: string
          payment_method?: string | null
          provider?: string
          provider_order_id?: string | null
          provider_payment_id?: string | null
          provider_signature?: string | null
          status?: string
          updated_at?: string
          verified_at?: string | null
        }
        Update: {
          amount_minor?: number
          created_at?: string
          currency?: string
          failure_reason?: string | null
          id?: string
          idempotency_key?: string | null
          is_mock?: boolean
          order_id?: string
          payment_environment?: string
          payment_method?: string | null
          provider?: string
          provider_order_id?: string | null
          provider_payment_id?: string | null
          provider_signature?: string | null
          status?: string
          updated_at?: string
          verified_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "gstore_payments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "gstore_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      gstore_price_entries: {
        Row: {
          created_at: string
          created_by: string | null
          currency_code: string
          id: string
          is_active: boolean
          price_minor: number
          product_slug: string
          valid_from: string
          valid_until: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          currency_code: string
          id?: string
          is_active?: boolean
          price_minor: number
          product_slug: string
          valid_from?: string
          valid_until?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          currency_code?: string
          id?: string
          is_active?: boolean
          price_minor?: number
          product_slug?: string
          valid_from?: string
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "gstore_price_entries_currency_code_fkey"
            columns: ["currency_code"]
            isOneToOne: false
            referencedRelation: "payment_currencies"
            referencedColumns: ["code"]
          },
        ]
      }
      gstore_product_fulfillment: {
        Row: {
          admin_notes: string
          breadth_cm: number | null
          created_at: string
          height_cm: number | null
          hsn_code: string | null
          length_cm: number | null
          logistics_ready: boolean
          product_slug: string
          requires_shipping: boolean
          updated_at: string
          weight_g: number | null
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string
          breadth_cm?: number | null
          created_at?: string
          height_cm?: number | null
          hsn_code?: string | null
          length_cm?: number | null
          logistics_ready?: boolean
          product_slug: string
          requires_shipping?: boolean
          updated_at?: string
          weight_g?: number | null
        }
        Update: {
          admin_notes?: string
          breadth_cm?: number | null
          created_at?: string
          height_cm?: number | null
          hsn_code?: string | null
          length_cm?: number | null
          logistics_ready?: boolean
          product_slug?: string
          requires_shipping?: boolean
          updated_at?: string
          weight_g?: number | null
        }
        Relationships: []
      }
      gstore_saved_addresses: {
        Row: {
          address_type: string
          city: string
          country: string
          created_at: string
          id: string
          is_default: boolean
          landmark: string
          line1: string
          line2: string
          phone: string
          pincode: string
          recipient_name: string
          state: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address_type?: string
          city: string
          country?: string
          created_at?: string
          id?: string
          is_default?: boolean
          landmark?: string
          line1: string
          line2?: string
          phone?: string
          pincode: string
          recipient_name: string
          state: string
          updated_at?: string
          user_id: string
        }
        Update: {
          address_type?: string
          city?: string
          country?: string
          created_at?: string
          id?: string
          is_default?: boolean
          landmark?: string
          line1?: string
          line2?: string
          phone?: string
          pincode?: string
          recipient_name?: string
          state?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      gstore_shipment_events: {
        Row: {
          created_at: string
          event_description: string | null
          event_timestamp: string | null
          id: string
          provider_event_id: string
          raw_payload: NonNullable<Json>
          shipment_id: string
          status: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_description?: string | null
          event_timestamp?: string | null
          id?: string
          provider_event_id: string
          raw_payload?: NonNullable<Json>
          shipment_id: string
          status?: string | null
        }
        Update: {
          created_at?: string
          event_description?: string | null
          event_timestamp?: string | null
          id?: string
          provider_event_id?: string
          raw_payload?: NonNullable<Json>
          shipment_id?: string
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "gstore_shipment_events_shipment_id_fkey"
            columns: ["shipment_id"]
            isOneToOne: false
            referencedRelation: "gstore_shipments"
            referencedColumns: ["id"]
          },
        ]
      }
      gstore_shipments: {
        Row: {
          awb: string | null
          courier_id: string | null
          courier_name: string | null
          created_at: string
          estimated_delivery_date: string | null
          id: string
          last_error: string | null
          last_tracking_event: string | null
          order_id: string
          pickup_scheduled_at: string | null
          provider: string
          provider_order_id: string | null
          provider_shipment_id: string | null
          raw_last_payload: Json | null
          retry_count: number
          shipment_status: string
          tracking_url: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          awb?: string | null
          courier_id?: string | null
          courier_name?: string | null
          created_at?: string
          estimated_delivery_date?: string | null
          id?: string
          last_error?: string | null
          last_tracking_event?: string | null
          order_id: string
          pickup_scheduled_at?: string | null
          provider?: string
          provider_order_id?: string | null
          provider_shipment_id?: string | null
          raw_last_payload?: Json | null
          retry_count?: number
          shipment_status?: string
          tracking_url?: string | null
          updated_at?: string
        }
        Update: {
          awb?: string | null
          courier_id?: string | null
          courier_name?: string | null
          created_at?: string
          estimated_delivery_date?: string | null
          id?: string
          last_error?: string | null
          last_tracking_event?: string | null
          order_id?: string
          pickup_scheduled_at?: string | null
          provider?: string
          provider_order_id?: string | null
          provider_shipment_id?: string | null
          raw_last_payload?: Json | null
          retry_count?: number
          shipment_status?: string
          tracking_url?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "gstore_shipments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "gstore_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      imp_chat: {
        Row: {
          body: string
          created_at: string
          id: string
          kind: Database["public"]["Enums"]["imp_chat_kind"]
          reply_to_body_preview: string | null
          reply_to_id: string | null
          reply_to_user_id: string | null
          room_id: string
          sticker_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          kind?: Database["public"]["Enums"]["imp_chat_kind"]
          reply_to_body_preview?: string | null
          reply_to_id?: string | null
          reply_to_user_id?: string | null
          room_id: string
          sticker_id?: string | null
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          kind?: Database["public"]["Enums"]["imp_chat_kind"]
          reply_to_body_preview?: string | null
          reply_to_id?: string | null
          reply_to_user_id?: string | null
          room_id?: string
          sticker_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "imp_chat_reply_to_id_fkey"
            columns: ["reply_to_id"]
            isOneToOne: false
            referencedRelation: "imp_chat"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "imp_chat_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "imp_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      imp_clues: {
        Row: {
          clue_text: string | null
          id: string
          room_id: string
          round_number: number
          skipped: boolean
          submitted_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          clue_text?: string | null
          id?: string
          room_id: string
          round_number: number
          skipped?: boolean
          submitted_at?: string
          user_id: string
        }
        Update: {
          clue_text?: string | null
          id?: string
          room_id?: string
          round_number?: number
          skipped?: boolean
          submitted_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "imp_clues_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "imp_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      imp_participants: {
        Row: {
          id: string
          is_excluded: boolean
          is_host: boolean
          is_ready: boolean
          joined_at: string
          last_seen_at: string
          room_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          is_excluded?: boolean
          is_host?: boolean
          is_ready?: boolean
          joined_at?: string
          last_seen_at?: string
          room_id: string
          user_id: string
        }
        Update: {
          id?: string
          is_excluded?: boolean
          is_host?: boolean
          is_ready?: boolean
          joined_at?: string
          last_seen_at?: string
          room_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "imp_participants_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "imp_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      imp_roles: {
        Row: {
          id: string
          received_word: string
          role: Database["public"]["Enums"]["imp_player_role"]
          room_id: string
          user_id: string
          word_pair_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          received_word: string
          role: Database["public"]["Enums"]["imp_player_role"]
          room_id: string
          user_id: string
          word_pair_id: string
        }
        Update: {
          id?: string
          received_word?: string
          role?: Database["public"]["Enums"]["imp_player_role"]
          room_id?: string
          user_id?: string
          word_pair_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "imp_roles_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "imp_rooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "imp_roles_word_pair_id_fkey"
            columns: ["word_pair_id"]
            isOneToOne: false
            referencedRelation: "imp_word_pairs"
            referencedColumns: ["id"]
          },
        ]
      }
      imp_rooms: {
        Row: {
          category: Database["public"]["Enums"]["imp_word_category"] | null
          clue_order_1: string[]
          clue_order_2: string[]
          clue_order_3: string[]
          clue_turn_seconds: number
          completed_at: string | null
          created_at: string
          current_clue_index: number
          current_round: number
          difficulty: Database["public"]["Enums"]["imp_difficulty"]
          host_user_id: string
          id: string
          imposter_caught: boolean | null
          max_players: number
          phase: Database["public"]["Enums"]["imp_game_phase"] | null
          phase_deadline: string | null
          revealed_actual_word: string | null
          revealed_imposter_id: string | null
          revealed_imposter_word: string | null
          room_code: string
          started_at: string | null
          status: Database["public"]["Enums"]["imp_room_status"]
          get_imp_clue_order: string[] | null
        }
        ComputedFields: "get_imp_clue_order"
        Insert: {
          category?: Database["public"]["Enums"]["imp_word_category"] | null
          clue_order_1?: string[]
          clue_order_2?: string[]
          clue_order_3?: string[]
          clue_turn_seconds?: number
          completed_at?: string | null
          created_at?: string
          current_clue_index?: number
          current_round?: number
          difficulty?: Database["public"]["Enums"]["imp_difficulty"]
          host_user_id: string
          id?: string
          imposter_caught?: boolean | null
          max_players: number
          phase?: Database["public"]["Enums"]["imp_game_phase"] | null
          phase_deadline?: string | null
          revealed_actual_word?: string | null
          revealed_imposter_id?: string | null
          revealed_imposter_word?: string | null
          room_code: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["imp_room_status"]
        }
        Update: {
          category?: Database["public"]["Enums"]["imp_word_category"] | null
          clue_order_1?: string[]
          clue_order_2?: string[]
          clue_order_3?: string[]
          clue_turn_seconds?: number
          completed_at?: string | null
          created_at?: string
          current_clue_index?: number
          current_round?: number
          difficulty?: Database["public"]["Enums"]["imp_difficulty"]
          host_user_id?: string
          id?: string
          imposter_caught?: boolean | null
          max_players?: number
          phase?: Database["public"]["Enums"]["imp_game_phase"] | null
          phase_deadline?: string | null
          revealed_actual_word?: string | null
          revealed_imposter_id?: string | null
          revealed_imposter_word?: string | null
          room_code?: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["imp_room_status"]
        }
        Relationships: []
      }
      imp_scores: {
        Row: {
          clues_submitted: number
          escape_bonus: number
          id: string
          imposter_escaped: boolean
          points_for_vote: number
          role: Database["public"]["Enums"]["imp_player_role"] | null
          room_id: string
          total_points: number
          user_id: string
          vote_correct: boolean | null
          vote_target_id: string | null
        }
        ComputedFields: never
        Insert: {
          clues_submitted?: number
          escape_bonus?: number
          id?: string
          imposter_escaped?: boolean
          points_for_vote?: number
          role?: Database["public"]["Enums"]["imp_player_role"] | null
          room_id: string
          total_points?: number
          user_id: string
          vote_correct?: boolean | null
          vote_target_id?: string | null
        }
        Update: {
          clues_submitted?: number
          escape_bonus?: number
          id?: string
          imposter_escaped?: boolean
          points_for_vote?: number
          role?: Database["public"]["Enums"]["imp_player_role"] | null
          room_id?: string
          total_points?: number
          user_id?: string
          vote_correct?: boolean | null
          vote_target_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "imp_scores_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "imp_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      imp_votes: {
        Row: {
          created_at: string
          id: string
          room_id: string
          target_user_id: string
          voter_user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          room_id: string
          target_user_id: string
          voter_user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          room_id?: string
          target_user_id?: string
          voter_user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "imp_votes_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "imp_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      imp_word_pairs: {
        Row: {
          actual_word: string
          category: Database["public"]["Enums"]["imp_word_category"]
          created_at: string
          difficulty: Database["public"]["Enums"]["imp_difficulty"]
          id: string
          imposter_word: string
        }
        ComputedFields: never
        Insert: {
          actual_word: string
          category: Database["public"]["Enums"]["imp_word_category"]
          created_at?: string
          difficulty: Database["public"]["Enums"]["imp_difficulty"]
          id?: string
          imposter_word: string
        }
        Update: {
          actual_word?: string
          category?: Database["public"]["Enums"]["imp_word_category"]
          created_at?: string
          difficulty?: Database["public"]["Enums"]["imp_difficulty"]
          id?: string
          imposter_word?: string
        }
        Relationships: []
      }
      library_collection_items: {
        Row: {
          collection_id: string
          position: number
          resource_id: string
        }
        ComputedFields: never
        Insert: {
          collection_id: string
          position: number
          resource_id: string
        }
        Update: {
          collection_id?: string
          position?: number
          resource_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "library_collection_items_collection_id_fkey"
            columns: ["collection_id"]
            isOneToOne: false
            referencedRelation: "library_collections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "library_collection_items_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "library_catalogue_resources"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "library_collection_items_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "library_resources"
            referencedColumns: ["id"]
          },
        ]
      }
      library_collections: {
        Row: {
          art_key: string
          continent: string
          created_at: string
          curator_handle: string
          description: string
          featured: boolean
          id: string
          published_at: string | null
          slug: string
          status: Database["public"]["Enums"]["library_resource_status"]
          subject_category: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          art_key: string
          continent?: string
          created_at?: string
          curator_handle: string
          description: string
          featured?: boolean
          id?: string
          published_at?: string | null
          slug: string
          status?: Database["public"]["Enums"]["library_resource_status"]
          subject_category: string
          title: string
          updated_at?: string
        }
        Update: {
          art_key?: string
          continent?: string
          created_at?: string
          curator_handle?: string
          description?: string
          featured?: boolean
          id?: string
          published_at?: string | null
          slug?: string
          status?: Database["public"]["Enums"]["library_resource_status"]
          subject_category?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "library_collections_curator_handle_fkey"
            columns: ["curator_handle"]
            isOneToOne: false
            referencedRelation: "library_creators"
            referencedColumns: ["handle"]
          },
        ]
      }
      library_creators: {
        Row: {
          art_key: string
          bio: string
          created_at: string
          display_name: string
          featured_collection_slug: string | null
          handle: string
          joined_at: string
          location: string | null
          role: string
          updated_at: string
          user_id: string | null
          verified: boolean
        }
        ComputedFields: never
        Insert: {
          art_key: string
          bio: string
          created_at?: string
          display_name: string
          featured_collection_slug?: string | null
          handle: string
          joined_at: string
          location?: string | null
          role: string
          updated_at?: string
          user_id?: string | null
          verified?: boolean
        }
        Update: {
          art_key?: string
          bio?: string
          created_at?: string
          display_name?: string
          featured_collection_slug?: string | null
          handle?: string
          joined_at?: string
          location?: string | null
          role?: string
          updated_at?: string
          user_id?: string | null
          verified?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "library_creators_featured_collection_slug_fkey"
            columns: ["featured_collection_slug"]
            isOneToOne: false
            referencedRelation: "library_collections"
            referencedColumns: ["slug"]
          },
        ]
      }
      library_resource_blocks: {
        Row: {
          created_at: string
          id: string
          kind: Database["public"]["Enums"]["library_block_kind"]
          payload: NonNullable<Json>
          position: number
          resource_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind: Database["public"]["Enums"]["library_block_kind"]
          payload: NonNullable<Json>
          position: number
          resource_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: Database["public"]["Enums"]["library_block_kind"]
          payload?: NonNullable<Json>
          position?: number
          resource_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "library_resource_blocks_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "library_catalogue_resources"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "library_resource_blocks_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "library_resources"
            referencedColumns: ["id"]
          },
        ]
      }
      library_resource_stats: {
        Row: {
          bookmark_count: number
          like_count: number
          resource_id: string
          updated_at: string
          view_count: number
        }
        ComputedFields: never
        Insert: {
          bookmark_count?: number
          like_count?: number
          resource_id: string
          updated_at?: string
          view_count?: number
        }
        Update: {
          bookmark_count?: number
          like_count?: number
          resource_id?: string
          updated_at?: string
          view_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "library_resource_stats_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: true
            referencedRelation: "library_catalogue_resources"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "library_resource_stats_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: true
            referencedRelation: "library_resources"
            referencedColumns: ["id"]
          },
        ]
      }
      library_resources: {
        Row: {
          attachments: NonNullable<Json>
          author_handle: string
          author_user_id: string | null
          continent: string
          country: string | null
          cover_art_key: string | null
          cover_label: string | null
          created_at: string
          created_by: string | null
          dek: string
          difficulty: Database["public"]["Enums"]["library_difficulty"]
          featured: boolean
          gallery_paths: string[]
          id: string
          language: string
          min_access_tier: string | null
          published_at: string | null
          read_time_minutes: number
          region: string | null
          resource_kind: Database["public"]["Enums"]["library_resource_kind"]
          search_vector: unknown
          seo_canonical_path: string | null
          seo_keywords: string[]
          seo_meta_description: string | null
          seo_meta_title: string | null
          seo_og_description: string | null
          seo_og_title: string | null
          slug: string
          status: Database["public"]["Enums"]["library_resource_status"]
          subject_category: string
          tags: string[]
          title: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          attachments?: NonNullable<Json>
          author_handle: string
          author_user_id?: string | null
          continent?: string
          country?: string | null
          cover_art_key?: string | null
          cover_label?: string | null
          created_at?: string
          created_by?: string | null
          dek: string
          difficulty?: Database["public"]["Enums"]["library_difficulty"]
          featured?: boolean
          gallery_paths?: string[]
          id?: string
          language?: string
          min_access_tier?: string | null
          published_at?: string | null
          read_time_minutes?: number
          region?: string | null
          resource_kind?: Database["public"]["Enums"]["library_resource_kind"]
          search_vector?: unknown
          seo_canonical_path?: string | null
          seo_keywords?: string[]
          seo_meta_description?: string | null
          seo_meta_title?: string | null
          seo_og_description?: string | null
          seo_og_title?: string | null
          slug: string
          status?: Database["public"]["Enums"]["library_resource_status"]
          subject_category: string
          tags?: string[]
          title: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          attachments?: NonNullable<Json>
          author_handle?: string
          author_user_id?: string | null
          continent?: string
          country?: string | null
          cover_art_key?: string | null
          cover_label?: string | null
          created_at?: string
          created_by?: string | null
          dek?: string
          difficulty?: Database["public"]["Enums"]["library_difficulty"]
          featured?: boolean
          gallery_paths?: string[]
          id?: string
          language?: string
          min_access_tier?: string | null
          published_at?: string | null
          read_time_minutes?: number
          region?: string | null
          resource_kind?: Database["public"]["Enums"]["library_resource_kind"]
          search_vector?: unknown
          seo_canonical_path?: string | null
          seo_keywords?: string[]
          seo_meta_description?: string | null
          seo_meta_title?: string | null
          seo_og_description?: string | null
          seo_og_title?: string | null
          slug?: string
          status?: Database["public"]["Enums"]["library_resource_status"]
          subject_category?: string
          tags?: string[]
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "library_resources_author_handle_fkey"
            columns: ["author_handle"]
            isOneToOne: false
            referencedRelation: "library_creators"
            referencedColumns: ["handle"]
          },
          {
            foreignKeyName: "library_resources_min_access_tier_fkey"
            columns: ["min_access_tier"]
            isOneToOne: false
            referencedRelation: "membership_entitlements"
            referencedColumns: ["tier"]
          },
          {
            foreignKeyName: "library_resources_min_access_tier_fkey"
            columns: ["min_access_tier"]
            isOneToOne: false
            referencedRelation: "subscription_plans"
            referencedColumns: ["tier"]
          },
        ]
      }
      membership_challenges: {
        Row: {
          created_at: string
          created_by: string | null
          description: string
          ends_at: string
          id: string
          min_access_tier: string
          reward_config: NonNullable<Json>
          reward_credits: number
          slug: string
          starts_at: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description: string
          ends_at: string
          id?: string
          min_access_tier?: string
          reward_config?: NonNullable<Json>
          reward_credits?: number
          slug: string
          starts_at: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string
          ends_at?: string
          id?: string
          min_access_tier?: string
          reward_config?: NonNullable<Json>
          reward_credits?: number
          slug?: string
          starts_at?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "membership_challenges_min_access_tier_fkey"
            columns: ["min_access_tier"]
            isOneToOne: false
            referencedRelation: "membership_entitlements"
            referencedColumns: ["tier"]
          },
          {
            foreignKeyName: "membership_challenges_min_access_tier_fkey"
            columns: ["min_access_tier"]
            isOneToOne: false
            referencedRelation: "subscription_plans"
            referencedColumns: ["tier"]
          },
        ]
      }
      membership_credit_grants: {
        Row: {
          created_at: string
          credit_amount: number
          grant_period_end: string
          grant_period_start: string
          id: string
          idempotency_key: string
          ledger_entry_id: string | null
          metadata: NonNullable<Json>
          plan_tier: string
          rollover_tier_key: string
          skip_reason: string | null
          status: string
          subscription_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          credit_amount: number
          grant_period_end: string
          grant_period_start: string
          id?: string
          idempotency_key: string
          ledger_entry_id?: string | null
          metadata?: NonNullable<Json>
          plan_tier: string
          rollover_tier_key: string
          skip_reason?: string | null
          status: string
          subscription_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          credit_amount?: number
          grant_period_end?: string
          grant_period_start?: string
          id?: string
          idempotency_key?: string
          ledger_entry_id?: string | null
          metadata?: NonNullable<Json>
          plan_tier?: string
          rollover_tier_key?: string
          skip_reason?: string | null
          status?: string
          subscription_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "membership_credit_grants_ledger_entry_id_fkey"
            columns: ["ledger_entry_id"]
            isOneToOne: false
            referencedRelation: "credit_ledger_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "membership_credit_grants_plan_tier_fkey"
            columns: ["plan_tier"]
            isOneToOne: false
            referencedRelation: "membership_entitlements"
            referencedColumns: ["tier"]
          },
          {
            foreignKeyName: "membership_credit_grants_plan_tier_fkey"
            columns: ["plan_tier"]
            isOneToOne: false
            referencedRelation: "subscription_plans"
            referencedColumns: ["tier"]
          },
          {
            foreignKeyName: "membership_credit_grants_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "user_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      membership_discount_records: {
        Row: {
          created_at: string
          discount_bps: number
          discount_minor: number
          id: string
          order_id: string
          plan_tier: string
          subtotal_minor: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          discount_bps: number
          discount_minor: number
          id?: string
          order_id: string
          plan_tier: string
          subtotal_minor: number
          user_id: string
        }
        Update: {
          created_at?: string
          discount_bps?: number
          discount_minor?: number
          id?: string
          order_id?: string
          plan_tier?: string
          subtotal_minor?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "membership_discount_records_plan_tier_fkey"
            columns: ["plan_tier"]
            isOneToOne: false
            referencedRelation: "membership_entitlements"
            referencedColumns: ["tier"]
          },
          {
            foreignKeyName: "membership_discount_records_plan_tier_fkey"
            columns: ["plan_tier"]
            isOneToOne: false
            referencedRelation: "subscription_plans"
            referencedColumns: ["tier"]
          },
        ]
      }
      membership_quiz_attempt_usage: {
        Row: {
          attempt_id: string
          created_at: string
          mode: string
          period_start: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attempt_id: string
          created_at?: string
          mode: string
          period_start: string
          user_id: string
        }
        Update: {
          attempt_id?: string
          created_at?: string
          mode?: string
          period_start?: string
          user_id?: string
        }
        Relationships: []
      }
      membership_quiz_usage: {
        Row: {
          multiplayer_count: number
          period_start: string
          pvp_count: number
          solo_count: number
          total_count: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          multiplayer_count?: number
          period_start: string
          pvp_count?: number
          solo_count?: number
          total_count?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          multiplayer_count?: number
          period_start?: string
          pvp_count?: number
          solo_count?: number
          total_count?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      mock_testers: {
        Row: {
          added_by: string | null
          created_at: string
          note: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          added_by?: string | null
          created_at?: string
          note?: string
          user_id: string
        }
        Update: {
          added_by?: string | null
          created_at?: string
          note?: string
          user_id?: string
        }
        Relationships: []
      }
      payment_audit_log: {
        Row: {
          amount_minor: number | null
          billing_type: string
          created_at: string
          currency: string | null
          error: string | null
          event: string
          id: string
          ip_address: string | null
          metadata: NonNullable<Json>
          order_id: string | null
          payment_id: string | null
          provider: string
          provider_order_id: string | null
          provider_payment_id: string | null
          purpose: string
          success: boolean
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount_minor?: number | null
          billing_type: string
          created_at?: string
          currency?: string | null
          error?: string | null
          event: string
          id?: string
          ip_address?: string | null
          metadata?: NonNullable<Json>
          order_id?: string | null
          payment_id?: string | null
          provider: string
          provider_order_id?: string | null
          provider_payment_id?: string | null
          purpose: string
          success: boolean
          user_id?: string | null
        }
        Update: {
          amount_minor?: number | null
          billing_type?: string
          created_at?: string
          currency?: string | null
          error?: string | null
          event?: string
          id?: string
          ip_address?: string | null
          metadata?: NonNullable<Json>
          order_id?: string | null
          payment_id?: string | null
          provider?: string
          provider_order_id?: string | null
          provider_payment_id?: string | null
          purpose?: string
          success?: boolean
          user_id?: string | null
        }
        Relationships: []
      }
      payment_currencies: {
        Row: {
          code: string
          created_at: string
          decimal_places: number
          disabled_reason: string | null
          enabled: boolean
          enabled_at: string | null
          enabled_by: string | null
          locale: string
          minor_unit_factor: number
          name: string
          symbol: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          decimal_places?: number
          disabled_reason?: string | null
          enabled?: boolean
          enabled_at?: string | null
          enabled_by?: string | null
          locale?: string
          minor_unit_factor?: number
          name: string
          symbol: string
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          decimal_places?: number
          disabled_reason?: string | null
          enabled?: boolean
          enabled_at?: string | null
          enabled_by?: string | null
          locale?: string
          minor_unit_factor?: number
          name?: string
          symbol?: string
          updated_at?: string
        }
        Relationships: []
      }
      payment_gateway_settings: {
        Row: {
          cashfree_enabled: boolean
          id: string
          payment_environment: string
          primary_gateway: string
          razorpay_enabled: boolean
          secondary_gateway: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          cashfree_enabled?: boolean
          id?: string
          payment_environment?: string
          primary_gateway?: string
          razorpay_enabled?: boolean
          secondary_gateway?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          cashfree_enabled?: boolean
          id?: string
          payment_environment?: string
          primary_gateway?: string
          razorpay_enabled?: boolean
          secondary_gateway?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      payment_providers: {
        Row: {
          activated_at: string | null
          activated_by: string | null
          admin_note: string
          created_at: string
          enabled: boolean
          id: string
          name: string
          priority: number
          supported_countries: string[]
          supported_currencies: string[]
          supports_one_time: boolean
          supports_subscriptions: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          activated_at?: string | null
          activated_by?: string | null
          admin_note?: string
          created_at?: string
          enabled?: boolean
          id: string
          name: string
          priority?: number
          supported_countries?: string[]
          supported_currencies?: string[]
          supports_one_time?: boolean
          supports_subscriptions?: boolean
          updated_at?: string
        }
        Update: {
          activated_at?: string | null
          activated_by?: string | null
          admin_note?: string
          created_at?: string
          enabled?: boolean
          id?: string
          name?: string
          priority?: number
          supported_countries?: string[]
          supported_currencies?: string[]
          supports_one_time?: boolean
          supports_subscriptions?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      payment_reconciliation_attempts: {
        Row: {
          created_at: string
          detail: string | null
          id: string
          internal_id: string | null
          outcome: string
          provider: string
          provider_order_id: string | null
          provider_payment_id: string | null
          provider_subscription_id: string | null
          raw_status: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          detail?: string | null
          id?: string
          internal_id?: string | null
          outcome: string
          provider: string
          provider_order_id?: string | null
          provider_payment_id?: string | null
          provider_subscription_id?: string | null
          raw_status?: string | null
        }
        Update: {
          created_at?: string
          detail?: string | null
          id?: string
          internal_id?: string | null
          outcome?: string
          provider?: string
          provider_order_id?: string | null
          provider_payment_id?: string | null
          provider_subscription_id?: string | null
          raw_status?: string | null
        }
        Relationships: []
      }
      payment_refunds: {
        Row: {
          amount_minor: number
          created_at: string
          currency: string
          id: string
          idempotency_key: string
          internal_payment_id: string | null
          payment_environment: string
          processed_at: string | null
          provider: string
          provider_order_id: string | null
          provider_payment_id: string | null
          provider_refund_id: string | null
          reason: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          amount_minor: number
          created_at?: string
          currency?: string
          id?: string
          idempotency_key: string
          internal_payment_id?: string | null
          payment_environment?: string
          processed_at?: string | null
          provider: string
          provider_order_id?: string | null
          provider_payment_id?: string | null
          provider_refund_id?: string | null
          reason?: string | null
          status?: string
        }
        Update: {
          amount_minor?: number
          created_at?: string
          currency?: string
          id?: string
          idempotency_key?: string
          internal_payment_id?: string | null
          payment_environment?: string
          processed_at?: string | null
          provider?: string
          provider_order_id?: string | null
          provider_payment_id?: string | null
          provider_refund_id?: string | null
          reason?: string | null
          status?: string
        }
        Relationships: []
      }
      payment_webhook_events: {
        Row: {
          created_at: string
          event_type: string
          id: string
          payload: NonNullable<Json>
          processed: boolean
          processed_at: string | null
          processing_error: string | null
          processing_status: string
          provider: string
          provider_event_id: string | null
          provider_order_id: string | null
          provider_payment_id: string | null
          razorpay_event_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_type: string
          id?: string
          payload?: NonNullable<Json>
          processed?: boolean
          processed_at?: string | null
          processing_error?: string | null
          processing_status?: string
          provider?: string
          provider_event_id?: string | null
          provider_order_id?: string | null
          provider_payment_id?: string | null
          razorpay_event_id: string
        }
        Update: {
          created_at?: string
          event_type?: string
          id?: string
          payload?: NonNullable<Json>
          processed?: boolean
          processed_at?: string | null
          processing_error?: string | null
          processing_status?: string
          provider?: string
          provider_event_id?: string | null
          provider_order_id?: string | null
          provider_payment_id?: string | null
          razorpay_event_id?: string
        }
        Relationships: []
      }
      plan_promotions: {
        Row: {
          active: boolean
          billing_interval: string
          created_at: string
          ends_at: string | null
          id: string
          intro_period_months: number | null
          label: string
          metadata: NonNullable<Json>
          plan_tier: string
          price_cents: number
          starts_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          billing_interval: string
          created_at?: string
          ends_at?: string | null
          id?: string
          intro_period_months?: number | null
          label: string
          metadata?: NonNullable<Json>
          plan_tier: string
          price_cents: number
          starts_at?: string | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          billing_interval?: string
          created_at?: string
          ends_at?: string | null
          id?: string
          intro_period_months?: number | null
          label?: string
          metadata?: NonNullable<Json>
          plan_tier?: string
          price_cents?: number
          starts_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "plan_promotions_plan_tier_fkey"
            columns: ["plan_tier"]
            isOneToOne: false
            referencedRelation: "membership_entitlements"
            referencedColumns: ["tier"]
          },
          {
            foreignKeyName: "plan_promotions_plan_tier_fkey"
            columns: ["plan_tier"]
            isOneToOne: false
            referencedRelation: "subscription_plans"
            referencedColumns: ["tier"]
          },
        ]
      }
      platform_settings: {
        Row: {
          key: string
          updated_at: string
          updated_by: string | null
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      profile_preferences: {
        Row: {
          interests: string[]
          locale: string
          motion_pref: string
          skill_level: string | null
          toggles: NonNullable<Json>
          units_pref: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          interests?: string[]
          locale?: string
          motion_pref?: string
          skill_level?: string | null
          toggles?: NonNullable<Json>
          units_pref?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          interests?: string[]
          locale?: string
          motion_pref?: string
          skill_level?: string | null
          toggles?: NonNullable<Json>
          units_pref?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          age_bracket: string
          avatar_id: string | null
          avatar_url: string | null
          bio: string | null
          country_code: string | null
          created_at: string
          date_of_birth: string | null
          display_name: string | null
          id: string
          status: string
          updated_at: string
          username: string | null
        }
        ComputedFields: never
        Insert: {
          age_bracket?: string
          avatar_id?: string | null
          avatar_url?: string | null
          bio?: string | null
          country_code?: string | null
          created_at?: string
          date_of_birth?: string | null
          display_name?: string | null
          id: string
          status?: string
          updated_at?: string
          username?: string | null
        }
        Update: {
          age_bracket?: string
          avatar_id?: string | null
          avatar_url?: string | null
          bio?: string | null
          country_code?: string | null
          created_at?: string
          date_of_birth?: string | null
          display_name?: string | null
          id?: string
          status?: string
          updated_at?: string
          username?: string | null
        }
        Relationships: []
      }
      pvp_participants: {
        Row: {
          attempt_id: string | null
          best_streak: number | null
          correct: number | null
          credits_earned: number | null
          duration_ms: number | null
          finish_rank: number | null
          id: string
          is_ready: boolean
          joined_at: string
          last_seen_at: string
          left_at: string | null
          ready_at: string | null
          room_id: string
          score: number | null
          submitted_at: string | null
          total: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attempt_id?: string | null
          best_streak?: number | null
          correct?: number | null
          credits_earned?: number | null
          duration_ms?: number | null
          finish_rank?: number | null
          id?: string
          is_ready?: boolean
          joined_at?: string
          last_seen_at?: string
          left_at?: string | null
          ready_at?: string | null
          room_id: string
          score?: number | null
          submitted_at?: string | null
          total?: number | null
          user_id: string
        }
        Update: {
          attempt_id?: string | null
          best_streak?: number | null
          correct?: number | null
          credits_earned?: number | null
          duration_ms?: number | null
          finish_rank?: number | null
          id?: string
          is_ready?: boolean
          joined_at?: string
          last_seen_at?: string
          left_at?: string | null
          ready_at?: string | null
          room_id?: string
          score?: number | null
          submitted_at?: string | null
          total?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pvp_participants_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "pvp_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      pvp_rooms: {
        Row: {
          active_player_count: number | null
          completed_at: string | null
          created_at: string
          first_finished_at: string | null
          first_finisher_user_id: string | null
          host_user_id: string
          id: string
          max_players: number
          min_players: number
          quiz_id: string
          rankings_finalized_at: string | null
          rewards_settled_at: string | null
          room_code: string
          room_mode: Database["public"]["Enums"]["room_mode"]
          started_at: string | null
          status: Database["public"]["Enums"]["pvp_room_status"]
          winner_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          active_player_count?: number | null
          completed_at?: string | null
          created_at?: string
          first_finished_at?: string | null
          first_finisher_user_id?: string | null
          host_user_id: string
          id?: string
          max_players?: number
          min_players?: number
          quiz_id: string
          rankings_finalized_at?: string | null
          rewards_settled_at?: string | null
          room_code: string
          room_mode?: Database["public"]["Enums"]["room_mode"]
          started_at?: string | null
          status?: Database["public"]["Enums"]["pvp_room_status"]
          winner_user_id?: string | null
        }
        Update: {
          active_player_count?: number | null
          completed_at?: string | null
          created_at?: string
          first_finished_at?: string | null
          first_finisher_user_id?: string | null
          host_user_id?: string
          id?: string
          max_players?: number
          min_players?: number
          quiz_id?: string
          rankings_finalized_at?: string | null
          rewards_settled_at?: string | null
          room_code?: string
          room_mode?: Database["public"]["Enums"]["room_mode"]
          started_at?: string | null
          status?: Database["public"]["Enums"]["pvp_room_status"]
          winner_user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pvp_rooms_quiz_id_fkey"
            columns: ["quiz_id"]
            isOneToOne: false
            referencedRelation: "quizzes"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_attempts: {
        Row: {
          attempt_id: string
          best_streak: number
          completed_at: string
          correct: number
          credits_earned: number
          duration_ms: number
          id: string
          mode: string
          quiz_id: string
          score: number
          total: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attempt_id?: string
          best_streak?: number
          completed_at?: string
          correct: number
          credits_earned?: number
          duration_ms: number
          id?: string
          mode: string
          quiz_id: string
          score: number
          total: number
          user_id: string
        }
        Update: {
          attempt_id?: string
          best_streak?: number
          completed_at?: string
          correct?: number
          credits_earned?: number
          duration_ms?: number
          id?: string
          mode?: string
          quiz_id?: string
          score?: number
          total?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quiz_attempts_quiz_id_fkey"
            columns: ["quiz_id"]
            isOneToOne: false
            referencedRelation: "quizzes"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_lifeline_activations: {
        Row: {
          attempt_id: string
          created_at: string
          id: string
          question_id: string
          quiz_id: string
          revealed_options: NonNullable<Json>
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attempt_id: string
          created_at?: string
          id?: string
          question_id: string
          quiz_id: string
          revealed_options?: NonNullable<Json>
          user_id: string
        }
        Update: {
          attempt_id?: string
          created_at?: string
          id?: string
          question_id?: string
          quiz_id?: string
          revealed_options?: NonNullable<Json>
          user_id?: string
        }
        Relationships: []
      }
      quiz_questions: {
        Row: {
          accepted: string[] | null
          answer_bool: boolean | null
          answer_id: string | null
          answer_ids: string[] | null
          board_art: string | null
          explanation: string | null
          id: string
          items: string[] | null
          media: Json | null
          options: Json | null
          placeholder: string | null
          position: number
          prompt: string
          quiz_id: string
          regions: Json | null
          targets: string[] | null
          type: Database["public"]["Enums"]["question_type"]
        }
        ComputedFields: never
        Insert: {
          accepted?: string[] | null
          answer_bool?: boolean | null
          answer_id?: string | null
          answer_ids?: string[] | null
          board_art?: string | null
          explanation?: string | null
          id?: string
          items?: string[] | null
          media?: Json | null
          options?: Json | null
          placeholder?: string | null
          position: number
          prompt: string
          quiz_id: string
          regions?: Json | null
          targets?: string[] | null
          type: Database["public"]["Enums"]["question_type"]
        }
        Update: {
          accepted?: string[] | null
          answer_bool?: boolean | null
          answer_id?: string | null
          answer_ids?: string[] | null
          board_art?: string | null
          explanation?: string | null
          id?: string
          items?: string[] | null
          media?: Json | null
          options?: Json | null
          placeholder?: string | null
          position?: number
          prompt?: string
          quiz_id?: string
          regions?: Json | null
          targets?: string[] | null
          type?: Database["public"]["Enums"]["question_type"]
        }
        Relationships: [
          {
            foreignKeyName: "quiz_questions_quiz_id_fkey"
            columns: ["quiz_id"]
            isOneToOne: false
            referencedRelation: "quizzes"
            referencedColumns: ["id"]
          },
        ]
      }
      quizzes: {
        Row: {
          art: string
          category_id: string
          created_at: string
          creator: string
          description: string | null
          difficulty: string
          id: string
          is_published: boolean
          language: string
          min_access_tier: string | null
          minutes: number
          play_enabled: boolean
          play_suspended_reason: string | null
          reward_credits: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          art: string
          category_id: string
          created_at?: string
          creator: string
          description?: string | null
          difficulty: string
          id: string
          is_published?: boolean
          language?: string
          min_access_tier?: string | null
          minutes?: number
          play_enabled?: boolean
          play_suspended_reason?: string | null
          reward_credits?: number
          title: string
          updated_at?: string
        }
        Update: {
          art?: string
          category_id?: string
          created_at?: string
          creator?: string
          description?: string | null
          difficulty?: string
          id?: string
          is_published?: boolean
          language?: string
          min_access_tier?: string | null
          minutes?: number
          play_enabled?: boolean
          play_suspended_reason?: string | null
          reward_credits?: number
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "quizzes_min_access_tier_fkey"
            columns: ["min_access_tier"]
            isOneToOne: false
            referencedRelation: "membership_entitlements"
            referencedColumns: ["tier"]
          },
          {
            foreignKeyName: "quizzes_min_access_tier_fkey"
            columns: ["min_access_tier"]
            isOneToOne: false
            referencedRelation: "subscription_plans"
            referencedColumns: ["tier"]
          },
        ]
      }
      reward_alert_events: {
        Row: {
          admin_reviewed_at: string | null
          created_at: string
          credit_balance: number
          credits_remaining: number
          delivery_status: string
          event_type: string
          id: string
          metadata: NonNullable<Json>
          new_state: string | null
          popup_acknowledged_at: string | null
          previous_state: string | null
          required_credits: number
          reward_name: string
          reward_slug: string
          store_product_id: string
          threshold_cycle: number
          user_id: string
          user_notification_id: string | null
        }
        ComputedFields: never
        Insert: {
          admin_reviewed_at?: string | null
          created_at?: string
          credit_balance: number
          credits_remaining: number
          delivery_status?: string
          event_type: string
          id?: string
          metadata?: NonNullable<Json>
          new_state?: string | null
          popup_acknowledged_at?: string | null
          previous_state?: string | null
          required_credits: number
          reward_name: string
          reward_slug: string
          store_product_id: string
          threshold_cycle?: number
          user_id: string
          user_notification_id?: string | null
        }
        Update: {
          admin_reviewed_at?: string | null
          created_at?: string
          credit_balance?: number
          credits_remaining?: number
          delivery_status?: string
          event_type?: string
          id?: string
          metadata?: NonNullable<Json>
          new_state?: string | null
          popup_acknowledged_at?: string | null
          previous_state?: string | null
          required_credits?: number
          reward_name?: string
          reward_slug?: string
          store_product_id?: string
          threshold_cycle?: number
          user_id?: string
          user_notification_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reward_alert_events_store_product_id_fkey"
            columns: ["store_product_id"]
            isOneToOne: false
            referencedRelation: "store_products"
            referencedColumns: ["id"]
          },
        ]
      }
      reward_proximity_tracking: {
        Row: {
          credit_balance: number
          credits_remaining: number
          near_cycle: number
          proximity_state: string
          required_credits: number
          store_product_id: string
          unlock_generation: number
          unlock_notified: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          credit_balance?: number
          credits_remaining?: number
          near_cycle?: number
          proximity_state: string
          required_credits: number
          store_product_id: string
          unlock_generation?: number
          unlock_notified?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          credit_balance?: number
          credits_remaining?: number
          near_cycle?: number
          proximity_state?: string
          required_credits?: number
          store_product_id?: string
          unlock_generation?: number
          unlock_notified?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reward_proximity_tracking_store_product_id_fkey"
            columns: ["store_product_id"]
            isOneToOne: false
            referencedRelation: "store_products"
            referencedColumns: ["id"]
          },
        ]
      }
      shipping_zone_methods: {
        Row: {
          carrier: string | null
          display_order: number
          estimated_days_max: number
          estimated_days_min: number
          id: string
          label: string
          method_id: string
          note: string
          price_minor: number
          trackable: boolean
          zone_id: string
        }
        ComputedFields: never
        Insert: {
          carrier?: string | null
          display_order?: number
          estimated_days_max?: number
          estimated_days_min?: number
          id?: string
          label: string
          method_id: string
          note?: string
          price_minor?: number
          trackable?: boolean
          zone_id: string
        }
        Update: {
          carrier?: string | null
          display_order?: number
          estimated_days_max?: number
          estimated_days_min?: number
          id?: string
          label?: string
          method_id?: string
          note?: string
          price_minor?: number
          trackable?: boolean
          zone_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shipping_zone_methods_zone_id_fkey"
            columns: ["zone_id"]
            isOneToOne: false
            referencedRelation: "shipping_zones"
            referencedColumns: ["id"]
          },
        ]
      }
      shipping_zones: {
        Row: {
          countries: string[]
          created_at: string
          currency_code: string
          disabled_reason: string | null
          enabled: boolean
          free_shipping_threshold_minor: number
          id: string
          name: string
          operations_notes: string | null
          supports_digital: boolean
          supports_physical: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          countries?: string[]
          created_at?: string
          currency_code: string
          disabled_reason?: string | null
          enabled?: boolean
          free_shipping_threshold_minor?: number
          id: string
          name: string
          operations_notes?: string | null
          supports_digital?: boolean
          supports_physical?: boolean
          updated_at?: string
        }
        Update: {
          countries?: string[]
          created_at?: string
          currency_code?: string
          disabled_reason?: string | null
          enabled?: boolean
          free_shipping_threshold_minor?: number
          id?: string
          name?: string
          operations_notes?: string | null
          supports_digital?: boolean
          supports_physical?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "shipping_zones_currency_code_fkey"
            columns: ["currency_code"]
            isOneToOne: false
            referencedRelation: "payment_currencies"
            referencedColumns: ["code"]
          },
        ]
      }
      store_order_lines: {
        Row: {
          created_at: string
          fulfillment_type: Database["public"]["Enums"]["store_product_fulfillment_type"]
          id: string
          line_credits: number
          metadata: NonNullable<Json>
          order_id: string
          product_id: string | null
          product_name: string
          product_slug: string
          quantity: number
          unit_credits: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          fulfillment_type: Database["public"]["Enums"]["store_product_fulfillment_type"]
          id?: string
          line_credits: number
          metadata?: NonNullable<Json>
          order_id: string
          product_id?: string | null
          product_name: string
          product_slug: string
          quantity: number
          unit_credits: number
        }
        Update: {
          created_at?: string
          fulfillment_type?: Database["public"]["Enums"]["store_product_fulfillment_type"]
          id?: string
          line_credits?: number
          metadata?: NonNullable<Json>
          order_id?: string
          product_id?: string | null
          product_name?: string
          product_slug?: string
          quantity?: number
          unit_credits?: number
        }
        Relationships: [
          {
            foreignKeyName: "store_order_lines_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "store_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_order_lines_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "store_products"
            referencedColumns: ["id"]
          },
        ]
      }
      store_orders: {
        Row: {
          created_at: string
          credits_total: number
          id: string
          idempotency_key: string
          metadata: NonNullable<Json>
          placed_at: string | null
          status: Database["public"]["Enums"]["store_order_status"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          credits_total: number
          id?: string
          idempotency_key: string
          metadata?: NonNullable<Json>
          placed_at?: string | null
          status?: Database["public"]["Enums"]["store_order_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          credits_total?: number
          id?: string
          idempotency_key?: string
          metadata?: NonNullable<Json>
          placed_at?: string | null
          status?: Database["public"]["Enums"]["store_order_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      store_products: {
        Row: {
          active: boolean
          created_at: string
          credit_price: number
          description: string
          fulfillment_type: Database["public"]["Enums"]["store_product_fulfillment_type"]
          id: string
          metadata: NonNullable<Json>
          name: string
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          credit_price: number
          description?: string
          fulfillment_type?: Database["public"]["Enums"]["store_product_fulfillment_type"]
          id?: string
          metadata?: NonNullable<Json>
          name: string
          slug: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          credit_price?: number
          description?: string
          fulfillment_type?: Database["public"]["Enums"]["store_product_fulfillment_type"]
          id?: string
          metadata?: NonNullable<Json>
          name?: string
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      subscription_plans: {
        Row: {
          active: boolean
          annual_price_cents: number | null
          created_at: string
          credit_rollover_months: number
          display_name: string
          gstore_discount_bps: number
          is_creator_plan: boolean
          metadata: NonNullable<Json>
          monthly_credit_grant: number
          monthly_price_cents: number
          monthly_quiz_limit: number | null
          multiplayer_limit: number | null
          pvp_limit: number | null
          rollover_tier_key: string
          solo_quiz_limit: number | null
          tier: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          annual_price_cents?: number | null
          created_at?: string
          credit_rollover_months?: number
          display_name: string
          gstore_discount_bps?: number
          is_creator_plan?: boolean
          metadata?: NonNullable<Json>
          monthly_credit_grant?: number
          monthly_price_cents?: number
          monthly_quiz_limit?: number | null
          multiplayer_limit?: number | null
          pvp_limit?: number | null
          rollover_tier_key: string
          solo_quiz_limit?: number | null
          tier: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          annual_price_cents?: number | null
          created_at?: string
          credit_rollover_months?: number
          display_name?: string
          gstore_discount_bps?: number
          is_creator_plan?: boolean
          metadata?: NonNullable<Json>
          monthly_credit_grant?: number
          monthly_price_cents?: number
          monthly_quiz_limit?: number | null
          multiplayer_limit?: number | null
          pvp_limit?: number | null
          rollover_tier_key?: string
          solo_quiz_limit?: number | null
          tier?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscription_plans_rollover_tier_key_fkey"
            columns: ["rollover_tier_key"]
            isOneToOne: false
            referencedRelation: "credit_plan_rollover_config"
            referencedColumns: ["plan_tier"]
          },
        ]
      }
      subscription_provider_mappings: {
        Row: {
          billing_path: string
          created_at: string
          id: string
          payment_environment: string
          provider: string
          provider_customer_id: string | null
          provider_subscription_id: string | null
          subscription_id: string
        }
        ComputedFields: never
        Insert: {
          billing_path?: string
          created_at?: string
          id?: string
          payment_environment?: string
          provider: string
          provider_customer_id?: string | null
          provider_subscription_id?: string | null
          subscription_id: string
        }
        Update: {
          billing_path?: string
          created_at?: string
          id?: string
          payment_environment?: string
          provider?: string
          provider_customer_id?: string | null
          provider_subscription_id?: string | null
          subscription_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscription_provider_mappings_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "user_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      subscription_renewal_records: {
        Row: {
          amount_minor: number
          billing_path: string
          created_at: string
          id: string
          period_key: string
          provider: string
          provider_payment_id: string | null
          status: string
          subscription_id: string
        }
        ComputedFields: never
        Insert: {
          amount_minor?: number
          billing_path: string
          created_at?: string
          id?: string
          period_key: string
          provider: string
          provider_payment_id?: string | null
          status: string
          subscription_id: string
        }
        Update: {
          amount_minor?: number
          billing_path?: string
          created_at?: string
          id?: string
          period_key?: string
          provider?: string
          provider_payment_id?: string | null
          status?: string
          subscription_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscription_renewal_records_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "user_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      support_ticket_messages: {
        Row: {
          author_id: string | null
          body: string
          created_at: string
          id: string
          is_internal: boolean
          ticket_id: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          body: string
          created_at?: string
          id?: string
          is_internal?: boolean
          ticket_id: string
        }
        Update: {
          author_id?: string | null
          body?: string
          created_at?: string
          id?: string
          is_internal?: boolean
          ticket_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_ticket_messages_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "support_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      support_tickets: {
        Row: {
          assigned_to: string | null
          channel: string
          created_at: string
          id: string
          priority: string
          requester_email: string
          requester_id: string | null
          status: string
          subject: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          channel?: string
          created_at?: string
          id?: string
          priority?: string
          requester_email?: string
          requester_id?: string | null
          status?: string
          subject: string
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          channel?: string
          created_at?: string
          id?: string
          priority?: string
          requester_email?: string
          requester_id?: string | null
          status?: string
          subject?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_app_notifications: {
        Row: {
          body: string
          category: string
          created_at: string
          id: string
          link_path: string | null
          metadata: NonNullable<Json>
          read_at: string | null
          source_event_id: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          category?: string
          created_at?: string
          id?: string
          link_path?: string | null
          metadata?: NonNullable<Json>
          read_at?: string | null
          source_event_id?: string | null
          title: string
          user_id: string
        }
        Update: {
          body?: string
          category?: string
          created_at?: string
          id?: string
          link_path?: string | null
          metadata?: NonNullable<Json>
          read_at?: string | null
          source_event_id?: string | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_app_notifications_source_event_id_fkey"
            columns: ["source_event_id"]
            isOneToOne: false
            referencedRelation: "reward_alert_events"
            referencedColumns: ["id"]
          },
        ]
      }
      user_entitlements: {
        Row: {
          entitlement_type: string
          granted_at: string
          id: string
          metadata: NonNullable<Json>
          product_id: string | null
          product_slug: string
          source_order_id: string | null
          source_type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          entitlement_type: string
          granted_at?: string
          id?: string
          metadata?: NonNullable<Json>
          product_id?: string | null
          product_slug: string
          source_order_id?: string | null
          source_type: string
          user_id: string
        }
        Update: {
          entitlement_type?: string
          granted_at?: string
          id?: string
          metadata?: NonNullable<Json>
          product_id?: string | null
          product_slug?: string
          source_order_id?: string | null
          source_type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_entitlements_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "store_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_entitlements_source_order_id_fkey"
            columns: ["source_order_id"]
            isOneToOne: false
            referencedRelation: "store_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      user_library_bookmarks: {
        Row: {
          created_at: string
          resource_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          resource_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          resource_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_library_bookmarks_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "library_catalogue_resources"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_library_bookmarks_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "library_resources"
            referencedColumns: ["id"]
          },
        ]
      }
      user_library_likes: {
        Row: {
          created_at: string
          resource_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          resource_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          resource_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_library_likes_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "library_catalogue_resources"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_library_likes_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "library_resources"
            referencedColumns: ["id"]
          },
        ]
      }
      user_library_progress: {
        Row: {
          completed_at: string | null
          progress_percent: number
          resource_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          progress_percent?: number
          resource_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          progress_percent?: number
          resource_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_library_progress_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "library_catalogue_resources"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_library_progress_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "library_resources"
            referencedColumns: ["id"]
          },
        ]
      }
      user_library_view_dedupe: {
        Row: {
          last_counted_at: string
          resource_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          last_counted_at: string
          resource_id: string
          user_id: string
        }
        Update: {
          last_counted_at?: string
          resource_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_library_view_dedupe_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "library_catalogue_resources"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_library_view_dedupe_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "library_resources"
            referencedColumns: ["id"]
          },
        ]
      }
      user_progression: {
        Row: {
          credits: number
          credits_month_key: string | null
          current_streak: number
          last_played_date: string | null
          level: number
          longest_streak: number
          total_answered: number
          total_correct: number
          total_quizzes: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          credits?: number
          credits_month_key?: string | null
          current_streak?: number
          last_played_date?: string | null
          level?: number
          longest_streak?: number
          total_answered?: number
          total_correct?: number
          total_quizzes?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          credits?: number
          credits_month_key?: string | null
          current_streak?: number
          last_played_date?: string | null
          level?: number
          longest_streak?: number
          total_answered?: number
          total_correct?: number
          total_quizzes?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_subscriptions: {
        Row: {
          billing_interval: string
          billing_path: string
          billing_provider_price_id: string | null
          cancel_at_period_end: boolean
          cancelled_at: string | null
          charge_currency: string | null
          created_at: string
          current_period_end: string | null
          current_period_start: string
          current_price_snapshot_id: string | null
          id: string
          intro_cycles_completed: number
          intro_cycles_total: number | null
          last_provider_payment_id: string | null
          metadata: NonNullable<Json>
          next_billing_at: string | null
          plan_promotion_id: string | null
          plan_tier: string
          provider_customer_id: string | null
          provider_last_event_at: string | null
          provider_last_event_id: string | null
          provider_name: string | null
          provider_subscription_id: string | null
          started_at: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          billing_interval?: string
          billing_path?: string
          billing_provider_price_id?: string | null
          cancel_at_period_end?: boolean
          cancelled_at?: string | null
          charge_currency?: string | null
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string
          current_price_snapshot_id?: string | null
          id?: string
          intro_cycles_completed?: number
          intro_cycles_total?: number | null
          last_provider_payment_id?: string | null
          metadata?: NonNullable<Json>
          next_billing_at?: string | null
          plan_promotion_id?: string | null
          plan_tier: string
          provider_customer_id?: string | null
          provider_last_event_at?: string | null
          provider_last_event_id?: string | null
          provider_name?: string | null
          provider_subscription_id?: string | null
          started_at?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          billing_interval?: string
          billing_path?: string
          billing_provider_price_id?: string | null
          cancel_at_period_end?: boolean
          cancelled_at?: string | null
          charge_currency?: string | null
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string
          current_price_snapshot_id?: string | null
          id?: string
          intro_cycles_completed?: number
          intro_cycles_total?: number | null
          last_provider_payment_id?: string | null
          metadata?: NonNullable<Json>
          next_billing_at?: string | null
          plan_promotion_id?: string | null
          plan_tier?: string
          provider_customer_id?: string | null
          provider_last_event_at?: string | null
          provider_last_event_id?: string | null
          provider_name?: string | null
          provider_subscription_id?: string | null
          started_at?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_subscriptions_billing_provider_price_id_fkey"
            columns: ["billing_provider_price_id"]
            isOneToOne: false
            referencedRelation: "billing_provider_prices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_subscriptions_current_price_snapshot_id_fkey"
            columns: ["current_price_snapshot_id"]
            isOneToOne: false
            referencedRelation: "billing_price_snapshots"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_subscriptions_plan_promotion_id_fkey"
            columns: ["plan_promotion_id"]
            isOneToOne: false
            referencedRelation: "plan_promotions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_subscriptions_plan_tier_fkey"
            columns: ["plan_tier"]
            isOneToOne: false
            referencedRelation: "membership_entitlements"
            referencedColumns: ["tier"]
          },
          {
            foreignKeyName: "user_subscriptions_plan_tier_fkey"
            columns: ["plan_tier"]
            isOneToOne: false
            referencedRelation: "subscription_plans"
            referencedColumns: ["tier"]
          },
        ]
      }
    }
    Views: {
      library_catalogue_resources: {
        Row: {
          author_handle: string | null
          bookmark_count: number | null
          continent: string | null
          cover_art_key: string | null
          cover_label: string | null
          dek: string | null
          difficulty: Database["public"]["Enums"]["library_difficulty"] | null
          featured: boolean | null
          id: string | null
          language: string | null
          like_count: number | null
          min_access_tier: string | null
          published_at: string | null
          read_time_minutes: number | null
          resource_kind:
            | Database["public"]["Enums"]["library_resource_kind"]
            | null
          search_vector: unknown
          slug: string | null
          status: Database["public"]["Enums"]["library_resource_status"] | null
          subject_category: string | null
          tags: string[] | null
          title: string | null
          view_count: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "library_resources_author_handle_fkey"
            columns: ["author_handle"]
            isOneToOne: false
            referencedRelation: "library_creators"
            referencedColumns: ["handle"]
          },
          {
            foreignKeyName: "library_resources_min_access_tier_fkey"
            columns: ["min_access_tier"]
            isOneToOne: false
            referencedRelation: "membership_entitlements"
            referencedColumns: ["tier"]
          },
          {
            foreignKeyName: "library_resources_min_access_tier_fkey"
            columns: ["min_access_tier"]
            isOneToOne: false
            referencedRelation: "subscription_plans"
            referencedColumns: ["tier"]
          },
        ]
      }
      membership_entitlements: {
        Row: {
          advanced_analytics: boolean | null
          all_atlases: boolean | null
          creator_studio: boolean | null
          credit_rollover_months: number | null
          display_name: string | null
          gstore_discount_bps: number | null
          library_access: string | null
          member_challenges: boolean | null
          monthly_credit_grant: number | null
          monthly_quiz_limit: number | null
          multiplayer_access: boolean | null
          multiplayer_limit: number | null
          pvp_access: boolean | null
          pvp_limit: number | null
          solo_quiz_limit: number | null
          tier: string | null
        }
        ComputedFields: never
        Insert: {
          advanced_analytics?: never
          all_atlases?: never
          creator_studio?: never
          credit_rollover_months?: number | null
          display_name?: string | null
          gstore_discount_bps?: number | null
          library_access?: never
          member_challenges?: never
          monthly_credit_grant?: number | null
          monthly_quiz_limit?: number | null
          multiplayer_access?: never
          multiplayer_limit?: number | null
          pvp_access?: never
          pvp_limit?: number | null
          solo_quiz_limit?: number | null
          tier?: string | null
        }
        Update: {
          advanced_analytics?: never
          all_atlases?: never
          creator_studio?: never
          credit_rollover_months?: number | null
          display_name?: string | null
          gstore_discount_bps?: number | null
          library_access?: never
          member_challenges?: never
          monthly_credit_grant?: number | null
          monthly_quiz_limit?: number | null
          multiplayer_access?: never
          multiplayer_limit?: number | null
          pvp_access?: never
          pvp_limit?: number | null
          solo_quiz_limit?: number | null
          tier?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      _lib_dyk: { Args: { _text: string }; Returns: Json }
      _lib_facts: { Args: { _facts: Json; _title: string }; Returns: Json }
      _lib_h: { Args: { _text: string }; Returns: Json }
      _lib_list: { Args: { _items: string[] }; Returns: Json }
      _lib_p: { Args: { _text: string }; Returns: Json }
      acknowledge_reward_unlock_popup: {
        Args: { p_event_id: string }
        Returns: boolean
      }
      activate_emoji_quiz_lifeline: {
        Args: {
          p_attempt_id: string
          p_play_mode?: string
          p_question_id: string
          p_quiz_id: string
        }
        Returns: Json
      }
      admin_adjust_credits: {
        Args: {
          _amount: number
          _note?: string
          _reason: string
          _user_id: string
        }
        Returns: Json
      }
      admin_dashboard_metrics: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      admin_dashboard_metrics_for_range: {
        Args: { _from: string; _to: string }
        Returns: Json
      }
      admin_ensure_gstore_fulfillment_catalog_rows: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      admin_get_gstore_order_shipping_detail: {
        Args: { p_order_id: string }
        Returns: Json
      }
      admin_growth_series: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_growth_series_for_range: {
        Args: { _from: string; _to: string }
        Returns: Json
      }
      admin_gstore_shipment_action: {
        Args: { p_action: string; p_order_id: string; p_payload?: Json }
        Returns: Json
      }
      admin_list_directory: {
        Args: Record<PropertyKey, never>
        Returns: {
          age_bracket: string
          avatar_url: string
          bio: string
          country_code: string
          created_at: string
          credits: number
          current_streak: number
          display_name: string
          email: string
          id: string
          last_played_date: string
          last_sign_in_at: string
          level: number
          plan_tier: string
          roles: Database["public"]["Enums"]["app_role"][]
          status: string
          subscription_status: string
          total_quizzes: number
          username: string
          xp: number
        }[]
      }
      admin_list_gstore_shipping_logistics_catalog: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      admin_list_gstore_shipping_summaries: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      admin_list_library_access: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      admin_list_membership_challenges: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      admin_list_membership_emails: {
        Args: { _limit?: number; _status?: string }
        Returns: Json
      }
      admin_list_memberships: {
        Args: { _status?: string; _tier?: string }
        Returns: Json
      }
      admin_list_smart_reward_alerts: {
        Args: {
          _from?: string
          _limit?: number
          _reward_slug?: string
          _status?: string
          _to?: string
          _user_query?: string
        }
        Returns: Json
      }
      admin_mark_smart_reward_alert_reviewed: {
        Args: { p_event_id: string }
        Returns: boolean
      }
      admin_set_library_resource_tier: {
        Args: { _min_access_tier: string; _resource_id: string }
        Returns: Json
      }
      admin_set_platform_setting: {
        Args: { _key: string; _value: Json }
        Returns: Json
      }
      admin_set_profile_status: {
        Args: { _status: string; _user_id: string }
        Returns: Json
      }
      admin_set_user_role: {
        Args: {
          _grant: boolean
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: Json
      }
      admin_smart_reward_alerts_summary: {
        Args: { _from?: string; _to?: string }
        Returns: Json
      }
      admin_update_gstore_order: {
        Args: {
          p_order_id: string
          p_order_status?: string
          p_tracking_number?: string
        }
        Returns: Json
      }
      admin_update_plan_entitlements: {
        Args: {
          _credit_rollover_months: number
          _gstore_discount_bps: number
          _monthly_credit_grant: number
          _monthly_quiz_limit: number
          _multiplayer_limit: number
          _pvp_limit: number
          _solo_quiz_limit: number
          _tier: string
        }
        Returns: Json
      }
      admin_update_profile_fields: {
        Args: {
          _bio?: string
          _country_code?: string
          _display_name?: string
          _user_id: string
        }
        Returns: Json
      }
      admin_upsert_gstore_product_fulfillment: {
        Args: {
          p_admin_notes?: string
          p_breadth_cm?: number
          p_height_cm?: number
          p_hsn_code?: string
          p_length_cm?: number
          p_product_slug: string
          p_requires_shipping?: boolean
          p_weight_g?: number
        }
        Returns: Json
      }
      admin_upsert_membership_challenge: {
        Args: {
          _description: string
          _ends_at: string
          _id: string
          _min_access_tier: string
          _reward_config: Json
          _reward_credits: number
          _slug: string
          _starts_at: string
          _status: string
          _title: string
        }
        Returns: Json
      }
      admin_write_audit_log: {
        Args: {
          _action: string
          _entity_id?: string
          _entity_type: string
          _metadata?: Json
          _outcome?: string
        }
        Returns: string
      }
      advance_draw_room_turn_index: {
        Args: { _room_id: string }
        Returns: undefined
      }
      advance_draw_turn: { Args: { _room_id: string }; Returns: Json }
      advance_imp_phase: { Args: { _room_id: string }; Returns: Json }
      append_credit_ledger_entry: {
        Args: {
          _amount: number
          _earned_at?: string
          _entry_type: string
          _idempotency_key: string
          _metadata?: Json
          _month_key?: string
          _plan_tier?: string
          _reference_id?: string
          _reference_type?: string
          _user_id: string
        }
        Returns: string
      }
      apply_admin_email_role_grants_for_user: {
        Args: { _user_id: string }
        Returns: undefined
      }
      apply_membership_checkout_billing_period: {
        Args: {
          p_billing_interval?: string
          p_period_anchor: string
          p_provider_payment_id: string
          p_subscription_id: string
        }
        Returns: undefined
      }
      apply_razorpay_subscription_event: {
        Args: {
          p_event_type: string
          p_internal_subscription_id?: string
          p_period_key?: string
          p_provider_payment_id?: string
          p_provider_subscription_id: string
        }
        Returns: Json
      }
      apply_razorpay_upgrade_billing_period: {
        Args: {
          p_billing_interval: string
          p_period_anchor: string
          p_subscription_id: string
          p_upgrade_payment_id: string
        }
        Returns: undefined
      }
      apply_razorpay_upgrade_credit_delta: {
        Args: {
          p_current_monthly_grant: number
          p_from_tier: string
          p_invoice_number: string
          p_subscription_id: string
          p_target_monthly_grant: number
          p_target_rollover_tier: string
          p_to_tier: string
          p_upgrade_payment_id: string
          p_user_id: string
        }
        Returns: undefined
      }
      apply_user_progression_rewards: {
        Args: {
          _correct: number
          _credits_earned: number
          _earned_at?: string
          _ledger_entry_type?: string
          _ledger_idempotency_key?: string
          _ledger_reference_id?: string
          _ledger_reference_type?: string
          _month_key: string
          _total: number
          _user_id: string
        }
        Returns: Json
      }
      assert_new_membership_allowed: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      assert_quiz_quota_available: {
        Args: { _mode: string; _user_id: string }
        Returns: undefined
      }
      assign_random_quiz: {
        Args: { p_category_id: string; p_difficulty: string }
        Returns: Json
      }
      attach_gstore_provider_order: {
        Args: {
          p_order_id: string
          p_payment_id: string
          p_provider: string
          p_provider_order_id: string
        }
        Returns: undefined
      }
      attach_gstore_razorpay_order: {
        Args: {
          p_order_id: string
          p_payment_id: string
          p_provider_order_id: string
        }
        Returns: Json
      }
      attach_gstore_razorpay_order_guest: {
        Args: {
          p_guest_token: string
          p_order_id: string
          p_payment_id: string
          p_provider_order_id: string
        }
        Returns: Json
      }
      attach_razorpay_upgrade_order: {
        Args: { p_provider_order_id: string; p_upgrade_payment_id: string }
        Returns: Json
      }
      begin_draw_turn: { Args: { _room_id: string }; Returns: undefined }
      begin_mock_subscription: {
        Args: {
          p_base_amount_minor: number
          p_billing_interval: string
          p_charge_amount_minor: number
          p_gst_amount_minor: number
          p_idempotency_key: string
          p_plan_tier: string
        }
        Returns: Json
      }
      begin_mock_upgrade: {
        Args: {
          p_billing_interval: string
          p_idempotency_key: string
          p_target_plan_tier: string
        }
        Returns: Json
      }
      begin_provider_subscription: {
        Args: {
          p_base_amount_minor: number
          p_billing_interval: string
          p_billing_path?: string
          p_charge_amount_minor: number
          p_gst_amount_minor: number
          p_idempotency_key: string
          p_payment_environment?: string
          p_plan_tier: string
          p_provider: string
          p_provider_plan_id: string
          p_provider_subscription_id: string
        }
        Returns: Json
      }
      begin_razorpay_subscription: {
        Args: {
          p_base_amount_minor: number
          p_billing_interval: string
          p_charge_amount_minor: number
          p_gst_amount_minor: number
          p_idempotency_key: string
          p_plan_tier: string
          p_provider_plan_id: string
          p_provider_subscription_id: string
        }
        Returns: Json
      }
      begin_razorpay_upgrade: {
        Args: {
          p_billing_interval: string
          p_idempotency_key: string
          p_target_plan_tier: string
        }
        Returns: Json
      }
      build_draw_room_state: { Args: { _room_id: string }; Returns: Json }
      build_imp_room_state: { Args: { _room_id: string }; Returns: Json }
      build_multiplayer_room_state: {
        Args: { _room_id: string }
        Returns: Json
      }
      build_pvp_room_state: { Args: { _room_id: string }; Returns: Json }
      calculate_pvp_credit_award: {
        Args: {
          _month_key: string
          _player_a: string
          _player_b: string
          _room_id: string
        }
        Returns: Json
      }
      cancel_gstore_order: { Args: { p_order_id: string }; Returns: Json }
      cancel_mock_subscription: {
        Args: { p_subscription_id: string }
        Returns: Json
      }
      check_entitlement: { Args: { _feature: string }; Returns: boolean }
      choose_draw_word: {
        Args: { _turn_id: string; _word_id: string }
        Returns: Json
      }
      claim_match_first_finisher: {
        Args: { _room_id: string; _user_id: string }
        Returns: boolean
      }
      claim_payment_webhook_event: {
        Args: {
          p_event_type: string
          p_payload: Json
          p_razorpay_event_id: string
        }
        Returns: Json
      }
      claim_provider_webhook_event: {
        Args: {
          p_event_type: string
          p_payload: Json
          p_provider: string
          p_provider_event_id: string
        }
        Returns: Json
      }
      complete_membership_challenge: {
        Args: { _challenge_id: string }
        Returns: Json
      }
      complete_multiplayer_match_if_ready: {
        Args: { _room_id: string }
        Returns: undefined
      }
      complete_pvp_match_if_ready: {
        Args: { _room_id: string }
        Returns: undefined
      }
      compute_credit_expires_at: {
        Args: { _earned_at: string; _plan_tier: string }
        Returns: string
      }
      compute_membership_grant_period: {
        Args: { _at_time?: string; _subscription_id: string }
        Returns: {
          grant_period_end: string
          grant_period_start: string
        }[]
      }
      confirm_gstore_payment: {
        Args: {
          p_order_id: string
          p_outcome: string
          p_payment_id: string
          p_provider_order_id: string
          p_provider_payment_id: string
          p_provider_signature: string
        }
        Returns: Json
      }
      confirm_gstore_payment_guest: {
        Args: {
          p_guest_token: string
          p_order_id: string
          p_outcome: string
          p_payment_id: string
          p_provider_order_id: string
          p_provider_payment_id: string
          p_provider_signature: string
        }
        Returns: Json
      }
      confirm_mock_subscription: {
        Args: { p_outcome: string; p_subscription_id: string }
        Returns: Json
      }
      confirm_mock_upgrade: {
        Args: { p_outcome: string; p_upgrade_payment_id: string }
        Returns: Json
      }
      confirm_provider_subscription: {
        Args: {
          p_provider: string
          p_provider_payment_id: string
          p_provider_subscription_id: string
          p_subscription_id: string
        }
        Returns: Json
      }
      confirm_razorpay_subscription: {
        Args: {
          p_capture_at?: string
          p_provider_payment_id: string
          p_provider_subscription_id: string
          p_subscription_id: string
        }
        Returns: Json
      }
      confirm_razorpay_subscription_for_user: {
        Args: {
          p_capture_at?: string
          p_provider_payment_id: string
          p_provider_subscription_id: string
          p_subscription_id: string
          p_user_id: string
        }
        Returns: Json
      }
      confirm_razorpay_upgrade: {
        Args: {
          p_capture_at?: string
          p_provider_payment_id: string
          p_upgrade_payment_id: string
        }
        Returns: Json
      }
      confirm_razorpay_upgrade_for_user: {
        Args: {
          p_capture_at?: string
          p_provider_payment_id: string
          p_upgrade_payment_id: string
          p_user_id: string
        }
        Returns: Json
      }
      consume_quiz_quota: {
        Args: { _attempt_id: string; _mode: string; _user_id: string }
        Returns: Json
      }
      create_draw_room: {
        Args: {
          _categories: string[]
          _difficulty: string
          _max_players: number
          _rounds: number
          _turn_seconds?: number
        }
        Returns: Json
      }
      create_gstore_order: {
        Args: {
          p_customer_email: string
          p_customer_name: string
          p_customer_phone: string
          p_delivery_notes: string
          p_discount_minor: number
          p_idempotency_key: string
          p_is_mock?: boolean
          p_items: Json
          p_shipping_city: string
          p_shipping_country: string
          p_shipping_line1: string
          p_shipping_line2: string
          p_shipping_method: string
          p_shipping_minor: number
          p_shipping_name: string
          p_shipping_pincode: string
          p_shipping_state: string
          p_subtotal_minor: number
          p_tax_minor: number
          p_total_minor: number
        }
        Returns: Json
      }
      create_gstore_order_guest: {
        Args: {
          p_customer_email: string
          p_customer_name: string
          p_customer_phone: string
          p_delivery_notes: string
          p_discount_minor: number
          p_idempotency_key: string
          p_is_mock?: boolean
          p_items: Json
          p_shipping_city: string
          p_shipping_country: string
          p_shipping_line1: string
          p_shipping_line2: string
          p_shipping_method: string
          p_shipping_minor: number
          p_shipping_name: string
          p_shipping_pincode: string
          p_shipping_state: string
          p_subtotal_minor: number
          p_tax_minor: number
          p_total_minor: number
        }
        Returns: Json
      }
      create_imp_room: {
        Args: { _category?: string; _difficulty?: string; _max_players: number }
        Returns: Json
      }
      create_multiplayer_room: {
        Args: { _max_players: number; _quiz_id: string }
        Returns: Json
      }
      create_pvp_room: { Args: { _quiz_id: string }; Returns: Json }
      draw_mask_word: {
        Args: { _revealed_count: number; _turn_id: string; _word: string }
        Returns: string
      }
      draw_normalize_text: { Args: { _text: string }; Returns: string }
      ensure_membership_checkout_billing_period_for_payment: {
        Args: {
          p_provider_payment_id: string
          p_subscription_id: string
          p_user_id: string
        }
        Returns: Json
      }
      ensure_razorpay_upgrade_billing_period_for_payment: {
        Args: { p_upgrade_payment_id: string; p_user_id: string }
        Returns: Json
      }
      evaluate_membership_checkout_eligibility: {
        Args: { p_target_interval: string; p_target_tier: string }
        Returns: Json
      }
      evaluate_smart_reward_alerts: {
        Args: { p_balance?: number; p_user_id: string }
        Returns: undefined
      }
      fetch_draw_strokes_since: {
        Args: { _after_id?: number; _turn_id: string }
        Returns: {
          color: string | null
          created_at: string
          id: number
          kind: string
          points: Json | null
          room_id: string
          size: number | null
          tool: string | null
          turn_id: string
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "draw_strokes"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      finalize_imp_game: { Args: { _room_id: string }; Returns: undefined }
      finalize_multiplayer_rankings: {
        Args: { _room_id: string }
        Returns: undefined
      }
      fulfill_gstore_order_from_webhook: {
        Args: {
          p_gstore_order_id?: string
          p_gstore_payment_id?: string
          p_outcome?: string
          p_payment_method?: string
          p_provider_order_id: string
          p_provider_payment_id: string
        }
        Returns: Json
      }
      generate_draw_room_code: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      generate_imp_clue_order: {
        Args: { _room_id: string; _round: number }
        Returns: string[]
      }
      generate_imp_room_code: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      generate_pvp_room_code: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_gstore_membership_discount_bps: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      get_guest_order_detail: {
        Args: { p_guest_token: string; p_order_number: string }
        Returns: Json
      }
      get_imp_clue_order: {
        Args: {
          _room: Omit<
            Database["public"]["Tables"]["imp_rooms"]["Row"],
            Database["public"]["Tables"]["imp_rooms"]["ComputedFields"]
          >
        }
        Returns: string[]
      }
      get_my_invoices: { Args: Record<PropertyKey, never>; Returns: Json }
      get_my_membership: { Args: Record<PropertyKey, never>; Returns: Json }
      get_my_plan_tier: { Args: Record<PropertyKey, never>; Returns: Json }
      get_my_tester_status: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      get_remaining_quizzes: { Args: Record<PropertyKey, never>; Returns: Json }
      get_user_plan_tier: { Args: { _user_id: string }; Returns: string }
      grade_lifeline_mc_pick: {
        Args: { p_correct_option_id: string; p_options: Json; p_picked: string }
        Returns: boolean
      }
      grade_quiz_answer: {
        Args: {
          p_accepted: string[]
          p_answer_bool: boolean
          p_answer_id: string
          p_answer_ids: string[]
          p_skipped: boolean
          p_type: Database["public"]["Enums"]["question_type"]
          p_value: Json
        }
        Returns: boolean
      }
      grade_quiz_submission: {
        Args: {
          _answers: Json
          _attempt_id?: string
          _duration_ms: number
          _enforce_duration?: boolean
          _grading_user_id?: string
          _quiz_id: string
        }
        Returns: Json
      }
      grade_single_image_text_pick: {
        Args: { p_answer_id: string; p_options: Json; p_picked: string }
        Returns: boolean
      }
      grade_typed_lifeline_pick: {
        Args: { p_accepted: string[]; p_options: Json; p_picked: string }
        Returns: boolean
      }
      grant_credit_order_entitlements: {
        Args: { _order_id: string }
        Returns: Json
      }
      grant_membership_credits_for_period: {
        Args: { _grant_period_start: string; _subscription_id: string }
        Returns: Json
      }
      grant_membership_credits_for_user: {
        Args: { _user_id: string }
        Returns: Json
      }
      grant_razorpay_membership_credits: {
        Args: {
          p_billing_interval: string
          p_period_key: string
          p_plan_tier: string
          p_subscription_id: string
          p_user_id: string
        }
        Returns: boolean
      }
      gstore_credit_price_for_slug: {
        Args: { p_slug: string }
        Returns: number
      }
      gstore_discount_bps_for_tier: { Args: { _tier: string }; Returns: number }
      gstore_purchasable_physical_shipping_slugs: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      gstore_resolve_fulfillment_slug: {
        Args: { p_line_slug: string }
        Returns: string
      }
      gstore_retired_catalog_slugs: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      heal_missing_upgrade_billing_periods_for_user: {
        Args: { p_user_id?: string }
        Returns: Json
      }
      imp_chat_rows_for_room: { Args: { _room_id: string }; Returns: Json }
      insert_payment_audit_log: {
        Args: {
          p_amount_minor?: number
          p_billing_type: string
          p_currency?: string
          p_error?: string
          p_event: string
          p_metadata?: Json
          p_order_id?: string
          p_payment_id?: string
          p_provider: string
          p_provider_order_id?: string
          p_provider_payment_id?: string
          p_purpose: string
          p_success: boolean
          p_user_id?: string
        }
        Returns: string
      }
      is_admin: { Args: { _user_id?: string }; Returns: boolean }
      is_draw_room_participant: {
        Args: { _room_id: string; _user_id: string }
        Returns: boolean
      }
      is_imp_participant: {
        Args: { _room_id: string; _uid: string }
        Returns: boolean
      }
      is_membership_grant_eligible: {
        Args: {
          _at_time: string
          _monthly_credit_grant: number
          _period_end: string
          _period_start: string
          _status: string
        }
        Returns: boolean
      }
      is_pvp_room_participant: {
        Args: { _room_id: string; _user_id: string }
        Returns: boolean
      }
      is_super_admin: { Args: { _user_id?: string }; Returns: boolean }
      is_valid_imp_sticker_id: {
        Args: { _sticker_id: string }
        Returns: boolean
      }
      join_draw_room: { Args: { _room_code: string }; Returns: Json }
      join_imp_room: { Args: { _room_code: string }; Returns: Json }
      join_membership_challenge: {
        Args: { _challenge_id: string }
        Returns: Json
      }
      join_multiplayer_room: { Args: { _room_code: string }; Returns: Json }
      join_pvp_room: { Args: { _room_code: string }; Returns: Json }
      leave_draw_room: { Args: { _room_id: string }; Returns: Json }
      leave_imp_room: { Args: { _room_id: string }; Returns: Json }
      leave_multiplayer_room: { Args: { _room_id: string }; Returns: Json }
      leave_pvp_room: { Args: { _room_id: string }; Returns: Json }
      library_block_search_text: {
        Args: {
          _kind: Database["public"]["Enums"]["library_block_kind"]
          _payload: Json
        }
        Returns: string
      }
      library_media_collection_slug_from_path: {
        Args: { _object_name: string }
        Returns: string
      }
      library_media_creator_handle_from_path: {
        Args: { _object_name: string }
        Returns: string
      }
      library_media_resource_slug_from_path: {
        Args: { _object_name: string }
        Returns: string
      }
      library_refresh_resource_search_vector: {
        Args: { _resource_id: string }
        Returns: undefined
      }
      library_storage_object_is_public: {
        Args: { _object_name: string }
        Returns: boolean
      }
      library_storage_user_can_manage: {
        Args: { _object_name: string; _user_id?: string }
        Returns: boolean
      }
      library_tier_rank: { Args: { _tier: string }; Returns: number }
      library_user_can_access_resource: {
        Args: { _resource_id: string; _user_id?: string }
        Returns: boolean
      }
      library_user_curates_collection: {
        Args: { _collection_id: string; _user_id?: string }
        Returns: boolean
      }
      library_user_owns_creator_handle: {
        Args: { _handle: string; _user_id?: string }
        Returns: boolean
      }
      library_user_owns_resource: {
        Args: { _resource_id: string; _user_id?: string }
        Returns: boolean
      }
      list_pending_reward_unlock_popups: {
        Args: { p_limit?: number }
        Returns: {
          created_at: string
          credit_balance: number
          event_id: string
          required_credits: number
          reward_name: string
          reward_slug: string
        }[]
      }
      list_user_app_notifications: {
        Args: { p_limit?: number }
        Returns: {
          body: string
          category: string
          created_at: string
          id: string
          link_path: string | null
          metadata: NonNullable<Json>
          read_at: string | null
          source_event_id: string | null
          title: string
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "user_app_notifications"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      map_plan_tier_to_rollover_key: {
        Args: { _plan_tier: string }
        Returns: string
      }
      mark_payment_webhook_event: {
        Args: { p_error?: string; p_id: string; p_processed: boolean }
        Returns: undefined
      }
      mark_provider_payment_failed: {
        Args: {
          p_failure_reason: string
          p_provider: string
          p_subscription_id: string
        }
        Returns: Json
      }
      mark_stale_imp_players: { Args: { _room_id: string }; Returns: undefined }
      mark_user_app_notification_read: {
        Args: { p_notification_id: string }
        Returns: boolean
      }
      membership_billing_period_end: {
        Args: { p_billing_interval: string; p_period_start: string }
        Returns: string
      }
      membership_calendar_month_start: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      membership_grant_idempotency_key: {
        Args: { _grant_period_start: string; _subscription_id: string }
        Returns: string
      }
      membership_quiz_usage_snapshot: {
        Args: { _user_id: string }
        Returns: Json
      }
      multiplayer_completion_credit_amount: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      normalize_quiz_quota_mode: { Args: { _mode: string }; Returns: string }
      normalize_typed_answer: { Args: { p_text: string }; Returns: string }
      patch_payment_webhook_event_context: {
        Args: {
          p_id: string
          p_provider_order_id?: string
          p_provider_payment_id?: string
        }
        Returns: undefined
      }
      place_credit_order: {
        Args: { _idempotency_key: string; _lines: Json }
        Returns: Json
      }
      pvp_live_match_phase: {
        Args: {
          _active_count: number
          _finished_count: number
          _status: Database["public"]["Enums"]["pvp_room_status"]
        }
        Returns: string
      }
      pvp_live_participant_status: {
        Args: { _last_seen_at: string; _left_at: string; _submitted_at: string }
        Returns: string
      }
      quiz_user_can_access_quiz: {
        Args: { _quiz_id: string; _user_id?: string }
        Returns: boolean
      }
      reactivate_mock_subscription: {
        Args: { p_subscription_id: string }
        Returns: Json
      }
      reconcile_elapsed_subscriptions: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      reconcile_membership_credit_grants: {
        Args: { _limit?: number }
        Returns: Json
      }
      reconcile_user_credits: { Args: { _user_id: string }; Returns: number }
      record_gstore_membership_discount: {
        Args: {
          _discount_bps: number
          _discount_minor: number
          _order_id: string
          _plan_tier: string
          _subtotal_minor: number
          _user_id: string
        }
        Returns: string
      }
      record_library_view: { Args: { _resource_id: string }; Returns: Json }
      record_reward_claimed_alert: {
        Args: {
          p_product_id: string
          p_product_name: string
          p_product_slug: string
          p_user_id: string
        }
        Returns: undefined
      }
      release_membership_checkout_attempt: {
        Args: { p_reason?: string; p_subscription_id: string }
        Returns: Json
      }
      request_cancel_subscription: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      request_reactivate_subscription: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      require_admin: { Args: Record<PropertyKey, never>; Returns: string }
      require_super_admin: { Args: Record<PropertyKey, never>; Returns: string }
      resolve_product_entitlement_type: {
        Args: { _metadata: Json; _slug: string }
        Returns: string
      }
      resolve_user_subscription_tier: {
        Args: { _user_id: string }
        Returns: string
      }
      restart_draw_game: { Args: { _room_id: string }; Returns: Json }
      restart_imp_game: { Args: { _room_id: string }; Returns: Json }
      reward_proximity_classify: {
        Args: { p_balance: number; p_required: number }
        Returns: string
      }
      schedule_cancel_mock_subscription: {
        Args: { p_subscription_id: string }
        Returns: Json
      }
      seed_editorial_library_article: {
        Args: {
          _blocks: Json
          _category: string
          _continent: string
          _cover_label: string
          _dek: string
          _difficulty: Database["public"]["Enums"]["library_difficulty"]
          _min_tier: string
          _minutes: number
          _slug: string
          _tags: string[]
          _title: string
        }
        Returns: string
      }
      send_draw_message: {
        Args: { _message: string; _room_id: string }
        Returns: Json
      }
      send_imp_message: {
        Args: {
          _body?: string
          _kind?: string
          _reply_to_id?: string
          _room_id: string
          _sticker_id?: string
        }
        Returns: Json
      }
      set_age_bracket: { Args: { _bracket: string }; Returns: undefined }
      set_draw_ready: {
        Args: { _ready: boolean; _room_id: string }
        Returns: Json
      }
      set_imp_ready: {
        Args: { _ready: boolean; _room_id: string }
        Returns: Json
      }
      set_multiplayer_ready: {
        Args: { _ready: boolean; _room_id: string }
        Returns: Json
      }
      set_pvp_ready: {
        Args: { _ready: boolean; _room_id: string }
        Returns: Json
      }
      settle_multiplayer_match_rewards: {
        Args: { _room_id: string }
        Returns: Json
      }
      settle_pvp_match_rewards: { Args: { _room_id: string }; Returns: Json }
      smart_reward_is_eligible_product:
        | {
            Args: {
              p_active: boolean
              p_credit_price: number
              p_fulfillment: Database["public"]["Enums"]["store_product_fulfillment_type"]
              p_slug: string
            }
            Returns: boolean
          }
        | {
            Args: {
              p_active: boolean
              p_credit_price: number
              p_fulfillment: string
              p_slug: string
            }
            Returns: boolean
          }
      smart_reward_link_path: { Args: { p_slug: string }; Returns: string }
      solo_quiz_guided_question_count: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      spend_credits: {
        Args: {
          _amount: number
          _entry_type: string
          _idempotency_key: string
          _metadata?: Json
          _reference_id: string
          _reference_type: string
          _user_id: string
        }
        Returns: Json
      }
      start_draw_game: { Args: { _room_id: string }; Returns: Json }
      start_imp_game: { Args: { _room_id: string }; Returns: Json }
      start_multiplayer_match: { Args: { _room_id: string }; Returns: Json }
      start_pvp_match: { Args: { _room_id: string }; Returns: Json }
      store_product_is_coming_soon: {
        Args: { p_slug: string }
        Returns: boolean
      }
      submit_draw_stroke: {
        Args: {
          _color: string
          _kind: string
          _points: Json
          _room_id: string
          _size: number
          _tool: string
          _turn_id: string
        }
        Returns: number
      }
      submit_imp_clue: {
        Args: { _clue: string; _room_id: string }
        Returns: Json
      }
      submit_imp_vote: {
        Args: { _room_id: string; _target_user_id: string }
        Returns: Json
      }
      submit_multiplayer_attempt: {
        Args: {
          _answers: Json
          _attempt_id: string
          _duration_ms: number
          _room_id: string
        }
        Returns: Json
      }
      submit_pvp_attempt: {
        Args: {
          _answers: Json
          _attempt_id: string
          _duration_ms: number
          _room_id: string
        }
        Returns: Json
      }
      submit_quiz_attempt: {
        Args: {
          _answers: Json
          _attempt_id: string
          _duration_ms: number
          _mode: string
          _quiz_id: string
        }
        Returns: Json
      }
      sync_draw_room_ready_state: {
        Args: { _room_id: string }
        Returns: Database["public"]["Enums"]["draw_room_status"]
      }
      sync_multiplayer_room_ready_state: {
        Args: { _room_id: string }
        Returns: Database["public"]["Enums"]["pvp_room_status"]
      }
      sync_pvp_room_ready_state: {
        Args: { _room_id: string }
        Returns: Database["public"]["Enums"]["pvp_room_status"]
      }
      touch_draw_presence: { Args: { _room_id: string }; Returns: undefined }
      touch_imp_presence: { Args: { _room_id: string }; Returns: undefined }
      touch_pvp_presence: { Args: { _room_id: string }; Returns: undefined }
      upsert_library_progress: {
        Args: {
          _completed?: boolean
          _progress_percent: number
          _resource_id: string
        }
        Returns: undefined
      }
      upsert_razorpay_plan_id: {
        Args: {
          p_billing_interval: string
          p_charge_amount_minor: number
          p_plan_tier: string
          p_provider_plan_id: string
        }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "user" | "creator" | "admin" | "super_admin"
      draw_difficulty: "easy" | "medium" | "hard"
      draw_room_status:
        | "waiting"
        | "ready"
        | "playing"
        | "completed"
        | "cancelled"
      draw_word_category:
        | "geography_countries"
        | "capitals_flags"
        | "landmarks_monuments"
        | "maps_physical"
        | "space_astronomy"
        | "planets_universe"
        | "everyday_objects"
        | "food_drinks"
        | "animals_nature"
        | "entertainment_pop"
        | "lifestyle_activities"
        | "professions_people"
        | "technology_gaming"
        | "funny_concepts"
        | "sports_games"
        | "transport_vehicles"
        | "science_inventions"
        | "history_culture"
      imp_chat_kind: "text" | "emoji" | "sticker" | "reply"
      imp_difficulty: "easy" | "medium" | "hard"
      imp_game_phase: "clue" | "discussion" | "voting" | "finalizing" | "reveal"
      imp_player_role: "regular" | "imposter"
      imp_room_status:
        | "waiting"
        | "ready"
        | "playing"
        | "completed"
        | "cancelled"
      imp_word_category:
        | "geography_countries"
        | "capitals_flags"
        | "landmarks_monuments"
        | "maps_physical"
        | "space_astronomy"
        | "planets_universe"
        | "everyday_objects"
        | "food_drinks"
        | "animals_nature"
        | "entertainment_pop"
        | "lifestyle_activities"
        | "professions_people"
        | "technology_gaming"
        | "funny_concepts"
        | "sports_games"
        | "transport_vehicles"
        | "science_inventions"
        | "history_culture"
      library_block_kind:
        | "heading"
        | "paragraph"
        | "list"
        | "quote"
        | "image"
        | "map"
        | "facts"
        | "didYouKnow"
        | "table"
        | "reference"
      library_difficulty: "beginner" | "intermediate" | "advanced" | "expert"
      library_resource_kind:
        | "article"
        | "country_profile"
        | "continent_collection"
        | "map"
        | "infographic"
        | "pdf"
        | "educational_resource"
      library_resource_status: "draft" | "pending" | "published" | "archived"
      pvp_room_status:
        | "waiting"
        | "ready"
        | "playing"
        | "completed"
        | "cancelled"
      question_type:
        | "single"
        | "multiple"
        | "boolean"
        | "image"
        | "map"
        | "typed"
        | "order"
        | "dragdrop"
      room_mode: "pvp" | "multiplayer"
      store_order_status:
        | "pending"
        | "completed"
        | "failed"
        | "cancelled"
        | "refunded"
      store_product_fulfillment_type: "digital" | "physical"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["user", "creator", "admin", "super_admin"],
      draw_difficulty: ["easy", "medium", "hard"],
      draw_room_status: [
        "waiting",
        "ready",
        "playing",
        "completed",
        "cancelled",
      ],
      draw_word_category: [
        "geography_countries",
        "capitals_flags",
        "landmarks_monuments",
        "maps_physical",
        "space_astronomy",
        "planets_universe",
        "everyday_objects",
        "food_drinks",
        "animals_nature",
        "entertainment_pop",
        "lifestyle_activities",
        "professions_people",
        "technology_gaming",
        "funny_concepts",
        "sports_games",
        "transport_vehicles",
        "science_inventions",
        "history_culture",
      ],
      imp_chat_kind: ["text", "emoji", "sticker", "reply"],
      imp_difficulty: ["easy", "medium", "hard"],
      imp_game_phase: ["clue", "discussion", "voting", "finalizing", "reveal"],
      imp_player_role: ["regular", "imposter"],
      imp_room_status: [
        "waiting",
        "ready",
        "playing",
        "completed",
        "cancelled",
      ],
      imp_word_category: [
        "geography_countries",
        "capitals_flags",
        "landmarks_monuments",
        "maps_physical",
        "space_astronomy",
        "planets_universe",
        "everyday_objects",
        "food_drinks",
        "animals_nature",
        "entertainment_pop",
        "lifestyle_activities",
        "professions_people",
        "technology_gaming",
        "funny_concepts",
        "sports_games",
        "transport_vehicles",
        "science_inventions",
        "history_culture",
      ],
      library_block_kind: [
        "heading",
        "paragraph",
        "list",
        "quote",
        "image",
        "map",
        "facts",
        "didYouKnow",
        "table",
        "reference",
      ],
      library_difficulty: ["beginner", "intermediate", "advanced", "expert"],
      library_resource_kind: [
        "article",
        "country_profile",
        "continent_collection",
        "map",
        "infographic",
        "pdf",
        "educational_resource",
      ],
      library_resource_status: ["draft", "pending", "published", "archived"],
      pvp_room_status: [
        "waiting",
        "ready",
        "playing",
        "completed",
        "cancelled",
      ],
      question_type: [
        "single",
        "multiple",
        "boolean",
        "image",
        "map",
        "typed",
        "order",
        "dragdrop",
      ],
      room_mode: ["pvp", "multiplayer"],
      store_order_status: [
        "pending",
        "completed",
        "failed",
        "cancelled",
        "refunded",
      ],
      store_product_fulfillment_type: ["digital", "physical"],
    },
  },
} as const

