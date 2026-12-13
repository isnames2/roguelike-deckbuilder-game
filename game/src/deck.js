// deck.js — the draw pile, hand, discard pile and exhaust pile.
// A Deck holds card instances; the combat loop moves them between piles.
'use strict';

function makeDeck(cardInstances, rng) {
  return {
    drawPile: rng.shuffle(cardInstances.slice()),
    hand: [],
    discardPile: [],
    exhaustPile: [],
    rng,

    // Draw n cards into the hand, reshuffling the discard pile when empty.
    draw(n) {
      for (let i = 0; i < n; i++) {
        if (this.drawPile.length === 0) {
          if (this.discardPile.length === 0) return; // nothing left to draw
          this.drawPile = this.rng.shuffle(this.discardPile);
          this.discardPile = [];
        }
        this.hand.push(this.drawPile.pop());
      }
    },

    // Play a card out of the hand (by index) into discard or exhaust.
    playFromHand(index, exhaust) {
      const card = this.hand.splice(index, 1)[0];
      if (!card) return null;
      if (exhaust) this.exhaustPile.push(card);
      else this.discardPile.push(card);
      return card;
    },

    // Discard the whole hand at end of turn.
    discardHand() {
      while (this.hand.length > 0) this.discardPile.push(this.hand.pop());
    },

    // Counts shown on the table (draw / discard piles).
    counts() {
      return {
        draw: this.drawPile.length,
        discard: this.discardPile.length,
        exhaust: this.exhaustPile.length,
        hand: this.hand.length,
      };
    },
  };
}
