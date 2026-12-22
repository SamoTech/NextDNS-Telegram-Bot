# Contributing

Use a fork and a short-lived branch. Read [SECURITY.md](SECURITY.md) before testing. Keep credentials and DNS logs out of commits.

| File | Responsibility |
| --- | --- |
| worker.js | Request authentication, scheduled registration, health and Durable Object entry points |
| panel.js | English UI, NextDNS API, confirmation previews and monitoring |
| bot.test.js | Node tests with simulated Telegram, storage and NextDNS responses |
| tools/owner_id.py | Optional local Telegram identity helper |
| wrangler.jsonc | Worker, storage binding, migrations and schedule |

Run `npm run check` on Node 22 or newer. If editing the optional helper, also run `python3 -m unittest discover -s tools`. The tests should never need live credentials.

For a new control, test successful interaction, cancellation, permission checks and invalid input. Keep the target profile and action visible before writes. Preserve the owner-only policy. Avoid logging API response bodies or full request URLs. Include a short test summary and any documentation updates with your pull request.
