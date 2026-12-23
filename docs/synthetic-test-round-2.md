# Synthetic participant test: round 2 (EXP build 20)

**Method.** Same as round 1: three role-played participants (Maya 27, Daniel 38, Priya 22) each used a fresh install in a phone-sized browser window, thinking aloud. Flow covered: intro story, welcome, age screen, interests, buddy, placement quiz, coach marks, one full session of three bites, finish page, Map, History, Settings, then "Simulate next day" and part of day 2 (Maya and Priya).

**Read this first.** Simulated people, mouse not touch, no audible sound. Unlike round 1, I have **not** independently re-checked each claim in the app yet. "Agreement" is how many of the three hit it.

## What now works (round 1 problems that are gone or improved)
- Welcome screen: tagline on one line, all four cards and the button fit, no step bar (3/3 liked it).
- Age screen: "we never ask my birthday" reassured all three.
- Placement framing ("it's not a test", "I'm not sure") still the strongest tone signal (Daniel: "Thank God").
- Map opens on My map after the first session; the new Material zoom buttons are "large, clear, thumb-friendly" (Maya, Priya, Daniel).
- "In plain terms" box again the favourite part. Examples (DNA recipe book, weekend hike) landed.
- Star pop plus streak flame after the first bite feels like a game.
- 14-day strip with trophy slots and "6 days to go" gives a visible goal.
- All three said they would probably come back tomorrow, Maya and Priya conditionally on day 2 feeling fresh.

## Findings, ranked by impact

### A. High impact (trust and day-2 retention)
| # | Finding | Agreement |
|---|---|---|
| A1 | **Day 2 opens with a repeat.** First bite is yesterday's topic marked "Review". Priya: "Climate change AGAIN?"; Maya: "why am I re-reading what I just did?". Both name it as the main reason they'd drop off by day 3. | 2/2 who reached day 2 |
| A2 | **Today header names the wrong topic.** The line under the date stays on the first bite's topic ("Science · Climate change") while bites 2 and 3 are other subjects; on day 2 it names a topic not shown. "The header's lying." | 2/3 (Priya, Maya) |
| A3 | **Coach marks are fiddly.** First "Mark as learned" tap launched the tour instead of marking (Priya). Bubble lags one step behind its highlight, Skip moves under the thumb (Maya). Slow settle, Next ignored if tapped early, card covers the thing it describes (Daniel). Six steps is long for a 3-minute habit. | 3/3 |
| A4 | **Jargon below the plain-terms box.** "State power combines military, economic, technological and diplomatic capacity", GDP, hard power, hereditary, protein production, entrepreneurship. Several not tap-to-define. Daniel: "this isn't for me" moment. | 1/3 (the beginner; same as round 1) |
| A5 | **Red Reset button in the header on every screen** reads as dangerous. | 2/3 (Priya, Daniel) |

### B. Medium impact
| # | Finding | Agreement |
|---|---|---|
| B1 | **Map: controls and pills sit on top of nodes and labels** when zoomed; My map / All topics pills nearly touch. Dots small, labels overlap, dashed vs solid lines unexplained. | 3/3 |
| B2 | **Developer text in the topic sheet:** "In about 1 day(s) · interval 1 day(s) · ladder 1/3/7/14/30/60/120". Also a nonsensical related chip (Social proof under Scarcity) and "Deeper topics" label. | 1/3 (Daniel) |
| B3 | **All topics view is a "hairball"** with almost no labels. | 3/3 |
| B4 | **History: "3 of 161 topics"** is daunting ("I'll never finish"); "Pop quiz" reads as school; the progress card is a text wall. | 3/3 on denominator |
| B5 | **Day-1 finish page is quiet for an app promising rewards.** No hint of the day-7 trophy, "tomorrow" is not stated, "Start next session" competes with the main button. Maya also found the teaser topic (Transatlantic slave trade) heavy as a bedtime hook. | 3/3 |
| B6 | **Interests screen: Continue bar covers the last chip** (Information Tech), no cue to scroll. | 3/3 |
| B7 | **Step bar still shows on the placement result screen.** I left it there deliberately; two testers found it redundant. | 2/3 |
| B8 | **Topic names in sentence case** in the quiz pill, placement result and Settings, title case on the interests screen. | 2/3 |
| B9 | **Video:** black box or "Loading video…" then a second tap needed to play. May be a test-environment limit. | 3/3 saw something |
| B10 | **Placement feels generous** ("Advanced?! on everything" after guesses). | 2/3 |

### C. Polish
| # | Finding | Who |
|---|---|---|
| C1 | Quiz answers give no feedback; the last-tapped position keeps a gold outline on the next question; "Language & literature" pill wraps | Priya, Maya |
| C2 | Blank ~1 s after skipping the intro; welcome cards take ~3 s and can't be skipped | Priya |
| C3 | Settings close X overlaps text when scrolled; "(draft)" on terms link looks unfinished | Priya, Daniel |
| C4 | Intro: trophy clipped at the edge on a 360 px screen; no pause | Daniel |
| C5 | Placement intro screen is half empty | Priya, Daniel |
| C6 | Buddy names and traits (Cheeky, Wise) feel childish to a 38-year-old | Daniel |
| C7 | History session rows have no "tappable" cue; glossary popup squeezes the paragraph; coach mark Skip fades slowly (~1 s) | Maya, Daniel, Priya |

## Test-only items (ignore for release)
"Simulate next day" leaving Settings open, and the Reset button in the header, are test aids.

## Limits
Not covered: pop quiz, medals, the 7-day trophy, real touch, sound, an under-16 (kids) journey, more than two days.
