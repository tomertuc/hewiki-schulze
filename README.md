# hewiki-schulze

A Schulze-method calculator for votes on the Hebrew Wikipedia, with an optional
supermajority check against a status-quo option.

The tool is one static page, `index.html`. It has no server-side code and
stores nothing. Paste the wikitext of a voting section (or a link to it) and it
reads the ballots, counts every pairwise comparison and shows the Schulze
ranking. A link is fetched in the browser from the public MediaWiki API.

## Supermajority

If a status-quo letter is given, the votes are counted by the method described
(in Hebrew) at <https://he.wikipedia.org/wiki/משתמש:עוזי_ו./שולצה>, from the
master's thesis of Shmuel Levi (Department of Mathematics, Bar-Ilan University):

1. The strength of the arrow from one option to another is the share of voters
   who preferred it, out of those who ranked the two differently. Shares of 50%
   or less are dropped.
2. An arrow of the required majority (55% by default) is added from the status
   quo to every other option, unless the real arrow there is stronger.
3. The Schulze method then runs as usual: a chain is as strong as its weakest
   link, and an option beats another if its strongest chain to it is stronger
   than the strongest chain back.

So an option can defeat the status quo only with the required majority, directly
or through a chain of other options. Shares are compared as exact fractions, and
a real chain of exactly 55% beats the added arrow, because the deletion policy
asks for "55% or more".

Without a status-quo letter the calculation is the ordinary Schulze method, with
the number of votes for the winner as the strength of each link.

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

## Tests

    node test/test.js

The test cuts the calculation out of `index.html` and `userscript/schulze.js`,
checks that both give the same result, and runs examples with known winners. It
also counts 300,000 random votes, makes each winner the new status quo and
counts again: a winner must stay a winner. This is a test, not a proof.

## Licence

MIT, see `LICENSE`.
