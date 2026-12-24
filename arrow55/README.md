# Schulze with an arrow from the status quo (draft for review)

An implementation of the method described on [User:עוזי ו./שולצה](https://he.wikipedia.org/wiki/משתמש:עוזי_ו./שולצה), based on the master's thesis of Shmuel Levi (Department of Mathematics, Bar-Ilan University, 2021). The supermajority q is a parameter (the `q` argument of `arrow()`, and the "רוב מיוחס (%)" field on the test page); it defaults to 55%, the majority required by the Hebrew Wikipedia deletion policy.

Test page: https://hewiki-schulze.toolforge.org/arrow55.html

## The method

1. For every pair of options a, b, the strength of the arrow a→b is the share of voters who ranked a above b, among those who ranked the two differently. Arrows of 50% or less are removed.
2. From the status quo s (keeping the articles separate), an artificial arrow of strength q (the supermajority) is added to every other option. If the real arrow s→x is stronger, the real one stays.
3. The strength of a chain is its weakest link. a beats b if the strongest chain from a to b is stronger than the strongest chain from b to a (Floyd–Warshall).
4. The winner is an option that no other option beats.

## Ties at exactly q

The deletion policy requires "55% or more", so for any q a real chain of exactly q beats the artificial arrow of q. In the code all weights are exact fractions (no rounding), and at equal value a real arrow is stronger than the artificial one. For example, 11 to 9 (55%) merges, and 6 to 5 (54.5%) does not.

## Examples (א = keep the articles separate)

| Ballots | Filtering method (current calculator) | Arrow method |
|---|---|---|
| 52 בגא, 8 גאב, 40 אבג | ג | ב |
| 48 בגא, 46 גאב, 6 אבג | ג | ג |
| 50 אבג, 5 אגב, 54 בגא, 15 גאב | ג | א |
| 11 בא, 9 אב | ב | ב |
| 6 בא, 5 אב | א | א |

In the third row, plain Schulze without a supermajority picks א, while the filtering method picks ג: there the supermajority requirement made merging easier. The arrow method does not do that.

## Files

- `arrow55.js`: the calculation (Node).
- `test.js`: the examples above, with their expected winners, and a stability check on 300,000 random votes, including partial rankings and ties: each winner is made the new status quo and the vote is counted again. In all of them (281,781 with a single winner, 18,219 with a tie) every winner stayed a winner, and a single winner stayed the only one. This is a test, not a proof.
- `arrow55.html`: the test page, which shows the strongest chain for every pair of options.

Run: `node test.js`
