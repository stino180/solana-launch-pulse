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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      alerts: {
        Row: {
          created_at: string
          direction: string
          id: string
          launchpad_id: string
          read_at: string | null
          score: number
          wallet: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          direction: string
          id?: string
          launchpad_id: string
          read_at?: string | null
          score: number
          wallet: string
        }
        Update: {
          created_at?: string
          direction?: string
          id?: string
          launchpad_id?: string
          read_at?: string | null
          score?: number
          wallet?: string
        }
        Relationships: [
          {
            foreignKeyName: "alerts_launchpad_id_fkey"
            columns: ["launchpad_id"]
            isOneToOne: false
            referencedRelation: "launchpads"
            referencedColumns: ["id"]
          },
        ]
      }
      auth_nonces: {
        Row: {
          created_at: string
          expires_at: string
          nonce: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          nonce: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          expires_at?: string
          nonce?: string
          used_at?: string | null
        }
        Relationships: []
      }
      launchpads: {
        Row: {
          defillama_slug: string | null
          dex_id: string
          id: string
          name: string
          sort_order: number
          token_cg_id: string | null
          token_symbol: string | null
        }
        ComputedFields: never
        Insert: {
          defillama_slug?: string | null
          dex_id: string
          id: string
          name: string
          sort_order?: number
          token_cg_id?: string | null
          token_symbol?: string | null
        }
        Update: {
          defillama_slug?: string | null
          dex_id?: string
          id?: string
          name?: string
          sort_order?: number
          token_cg_id?: string | null
          token_symbol?: string | null
        }
        Relationships: []
      }
      snapshots: {
        Row: {
          captured_at: string
          id: string
          launchpad_id: string
          new_pools_24h: number
          pct_1m_fdv: number
          winners_1m: number | null
          winners_10m: number | null
          winners_50m: number | null
          winners_capped: boolean | null
          revenue_24h_usd: number | null
          revenue_30d_usd: number | null
          score: number
          score_1m_fdv: number
          score_new_pools: number
          score_revenue: number
          score_token: number
          score_volume: number
          token_change_7d: number | null
          token_price_usd: number | null
          volume_24h_usd: number
        }
        ComputedFields: never
        Insert: {
          captured_at?: string
          id?: string
          launchpad_id: string
          new_pools_24h?: number
          pct_1m_fdv?: number
          winners_1m?: number | null
          winners_10m?: number | null
          winners_50m?: number | null
          winners_capped?: boolean | null
          revenue_24h_usd?: number | null
          revenue_30d_usd?: number | null
          score?: number
          score_1m_fdv?: number
          score_new_pools?: number
          score_revenue?: number
          score_token?: number
          score_volume?: number
          token_change_7d?: number | null
          token_price_usd?: number | null
          volume_24h_usd?: number
        }
        Update: {
          captured_at?: string
          id?: string
          launchpad_id?: string
          new_pools_24h?: number
          pct_1m_fdv?: number
          winners_1m?: number | null
          winners_10m?: number | null
          winners_50m?: number | null
          winners_capped?: boolean | null
          revenue_24h_usd?: number | null
          revenue_30d_usd?: number | null
          score?: number
          score_1m_fdv?: number
          score_new_pools?: number
          score_revenue?: number
          score_token?: number
          score_volume?: number
          token_change_7d?: number | null
          token_price_usd?: number | null
          volume_24h_usd?: number
        }
        Relationships: [
          {
            foreignKeyName: "snapshots_launchpad_id_fkey"
            columns: ["launchpad_id"]
            isOneToOne: false
            referencedRelation: "launchpads"
            referencedColumns: ["id"]
          },
        ]
      }
      top_launches: {
        Row: {
          created_at_pool: string
          fdv_usd: number
          id: string
          launchpad_id: string
          minutes_to_1m: number
          pool_address: string
          token_name: string
          token_symbol: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at_pool: string
          fdv_usd: number
          id?: string
          launchpad_id: string
          minutes_to_1m: number
          pool_address: string
          token_name: string
          token_symbol?: string | null
          updated_at?: string
        }
        Update: {
          created_at_pool?: string
          fdv_usd?: number
          id?: string
          launchpad_id?: string
          minutes_to_1m?: number
          pool_address?: string
          token_name?: string
          token_symbol?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "top_launches_launchpad_id_fkey"
            columns: ["launchpad_id"]
            isOneToOne: false
            referencedRelation: "launchpads"
            referencedColumns: ["id"]
          },
        ]
      }
      watchlists: {
        Row: {
          alert_above: number | null
          alert_below: number | null
          created_at: string
          id: string
          launchpad_id: string
          wallet: string
        }
        ComputedFields: never
        Insert: {
          alert_above?: number | null
          alert_below?: number | null
          created_at?: string
          id?: string
          launchpad_id: string
          wallet: string
        }
        Update: {
          alert_above?: number | null
          alert_below?: number | null
          created_at?: string
          id?: string
          launchpad_id?: string
          wallet?: string
        }
        Relationships: [
          {
            foreignKeyName: "watchlists_launchpad_id_fkey"
            columns: ["launchpad_id"]
            isOneToOne: false
            referencedRelation: "launchpads"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
