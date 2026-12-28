# Resonance roadmap — after the holiday

Made 24 Dec 2026, updated 28 Dec. v21 is built and waiting to ship (all 298 readings written in English and Bulgarian). **Section 8 is the detailed plan for the engaging layer: levels, more moods, collections.** You approve each release before work starts.

## 0. What you asked for (27 Dec recap)
- **Premium, hand-written readings.** No AI-generated text and no generic templates. Every reading is written once, by us, and ships inside the app.
- **An engaging app with levelling up,** worth paying for.
- **Notifications on by default.** Every notification type is switched on. Android 13+ still requires the user to tap "Allow", so the app asks during onboarding.
- **Yearly subscription by default.** Yearly is the big, preselected option with a 7-day free trial, and monthly becomes a small link underneath.
- **More habit-forming features than the first plan** (section 3F).

---

## 1. Where the app stands

**What's already strong**
- The astrology is real: actual planet positions, the birth chart, houses and live transits. Many competitors fake this part.
- There's a lot of content: tarot (78 cards), runes, chakras, yoga, breathwork, meditation, frequencies, crystals, the Moon, compatibility.
- The design looks premium, the app works offline, and it's in 15 languages.

**Why people leave** (from walking through the code)

| # | Problem | What's in the app today |
|---|---|---|
| 1 | **Nothing calls people back** | Notifications are off by default and the app never asks for them. Most users never get a single reminder. |
| 2 | **Readings feel the same every day** | The text is built from small blocks: one per planet, one per aspect type. |
| 3 | **Progress is hidden** | Streaks, 9 streak milestones (3 → 365 days) and a growing aura already exist, but they sit deep inside You → Journal. There are no levels and nothing to collect. |
| 4 | **No sharing at all** | There's no share button anywhere, so the app gets no free word-of-mouth installs. Astrology apps grow mostly through screenshots and shared cards. |
| 5 | **No free trial** | The paywall goes straight to payment. *(Correction: earlier I said the paywall mentions a trial. It doesn't. The text key is named "trial", but the text has no trial in it.)* |
| 6 | **No measuring** | We can't see which features people use or where they drop off. |

**Marketing opinion:** fix the leaky bucket before pouring in more water. While people leave in the first week, every euro on Meta ads buys installs that disappear. Keep ads small, or pause them, until v21 and v22 are out.

---

## 2. The big idea: a daily loop

Every popular habit app runs the same loop, and Resonance has the pieces but doesn't connect them:

1. **Reason to open:** a well-timed notification, a widget, a Moon event.
2. **Something new:** today's reading, a new card for your collection, a streak star.
3. **Progress that grows:** a level, a collection, an aura that's clearly *yours*.
4. **Something to show off:** a shareable card that brings in a friend.

**Rule for free vs Pro:** collecting, levels and streaks are **free for everyone**, because they're what bring people back. Pro makes them *richer*: deep readings of collected cards, rare cosmetics, AI readings.

---

## 3. The features

### A. Level up: "Your Path through the chakras"
- You earn **Light** for real actions:
  - daily check-in
  - opening the reading
  - drawing a card or rune
  - each practice minute (with a daily cap)
  - writing in the journal
  - Moon rituals
- **7 levels, Root → Crown.** Your aura orb takes on your current chakra's colour, so the aura becomes your avatar. After Crown comes "Luminary 1, 2, 3…" with stars.
- **Each level unlocks cosmetics only:** aura effects, tarot card backs, accent themes and a title ("Seeker", "Initiate", "Adept", "Oracle"…). These never lock content.
- The You tab shows the level up top, and every new level gets a small celebration screen.

### B. Collectibles
1. **Your Deck (78 tarot cards).** Each daily draw adds the card to your collection. Cards you haven't found yet show as silhouettes, with counts like "Major Arcana 9/22". Each card's page shows the date you first drew it, plus your note. This is the cheapest and strongest one, because the daily draw already exists.
2. **Rune Bag (24 runes):** works the same way.
3. **Crystal Cabinet:** the crystal of the day goes into your cabinet.
4. **Moon Stamps:** set an intention at the new Moon and look back at it at the full Moon. That's 13 stamps a year, and the Moon notifications already exist.
5. **Sky event badges:** "Survived Mercury retrograde", "Eclipse witness", "Saturn return". They're time-limited and very shareable.
6. **Constellation streak:** each practice day lights a star in your Sun sign's constellation, and a finished constellation earns a badge. This replaces the plain number "5 day streak".
7. **Moon Shield:** one missed day a week doesn't break your streak. Losing a long streak is a top reason people quit, which is why Duolingo has its streak freeze.

### C. Personal touches
- **The detailed free readings** from the last plan:
  - a specific text for each of about 300 planet combinations;
  - timing: when each influence started, peaks and ends;
  - references to your own mood check-ins.
- **"What brings you here?"** in onboarding: love, calm, purpose, career or spiritual growth. The answer shapes which parts of the readings get emphasis, the default practice and the notification wording.
- **Birthday moment:** a solar-return reading, a notification and a special aura for the day. It's cheap to build and very memorable.
- **Weekly review every Sunday:** your mood trend, practices, cards drawn and the week's main influence, as a screenshot-worthy card.
- **Today adapts to you:** features you use often move up, and ones you never open move down.
- **Birth-time nudge:** "Add your birth time to unlock house readings". Without a birth time, readings stay general.

### D. Growth
- **Share cards** in Instagram-story format (9:16), each with the app name and link:
  - daily card
  - a line from the reading
  - compatibility %
  - badges
  - your "cosmic signature" (Sun, Moon, Rising)
- **Compatibility invite:** "Check our compatibility" sends a link. When your friend installs the app, you both unlock the full compatibility reading. This is a built-in referral loop.
- **7-day free trial on the yearly plan,** with the paywall shown right after a "wow" moment, not at random. You set the trial up in Play Console, and I update the paywall.
- **Win-back offer:** Play Console can show people who cancelled a discount to come back. That fits our first customer.
- **Ask for a rating at a happy moment,** for example after a 7-day streak, using Google's in-app review prompt. More ratings rank the app higher.
- **Meta SDK,** so Meta can count installs and optimise your ads.

### E. Developer health
- **Load only the phone's language.** Today all 15 languages load at startup, and that's most of the 4.2 MB main app file. Loading one makes the app start faster and leaves room for the bigger readings library.
- **Simple, private usage stats** (stored in our own Supabase), showing which features people open and day-1, day-7 and day-30 return rates. The Play Console Data safety form needs a small update for this.
- **Error logging,** so crashes on real phones reach us and not just bad reviews.
- **Android home-screen widget** showing today's card, the Moon and today's energy. This needs native Android code, so it's the biggest single item here.

### F. More habit-forming features (added 27 Dec)
1. **Daily ritual (3 small steps):** check in → draw your card → a 1-minute practice. Finishing all 3 opens a **cosmic gift**: bonus Light, and sometimes a rare item.
2. **Gilded cards:** about 1 in 15 draws is a gold-foil version of the card, a rarer collectible. Nobody knows when the next one comes, and that unknown is what keeps people drawing.
3. **"Tomorrow" teaser:** an evening notification built from the user's real sky, for example "Tomorrow Venus touches your Moon 💗 Your reading opens at 8:00." People open the app the next morning to see it.
4. **Sky seasons:** Mercury retrograde, eclipse season, solstices. Each runs 2–3 weeks, with its own badge and a limited card back. It feels urgent, but it's real, because the sky really does it.
5. **Weekly challenges,** for example "7 days of Heart: do the Heart flow 5 times this week" → badge.
6. **Level-up moments:** a full-screen celebration with a haptic tap and a sound.
7. **A head start:** new users begin with the first level already 30% filled. People finish what's already started.
8. **Relight a broken streak:** within 24 hours, do 2 practices to bring it back. Never paid.
9. **Personal milestones,** like "100th card drawn" or "First full-Moon ritual".
10. **Monthly letter (Pro):** on the 1st, a long hand-written reading for the month ahead, built from that month's real sky.

**Guardrails:**
- No fake countdown timers.
- No guilt-trip messages.
- At most 2 notifications a day.
- Every notification is easy to switch off in Settings.

If notifications get annoying, people switch them all off or uninstall, and pushy tactics can also break Play Store rules.

---

## 4. The release plan

| Release | Theme | What's in it |
|---|---|---|
| **v21** | **Reasons to come back** | Notifications on by default (asked in onboarding) · "Tomorrow" teaser · evening streak saver · yearly-first paywall with 7-day trial · Moon Shield + relight · birthday moment · hand-written readings part 1 (English + Bulgarian) · load only the phone's language · usage stats |
| **v22** | **Level up & moods** (section 8) | 12 moods + "what's it about?" + an instant written answer · Light + 7 chakra levels + titles · level-up celebration · daily ritual + cosmic gift · Beginner's Path quests · new Today header · You tab becomes "Your Path" |
| **v23** | **Collect** (section 8) | Your Deck + gilded cards · Rune Bag · Crystal Cabinet · Moon Stamps · constellation streak · badge cabinet · weekly challenges · mood patterns · readings in the other 13 languages |
| **v24** | **Share & grow** | Share cards + cosmic signature · compatibility invites · rating prompt · Meta SDK · paywall at "wow" moments · sky seasons |
| **v25** | **Feels like mine** | Onboarding intention · weekly review · Today adapts · tarot spread patterns + astrology links · home-screen widget |

**Your tasks (Play Console / accounts):**
- [ ] Add a 7-day free trial to the yearly plan (before v21 now).
- [ ] Create a win-back offer for people who cancelled.
- [ ] Update the Data safety form when usage stats ship (v21).
- [ ] Keep Meta ads small until v22 is live.

---

## 5. How we'll know it's working

The free numbers in Play Console (Statistics) and RevenueCat:
- **Day-1 / Day-7 / Day-30 retention:** the main target. Write down today's numbers before v21 ships, then compare after each release.
- **Notification opt-in rate:** v21 should move this from about 0% to 50%+.
- **Trial starts and trial → paid conversion:** from v23.
- **Shares and invite installs:** from v23.

---

## 6. Step by step

### The rhythm for every release
1. **You** say "go v21" (or whichever release is next).
2. **I** build it one part at a time. After each part I run the checks and show you screenshots.
3. **You** test on your phone, using the Wi-Fi link or Android Studio ▶.
4. **You** say "ship it". **I** bump the version, build the signed AAB and write the release notes.
5. **You** upload it to Play Console, then commit and push in VS Code.
6. We watch the numbers for about a week, then start the next release.

### Before we start: prep steps (no code yet)
| # | Who | Step | Done when |
|---|---|---|---|
| P1 | **you** | Answer the open decisions (list below) | I have your answers |
| P2 | me | **Preview screens** of the new onboarding notification step, the yearly-first paywall, the You tab with your level and Deck, the daily ritual on Today, and a level-up celebration | **You approve or tweak the look** |
| P3 | me | **Rule sheet:** Light per action, level thresholds, gilded-card odds, Moon Shield and relight rules, the notification schedule and wording (max 2 a day) | **You approve** |
| P4 | me | **10 sample readings** in English and Bulgarian | **You approve the tone** |
| P5 | **you** | Play Console → Monetize → Subscriptions → yearly → add a **7-day free trial** offer for new customers | The offer is active |
| P6 | **you** | Write down today's numbers (Play Console: installs, uninstalls, active users; RevenueCat: active subscriptions). Turn the Meta ads down or pause them. Commit `ROADMAP.md` | Numbers sent to me |

After P1–P6 → **"go v21"**.

**Open decisions (P1):**
1. **Monthly plan:** keep it as a small link under yearly (my recommendation), or sell yearly only?
2. **The existing AI Horoscope (Pro):** keep it as an extra, or remove it so every reading is hand-written?
3. **Level theme:** the 7 chakras, Root → Crown (my recommendation), or something else?
4. **Free vs Pro:** is my proposed split (below) right?
5. **Notification times:** morning reading at 08:00 and evening teaser at 21:00 (today's defaults), or other times?

**Proposed free vs Pro split:**
- **Free:**
  - the short daily reading
  - daily card + rune
  - levels, streaks, collections
  - the daily ritual
  - basic practices
- **Pro:**
  - the full hand-written reading with timing
  - all spreads and practices
  - the yoga library
  - compatibility
  - gilded cards and rare cosmetics
  - the monthly letter
  - Moon-ritual history

### v21: Reasons to come back
| # | Who | What | How you check it |
|---|---|---|---|
| 1 | me | Load only the phone's language | The app opens faster, and switching language in Settings still works |
| 2 | me | Notification prompt after the first finished practice, plus an evening streak saver that's skipped if you already practised that day | Fresh install → finish a practice → the prompt appears |
| 3 | me | Moon Shield: one missed day a week doesn't break the streak | The shield shows on the You tab |
| 4 | me → **you** | Detailed readings: I write **10 sample combinations** in English and Bulgarian first | **You approve the tone** before I write the rest |
| 5 | me | The remaining ~290 combinations, plus timing (started / peaks / ends). The other 13 languages keep today's text until v22 | Read your own daily reading |
| 6 | me | Birthday moment: solar-return reading, notification and aura | Screenshots with a test birthday |
| 7 | me + **you** | Usage stats: I write the code and a SQL snippet; **you** paste the SQL into the Supabase SQL editor and update the Play Console Data safety form | Events show up in Supabase |
| 8 | me + **you** | I build the v21 AAB; **you** upload it | — |

### v22: Collect & level up
> **Updated 28 Dec:** this is now split into v22 (Level up & moods) and v23 (Collect). The detailed steps are in section 8.7; Share & grow moves to v24 and Feels like mine to v25.

1. **Me:** preview boards of the new You tab (level, aura avatar, collections). **You approve the look first.**
2. **Me:** the Light and levels engine. Existing users get Light for their past practice history, so nobody starts at zero.
3. **Me:**
   - Your Deck
   - Rune Bag
   - Crystal Cabinet
   - Moon Stamps
   - constellation streak
   - cosmetic unlocks (aura effects, card backs, titles)
4. **Me:** the detailed readings in the other 13 languages.
5. **You:** test, then upload.

### v23: Share & grow
**You, before we start:**
- [ ] Create an app in Meta for Developers, then send me its App ID and client token.
- [ ] Choose how invites work: links (needs a small website) or invite codes (no website). I'll explain both options when we get there.

**Me:**
1. Share cards, including a "cosmic signature" card at the end of onboarding.
2. Compatibility invite.
3. A rating prompt after a 7-day streak.
4. The Meta SDK (install and purchase events).
5. Show the paywall right after a "wow" moment (the trial wording ships in v21).
6. Sky event badges.
7. The v23 AAB.

### v24: Feels like mine
**Me:**
1. Onboarding question "What brings you here?", which shapes the readings, the default practice and the notification wording.
2. Weekly review card every Sunday.
3. A Today screen that reorders itself around what you use.
4. Pattern reading for tarot spreads and runes, plus astrology links for tarot cards.
5. The home-screen widget. It's native Android code, so **you** test it in Android Studio.
6. The v24 AAB.

---

## 7. Rule sheet (P3)

These are starting values. We tune them after a few weeks of real use.

### Light (points)
| Action | Light |
|---|---|
| Daily mood check-in | 10 |
| Open today's reading | 10 |
| Draw the daily card / daily rune | 5 each |
| Practice (any) | 2 per minute, up to 30 a day |
| Journal entry | 15 |
| **Daily ritual complete** (check-in + card + 1-minute practice) → cosmic gift | +25 bonus |
| New or full Moon ritual | 50 |
| Streak bonus | +1 per streak day, up to +30 |

A typical engaged day is 80–120 Light. New users start with the first level 30% full. Existing users get Light for their past practice history.

### Levels: the chakra path
*(Updated 28 Dec: faster early levels, so people level up on day 1.)*

| Level | Title | Light needed | About when | Unlocks (cosmetic only) |
|---|---|---|---|---|
| 1 Root | Seeker | 0 | install | — |
| 2 Sacral | Dreamer | 150 | **day 1** | "Ember" aura glow |
| 3 Solar Plexus | Kindler | 500 | ~day 4 | "Sun" card back |
| 4 Heart | Healer | 1,200 | ~day 10 | "Rose" aura + Rose Gold theme |
| 5 Throat | Voice | 2,400 | ~3 weeks | "Lapis" theme |
| 6 Third Eye | Seer | 4,200 | ~6 weeks | "Indigo Veil" card back |
| 7 Crown | Oracle | 7,000 | ~10 weeks | "Gilded Crown" aura |
| Luminary I, II, III… | Luminary | +3,000 each | after that | a star per level |

The aura orb takes the colour of your current level's chakra.

### Rarity
- **Gilded cards:** ~1 in 15 daily draws, **Pro only**. Free users see gilded silhouettes in the Deck with a Pro lock.
- **Cosmic gift** (daily ritual): usually bonus Light; about 1 in 7 times a rare item (a card back, an aura spark or a badge).

### Streaks
- **Moon Shield:** 1 per week, refilled every Monday. It's used automatically when you miss a day and doesn't stack. Free for everyone.
- **Relight:** if the streak broke yesterday, do 2 practices today to restore it. Once a month, never paid.

### Notifications (on by default, max 2 a day)
| When | What | Example |
|---|---|---|
| 08:00 | Today's headline from **your** chart | "Venus is smiling on your Sun: you're easy to love today." |
| 21:00, practised today | Tomorrow teaser | "Tomorrow: Mars meets your Venus. Desire turns up the heat." |
| 21:00, not practised, streak ≥ 2 | Streak saver + teaser | "Your 5-day streak is waiting: one minute keeps it. Tomorrow: …" |
| New / full Moon | 1 hour before | Replaces the evening message that day |
| Your birthday | 09:00 | Solar-return greeting; replaces the morning message |
| Void-of-course Moon / Moon sign change | Off by default for new users | Can be switched on in Settings |

Scheduled 14 days ahead and refreshed every time the app opens or you finish a practice. No guilt wording, ever.

---

## 8. v22 + v23 plan: the engaging layer (28 Dec)

The goal: every day has **something to do, something to win, and something to come back for tomorrow.** Everything below is free for everyone except where it says Pro.

### 8.1 The daily loop, on screen
**Today, top to bottom:**
1. **Header:** your aura avatar with a **level ring** around it (Light towards the next level), the streak flame, and your title, e.g. "Healer · Heart".
2. **Today's ritual:** 3 small steps with a progress ring: check in → draw your card → a 1-minute practice. Finishing all 3 opens the **cosmic gift**.
3. **Today's horoscope** (the hand-written reading).
4. Everything else, as now.

- **After the ritual is done,** the top card turns into "Tomorrow" (a teaser from your real sky) and "Your next gift opens at midnight".
- **Every action shows a small "+10 ✦ Light" toast** with a soft haptic tap, so progress is felt instantly.

### 8.2 Moods: 6 → 12, plus "what's it about?"
**The new check-in grid, grouped by energy (6 new moods marked ✚):**

| Energy | Moods |
|---|---|
| High & good | Bright · ✚ Inspired · ✚ Loving |
| Steady | Calm · Clear · ✚ Grateful |
| Low | Tired · Heavy · ✚ Lonely |
| Wired | Anxious · ✚ Frustrated · ✚ Overwhelmed |

- **Each mood gets its own colour and glowing orb.** Old check-ins keep working.
- **Optional second tap, "What's it about?":** Love · Work · Family · Health · Money · Sleep · Nothing in particular.
- **An instant written answer:** one hand-written line for each mood and today's Moon element (12 × 4 = 48 lines, English + Bulgarian), plus the practice that fits:

| Mood | Practice it leads to |
|---|---|
| Lonely | Heart breathing + loving-kindness meditation |
| Frustrated | A new "release" breath (strong exhale) + a short yoga flow |
| Overwhelmed | 4-7-8 breathing + body scan |
| Inspired | Sacral frequency + a creative journal prompt |
| Loving | Heart frequency (639 Hz) |
| Grateful | Gratitude meditation |

- **Mood patterns (v23):** they unlock after 14 check-ins, with a counter like "5 more check-ins to unlock your Moon pattern". They show:
  - your mood by Moon phase ("You're calmest around the full Moon");
  - your mood by weekday;
  - which transits line up with your hard days (Pro);
  - a mood calendar, with one dot per day in the mood's colour.
- **The readings remember you:** "You've felt anxious about work 3 times this week. Mercury square your Saturn explains why."

### 8.3 Level up
- **Light** comes from real actions (rule sheet, section 7). New in this plan:
  - **Beginner's Path:** 7 one-time quests for the first week, each worth bonus Light:

    | Quest | Light |
    |---|---|
    | Add your birth time | 50 |
    | Finish your first practice | 50 |
    | Turn on notifications | 20 |
    | Draw your first card | 20 |
    | Write your first journal entry | 30 |
    | Try all 4 practice types | 60 |
    | Complete 3 daily rituals | 70 |

  - **Weekly challenges (v23):** 3 a week, refreshed on Monday. For example: "Check in 5 days", "3 Heart practices", "Draw 5 cards". Each pays Light, and finishing all 3 earns a badge.
- **Pacing target:** level 2 on day 1, level 3 in the first week, Heart in about 10 days, Crown in about 10 weeks, then Luminary stars. A yearly subscriber always has a next step.
- **Level-up celebration:** a full screen with the new chakra colour, a haptic, a soft chime, the new title and the cosmetic unlocked.
- **Existing users get credit:** Light is calculated from their past practices, moods and journal entries, so nobody starts at zero. Our first customers will jump straight to a higher level.

### 8.4 Collect (v23)
1. **Your Deck (78 cards):** every daily draw adds the card. Unfound cards are silhouettes, with counts like "Major Arcana 9/22". Each card page shows when you first drew it, how often, and your notes.
2. **Rune Bag (24)** and **Crystal Cabinet:** the same idea.
3. **Moon Stamps:** set an intention at the new Moon and look back at it at the full Moon. 13 a year.
4. **Constellation streak:** each practice day lights a star in your Sun sign's constellation.
5. **Badge cabinet (~40 badges):** milestones (1st, 10th, 100th practice), streaks (7, 30, 100, 365 days), the sky (Mercury retrograde survivor, eclipse witness), collections (Major Arcana complete), moods (30 check-ins), explorer (all practice types).
6. **Gilded cards (Pro):** about 1 in 15 draws is a gold-foil version.

**Head start for the Deck:** v21 will already start quietly recording which card, rune and crystal each person draws. When the Deck ships in v23, people open it and find their cards already in it.

### 8.5 You tab → "Your Path"
- **Top:** aura avatar, level and title, Light to the next level.
- **Then:** This week (challenges) → Collections (4 tiles with counts) → Badges → Mood patterns → Stats.
- **Account and Settings** move behind a gear icon at the top, so the tab is about *you*, not admin.

### 8.6 What makes people pay happily
- **Free:** all levels, collections, streaks, moods and basic mood patterns. These bring people back; a user who comes back every day is the one who eventually pays.
- **Pro adds:**
  - gilded cards and the gilded collection;
  - the deep meaning of every card in your Deck, plus your history with it;
  - extra themes and aura effects;
  - the transit ↔ mood link in mood patterns;
  - the monthly letter;
  - everything Pro has today (full readings, all spreads, yoga, compatibility).
- **Honest upsell moments:**
  - a free user's draw comes out gilded: "A gilded card appeared ✦ Keep it with Pro";
  - right after a level-up celebration;
  - when mood patterns unlock.
- **Never:** selling Light, paid streak repair, paid loot boxes, fake timers or guilt messages.

### 8.7 Order of work
1. **Ship v21 first.** It adds usage stats, and without them we can't tell whether v22 works. I also add the silent draw recording (8.4).
2. **v22 previews.** I screenshot the new Today header with the ritual, the 12-mood check-in with its instant answer, the level-up celebration, the cosmic gift and the "Your Path" tab. **You approve the look.**
3. **v22 build,** with screenshots after each part:
   - the Light engine with backfill;
   - levels, celebration and Beginner's Path;
   - the daily ritual and cosmic gift;
   - the 12 moods, tags and 48 written mood answers (English + Bulgarian);
   - the Today header and "Your Path";
   - all new UI text in 15 languages.
4. **v22 AAB** → you upload.
5. **v23:** collections, badges, weekly challenges, mood patterns, and readings in the other 13 languages. By then everyone has 2+ weeks of moods and draws, so the patterns and the Deck open already full.

### 8.8 How we'll know it works
| Number | Where | Target |
|---|---|---|
| Day-1 return | usage stats | 40%+ |
| Day-7 return | usage stats | 20%+ |
| Check-ins per active user per week | usage stats | 4+ |
| Daily ritual completion | usage stats | 30%+ of daily users |
| Trial starts | RevenueCat | from v21's trial |
