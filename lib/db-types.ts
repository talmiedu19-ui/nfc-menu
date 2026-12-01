// שורות גולמיות מבסיס הנתונים (שמות עמודות כפי שהן ב-SQL).

export interface BusinessRow {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  address: string | null;
  phone: string | null;
  instagram_url: string | null;
  website_url: string | null;
  logo_url: string | null;
  cover_url: string | null;
  primary_color: string;
  secondary_color: string;
  default_language: string;
  status: "active" | "suspended" | "frozen";
  created_at: string;
}

export interface HoursRow {
  day_of_week: number;
  open_time: string | null;
  close_time: string | null;
  is_closed: boolean;
}

export interface CategoryRow {
  id: string;
  business_id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  sort_order: number;
  is_visible: boolean;
  deleted_at: string | null;
}

export interface ItemRow {
  id: string;
  business_id: string;
  category_id: string;
  name: string;
  description: string | null;
  price_agorot: number;
  image_url: string | null;
  ingredients: string | null;
  is_available: boolean;
  is_visible: boolean;
  is_featured: boolean;
  sort_order: number;
  deleted_at: string | null;
}

export interface TagRow {
  item_id: string;
  kind: "dietary" | "allergen";
  code: string;
}
