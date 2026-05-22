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
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      activity_logs: {
        Row: {
          action_type: string
          created_at: string
          description: string | null
          entity_id: string | null
          entity_type: string
          id: string
          metadata: Json | null
        }
        Insert: {
          action_type: string
          created_at?: string
          description?: string | null
          entity_id?: string | null
          entity_type: string
          id?: string
          metadata?: Json | null
        }
        Update: {
          action_type?: string
          created_at?: string
          description?: string | null
          entity_id?: string | null
          entity_type?: string
          id?: string
          metadata?: Json | null
        }
        Relationships: []
      }
      admin_allowed_emails: {
        Row: {
          active: boolean
          created_at: string
          email: string
          id: string
          note: string | null
        }
        Insert: {
          active?: boolean
          created_at?: string
          email: string
          id?: string
          note?: string | null
        }
        Update: {
          active?: boolean
          created_at?: string
          email?: string
          id?: string
          note?: string | null
        }
        Relationships: []
      }
      admin_recovery_logs: {
        Row: {
          action: string
          created_at: string
          email: string
          error_message: string | null
          id: string
          ip_address: string | null
          success: boolean
          user_agent: string | null
        }
        Insert: {
          action: string
          created_at?: string
          email: string
          error_message?: string | null
          id?: string
          ip_address?: string | null
          success?: boolean
          user_agent?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          email?: string
          error_message?: string | null
          id?: string
          ip_address?: string | null
          success?: boolean
          user_agent?: string | null
        }
        Relationships: []
      }
      banners: {
        Row: {
          badge: string
          bg_color_from: string
          bg_color_to: string
          created_at: string
          cta_link: string
          cta_text: string
          id: string
          image_url: string | null
          image_url_mobile: string | null
          image_url_tablet: string | null
          is_active: boolean | null
          slide_images: Json | null
          sort_order: number | null
          subtitle: string
          title: string
          updated_at: string
          zone: string
        }
        Insert: {
          badge?: string
          bg_color_from?: string
          bg_color_to?: string
          created_at?: string
          cta_link?: string
          cta_text?: string
          id?: string
          image_url?: string | null
          image_url_mobile?: string | null
          image_url_tablet?: string | null
          is_active?: boolean | null
          slide_images?: Json | null
          sort_order?: number | null
          subtitle?: string
          title: string
          updated_at?: string
          zone?: string
        }
        Update: {
          badge?: string
          bg_color_from?: string
          bg_color_to?: string
          created_at?: string
          cta_link?: string
          cta_text?: string
          id?: string
          image_url?: string | null
          image_url_mobile?: string | null
          image_url_tablet?: string | null
          is_active?: boolean | null
          slide_images?: Json | null
          sort_order?: number | null
          subtitle?: string
          title?: string
          updated_at?: string
          zone?: string
        }
        Relationships: []
      }
      bundle_categories: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          name: string
          slug: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      bundle_items: {
        Row: {
          bundle_id: string
          created_at: string
          id: string
          is_required: boolean
          product_id: string
          quantity: number
          sort_order: number
          variant_id: string | null
        }
        Insert: {
          bundle_id: string
          created_at?: string
          id?: string
          is_required?: boolean
          product_id: string
          quantity?: number
          sort_order?: number
          variant_id?: string | null
        }
        Update: {
          bundle_id?: string
          created_at?: string
          id?: string
          is_required?: boolean
          product_id?: string
          quantity?: number
          sort_order?: number
          variant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bundle_items_bundle_id_fkey"
            columns: ["bundle_id"]
            isOneToOne: false
            referencedRelation: "bundles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bundle_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bundle_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      bundles: {
        Row: {
          bundle_category_id: string | null
          collage_layout: string
          cover_image: string | null
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          is_customizable: boolean
          name: string
          original_price: number | null
          parcel_size: Database["public"]["Enums"]["parcel_size"]
          price: number
          slug: string
          sort_order: number | null
          tags: string[] | null
          updated_at: string
        }
        Insert: {
          bundle_category_id?: string | null
          collage_layout?: string
          cover_image?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          is_customizable?: boolean
          name: string
          original_price?: number | null
          parcel_size?: Database["public"]["Enums"]["parcel_size"]
          price?: number
          slug: string
          sort_order?: number | null
          tags?: string[] | null
          updated_at?: string
        }
        Update: {
          bundle_category_id?: string | null
          collage_layout?: string
          cover_image?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          is_customizable?: boolean
          name?: string
          original_price?: number | null
          parcel_size?: Database["public"]["Enums"]["parcel_size"]
          price?: number
          slug?: string
          sort_order?: number | null
          tags?: string[] | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bundles_bundle_category_id_fkey"
            columns: ["bundle_category_id"]
            isOneToOne: false
            referencedRelation: "bundle_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          created_at: string
          icon: string | null
          id: string
          image_url: string | null
          name: string
          slug: string
          sort_order: number | null
        }
        Insert: {
          created_at?: string
          icon?: string | null
          id?: string
          image_url?: string | null
          name: string
          slug: string
          sort_order?: number | null
        }
        Update: {
          created_at?: string
          icon?: string | null
          id?: string
          image_url?: string | null
          name?: string
          slug?: string
          sort_order?: number | null
        }
        Relationships: []
      }
      delivery_fees: {
        Row: {
          administrative_region: string | null
          city: string
          commune: string | null
          created_at: string
          delivery_delay: string
          free_threshold: number | null
          id: string
          large_parcel_fee: number
          location_type: string
          search_terms: string | null
          show_in_admin: boolean
          small_parcel_fee: number
          source: string | null
          updated_at: string
          very_large_parcel_fee: number
          zone_name: string
        }
        Insert: {
          administrative_region?: string | null
          city?: string
          commune?: string | null
          created_at?: string
          delivery_delay?: string
          free_threshold?: number | null
          id?: string
          large_parcel_fee?: number
          location_type?: string
          search_terms?: string | null
          show_in_admin?: boolean
          small_parcel_fee?: number
          source?: string | null
          updated_at?: string
          very_large_parcel_fee?: number
          zone_name: string
        }
        Update: {
          administrative_region?: string | null
          city?: string
          commune?: string | null
          created_at?: string
          delivery_delay?: string
          free_threshold?: number | null
          id?: string
          large_parcel_fee?: number
          location_type?: string
          search_terms?: string | null
          show_in_admin?: boolean
          small_parcel_fee?: number
          source?: string | null
          updated_at?: string
          very_large_parcel_fee?: number
          zone_name?: string
        }
        Relationships: []
      }
      erp_snapshots: {
        Row: {
          cancelled_orders: number | null
          completed_orders: number | null
          created_at: string
          gross_profit: number | null
          id: string
          net_profit: number | null
          snapshot_date: string
          total_expenses: number | null
          total_orders: number | null
          total_revenue: number | null
        }
        Insert: {
          cancelled_orders?: number | null
          completed_orders?: number | null
          created_at?: string
          gross_profit?: number | null
          id?: string
          net_profit?: number | null
          snapshot_date: string
          total_expenses?: number | null
          total_orders?: number | null
          total_revenue?: number | null
        }
        Update: {
          cancelled_orders?: number | null
          completed_orders?: number | null
          created_at?: string
          gross_profit?: number | null
          id?: string
          net_profit?: number | null
          snapshot_date?: string
          total_expenses?: number | null
          total_orders?: number | null
          total_revenue?: number | null
        }
        Relationships: []
      }
      expenses: {
        Row: {
          amount: number
          attachment_url: string | null
          category: string
          created_at: string
          description: string | null
          expense_date: string
          id: string
          updated_at: string
        }
        Insert: {
          amount?: number
          attachment_url?: string | null
          category?: string
          created_at?: string
          description?: string | null
          expense_date?: string
          id?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          attachment_url?: string | null
          category?: string
          created_at?: string
          description?: string | null
          expense_date?: string
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      faq: {
        Row: {
          answer: string
          created_at: string
          id: string
          is_active: boolean | null
          question: string
          sort_order: number | null
        }
        Insert: {
          answer: string
          created_at?: string
          id?: string
          is_active?: boolean | null
          question: string
          sort_order?: number | null
        }
        Update: {
          answer?: string
          created_at?: string
          id?: string
          is_active?: boolean | null
          question?: string
          sort_order?: number | null
        }
        Relationships: []
      }
      favorites: {
        Row: {
          created_at: string
          id: string
          product_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          product_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          product_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favorites_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          content: string
          created_at: string
          id: string
          is_read: boolean
          platform: string
          sender_name: string
          updated_at: string
        }
        Insert: {
          content?: string
          created_at?: string
          id?: string
          is_read?: boolean
          platform?: string
          sender_name?: string
          updated_at?: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          is_read?: boolean
          platform?: string
          sender_name?: string
          updated_at?: string
        }
        Relationships: []
      }
      order_items: {
        Row: {
          created_at: string
          discount_percent: number | null
          id: string
          order_id: string
          product_id: string | null
          product_image: string | null
          product_name: string
          quantity: number
          sale_price: number | null
          unit_price: number
          variant_color: string | null
          variant_color_hex: string | null
          variant_gender: string | null
          variant_id: string | null
          variant_size: string | null
        }
        Insert: {
          created_at?: string
          discount_percent?: number | null
          id?: string
          order_id: string
          product_id?: string | null
          product_image?: string | null
          product_name: string
          quantity?: number
          sale_price?: number | null
          unit_price?: number
          variant_color?: string | null
          variant_color_hex?: string | null
          variant_gender?: string | null
          variant_id?: string | null
          variant_size?: string | null
        }
        Update: {
          created_at?: string
          discount_percent?: number | null
          id?: string
          order_id?: string
          product_id?: string | null
          product_image?: string | null
          product_name?: string
          quantity?: number
          sale_price?: number | null
          unit_price?: number
          variant_color?: string | null
          variant_color_hex?: string | null
          variant_gender?: string | null
          variant_id?: string | null
          variant_size?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          amount_paid: number | null
          cancellation_reason: string | null
          completed_at: string | null
          created_at: string
          customer_city: string
          customer_commune: string | null
          customer_name: string
          customer_phone: string
          delivery_date: string | null
          delivery_fee: number
          delivery_person: string | null
          id: string
          lookup_token: string | null
          notes: string | null
          order_number: string
          payment_method: Database["public"]["Enums"]["payment_method"] | null
          postponed_date: string | null
          postponed_reason: string | null
          status: Database["public"]["Enums"]["order_status"]
          subtotal: number
          total: number
          updated_at: string
          user_id: string | null
        }
        Insert: {
          amount_paid?: number | null
          cancellation_reason?: string | null
          completed_at?: string | null
          created_at?: string
          customer_city: string
          customer_commune?: string | null
          customer_name: string
          customer_phone: string
          delivery_date?: string | null
          delivery_fee?: number
          delivery_person?: string | null
          id?: string
          lookup_token?: string | null
          notes?: string | null
          order_number: string
          payment_method?: Database["public"]["Enums"]["payment_method"] | null
          postponed_date?: string | null
          postponed_reason?: string | null
          status?: Database["public"]["Enums"]["order_status"]
          subtotal?: number
          total?: number
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          amount_paid?: number | null
          cancellation_reason?: string | null
          completed_at?: string | null
          created_at?: string
          customer_city?: string
          customer_commune?: string | null
          customer_name?: string
          customer_phone?: string
          delivery_date?: string | null
          delivery_fee?: number
          delivery_person?: string | null
          id?: string
          lookup_token?: string | null
          notes?: string | null
          order_number?: string
          payment_method?: Database["public"]["Enums"]["payment_method"] | null
          postponed_date?: string | null
          postponed_reason?: string | null
          status?: Database["public"]["Enums"]["order_status"]
          subtotal?: number
          total?: number
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      payment_proofs: {
        Row: {
          admin_note: string | null
          amount: number | null
          created_at: string
          customer_name: string
          customer_phone: string
          id: string
          order_number: string | null
          payment_method: string
          screenshot_url: string
          status: Database["public"]["Enums"]["payment_proof_status"]
          updated_at: string
        }
        Insert: {
          admin_note?: string | null
          amount?: number | null
          created_at?: string
          customer_name: string
          customer_phone: string
          id?: string
          order_number?: string | null
          payment_method: string
          screenshot_url: string
          status?: Database["public"]["Enums"]["payment_proof_status"]
          updated_at?: string
        }
        Update: {
          admin_note?: string | null
          amount?: number | null
          created_at?: string
          customer_name?: string
          customer_phone?: string
          id?: string
          order_number?: string | null
          payment_method?: string
          screenshot_url?: string
          status?: Database["public"]["Enums"]["payment_proof_status"]
          updated_at?: string
        }
        Relationships: []
      }
      popups: {
        Row: {
          auto_dismiss_seconds: number | null
          bg_gradient: string | null
          created_at: string
          cta_link: string
          cta_text: string
          description: string
          id: string
          image_url: string | null
          is_active: boolean | null
          sort_order: number | null
          subtitle: string
          title: string
          updated_at: string
        }
        Insert: {
          auto_dismiss_seconds?: number | null
          bg_gradient?: string | null
          created_at?: string
          cta_link?: string
          cta_text?: string
          description?: string
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          sort_order?: number | null
          subtitle?: string
          title: string
          updated_at?: string
        }
        Update: {
          auto_dismiss_seconds?: number | null
          bg_gradient?: string | null
          created_at?: string
          cta_link?: string
          cta_text?: string
          description?: string
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          sort_order?: number | null
          subtitle?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      price_history: {
        Row: {
          created_at: string
          id: string
          price: number
          price_type: string
          product_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          price: number
          price_type: string
          product_id: string
        }
        Update: {
          created_at?: string
          id?: string
          price?: number
          price_type?: string
          product_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "price_history_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_sections: {
        Row: {
          color_hex: string | null
          created_at: string | null
          display_order: number | null
          icon: string | null
          id: string
          is_active: boolean | null
          label: string
          slug: string
        }
        Insert: {
          color_hex?: string | null
          created_at?: string | null
          display_order?: number | null
          icon?: string | null
          id?: string
          is_active?: boolean | null
          label: string
          slug: string
        }
        Update: {
          color_hex?: string | null
          created_at?: string | null
          display_order?: number | null
          icon?: string | null
          id?: string
          is_active?: boolean | null
          label?: string
          slug?: string
        }
        Relationships: []
      }
      product_variants: {
        Row: {
          age: string | null
          color: string | null
          color_hex: string | null
          created_at: string
          gender: string | null
          id: string
          image_url: string | null
          is_available: boolean
          price_override: number | null
          product_id: string
          sale_price_override: number | null
          size: string | null
          sku: string | null
          stock_quantity: number
        }
        Insert: {
          age?: string | null
          color?: string | null
          color_hex?: string | null
          created_at?: string
          gender?: string | null
          id?: string
          image_url?: string | null
          is_available?: boolean
          price_override?: number | null
          product_id: string
          sale_price_override?: number | null
          size?: string | null
          sku?: string | null
          stock_quantity?: number
        }
        Update: {
          age?: string | null
          color?: string | null
          color_hex?: string | null
          created_at?: string
          gender?: string | null
          id?: string
          image_url?: string | null
          is_available?: boolean
          price_override?: number | null
          product_id?: string
          sale_price_override?: number | null
          size?: string | null
          sku?: string | null
          stock_quantity?: number
        }
        Relationships: [
          {
            foreignKeyName: "product_variants_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          badge_label: string | null
          brand_name: string | null
          category_id: string | null
          created_at: string
          description: string | null
          discount_percent: number | null
          favorites_count: number | null
          flash_sale_ends_at: string | null
          flash_sale_price: number | null
          has_variants: boolean
          id: string
          images: string[] | null
          is_active: boolean | null
          is_featured: boolean | null
          name: string
          original_price: number | null
          parcel_size: Database["public"]["Enums"]["parcel_size"] | null
          price: number
          sale_price: number | null
          sort_order: number | null
          stock: number
          stock_alert_threshold: number | null
          subcategory_id: string | null
          tags: string[] | null
          unit: string | null
          updated_at: string
        }
        Insert: {
          badge_label?: string | null
          brand_name?: string | null
          category_id?: string | null
          created_at?: string
          description?: string | null
          discount_percent?: number | null
          favorites_count?: number | null
          flash_sale_ends_at?: string | null
          flash_sale_price?: number | null
          has_variants?: boolean
          id?: string
          images?: string[] | null
          is_active?: boolean | null
          is_featured?: boolean | null
          name: string
          original_price?: number | null
          parcel_size?: Database["public"]["Enums"]["parcel_size"] | null
          price?: number
          sale_price?: number | null
          sort_order?: number | null
          stock?: number
          stock_alert_threshold?: number | null
          subcategory_id?: string | null
          tags?: string[] | null
          unit?: string | null
          updated_at?: string
        }
        Update: {
          badge_label?: string | null
          brand_name?: string | null
          category_id?: string | null
          created_at?: string
          description?: string | null
          discount_percent?: number | null
          favorites_count?: number | null
          flash_sale_ends_at?: string | null
          flash_sale_price?: number | null
          has_variants?: boolean
          id?: string
          images?: string[] | null
          is_active?: boolean | null
          is_featured?: boolean | null
          name?: string
          original_price?: number | null
          parcel_size?: Database["public"]["Enums"]["parcel_size"] | null
          price?: number
          sale_price?: number | null
          sort_order?: number | null
          stock?: number
          stock_alert_threshold?: number | null
          subcategory_id?: string | null
          tags?: string[] | null
          unit?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_subcategory_id_fkey"
            columns: ["subcategory_id"]
            isOneToOne: false
            referencedRelation: "subcategories"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          default_city: string | null
          default_commune: string | null
          email: string | null
          full_name: string | null
          id: string
          phone: string | null
          profile_type: Database["public"]["Enums"]["user_profile_type"] | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          default_city?: string | null
          default_commune?: string | null
          email?: string | null
          full_name?: string | null
          id?: string
          phone?: string | null
          profile_type?: Database["public"]["Enums"]["user_profile_type"] | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          default_city?: string | null
          default_commune?: string | null
          email?: string | null
          full_name?: string | null
          id?: string
          phone?: string | null
          profile_type?: Database["public"]["Enums"]["user_profile_type"] | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      reservations: {
        Row: {
          amount_paid: number
          cart_items: Json | null
          created_at: string
          customer_name: string | null
          customer_phone: string | null
          deposit_amount: number
          fulfillment: string
          id: string
          lookup_token: string | null
          notes: string | null
          paid_at: string | null
          payment_method: string | null
          pickup_date: string
          product_price: number
          remaining_amount: number
          reservation_number: string
          status: Database["public"]["Enums"]["reservation_status"]
          total_quantity: number | null
          updated_at: string
          user_id: string | null
        }
        Insert: {
          amount_paid?: number
          cart_items?: Json | null
          created_at?: string
          customer_name?: string | null
          customer_phone?: string | null
          deposit_amount?: number
          fulfillment?: string
          id?: string
          lookup_token?: string | null
          notes?: string | null
          paid_at?: string | null
          payment_method?: string | null
          pickup_date: string
          product_price?: number
          remaining_amount?: number
          reservation_number?: string
          status?: Database["public"]["Enums"]["reservation_status"]
          total_quantity?: number | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          amount_paid?: number
          cart_items?: Json | null
          created_at?: string
          customer_name?: string | null
          customer_phone?: string | null
          deposit_amount?: number
          fulfillment?: string
          id?: string
          lookup_token?: string | null
          notes?: string | null
          paid_at?: string | null
          payment_method?: string | null
          pickup_date?: string
          product_price?: number
          remaining_amount?: number
          reservation_number?: string
          status?: Database["public"]["Enums"]["reservation_status"]
          total_quantity?: number | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      reviews: {
        Row: {
          bundle_id: string | null
          comment: string | null
          created_at: string
          id: string
          images: string[] | null
          is_approved: boolean | null
          order_id: string | null
          product_id: string | null
          rating: number
          reviewer_name: string
          user_id: string | null
        }
        Insert: {
          bundle_id?: string | null
          comment?: string | null
          created_at?: string
          id?: string
          images?: string[] | null
          is_approved?: boolean | null
          order_id?: string | null
          product_id?: string | null
          rating: number
          reviewer_name: string
          user_id?: string | null
        }
        Update: {
          bundle_id?: string | null
          comment?: string | null
          created_at?: string
          id?: string
          images?: string[] | null
          is_approved?: boolean | null
          order_id?: string | null
          product_id?: string | null
          rating?: number
          reviewer_name?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reviews_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      search_history: {
        Row: {
          created_at: string
          id: string
          term: string
          term_lower: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          term: string
          term_lower?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          term?: string
          term_lower?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          id: string
          key: string
          updated_at: string
          value: string
        }
        Insert: {
          id?: string
          key: string
          updated_at?: string
          value?: string
        }
        Update: {
          id?: string
          key?: string
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      site_visits: {
        Row: {
          created_at: string
          id: string
          path: string | null
          session_id: string
          user_agent: string | null
          user_id: string | null
          visit_date: string
        }
        Insert: {
          created_at?: string
          id?: string
          path?: string | null
          session_id: string
          user_agent?: string | null
          user_id?: string | null
          visit_date?: string
        }
        Update: {
          created_at?: string
          id?: string
          path?: string | null
          session_id?: string
          user_agent?: string | null
          user_id?: string | null
          visit_date?: string
        }
        Relationships: []
      }
      stock_entries: {
        Row: {
          comment: string | null
          created_at: string
          entry_date: string
          entry_number: string
          id: string
          supplier: string | null
          total_amount: number | null
          updated_at: string
        }
        Insert: {
          comment?: string | null
          created_at?: string
          entry_date?: string
          entry_number?: string
          id?: string
          supplier?: string | null
          total_amount?: number | null
          updated_at?: string
        }
        Update: {
          comment?: string | null
          created_at?: string
          entry_date?: string
          entry_number?: string
          id?: string
          supplier?: string | null
          total_amount?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      stock_entry_items: {
        Row: {
          created_at: string
          entry_id: string
          id: string
          product_id: string
          quantity: number
          unit_price: number
        }
        Insert: {
          created_at?: string
          entry_id: string
          id?: string
          product_id: string
          quantity?: number
          unit_price?: number
        }
        Update: {
          created_at?: string
          entry_id?: string
          id?: string
          product_id?: string
          quantity?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "stock_entry_items_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "stock_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_entry_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_exit_items: {
        Row: {
          created_at: string
          exit_id: string
          id: string
          product_id: string
          quantity: number
          unit_price: number
        }
        Insert: {
          created_at?: string
          exit_id: string
          id?: string
          product_id: string
          quantity?: number
          unit_price?: number
        }
        Update: {
          created_at?: string
          exit_id?: string
          id?: string
          product_id?: string
          quantity?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "stock_exit_items_exit_id_fkey"
            columns: ["exit_id"]
            isOneToOne: false
            referencedRelation: "stock_exits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_exit_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_exits: {
        Row: {
          client: string | null
          comment: string | null
          created_at: string
          discount_percent: number | null
          exit_date: string
          exit_number: string
          id: string
          total_amount: number | null
          updated_at: string
        }
        Insert: {
          client?: string | null
          comment?: string | null
          created_at?: string
          discount_percent?: number | null
          exit_date?: string
          exit_number?: string
          id?: string
          total_amount?: number | null
          updated_at?: string
        }
        Update: {
          client?: string | null
          comment?: string | null
          created_at?: string
          discount_percent?: number | null
          exit_date?: string
          exit_number?: string
          id?: string
          total_amount?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      stock_movements: {
        Row: {
          created_at: string
          id: string
          movement_type: string | null
          new_stock: number | null
          order_id: string | null
          product_id: string
          quantity_change: number
          reason: string | null
          unit_price: number | null
        }
        Insert: {
          created_at?: string
          id?: string
          movement_type?: string | null
          new_stock?: number | null
          order_id?: string | null
          product_id: string
          quantity_change: number
          reason?: string | null
          unit_price?: number | null
        }
        Update: {
          created_at?: string
          id?: string
          movement_type?: string | null
          new_stock?: number | null
          order_id?: string | null
          product_id?: string
          quantity_change?: number
          reason?: string | null
          unit_price?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "stock_movements_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      subcategories: {
        Row: {
          category_id: string
          created_at: string
          id: string
          image_url: string | null
          name: string
          slug: string
          sort_order: number | null
        }
        Insert: {
          category_id: string
          created_at?: string
          id?: string
          image_url?: string | null
          name: string
          slug: string
          sort_order?: number | null
        }
        Update: {
          category_id?: string
          created_at?: string
          id?: string
          image_url?: string | null
          name?: string
          slug?: string
          sort_order?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "subcategories_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      whatsapp_conversation_logs: {
        Row: {
          body: string
          created_at: string
          direction: string
          id: string
          meta: Json
          phone: string
          source: string
        }
        Insert: {
          body?: string
          created_at?: string
          direction: string
          id?: string
          meta?: Json
          phone: string
          source?: string
        }
        Update: {
          body?: string
          created_at?: string
          direction?: string
          id?: string
          meta?: Json
          phone?: string
          source?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      claim_admin_access: { Args: never; Returns: boolean }
      confirm_reservation_payment: {
        Args: {
          p_amount_paid: number
          p_lookup_token: string
          p_paid_at?: string
          p_payment_method?: string
          p_reservation_id: string
        }
        Returns: {
          amount_paid: number
          cart_items: Json | null
          created_at: string
          customer_name: string | null
          customer_phone: string | null
          deposit_amount: number
          fulfillment: string
          id: string
          lookup_token: string | null
          notes: string | null
          paid_at: string | null
          payment_method: string | null
          pickup_date: string
          product_price: number
          remaining_amount: number
          reservation_number: string
          status: Database["public"]["Enums"]["reservation_status"]
          total_quantity: number | null
          updated_at: string
          user_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "reservations"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      get_audience_stats:
        | { Args: never; Returns: Json }
        | { Args: { p_period?: string }; Returns: Json }
      get_guest_order: {
        Args: { p_lookup_token: string; p_order_id: string }
        Returns: {
          amount_paid: number | null
          cancellation_reason: string | null
          completed_at: string | null
          created_at: string
          customer_city: string
          customer_commune: string | null
          customer_name: string
          customer_phone: string
          delivery_date: string | null
          delivery_fee: number
          delivery_person: string | null
          id: string
          lookup_token: string | null
          notes: string | null
          order_number: string
          payment_method: Database["public"]["Enums"]["payment_method"] | null
          postponed_date: string | null
          postponed_reason: string | null
          status: Database["public"]["Enums"]["order_status"]
          subtotal: number
          total: number
          updated_at: string
          user_id: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "orders"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_guest_order_items: {
        Args: { p_lookup_token: string; p_order_id: string }
        Returns: {
          created_at: string
          discount_percent: number | null
          id: string
          order_id: string
          product_id: string | null
          product_image: string | null
          product_name: string
          quantity: number
          sale_price: number | null
          unit_price: number
          variant_color: string | null
          variant_color_hex: string | null
          variant_gender: string | null
          variant_id: string | null
          variant_size: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "order_items"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_guest_reservation: {
        Args: { p_lookup_token: string; p_reservation_id: string }
        Returns: {
          amount_paid: number
          cart_items: Json | null
          created_at: string
          customer_name: string | null
          customer_phone: string | null
          deposit_amount: number
          fulfillment: string
          id: string
          lookup_token: string | null
          notes: string | null
          paid_at: string | null
          payment_method: string | null
          pickup_date: string
          product_price: number
          remaining_amount: number
          reservation_number: string
          status: Database["public"]["Enums"]["reservation_status"]
          total_quantity: number | null
          updated_at: string
          user_id: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "reservations"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_top_delivered_products: {
        Args: { p_exclude_id?: string; p_limit?: number }
        Returns: {
          delivered_count: number
          product: Json
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      update_own_order_notes: {
        Args: { p_notes: string; p_order_id: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "user"
      order_status:
        | "received"
        | "preparing"
        | "delivering"
        | "delivered"
        | "cancelled"
        | "confirmed"
        | "reserved_partial"
        | "reserved_paid"
        | "postponed"
      parcel_size: "small" | "large" | "very_large"
      payment_method: "orange_money" | "wave" | "mtn_money" | "cash"
      payment_proof_status: "received" | "validated" | "rejected"
      reservation_status: "pending" | "confirmed" | "cancelled" | "fulfilled"
      user_profile_type:
        | "pregnant"
        | "new_parent"
        | "parent_1_3"
        | "parent_teen"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      app_role: ["admin", "user"],
      order_status: [
        "received",
        "preparing",
        "delivering",
        "delivered",
        "cancelled",
        "confirmed",
        "reserved_partial",
        "reserved_paid",
        "postponed",
      ],
      parcel_size: ["small", "large", "very_large"],
      payment_method: ["orange_money", "wave", "mtn_money", "cash"],
      payment_proof_status: ["received", "validated", "rejected"],
      reservation_status: ["pending", "confirmed", "cancelled", "fulfilled"],
      user_profile_type: [
        "pregnant",
        "new_parent",
        "parent_1_3",
        "parent_teen",
      ],
    },
  },
} as const
