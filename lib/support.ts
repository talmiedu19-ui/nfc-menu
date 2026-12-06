/**
 * מצב תמיכה: מנהל מערכת "נכנס" לניהול של עסק מסוים.
 * ה-cookie מכיל רק מזהה עסק. הוא לא נותן הרשאה בפני עצמו: בכל בקשה השרת בודק
 * שהמשתמש המחובר הוא מנהל מערכת (platform_admins), ולכן אי אפשר לזייף אותו.
 */
export const SUPPORT_COOKIE = "support_business";
export const SUPPORT_MAX_AGE_SEC = 4 * 60 * 60; // 4 שעות

export const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
