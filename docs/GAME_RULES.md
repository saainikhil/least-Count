# Least Count

Least Count uses two physical standard decks by default (104 uniquely identified cards); the host may select three decks for a Friends game. Cards match by rank only; suits are visual. The room configuration sets the hand size. On a turn, a player drops a same-rank group onto the top discard. A matching drop avoids the draw; otherwise the player draws exactly one card. The opening discard may be met by any drop.

The eligible pending discard may be picked after a drop. When the draw pile is empty, older discards are shuffled back into it while the current top discard is preserved. At the start of each round, both Friends and System games select one Joker rank across the selected decks; cards of that rank score zero.

Players may call **Least Count** on their turn. The server calculates scores automatically. A uniquely lowest caller (score 0–5) scores zero; if any other player has a strictly lower score, the caller scores 50. A tied lowest score keeps the round alive. Lowest cumulative score wins the selected number of rounds.
