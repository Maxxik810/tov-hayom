# Tov Hayom (טוב היום)

**One verified day-trip idea every day, for families in the south of Israel.**

Live site: **https://tov-hayom.vercel.app**

The project story, in Hebrew: **https://tov-hayom.vercel.app/case-study.html**

<p align="center">
  <img src="docs/screenshots/phone-home.png" width="260" alt="Today's card on a phone">
  <img src="docs/screenshots/phone-details.png" width="260" alt="Place details with the Why trust it box">
  <img src="docs/screenshots/phone-chat.png" width="260" alt="The chat answering with a verified place">
</p>

## In 30 seconds (for recruiters)

- **The problem:** "What do we do today?" Search results are full of places that closed, moved or changed their hours.
- **The product:** every evening an automation picks one place for tomorrow. Each place shows a "Verified" badge and the date it was last checked against an official source.
- **The rule that makes it trustworthy:** a place is "Verified" only if it has an official source, its hours match that source, and the check is no older than 90 days. After 90 days the badge drops by itself.
- **Where AI is used, and where it is not:** Gemini only writes the short daily sentence, understands what the visitor typed in the chat, and sorts error reports. It never picks a place and never verifies anything. Places come only from the verified list.
- **Built by me, end to end:** product spec, design, front end, serverless back end, database, three n8n automations, tests and launch. Solo project, AI and automation implementation course, John Bryce, 2026.
- **Tested by 7 peers from my course, average score 95.7/100.**

## What the visitor gets

| | |
|---|---|
| **Today's trip** | One place a day, with a photo, a one-line reason to go, the Verified badge and the check date |
| **Open today** | Every card says if the place is open today |
| **More places** | A shelf of all verified places, with filters by city, type and "good for" (families, free entry, accessible) |
| **Near me** | Sorts the shelf by distance, inside the browser. The location is never sent or saved |
| **Surprise me** | A random verified place, one tap |
| **Why trust it** | Inside every place: which official source it was checked against, and when |
| **And then eat** | A verified food place in the same area as the attraction |
| **"What do we do today?" chat** | Type in plain Hebrew ("something in nature in Ashkelon") and get verified places |
| **Report a mistake** | Visitors can report wrong hours or a closed place, and I get an email |

<p align="center">
  <img src="docs/screenshots/phone-surprise.png" width="260" alt="Surprise me picks a random verified place">
  <img src="docs/screenshots/phone-food-pairing.png" width="260" alt="Place details with a food place to go to after">
</p>

<p align="center">
  <img src="docs/screenshots/desktop-home.png" width="800" alt="The home page on a computer">
</p>

## How it is built

```mermaid
flowchart LR
    V[Visitor's phone or computer] -->|HTTPS| S[Static site on Vercel<br>HTML, CSS, JavaScript]
    S --> F[One server function<br>api/trip.js]
    F --> DB[(Supabase<br>3 locked tables)]
    F --> G[Gemini Flash<br>sentence, chat, report sorting]
    N[n8n on Railway] -->|every evening 20:00| F
    F -->|new report| N
    N -->|email| M[Me]
```

- **Front end:** plain HTML, CSS and JavaScript, no framework and no build step. Hebrew, right to left, phone first.
- **Back end:** one Vercel serverless function with a small set of actions (home, daily, chat, report and admin actions).
- **Database:** Supabase with 3 tables (`places`, `daily_cards`, `source_log`). Row Level Security is on for all of them with no public policies, so the browser cannot read the database at all. Only the server function can, with a secret key.
- **Secrets:** no key is ever in the browser or in this repository. Keys live only in Vercel environment variables.

## Automations (n8n)

1. **Daily card:** every evening at 20:00 Israel time, n8n asks the server to create tomorrow's card. It retries up to 3 times, runs again at 06:00 as a backup, and emails me if it still fails.
2. **Report email:** when a visitor reports a mistake, n8n emails me the report so I can fix the place.
3. **Expiry email:** every Sunday, n8n emails me the places whose check runs out in the next two weeks, with a link to each official source.

All three workflows are in the [`n8n`](n8n) folder, without any secrets.

## AI safety and tests

- The chat model only extracts category, area and keywords from fixed lists. The reply line is built by the code, so the model cannot invent a place.
- Every AI sentence is checked in code. If Gemini fails or the sentence breaks a rule, the card uses a fixed template sentence instead.
- The visitor's chat message is not saved.
- **118 automated tests** (Node test runner) cover the daily pick, the chat, the shelf filters, opening days, the trust rules and reports.
- The prompts were tested by hand on real cases, see [`ai-tests.md`](ai-tests.md).

## Numbers

- **33** verified places in 6 areas
- **118** automated tests, all passing
- **Lighthouse:** performance 98, accessibility 100 (it started at 74)
- Accessibility statement and privacy page in Hebrew

## What I learned

- Writing the trust rule first, before any code, kept the whole product honest.
- Keeping AI away from decisions, and using it only for wording and understanding text, made it safe to put in front of real users.
- Small milestones with a working version at the end of each one.

## Run it yourself

Setup steps for Supabase, Vercel and n8n are in [`SETUP.md`](SETUP.md).

---

## בעברית בקצרה

**טוב היום** נותן כל יום רעיון אחד לטיול, במקום שנבדק מול מקור רשמי. מקום מקבל את התג "מאומת" רק אם יש לו מקור רשמי, שעות הפתיחה תואמות למקור, והבדיקה לא ישנה מ-90 יום. הבינה המלאכותית רק מנסחת ומבינה טקסט, היא לא בוחרת מקומות ולא מאמתת.

7 עמיתים מהקורס ניסו את האתר ונתנו לו ציון ממוצע של 95.7.

נבנה על ידי מקסימיליאן אליסייב כפרויקט גמר בקורס הטמעת AI ואוטומציה בג'ון ברייס, 2026.
