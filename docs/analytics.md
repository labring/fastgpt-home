# Site Analytics

Baidu Tongji and Microsoft Clarity measure visits to `fastgpt.cn`. Both require
the `cn` publication profile and the exact production hostname. International
Site, Preview Host, local development, and other subdomain visits are outside
this reporting scope.

Rybbit and Google Analytics retain their existing configuration-based scope on
all hosts. Rybbit reads `NEXT_PUBLIC_RYBBIT_TONGJI` as its script URL and preserves
`NEXT_PUBLIC_RYBBIT_TONGJI_SITEID` as `data-site-id`. Google reads
`NEXT_PUBLIC_GOOGLE_ID`. Empty script URLs or tracking IDs disable each provider
independently.

| Provider | Public project ID | Build variable |
| --- | --- | --- |
| Baidu Tongji | `49747f8b12850fd2f7824a9b7f3a4467` | `NEXT_PUBLIC_BAIDU_TONGJI` |
| Microsoft Clarity | `ybhfsnxoxi` | `NEXT_PUBLIC_CLARITY_TONGJI` |

The production image workflow supplies these public IDs to Docker at build time.
Empty variables disable the corresponding integration. Static exports retain
their build-time configuration.

The shared root layout imports `SiteAnalytics` immediately after hydration on all
hosts, keeping the script loader out of the initial JavaScript bundle. This module
declares all four providers directly. Baidu and Clarity use `afterInteractive`,
initialize their vendor queues, and fetch their tags asynchronously. Their startup
scripts enforce the exact production hostname. Rybbit and Google use `lazyOnload`,
which schedules loading after the page load event during browser idle time.

Lead attribution remains a separate dynamically imported component with its
existing idle scheduling. Analytics have no additional outer idle delay.

Baidu's `UrlChangeTracker` plugin owns client-side navigation pageviews. The
vendor accepts this plugin once, including when its dashboard SPA setting has
already enabled it. Clarity owns its navigation and interaction collection.

Run `npm run verify:site-analytics` and a China Site production build with the
public IDs above, followed by `npm run verify:p1` with the same build profile.
The initial JavaScript gzip budget remains 260 KiB. Regression checks cover all
provider enable/disable combinations, loading strategies, queues, and analytics
mounting before attribution becomes idle. Browser verification should cover
initial visits, navigation, one SDK tag per provider, and each provider's hostname
scope. Confirm incoming visits in each provider dashboard after deployment.

Local browser checks use cached official SDKs and intercept collection requests.
They cover homepage-to-pricing navigation, browser back, a History API navigation,
one tag per provider, and CSP. Dashboard ingestion is a post-deployment check.

References: [Next.js Script loading](https://nextjs.org/docs/app/api-reference/components/script#afterinteractive),
[Baidu SPA tracking](https://tongji.baidu.com/web/help/article?id=324),
[Clarity installation](https://learn.microsoft.com/en-us/clarity/setup-and-installation/clarity-setup),
[Clarity CSP](https://learn.microsoft.com/en-us/clarity/setup-and-installation/clarity-csp).

## Consultation funnel

Measure sales-qualified opportunities per 1,000 unique site visitors. For each
site and reporting window, divide the distinct website opportunities that
sales accepted by the unique visitors in the same cohort and multiply by 1,000.
Report the accepted count and the share of reviewed opportunities that sales
accepted. Allow the same time for sales review across cohorts and exclude tests.

Use the same-session submission rate to diagnose the form. Count distinct
sessions with a `business_consult_click`. Count a session as converted when a
later `business_consult_submit_success` matches a real CRM lead by
`submission_id` in that session. Exclude test sessions from both counts.
Report submissions without a preceding click separately. Count each session
once across the reporting window, even when a visitor retries or crosses midnight.

For an entry breakdown, match the click's `source` to the subsequent events'
`source_id`. The success event retains its descriptive `source` for CRM reports.
The form reports `variant` as `modal` or `page` and uses `direct` when it has
no captured entry. A case card records `case_center_click`. The footer link
to self-hosted pricing is ordinary navigation.

Same-origin home case links and self-hosted pricing links forward the approved
campaign parameters and the business `source`. The page where the visitor
opens the form supplies `source_page_path`. If the dialog fails to load, the
contact page uses a recognized `consult_entry` to restore the event's
`source_id` and suggest a topic. A saved topic takes precedence. Use the
recorded click to verify the entry, since visitors can share the fallback URL.

| Rybbit event | When it fires |
| --- | --- |
| `consult_modal_open` | The dialog displays the loaded form. |
| `consult_form_first_focus` | The visitor first focuses or edits a field in the form. |
| `consult_submit_click` | The visitor submits the form, before validation. |
| `consult_submit_error` | An attempt fails. Group by `reason` and, for client validation, `field`. |
| `consult_hotline_click` | The visitor activates the dialog's telephone link. Count these clicks separately from leads. |

[ContactForm](../src/components/contact/ContactForm.tsx) reports
`validation`, `visitor_id`, `crm_validation` (422), `rate_limit` (429),
`crm_error` (other HTTP errors), or `request_failed` (exceptions).
The [dialog](../src/components/consultation/ConsultationDialogContent.tsx)
and form send only the entry ID, variant and applicable error codes or field
names on these intermediate events. Run `npm run verify:consultation-attribution`
to check the event payloads and CRM attribution.
