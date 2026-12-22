# Project notes

## 22 December 2026

The first public walkthrough covers a single-owner installation on Cloudflare Workers. The English interface supports multiple profiles, viewing logs, reviewing an exact hostname before blocking, and removing a rule. The README includes a direct deployment button and an illustrated example. The diagram uses fictional data.

## Roadmap

| Next improvement | Acceptance check |
| --- | --- |
| Document missing queries | Distinguish a cached lookup, disabled logging and the wrong profile using a test domain |
| Expand rollback examples | Show the difference between disabling and removing an existing rule |
| Improve setup feedback | Add a mocked test for a missing secret without including secret values |

Open a pull request for one small change. Run `npm run check` before submission. See [contributing](../CONTRIBUTING.md) and [security](../SECURITY.md).

## Acknowledgments

Thanks to everyone testing an installation or improving the documentation. Sponsor credits appear only with permission.
