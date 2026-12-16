# Storyboard

## Before drawing
Write this table and, for a video over about 60 seconds, show it to the user before building.

| # | Viewer understands | Objects | What moves | Narration | Seconds |
|---|---|---|---|---|---|

Choose one fictional product and two to four people, and give each person a job that the story needs.

## Scene patterns

| To explain | Show |
|---|---|
| Who can connect to what (firewall, IAM, zero trust) | App in the middle, people left, services right, roads with gates. The stranger's gate stays shut. |
| A process with steps (CI/CD, request path) | Tiles in a row, arrows between, a dot that moves and leaves a check on each |
| Code creates something (IaC, GitOps) | Code or terminal on the left, the result appearing on the right line by line |
| Before and after | The same objects in the same places; change only the thing that matters |
| Failure and recovery | Dim the broken copy, shake it, reroute the dot, bring in a replacement |
| Scale and load | One server with a queue growing, then a balancer and more copies |
| Change control | Diff, then review card, then the status pill appears |
| Boundaries (VPC, namespace, enclave) | Zones around icons, with roads crossing the edge at a gate |

## Timing
- Speech is about 2.5 words a second. Scene length = words / 2.5 + 1.5 s.
- Start each movement on the word that names it, up to 0.2 s early. Late looks like a mistake.
- Stagger similar objects by 0.1 to 0.25 s. Leave 0.4 s or more between different ideas.
- Entrances take about 0.5 s, dots 0.7 to 1.1 s. Use `pulse` or `shake` once per scene.
- With recorded narration, get word times first (the user's transcript, or Whisper if available), then set the times from them.

## Layout (1920x1080)
- Content area: x 112 to 1808, y 200 to 1010. Title sits above it.
- Two columns: centres near 520 and 1430. Three: 270, 920, 1600. Row of five: 280 apart.
- Align centres. Text is 20px or larger so it can be read on a phone.
