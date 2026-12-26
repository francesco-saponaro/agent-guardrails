# Project name

One line: what this does.

## Assumptions

<!--
The questions to ask (pick 4 or 5). Ask out loud. No answer, or "your choice"?
Write the assumption here and move on.

| Ask | If they don't say, assume |
| --- | --- |
| What data is there already? A database, or do I design it? | Nothing exists; I design the tables. If there is one, ask to see the tables. |
| Can you show me one example of the input? | JSON; one example in the README. |
| What should come back? | JSON: the result plus a list of anything refused. |
| How big can it get? | A written limit: 1 to 1,000 items, 1 MB body, 50 per page. |
| Bad data: reject all, or keep the good part? | Keep the good, report the bad with a reason: 999 processed, 1 in rejected. |
| Can the same thing arrive twice? | Yes (retry, two clicks); count it once. |
| Can two requests arrive at once? | Yes (bookings, stock, payments); the database decides who wins. |
| Is there a time rule? Which timezone? | The number written down (30 days), UTC, listed as a limit. |
| Who uses it, does it need login? | Internal tool, no login today, out of scope. |
| What does done look like today? | One working endpoint or screen, with tests. |
-->

## Plan

<!--
The six planning questions. Answer each in a plain sentence, data first:
1. What data is there, and what do I store?
2. What comes in, and what do I check?
3. What gets rejected, and how is it reported?
4. Where do the rules live? (a pure function, the time passed in)
5. What goes out?
6. What am I not building today?
-->

## Decisions

## Limits

## Next steps
