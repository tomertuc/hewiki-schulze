'use strict';
const { arrow } = require( './arrow55.js' );
const expand = ( groups ) => groups.flatMap( ( [ c, r ] ) => Array( c ).fill( Array.from( r ) ) );
const cases = {
	'חתולים 52/8/40': [ [ 52, 'BCS' ], [ 8, 'CSB' ], [ 40, 'SBC' ] ],
	'94% לג׳': [ [ 48, 'BCS' ], [ 46, 'CSB' ], [ 6, 'SBC' ] ],
	'124 מצביעים': [ [ 50, 'SBC' ], [ 5, 'SCB' ], [ 54, 'BCS' ], [ 15, 'CSB' ] ],
	'בדיוק 55%: 11 מול 9': [ [ 11, 'BS' ], [ 9, 'SB' ] ],
	'54.5%: 6 מול 5': [ [ 6, 'BS' ], [ 5, 'SB' ] ]
};
for ( const [ name, g ] of Object.entries( cases ) ) {
	const opts = [ ...new Set( g.flatMap( ( [ , r ] ) => Array.from( r ) ) ) ].sort();
	console.log( name, '→', arrow( opts, expand( g ), 'S' ).winners.join( '=' ), '| plain Schulze:', arrow( opts, expand( g ), null ).winners.join( '=' ) );
}

/* Stability (Uzi's sense): rerun with the winner as the protected option; the winner must stay. */
let seed = 7;
const rnd = ( m ) => ( seed = ( seed * 1103515245 + 12345 ) % 2147483648 ) % m;
function perms( a ) {
	return a.length < 2 ? [ a ] : a.flatMap( ( x, i ) => perms( [ ...a.slice( 0, i ), ...a.slice( i + 1 ) ] ).map( ( r ) => [ x, ...r ] ) );
}
let tested = 0, unstable = 0, monoBad = 0, ex = null;
for ( let t = 0; t < 300000; t++ ) {
	const k = 3 + rnd( 3 ), opts = 'SABCD'.slice( 0, k ).split( '' ), P = perms( opts );
	const ballots = [];
	const types = 2 + rnd( 6 );
	for ( let i = 0; i < types; i++ ) {
		const c = 1 + rnd( 25 ), r = P[ rnd( P.length ) ];
		for ( let j = 0; j < c; j++ ) ballots.push( r );
	}
	const w = arrow( opts, ballots, 'S' ).winners;
	if ( w.length !== 1 ) continue;
	tested++;
	const w2 = arrow( opts, ballots, w[ 0 ] ).winners;
	if ( !( w2.length === 1 && w2[ 0 ] === w[ 0 ] ) ) {
		unstable++;
		if ( !ex ) ex = { opts, ballots: ballots.map( ( b ) => b.join( '' ) ), w, w2 };
	}
	/* Task #1 of Schulze's §6: if S wins plain Schulze, it must win with protection too. */
	const plain = arrow( opts, ballots, null ).winners;
	if ( plain.length === 1 && plain[ 0 ] === 'S' && w[ 0 ] !== 'S' ) monoBad++;
}
console.log( 'unique winners tested:', tested, '| unstable:', unstable, '| S won plain but lost protected:', monoBad );
if ( ex ) {
	const cnt = {};
	ex.ballots.forEach( ( b ) => { cnt[ b ] = ( cnt[ b ] || 0 ) + 1; } );
	console.log( 'example', cnt, ex.w, '→', ex.w2 );
}
