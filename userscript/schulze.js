/**
 * מחשבון שולצה להצבעות בוויקיפדיה, עם אפשרות לרוב מיוחס מול המצב הקיים.
 * רץ בדף [[מיוחד:דף ריק/שולצה]] (או [[Special:BlankPage/schulze]]). בדפי הפרלמנט וברשימת הערכים במחלוקת
 * נוסף ליד כל כותרת שיש בה "הצבעה" או "שולצה" ויש תחתיה רשימה ממוספרת של קולות חתומים קישור "חשב בשולצה", שפותח את המחשבון עם הפסקה טעונה.
 * אופן החישוב מוסבר ב[[משתמש:Tomer T/חישוב שולצה ברוב מיוחס]].
 * רוב מיוחס: מוסיפים חץ בעוצמת הרוב הנדרש מהמצב הקיים אל כל אפשרות אחרת, ואז מכריעים בשיטת שולצה,
 * לפי [[משתמש:עוזי ו./שולצה]] (עבודת המאסטר של שמואל לוי, אוניברסיטת בר-אילן).
 * מקור: https://github.com/tomertuc/hewiki-schulze (רישיון MIT)
 */
/* global mw, $, BigInt */
( function () {
	'use strict';

	var TOOL_PAGE = 'מיוחד:דף ריק/שולצה';

	/* On vote pages: a "חשב בשולצה" link beside every heading that names a vote. */
	function addSectionLinks( $content ) {
		var page = mw.config.get( 'wgPageName' ).replace( /_/g, ' ' );
		/* A heading holds votes if, in document order, a numbered list with a signed item comes after it
		   and before the next heading. Headings can sit at different depths, so siblings are not enough. */
		var voting = [], current = null;
		$content.find( '.mw-heading, ol' ).each( function () {
			var $el = $( this );
			if ( $el.hasClass( 'mw-heading' ) ) {
				current = this;
			} else if ( current && voting.indexOf( current ) < 0 && $el.children( 'li' ).filter( function () {
				return $( this ).find( 'a[title^="משתמש:"], a[title^="משתמשת:"], a[title^="User:"]' ).length > 0;
			} ).length ) {
				voting.push( current );
			}
		} );
		$( voting ).each( function () {
			var $wrap = $( this ), $h = $wrap.find( 'h1, h2, h3, h4, h5, h6' ).first();
			var id = $h.attr( 'id' );
			if ( !id || !/הצבעה|שולצה/.test( $h.text() ) || $wrap.find( '.schulze-link' ).length ) {
				return;
			}
			var href = mw.util.getUrl( TOOL_PAGE, { vote: page + '#' + id.replace( /_/g, ' ' ) } );
			var $link = $( '<span class="schulze-link mw-editsection">' ).append(
				'<span class="mw-editsection-bracket">[</span>',
				$( '<a>' ).attr( 'href', href ).text( 'חשב בשולצה' ),
				'<span class="mw-editsection-bracket">]</span>'
			);
			var $edit = $wrap.find( '.mw-editsection' ).last();
			if ( $edit.length ) {
				$edit.after( $link );
			} else {
				$wrap.append( $link );
			}
		} );
	}

	/* On any page but the tool page: on the Parliament pages and the disputed articles list,
	   add the links once the content is ready (and again whenever it is redrawn), then stop. */
	if ( mw.config.get( 'wgCanonicalSpecialPageName' ) !== 'Blankpage' ) {
		var ns = mw.config.get( 'wgNamespaceNumber' ), title = mw.config.get( 'wgTitle' );
		if ( mw.config.get( 'wgAction' ) === 'view' && ( ns === 4 || ns === 5 ) && /^(פרלמנט|רשימת ערכים במחלוקת)/.test( title ) ) {
			mw.loader.using( 'mediawiki.util' ).then( function () {
				mw.hook( 'wikipage.content' ).add( addSectionLinks );
			} );
		}
		return;
	}
	/* The tool lives at Special:BlankPage/שולצה or Special:BlankPage/schulze; any other subpage is left alone. */
	var sub = mw.config.get( 'wgPageName' ).split( '/' ).slice( 1 ).join( '/' ).replace( /_/g, ' ' ).toLowerCase();
	if ( sub !== 'שולצה' && sub !== 'schulze' ) {
		return;
	}

	/* The option letters, in order: א is the first option, ב the second, and so on.
	   A vote may use Hebrew or Latin letters, not a mix. */
	var HEB = 'אבגדהוזחטיכלמנסעפצקרשת'.split( '' );
	var LAT = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split( '' );

	var CSS = [
		'.schulze-tool{display:grid;gap:18px;max-width:860px}',
		'.schulze-tool .box{border:1px solid var(--border-color-subtle,#c8ccd1);border-radius:4px;padding:14px;display:grid;gap:10px;min-width:0}',
		'.schulze-tool h2{margin:0;padding:0;border:0;font-size:1.15em}',
		'.schulze-tool p{margin:0}',
		'.schulze-tool textarea{width:100%;box-sizing:border-box;min-height:220px;font-family:monospace;font-size:.88em;line-height:1.5}',
		'.schulze-tool .row{display:flex;flex-wrap:wrap;gap:10px;align-items:center}',
		'.schulze-tool input[type=text]{font-family:monospace;padding:3px 6px}',
		'.schulze-tool .msg{font-size:.9em;color:var(--color-subtle,#54595d)}',
		'.schulze-tool .verdict{display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-size:1.05em}',
		'.schulze-tool .rank{display:inline-block;padding:2px 12px;border-radius:999px;font-weight:bold;background:var(--background-color-progressive-subtle,#eaf3ff);color:var(--color-progressive,#36c)}',
		'.schulze-tool .rank.first{background:var(--background-color-success-subtle,#dff2eb);color:var(--color-success,#177860)}',
		'.schulze-tool .rank small{font-weight:normal}',
		'.schulze-tool .scroll{overflow-x:auto}',
		'.schulze-tool .wikitable{margin:0}',
		'.schulze-tool .wikitable td{text-align:center}',
		'.schulze-tool td.w{background:var(--background-color-success-subtle,#dff2eb);color:var(--color-success,#177860);font-weight:bold}',
		'.schulze-tool tr.bad td{background:var(--background-color-warning-subtle,#fdf2d5)}',
		'.schulze-tool td.r{direction:ltr;text-align:left;font-family:monospace}',
		'.schulze-tool details summary{cursor:pointer;color:var(--color-progressive,#36c);font-weight:bold}'
	].join( '\n' );

	/* esc: any value as safe HTML. lbl: an option as shown to the reader, with a geresh after a Hebrew letter (א'). */
	function esc( s ) {
		return mw.html.escape( String( s ) );
	}
	function lbl( o ) {
		return HEB.indexOf( o ) >= 0 ? o + '\'' : o;
	}

	/* Input: a URL of a wiki page (any Wikipedia), or a local title, with an optional #section.
	   Returns { host, title, anchor } (anchor is '' for the whole page), or null if the text is not a link.
	   A URL may be /wiki/Title or /w/index.php?title=Title. A bare title is accepted only as one line
	   that contains ':' or '#' and no '[[', so that a ranking line such as "אבג" is never taken for a title.
	   Underscores become spaces, as in the page's own anchors. */
	function parseTarget( raw ) {
		var s = raw.trim(), m, host, title, anchor;
		m = s.match( /^https?:\/\/([a-z\-]+\.wikipedia\.org)\/(?:wiki\/([^?#]+)|w\/index\.php\?(?:[^#]*&)?title=([^&#]+))[^#]*(?:#(.+))?$/i );
		if ( m ) {
			host = m[ 1 ].toLowerCase();
			title = decodeURIComponent( ( m[ 2 ] || m[ 3 ] ).replace( /\+/g, ' ' ) );
			anchor = m[ 4 ] ? decodeURIComponent( m[ 4 ] ) : '';
		} else if ( /^\S[^\n]*$/.test( s ) && !/^#/.test( s ) && s.indexOf( '[[' ) < 0 && /:|#/.test( s ) ) {
			host = mw.config.get( 'wgServerName' );
			title = s.split( '#' )[ 0 ];
			anchor = s.split( '#' ).slice( 1 ).join( '#' );
		} else {
			return null;
		}
		return { host: host, title: title.replace( /_/g, ' ' ).trim(), anchor: anchor.replace( /_/g, ' ' ).trim() };
	}

	/* Reads from the API of the given wiki. The wiki the user is on goes through mw.Api;
	   another wiki gets an anonymous cross site request (origin=*), which is enough for reading. */
	function apiGet( host, params ) {
		params.format = 'json';
		params.formatversion = 2;
		if ( host === location.host ) {
			return new mw.Api().get( params );
		}
		params.origin = '*';
		return fetch( 'https://' + host + '/w/api.php?' + $.param( params ) ).then( function ( r ) {
			return r.json();
		} );
	}

	/* The wikitext of the section the link points to, or of the whole page when it has no #section.
	   First action=parse lists the page's sections, and the anchor is matched against each section's anchor
	   or its heading text. Its index is the number rvsection needs. A section that comes from a transcluded page
	   has an index like "T-2", which rvsection cannot read, so the user is told to open that page instead.
	   Then the section's current text is read. Failures are thrown as Errors with a message for the status line. */
	function loadSection( t ) {
		var p = t.anchor ? apiGet( t.host, { action: 'parse', prop: 'sections', redirects: 1, page: t.title } ).then( function ( r ) {
			if ( r.error ) {
				throw new Error( 'הדף "' + t.title + '" לא נמצא.' );
			}
			var s = r.parse.sections.filter( function ( x ) {
				return x.anchor.replace( /_/g, ' ' ) === t.anchor || x.line.replace( /<[^>]+>/g, '' ) === t.anchor;
			} )[ 0 ];
			if ( !s ) {
				throw new Error( 'לא נמצאה בדף פסקה בשם "' + t.anchor + '".' );
			}
			if ( !/^\d+$/.test( s.index ) ) {
				throw new Error( 'הפסקה מגיעה מתבנית מוכללת ולא מהדף עצמו. פתחו את הדף שבו היא כתובה והעתיקו משם את הקישור.' );
			}
			return s.index;
		} ) : $.Deferred().resolve( null ).promise();
		return p.then( function ( section ) {
			var q = { action: 'query', prop: 'revisions', rvprop: 'content', rvslots: 'main', redirects: 1, titles: t.title };
			if ( section ) {
				q.rvsection = section;
			}
			return apiGet( t.host, q );
		} ).then( function ( q ) {
			var page = q.query && q.query.pages && q.query.pages[ 0 ];
			if ( !page || page.missing ) {
				throw new Error( 'הדף "' + t.title + '" לא נמצא.' );
			}
			return page.revisions[ 0 ].slots.main.content;
		} );
	}

	/* The lines that are votes: those that start with # but not #:, ## or #* (replies and sub lists).
	   If no line starts with #, the text is taken as bare rankings, one on each line that is not empty. */
	function voteLines( text ) {
		var lines = text.split( /\r?\n/ );
		var hashed = lines.filter( function ( l ) {
			return /^#(?![:#*])/.test( l );
		} );
		return hashed.length ? hashed : lines.filter( function ( l ) {
			return l.trim();
		} );
	}
	/* The voter is the last user link in the line, since the signature comes last
	   (a user named earlier in the comment is not the voter). A link to a subpage is cut at the '/'.
	   Every name and alias of the user and user talk namespaces counts (משתמש, משתמשת, מש, User, U, שיחת משתמש…). */
	function voterOf( line ) {
		var re = /\[\[\s*:?\s*(?:שיחת[ _]משתמשת?|משתמשת?|שמש|מש|User(?:[ _]talk)?|U)\s*:\s*([^|\]\/#]+)/gi, m, last = '';
		while ( ( m = re.exec( line ) ) ) {
			last = m[ 1 ];
		}
		return last.replace( /&#39;/g, '\'' ).replace( /_/g, ' ' ).trim();
	}
	/* The line without its leading #, bold and italic quotes, and direction marks,
	   which would otherwise sit between the letters of a ranking. */
	function body( line ) {
		return line.replace( /^#/, '' ).replace( /'''?/g, '' ).replace( /&rlm;|&lrm;|\u200f|\u200e/g, '' );
	}
	/* The ranking is read word by word: a word made only of option letters and separators
	   ("אגב.", "ב-א-ג", "ג(דב)") is part of it, and the first other word ends it, so a comment
	   like "א. גם כך" stays א. A ranking glued to the signature ("אבגד[[משתמש:...") keeps its
	   letters, but not one glued to a word in the same script ("גם"). */
	/* Returns the ranking as units in order: "ב(אג)ד" gives [ 'ב', 'אג', 'ד' ]. set is the letters allowed
	   (a whole alphabet when detecting, the vote's options when counting); script is that alphabet,
	   used to tell a ranking glued to a signature from a ranking glued to a word. */
	var TOKSEP = /[\-.,;>׳'’()\/]/;
	function rankChars( line, set ) {
		var script = /[\u05d0-\u05ea]/.test( set[ 0 ] ) ? /[\u05d0-\u05ea]/ : /[A-Za-z]/;
		var tokens = body( line ).trim().split( /\s+/ ), out = [], t, chars, j, ch, got, lastSep, group = null;
		/* got holds units: a letter, or the letters of a tie written in parentheses ("(אב)"). */
		for ( t = 0; t < tokens.length; t++ ) {
			chars = Array.from( tokens[ t ] );
			got = [];
			lastSep = false;
			for ( j = 0; j < chars.length; j++ ) {
				ch = chars[ j ];
				if ( set.indexOf( ch.toUpperCase() ) >= 0 ) {
					if ( group ) {
						group.push( ch.toUpperCase() );
					} else {
						got.push( ch.toUpperCase() );
					}
					lastSep = false;
				} else if ( ch === '(' ) {
					group = [];
					lastSep = true;
				} else if ( ch === ')' ) {
					if ( group && group.length ) {
						got.push( group.join( '' ) );
					}
					group = null;
					lastSep = true;
				} else if ( TOKSEP.test( ch ) ) {
					lastSep = true;
				} else {
					break;
				}
			}
			if ( j === chars.length ) {
				/* The whole word is letters and separators: keep it and read the next word. */
				out = out.concat( got );
				continue;
			}
			/* The word stops at chars[ j ]. Its letters count only if a separator came just before
			   ("א.גם") or the stopping character is of another script ("אבגד[[משתמש"). */
			if ( got.length && ( lastSep || !script.test( chars[ j ] ) ) ) {
				out = out.concat( got );
			}
			break;
		}
		/* A parenthesis left open at the end of the ranking still makes a tie. */
		if ( group && group.length ) {
			out.push( group.join( '' ) );
		}
		return out;
	}
	/* The ranking's letters as one string, ties included ("ב(אג)" gives "באג"); used only to detect the options. */
	function leadRun( line, alphabet ) {
		return rankChars( line, alphabet ).join( '' );
	}
	/* Guesses the options when the options field is empty. Hebrew is tried first, then Latin.
	   Every line's ranking is read with the whole alphabet allowed. Then the alphabet is walked from its first
	   letter: a letter is an option if it appears in at least a fifth of the rankings (and at least once),
	   and the first letter that does not stops the walk. A fifth, and not every ranking, because partial rankings
	   often leave out the last options.
	   So the options must run from א (or A) without a gap: a vote on ב and ג only finds nothing, and if a middle
	   option (ד of א to ו) is ranked by fewer than a fifth, ה and ו are dropped with it. In those cases the
	   user types the options in the field. A letter that only a few lines use, as in a comment that happens to
	   start with "אבגדה", does not add an option.
	   If an alphabet gives fewer than two options, the next one is tried; null if neither gives two. */
	function detectOptions( lines ) {
		var alphas = [ HEB, LAT ], a, runs, opts, i, ch, n;
		for ( a = 0; a < alphas.length; a++ ) {
			runs = lines.map( function ( l ) {
				return leadRun( l, alphas[ a ] );
			} ).filter( Boolean );
			if ( !runs.length ) {
				continue;
			}
			opts = [];
			for ( i = 0; i < alphas[ a ].length; i++ ) {
				ch = alphas[ a ][ i ];
				n = runs.filter( function ( r ) {
					return r.indexOf( ch ) >= 0;
				} ).length;
				if ( n >= Math.max( 1, runs.length * 0.2 ) ) {
					opts.push( ch );
				} else {
					break;
				}
			}
			if ( opts.length >= 2 ) {
				return opts;
			}
		}
		return null;
	}
	/* The ballot in the vote's options: letters that are not options are ignored, a letter written twice
	   counts only where it first appears ("אבא" is א then ב), and units left empty are dropped. */
	function ranking( line, opts ) {
		var seen = [];
		return rankChars( line, opts ).map( function ( u ) {
			return Array.from( u ).filter( function ( c ) {
				if ( seen.indexOf( c ) >= 0 ) {
					return false;
				}
				seen.push( c );
				return true;
			} ).join( '' );
		} ).filter( Boolean );
	}
	/* A ballot is a list of units; the letters of one unit are tied.
	   posOf: the place of option o in ballot b. An option the voter did not rank is placed after all
	   the ranked ones (Infinity), and the options of one unit share a place.
	   fmt: a ballot as text, the tied letters joined by '=' ("א=ב-ג"). */
	function posOf( b, o ) {
		for ( var i = 0; i < b.length; i++ ) {
			if ( b[ i ].indexOf( o ) >= 0 ) {
				return i;
			}
		}
		return Infinity;
	}
	function fmt( b, sep ) {
		return b.map( function ( u ) {
			return Array.from( u ).join( '=' );
		} ).join( sep );
	}

	/* d[i][j]: voters who ranked i above j (an unranked option counts as last; two unranked ones are equal).
	   p[i][j]: the strength of the strongest path from i to j. A link i→j exists when i beats j head to head
	   (d[i][j] > d[j][i]), and its strength is d[i][j], the votes for the winner. A path is as strong as
	   its weakest link. Computed Floyd–Warshall style: for every option k, a path through k is as strong
	   as the weaker of its two halves, and it replaces the current one if stronger.
	   groups: the tiers, best first, as indexes into opts. */
	function schulze( opts, ballots ) {
		var n = opts.length, d = [], p = [], i, j, k, rest, top, groups = [];
		/* d starts as an n by n table of zeros. */
		for ( i = 0; i < n; i++ ) {
			d.push( [] );
			for ( j = 0; j < n; j++ ) {
				d[ i ].push( 0 );
			}
		}
		/* Each ballot adds 1 to d[i][j] for every pair it puts i above j. pos[i] is option i's place
		   in this ballot (0 is first); a tie, or two options the voter left out, have equal places
		   and add nothing to either side. */
		ballots.forEach( function ( b ) {
			var pos = opts.map( function ( o ) {
				return posOf( b, o );
			} );
			for ( i = 0; i < n; i++ ) {
				for ( j = 0; j < n; j++ ) {
					if ( i !== j && pos[ i ] < pos[ j ] ) {
						d[ i ][ j ]++;
					}
				}
			}
		} );
		/* The direct links. i→j exists only if i won the pair, and its strength is the votes for i.
		   A lost or tied pair has no link and gets 0; a real link has at least one vote,
		   so 0 also means "no path". */
		for ( i = 0; i < n; i++ ) {
			p.push( [] );
			for ( j = 0; j < n; j++ ) {
				p[ i ].push( i !== j && d[ i ][ j ] > d[ j ][ i ] ? d[ i ][ j ] : 0 );
			}
		}
		/* The strongest paths. After round k, p[i][j] is the strongest path from i to j whose stops
		   are among options 0 to k. A path from i to j through k is limited by its weaker half (min),
		   and the stronger of it and the path found so far is kept (max). The skipped cases (i or j
		   equal to k, or j equal to i) would change nothing but the diagonal, which stays 0 and is never read. */
		for ( k = 0; k < n; k++ ) {
			for ( i = 0; i < n; i++ ) {
				if ( i === k ) {
					continue;
				}
				for ( j = 0; j < n; j++ ) {
					if ( j !== i && j !== k ) {
						p[ i ][ j ] = Math.max( p[ i ][ j ], Math.min( p[ i ][ k ], p[ k ][ j ] ) );
					}
				}
			}
		}
		/* Tiers: the Schulze winners are the options no other option beats by strongest paths;
		   each next tier is the same among the options that remain. */
		rest = opts.map( function ( _, a ) {
			return a;
		} );
		while ( rest.length ) {
			top = rest.filter( function ( a ) {
				/* b beats a if its strongest path to a is stronger than a's path back. Equal paths are
				   no defeat, so when neither of two options beats the other, both can be winners (a tie). */
				return rest.every( function ( b ) {
					return a === b || p[ a ][ b ] >= p[ b ][ a ];
				} );
			} );
			groups.push( top );
			rest = rest.filter( function ( a ) {
				return top.indexOf( a ) < 0;
			} );
		}
		return { d: d, p: p, groups: groups };
	}

	/* The supermajority calculation, used when a status quo letter is given: the arrow method of
	   [[משתמש:עוזי ו./שולצה]]. It is Schulze with two changes:
	   1. The strength of a link i→j is a share and not a number of votes: d[i][j] out of the voters who ranked
	      the two apart. This is what makes it comparable with the required majority.
	   2. The status quo s gets an artificial link of strength q (the required majority) to every other option,
	      unless its real link there is stronger.
	   An option therefore defeats the status quo only through a chain whose every link is at least q.

	   A strength is an exact fraction { n, d, real }: n out of d; real is 0 only for the artificial link. */
	var NONE = { n: 0, d: 1, real: 0 };
	/* Positive if a is stronger than b, 0 if equal. Cross multiplication of whole numbers, so nothing is
	   rounded. At an equal share a real link is stronger than the artificial one: the deletion policy asks for
	   "55% ומעלה", so a real chain of exactly 55% is enough. */
	function compare( a, b ) {
		var x = BigInt( a.n ) * BigInt( b.d ), y = BigInt( b.n ) * BigInt( a.d );
		return x > y ? 1 : x < y ? -1 : a.real - b.real;
	}
	/* The percentage exactly as typed, as a fraction ("55.5" is 555 out of 1000). Null if it is not a number from 50 to 100. */
	function parsePct( str ) {
		var m = str.match( /^(\d{1,3})(?:\.(\d{1,12}))?$/ ), frac, n, d;
		if ( !m ) {
			return null;
		}
		frac = m[ 2 ] || '';
		n = Number( m[ 1 ] + frac );
		d = 100 * Math.pow( 10, frac.length );
		return 2 * n >= d && n <= d ? { n: n, d: d, real: 0 } : null;
	}
	/* d is the table that schulze() counted, s the index of the status quo.
	   edge[i][j]: the direct link. p[i][j]: the strongest path, as in schulze(). groups: the tiers, as there. */
	function arrowSchulze( opts, d, s, q ) {
		var n = opts.length, edge = [], p = [], groups = [], i, j, k, tot, w, half, rest, top;
		for ( i = 0; i < n; i++ ) {
			edge.push( [] );
			p.push( [] );
			for ( j = 0; j < n; j++ ) {
				/* A real link exists only if i won the pair, that is, got more than half. */
				tot = d[ i ][ j ] + d[ j ][ i ];
				w = i !== j && 2 * d[ i ][ j ] > tot ? { n: d[ i ][ j ], d: tot, real: 1 } : NONE;
				/* The artificial link, where the real one is weaker. */
				if ( i === s && j !== s && compare( q, w ) > 0 ) {
					w = q;
				}
				edge[ i ].push( w );
				p[ i ].push( w );
			}
		}
		/* The strongest paths: a path through k is as strong as its weaker half, and is kept if it is stronger
		   than the path found so far. */
		for ( k = 0; k < n; k++ ) {
			for ( i = 0; i < n; i++ ) {
				for ( j = 0; j < n; j++ ) {
					if ( i !== k && j !== k && i !== j ) {
						half = compare( p[ i ][ k ], p[ k ][ j ] ) <= 0 ? p[ i ][ k ] : p[ k ][ j ];
						if ( compare( half, p[ i ][ j ] ) > 0 ) {
							p[ i ][ j ] = half;
						}
					}
				}
			}
		}
		function beats( a, b ) {
			return compare( p[ a ][ b ], p[ b ][ a ] ) > 0;
		}
		/* A strongest path from i to j, for display: the shortest one whose every link is at least p[i][j]
		   (a breadth-first search). An array of indexes, or null if there is no path. */
		function path( i, j ) {
			var prev = {}, queue = [ i ], out = [ j ], u, v;
			if ( !p[ i ][ j ].n ) {
				return null;
			}
			prev[ i ] = -1;
			while ( queue.length && prev[ j ] === undefined ) {
				u = queue.shift();
				for ( v = 0; v < n; v++ ) {
					if ( prev[ v ] === undefined && edge[ u ][ v ].n && compare( edge[ u ][ v ], p[ i ][ j ] ) >= 0 ) {
						prev[ v ] = u;
						queue.push( v );
					}
				}
			}
			while ( out[ 0 ] !== i ) {
				out.unshift( prev[ out[ 0 ] ] );
			}
			return out;
		}
		rest = opts.map( function ( _, a ) {
			return a;
		} );
		while ( rest.length ) {
			top = rest.filter( function ( a ) {
				return !rest.some( function ( b ) {
					return beats( b, a );
				} );
			} );
			groups.push( top );
			rest = rest.filter( function ( a ) {
				return top.indexOf( a ) < 0;
			} );
		}
		return { edge: edge, p: p, path: path, beats: beats, groups: groups };
	}
	var CHAINS_CAPTION = 'השרשרת החזקה ביותר מהאפשרות שבראש השורה אל האפשרות שבראש העמודה (* הרוב המיוחס)';
	var PAIRS_CAPTION = 'כמה מצביעים העדיפו את האפשרות שבראש השורה על זו שבראש העמודה';
	function pct( w ) {
		return ( w.n / w.d * 100 ).toFixed( 1 ) + '%' + ( w.real ? '' : '*' );
	}
	/* The table of the strongest chains, from the row's option to the column's; '*' marks the artificial link. */
	function chainsTable( opts, a ) {
		return '<table class="wikitable"><caption>' + CHAINS_CAPTION + '</caption><tr><th></th>' +
			opts.map( function ( o ) {
				return '<th>אל ' + esc( lbl( o ) ) + '</th>';
			} ).join( '' ) + '</tr>' +
			opts.map( function ( o, i ) {
				return '<tr><th>מ-' + esc( lbl( o ) ) + '</th>' + opts.map( function ( _, j ) {
					var pts = i === j ? null : a.path( i, j );
					if ( !pts ) {
						return '<td>–</td>';
					}
					return '<td' + ( a.beats( i, j ) ? ' class="w"' : '' ) + '><b>' + pct( a.p[ i ][ j ] ) + '</b><br>' + pts.map( function ( x, k ) {
						return ( k ? '←' : '' ) + esc( lbl( opts[ x ] ) ) + ( k ? ' <small>(' + pct( a.edge[ pts[ k - 1 ] ][ x ] ) + ')</small>' : '' );
					} ).join( ' ' ) + '</td>';
				} ).join( '' ) + '</tr>';
			} ).join( '' ) + '</table>';
	}

	/* The result as wikitext, for pasting on the vote page: the ranking, then the same tables as on the screen.
	   A winning cell is bold. arrow is null without a supermajority. */
	function resultWikitext( opts, groups, d, count, bad, arrow, s, maj ) {
		function table( caption, col, row, cell ) {
			return '{| class="wikitable" style="text-align:center"\n|+ ' + caption + '\n!\n' +
				opts.map( function ( o ) {
					return '! ' + col + lbl( o ) + '\n';
				} ).join( '' ) +
				opts.map( function ( o, i ) {
					return '|-\n! ' + row + lbl( o ) + '\n' + opts.map( function ( _, j ) {
						return '| ' + ( i === j ? '–' : cell( i, j ) ) + '\n';
					} ).join( '' );
				} ).join( '' ) + '|}';
		}
		function bold( text, win ) {
			return win ? '<b>' + text + '</b>' : text;
		}
		return '<b>התוצאה בשיטת שולצה' + ( arrow ? ' עם רוב מיוחס של ' + maj + '% מול אפשרות ' + lbl( opts[ s ] ) : '' ) + ':</b> ' +
			groups.map( function ( g ) {
				return g.map( function ( i ) {
					return lbl( opts[ i ] );
				} ).join( ' = ' );
			} ).join( ' > ' ) + ' (' + count + ' דירוגים' + ( bad ? ', ועוד ' + bad + ' שורות שלא זוהו כדירוג' : '' ) + ').\n' +
			( arrow ? table( CHAINS_CAPTION, 'אל ', 'מ-', function ( i, j ) {
				var pts = arrow.path( i, j );
				return pts ? bold( pct( arrow.p[ i ][ j ] ), arrow.beats( i, j ) ) + '<br>' + pts.map( function ( x ) {
					return lbl( opts[ x ] );
				} ).join( ' ← ' ) : '–';
			} ) + '\n' : '' ) +
			table( PAIRS_CAPTION, 'על פני ', 'העדיפו ', function ( i, j ) {
				return bold( String( d[ i ][ j ] ), d[ i ][ j ] > d[ j ][ i ] );
			} ) + '\n';
	}

	/* Counts the text and fills the result box. The options are the letters typed in the field (two or more),
	   or else the detected ones. Lines with no ranking are listed and marked, and not counted.
	   With a status quo letter the tiers come from arrowSchulze(), and its table of chains is shown.
	   Without a letter, it is plain Schulze. */
	function render( $root, text ) {
		var $ = function ( sel ) {
			return $root.find( sel );
		};
		var lines = voteLines( text );
		var typed = $( '#schulze-opts' ).val().replace( /[\s,\-]/g, '' ).toUpperCase().split( '' ).filter( Boolean );
		var opts = typed.length >= 2 ? typed : detectOptions( lines );
		function clearResult() {
			$( '#schulze-verdict, #schulze-chains, #schulze-pairs, #schulze-ballots' ).empty();
			$( '#schulze-copy-row, #schulze-ballots-box' ).hide();
			$( '#schulze-ballots-sum' ).text( 'הדירוגים שזוהו' );
		}
		$( '#schulze-result' ).show();
		$( '#schulze-copied' ).text( '' );
		if ( !opts ) {
			clearResult();
			$( '#schulze-summary' ).text( 'לא זוהו דירוגים. ודאו שכל קול מתחיל ב-# ובאותיות האפשרויות, או כתבו את האפשרויות בשדה (למשל אבגד).' );
			$( '#schulze-opts-hint' ).text( '' );
			return;
		}
		$( '#schulze-opts-hint' ).text( typed.length >= 2 ? '' : 'זוהו אוטומטית: ' + opts.join( '' ) );
		var rows = lines.map( function ( l ) {
			return { voter: voterOf( l ), rank: ranking( l, opts ), line: l };
		} );
		var ballots = rows.filter( function ( r ) {
			return r.rank.length;
		} ).map( function ( r ) {
			return r.rank;
		} );
		var bad = rows.filter( function ( r ) {
			return !r.rank.length;
		} );
		var full = schulze( opts, ballots ), d = full.d;
		var sqCh = $( '#schulze-sq' ).val().trim().toUpperCase();
		var majRaw = $( '#schulze-maj' ).val().trim().replace( /%$/, '' ).trim(), q = parsePct( majRaw );
		var groups = full.groups, s = sqCh ? opts.indexOf( sqCh ) : -1, arrow;
		$( '#schulze-chains' ).empty();

		if ( sqCh ) {
			if ( s < 0 || !q ) {
				/* A wrong letter or threshold gives no result, rather than a result under other rules. */
				clearResult();
				$( '#schulze-summary' ).text( s < 0 ?
					'האות של המצב הקיים "' + sqCh + '" אינה בין האפשרויות. תקנו אותה, או מחקו אותה כדי לחשב בלי רוב מיוחס.' :
					'הרוב המיוחס צריך להיות מספר בין 50 ל-100 (למשל 55 או 55.5).' );
				return;
			}
			arrow = arrowSchulze( opts, d, s, q );
			groups = arrow.groups;
			$( '#schulze-chains' ).html( chainsTable( opts, arrow ) );
		}

		/* The verdict line: the tiers in order, ties joined by '='. */
		$( '#schulze-verdict' ).html( groups.map( function ( g, k ) {
			return '<span class="rank' + ( k === 0 ? ' first' : '' ) + '">' + ( k + 1 ) + '. ' +
				g.map( function ( i ) {
					return esc( lbl( opts[ i ] ) );
				} ).join( ' = ' ) +
				( g.length > 1 ? ' <small>תיקו</small>' : '' ) + '</span>';
		} ).join( '<span class="msg">›</span>' ) );

		var top = groups[ 0 ];
		$( '#schulze-summary' ).text( ballots.length + ' דירוגים.' + ( top.length === 1 ?
			' אפשרות ' + lbl( opts[ top[ 0 ] ] ) + ' נבחרה בשיטת שולצה' + ( s >= 0 ? ' עם רוב מיוחס של ' + majRaw + '% מול המצב הקיים.' : '.' ) :
			' אין מנצחת יחידה: תיקו בין ' + top.map( function ( i ) {
				return lbl( opts[ i ] );
			} ).join( ' ו' ) + '.' ) +
			( bad.length ? ' ' + bad.length + ' שורות לא זוהו כדירוג (מסומנות ברשימה).' : '' ) );

		/* The head to head table; a win is shaded. */
		var t = '<table class="wikitable"><caption>' + PAIRS_CAPTION + '</caption><tr><th></th>' +
			opts.map( function ( o ) {
				return '<th>על פני ' + esc( lbl( o ) ) + '</th>';
			} ).join( '' ) + '</tr>';
		opts.forEach( function ( o, i ) {
			t += '<tr><th>העדיפו ' + esc( lbl( o ) ) + '</th>' + opts.map( function ( _, j ) {
				return i === j ? '<td>–</td>' : '<td' + ( d[ i ][ j ] > d[ j ][ i ] ? ' class="w"' : '' ) + '>' + d[ i ][ j ] + '</td>';
			} ).join( '' ) + '</tr>';
		} );
		$( '#schulze-pairs' ).html( t + '</table>' );

		$( '#schulze-copy' ).data( 'wikitext', resultWikitext( opts, groups, d, ballots.length, bad.length, arrow, s, majRaw ) );
		$( '#schulze-copy-row, #schulze-ballots-box' ).show();

		/* The voters' list. */
		$( '#schulze-ballots-sum' ).text( 'הדירוגים שזוהו (' + ballots.length + ( bad.length ? ', ועוד ' + bad.length + ' שלא זוהו' : '' ) + ')' );
		$( '#schulze-ballots' ).html( '<tr><th>מצביע</th><th>דירוג</th></tr>' + rows.map( function ( r ) {
			return '<tr' + ( r.rank.length ? '' : ' class="bad"' ) + '><td>' + esc( r.voter || '(ללא חתימה)' ) + '</td><td class="r">' +
				( r.rank.length ? esc( fmt( r.rank, ' > ' ) ) : 'לא זוהה: ' + esc( r.line.slice( 0, 60 ) ) ) + '</td></tr>';
		} ).join( '' ) );
	}

	/* The link only fills the box: the box always holds what is counted, and can be corrected by hand. */
	function load( $root ) {
		var raw = $root.find( '#schulze-url' ).val().trim();
		var $load = $root.find( '#schulze-load' );
		var target = raw ? parseTarget( raw ) : null;
		if ( !target ) {
			$load.text( raw ? 'הקישור אינו קישור לדף בוויקיפדיה.' : 'הדביקו קישור לפסקת ההצבעה.' );
			return;
		}
		$load.text( 'טוען…' );
		loadSection( target ).then( function ( text ) {
			$load.text( 'נטען: ' + target.title + ( target.anchor ? ' › ' + target.anchor : ' (כל הדף)' ) + '.' );
			$root.find( '#schulze-src' ).val( text );
			render( $root, text );
		}, function ( e ) {
			$load.text( 'הטעינה נכשלה: ' + ( ( e && e.message ) || e ) );
		} );
	}

	function run( $root ) {
		var raw = $root.find( '#schulze-src' ).val();
		/* A link pasted into the box out of habit moves to the link field and is loaded from there. */
		if ( !/\n/.test( raw.trim() ) && parseTarget( raw ) ) {
			$root.find( '#schulze-url' ).val( raw.trim() );
			$root.find( '#schulze-src' ).val( '' );
			load( $root );
			return;
		}
		render( $root, raw );
	}

	/* Copies the result. Where the clipboard interface is missing or refused, through a temporary text box. */
	function copyResult( $root ) {
		var text = $root.find( '#schulze-copy' ).data( 'wikitext' );
		function done( ok ) {
			$root.find( '#schulze-copied' ).text( ok ? 'הועתק.' : 'ההעתקה נכשלה.' );
		}
		function fallback() {
			var $t = $( '<textarea>' ).css( { position: 'fixed', top: 0, opacity: 0 } ).val( text ).appendTo( document.body ), ok = false;
			$t[ 0 ].select();
			try {
				ok = document.execCommand( 'copy' );
			} catch ( e ) {}
			$t.remove();
			done( ok );
		}
		if ( navigator.clipboard && navigator.clipboard.writeText ) {
			navigator.clipboard.writeText( text ).then( function () {
				done( true );
			}, fallback );
		} else {
			fallback();
		}
	}

	/* Builds the tool page: the input box and the result box, which is hidden until something is counted.
	   URL parameters: vote (a link or page#section, put in the box and loaded at once), sq (the status
	   quo letter) and maj (the threshold, 55 if absent). The section links on vote pages use vote. */
	function build() {
		var title = 'מחשבון שולצה להצבעות';
		document.title = title + ' – ' + mw.config.get( 'wgSiteName' );
		$( '#firstHeading' ).text( title );
		mw.util.addCSS( CSS );
		var $root = $( '<div class="schulze-tool" dir="rtl" lang="he">' ).html(
			'<div class="box">' +
				'<h2>פסקת ההצבעה <small>(<a href="' + mw.util.getUrl( 'משתמש:Tomer T/חישוב שולצה ברוב מיוחס' ) + '">הסבר</a>)</small></h2>' +
				'<div class="row">' +
					'<label for="schulze-url">קישור לפסקה:</label><input id="schulze-url" type="text" dir="ltr" style="flex:1;min-width:16em" placeholder="ויקיפדיה:פרלמנט#הצבעה">' +
					'<button id="schulze-fetch" type="button" class="cdx-button">טען</button>' +
					'<span id="schulze-load" class="msg" role="status"></span>' +
				'</div>' +
				'<textarea id="schulze-src" spellcheck="false" aria-label="קוד המקור של פסקת ההצבעה" placeholder="או קוד המקור של הפסקה"></textarea>' +
				'<div class="row">' +
					'<button id="schulze-go" type="button" class="cdx-button cdx-button--action-progressive cdx-button--weight-primary">חשב</button>' +
					'<label for="schulze-opts">אפשרויות:</label><input id="schulze-opts" type="text" size="8" placeholder="זיהוי אוטומטי">' +
					'<span id="schulze-opts-hint" class="msg"></span>' +
				'</div>' +
				'<div class="row">' +
					'<label for="schulze-sq">לצורך הצבעות עם רוב מיוחס, האות המייצגת את המצב הקיים:</label><input id="schulze-sq" type="text" size="3" placeholder="ללא">' +
					'<label for="schulze-maj">רוב מיוחס (%):</label><input id="schulze-maj" type="text" size="3" value="55">' +
				'</div>' +
			'</div>' +
			'<div class="box" id="schulze-result" aria-live="polite" style="display:none">' +
				'<h2>התוצאה</h2>' +
				'<div id="schulze-verdict" class="verdict"></div>' +
				'<p id="schulze-summary" class="msg"></p>' +
				'<div id="schulze-chains" class="scroll"></div>' +
				'<div id="schulze-pairs" class="scroll"></div>' +
				'<div class="row" id="schulze-copy-row"><button id="schulze-copy" type="button" class="cdx-button">העתק כקוד ויקי</button><span id="schulze-copied" class="msg" role="status"></span></div>' +
				'<details id="schulze-ballots-box"><summary id="schulze-ballots-sum">הדירוגים שזוהו</summary><div class="scroll"><table class="wikitable" id="schulze-ballots"></table></div></details>' +
			'</div>'
		);
		var vote = mw.util.getParamValue( 'vote' );
		$root.find( '#schulze-src' ).val( vote || '' );
		$root.find( '#schulze-sq' ).val( mw.util.getParamValue( 'sq' ) || '' );
		$root.find( '#schulze-maj' ).val( mw.util.getParamValue( 'maj' ) || '55' );
		$root.find( '#schulze-go' ).on( 'click', function () {
			run( $root );
		} );
		$root.find( '#schulze-copy' ).on( 'click', function () {
			copyResult( $root );
		} );
		$root.find( '#schulze-fetch' ).on( 'click', function () {
			load( $root );
		} );
		$root.find( '#schulze-url' ).on( 'keydown', function ( e ) {
			if ( e.key === 'Enter' ) {
				load( $root );
			}
		} );
		$( '#mw-content-text' ).empty().append( $root );
		if ( vote ) {
			run( $root );
		}
	}

	/* codex-styles gives the buttons the look of the site's own; a wiki without it gets plain buttons. */
	mw.loader.using( [ 'mediawiki.api', 'mediawiki.util', 'codex-styles' ] ).then( function () {
		$( build );
	}, function () {
		mw.loader.using( [ 'mediawiki.api', 'mediawiki.util' ] ).then( function () {
			$( build );
		} );
	} );
}() );
