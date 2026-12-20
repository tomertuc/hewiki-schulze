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

    scp index.html login.toolforge.org:/tmp/hewiki-schulze-index.html
    ssh login.toolforge.org
    become hewiki-schulze
    cp /tmp/hewiki-schulze-index.html ~/public_html/index.html

Fonts are loaded through the Toolforge fonts proxy, so the page makes no
request to a server outside Wikimedia.

## User script

`userscript/schulze.js` is the same calculator as a MediaWiki user script,
published as <https://he.wikipedia.org/wiki/משתמש:Tomer_T/schulze.js>. Load it
from your `common.js`:

    importScript('משתמש:Tomer T/schulze.js');

It adds a "חשב בשולצה" link next to voting sections on Parliament and
disputed-articles pages, and runs on `מיוחד:דף ריק/שולצה`.

## Licence

MIT, see `LICENSE`.
