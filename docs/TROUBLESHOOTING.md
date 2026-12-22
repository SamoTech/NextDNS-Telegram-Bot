# Troubleshooting and maintenance

[Installation](../README.md) · [Using the bot](GUIDE.md) · [Security](../SECURITY.md)

## Read the health response

Open your Worker origin followed by `/health`. Wait at least one minute after changing secrets before checking again. Configuration presence does not guarantee valid credentials.

| Symptom | What to check |
| --- | --- |
| Root URL returns 404 | Expected. The Worker only serves the health endpoint and authenticated Telegram updates. |
| configured is false | Check all four secret names, the numeric OWNER_ID, and the exact lowercase HTTPS workers.dev origin with no final slash. Use production runtime secrets. |
| telegram is false | A 401 indicates a token Telegram rejected. Replace the full BOT_TOKEN using BotFather. Remove quotes, the word bot, spaces and extra characters. |
| nextdns is false | Recheck NEXTDNS_API_KEY on your NextDNS account page. A profile ID cannot replace the key. HTTP 429 means requests should slow down. |
| scheduled is false | Check the five-minute Cron Trigger, the ADMIN binding, SQLite migration and production deployment. Wait for trigger propagation. |
| webhook is missing | Wait for the next scheduled tick. If a previously registered hook disappeared, reconciliation may take up to an hour. |
| webhook is other | This token is in use elsewhere. The Worker will not replace another endpoint. Use a fresh bot or disconnect the previous deployment intentionally. |
| delivery is error | Check that Telegram can reach the exact public origin and /telegram path. Remove any login challenge from the intended webhook route. Keep the secret header check. |
| Everything looks healthy but no reply | Verify the personal user ID and chat with the correct bot privately. Send /start again. Check that the bot is not blocked. |
| Menu expired | Use /menu and the newest keyboard. Every new menu invalidates the previous one. |
| No monitoring results | Confirm logging is enabled and includes domain names. Check the selected profile, monitor mode and latest batch time. |
| DNS behavior did not change | Verify the correct profile is being used on the device. Check allow rules, other deny rules, DNS cache and existing connections. |
| An operation failed | Check profile role, exact input, account API limits and the current value in NextDNS. Verify the previous action before retrying. |
## Monitoring troubleshooting checklist

If monitoring results are missing or unexpected, work through this checklist:

- [ ] **Profile selection:** Confirm that the intended NextDNS profile is selected. Make sure the profile ID belongs to the expected account and environment.
- [ ] **Logging:** Check that DNS logging is enabled for the selected profile and that domain names are included in the available logs.
- [ ] **Time range:** Confirm that the selected time range includes the period when the activity occurred. Try a wider time range if results are missing.
- [ ] **Cached lookups:** Remember that cached DNS responses may not create a new lookup. Compare results after allowing time for fresh DNS requests.
- [ ] **Device DNS settings:** Verify that the device uses the intended NextDNS configuration. Check for VPNs, private DNS settings, browsers with secure DNS, or other DNS services that may bypass it.

**Fictional example:** A device using the `Home-Test` profile may show no recent results if its browser is configured to use a different DNS provider. Check the browser's DNS settings before changing the profile.

Never include API keys, credentials, personal information or real user logs when reporting a troubleshooting issue.

The health endpoint performs read-only checks and caches a summary. The scheduler is responsible for webhook registration. Only the owner can trigger management actions. The status page never needs your token in its URL.

## Upgrade

1. Review upstream changes and back up settings you need to restore. Do not commit exported DNS data.
2. Pull the reviewed version into a clean checkout. Keep your own Worker name if customized.
3. Run `npm run check`, then `npx wrangler@4 deploy`. Verify the active Cloudflare account before deploying.
4. Check the four runtime secrets, /health and a private /start. Never deploy code from an unreviewed pull request with production secrets.
5. To recover from a bad application update, redeploy the last reviewed compatible version. Reverting code does not revert DNS changes or storage migrations.

## Rotate secrets and stop the service

Update one value with `npx wrangler@4 secret put BOT_TOKEN` or the corresponding secret name. Revoke the old credential at its issuer when compromised. Registration is checked on a scheduled tick. When moving accounts, use a fresh deployment and storage namespace so stored monitoring state is not reused.

For temporary shutdown, remove BOT_TOKEN from the production Worker. This stops authenticated operations but does not deregister the old Telegram webhook, remove DNS rules or erase stored data. For permanent retirement, disable auto-blocking, review any DNS changes you want to reverse, revoke the bot token and dedicated API key, and remove the Worker, triggers and associated storage in Cloudflare. Check shared credentials before revoking them. Remove Telegram chat history separately if needed.

[Cloudflare secrets](https://developers.cloudflare.com/workers/configuration/secrets/) · [Cron Triggers](https://developers.cloudflare.com/workers/configuration/cron-triggers/) · [Telegram Bot API](https://core.telegram.org/bots/api)
