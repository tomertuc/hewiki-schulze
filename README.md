# hewiki-schulze

A Schulze-method calculator for votes on the Hebrew Wikipedia, with an optional
supermajority check against a status-quo option.

The tool is one static page, `index.html`. It has no server-side code and
stores nothing. Paste the wikitext of a voting section (or a link to it) and it
reads the ballots, counts every pairwise comparison and shows the Schulze
ranking. A link is fetched in the browser from the public MediaWiki API.

## Supermajority

If a status-quo letter is given, an option other than the status quo can win
only if it beats the status quo head to head by the required share (55% by
default; voters who ranked neither option are not counted). The Schulze method
then runs on the options that are left, the status quo among them. The check is
made once.

The method is explained in Hebrew at
<https://he.wikipedia.org/wiki/משתמש:Tomer_T/חישוב_שולצה_ברוב_מיוחס>.

## Running locally

    python3 -m http.server 8000

## Deploying on Toolforge

The repository follows the Toolforge build-service layout for a static site
(`Procfile`, `uwsgi.ini`, `requirements.txt`).

    ssh login.toolforge.org
    become hewiki-schulze
    toolforge build start https://gitlab.wikimedia.org/toolforge-repos/hewiki-schulze.git
    toolforge webservice buildservice start --mount=none   # first time
    toolforge webservice buildservice restart              # after a new build

Fonts are loaded through the Toolforge fonts proxy, so the page makes no
request to a server outside Wikimedia.

## Licence

MIT, see `LICENSE`.
