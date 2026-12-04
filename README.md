# SpeedRadio web: guest journey prototype (Sydney launch)

A working HTML prototype of the speedradio.com guest experience. It's built from the approved Figma frames and plays real clips with captions. The changes to build are in the **Fix list** tab.

## Run it

Serve the folder; opening it from file:// won't play the audio:

```
python -m http.server 8806
```

Then open http://localhost:8806.

## What's inside

| Tab | What it holds |
|---|---|
| Prototype | Phone running the full guest flow. The side panel jumps to any state, names the Figma frame on screen and logs every analytics event. |
| Fix list | Tickets F01–F16, each with a live-site screenshot, what to build and exact values. |
| Sign-in rules | Triggers, what counts as a heard clip, storage keys and reference prompt-engine code. |
| Emails | Recommendation email without usernames, with an email-safe HTML snippet. |
| SEO & app links | robots.txt, structured data, the `/app` store redirect and where each link goes. |

## Latest changes (5 Dec)

1. **Landing.** The welcome card says "Spoken clips. Under a minute." and "Short audio clips from real people and Stations." The line "Listen free, no account needed" is removed. Below it sits the red Play button.
2. **Sign-in prompts.** The first prompt comes after clip 5 and adds topics. After that the sign-in sheet repeats every 4 clips (9, 13, 17 …). Prompts never pause audio.
3. **Footer.** Links are About · Terms and Policies · For Creators.
4. **Onboarding, age.** Picking Below 16 and tapping Next shows a blocking popup, and the user can't continue. The notice at the bottom of the screen stays.
5. **Onboarding, gender.** Options are Male, Female, Non-binary, Prefer not to say.
6. **Play button.** The pill has no outer glow ring and no clip duration.
7. **Cookie bar.** The buttons are More and Accept. More opens the cookie settings sheet. Essential is always on. Analytics and Marketing are toggles and start off. The sheet ends with Reject all and Save choices.

## Files

- `index.html`: the page, the doc tabs and the ticket data.
- `app.js`: prototype logic. `RULES` and `evaluate()` hold the prompt engine.
- `styles.css`: phone UI with values taken from Figma.
- `docs.css`: styles for the doc tabs.
- `clips.js`: clip titles, tags, Stations and VTT captions.
- `media/`: audio, Station art, Figma icons and the before-screenshots.

Figma files: `uL41XU47oxn1lREi6Q1GW3` (Section 21 guest web, Section 26 V1 landing) and `jyvMEziVTXU52v1r597GBM` (onboarding 27:1132, topics 42:2001).

## Scrims (5 Dec)

Every popup and half sheet sits on a black scrim at 60% opacity. The scrim starts below the browser URL bar and covers the feed, the header and the bottom nav.

- **Welcome card.** The scrim stays on until the user taps Play.
- **App card.** Tapping the scrim counts as "Not now".
- **Half sheets** (sign-in, topics, cookie settings) **and the menu.** Tapping the scrim closes them.
- **Cookie bar.** It stays above the scrim, so the user can still tap it.

## Out of clips (5 Dec)

Some guests get a limited set of curated clips, for example only 10. For those guests the feed ends on an end card that says "You're all caught up".

- **The sheet.** Swiping onto the end card, or the last clip ending, opens the out-of-clips half sheet. It says "That's all for now. You've heard every clip we picked for you. Sign in and we'll keep them coming."
  - It lists three benefits: fresh clips every day, follow creators and Stations, save clips.
  - It offers **Continue with Google** and **Listen again from the start**.
  - It replaces any other prompt that's open.
- **Sign-in.** After sign-in the end card is removed and the feed keeps going.
- **Prototype.** In Demo controls, set "Clips curated for this guest" to **Only 10**, or use the **Out of clips** jump.
- **Analytics.** The events are `prompt_shown {type:out_of_clips}`, `replay_from_start` and `feed_extended`.
