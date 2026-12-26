# Quanqiukefei

A free flight logbook. No server and no account: your flights stay in your browser.

- Add flights by scanning a boarding pass, by hand, or from a myFlightradar24 export.
- See them as a list, on a globe, and as stats.
- Search your logbook offline by airport code, date, flight number, airline, aircraft or
  registration. Combine terms, for example `LHR 2026 BA7`.
- Share with friends directly, browser to browser.
- Compete in a group for a season. Members see each other's totals, never flights, and
  whoever leads may talk trash.
- Back up to a file, to your own S3 or Cloudflare R2 bucket, or to Google Drive.
- Installs as an app and works offline, including a flat route map. The interactive globe
  needs a network.

Nothing is live: there are no delays, gates or positions.

## Privacy and limits

- From a boarding pass only route, date, flight number, seat and cabin are kept. Your name and
  booking reference are never stored.
- Sharing starts off for each new friend. If you turn it on, they receive past and upcoming
  flights except private ones, never seat or note. They can keep what they have received,
  even after you remove them.
- Sharing works only while **both of you have the app open**. Public Nostr relays are used to find
  each other. Some mobile or company networks also need a TURN server (see Settings).
- Storage keys and the TURN password are kept unencrypted in your browser.
- Browsers can delete site data. Keep a backup.

For a full backup, enter a passphrase in Settings and choose **Export encrypted JSON**. Keep the
passphrase separately. On a new device, use **Restore from JSON** before choosing a name. Flights
merge by last edit. The app restores your identity, friends and groups only if the device has no
identity yet. With an empty passphrase the exported JSON is a readable flight log only.

CSV exports include private flights, seats and notes in plain text. The app preserves the cabin
and privacy flag in its own CSVs. Older files and myFlightradar24 exports lack the flag, so choose
“Make all new flights private” before importing if you want to keep them to yourself.

One member hosts a group. It only moves while the host has the app open, totals are self-reported,
and leaving a group does not erase your totals from the host: ask them to remove you.

Friends do not need to use the same website: one can run the app locally and the other elsewhere.
Paste the invite link into the Friends page. Both still need a relay in common, and the app must be
served over HTTPS or from `localhost`.

Each friend link works for one person. You can copy it again or revoke it on the Friends page
until you accept a request. A group link can be used by multiple people with the host's approval.

Other services the app talks to, and when:

| Service                              | When                             |
| ------------------------------------ | -------------------------------- |
| OpenFreeMap                          | the map page                     |
| Nostr relays and public STUN servers | you have friends or open invites |
| Your S3/R2 bucket, Google            | you back up or connect there     |

## Paste a FlightAware link

In **Add flight**, paste one or two FlightAware detail links into **Flight number**.
A link ending in `/UAL1221/history/20261222/1755Z/PHNL/KLAX` gives UA1221 from HNL to LAX.
Check the local departure date and press **Save** for each flight. The scheduled UTC time
in the link is used only to find the date. This works locally without an extension.
On a scanned pass, links leave the airports, date, flight number, seat and cabin alone.

## Optional flight history helper

[Install the Tampermonkey script](https://usccg.github.io/qqkf/qqkf.user.js) for the
[hosted logbook](https://usccg.github.io/qqkf/). In **Add flight**, enter a flight number
and optionally a departure date. Open **FR24** or **FlightAware**, click **QQKF** on the
English history page and select one completed flight. Check the local times and privacy
setting in the original tab before saving. The helper fills empty fields only.

For **FlightAware**, enter the local departure date to see matching details links on the
history page. Pick the correct leg, then click **QQKF** on its detail page for gate times.
The history table can show takeoff and landing times instead. If you already have one or
two FlightAware detail URLs, use **FA 链接** on the add page. Paste the links separated by
a space, click **QQKF** on each detail page and choose a result back in the logbook.
Save each flight separately. Reloading the logbook clears the pending results.

The selected website sees the requested flight. The script reads your chosen record and
passes those fields through Tampermonkey storage, clearing them on receipt. It needs no
API key and makes no background requests to either tracker. Use only records you are
entitled to use. Both [Flightradar24](https://www.flightradar24.com/terms-of-service) and
[FlightAware](https://www.flightaware.com/about/terms-of-use/) restrict automated collection.

## Hosting your own

The build output in `build/` is static files. The `Deploy` workflow publishes it to GitHub Pages
(set Pages to "GitHub Actions" in the repository settings). Settings links to the source at the
deployed commit. Make sure visitors can access that repository.

For another host, serve `build/` over HTTPS and use `404.html` as the fallback for deep links.
Set `BASE_PATH` when serving from a subdirectory such as `/qqkf`. Set `VITE_SOURCE_URL` at build
time to link to the matching source from Settings.

**S3 or R2 backup.** Create a key limited to one bucket and give the bucket a CORS rule:

```json
[
	{
		"AllowedOrigins": ["https://your.site"],
		"AllowedMethods": ["GET", "PUT"],
		"AllowedHeaders": ["*"]
	}
]
```

**Google Drive backup.** Create an OAuth client ID of type "Web application" with your site as an
authorised JavaScript origin, enable the Drive API, and set the repository variable
`GOOGLE_CLIENT_ID` (locally: `VITE_GOOGLE_CLIENT_ID`). Without it Drive is not offered.

## Develop

    pnpm install
    pnpm exec playwright install --with-deps chromium
    pnpm dev
    pnpm verify   # must pass on every commit
    pnpm data     # refresh the bundled airports and airlines

### Publish with the GitHub App

For maintainers, put `GITHUB_APP_ID`, `GITHUB_APP_PRIVATE_KEY` (PEM with escaped newlines)
and `GITHUB_REPOSITORY` in a local `.env` with mode 600. The repository must match the HTTPS
push URL of `origin`. The App needs Contents and Workflows write access on that repository.

Run `pnpm bot:setup` once to set this checkout's commit identity and install the push guard.
Use `pnpm bot:push --dry-run` to check access, then `pnpm bot:push` to publish the current
branch. Both commands run `pnpm privacy:check` on the committed history before requesting a
short-lived repository token. Keep the App key on your machine.

### Commit rules

1. A commit that makes a design decision records it in its message.
2. Every commit passes `pnpm verify` and is a usable app, so `git bisect` works anywhere.
3. Fix a defect in the commit that introduced it (`git commit --fixup`, then
   `git rebase --autosquash`), not in a new commit.
4. Keep commits to about 100-200 changed lines.

`scripts/verify-commits.sh` checks every commit. When bisecting, use a fresh browser profile
(IndexedDB cannot be downgraded) and delete generated files after each checkout:

    rm -rf .svelte-kit build test-results src/lib/paraglide project.inlang/cache

## Group prizes

Every category a group competes for is one entry in `src/lib/domain/prizes.ts`: an id, a title and
a function from the member's flights to a number, highest wins. Add the entry and its text in
`messages/en.json`; nothing else changes. Each member computes their own totals, so a new prize
appears for those whose app (and whose host's app) has it.

Rules for single flights can be combined, as in the King of Iron Butt:

```ts
score: countWhere(inCabin('economy'), atLeastKm(3700));
```

## Data

Airports: [OurAirports](https://ourairports.com/data/) (public domain). Airlines:
[vradarserver/standing-data](https://github.com/vradarserver/standing-data) (CC0). Map:
[OpenFreeMap](https://openfreemap.org/), © OpenMapTiles, data from OpenStreetMap. Offline land
polygons from [Natural Earth](https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/)
([1:110m GeoJSON](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_110m_land.geojson)).

## License

See [LICENCE](LICENCE) and [LICENCE.orig](LICENCE.orig) together. Both files are included in
the static build.
