# Alexa Ghost Device Cleanup

A browser-console method to bulk-delete "ghost" smart home devices/scenes from
an Amazon Alexa account — useful when a Home Assistant (or other) skill has
left behind hundreds of stale/unreachable entities that the Alexa app has no
bulk-delete option for.

> ⚠️ **Use at your own risk.** This relies on undocumented, internal Amazon
> APIs that can change or break at any time. It only affects **smart home
> endpoints** exposed by skills (e.g. Home Assistant entities) — it does
> **not** touch physical Echo devices, groups, or routines. Deletions are
> effectively irreversible: affected entities will need to be rediscovered.

## Background

The original [Python-Delete-Alexa-Devices](https://github.com/Shereef/Python-Delete-Alexa-Devices)
project automated this via a Python script, but Amazon changed the relevant
API and broke it (see
[issue #3](https://github.com/Shereef/Python-Delete-Alexa-Devices/issues/3)).
A working browser-console alternative was worked out collaboratively in
[issue #9](https://github.com/Shereef/Python-Delete-Alexa-Devices/issues/9) by
several contributors. This repo collects and documents that method, cleaned
up and organized in English, with a few filtered variants.

**Credit:** [Shereef](https://github.com/Shereef) (original project),
[JtMotoX](https://github.com/JtMotoX), [rPraml](https://github.com/rPraml),
[Fade2Gray2](https://github.com/Fade2Gray2), [balabz](https://github.com/balabz),
[rodrigosiviero](https://github.com/rodrigosiviero), [challs](https://github.com/challs),
[tapsystem](https://github.com/tapsystem), and the
[alexa-remote](https://github.com/Apollon77/alexa-remote) project by
[Apollon77](https://github.com/Apollon77), whose reverse-engineering this
builds on.

## How it works

Amazon's Alexa web app talks to a GraphQL endpoint (`/nexus/v1/graphql`) to
list smart home `endpoints`, and a REST endpoint
(`DELETE /api/phoenix/appliance/{applianceId}`) to remove one. Since you're
already logged in to the Alexa web app in your browser, you can drive both
endpoints directly from the DevTools console using your existing session
cookies — no token extraction, no HTTP sniffer required.

## Usage

1. **Use a desktop browser** (Chrome, Edge, Firefox) — this does not work in
   the Alexa mobile app.
2. **Find your Alexa region's JSON endpoint.** Open each of these URLs in a
   tab until one returns a JSON device list instead of an error:
   - `https://alexa.amazon.com/api/behaviors/entities?skillId=amzn1.ask.1p.smarthome`
   - `https://pitangui.amazon.com/api/behaviors/entities?skillId=amzn1.ask.1p.smarthome`
   - `https://layla.amazon.com/api/behaviors/entities?skillId=amzn1.ask.1p.smarthome`
   - `https://alexa.amazon.de/api/behaviors/entities?skillId=amzn1.ask.1p.smarthome`
   - `https://alexa.amazon.fr/api/behaviors/entities?skillId=amzn1.ask.1p.smarthome`
   - `https://alexa.amazon.co.jp/api/behaviors/entities?skillId=amzn1.ask.1p.smarthome`
3. **Stay on that tab** (its host matters — the scripts use relative
   `fetch()` paths that rely on that domain's cookies).
4. **Open DevTools → Console** (F12 or Ctrl/Cmd+Shift+I).
5. **Pick a script** from [`scripts/`](scripts) below, paste it in, and press
   Enter.
6. **Verify** by reloading the URL from step 2 — you should see `[]` or a
   much smaller list. Re-run the script if some devices remain (Amazon
   sometimes returns `200 OK` without actually deleting).
7. **Force the Alexa app to refresh:** force-close and reopen the mobile app,
   then pull-to-refresh Devices → All Devices.

### If you get a CSRF error

Some accounts require a CSRF token on these requests. To get one:

1. Open `www.amazon.com` (or your local Amazon domain) in another tab and add
   any item to the cart.
2. Open DevTools → Network, clear the log, then change the cart item's
   quantity.
3. Inspect that request's headers for a `csrf` header, or an
   `anti-csrftoken-a2z` cookie/header value.
4. Use [`scripts/delete-all-with-csrf.js`](scripts/delete-all-with-csrf.js)
   instead, pasting your token into the `csrf` variable at the top.

## Scripts

| Script | What it deletes |
|---|---|
| [`delete-all.js`](scripts/delete-all.js) | Every smart home endpoint on the account |
| [`delete-all-with-csrf.js`](scripts/delete-all-with-csrf.js) | Same as above, with a CSRF token header |
| [`delete-unreachable.js`](scripts/delete-unreachable.js) | Only endpoints currently reporting `UNREACHABLE` |
| [`delete-by-manufacturer.js`](scripts/delete-by-manufacturer.js) | Only endpoints matching a given `manufacturerName` (e.g. `"Home Assistant"`), optionally also filtered to `UNREACHABLE` |
| [`delete-scenes-by-manufacturer.js`](scripts/delete-scenes-by-manufacturer.js) | Scenes/scripts/automations (`SCENE_TRIGGER` / `ACTIVITY_TRIGGER`) from a given manufacturer |

All scripts only log progress and results to the console — review the
"found N device(s)" preview before letting a deletion loop run.

## Notes

- The API endpoints, headers, and CSRF behavior are undocumented and can
  change without notice.
- A `200 OK` response doesn't always guarantee the device was removed —
  always verify by refreshing the device list, and re-run if needed.
- For a handful of devices, deleting manually through the Alexa app is
  probably faster than setting any of this up.

## License

MIT — see [LICENSE](LICENSE).
