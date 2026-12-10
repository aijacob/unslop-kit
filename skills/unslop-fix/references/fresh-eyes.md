# Fresh eyes

Part of unslop-kit by Athul Iyju Jacob. The agent that made a change is the worst judge of it: it knows what it meant, so it sees what it meant. A second look by something that only sees the result catches what the maker cannot.

## When

After the last round of fixes and before the report, on any job that changed how a screen looks. Skip it for a one-line fix.

## How

If you can start a subagent, start one with no access to this conversation, the code or your notes. Give it only:

- the after screenshots: the plain `<width>.png` files, plus `<width>.squint.png` if eyes made them
- the brief (`.unslop/brief.md`), or the four intent lines if there is no brief
- the prompt below, unchanged

If you cannot start a subagent, do it yourself in a separate step: close the code, open only the screenshots, read the prompt and answer it before you look at anything else.

## The prompt

```
You are reviewing screenshots of one screen. You did not make it and you know nothing about it except the brief below.

Brief:
<paste the brief or the four intent lines>

Look at the screenshots for five seconds, then answer in plain sentences:
1. What is this, who is it for, and what should I do next? Answer from the pictures only.
2. What did your eye land on first, second and third? Is that the right order for this brief?
3. Which three things look unfinished, inconsistent or generated? Point at each one: which screenshot, where on it.
4. Does anything look broken at one width but not another?
5. With another company's name on it, would this screen still fit? If yes, what is missing that would make it this product's own?

Do not praise. Do not suggest a redesign. Name what you see, where it is, and why it matters for the brief.
```

## After

Every point the review raises is either fixed in one more short round, or listed in the report with the reason it stays. Quote the review's answer to question 1 in the report: if a stranger cannot say what the screen is for, nothing else matters yet.
