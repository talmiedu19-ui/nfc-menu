// טיפוסי הנתונים של התפריט הציבורי.
// הם תואמים את סכמת בסיס הנתונים ב-supabase/migrations/0001_init.sql.

export type BusinessStatus = "active" | "suspended" | "frozen";

export type DietaryTag = "vegan" | "vegetarian" | "spicy" | "gluten_free";

export type Allergen =
  | "gluten"
  | "milk"
  | "eggs"
  | "nuts"
  | "peanuts"
  | "sesame"
  | "soy"
  | "fish"
  | "shellfish";

export interface BusinessHours {
  /** 0 = ראשון ... 6 = שבת */
  day: number;
  open: string | null;
  close: string | null;
  closed: boolean;
}

export interface Business {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  address: string | null;
  phone: string | null;
  instagramUrl: string | null;
  websiteUrl: string | null;
  logoUrl: string | null;
  coverUrl: string | null;
  primaryColor: string;
  secondaryColor: string;
  defaultLanguage: "he" | "en";
  status: BusinessStatus;
  hours: BusinessHours[];
}

export interface MenuItem {
  id: string;
  categoryId: string;
  name: string;
  description: string | null;
  /** מחיר באגורות (מספר שלם) */
  priceAgorot: number;
  imageUrl: string | null;
  /** אימוג'י לתצוגה כשאין תמונה (נתוני דמה בלבד) */
  placeholderEmoji?: string;
  ingredients: string | null;
  allergens: Allergen[];
  tags: DietaryTag[];
  isAvailable: boolean;
  isVisible: boolean;
  isFeatured: boolean;
  sortOrder: number;
}

export interface Category {
  id: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  isVisible: boolean;
  sortOrder: number;
  items: MenuItem[];
}

export interface PublicMenu {
  business: Business;
  categories: Category[];
}

export type MenuLookupResult =
  | { kind: "ok"; menu: PublicMenu }
  | { kind: "inactive"; businessName: string }
  | { kind: "redirect"; slug: string }
  | { kind: "not_found" };
