# NextDNS Telegram Bot

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/SamoTech/NextDNS-Telegram-Bot)

**Manage your NextDNS profiles from a private Telegram chat.** Review recent queries, block a hostname, check which devices made requests, or receive a daily monitoring summary. An English inline keyboard guides each action.

**[Watch the 18-second quick tour](https://raw.githubusercontent.com/SamoTech/NextDNS-Telegram-Bot/main/docs/NextDNS-Quick-Tour.mp4)** · See how to review a query, block a test hostname and undo the change. Silent MP4 with sample data.

[Installation](#installation) · [User guide](docs/GUIDE.md) · [Troubleshooting](docs/TROUBLESHOOTING.md) · [Security](SECURITY.md) · [MIT license](LICENSE)

This is an independent, self-hosted project. Each installation uses one Telegram owner, one dedicated bot, one NextDNS account and its accessible profiles. There is no shared bot, hosted account or central database. Never send your keys to the maintainer.

## Quick deploy with Cloudflare

The button opens Cloudflare’s setup wizard for **your own copy**. No local build is required. You still need your own credentials and must confirm deployment.

1. Prepare a **new** [Telegram bot](https://t.me/BotFather), your [numeric Telegram user ID](#2-create-your-telegram-bot-and-identify-your-account) and a [NextDNS API key](https://my.nextdns.io/account). Reusing a live bot token can interfere with its webhook.
2. Click **Deploy to Cloudflare** above. Sign in, connect your own Git account, and choose a **new repository and Worker name**. For a personal deployment, check **Create private Git repository** and turn off **Enable Preview builds**. Keep the Durable Object binding and cron trigger.
3. Enter `BOT_TOKEN`, `OWNER_ID`, `NEXTDNS_API_KEY` and `PUBLIC_URL` as secrets. Use the new Worker origin for `PUBLIC_URL`, for example `https://my-bot.my-subdomain.workers.dev`, without a trailing slash. If the final address is unknown, use `pending` for now. The bot stays inactive until you replace it.
4. Select **Deploy**. Once deployment finishes, check the actual workers.dev address. If needed, [update the production secrets](#5-configure-production-secrets) and deploy the change. Never put credentials in Git or build variables.
5. [Verify the connection](#6-check-the-connection), then send `/start` to your new bot in a private chat.

Prefer the command line? Follow the [manual installation](#installation) below.

## Try a reversible change

![Illustrated workflow in a test profile, from reviewing a sample hostname to removing the rule](docs/quick-tour.svg)

Use a disposable profile and a device you control. Visit `example.org`, then look for that exact hostname under **Logs**. Check the profile and the hostname before confirming. If the query is missing, verify your device uses the test profile and check its logging settings. DNS caching can delay a new query.

To undo the change, open **Lists and services → Denylist**, select the test hostname, choose **Remove** and confirm. Reopen the list to check that the rule is gone. [Read the full walkthrough](docs/GUIDE.md#logs-and-quick-block).

## What you can do

| Goal | Open in Telegram |
| --- | --- |
| Review a query and block its hostname | Profile → Logs → Block → Confirm |
| Manage domain rules and blocklists | Profile → Lists and services |
| Turn on SafeSearch or edit recreation time | Profile → Settings → Parental controls |
| Inspect requests and devices | Profile → Analytics |
| Inspect or change sharing | Profile → Manage access |
| Rename, leave or delete a profile | Profile → Manage profile |
| Set up alerts or targeted video filtering | Profile → Monitoring |
| Apply one change across profiles | Home → Bulk actions |
| Check scan results | Home → Monitor status |

**Start with a test profile.** The account API key can modify accessible profiles. Alerts are enabled after the first start. Automatic blocking is opt-in. DNS queries indicate domain lookups and cannot tell you how many gigabytes an app used.

## Installation

### 1. Prepare the project

You need a [NextDNS account](https://my.nextdns.io/account), a [Cloudflare account](https://dash.cloudflare.com/), Telegram, Git, Node.js 22 or newer and npm. The optional ID helper uses Python 3. No database server, always-on PC or runtime npm packages are required. Check [Cloudflare limits](https://developers.cloudflare.com/workers/platform/limits/) for your plan.

Clone the public code. Use your own fork if you intend to push changes.

~~~sh
git clone https://github.com/SamoTech/NextDNS-Telegram-Bot.git
cd NextDNS-Telegram-Bot
npm run check
~~~

The tests mock both providers and make no changes to your accounts. Review the code and [security notes](SECURITY.md) before giving the Worker access to your DNS settings.

### 2. Create your Telegram bot and identify your account

1. Open the verified [BotFather](https://t.me/BotFather), send `/newbot`, and choose a name and a unique username ending in `bot`.
2. Save the token in a password manager. Disable group invitations using `/setjoingroups`. Use a fresh bot because a Telegram bot can have only one webhook.
3. If you already know your numeric Telegram **user ID**, skip the helper. Otherwise run the following **before** connecting the webhook.

~~~sh
python3 tools/owner_id.py
~~~

On Windows use `py -3 tools/owner_id.py`. Type the token into the hidden terminal prompt. Check the username displayed, then send the generated one-time start message in a private chat with that bot. Copy the numeric OWNER_ID printed in the terminal. This is your personal ID, distinct from the bot ID, phone number and username.

The helper calls Telegram directly, polls for up to three minutes and refuses an existing webhook. Never paste the token into Telegram messages or an issue.

### 3. Get your NextDNS key

Open [NextDNS Account](https://my.nextdns.io/account) and find the API section. Copy or create your API key. A profile ID or DNS-over-HTTPS address cannot authenticate the bot. See the [NextDNS quickstart](https://docs.nextdns.io/api-reference/quickstart).

### 4. Deploy your own Cloudflare Worker

The project includes a SQLite-backed Durable Object and a five-minute schedule in [wrangler.jsonc](wrangler.jsonc). In that file, change only the Worker name if the default name is already in use in your account. Never deploy over an existing service. Keep the class name, binding and migration intact.

~~~sh
npx wrangler@4 login
npx wrangler@4 whoami
npx wrangler@4 deploy
~~~

Check that Wrangler is targeting your account. If prompted, set up your workers.dev subdomain. Copy the exact HTTPS workers.dev origin printed after deployment. Do not include a path, trailing slash, custom domain or preview address. The Worker stays inactive until it has the required configuration.

### 5. Configure production secrets

Run each command separately. Paste **only the requested value** into its prompt. The names below are literal. Keep the values out of source control, command arguments and build logs.

~~~sh
npx wrangler@4 secret put PUBLIC_URL
npx wrangler@4 secret put OWNER_ID
npx wrangler@4 secret put NEXTDNS_API_KEY
npx wrangler@4 secret put BOT_TOKEN
~~~

| Name | What to enter |
| --- | --- |
| PUBLIC_URL | The deployed origin, for example `https://nextdns-telegram-bot.your-subdomain.workers.dev` |
| OWNER_ID | Your numeric Telegram user ID, digits only |
| NEXTDNS_API_KEY | Your NextDNS account API key |
| BOT_TOKEN | Your dedicated BotFather token |

Alternatively, open **Cloudflare → Workers & Pages → your Worker → Settings → Runtime variables and secrets → Production**. Add all four names as secrets and deploy. Build-time variables do not substitute for runtime secrets. The origin itself is public. Storing it alongside the secrets keeps deployment-specific values out of the repository.

### 6. Check the connection

Append `/health` to your Worker origin. Wait for the scheduled task to register the webhook. New cron triggers may take up to 15 minutes to propagate. A working installation should show these fields.

~~~json
{
  "configured": true,
  "telegram": true,
  "webhook": "registered",
  "nextdns": true,
  "scheduled": true
}
~~~

The response is public and cached internally for up to a minute. It contains no API keys or profile names. The scheduled flag records whether a tick has occurred. Use **Monitor status** for actual scan times.

1. Send `/start` in the private chat with your bot. Check that the expected profiles appear.
2. Choose **Monitor status → Scan now** and verify the time and count.
3. Open a test profile, select **Lists and services → Denylist → Add**, and enter `example.org`. Inspect the preview and choose **Cancel**. Check that the rule was not added.
4. To test a real write, use a disposable profile with no connected devices. Confirm the example rule, verify it in NextDNS, then select it and remove it.
5. Confirm that a different Telegram account gets no response. Do not post your keys or logs when seeking help.

## How it works

~~~mermaid
flowchart TD
  A[Owner in Telegram] --> B[Cloudflare Worker]
  B --> C[Durable Object]
  D[Five-minute schedule] --> C
  C --> E[NextDNS API]
  C --> F[Private Telegram replies]
~~~

The Worker checks Telegram's webhook secret and the sender and private chat IDs. The Durable Object holds menu state, confirmation windows, duplicate update IDs and monitoring data. The scheduled job registers the webhook and rotates through the profiles. The same NextDNS account key authorizes all API calls.

## Project updates and contributions

- **Available now** · Cloudflare deployment, owner-only controls, quick blocking from query logs and opt-in filtering.
- **Planned** · More examples of safe rollback and setup troubleshooting. [Roadmap and change notes](docs/PROJECT.md).
- **Help improve the guide** · Try the test-profile walkthrough and report unclear steps. Omit account identifiers, keys, screenshots of real logs and private hostnames.
- **Support maintenance** · [Sponsor SamoTech](https://github.com/sponsors/SamoTech) to help fund compatibility checks and documentation. Public credit is opt-in.

## Further reading

- [Complete controls, examples, limits and rollback](docs/GUIDE.md)
- [Troubleshooting, upgrades and removal](docs/TROUBLESHOOTING.md)
- [Data handling and reporting security issues](SECURITY.md)
- [Contributor guide](CONTRIBUTING.md)

This project is independent of NextDNS, Telegram and Cloudflare. It is distributed under the [MIT License](LICENSE).

