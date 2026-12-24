'use strict';
const assert = require( 'assert' );
const { arrow } = require( './arrow55.js' );
const expand = ( groups ) => groups.flatMap( ( [ c, r ] ) => Array( c ).fill( Array.from( r ) ) );

/* Examples with the expected winners: [ballots, with S protected, plain proportional Schulze]. */
const cases = {
	'חתולים 52/8/40': [ [ [ 52, 'BCS' ], [ 8, 'CSB' ], [ 40, 'SBC' ] ], 'B', 'B' ],
	'94% לג׳': [ [ [ 48, 'BCS' ], [ 46, 'CSB' ], [ 6, 'SBC' ] ], 'C', 'B' ],
	'124 מצביעים': [ [ [ 50, 'SBC' ], [ 5, 'SCB' ], [ 54, 'BCS' ], [ 15, 'CSB' ] ], 'S', 'S' ],
	'בדיוק 55%: 11 מול 9': [ [ [ 11, 'BS' ], [ 9, 'SB' ] ], 'B', 'B' ],
	'54.5%: 6 מול 5': [ [ [ 6, 'BS' ], [ 5, 'SB' ] ], 'S', 'B' ],
	/* A beats S 60% head to head, but S has a stronger chain back through B (70%). */
	'60% ישיר, שרשרת חזקה בחזרה': [ [ [ 3, 'ASB' ], [ 4, 'SBA' ], [ 3, 'BAS' ] ], 'S', null ],
	/* B ties S head to head, but has a real chain of exactly 55% through C. */
	'שרשרת עקיפה של בדיוק 55%': [ [ [ 10, 'BCS' ], [ 9, 'CSB' ], [ 1, 'SBC' ] ], 'B', null ],
	'תיקו: אבג, גאב': [ [ [ 1, 'SBC' ], [ 1, 'CSB' ] ], null, 'C=S' ]
};
for ( const [ name, [ g, withS, plain ] ] of Object.entries( cases ) ) {
	const opts = [ ...new Set( g.flatMap( ( [ , r ] ) => Array.from( r ) ) ) ].sort();
	const a = arrow( opts, expand( g ), 'S' ).winners.join( '=' ), b = arrow( opts, expand( g ), null ).winners.join( '=' );
	console.log( name, '→', a, '| plain proportional Schulze:', b );
	if ( withS ) assert.strictEqual( a, withS, name );
	if ( plain ) assert.strictEqual( b, plain, name );
}
assert.throws( () => arrow( [ 'A', 'S' ], [ [ 'A' ] ], 'X' ) );
assert.throws( () => arrow( [ 'A', 'S' ], [ [ 'A' ] ], 'S', [ 40, 100 ] ) );

/* Stability (Uzi's sense): rerun with a winner as the protected option; it must stay a winner,
   and a unique winner must stay the unique winner. Ballots may be partial and may have ties. */
let seed = 7;
const rnd = ( m ) => {
	seed = ( Math.imul( seed, 1664525 ) + 1013904223 ) >>> 0;
	return Math.floor( seed / 2 ** 32 * m );
};
function ballot( opts ) {
	const a = opts.slice();
	for ( let i = a.length - 1; i > 0; i-- ) {
		const j = rnd( i + 1 );
		[ a[ i ], a[ j ] ] = [ a[ j ], a[ i ] ];
	}
	const units = [];
	for ( const o of a.slice( 0, 1 + rnd( a.length ) ) ) {
		if ( units.length && rnd( 5 ) === 0 ) units[ units.length - 1 ] += o; else units.push( o );
	}
	return units;
}
let unique = 0, tied = 0, unstable = 0, monoBad = 0, ex = null;
const kinds = new Set();
for ( let t = 0; t < 300000; t++ ) {
	const k = 3 + rnd( 3 ), opts = 'SABCD'.slice( 0, k ).split( '' ), ballots = [];
	const types = 2 + rnd( 6 );
	for ( let i = 0; i < types; i++ ) {
		const c = 1 + rnd( 25 ), r = ballot( opts );
		kinds.add( k + ':' + r.join( '>' ) );
		for ( let j = 0; j < c; j++ ) ballots.push( r );
	}
	const w = arrow( opts, ballots, 'S' ).winners;
	if ( w.length === 1 ) unique++; else tied++;
	for ( const x of w ) {
		const w2 = arrow( opts, ballots, x ).winners;
		if ( !w2.includes( x ) || ( w.length === 1 && w2.length !== 1 ) ) {
			unstable++;
			if ( !ex ) ex = { opts, ballots: ballots.map( ( b ) => b.join( '>' ) ), w, x, w2 };
		}
	}
	/* Task #1 of Schulze's §6: if S wins plain Schulze, it must win with protection too. */
	const plain = arrow( opts, ballots, null ).winners;
	if ( plain.length === 1 && plain[ 0 ] === 'S' && !( w.length === 1 && w[ 0 ] === 'S' ) ) monoBad++;
}
console.log( 'elections:', unique + tied, '| unique winner:', unique, '| tie:', tied, '| distinct ballot kinds:', kinds.size );
console.log( 'unstable:', unstable, '| S won plain but lost protected:', monoBad );
if ( ex ) console.log( 'example', ex );
assert.strictEqual( unstable, 0, 'stability' );
assert.strictEqual( monoBad, 0, 'protection never hurts S' );
