# Synthetic participant test: round 1 (build 10)

**Method.** Three role-played participants (language-model personas) each used the app in a phone-sized desktop browser window, on a fresh install, thinking aloud: onboarding and placement quiz, one full session of three bites, then Map, History and Settings. Each had its own copy of the app, so progress could not clash. I then re-checked the most serious claims in the app myself.

**Read this first.** These are simulated people. They are more patient and articulate than real users, and they used a mouse, not a thumb. Treat findings as likely problems, not proof. Nothing here covers real-device touch behaviour (scroll feel, pinch, safe areas), which is where your Oppo testing still matters.

## Participants
| | Persona | Picked | Placed as |
|---|---|---|---|
| Maya, 27 | Guilty night-time scroller | History, Science, Language | Intermediate (Science "Advanced") |
| Daniel, 38 | Returner, afraid of feeling stupid | Economics, Science, Geopolitics | Beginner everywhere |
| Priya, 22 | Easily distracted skimmer | Science, Language, Geopolitics, Earth | Intermediate |

**Would they come back tomorrow?** All three: yes, but conditionally. Maya: probably, if she sees variety. Daniel: if the next bites aren't as jargon-heavy. Priya: a weak yes, the finish flow and the "tomorrow" hook are too weak to pull her.

## What works (consistent across all three)
- **"In plain terms" box** was the part everyone actually read and liked. Strongest signal in the test.
- Welcome screen: three short cards, one big button, fits on one screen.
- "It's not a test" tone, plus the "I'm not sure" button and the skip option. Daniel: "no telling-off".
- Pinned "Mark as learned" button: always clear what to do next.
- Streak flame, trophies filling in, the "Session complete" screen. Maya: "Something that actually ENDS."
- History's 14-day strip and ticked session list.
- Video plays in place. Reload keeps your place. Back lets you re-read.
- A whole session took about 3 minutes.

## Findings, ranked
Agreement = how many of the three hit it. "Checked" = I confirmed it in the app myself.

### A. Fix soon (hit all three, or serious)
| # | Finding | Agreement | Checked |
|---|---|---|---|
| 1 | **Rating panel after every bite** (Shaky / Got it / Solid + note field) feels like homework, covers up to half the screen, and hides the lesson text while you're deciding. | 3/3 | Yes, by design. |
| 2 | **Videos are 4–12 minutes inside a "≈ 2 min" session**, with nothing saying they're optional. After tapping play there is a 2–3 s black box with no loading state. | 3/3 | Yes. |
| 3 | **Sessions cluster in one subject.** Maya picked three subjects and got three History bites; Priya got three earth/climate bites. She said "Where's my science?" | 3/3 saw clustering | Yes, reproduced (History, History, History). |
| 4 | **"Tomorrow likely branches toward …" link is unreadable**: default browser blue on dark, underlined. Daniel also didn't know the topic. | 3/3 | Yes (rgb 0,0,238 on near-black). |
| 5 | **History tab's fourth tile says only "reviewed" with no number**; looks broken. | 3/3 | Yes. |
| 6 | **Map is cluttered and hard to read**: overlapping labels, the "Next best" card covers the lower third of the graph, legend words "Due" and "Adjacent" are unexplained, "3/102 learned" feels daunting. Maya also found the Fit button had no visible effect. | 3/3 | Mostly. Card covers nodes and labels clip behind it. Fit button not yet verified. |
| 7 | **Settings shows developer options** (API key, Base URL, "Simulate next day", Export, a red Reset with no confirmation) to ordinary users. | Maya (Major); others noted length | Yes, by design. |

### B. Content and beginner experience (Daniel's, but central to your "open to all" goal)
| # | Finding | Agreement | Checked |
|---|---|---|---|
| 8 | **Key facts and headlines use jargon without explanation** ("Ricardo formalized comparative advantage in 1817", "savings-investment gaps", "Columbian Exchange", "BCE"). The plain-terms box underneath is the part he understood; he asked why it isn't the headline. | 1/3 (but the beginner) | Not tested; matches the seed text. |
| 9 | **Placement quiz opens with jargon** ("opportunity cost", "veto power / G20 / WTO / IMF") straight after "It's not a test". No answer explanations. | 1/3 | By design. |
| 10 | **Topic sheet shows formulas and academic labels** ("C + I + G + (X − M)", "Prerequisites", "Parent topic", "Siblings"). Its own "Mark as learned" button is unclear: does it count without reading? Tapping a sibling stacks sheets. | 1/3 | By design. |
| 11 | **Placement may be generous.** Maya got Science "Advanced" after two easy correct answers and one guess; she expected it to be too hard. Daniel wondered whether three questions checked anything. | 2/3 | Logic known: 3 questions per subject. |

### C. Smaller polish
| # | Finding | Agreement | Checked |
|---|---|---|---|
| 12 | Quiz shows no "4 of 8" count; the progress bar doesn't move. | 2/3 | By design. |
| 13 | After the session is complete, the header still names the first topic ("History · History of world trade"). | Maya | Yes. |
| 14 | Bites are about three screens long; skimmers skip everything under the video (Why it matters, Atomic habit, chips). | Priya | Not tested. |
| 15 | Save and Next are two steps on some paths ("Save & finish" then "Finish session"). | Priya, Daniel | **Not reproduced**: in my test one tap on each save moved on. May depend on path. |
| 16 | Settings has a blank gap under "Your level"; "Keep placement results" label is unclear. | Maya, Daniel | Not checked. |
| 17 | Stepper shows two segments highlighted after tapping Back. | Maya | Not checked. |
| 18 | Map / Next-best chips give little hint what tapping does. | Priya | — |
| 19 | Setup chips: right-hand column looked closer to the edge than the left. | Daniel | Not checked. |

## Reported but NOT reproduced (probably test artefacts; keep an eye on them on a real phone)
- Double-tapping Next skipped a bite (Priya). I double-clicked Save and Next in the app: no skip.
- The rating panel "opening by itself" on bite 2/3 (Daniel, Priya). Not seen when I stepped through.
- A leftover highlight on quiz options (Priya, Maya). Likely a mouse-hover state, not touch.
- Brief stale content or an 8–18 px sideways shift while a bite slides in (Maya, Daniel). Could be mid-animation screenshots; worth checking on the Oppo.

## Limits
Simulated people; mouse not touch; one session each on a fresh install; day 2, reviews ("Due"), offline/PWA install, accessibility and several topic families were not exercised.

## Suggested change set (for you to choose from)
**Quick wins (small, low risk):** readable "Tomorrow" link; History tile; completion header; hide developer settings behind an "Advanced" disclosure and confirm Reset; "Optional · 10 min" label and loading placeholder on videos; quiz "3 of 8" counter.

**Medium:** one-tap rating that saves and advances (note field optional); mix subjects within a session (one per chosen interest where possible); map: reserve space above the Next-best card, plain-English legend, working Fit.

**Larger / content:** a beginner-friendly wording pass (plain-terms first, short glosses for terms); gentler first quiz question and answer explanations; revisit placement leniency; prefer shorter videos.

## Fixes applied (build 11)
| Finding | What changed |
|---|---|
| 1 Rating panel | Replaced by a one-tap strip (Shaky / Got it / Solid). Tapping saves and moves on; no text box in the session flow. |
| 2 Videos | Badge reads "Optional · N min"; section titled "Optional: watch more"; thumbnail stays with a spinner until the player has loaded (no black box). |
| 3 Variety | Session picker penalises repeating a subject and rewards a not-yet-used chosen subject. Test: 20/20 sessions touch 2+ subjects. |
| 4 Tomorrow link | Now a styled "Coming up next" card (subject colour, one-line description), preferring a subject the user chose. |
| 5 History tile | Bug: a value of 0 was being dropped. Fixed; label now "revisited". |
| 6 Map | Compact one-row "Up next" strip; plain legend ("To revisit", "Up next", "Nearby") plus a tap hint; graph fits above the strip; overlapping or edge-clipped labels are hidden (most important win). The map is still sparse early on because subjects sit far apart. |
| 7 Settings | Technical options (lesson writer, API key, simulate day, export, reset) sit in a collapsed "Advanced" section; Reset needs two taps; tighter spacing; "Keep my level". |
| 8 Jargon | Beginners see the plain-terms box first. 65 glossary terms are tap-to-define in lessons. Formula removed from the GDP lesson. |
| 9 Quiz | Friendlier first questions for Economics and Geopolitics; "Topic 2 of 4 · up to 3 questions" with a real progress bar. |
| 10 Topic sheet | "Before this / Part of / Similar topics"; "I already know this"; a Back button inside the sheet. |
| 11 Placement | Each level on the result screen is tappable (Beginner, Intermediate, Advanced) so a lucky or unlucky guess is correctable. |
| 13 Completion header | Shows "Today's session" when finished. |
| 14 Bite length | "Connections" (before this / where it leads) collapsed. |
| 17 Stepper | Only the current bite is highlighted. |

**Not done / still open:** prefer shorter videos (needs more research); answer explanations in the quiz (deliberately skipped: testers liked "no telling-off"); real-device checks for sideways shift while a bite slides in.
