# Tov Hayom: הקמה

השלבים להרים עותק של האתר. ההסבר על המוצר נמצא ב-[README.md](README.md).

## הסטאק
- אתר סטטי: HTML, CSS ו-JavaScript, בלי כלי בנייה.
- Vercel: מגיש את הדפים ואת הפונקציה `api/trip.js`, באותה כתובת.
- Supabase: שלוש טבלאות נעולות. רק הפונקציה ניגשת אליהן, עם המפתח הסודי.

## הקמה

### 1. Supabase
1. פרויקט חדש ב-Supabase.
2. SQL Editor: מריצים את `supabase/schema.sql` פעם אחת.
3. בודקים ב-Table Editor: `places`, `daily_cards`, `source_log`, ובכל אחת RLS דולק, בלי policy.
4. אם Supabase מציע להוסיף policy או grant ל-`anon`, לא מקבלים.
5. מייבאים את `supabase/places.csv` לטבלה `places` (Table Editor, Import data from CSV).

### 2. Vercel
1. New Project, מייבאים את הריפו הזה. Framework Preset: Other. בלי Build Command.
2. משתני סביבה (Settings, Environment Variables):
   | שם | סוג | מאיפה |
   |---|---|---|
   | `SUPABASE_URL` | Config | Supabase, Project Settings, Data API |
   | `SUPABASE_SECRET_KEY` | Sensitive (Production) | Supabase, Project Settings, API Keys, מפתח `sb_secret_...` |
   | `AUTOMATION_SECRET` | Sensitive (Production) | מחרוזת אקראית ארוכה. אותה מחרוזת תיכנס ל-n8n |
   | `GEMINI_API_KEY` | Sensitive (Production) | Google AI Studio. בשביל המשפט היומי, הצ'אט ומיון הדיווחים |
   | `GEMINI_MODEL` | Config, לא חובה | שם מודל אחר במקום ברירת המחדל |
   | `PLACES_API_KEY` | Sensitive (Production) | Google Cloud. בשביל הדירוג מ-Google Maps |
   | `N8N_WEBHOOK_URL` | Config | כתובת ה-webhook של זרימת הדיווחים ב-n8n |
   | `N8N_WEBHOOK_SECRET` | Sensitive (Production) | מחרוזת אקראית. אותה מחרוזת תיכנס ל-n8n |
3. Redeploy אחרי כל שינוי במשתנה.

## הפעולות
| `action` | שיטה | מה עושה |
|---|---|---|
| `home` | GET | הכרטיס של היום (לפי שעון ישראל) והמדף. רק מקומות מאומתים ונבדקים שלא חסומים |
| `daily` | POST | בוחר מקום ליום אחד וכותב אותו ל-`daily_cards` ול-`source_log`. דורש `Authorization: Bearer <AUTOMATION_SECRET>` |

יצירת כרטיס ידנית (PowerShell, הסוד נלקח ממשתנה ולא נכתב בפקודה):
```powershell
curl.exe -s -X POST "https://tov-hayom.vercel.app/api/trip?action=daily" -H "Authorization: Bearer $env:TOV_AUTOMATION_SECRET" -H "Content-Type: application/json" -d '{\"date\":\"2026-11-10\"}'
```
בלי `date`, הכרטיס נוצר למחר. כרטיס שכבר קיים לא משתנה (`created: false`).

## בדיקה
- `action` לא מוכר: 400. שיטה לא נכונה: 405. סוד חסר או שגוי: 401. תמיד JSON, תמיד `Cache-Control: no-store`.

## מפתחות
אין אף מפתח בריפו. המפתחות הסודיים נשמרים רק ב-Vercel. `.env.example` מכיל רק את השמות.

## n8n: daily card workflow

`n8n/daily-card.json` is the daily card workflow (every evening 20:00, Israel time). It has no secrets. After importing it into n8n:

1. Connect a Header Auth credential to the "Create tomorrow card" node. Header name `Authorization`, value `Bearer ` followed by the `AUTOMATION_SECRET` value.
2. Connect a Gmail OAuth2 credential to the "Send a message" node and replace `YOUR_EMAIL` with the address that should get the failure email.

## n8n: report email workflow

`n8n/report-email.json` is automation 2: every report a visitor sends (action `report`) calls this webhook, and n8n emails the admin. It has no secrets. After importing it into n8n:

1. Connect a Header Auth credential to the "New report" node. Header name `x-webhook-secret`, value = the `N8N_WEBHOOK_SECRET` value in Vercel.
2. Connect the Gmail OAuth2 credential to the "Email to Max" node and replace `YOUR_EMAIL`.
3. Publish, then put the production webhook URL in Vercel as `N8N_WEBHOOK_URL` and redeploy.

## n8n: expiry email workflow

`n8n/expiry-email.json` is automation 3: every Sunday at 09:00 (Israel time) it asks the server (action `expiring`) which places have a check that runs out in the next two weeks, and emails the list. No places, no email. It never changes a date or a level. It has no secrets. After importing it into n8n:

1. Connect the same Header Auth credential as in the daily card workflow to the "Get expiring places" node.
2. Connect the Gmail OAuth2 credential to both email nodes and replace `YOUR_EMAIL`.
