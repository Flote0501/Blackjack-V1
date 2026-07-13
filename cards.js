"use strict";

const CardEngine = {
    suits: [
        {
            name: "hearts",
            symbol: "♥",
            color: "red"
        },
        {
            name: "diamonds",
            symbol: "♦",
            color: "red"
        },
        {
            name: "clubs",
            symbol: "♣",
            color: "black"
        },
        {
            name: "spades",
            symbol: "♠",
            color: "black"
        }
    ],

    ranks: [
        {
            rank: "A",
            value: 11
        },
        {
            rank: "2",
            value: 2
        },
        {
            rank: "3",
            value: 3
        },
        {
            rank: "4",
            value: 4
        },
        {
            rank: "5",
            value: 5
        },
        {
            rank: "6",
            value: 6
        },
        {
            rank: "7",
            value: 7
        },
        {
            rank: "8",
            value: 8
        },
        {
            rank: "9",
            value: 9
        },
        {
            rank: "10",
            value: 10
        },
        {
            rank: "J",
            value: 10
        },
        {
            rank: "Q",
            value: 10
        },
        {
            rank: "K",
            value: 10
        }
    ],

    createDeck(deckCount = 4) {
        const deck = [];

        for (
            let currentDeck = 0;
            currentDeck < deckCount;
            currentDeck++
        ) {
            for (const suit of this.suits) {
                for (const rankData of this.ranks) {
                    deck.push({
                        id: this.createCardId(),
                        rank: rankData.rank,
                        value: rankData.value,
                        suit: suit.name,
                        symbol: suit.symbol,
                        color: suit.color,
                        hidden: false
                    });
                }
            }
        }

        return deck;
    },

    createCardId() {
        return (
            Date.now().toString(36) +
            Math.random().toString(36).slice(2, 9)
        );
    },

    shuffle(deck) {
        for (
            let index = deck.length - 1;
            index > 0;
            index--
        ) {
            const randomIndex =
                Math.floor(
                    Math.random() * (index + 1)
                );

            const temporaryCard = deck[index];

            deck[index] = deck[randomIndex];
            deck[randomIndex] = temporaryCard;
        }

        return deck;
    },

    createShuffledDeck(deckCount = 4) {
        const deck = this.createDeck(deckCount);

        return this.shuffle(deck);
    },

    drawCard(deck) {
        if (!Array.isArray(deck) || deck.length === 0) {
            return null;
        }

        return deck.pop();
    },

    calculateHand(cards) {
        if (!Array.isArray(cards)) {
            return {
                total: 0,
                soft: false,
                blackjack: false,
                busted: false,
                cardCount: 0
            };
        }

        let total = 0;
        let aceCount = 0;
        let visibleCardCount = 0;

        for (const card of cards) {
            if (!card || card.hidden) {
                continue;
            }

            total += card.value;
            visibleCardCount++;

            if (card.rank === "A") {
                aceCount++;
            }
        }

        let adjustedAces = 0;

        while (
            total > 21 &&
            aceCount > 0
        ) {
            total -= 10;
            aceCount--;
            adjustedAces++;
        }

        const soft =
            aceCount > 0 &&
            total <= 21;

        const blackjack =
            visibleCardCount === 2 &&
            total === 21;

        return {
            total,
            soft,
            blackjack,
            busted: total > 21,
            cardCount: visibleCardCount,
            adjustedAces
        };
    },

    calculateFullHand(cards) {
        const visibleCopies =
            cards.map(card => ({
                ...card,
                hidden: false
            }));

        return this.calculateHand(visibleCopies);
    },

    getSplitValue(card) {
        if (!card) {
            return null;
        }

        if (
            card.rank === "10" ||
            card.rank === "J" ||
            card.rank === "Q" ||
            card.rank === "K"
        ) {
            return 10;
        }

        return card.value;
    },

    canSplitCards(cardOne, cardTwo) {
        if (!cardOne || !cardTwo) {
            return false;
        }

        return (
            this.getSplitValue(cardOne) ===
            this.getSplitValue(cardTwo)
        );
    },

    isAcePair(cards) {
        return (
            Array.isArray(cards) &&
            cards.length === 2 &&
            cards[0]?.rank === "A" &&
            cards[1]?.rank === "A"
        );
    },

    shouldDealerHit(cards, hitSoftSeventeen = false) {
        const hand =
            this.calculateFullHand(cards);

        if (hand.total < 17) {
            return true;
        }

        if (
            hand.total === 17 &&
            hand.soft &&
            hitSoftSeventeen
        ) {
            return true;
        }

        return false;
    },

    cloneCard(card) {
        if (!card) {
            return null;
        }

        return {
            id: card.id,
            rank: card.rank,
            value: card.value,
            suit: card.suit,
            symbol: card.symbol,
            color: card.color,
            hidden: card.hidden
        };
    },

    getCardLabel(card) {
        if (!card) {
            return "";
        }

        return `${card.rank}${card.symbol}`;
    }
};
