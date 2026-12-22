
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "categories": {
                  Row: {
                    "hidden": boolean,"id": number,"name": string,"sort": number
                  }
                  ComputedFields: never
                  Insert: {
                    "hidden"?: boolean,"id"?: number,"name": string,"sort"?: number
                  }
                  Update: {
                    "hidden"?: boolean,"id"?: number,"name"?: string,"sort"?: number
                  }
                  Relationships: [
                    
                  ]
                },"counter_redemptions": {
                  Row: {
                    "confirmed_at": string | null,"confirmed_by": string | null,"id": string,"member_id": string,"outlet_id": string,"points": number,"product_id": number,"requested_at": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "confirmed_at"?: string | null,"confirmed_by"?: string | null,"id"?: string,"member_id": string,"outlet_id": string,"points": number,"product_id": number,"requested_at"?: string,"status"?: string
                  }
                  Update: {
                    "confirmed_at"?: string | null,"confirmed_by"?: string | null,"id"?: string,"member_id"?: string,"outlet_id"?: string,"points"?: number,"product_id"?: number,"requested_at"?: string,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "counter_redemptions_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "counter_redemptions_outlet_id_fkey"
      columns: ["outlet_id"]
isOneToOne: false
      referencedRelation: "outlets"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "counter_redemptions_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"members": {
                  Row: {
                    "birthday": string | null,"code": string,"consented_at": string,"created_at": string,"email": string | null,"name": string,"phone": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "birthday"?: string | null,"code": string,"consented_at": string,"created_at"?: string,"email"?: string | null,"name": string,"phone"?: string | null,"user_id": string
                  }
                  Update: {
                    "birthday"?: string | null,"code"?: string,"consented_at"?: string,"created_at"?: string,"email"?: string | null,"name"?: string,"phone"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"order_counters": {
                  Row: {
                    "day": string,"n": number,"outlet_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "day": string,"n": number,"outlet_id": string
                  }
                  Update: {
                    "day"?: string,"n"?: number,"outlet_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_counters_outlet_id_fkey"
      columns: ["outlet_id"]
isOneToOne: false
      referencedRelation: "outlets"
      referencedColumns: ["id"]
    }
                  ]
                },"order_events": {
                  Row: {
                    "at": string,"by": string,"id": number,"note": string | null,"order_id": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "at"?: string,"by": string,"id"?: never,"note"?: string | null,"order_id": string,"status": string
                  }
                  Update: {
                    "at"?: string,"by"?: string,"id"?: never,"note"?: string | null,"order_id"?: string,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_events_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    }
                  ]
                },"order_items": {
                  Row: {
                    "id": number,"is_free": boolean,"name": string,"note": string,"options": NonNullable<Json>,"order_id": string,"points_cost": number,"product_id": number,"qty": number,"unit_price": number
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: never,"is_free"?: boolean,"name": string,"note"?: string,"options"?: NonNullable<Json>,"order_id": string,"points_cost"?: number,"product_id": number,"qty": number,"unit_price": number
                  }
                  Update: {
                    "id"?: never,"is_free"?: boolean,"name"?: string,"note"?: string,"options"?: NonNullable<Json>,"order_id"?: string,"points_cost"?: number,"product_id"?: number,"qty"?: number,"unit_price"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_items_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_items_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"orders": {
                  Row: {
                    "created_at": string,"day": string,"fee": number,"id": string,"idempotency_key": string,"member_discount": number,"member_id": string,"outlet_id": string,"payment_method": string,"payment_status": string,"pickup_at": string | null,"pickup_name": string,"pickup_phone": string,"points_earned": number,"points_used": number,"promo_discount": number,"promo_id": number | null,"promo_name": string | null,"ref": string,"service": string,"status": string,"subtotal": number,"tier_at_completion": string | null,"total": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"day": string,"fee"?: number,"id"?: string,"idempotency_key": string,"member_discount"?: number,"member_id": string,"outlet_id": string,"payment_method": string,"payment_status": string,"pickup_at"?: string | null,"pickup_name": string,"pickup_phone": string,"points_earned"?: number,"points_used"?: number,"promo_discount"?: number,"promo_id"?: number | null,"promo_name"?: string | null,"ref": string,"service": string,"status": string,"subtotal": number,"tier_at_completion"?: string | null,"total": number,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"day"?: string,"fee"?: number,"id"?: string,"idempotency_key"?: string,"member_discount"?: number,"member_id"?: string,"outlet_id"?: string,"payment_method"?: string,"payment_status"?: string,"pickup_at"?: string | null,"pickup_name"?: string,"pickup_phone"?: string,"points_earned"?: number,"points_used"?: number,"promo_discount"?: number,"promo_id"?: number | null,"promo_name"?: string | null,"ref"?: string,"service"?: string,"status"?: string,"subtotal"?: number,"tier_at_completion"?: string | null,"total"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "orders_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "orders_outlet_id_fkey"
      columns: ["outlet_id"]
isOneToOne: false
      referencedRelation: "outlets"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "orders_promo_id_fkey"
      columns: ["promo_id"]
isOneToOne: false
      referencedRelation: "promos"
      referencedColumns: ["id"]
    }
                  ]
                },"outlet_products": {
                  Row: {
                    "available": boolean,"ingredient_cost": number | null,"outlet_id": string,"price": number,"product_id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "available"?: boolean,"ingredient_cost"?: number | null,"outlet_id": string,"price": number,"product_id": number
                  }
                  Update: {
                    "available"?: boolean,"ingredient_cost"?: number | null,"outlet_id"?: string,"price"?: number,"product_id"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "outlet_products_outlet_id_fkey"
      columns: ["outlet_id"]
isOneToOne: false
      referencedRelation: "outlets"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "outlet_products_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"outlets": {
                  Row: {
                    "active": boolean,"city": string,"close_time": string | null,"id": string,"lead_minutes": number,"name": string,"open_time": string | null,"short_name": string,"slot_minutes": number,"sort": number
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"city": string,"close_time"?: string | null,"id": string,"lead_minutes"?: number,"name": string,"open_time"?: string | null,"short_name": string,"slot_minutes"?: number,"sort"?: number
                  }
                  Update: {
                    "active"?: boolean,"city"?: string,"close_time"?: string | null,"id"?: string,"lead_minutes"?: number,"name"?: string,"open_time"?: string | null,"short_name"?: string,"slot_minutes"?: number,"sort"?: number
                  }
                  Relationships: [
                    
                  ]
                },"payments": {
                  Row: {
                    "amount": number,"created_at": string,"id": string,"last_notification": Json | null,"order_id": string,"payment_type": string | null,"provider": string,"redirect_url": string | null,"snap_token": string | null,"status": string,"transaction_id": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"created_at"?: string,"id"?: string,"last_notification"?: Json | null,"order_id": string,"payment_type"?: string | null,"provider"?: string,"redirect_url"?: string | null,"snap_token"?: string | null,"status"?: string,"transaction_id"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "amount"?: number,"created_at"?: string,"id"?: string,"last_notification"?: Json | null,"order_id"?: string,"payment_type"?: string | null,"provider"?: string,"redirect_url"?: string | null,"snap_token"?: string | null,"status"?: string,"transaction_id"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "payments_order_id_fkey"
      columns: ["order_id"]
isOneToOne: true
      referencedRelation: "orders"
      referencedColumns: ["id"]
    }
                  ]
                },"points_ledger": {
                  Row: {
                    "created_at": string,"created_by": string | null,"expires_at": string | null,"id": number,"kind": string,"member_id": string,"note": string | null,"order_id": string | null,"outlet_id": string | null,"points": number,"receipt_no": string | null,"source_key": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"expires_at"?: string | null,"id"?: never,"kind": string,"member_id": string,"note"?: string | null,"order_id"?: string | null,"outlet_id"?: string | null,"points": number,"receipt_no"?: string | null,"source_key": string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"expires_at"?: string | null,"id"?: never,"kind"?: string,"member_id"?: string,"note"?: string | null,"order_id"?: string | null,"outlet_id"?: string | null,"points"?: number,"receipt_no"?: string | null,"source_key"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "points_ledger_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "points_ledger_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "points_ledger_outlet_id_fkey"
      columns: ["outlet_id"]
isOneToOne: false
      referencedRelation: "outlets"
      referencedColumns: ["id"]
    }
                  ]
                },"price_history": {
                  Row: {
                    "changed_at": string,"changed_by": string,"id": number,"new_price": number,"old_price": number,"outlet_id": string,"product_id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "changed_at"?: string,"changed_by": string,"id"?: never,"new_price": number,"old_price": number,"outlet_id": string,"product_id": number
                  }
                  Update: {
                    "changed_at"?: string,"changed_by"?: string,"id"?: never,"new_price"?: number,"old_price"?: number,"outlet_id"?: string,"product_id"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "price_history_outlet_id_fkey"
      columns: ["outlet_id"]
isOneToOne: false
      referencedRelation: "outlets"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "price_history_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"products": {
                  Row: {
                    "archived": boolean,"category_id": number,"created_at": string,"description": string | null,"drink_profile": Json | null,"id": number,"image_path": string | null,"kind": string,"name": string,"option_groups": NonNullable<Json>,"pair_product_id": number | null,"photo_checked": boolean,"prep_minutes": number | null,"sku": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "archived"?: boolean,"category_id": number,"created_at"?: string,"description"?: string | null,"drink_profile"?: Json | null,"id"?: number,"image_path"?: string | null,"kind": string,"name": string,"option_groups"?: NonNullable<Json>,"pair_product_id"?: number | null,"photo_checked"?: boolean,"prep_minutes"?: number | null,"sku"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "archived"?: boolean,"category_id"?: number,"created_at"?: string,"description"?: string | null,"drink_profile"?: Json | null,"id"?: number,"image_path"?: string | null,"kind"?: string,"name"?: string,"option_groups"?: NonNullable<Json>,"pair_product_id"?: number | null,"photo_checked"?: boolean,"prep_minutes"?: number | null,"sku"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "products_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "products_pair_product_id_fkey"
      columns: ["pair_product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"promos": {
                  Row: {
                    "active": boolean,"banner_path": string | null,"buy_qty": number | null,"created_at": string,"created_by": string | null,"ends_on": string,"get_qty": number | null,"id": number,"name": string,"outlet_id": string | null,"product_ids": (number)[],"show_in_app": boolean,"show_on_web": boolean,"starts_on": string,"title": string | null,"type": string,"value": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"banner_path"?: string | null,"buy_qty"?: number | null,"created_at"?: string,"created_by"?: string | null,"ends_on": string,"get_qty"?: number | null,"id"?: number,"name": string,"outlet_id"?: string | null,"product_ids"?: (number)[],"show_in_app"?: boolean,"show_on_web"?: boolean,"starts_on": string,"title"?: string | null,"type": string,"value"?: number | null
                  }
                  Update: {
                    "active"?: boolean,"banner_path"?: string | null,"buy_qty"?: number | null,"created_at"?: string,"created_by"?: string | null,"ends_on"?: string,"get_qty"?: number | null,"id"?: number,"name"?: string,"outlet_id"?: string | null,"product_ids"?: (number)[],"show_in_app"?: boolean,"show_on_web"?: boolean,"starts_on"?: string,"title"?: string | null,"type"?: string,"value"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "promos_outlet_id_fkey"
      columns: ["outlet_id"]
isOneToOne: false
      referencedRelation: "outlets"
      referencedColumns: ["id"]
    }
                  ]
                },"receipts": {
                  Row: {
                    "amount": number,"created_at": string,"created_by": string,"drinks": number,"member_id": string,"order_id": string | null,"outlet_id": string,"points": number,"receipt_no": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"created_at"?: string,"created_by": string,"drinks": number,"member_id": string,"order_id"?: string | null,"outlet_id": string,"points": number,"receipt_no": string
                  }
                  Update: {
                    "amount"?: number,"created_at"?: string,"created_by"?: string,"drinks"?: number,"member_id"?: string,"order_id"?: string | null,"outlet_id"?: string,"points"?: number,"receipt_no"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "receipts_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "receipts_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "receipts_outlet_id_fkey"
      columns: ["outlet_id"]
isOneToOne: false
      referencedRelation: "outlets"
      referencedColumns: ["id"]
    }
                  ]
                },"reward_claims": {
                  Row: {
                    "claimed_at": string,"kind": string,"member_id": string,"period": string
                  }
                  ComputedFields: never
                  Insert: {
                    "claimed_at"?: string,"kind": string,"member_id": string,"period": string
                  }
                  Update: {
                    "claimed_at"?: string,"kind"?: string,"member_id"?: string,"period"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reward_claims_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["user_id"]
    }
                  ]
                },"settings": {
                  Row: {
                    "birthday_points": number,"earn_rate": number,"id": boolean,"points_divisor": number,"points_expiry_months": number,"receipt_max_amount": number,"service_fee": number,"stamp_goal": number,"stamp_max_per_receipt": number,"tiers": NonNullable<Json>,"welcome_points": number
                  }
                  ComputedFields: never
                  Insert: {
                    "birthday_points"?: number,"earn_rate"?: number,"id"?: boolean,"points_divisor"?: number,"points_expiry_months"?: number,"receipt_max_amount"?: number,"service_fee"?: number,"stamp_goal"?: number,"stamp_max_per_receipt"?: number,"tiers"?: NonNullable<Json>,"welcome_points"?: number
                  }
                  Update: {
                    "birthday_points"?: number,"earn_rate"?: number,"id"?: boolean,"points_divisor"?: number,"points_expiry_months"?: number,"receipt_max_amount"?: number,"service_fee"?: number,"stamp_goal"?: number,"stamp_max_per_receipt"?: number,"tiers"?: NonNullable<Json>,"welcome_points"?: number
                  }
                  Relationships: [
                    
                  ]
                },"staff": {
                  Row: {
                    "active": boolean,"created_at": string,"email": string | null,"name": string,"role": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"created_at"?: string,"email"?: string | null,"name": string,"role": string,"user_id": string
                  }
                  Update: {
                    "active"?: boolean,"created_at"?: string,"email"?: string | null,"name"?: string,"role"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"staff_outlets": {
                  Row: {
                    "outlet_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "outlet_id": string,"user_id": string
                  }
                  Update: {
                    "outlet_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "staff_outlets_outlet_id_fkey"
      columns: ["outlet_id"]
isOneToOne: false
      referencedRelation: "outlets"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "staff_outlets_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "staff"
      referencedColumns: ["user_id"]
    }
                  ]
                },"stamp_events": {
                  Row: {
                    "created_at": string,"created_by": string,"id": number,"kind": string,"member_id": string,"outlet_id": string,"qty": number,"receipt_no": string | null,"redeem_no": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by": string,"id"?: never,"kind": string,"member_id": string,"outlet_id": string,"qty": number,"receipt_no"?: string | null,"redeem_no"?: number | null
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string,"id"?: never,"kind"?: string,"member_id"?: string,"outlet_id"?: string,"qty"?: number,"receipt_no"?: string | null,"redeem_no"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "stamp_events_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "stamp_events_outlet_id_fkey"
      columns: ["outlet_id"]
isOneToOne: false
      referencedRelation: "outlets"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "adjust_points":
{ Args: { "p_actor": string,"p_member": string,"p_note": string,"p_points": number }; Returns: {
              "created_at": string,
"created_by": string | null,
"expires_at": string | null,
"id": number,
"kind": string,
"member_id": string,
"note": string | null,
"order_id": string | null,
"outlet_id": string | null,
"points": number,
"receipt_no": string | null,
"source_key": string
            }
                          SetofOptions: {
        from: "*"
        to: "points_ledger"
        isOneToOne: true
        isSetofReturn: false
      } },
"anonymize_member":
{ Args: { "p_member": string }; Returns: undefined
                           },
"apply_payment":
{ Args: { "p_amount": number,"p_payment": string,"p_payment_type": string,"p_raw": Json,"p_status": string,"p_transaction_id": string }; Returns: {
              "created_at": string,
"day": string,
"fee": number,
"id": string,
"idempotency_key": string,
"member_discount": number,
"member_id": string,
"outlet_id": string,
"payment_method": string,
"payment_status": string,
"pickup_at": string | null,
"pickup_name": string,
"pickup_phone": string,
"points_earned": number,
"points_used": number,
"promo_discount": number,
"promo_id": number | null,
"promo_name": string | null,
"ref": string,
"service": string,
"status": string,
"subtotal": number,
"tier_at_completion": string | null,
"total": number,
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "orders"
        isOneToOne: true
        isSetofReturn: false
      } },
"claim_birthday":
{ Args: { "p_at"?: string,"p_member": string }; Returns: {
              "created_at": string,
"created_by": string | null,
"expires_at": string | null,
"id": number,
"kind": string,
"member_id": string,
"note": string | null,
"order_id": string | null,
"outlet_id": string | null,
"points": number,
"receipt_no": string | null,
"source_key": string
            }
                          SetofOptions: {
        from: "*"
        to: "points_ledger"
        isOneToOne: true
        isSetofReturn: false
      } },
"confirm_counter_redemption":
{ Args: { "p_actor": string,"p_request": string }; Returns: {
              "confirmed_at": string | null,
"confirmed_by": string | null,
"id": string,
"member_id": string,
"outlet_id": string,
"points": number,
"product_id": number,
"requested_at": string,
"status": string
            }
                          SetofOptions: {
        from: "*"
        to: "counter_redemptions"
        isOneToOne: true
        isSetofReturn: false
      } },
"create_order":
{ Args: { "p": Json }; Returns: {
              "created_at": string,
"day": string,
"fee": number,
"id": string,
"idempotency_key": string,
"member_discount": number,
"member_id": string,
"outlet_id": string,
"payment_method": string,
"payment_status": string,
"pickup_at": string | null,
"pickup_name": string,
"pickup_phone": string,
"points_earned": number,
"points_used": number,
"promo_discount": number,
"promo_id": number | null,
"promo_name": string | null,
"ref": string,
"service": string,
"status": string,
"subtotal": number,
"tier_at_completion": string | null,
"total": number,
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "orders"
        isOneToOne: true
        isSetofReturn: false
      } },
"ensure_member":
{ Args: { "p_birthday": string,"p_email": string,"p_name": string,"p_phone": string,"p_user": string }; Returns: {
              "birthday": string | null,
"code": string,
"consented_at": string,
"created_at": string,
"email": string | null,
"name": string,
"phone": string | null,
"user_id": string
            }
                          SetofOptions: {
        from: "*"
        to: "members"
        isOneToOne: true
        isSetofReturn: false
      } },
"import_products":
{ Args: { "p_actor": string,"p_rows": Json }; Returns: Json
                           },
"insights":
{ Args: { "p_from": string,"p_outlet": string,"p_to": string }; Returns: Json
                           },
"member_balance":
{ Args: { "p_at"?: string,"p_member": string }; Returns: {
              "balance": number,"lifetime": number,"next_expiry_at": string,"next_expiry_points": number,"stamps": number
            }[]
                           },
"outlet_queue":
{ Args: { "p_outlet": string }; Returns: number
                           },
"product_pairs":
{ Args: { "p_outlet": string,"p_product": number }; Returns: number[]
                           },
"redeem_free_drink":
{ Args: { "p_actor": string,"p_member": string,"p_outlet": string }; Returns: {
              "created_at": string,
"created_by": string,
"id": number,
"kind": string,
"member_id": string,
"outlet_id": string,
"qty": number,
"receipt_no": string | null,
"redeem_no": number | null
            }
                          SetofOptions: {
        from: "*"
        to: "stamp_events"
        isOneToOne: true
        isSetofReturn: false
      } },
"request_counter_redemption":
{ Args: { "p_member": string,"p_outlet": string,"p_product": number }; Returns: {
              "confirmed_at": string | null,
"confirmed_by": string | null,
"id": string,
"member_id": string,
"outlet_id": string,
"points": number,
"product_id": number,
"requested_at": string,
"status": string
            }
                          SetofOptions: {
        from: "*"
        to: "counter_redemptions"
        isOneToOne: true
        isSetofReturn: false
      } },
"save_product":
{ Args: { "p": Json,"p_actor": string }; Returns: {
              "archived": boolean,
"category_id": number,
"created_at": string,
"description": string | null,
"drink_profile": Json | null,
"id": number,
"image_path": string | null,
"kind": string,
"name": string,
"option_groups": NonNullable<Json>,
"pair_product_id": number | null,
"photo_checked": boolean,
"prep_minutes": number | null,
"sku": string | null,
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "products"
        isOneToOne: true
        isSetofReturn: false
      } },
"save_receipt":
{ Args: { "p_actor": string,"p_amount": number,"p_drinks": number,"p_member": string,"p_outlet": string,"p_receipt_no": string }; Returns: {
              "amount": number,
"created_at": string,
"created_by": string,
"drinks": number,
"member_id": string,
"order_id": string | null,
"outlet_id": string,
"points": number,
"receipt_no": string
            }
                          SetofOptions: {
        from: "*"
        to: "receipts"
        isOneToOne: true
        isSetofReturn: false
      } },
"set_order_status":
{ Args: { "p_actor": string,"p_order": string,"p_receipt_no"?: string,"p_to": string }; Returns: {
              "created_at": string,
"day": string,
"fee": number,
"id": string,
"idempotency_key": string,
"member_discount": number,
"member_id": string,
"outlet_id": string,
"payment_method": string,
"payment_status": string,
"pickup_at": string | null,
"pickup_name": string,
"pickup_phone": string,
"points_earned": number,
"points_used": number,
"promo_discount": number,
"promo_id": number | null,
"promo_name": string | null,
"ref": string,
"service": string,
"status": string,
"subtotal": number,
"tier_at_completion": string | null,
"total": number,
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "orders"
        isOneToOne: true
        isSetofReturn: false
      } },
"update_outlet_products":
{ Args: { "p_actor": string,"p_available"?: boolean,"p_cost"?: number,"p_outlet": string,"p_price"?: number,"p_products": (number)[] }; Returns: {
              "available": boolean,
"ingredient_cost": number | null,
"outlet_id": string,
"price": number,
"product_id": number
            }[]
                          SetofOptions: {
        from: "*"
        to: "outlet_products"
        isOneToOne: false
        isSetofReturn: true
      } }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            
          }
        }
} as const
