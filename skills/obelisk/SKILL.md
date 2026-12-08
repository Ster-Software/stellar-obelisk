---
name: obelisk
description: How Stellar's Obelisk extension works - one panel on Obelisk's admin API for the websites of the user's Obelisk account (dashboard, form submissions, sent mail, subscribers, pages and drafts, media, redirects, SEO and quality reports, tasks), a notice and an automation trigger for each new submission, and a chat started from a submission; and Obelisk's own MCP server for every chat (mcp__obelisk__*: websites, pages, components, forms, media, SEO and more). Use when a message starts with /obelisk or $obelisk, in a chat started with "In chat bespreken" from a submission, or when an automation fires on a new Obelisk submission.
---

# How Obelisk works

Obelisk is a Stellar extension for websites hosted on Obelisk (Ster Software's CMS). It is one panel, **Obelisk**
(⌘P → Obelisk: openen): the user logs in with their Obelisk account (with two-step verification when that is on),
picks a website in the field on top, and the panel shows that site. The token stays in the extension's storage on
this computer; the server is the setting `obelisk.server` (default `https://obelisk.stersoftware.com`).

The panel has three groups on the left:
- **Website**: the dashboard (counts and recent submissions), **submissions** (search, filter per form, spam marked,
  export as CSV or Excel to Downloads), **sent mail** (all, or only the failed ones) and **subscribers** (change the
  status to pending, subscribed or unsubscribed; export).
- **Content**: **pages** (a page shows whether it is published or has a draft: **publish** the draft or discard it,
  open it in a browser tab), **media** and **redirects** (add, with permanent or not, and delete).
- **Upkeep**: **SEO** and **quality** reports (start a short or extended one; a report opens on the site's admin) and
  **tasks** (run one now).

That is all the panel can do: it reads these lists and only the actions above get through. It does not edit page
content, forms or settings.

## Agents and Obelisk

The extension brings Obelisk's own MCP server along (`mcpServers` in its manifest): every chat has its tools as
`mcp__obelisk__…` while the extension is on (`list_websites`, `get_website`, `list_pages`, `get_page`,
`edit_page_content`, `update_page`, `list_submissions`, `search_pages`, components, media, redirects, SEO reports and
more). The first time, the agent logs in to it in the browser (OAuth, with the user's Obelisk account); that login is
separate from the panel's. Start with `list_websites`; read a page's outline with `get_page(..., include_content=False)`
and change a small part with `edit_page_content` rather than resending the whole page. Page content is JSX, not HTML or
markdown: follow the server's own instructions (and its `web-design` skill) before writing any.

What else reaches a chat is text:

- **In chat bespreken** on a submission starts a new chat titled "Inzending <form>" whose first message has the
  website, the form, the date and every field of the submission, and asks to sum up what the person wants and to
  propose an answer the user can send. Answer that from the fields given; the user sends the reply themselves (for
  example as a mail draft with the Mail extension, if they ask).
- The automation trigger **Nieuwe inzending op een Obelisk-website** (in Automatiseringen) fires for every new
  submission on the website chosen in the panel, checked every 5 minutes, with the fields `website`, `form`, `email`
  (may be empty), `id` and `date`. An automation built on it can start a chat with those values.

Publishing a draft, deleting pages and other changes visitors see are for the user to ask for; don't do them unasked.

## What the user does

- Logging in and choosing the website happen in the panel; an expired token sends the panel back to the login.
- Publishing a page draft, discarding one, changing a subscriber, adding or deleting a redirect, starting a report and
  running a task are the user's clicks in the panel. Suggest them; don't present them as done.
- Exports land in the user's Downloads folder and are shown in the Finder.
