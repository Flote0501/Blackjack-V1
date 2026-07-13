"use strict";

const BlackjackGame = {
    balance: 1000,
    currentBet: 0,

    deck: [],
    dealerCards: [],
    playerHands: [],

    activeHandIndex: 0,
    roundActive: false,
    dealerTurn: false,
    roundFinished: false,

    deckCount: 4,
    hitSoftSeventeen: false,

    initialize() {
        this.deck = CardEngine.createShuffledDeck(
            this.deckCount
        );

        this.resetHands();

        this.updateInterface();
    },

    resetHands() {
        this.dealerCards = [];

        this.playerHands = [
            this.createPlayerHand(
                this.currentBet
            )
        ];

        this.activeHandIndex = 0;
    },

    createPlayerHand(betAmount) {
        return {
            cards: [],
            bet: betAmount,

            finished: false,
            busted: false,
            stood: false,
            doubled: false,

            splitHand: false,
            splitAces: false,

            result: null,
            payout: 0
        };
    },

    addBet(amount) {
        if (this.roundActive) {
            UI.showToast(
                "Während einer Runde kannst du den Einsatz nicht ändern."
            );

            return;
        }

        if (amount <= 0) {
            return;
        }

        if (
            this.currentBet + amount >
            this.balance
        ) {
            UI.showToast(
                "Nicht genügend Guthaben."
            );

            return;
        }

        this.currentBet += amount;

        this.playerHands[0].bet =
            this.currentBet;

        this.updateInterface();
    },

    clearBet() {
        if (this.roundActive) {
            return;
        }

        this.currentBet = 0;
        this.playerHands[0].bet = 0;

        this.updateInterface();
    },

    async deal() {
        if (this.roundActive) {
            return;
        }

        if (this.currentBet <= 0) {
            UI.showToast(
                "Wähle zuerst einen Einsatz."
            );

            return;
        }

        if (this.currentBet > this.balance) {
            UI.showToast(
                "Dein Guthaben reicht nicht aus."
            );

            return;
        }

        this.ensureDeck();

        this.roundActive = true;
        this.roundFinished = false;
        this.dealerTurn = false;

        this.balance -= this.currentBet;

        this.resetHands();

        this.playerHands[0].bet =
            this.currentBet;

        UI.setMessage(
            "Die Karten werden ausgeteilt."
        );

        this.updateInterface();

        await this.dealInitialCards();

        this.checkInitialBlackjack();
    },

    async dealInitialCards() {
        await this.giveCardToPlayer(
            0
        );

        await this.giveCardToDealer(
            false
        );

        await this.giveCardToPlayer(
            0
        );

        await this.giveCardToDealer(
            true
        );

        this.updateInterface();
    },

    async giveCardToPlayer(
        handIndex,
        delay = 230
    ) {
        const hand =
            this.playerHands[handIndex];

        if (!hand) {
            return null;
        }

        this.ensureDeck();

        const card =
            CardEngine.drawCard(
                this.deck
            );

        if (!card) {
            return null;
        }

        card.hidden = false;

        hand.cards.push(card);

        UI.renderGame(this);

        await UI.wait(delay);

        return card;
    },

    async giveCardToDealer(
        hidden = false,
        delay = 230
    ) {
        this.ensureDeck();

        const card =
            CardEngine.drawCard(
                this.deck
            );

        if (!card) {
            return null;
        }

        card.hidden = hidden;

        this.dealerCards.push(card);

        UI.renderGame(this);

        await UI.wait(delay);

        return card;
    },

    ensureDeck() {
        if (
            !Array.isArray(this.deck) ||
            this.deck.length < 40
        ) {
            this.deck =
                CardEngine.createShuffledDeck(
                    this.deckCount
                );

            UI.showToast(
                "Der Kartenschuh wurde neu gemischt."
            );
        }
    },

    checkInitialBlackjack() {
        const playerHand =
            CardEngine.calculateHand(
                this.playerHands[0].cards
            );

        const dealerHand =
            CardEngine.calculateFullHand(
                this.dealerCards
            );

        const playerBlackjack =
            playerHand.blackjack;

        const dealerBlackjack =
            dealerHand.blackjack;

        if (
            playerBlackjack ||
            dealerBlackjack
        ) {
            this.revealDealerCard();

            if (
                playerBlackjack &&
                dealerBlackjack
            ) {
                this.playerHands[0].result =
                    "push";

                this.playerHands[0].payout =
                    this.currentBet;

                this.balance +=
                    this.currentBet;

                UI.setMessage(
                    "Beide haben Blackjack – Push."
                );
            } else if (
                playerBlackjack
            ) {
                const blackjackPayout =
                    this.currentBet * 2.5;

                this.playerHands[0].result =
                    "blackjack";

                this.playerHands[0].payout =
                    blackjackPayout;

                this.balance +=
                    blackjackPayout;

                UI.setMessage(
                    `Blackjack! Du gewinnst ${this.formatMoney(
                        blackjackPayout -
                        this.currentBet
                    )}.`
                );
            } else {
                this.playerHands[0].result =
                    "lose";

                this.playerHands[0].payout =
                    0;

                UI.setMessage(
                    "Der Dealer hat Blackjack."
                );
            }

            this.finishRound();

            return;
        }

        UI.setMessage(
            "Karte, Bleiben, Double oder Split?"
        );

        this.updateInterface();
    },

    async hit() {
        if (
            !this.canHit()
        ) {
            return;
        }

        const hand =
            this.getActiveHand();

        await this.giveCardToPlayer(
            this.activeHandIndex
        );

        const handValue =
            CardEngine.calculateHand(
                hand.cards
            );

        if (handValue.busted) {
            hand.busted = true;
            hand.finished = true;
            hand.result = "bust";

            UI.setMessage(
                `Hand ${this.activeHandIndex + 1}: Überkauft.`
            );

            await UI.wait(450);

            this.advanceToNextHand();

            return;
        }

        if (handValue.total === 21) {
            hand.finished = true;

            UI.setMessage(
                `Hand ${this.activeHandIndex + 1}: 21.`
            );

            await UI.wait(400);

            this.advanceToNextHand();

            return;
        }

        this.updateInterface();
    },

    async stand() {
        if (
            !this.canStand()
        ) {
            return;
        }

        const hand =
            this.getActiveHand();

        hand.stood = true;
        hand.finished = true;

        UI.setMessage(
            `Hand ${this.activeHandIndex + 1} bleibt.`
        );

        await UI.wait(300);

        this.advanceToNextHand();
    },

    async doubleDown() {
        if (
            !this.canDouble()
        ) {
            return;
        }

        const hand =
            this.getActiveHand();

        this.balance -= hand.bet;
        hand.bet *= 2;
        hand.doubled = true;

        UI.setMessage(
            `Double auf ${this.formatMoney(
                hand.bet
            )}.`
        );

        this.updateInterface();

        await this.giveCardToPlayer(
            this.activeHandIndex
        );

        const handValue =
            CardEngine.calculateHand(
                hand.cards
            );

        if (handValue.busted) {
            hand.busted = true;
            hand.result = "bust";

            UI.setMessage(
                `Hand ${this.activeHandIndex + 1}: Überkauft nach Double.`
            );
        }

        hand.finished = true;

        await UI.wait(450);

        this.advanceToNextHand();
    },

    async split() {
        if (
            !this.canSplit()
        ) {
            return;
        }

        const originalHand =
            this.getActiveHand();

        const firstCard =
            originalHand.cards[0];

        const secondCard =
            originalHand.cards[1];

        this.balance -= originalHand.bet;

        const firstHand =
            this.createPlayerHand(
                originalHand.bet
            );

        const secondHand =
            this.createPlayerHand(
                originalHand.bet
            );

        firstHand.cards = [
            firstCard
        ];

        secondHand.cards = [
            secondCard
        ];

        firstHand.splitHand = true;
        secondHand.splitHand = true;

        const splittingAces =
            firstCard.rank === "A" &&
            secondCard.rank === "A";

        firstHand.splitAces =
            splittingAces;

        secondHand.splitAces =
            splittingAces;

        this.playerHands = [
            firstHand,
            secondHand
        ];

        this.activeHandIndex = 0;

        UI.setMessage(
            splittingAces
                ? "Asse geteilt."
                : "Hand geteilt."
        );

        this.updateInterface();

        await this.giveCardToPlayer(
            0
        );

        await this.giveCardToPlayer(
            1
        );

        if (splittingAces) {
            this.playerHands[0].finished =
                true;

            this.playerHands[1].finished =
                true;

            UI.setMessage(
                "Geteilte Asse erhalten jeweils nur eine Karte."
            );

            await UI.wait(550);

            this.startDealerTurn();

            return;
        }

        UI.setMessage(
            "Spiele Hand 1."
        );

        this.updateInterface();
    },

    advanceToNextHand() {
        const nextHandIndex =
            this.playerHands.findIndex(
                (
                    hand,
                    index
                ) =>
                    index >
                        this.activeHandIndex &&
                    !hand.finished
            );

        if (nextHandIndex !== -1) {
            this.activeHandIndex =
                nextHandIndex;

            UI.setMessage(
                `Spiele Hand ${nextHandIndex + 1}.`
            );

            this.updateInterface();

            return;
        }

        this.startDealerTurn();
    },

    async startDealerTurn() {
        if (
            this.dealerTurn ||
            this.roundFinished
        ) {
            return;
        }

        const survivingHands =
            this.playerHands.filter(
                hand =>
                    !hand.busted
            );

        if (survivingHands.length === 0) {
            UI.setMessage(
                "Alle Hände sind überkauft."
            );

            this.finishRound();

            return;
        }

        this.dealerTurn = true;

        this.revealDealerCard();

        UI.setMessage(
            "Dealer ist am Zug."
        );

        this.updateInterface();

        await UI.wait(650);

        while (
            CardEngine.shouldDealerHit(
                this.dealerCards,
                this.hitSoftSeventeen
            )
        ) {
            await this.giveCardToDealer(
                false,
                430
            );

            const dealerValue =
                CardEngine.calculateFullHand(
                    this.dealerCards
                );

            UI.setMessage(
                `Dealer hat ${dealerValue.total}.`
            );

            await UI.wait(260);
        }

        this.resolveRound();
    },

    revealDealerCard() {
        for (
            const card
            of this.dealerCards
        ) {
            card.hidden = false;
        }

        UI.renderGame(this);
    },

    resolveRound() {
        this.revealDealerCard();

        const dealerResult =
            CardEngine.calculateFullHand(
                this.dealerCards
            );

        for (
            let index = 0;
            index <
            this.playerHands.length;
            index++
        ) {
            const hand =
                this.playerHands[index];

            const playerResult =
                CardEngine.calculateHand(
                    hand.cards
                );

            if (hand.busted) {
                hand.result = "lose";
                hand.payout = 0;

                continue;
            }

            if (dealerResult.busted) {
                hand.result = "win";
                hand.payout =
                    hand.bet * 2;

                this.balance +=
                    hand.payout;

                continue;
            }

            if (
                playerResult.total >
                dealerResult.total
            ) {
                hand.result = "win";
                hand.payout =
                    hand.bet * 2;

                this.balance +=
                    hand.payout;

                continue;
            }

            if (
                playerResult.total ===
                dealerResult.total
            ) {
                hand.result = "push";
                hand.payout =
                    hand.bet;

                this.balance +=
                    hand.payout;

                continue;
            }

            hand.result = "lose";
            hand.payout = 0;
        }

        this.showRoundSummary(
            dealerResult
        );

        this.finishRound();
    },

    showRoundSummary(
        dealerResult
    ) {
        if (
            this.playerHands.length === 1
        ) {
            const hand =
                this.playerHands[0];

            if (hand.result === "win") {
                UI.setMessage(
                    `Gewonnen! Dealer: ${dealerResult.total}.`
                );

                return;
            }

            if (hand.result === "push") {
                UI.setMessage(
                    `Push bei ${dealerResult.total}.`
                );

                return;
            }

            UI.setMessage(
                dealerResult.busted
                    ? "Dealer ist überkauft."
                    : `Verloren. Dealer: ${dealerResult.total}.`
            );

            return;
        }

        const wins =
            this.playerHands.filter(
                hand =>
                    hand.result === "win"
            ).length;

        const pushes =
            this.playerHands.filter(
                hand =>
                    hand.result === "push"
            ).length;

        const losses =
            this.playerHands.length -
            wins -
            pushes;

        UI.setMessage(
            `${wins} gewonnen, ${pushes} Push, ${losses} verloren.`
        );
    },

    finishRound() {
        this.roundActive = false;
        this.roundFinished = true;
        this.dealerTurn = false;

        this.updateInterface();

        UI.showRoundResults(
            this
        );
    },

    newRound() {
        if (
            this.roundActive
        ) {
            return;
        }

        const previousBet =
            this.currentBet;

        this.resetHands();

        this.currentBet =
            Math.min(
                previousBet,
                this.balance
            );

        this.playerHands[0].bet =
            this.currentBet;

        this.roundFinished = false;
        this.dealerTurn = false;

        UI.setMessage(
            this.currentBet > 0
                ? "Einsatz bestätigen oder ändern."
                : "Wähle deinen Einsatz."
        );

        this.updateInterface();
    },

    canHit() {
        if (
            !this.roundActive ||
            this.dealerTurn ||
            this.roundFinished
        ) {
            return false;
        }

        const hand =
            this.getActiveHand();

        if (
            !hand ||
            hand.finished ||
            hand.splitAces
        ) {
            return false;
        }

        return true;
    },

    canStand() {
        if (
            !this.roundActive ||
            this.dealerTurn ||
            this.roundFinished
        ) {
            return false;
        }

        const hand =
            this.getActiveHand();

        return Boolean(
            hand &&
            !hand.finished
        );
    },

    canDouble() {
        if (
            !this.roundActive ||
            this.dealerTurn ||
            this.roundFinished
        ) {
            return false;
        }

        const hand =
            this.getActiveHand();

        if (!hand) {
            return false;
        }

        return (
            !hand.finished &&
            !hand.doubled &&
            !hand.splitAces &&
            hand.cards.length === 2 &&
            this.balance >= hand.bet
        );
    },

    canSplit() {
        if (
            !this.roundActive ||
            this.dealerTurn ||
            this.roundFinished
        ) {
            return false;
        }

        if (
            this.playerHands.length >= 2
        ) {
            return false;
        }

        const hand =
            this.getActiveHand();

        if (
            !hand ||
            hand.finished ||
            hand.cards.length !== 2
        ) {
            return false;
        }

        if (
            this.balance < hand.bet
        ) {
            return false;
        }

        return CardEngine.canSplitCards(
            hand.cards[0],
            hand.cards[1]
        );
    },

    getActiveHand() {
        return (
            this.playerHands[
                this.activeHandIndex
            ] || null
        );
    },

    getDealerScore() {
        if (
            !Array.isArray(
                this.dealerCards
            )
        ) {
            return 0;
        }

        if (
            this.dealerCards.some(
                card =>
                    card.hidden
            )
        ) {
            const visibleCards =
                this.dealerCards.filter(
                    card =>
                        !card.hidden
                );

            return CardEngine.calculateHand(
                visibleCards
            ).total;
        }

        return CardEngine.calculateFullHand(
            this.dealerCards
        ).total;
    },

    getHandScore(
        handIndex
    ) {
        const hand =
            this.playerHands[
                handIndex
            ];

        if (!hand) {
            return 0;
        }

        return CardEngine.calculateHand(
            hand.cards
        ).total;
    },

    updateInterface() {
        UI.renderGame(this);

        UI.updateButtons({
            roundActive:
                this.roundActive,

            roundFinished:
                this.roundFinished,

            dealerTurn:
                this.dealerTurn,

            currentBet:
                this.currentBet,

            balance:
                this.balance,

            canHit:
                this.canHit(),

            canStand:
                this.canStand(),

            canDouble:
                this.canDouble(),

            canSplit:
                this.canSplit()
        });
    },

    formatMoney(
        amount
    ) {
        const rounded =
            Math.round(
                amount * 100
            ) / 100;

        return `${rounded.toLocaleString(
            "de-DE",
            {
                minimumFractionDigits:
                    Number.isInteger(
                        rounded
                    )
                        ? 0
                        : 2,

                maximumFractionDigits: 2
            }
        )} €`;
    }
};

window.addEventListener(
    "DOMContentLoaded",
    () => {
        BlackjackGame.initialize();
    }
);
