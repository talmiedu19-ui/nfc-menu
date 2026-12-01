import { z } from "zod";

export const ALLERGEN_CODES = [
  "gluten",
  "milk",
  "eggs",
  "nuts",
  "peanuts",
  "sesame",
  "soy",
  "fish",
  "shellfish",
] as const;

export const DIETARY_CODES = [
  "vegan",
  "vegetarian",
  "spicy",
  "gluten_free",
] as const;

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `עד ${max} תווים`)
    .transform((v) => (v === "" ? null : v));

const optionalUrl = z
  .string()
  .trim()
  .max(300)
  .transform((v) => (v === "" ? null : v))
  .refine((v) => v === null || /^https?:\/\/.+/i.test(v), {
    message: "הקישור חייב להתחיל ב-http:// או https://",
  });

const hexColor = z
  .string()
  .trim()
  .regex(/^#[0-9a-fA-F]{6}$/, "צבע לא תקין");

export const categorySchema = z.object({
  name: z.string().trim().min(1, "יש להזין שם").max(60, "עד 60 תווים"),
  description: optionalText(200),
  isVisible: z.boolean(),
});

/** מחיר בשקלים כפי שהוקלד (למשל 54 או 54.5), מומר לאגורות שלמות. */
export const priceSchema = z
  .string()
  .trim()
  .transform((v) => v.replace(",", "."))
  .refine((v) => /^\d{1,5}(\.\d{1,2})?$/.test(v), {
    message: "מחיר לא תקין (למשל 54 או 54.50)",
  })
  .transform((v) => Math.round(parseFloat(v) * 100));

export const itemSchema = z.object({
  name: z.string().trim().min(1, "יש להזין שם מנה").max(80, "עד 80 תווים"),
  description: optionalText(400),
  ingredients: optionalText(300),
  price: priceSchema,
  categoryId: z.string().uuid("יש לבחור קטגוריה"),
  isAvailable: z.boolean(),
  isVisible: z.boolean(),
  isFeatured: z.boolean(),
  tags: z.array(z.enum(DIETARY_CODES)),
  allergens: z.array(z.enum(ALLERGEN_CODES)),
});

export const settingsSchema = z.object({
  name: z.string().trim().min(1, "יש להזין שם עסק").max(80, "עד 80 תווים"),
  description: optionalText(400),
  address: optionalText(150),
  phone: z
    .string()
    .trim()
    .max(30)
    .transform((v) => (v === "" ? null : v))
    .refine((v) => v === null || /^[\d\s+\-()]{6,30}$/.test(v), {
      message: "מספר טלפון לא תקין",
    }),
  instagramUrl: optionalUrl,
  websiteUrl: optionalUrl,
});

export const designSchema = z.object({
  primaryColor: hexColor,
  secondaryColor: hexColor,
});

export const hoursSchema = z.array(
  z.object({
    day: z.number().int().min(0).max(6),
    closed: z.boolean(),
    open: z.string().regex(/^\d{2}:\d{2}$/).nullable(),
    close: z.string().regex(/^\d{2}:\d{2}$/).nullable(),
  }),
);

export const idListSchema = z.array(z.string().uuid()).max(500);
