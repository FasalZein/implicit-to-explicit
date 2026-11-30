# DESIGN: the state-machine page (skills/implicit-to-explicit/assets/viewer.html)
Direction: calm and exact. Instrument Sans on a cool grey ramp with one blue accent; colour only on marks, each mark with an icon and words. The memorable choice: the map is a pinned card that pulls the camera to the state you pick, so a busy machine is readable where you look.

Tree:
- Screen / overall look -> round 3 version, approved as built (round 3, 2026-11-30). Replaces "Briefing" (round 1), which the owner rejected after seeing it.
- Primitive / typeface -> Instrument Sans, with JetBrains Mono for code places and ids only (round 3, 2026-11-30)
- Screen / machine page layout -> the map card is pinned at the top (above 1000 x 700) and the panel scrolls under it (round 1, kept in round 3)
- Screen / large maps (owner, 2026-11-30: "Both") -> each machine comes drawn twice, wide (left to right) and tall (top to bottom). Above 1000 x 700 the page measures the zoom at which each fits its frame (band: content width by min(42dvh, 520px); column: up to half the content width, at least 360px, by the window height less the tools) and takes the larger; a tie goes to the band. The band is the layout above; the column pins the map full height on the left and puts the panel and every section of the machine page beside it. Two icon buttons in the zoom bar ("Map across the top", "Map on the left") switch; the choice holds for that machine while the page is open. Below 1000 x 700 only the band.
- Screen / too large for both -> when the fit is under 70% (the 13px arrow labels fall under 9px, the 15px state names under about 10px), the machine opens at 100% on the selected state and its neighbours instead of fitted.
- Component / corner overview -> while the view shows only part of the map, a small copy of the whole drawing (at most 180 x 130) sits in a corner of the frame with the view as an accent rectangle; a click or drag moves the view; it takes the first corner (bottom right, bottom left, top right, top left) that leaves the selected state or current step free; hidden when the whole map is visible and below 860px.
- Screen / camera -> a click on a state frames it and its neighbours at 85% to 100% when the fitted map is under 75%; in Walk and Play the camera follows the current step; Fit shows the whole map (round 1, extended and shown in round 3)
- Screen / overview -> the reproduced finding leads with its story and two buttons; beside it, the count of open questions with how many are ready ("Read them") and the count of files read; then one ranked machine table; then "What was read" and "Still open" (shown in round 3; the questions tile changed with the read-only questions, 2026-11-30)
- Screen / questions -> read-only (owner, 2026-11-30: "We have to move the grilling to the agent session"). The agent asks the questions in its session, in rounds, and a tool writes the answers into the ledger; the page collects nothing and keeps nothing. The Questions page: the h1, one lede line ("You answer these questions in the session with your agent, not on this page."), the request an owner pastes to the agent ("Ask me the ready questions of state-machines.json", the page does not know the ledger's path) with a primary "Copy for your agent" button while a question is ready, the counts line, then every question card in ledger order. A link to a question (#Q3) scrolls to its card.
- Component / question card -> status chip ("Decided" green with a check; "Your agent asks this next" accent with an arrow; "Waits for the answer to Q1, Q3" neutral with an hourglass and a link per question still open in its after list), the copy-reference icon, the question, "Answer: …" when decided, the recommendation box with its reason, "The options" as a plain list when it has some, then a label/value list: "What it changes" (each machine, and under it each lead, as links) and "Evidence" (the code places). A decided card sits on the sunken surface with no shadow. A question is ready when it has no answer and every question in its after list has one.
- Component / replay attempt -> a "Replay attempt" row in a lead's list: "A test reproduced it in the real code." + the test; "The real code refused it here:" + the refusing line; "No test could be built: <why>"; a reproduced one with harmShown false adds, in amber, "The test shows the break, not yet the loss." (2026-11-30)
- Component / a run whose checker stopped -> every rule reads "Not established:", an amber line says the checker stopped before it finished, the foot reads "Stopped after N situations checked"; its path is not offered for playing (2026-11-30)
- Copy / treatment 'verify skill' -> "The project already checks this" wherever a reader sees it (2026-11-30)
- Component / a run that reaches an outcome -> its own group "Proof that it works" in the path picker, a green mark, "Reached, as meant"; the mode is named "Play a path" on a machine that has such a run, else "Play a bug path" (shown in round 3)
- Closed before the rounds (owner): the map is the Pele drawing, left to right, the event on each arrow, live (click, hover, walk, play, zoom, fit); it opens fitted with nothing faded; one file, local, no network; plain words; the hand-over block { ledger, maps, charts } keeps its shape; the data element ships empty

Tokens (OKLCH, hue 260 for neutrals and accent):
- Light: bg 0.972/0.004; surface 0.995/0.002; surface-2 0.95/0.006; sunken 0.958/0.005; line 0.905/0.007; line-strong 0.81/0.011; text 0.21/0.016; muted 0.42/0.016; faint 0.51/0.015; accent text 0.47/0.17 (257); accent fill 0.5/0.18, hover 0.45/0.18; accent-soft 0.94/0.032; red 0.5/0.17 (27) on 0.95/0.028; amber 0.47/0.1 (68) on 0.95/0.05 (88), wash 0.978/0.022 (88), edge 0.88/0.06 (85); green 0.44/0.11 (152) on 0.945/0.045; map line 0.58/0.014
- Dark: bg 0.168/0.009; surface 0.208/0.011; surface-2 0.25/0.013; sunken 0.142/0.008; line 0.272/0.012; line-strong 0.37/0.014; text 0.945/0.005; muted 0.745/0.012; faint 0.64/0.013; accent text 0.76/0.12 (255); accent fill 0.55/0.17, hover 0.5/0.17 (0.6 left white text at 3.9:1); accent-soft 0.3/0.07; red 0.76/0.13 (25) on 0.28/0.06; amber 0.82/0.12 (82) on 0.28/0.05, wash 0.215/0.022, edge 0.34/0.05; green 0.78/0.13 (152) on 0.27/0.05; map line 0.6/0.014
- The theme follows the system setting (prefers-color-scheme); both themes pass contrast.
- Radius: 6 controls and chips, 8 option rows and inner boxes, 12 cards. Shadow: light 0 1px 2px at 6%; dark none (depth from surface steps). Overlay: two-layer shadow.
- Spacing on a 4px grid: card inset 20 to 24; row padding 12 to 14; section gap 40; header to map 12.
- Motion: opacity fades of 120ms on the map only; none under reduced motion.
- Steps of a path not yet played use the faint text colour, not reduced opacity (opacity fell below 4.5:1).

Type: Instrument Sans Variable (OFL-1.1, fontsource latin wght woff2, embedded as a data URL), JetBrains Mono Variable (OFL-1.1, same) for code places, ids and the stored values; system stacks as fallback. Body 15px/1.55; small 13px; labels 12px; h1 28px/1.15 -0.02em (machine page 24px); h2 20px -0.012em; h3 16px; panel title 18px. Weights 400, 500, 600 only. Tabular figures on counts and ranks.

Layout: shell 272px side list + content; top bar 48px (side-list toggle, crumbs, previous and next machine); content padding 8/32/80; overview max 1120px, machine page full width. Below 1100px the overview grids stack and the table drops to two columns; below 860px one column, the side list becomes a "Machines and questions" disclosure, controls 44px.

Components:
- Side list: Overview, Questions (with a count pill of open questions), "Machines" with a count, each machine as rank, name (wraps), marks as dots with an aria-label.
- Marks: icon + words; bug (red) "reproduced finding", flask (amber) "breaks only in the model", question (accent) "open question", check (green) "finding fixed" (a lead with the label "Fixed": not counted as a finding, listed after findings and questions and before cleared leads, its details give the commit that fixed it), dashed circle (amber) "cases nobody decided", check (faint) "Nothing found", hourglass (faint) "Not traced yet". Icons: Phosphor regular, 16px, one set (MIT, embedded paths).
- Harm: a three-bar meter + "High", "Medium" or "Low" (+ " harm" on the machine page), with the scale in a title.
- Machine table: rank, name + loss, harm + how it was checked, marks; a header row above 1100px.
- Map card: modes as a segmented control, zoom as icon buttons (minus, value, plus, fit), the map on the sunken surface, a foot with the legend and the states reached only with a guard removed (as dashed chips).
- Panel: title, meaning, a copy-reference icon; "What can happen here" rows in two columns (event and who triggers it; outcome line with icon, what it does, code places, lead link); an undecided row on the amber wash with an amber edge.
- Copy reference: an icon button with the reference in its label and title.
- Questions: the read-only question card above; no control on the page changes a question.
State colours never carry meaning alone.

States: a question decided, ready or waiting; no question ready (no request and no copy button); a ledger with no questions shows no Questions entry count and "This run left no question for you."; a machine not traced shows its empty card; a map with no drawing shows the states as buttons.

Copy: plain words; no code names, model values or action names in what the owner reads. Strings as in the reference build ("Read how it goes wrong", "Explore the machine", "questions wait for your answer", "files in the scope, all read in full", "See what was read", "Proof that it works", "Play a path"), and since 2026-11-30 "Read them", "Ready to answer", "After Q1, Q3", "Copy for your agent", "Not established", "The project already checks this".

Full screen (owner, 2026-11-30: "I think we need a fullscreen for state charts"):
- Full screen: the zoom bar's last button (corners-out icon, "Full screen (f)") or the key f when no text field has focus; Esc, f or the same button (corners-in, "Leave full screen (Esc)") leave. Fit the whole map now has its own icon (bounding-box), so it no longer looks like full screen.
- The page itself goes full screen: the browser's full-screen mode on the document where it is allowed, else an overlay that fills the window; one class (html.fs-map) lays both out the same. The page, not the map's container, is the full-screen element because a re-render replaces the container.
- Inside: the map card fills the screen with its tool rows, the corner overview and the legend; the details panel docks on the right (up to 440px, at most 38% of the width; at the bottom below 860px). A button in the zoom bar ("Hide the details" / "Show the details") and a close button in the panel close and reopen it; the map frame then takes the freed width, and the selection or current step is moved into view when it falls outside the free part.
- Leaving returns the same selection, the same zoom relative to the fitted size, the same page scroll, and focus on the full-screen button.
- Receded arrows stay at 40% opacity and receded states at 55% (the chart page uses the same floors).

Open for the build: none.
References: none (the dmd reference styles were marketing sites and were not used).
