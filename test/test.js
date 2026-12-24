'use strict';
/*
 * Tests the code that is served: the calculation functions are cut out of index.html and of
 * userscript/schulze.js, and both must give the same tiers. Run: node test/test.js
 */
const fs = require( 'fs' ), path = require( 'path' ), assert = require( 'assert' );
const read = ( f ) => fs.readFileSync( path.join( __dirname, '..', f ), 'utf8' );
function load( file, from, to ) {
	const src = read( file ), i = src.indexOf( from ), j = src.indexOf( to, i );
	assert( i >= 0 && j > i, 'markers not found in ' + file );
	return new Function( src.slice( i, j ) + '\nreturn { schulze, arrowSchulze, parsePct, voterOf };' )();
}
const page = load( 'index.html', 'const HEB =', '// The link only fills the box' );
const script = load( 'userscript/schulze.js', 'var HEB =', '/* Counts the text and fills the result box.' );

/* The tiers as text, best first ("B>C=S"), from both files. s = status quo, or null for plain Schulze. */
function tiers( opts, ballots, s, pct = '55' ) {
	const [ a, b ] = [ page, script ].map( ( m ) => {
		const full = m.schulze( opts, ballots );
		const groups = s ? m.arrowSchulze( opts, full.d, opts.indexOf( s ), m.parsePct( pct ) ).groups : full.groups;
		return groups.map( ( g ) => g.map( ( i ) => opts[ i ] ).join( '=' ) ).join( '>' );
	} );
	assert.strictEqual( a, b, 'index.html and the user script differ' );
	return a;
}
const winners = ( ...args ) => tiers( ...args ).split( '>' )[ 0 ].split( '=' );

/* Examples: [ballots, the winner with S as the status quo and 55%]. */
const cases = {
	'52/8/40: a chain B→C→S': [ [ [ 52, 'BCS' ], [ 8, 'CSB' ], [ 40, 'SBC' ] ], 'B' ],
	'94% for C over S': [ [ [ 48, 'BCS' ], [ 46, 'CSB' ], [ 6, 'SBC' ] ], 'C' ],
	'the supermajority does not make merging easier': [ [ [ 50, 'SBC' ], [ 5, 'SCB' ], [ 54, 'BCS' ], [ 15, 'CSB' ] ], 'S' ],
	'exactly 55%': [ [ [ 11, 'BS' ], [ 9, 'SB' ] ], 'B' ],
	'54.5%': [ [ [ 6, 'BS' ], [ 5, 'SB' ] ], 'S' ],
	'60% head to head, but a stronger chain back': [ [ [ 3, 'ASB' ], [ 4, 'SBA' ], [ 3, 'BAS' ] ], 'S' ],
	'a chain of exactly 55%': [ [ [ 10, 'BCS' ], [ 9, 'CSB' ], [ 1, 'SBC' ] ], 'B' ],
	'the example on the explanation page': [ [ [ 6, 'BCS' ], [ 5, 'SCB' ], [ 4, 'CBS' ], [ 3, 'CSB' ], [ 2, 'SBC' ], [ 1, 'BSC' ] ], 'C' ]
};
for ( const [ name, [ g, want ] ] of Object.entries( cases ) ) {
	const opts = [ ...new Set( g.flatMap( ( [ , r ] ) => Array.from( r ) ) ) ].sort();
	const got = tiers( opts, g.flatMap( ( [ c, r ] ) => Array( c ).fill( Array.from( r ) ) ), 'S' );
	console.log( name, '→', got );
	assert.strictEqual( got.split( '>' )[ 0 ], want, name );
}
for ( const m of [ page, script ] ) {
	assert.deepStrictEqual( m.parsePct( '55.5' ), { n: 555, d: 1000, real: 0 } );
	for ( const bad of [ '', '49.9', '101', 'x', '5e1' ] ) assert.strictEqual( m.parsePct( bad ), null, bad );
}

/* The voter's name, from every form of a user or user talk link; the last link in the line is the signature. */
for ( const m of [ page, script ] ) {
	for ( const ns of [ 'משתמש', 'משתמשת', 'מש', 'User', 'user', 'U', 'שיחת משתמש', 'שיחת משתמשת', 'שמש', 'User talk', 'User_talk' ] ) {
		assert.strictEqual( m.voterOf( '# אבג [[' + ns + ':דוגמה_1|x]] 10:00' ), 'דוגמה 1', ns );
	}
	assert.strictEqual( m.voterOf( '# א כמו [[משתמש:אחר]] [[ :User:Name/sig|N]] [[User talk:Name#top|t]]' ), 'Name' );
	assert.strictEqual( m.voterOf( '# א [[ויקיפדיה:משתמש]] [[מאמר]]' ), '' );
}
console.log( 'user links: all forms read' );

/* Stability: count again with a winner as the status quo; it must stay a winner, and a single winner must
   stay the only one. Ballots may be partial and may have ties. */
let seed = 7;
const rnd = ( m ) => {
	seed = ( Math.imul( seed, 1664525 ) + 1013904223 ) >>> 0;
	return Math.floor( seed / 2 ** 32 * m );
};
function ballot( opts ) {
	const a = opts.slice(), units = [];
	for ( let i = a.length - 1; i > 0; i-- ) {
		const j = rnd( i + 1 );
		[ a[ i ], a[ j ] ] = [ a[ j ], a[ i ] ];
	}
	for ( const o of a.slice( 0, 1 + rnd( a.length ) ) ) {
		if ( units.length && rnd( 5 ) === 0 ) units[ units.length - 1 ] += o; else units.push( o );
	}
	return units;
}
const N = Number( process.argv[ 2 ] ) || 300000;
let single = 0;
for ( let t = 0; t < N; t++ ) {
	const opts = 'SABCD'.slice( 0, 3 + rnd( 3 ) ).split( '' ), ballots = [];
	for ( let i = 2 + rnd( 6 ); i > 0; i-- ) {
		const r = ballot( opts );
		for ( let c = 1 + rnd( 25 ); c > 0; c-- ) ballots.push( r );
	}
	const w = winners( opts, ballots, 'S' );
	if ( w.length === 1 ) single++;
	for ( const x of w ) {
		const again = winners( opts, ballots, x );
		assert( again.includes( x ) && ( w.length > 1 || again.length === 1 ), 'unstable: ' + JSON.stringify( ballots ) );
	}
}
console.log( N + ' random votes, all stable: ' + single + ' with a single winner, ' + ( N - single ) + ' with a tie' );
