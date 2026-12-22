# Security and privacy

## Trust boundary

This bot is for a single Telegram owner managing one NextDNS account. Anyone who controls that Telegram account can use the bot. Anyone who can deploy arbitrary Worker code could access production secrets. Limit deployment permissions, enable two-step verification, and review changes before production deployment.

- The Worker checks the Telegram webhook secret and verifies the sender and chat IDs against OWNER_ID. Groups are ignored. There is no first-user enrollment.
- Confirmation menus expire after two minutes. A new menu replaces previous buttons. Recent update IDs are retained to avoid repeat processing. Timeouts can still leave an operation in an uncertain state.
- Cloudflare runtime secrets contain the bot token, owner ID, API key and origin. Use only your own dedicated bot. Never store credentials in tracked files, screenshots, issue text or command-line arguments.
- The health route exposes readiness and upstream error categories. It does not expose names, DNS records, user IDs or credentials.
- The bot is independent software. It cannot protect a compromised Telegram account, Cloudflare deployment or NextDNS API key.

## Data flow and retention

Telegram processes messages and replies. The bot may display domain names, client IP addresses, device names, email addresses and settings. Bot conversations are not end-to-end encrypted. Do not use this tool if sending these details to Telegram would violate your privacy obligations. Only monitor networks and profiles you are authorized to manage.

The Worker reads settings and query samples from NextDNS. Durable Object storage can retain menu and confirmation data, pending input context, a derived webhook marker, recent update IDs, profile IDs, monitoring modes, recently observed domains, timestamps and undelivered alerts. Expiry prevents use of stale buttons but does not guarantee immediate erasure. Last-seen names age out during subsequent active scans. Off mode does not purge storage. Deleting NextDNS logs does not remove copies already sent to Telegram.

The optional owner ID helper sends the bot token only to the official Telegram API. It never prints the token or saves it to disk. Use an interactive, trusted terminal. The project has no analytics beacon or shared developer backend.

## Reporting problems

Do not post credentials, private logs or exploit details in a public issue. Use the repository's private vulnerability reporting option if available. Otherwise request a private contact route without including sensitive details. Include the affected commit, a minimal synthetic example and expected behavior. Rotate any exposed secrets before sharing a report.
