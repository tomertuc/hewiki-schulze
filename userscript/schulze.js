/**
 * מחשבון שולצה להצבעות בוויקיפדיה, עם בדיקת רוב מיוחס מול המצב הקיים.
 * רץ בדף [[מיוחד:דף ריק/שולצה]] (או [[Special:BlankPage/schulze]]). בדפי הפרלמנט וברשימת הערכים במחלוקת
 * נוסף ליד כל כותרת שיש בה "הצבעה" או "שולצה" ויש תחתיה רשימה ממוספרת של קולות חתומים קישור "חשב בשולצה", שפותח את המחשבון עם הפסקה טעונה.
 * אופן החישוב מוסבר ב[[משתמש:Tomer T/חישוב שולצה ברוב מיוחס]].
 * רוב מיוחס: אפשרות שאינה גוברת על המצב הקיים בהשוואה ישירה ברוב הנדרש נשמטת,
 * ובין האפשרויות שנותרו, ובהן המצב הקיים, מכריעים בשיטת שולצה (כמו בסעיף A.5 בחוקת דביאן).
 * מקור: https://github.com/tomertuc/hewiki-schulze (רישיון MIT)
 */
/* global mw, $ */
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

	if ( mw.config.get( 'wgCanonicalSpecialPageName' ) !== 'Blankpage' ) {
		var ns = mw.config.get( 'wgNamespaceNumber' ), title = mw.config.get( 'wgTitle' );
		if ( mw.config.get( 'wgAction' ) === 'view' && ( ns === 4 || ns === 5 ) && /^(פרלמנט|רשימת ערכים במחלוקת)/.test( title ) ) {
			mw.loader.using( 'mediawiki.util' ).then( function () {
				mw.hook( 'wikipage.content' ).add( addSectionLinks );
			} );
		}
		return;
	}
	var sub = mw.config.get( 'wgPageName' ).split( '/' ).slice( 1 ).join( '/' ).replace( /_/g, ' ' ).toLowerCase();
	if ( sub !== 'שולצה' && sub !== 'schulze' ) {
		return;
	}

	var HEB = 'אבגדהוזחטיכלמנסעפצקרשת'.split( '' );
	var LAT = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split( '' );

	var EXAMPLE = [
		'====הצבעה (שולצה א\'-ג\')====',
		'# אבג [[משתמש:דוגמה 1|דוגמה 1]] 10:00, 1 בינואר 2026 (IST)',
		'# אבג. [[משתמש:דוגמה 2|דוגמה 2]] 10:05, 1 בינואר 2026 (IST)',
		'# באג [[משתמש:דוגמה 3|דוגמה 3]] 10:10, 1 בינואר 2026 (IST)',
		'# בגא. מעדיף את הנוסח המצומצם. [[משתמש:דוגמה 4|דוגמה 4]] 10:15, 1 בינואר 2026 (IST)',
		'#: למה לא לאחד את א\' וב\'? [[משתמש:דוגמה 5|דוגמה 5]] 10:20, 1 בינואר 2026 (IST)',
		'# ג-א-ב [[משתמש:דוגמה 6|דוגמה 6]] 10:25, 1 בינואר 2026 (IST)',
		'# \'\'\'גבא\'\'\' [[משתמש:דוגמה 7|דוגמה 7]] 10:30, 1 בינואר 2026 (IST)',
		'# א [[משתמש:דוגמה 8|דוגמה 8]] 10:35, 1 בינואר 2026 (IST)',
		'# בא [[משתמש:דוגמה 9|דוגמה 9]] 10:40, 1 בינואר 2026 (IST)',
		'# אגב [[משתמש:דוגמה 10|דוגמה 10]] 10:45, 1 בינואר 2026 (IST)'
	].join( '\n' );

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
		'.schulze-tool pre{direction:ltr;text-align:left;max-height:320px;overflow:auto;margin:0}',
		'.schulze-tool details summary{cursor:pointer;color:var(--color-progressive,#36c);font-weight:bold}'
	].join( '\n' );

	function esc( s ) {
		return mw.html.escape( String( s ) );
	}
	function lbl( o ) {
		return HEB.indexOf( o ) >= 0 ? o + '\'' : o;
	}

	/* Input: a URL of a wiki page (any Wikipedia), or a local title, with an optional #section. */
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

	function voteLines( text ) {
		var lines = text.split( /\r?\n/ );
		var hashed = lines.filter( function ( l ) {
			return /^#(?![:#*])/.test( l );
		} );
		return hashed.length ? hashed : lines.filter( function ( l ) {
			return l.trim();
		} );
	}
	function voterOf( line ) {
		var re = /\[\[(?:משתמש|משתמשת|מש|User):([^|\]\/]+)/gi, m, last = '';
		while ( ( m = re.exec( line ) ) ) {
			last = m[ 1 ];
		}
		return last.replace( /&#39;/g, '\'' ).replace( /_/g, ' ' ).trim();
	}
	function body( line ) {
		return line.replace( /^#/, '' ).replace( /'''?/g, '' ).replace( /&rlm;|&lrm;|\u200f|\u200e/g, '' );
	}
	/* The ranking is read word by word: a word made only of option letters and separators
	   ("אגב.", "ב-א-ג", "ג(דב)") is part of it, and the first other word ends it, so a comment
	   like "א. גם כך" stays א. A ranking glued to the signature ("אבגד[[משתמש:...") keeps its
	   letters, but not one glued to a word in the same script ("גם"). */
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
				out = out.concat( got );
				continue;
			}
			if ( got.length && ( lastSep || !script.test( chars[ j ] ) ) ) {
				out = out.concat( got );
			}
			break;
		}
		if ( group && group.length ) {
			out.push( group.join( '' ) );
		}
		return out;
	}
	function leadRun( line, alphabet ) {
		return rankChars( line, alphabet ).join( '' );
	}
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
	/* A ballot is a list of units; the letters of one unit are tied. */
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

	/* d[i][j]: voters who ranked i above j (an unranked option counts as last). p: strongest paths. */
	function schulze( opts, ballots ) {
		var n = opts.length, d = [], p = [], i, j, k, wins, order, groups = [];
		for ( i = 0; i < n; i++ ) {
			d.push( [] );
			for ( j = 0; j < n; j++ ) {
				d[ i ].push( 0 );
			}
		}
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
		for ( i = 0; i < n; i++ ) {
			p.push( [] );
			for ( j = 0; j < n; j++ ) {
				p[ i ].push( i !== j && d[ i ][ j ] > d[ j ][ i ] ? d[ i ][ j ] : 0 );
			}
		}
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
		wins = opts.map( function ( _, a ) {
			return opts.filter( function ( __, b ) {
				return a !== b && p[ a ][ b ] > p[ b ][ a ];
			} ).length;
		} );
		order = opts.map( function ( _, a ) {
			return a;
		} ).sort( function ( a, b ) {
			return wins[ b ] - wins[ a ] || a - b;
		} );
		order.forEach( function ( a ) {
			var g = groups[ groups.length - 1 ];
			if ( g && wins[ g[ 0 ] ] === wins[ a ] && p[ a ][ g[ 0 ] ] === p[ g[ 0 ] ][ a ] ) {
				g.push( a );
			} else {
				groups.push( [ a ] );
			}
		} );
		return { d: d, p: p, groups: groups };
	}

	function render( $root, text ) {
		var $ = function ( sel ) {
			return $root.find( sel );
		};
		var lines = voteLines( text );
		var typed = $( '#schulze-opts' ).val().replace( /[\s,\-]/g, '' ).toUpperCase().split( '' ).filter( Boolean );
		var opts = typed.length >= 2 ? typed : detectOptions( lines );
		if ( !opts ) {
			$( '#schulze-verdict, #schulze-quals, #schulze-pairs, #schulze-ballots' ).empty();
			$( '#schulze-calc' ).text( '' );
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
		var majPct = parseFloat( $( '#schulze-maj' ).val() );
		var groups = full.groups, dropped = [], sqNote = '', supermajority = false;
		$( '#schulze-quals' ).empty();

		if ( sqCh ) {
			var s = opts.indexOf( sqCh );
			if ( s < 0 ) {
				sqNote = ' האות של המצב הקיים "' + sqCh + '" אינה בין האפשרויות, ולכן חושב בלי רוב מיוחס.';
			} else if ( !( majPct > 0 && majPct < 100 ) ) {
				sqNote = ' הרוב המיוחס צריך להיות מספר בין 0 ל-100, ולכן חושב בלי רוב מיוחס.';
			} else {
				supermajority = true;
				var keep = [], qrows = [];
				opts.forEach( function ( o, i ) {
					if ( i === s ) {
						keep.push( i );
						return;
					}
					var tot = d[ i ][ s ] + d[ s ][ i ], share = tot ? d[ i ][ s ] / tot * 100 : 0;
					var ok = tot > 0 && share >= majPct;
					( ok ? keep : dropped ).push( i );
					qrows.push( '<tr><th>' + esc( lbl( o ) ) + '</th><td>' + d[ i ][ s ] + '</td><td>' + d[ s ][ i ] + '</td><td' + ( ok ? ' class="w"' : '' ) + '>' + share.toFixed( 1 ) + '%</td><td>' + ( ok ? 'יכולה לנצח' : 'לא יכולה לנצח' ) + '</td></tr>' );
				} );
				$( '#schulze-quals' ).html( '<table class="wikitable"><caption>השוואה ישירה מול המצב הקיים (' + esc( lbl( sqCh ) ) + '), נדרשים ' + majPct + '% לפחות; מי שלא דירג אף אחת מהשתיים אינו נספר</caption><tr><th>אפשרות</th><th>העדיפו אותה</th><th>העדיפו את ' + esc( lbl( sqCh ) ) + '</th><th>אחוז</th><th></th></tr>' + qrows.join( '' ) + '</table>' );
				var keptOpts = keep.map( function ( i ) {
					return opts[ i ];
				} );
				/* Positions only matter relative to each other, so the ballots need no filtering. */
				var sub = schulze( keptOpts, ballots );
				groups = sub.groups.map( function ( g ) {
					return g.map( function ( k ) {
						return keep[ k ];
					} );
				} );
				if ( dropped.length ) {
					groups.push( dropped );
				}
			}
		}

		$( '#schulze-verdict' ).html( groups.map( function ( g, k ) {
			var isDrop = dropped.length && k === groups.length - 1;
			return '<span class="rank' + ( k === 0 ? ' first' : '' ) + '">' + ( isDrop ? 'לא יכולות לנצח: ' : ( k + 1 ) + '. ' ) +
				g.map( function ( i ) {
					return esc( lbl( opts[ i ] ) );
				} ).join( isDrop ? ', ' : ' = ' ) +
				( g.length > 1 && !isDrop ? ' <small>תיקו</small>' : '' ) + '</span>';
		} ).join( '<span class="msg">›</span>' ) );

		var top = groups[ 0 ];
		$( '#schulze-summary' ).text( ballots.length + ' דירוגים.' + ( top.length === 1 ?
			' אפשרות ' + lbl( opts[ top[ 0 ] ] ) + ' נבחרה בשיטת שולצה' + ( supermajority ? ' עם רוב מיוחס של ' + majPct + '% מול המצב הקיים.' : '.' ) :
			' אין מנצחת יחידה: תיקו בין ' + top.map( function ( i ) {
				return lbl( opts[ i ] );
			} ).join( ' ו' ) + '.' ) + sqNote +
			( bad.length ? ' ' + bad.length + ' שורות לא זוהו כדירוג (מסומנות ברשימה).' : '' ) );

		var t = '<table class="wikitable"><caption>כמה מצביעים העדיפו את אפשרות השורה על אפשרות העמודה</caption><tr><th></th>' +
			opts.map( function ( o ) {
				return '<th>על פני ' + esc( lbl( o ) ) + '</th>';
			} ).join( '' ) + '</tr>';
		opts.forEach( function ( o, i ) {
			t += '<tr><th>העדיפו ' + esc( lbl( o ) ) + '</th>' + opts.map( function ( _, j ) {
				return i === j ? '<td>–</td>' : '<td' + ( d[ i ][ j ] > d[ j ][ i ] ? ' class="w"' : '' ) + '>' + d[ i ][ j ] + '</td>';
			} ).join( '' ) + '</tr>';
		} );
		$( '#schulze-pairs' ).html( t + '</table>' );

		$( '#schulze-calc' ).text( ballots.map( function ( b ) {
			return fmt( b, '-' );
		} ).join( '\n' ) );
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
			$root.find( '.schulze-example-note' ).remove();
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

	function build() {
		var title = 'מחשבון שולצה להצבעות';
		document.title = title + ' – ' + mw.config.get( 'wgSiteName' );
		$( '#firstHeading' ).text( title );
		mw.util.addCSS( CSS );
		var $root = $( '<div class="schulze-tool" dir="rtl" lang="he">' ).html(
			'<p>מדביקים קישור לפסקת ההצבעה (או שם דף עם #פסקה, למשל <code>ויקיפדיה:פרלמנט#הצבעה</code>) ולוחצים על טען, או מדביקים בתיבה את קוד המקור של הפסקה ולוחצים על חשב. את הטקסט שנטען אפשר לתקן בתיבה ולחשב שוב. כל שורה שמתחילה ב-# היא קול, והדירוג הוא רצף האותיות בתחילתה ("באגד", "בגא.", "ב-א-ג"). אפשרות שלא דורגה נחשבת אחרונה. אופן החישוב ברוב מיוחס מוסבר ב<a href="' + mw.util.getUrl( 'משתמש:Tomer T/חישוב שולצה ברוב מיוחס' ) + '">דף ההסבר</a>.</p>' +
			'<div class="box">' +
				'<h2>פסקת ההצבעה</h2>' +
				'<div class="row">' +
					'<label for="schulze-url">קישור לפסקה:</label><input id="schulze-url" type="text" dir="ltr" style="flex:1;min-width:16em" placeholder="ויקיפדיה:פרלמנט#הצבעה">' +
					'<button id="schulze-fetch" type="button" class="cdx-button">טען</button>' +
					'<span id="schulze-load" class="msg" role="status"></span>' +
				'</div>' +
				'<textarea id="schulze-src" spellcheck="false" aria-label="קוד המקור של פסקת ההצבעה"></textarea>' +
				'<div class="row">' +
					'<button id="schulze-go" type="button" class="cdx-button cdx-button--action-progressive cdx-button--weight-primary">חשב</button>' +
					'<label for="schulze-opts">אפשרויות:</label><input id="schulze-opts" type="text" size="8" placeholder="זיהוי אוטומטי">' +
					'<span id="schulze-opts-hint" class="msg"></span>' +
				'</div>' +
				'<div class="row">' +
					'<label for="schulze-sq">לצורך הצבעות עם רוב מיוחס, האות המייצגת את המצב הקיים:</label><input id="schulze-sq" type="text" size="3" placeholder="ללא">' +
					'<label for="schulze-maj">רוב מיוחס (%):</label><input id="schulze-maj" type="text" size="3" value="55">' +
				'</div>' +
				'<p class="msg">אם ממלאים אות, אפשרות אחרת יכולה לנצח רק אם קיבלה לפחות את הרוב המיוחס שבשדה בהשוואה ישירה מול המצב הקיים.</p>' +
			'</div>' +
			'<div class="box" aria-live="polite">' +
				'<h2>התוצאה</h2>' +
				'<div id="schulze-verdict" class="verdict"></div>' +
				'<p id="schulze-summary" class="msg"></p>' +
				'<div id="schulze-quals" class="scroll"></div>' +
				'<div id="schulze-pairs" class="scroll"></div>' +
				'<details><summary>קלט למחשבון schulz.webfort.cz (עם מקפים)</summary><pre id="schulze-calc"></pre></details>' +
				'<details><summary id="schulze-ballots-sum">הדירוגים שזוהו</summary><div class="scroll"><table class="wikitable" id="schulze-ballots"></table></div></details>' +
			'</div>' +
			'<p class="msg schulze-example-note">הדוגמה שבתיבה היא הצבעה מומצאת, עם הצורות הנפוצות של כתיבת דירוג. שורה שמתחילה ב-#: היא תגובה ואינה נספרת.</p>'
		);
		var vote = mw.util.getParamValue( 'vote' );
		$root.find( '#schulze-src' ).val( vote || EXAMPLE );
		if ( vote ) {
			$root.find( '.schulze-example-note' ).remove();
		}
		$root.find( '#schulze-src' ).one( 'input', function () {
			$root.find( '.schulze-example-note' ).remove();
		} );
		$root.find( '#schulze-sq' ).val( mw.util.getParamValue( 'sq' ) || '' );
		$root.find( '#schulze-maj' ).val( mw.util.getParamValue( 'maj' ) || '55' );
		$root.find( '#schulze-go' ).on( 'click', function () {
			run( $root );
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
		run( $root );
	}

	mw.loader.using( [ 'mediawiki.api', 'mediawiki.util', 'codex-styles' ] ).then( function () {
		$( build );
	}, function () {
		mw.loader.using( [ 'mediawiki.api', 'mediawiki.util' ] ).then( function () {
			$( build );
		} );
	} );
}() );
