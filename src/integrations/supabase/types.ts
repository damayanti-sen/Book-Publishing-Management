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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      books: {
        Row: {
          author_name: string | null
          category: string | null
          created_at: string
          created_by: string | null
          description: string | null
          edition: string | null
          id: string
          isbn: string | null
          language: string
          planned_publication_date: string | null
          price: number | null
          published_date: string | null
          status: Database["public"]["Enums"]["book_status"]
          stock_quantity: number
          subtitle: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_name?: string | null
          category?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          edition?: string | null
          id?: string
          isbn?: string | null
          language?: string
          planned_publication_date?: string | null
          price?: number | null
          published_date?: string | null
          status?: Database["public"]["Enums"]["book_status"]
          stock_quantity?: number
          subtitle?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          author_name?: string | null
          category?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          edition?: string | null
          id?: string
          isbn?: string | null
          language?: string
          planned_publication_date?: string | null
          price?: number | null
          published_date?: string | null
          status?: Database["public"]["Enums"]["book_status"]
          stock_quantity?: number
          subtitle?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "books_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      contracts: {
        Row: {
          advance_amount: number
          author_id: string | null
          book_id: string
          contract_number: string
          contract_type: string
          created_at: string
          created_by: string | null
          end_date: string | null
          file_path: string | null
          id: string
          royalty_rate: number
          signed_date: string | null
          start_date: string | null
          status: Database["public"]["Enums"]["contract_status"]
          terms: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          advance_amount?: number
          author_id?: string | null
          book_id: string
          contract_number: string
          contract_type?: string
          created_at?: string
          created_by?: string | null
          end_date?: string | null
          file_path?: string | null
          id?: string
          royalty_rate?: number
          signed_date?: string | null
          start_date?: string | null
          status?: Database["public"]["Enums"]["contract_status"]
          terms?: string
          updated_at?: string
        }
        Update: {
          advance_amount?: number
          author_id?: string | null
          book_id?: string
          contract_number?: string
          contract_type?: string
          created_at?: string
          created_by?: string | null
          end_date?: string | null
          file_path?: string | null
          id?: string
          royalty_rate?: number
          signed_date?: string | null
          start_date?: string | null
          status?: Database["public"]["Enums"]["contract_status"]
          terms?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "contracts_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contracts_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "books"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contracts_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      distributions: {
        Row: {
          book_id: string
          created_at: string
          created_by: string | null
          id: string
          quantity: number
          recipient_name: string
          recipient_type: string
          shipment_details: string | null
          shipped_date: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          book_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          quantity: number
          recipient_name: string
          recipient_type: string
          shipment_details?: string | null
          shipped_date?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          book_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          quantity?: number
          recipient_name?: string
          recipient_type?: string
          shipment_details?: string | null
          shipped_date?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "distributions_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "books"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "distributions_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      manuscript_files: {
        Row: {
          created_at: string
          file_name: string
          file_path: string
          id: string
          kind: string
          manuscript_id: string
          uploaded_by: string | null
          version: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          file_name: string
          file_path: string
          id?: string
          kind: string
          manuscript_id: string
          uploaded_by?: string | null
          version?: number | null
        }
        Update: {
          created_at?: string
          file_name?: string
          file_path?: string
          id?: string
          kind?: string
          manuscript_id?: string
          uploaded_by?: string | null
          version?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "manuscript_files_manuscript_id_fkey"
            columns: ["manuscript_id"]
            isOneToOne: false
            referencedRelation: "manuscripts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "manuscript_files_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      manuscript_reviews: {
        Row: {
          comments: string | null
          created_at: string
          id: string
          manuscript_id: string
          reviewed_at: string | null
          reviewer_id: string
          status: Database["public"]["Enums"]["review_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          comments?: string | null
          created_at?: string
          id?: string
          manuscript_id: string
          reviewed_at?: string | null
          reviewer_id: string
          status?: Database["public"]["Enums"]["review_status"]
          updated_at?: string
        }
        Update: {
          comments?: string | null
          created_at?: string
          id?: string
          manuscript_id?: string
          reviewed_at?: string | null
          reviewer_id?: string
          status?: Database["public"]["Enums"]["review_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "manuscript_reviews_manuscript_id_fkey"
            columns: ["manuscript_id"]
            isOneToOne: false
            referencedRelation: "manuscripts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "manuscript_reviews_reviewer_id_fkey"
            columns: ["reviewer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      manuscripts: {
        Row: {
          author_id: string
          book_id: string | null
          created_at: string
          file_path: string | null
          genre: string | null
          id: string
          language: string
          status: Database["public"]["Enums"]["manuscript_status"]
          submitted_at: string
          synopsis: string | null
          title: string
          updated_at: string
          word_count: number | null
        }
        ComputedFields: never
        Insert: {
          author_id: string
          book_id?: string | null
          created_at?: string
          file_path?: string | null
          genre?: string | null
          id?: string
          language?: string
          status?: Database["public"]["Enums"]["manuscript_status"]
          submitted_at?: string
          synopsis?: string | null
          title: string
          updated_at?: string
          word_count?: number | null
        }
        Update: {
          author_id?: string
          book_id?: string | null
          created_at?: string
          file_path?: string | null
          genre?: string | null
          id?: string
          language?: string
          status?: Database["public"]["Enums"]["manuscript_status"]
          submitted_at?: string
          synopsis?: string | null
          title?: string
          updated_at?: string
          word_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "manuscripts_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "manuscripts_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "books"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          is_read: boolean
          message: string
          read_at: string | null
          title: string
          type: Database["public"]["Enums"]["notification_type"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string
          read_at?: string | null
          title: string
          type?: Database["public"]["Enums"]["notification_type"]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string
          read_at?: string | null
          title?: string
          type?: Database["public"]["Enums"]["notification_type"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      print_orders: {
        Row: {
          book_id: string
          created_at: string
          created_by: string | null
          id: string
          order_date: string
          printer_details: string | null
          printer_name: string
          quantity: number
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          book_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          order_date?: string
          printer_details?: string | null
          printer_name: string
          quantity: number
          status?: string
          updated_at?: string
        }
        Update: {
          book_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          order_date?: string
          printer_details?: string | null
          printer_name?: string
          quantity?: number
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "print_orders_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "books"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "print_orders_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      production_files: {
        Row: {
          book_id: string
          created_at: string
          file_name: string
          file_path: string
          id: string
          kind: string
          status: string
          updated_at: string
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          book_id: string
          created_at?: string
          file_name: string
          file_path: string
          id?: string
          kind: string
          status?: string
          updated_at?: string
          uploaded_by?: string | null
        }
        Update: {
          book_id?: string
          created_at?: string
          file_name?: string
          file_path?: string
          id?: string
          kind?: string
          status?: string
          updated_at?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "production_files_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "books"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "production_files_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          address: string | null
          created_at: string
          email: string | null
          full_name: string
          id: string
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          created_at?: string
          email?: string | null
          full_name?: string
          id: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          created_at?: string
          email?: string | null
          full_name?: string
          id?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      royalties: {
        Row: {
          applied_rate: number | null
          book_id: string | null
          contract_id: string
          created_at: string
          created_by: string | null
          gross_amount: number
          id: string
          paid_date: string | null
          period: string
          period_end: string | null
          period_start: string | null
          royalty_amount: number
          status: Database["public"]["Enums"]["royalty_status"]
          units_sold: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          applied_rate?: number | null
          book_id?: string | null
          contract_id: string
          created_at?: string
          created_by?: string | null
          gross_amount?: number
          id?: string
          paid_date?: string | null
          period: string
          period_end?: string | null
          period_start?: string | null
          royalty_amount?: number
          status?: Database["public"]["Enums"]["royalty_status"]
          units_sold?: number
          updated_at?: string
        }
        Update: {
          applied_rate?: number | null
          book_id?: string | null
          contract_id?: string
          created_at?: string
          created_by?: string | null
          gross_amount?: number
          id?: string
          paid_date?: string | null
          period?: string
          period_end?: string | null
          period_start?: string | null
          royalty_amount?: number
          status?: Database["public"]["Enums"]["royalty_status"]
          units_sold?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "royalties_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "books"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "royalties_contract_id_fkey"
            columns: ["contract_id"]
            isOneToOne: false
            referencedRelation: "contracts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "royalties_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      sales_records: {
        Row: {
          book_id: string
          channel: Database["public"]["Enums"]["sales_channel"]
          created_at: string
          created_by: string | null
          gross_amount: number
          id: string
          notes: string | null
          quantity: number
          region: string | null
          sale_date: string
          unit_price: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          book_id: string
          channel?: Database["public"]["Enums"]["sales_channel"]
          created_at?: string
          created_by?: string | null
          gross_amount?: number
          id?: string
          notes?: string | null
          quantity?: number
          region?: string | null
          sale_date?: string
          unit_price?: number
          updated_at?: string
        }
        Update: {
          book_id?: string
          channel?: Database["public"]["Enums"]["sales_channel"]
          created_at?: string
          created_by?: string | null
          gross_amount?: number
          id?: string
          notes?: string | null
          quantity?: number
          region?: string | null
          sale_date?: string
          unit_price?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sales_records_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "books"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_records_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      assign_review: {
        Args: { p_editor: string; p_manuscript: string }
        Returns: string
      }
      calculate_royalty: {
        Args: { p_contract: string; p_end: string; p_start: string }
        Returns: string
      }
      decide_review: {
        Args: {
          p_comments: string
          p_decision: Database["public"]["Enums"]["review_status"]
          p_review: string
        }
        Returns: undefined
      }
      my_has_role: {
        Args: { wanted: Database["public"]["Enums"]["app_role"] }
        Returns: boolean
      }
      record_royalty_payment: {
        Args: { p_date: string; p_royalty: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "editor" | "author" | "production"
      book_status: "draft" | "in_production" | "published" | "out_of_print"
      contract_status: "draft" | "active" | "expired" | "terminated"
      manuscript_status:
        | "submitted"
        | "under_review"
        | "revision_requested"
        | "accepted"
        | "rejected"
      notification_type:
        | "system"
        | "review"
        | "contract"
        | "royalty"
        | "production"
      review_status:
        | "pending"
        | "in_progress"
        | "revision_requested"
        | "approved"
        | "declined"
      royalty_status: "pending" | "paid"
      sales_channel: "direct" | "retailer" | "wholesale" | "online"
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
      app_role: ["admin", "editor", "author", "production"],
      book_status: ["draft", "in_production", "published", "out_of_print"],
      contract_status: ["draft", "active", "expired", "terminated"],
      manuscript_status: [
        "submitted",
        "under_review",
        "revision_requested",
        "accepted",
        "rejected",
      ],
      notification_type: [
        "system",
        "review",
        "contract",
        "royalty",
        "production",
      ],
      review_status: [
        "pending",
        "in_progress",
        "revision_requested",
        "approved",
        "declined",
      ],
      royalty_status: ["pending", "paid"],
      sales_channel: ["direct", "retailer", "wholesale", "online"],
    },
  },
} as const
