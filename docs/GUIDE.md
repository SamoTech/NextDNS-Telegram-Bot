# Using the Telegram dashboard

[Install the bot](../README.md) · [Troubleshooting](TROUBLESHOOTING.md) · [Security](../SECURITY.md)

Use the latest message with buttons. A new menu replaces the previous one. Alerts arrive as separate messages. Send `/start` to start monitoring and list profiles, `/menu` to reopen the dashboard or `/cancel` to abandon a pending operation. All three open the home screen and enable the monitoring scheduler for this installation.

Menus expire after ten minutes. When asked for text, reply within three minutes. Write previews expire after two minutes. A preview shows the targets, method, API path and proposed values. Press **Confirm** once or choose **Cancel**. Cancelling cannot undo an operation that has already run.

## Profiles and roles

The owner of the Telegram installation is the only person who can operate the bot. NextDNS permissions still apply independently to each profile.

| NextDNS role | Read profile | Edit DNS settings | Manage sharing | Profile removal |
| --- | --- | --- | --- | --- |
| Owner | Yes | Yes | Yes | Permanently delete |
| Editor | Yes | Yes | No | Leave |
| Viewer | Yes | No | No | Leave |

Choose **New profile** to create a profile. Names must be 1–80 characters. Select a profile by name and ID, then **Manage profile** to rename it or change its linked hostname. A new profile has its own configuration. Point a test device to it using the NextDNS setup page if you want to generate queries.

**Manage access** sends invitations by email or changes existing roles. Use Viewer for read-only access. Removing a pending invitation cancels it. Removing a member revokes their access. Sharing does not add a Telegram operator.

**Delete profile permanently** destroys the profile. **Leave shared profile** removes your access. You may need another invitation to return. **Clear logs permanently** clears retained query history. These actions have no undo button.

## A first rule and its rollback

1. Open **Lists and services → Denylist → Add** in a disposable test profile.
2. Send `example.org`. The preview should show that hostname and only the intended profile.
3. Confirm and check the result in the NextDNS dashboard. A matching allow rule can still take precedence.
4. Reopen **Denylist**, choose the entry, then choose **Disable temporarily** to keep the rule without enforcing it, or **Remove** to delete it. Confirm your choice.

Enter an ASCII hostname, without a scheme, port, slash, path or wildcard. Use the ASCII Punycode spelling for an internationalized name. A rule on a parent also covers its subdomains. Choose the narrowest hostname that achieves your goal. The bot requires at least two labels for a new domain rule.

**Allowlist** creates exceptions. Remove outdated exceptions as well as obsolete blocks. A blocked service, category or privacy list may continue blocking a domain after you remove a manual deny rule.

## Logs and quick block

**Logs** retrieves up to 20 recent results in the last 24 hours. Times are UTC. **Search** filters on a domain substring. **Refresh** requests current data. The buttons group duplicate hostnames, with up to eight choices per page.

- **Block** opens a preview. Read the full hostname because the button label may be shortened.
- **⛔** indicates that the displayed request was already blocked. The bot leaves it alone.
- An active allow rule or a covering deny rule prevents a duplicate quick action. An exact disabled deny rule can be reactivated.
- Quick block guards common Facebook browsing and photo hosts. This guard is specific to the shortcut. Manual list editing remains available.

The profile must log domains for domain searches and discovery to work. A log entry shows a DNS lookup. It cannot prove a download, a video view, a camera stream or the number of bytes transferred.

## Settings

| Section | Controls and considerations |
| --- | --- |
| Security | Toggle supported threat protections returned by NextDNS. Test one change at a time. |
| Privacy | Review tracker protection and affiliate link exceptions. Choose provider lists under Lists and services. |
| Parental controls | Manage SafeSearch, YouTube Restricted Mode and bypass blocking. Services and categories are separate selections. |
| General settings | Review available global toggles for this profile. |
| Performance | Review subnet routing, cache boost and CNAME flattening. |
| Block page | Enable or disable the block page setting. |
| Log storage | Set logging, retention and location. Changing location can make older analytics and logs unavailable. |
| Log redaction | Omit IP addresses or domains from new entries. This reduces the data available to monitoring. |
| Linked IP | Specify or unlink a DDNS hostname. The API may reject a link if the hostname resolves to a different IP from the caller. A cloud Worker usually has a different address from your home. Use the NextDNS setup page at home if necessary. |

Under **Lists and services**, open **Blocklists**, **Native tracking**, **Services** or **Categories**. Choose **Add from catalog**, select an entry and review the change. Select an existing entry to remove it or adjust its available controls. To add a **DNS rewrite**, send a hostname and target separated by one space, such as `printer.example.org 192.0.2.10`. This example uses a documentation-only IP address. Replace it with the actual target before applying.

### Recreation time

In **Settings → Parental controls → Recreation time**, select a day. Send `18:00 20:30` using 24-hour time and half-hour increments. Midnight at the end of a day is `00:00`. For overnight periods enter one part on each day. Send `clear` to remove that day's window. The bot preserves the existing time zone or uses UTC if absent. It submits the entire weekly schedule, so avoid concurrent edits.

Then open a service or category and select **Allow during recreation**. Choose **Keep blocked during recreation** to reverse this setting. An unrelated deny rule can still block the host.

## Analytics

**Analytics** shows the last 24 hours. Choose the query summary, domains, devices, client IPs, reasons, protocols, query types, IP versions, DNSSEC, encryption or countries. Results are paged API data. Some panels may be empty if logging is disabled, privacy settings hide data or the profile is new. Device names depend on the DNS client reporting them.

## Monitoring and targeted media rules

| Mode | Effect |
| --- | --- |
| Off | Skip this profile in scheduled scans. Existing rules remain in place. |
| Alerts only | Default. Report newly observed matching names without adding rules. |
| Alerts + block Facebook video | Also add narrowly matched video hostnames to this editable profile's denylist. |

**Monitor status → Scan now** runs one batch. The scheduler selects up to five profiles per five-minute cycle in rotation. Eight profiles normally need two cycles for full coverage. Disabled profiles still occupy a slot. The daily summary describes the latest batch, not a 24-hour network traffic total.

Scans inspect up to 500 recent results per profile. The first general scan looks back about 11 minutes. Subsequent scans overlap briefly and look back at most 24 hours. Alerts cover selected Google Video, TikTok, Netflix, Amazon Video, Eufy and Facebook video names. The bot remembers up to 350 recent names per profile for duplicate suppression over 24 hours. Busy periods, outages, redaction and sampling can cause missed activity.

**Video and cameras** displays up to 15 detected names from the last day's 500 most recent results. Eufy names can belong to notifications and device management. Blocking them manually may disrupt security alerts. The automatic mode never adds camera or other non-Facebook domains.

**Facebook video hosts** samples up to 1,000 matching results from the last week. Review the list before using the manual batch button. Automatic mode uses a similar first scan, then follows recent activity. It adds at most four new rules per profile and twelve per cycle. It respects covering exceptions, existing active blocks and disabled exact rules. It does not copy one profile's browsing history to another.

Matching is limited to hostnames resembling `video.fdemo1-3.fna.fbcdn.net` or `video-demo1-1.xx.fbcdn.net`. DNS cannot identify paths, differentiate every Reel from every image or stop a stream that already has a working connection. Shared hosts, alternate DNS and cached answers can limit effectiveness.

**Check video blocking** reads the denylist and allowlist and counts matching active rules, possible broad rules and recent scan outcomes. It does not play a video or validate a device. To undo automatic blocking, switch to **Alerts only**, then remove only rules you intend to retire. Compare alert messages with the denylist before removing entries.

## Bulk operations

Home → **Bulk actions** lets you add or remove domain rules, select catalog entries, toggle parental settings and change monitoring modes. DNS writes and automatic blocking target editable profiles, including profiles shared with you as an editor. Alerts-only and Off can apply to viewers as well. Check the full target list before confirming. Newly added profiles do not inherit earlier bulk actions.

Previews are capped at 35 operations and 3,200 characters. The bot submits changes individually. A partial failure does not reverse successful requests. Reopen each affected profile and verify its state before retrying. For a large account, work one profile at a time.

## References

[NextDNS profile settings](https://docs.nextdns.io/api-reference/profiles/settings) · [Domain rules](https://docs.nextdns.io/api-reference/profiles/domain-lists) · [Logs](https://docs.nextdns.io/api-reference/logs/list) · [Profile sharing](https://docs.nextdns.io/api-reference/profiles/sharing)
