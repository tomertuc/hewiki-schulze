'use strict';
/*
 * Schulze with a protected option, after Uzi Vishne's page [[משתמש:עוזי ו./שולצה]]
 * (master's thesis of Shmuel Levi, Bar-Ilan, 5781): an extra arrow of strength q
 * from the protected option s to every other option, then ordinary Schulze.
 *
 * In the spirit of the deletion policy ("55% ומעלה"), a real path of exactly q
 * beats the artificial arrow: weights are compared as (fraction, real?) pairs,
 * so a real 55% is stronger than an artificial 55%.
 * Arrow strength = share of the voters who ranked a above b among those who
 * ranked the two apart; arrows of 1/2 or less are removed.
 * Comparisons are exact: integer cross multiplication in BigInt.
 */
const ZERO = { n: 0, d: 1, real: 0 };
function cmp( a, b ) {
	const x = BigInt( a.n ) * BigInt( b.d ), y = BigInt( b.n ) * BigInt( a.d );
	return x > y ? 1 : x < y ? -1 : a.real - b.real;
}
const max = ( a, b ) => cmp( a, b ) >= 0 ? a : b;
const min = ( a, b ) => cmp( a, b ) <= 0 ? a : b;

/* ballots: arrays of units, each unit a string of tied option letters, best first. */
function pairwise( opts, ballots ) {
	const n = opts.length, d = opts.map( () => opts.map( () => 0 ) );
	for ( const b of ballots ) {
		const pos = opts.map( ( o ) => {
			const i = b.findIndex( ( u ) => u.includes( o ) );
			return i < 0 ? Infinity : i;
		} );
		for ( let i = 0; i < n; i++ ) for ( let j = 0; j < n; j++ ) if ( i !== j && pos[ i ] < pos[ j ] ) d[ i ][ j ]++;
	}
	return d;
}

/* q = [num, den], e.g. [55, 100]. s = protected option letter, or null for plain Schulze. */
function arrow( opts, ballots, s, q = [ 55, 100 ] ) {
	const n = opts.length, d = pairwise( opts, ballots ), si = s ? opts.indexOf( s ) : -1;
	if ( s && si < 0 ) {
		throw new Error( 'protected option ' + s + ' is not among the options' );
	}
	if ( s && !( q[ 1 ] > 0 && 2 * q[ 0 ] >= q[ 1 ] && q[ 0 ] <= q[ 1 ] ) ) {
		throw new Error( 'the threshold must be between 50% and 100%' );
	}
	const p = opts.map( ( _, i ) => opts.map( ( __, j ) => {
		if ( i === j ) return ZERO;
		const tot = d[ i ][ j ] + d[ j ][ i ];
		let w = tot && 2 * d[ i ][ j ] > tot ? { n: d[ i ][ j ], d: tot, real: 1 } : ZERO;
		if ( i === si ) w = max( w, { n: q[ 0 ], d: q[ 1 ], real: 0 } );
		return w;
	} ) );
	for ( let k = 0; k < n; k++ ) for ( let i = 0; i < n; i++ ) for ( let j = 0; j < n; j++ ) {
		if ( i !== j && i !== k && j !== k ) p[ i ][ j ] = max( p[ i ][ j ], min( p[ i ][ k ], p[ k ][ j ] ) );
	}
	const beats = ( a, b ) => cmp( p[ a ][ b ], p[ b ][ a ] ) > 0;
	const winners = opts.filter( ( _, a ) => opts.every( ( __, b ) => a === b || !beats( b, a ) ) );
	return { d, p, beats, winners };
}

module.exports = { arrow, pairwise };
