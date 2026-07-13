"use strict";

const UI = {
    balanceValue: null,
    betValue: null,

    dealerCards: null,
    dealerScore: null,

    playerHandsContainer: null,

    playerHandOne: null,
    playerHandTwo: null,

    playerCardsOne: null,
    playerCardsTwo: null,

    playerScoreOne: null,
    playerScoreTwo: null,

    gameMessage: null,

    bettingArea: null,
    actionArea: null,
    roundEndArea: null,

    dealButton: null,
    clearBetButton: null,

    hitButton: null,
    standButton: null,
    doubleButton: null,
    splitButton: null,

    newRoundButton: null,
    chipButtons: [],

    toast: null,
    toastTimer: null,

    initialized: false,
    controlsLocked: false,

    initialize() {
        if (this.initialized) {
            return;
        }

        this.balanceValue =
            document.getElementById("balanceValue");

        this.betValue =
            document.getElementById("betValue");

        this.dealerCards =
            document.getElementById("dealerCards");

        this.dealerScore =
            document.getElementById("dealerScore");

        this.playerHandsContainer =
            document.getElementById("playerHands");

        this.playerHandOne =
            document.getElementById("playerHandOne");

        this.playerHandTwo =
            document.getElementById("playerHandTwo");

        this.playerCardsOne =
            document.getElementById("playerCardsOne");

        this.playerCardsTwo =
            document.getElementById("playerCardsTwo");

        this.playerScoreOne =
            document.getElementById("playerScoreOne");

        this.playerScoreTwo =
            document.getElementById("playerScoreTwo");

        this.gameMessage =
            document.getElementById("gameMessage");

        this.bettingArea =
            document.getElementById("bettingArea");

        this.actionArea =
            document.getElementById("actionArea");

        this.roundEndArea =
            document.getElementById("roundEndArea");

        this.dealButton =
            document.getElementById("dealButton");

        this.clearBetButton =
            document.getElementById("clearBetButton");

        this.hitButton =
            document.getElementById("hitButton");

        this.standButton =
            document.getElementById("standButton");

        this.doubleButton =
            document.getElementById("doubleButton");

        this.splitButton =
            document.getElementById("splitButton");

        this.newRoundButton =
            document.getElementById("newRoundButton");

        this.chipButtons = [
            ...document.querySelectorAll(
                ".chipButton"
            )
        ];

        this.toast =
            document.getElementById("toast");

        this.bindControls();

        this.initialized = true;
    },

    bindControls() {
        for (
            const chipButton
            of this.chipButtons
        ) {
            chipButton.addEventListener(
                "click",
                () => {
                    if (this.controlsLocked) {
                        return;
                    }

                    const chipValue =
                        Number(
                            chipButton.dataset
                                .chipValue
                        );

                    if (
                        !Number.isFinite(chipValue)
                    ) {
                        return;
                    }

                    BlackjackGame.addBet(
                        chipValue
                    );

                    this.animateChip(
                        chipButton
                    );
                }
            );
        }

        this.clearBetButton.addEventListener(
            "click",
            () => {
                if (this.controlsLocked) {
                    return;
                }

                BlackjackGame.clearBet();
            }
        );

        this.dealButton.addEventListener(
            "click",
            async () => {
                if (this.controlsLocked) {
                    return;
                }

                await this.runLockedAction(
                    async () => {
                        await BlackjackGame.deal();
                    }
                );
            }
        );

        this.hitButton.addEventListener(
            "click",
            async () => {
                if (this.controlsLocked) {
                    return;
                }

                await this.runLockedAction(
                    async () => {
                        await BlackjackGame.hit();
                    }
                );
            }
        );

        this.standButton.addEventListener(
            "click",
            async () => {
                if (this.controlsLocked) {
                    return;
                }

                await this.runLockedAction(
                    async () => {
                        await BlackjackGame.stand();
                    }
                );
            }
        );

        this.doubleButton.addEventListener(
            "click",
            async () => {
                if (this.controlsLocked) {
                    return;
                }

                await this.runLockedAction(
                    async () => {
                        await BlackjackGame.doubleDown();
                    }
                );
            }
        );

        this.splitButton.addEventListener(
            "click",
            async () => {
                if (this.controlsLocked) {
                    return;
                }

                await this.runLockedAction(
                    async () => {
                        await BlackjackGame.split();
                    }
                );
            }
        );

        this.newRoundButton.addEventListener(
            "click",
            () => {
                if (this.controlsLocked) {
                    return;
                }

                BlackjackGame.newRound();
            }
        );
    },

    async runLockedAction(action) {
        this.controlsLocked = true;
        this.applyLockedState();

        try {
            await action();
        } catch (error) {
            console.error(
                "Fehler bei Spielaktion:",
                error
            );

            this.showToast(
                "Bei der Aktion ist ein Fehler aufgetreten."
            );
        } finally {
            this.controlsLocked = false;

            BlackjackGame.updateInterface();
        }
    },

    applyLockedState() {
        const allButtons = [
            this.dealButton,
            this.clearBetButton,
            this.hitButton,
            this.standButton,
            this.doubleButton,
            this.splitButton,
            this.newRoundButton,
            ...this.chipButtons
        ];

        for (
            const button
            of allButtons
        ) {
            if (button) {
                button.disabled = true;
            }
        }
    },

    renderGame(game) {
        if (!this.initialized) {
            this.initialize();
        }

        this.renderMoney(game);
        this.renderDealer(game);
        this.renderPlayerHands(game);
        this.renderHandStates(game);
    },

    renderMoney(game) {
        this.balanceValue.textContent =
            this.formatNumber(game.balance);

        this.betValue.textContent =
            this.formatNumber(
                game.currentBet
            );
    },

    renderDealer(game) {
        this.dealerCards.innerHTML = "";

        for (
            const card
            of game.dealerCards
        ) {
            const cardElement =
                this.createCardElement(card);

            this.dealerCards.appendChild(
                cardElement
            );
        }

        this.dealerScore.textContent =
            game.getDealerScore().toString();

        const dealerResult =
            CardEngine.calculateFullHand(
                game.dealerCards
            );

        this.dealerScore.classList.toggle(
            "scoreBust",
            !game.dealerCards.some(
                card => card.hidden
            ) &&
            dealerResult.busted
        );

        this.dealerScore.classList.toggle(
            "scoreBlackjack",
            !game.dealerCards.some(
                card => card.hidden
            ) &&
            dealerResult.blackjack
        );
    },

    renderPlayerHands(game) {
        const hasSplit =
            game.playerHands.length > 1;

        this.playerHandsContainer.classList.toggle(
            "splitMode",
            hasSplit
        );

        this.playerHandTwo.classList.toggle(
            "hidden",
            !hasSplit
        );

        this.renderSinglePlayerHand(
            game,
            0,
            this.playerCardsOne,
            this.playerScoreOne
        );

        if (hasSplit) {
            this.renderSinglePlayerHand(
                game,
                1,
                this.playerCardsTwo,
                this.playerScoreTwo
            );
        } else {
            this.playerCardsTwo.innerHTML =
                "";

            this.playerScoreTwo.textContent =
                "0";
        }
    },

    renderSinglePlayerHand(
        game,
        handIndex,
        cardsContainer,
        scoreElement
    ) {
        const hand =
            game.playerHands[handIndex];

        cardsContainer.innerHTML = "";

        if (!hand) {
            scoreElement.textContent = "0";
            return;
        }

        for (
            const card
            of hand.cards
        ) {
            const cardElement =
                this.createCardElement(card);

            cardsContainer.appendChild(
                cardElement
            );
        }

        const handResult =
            CardEngine.calculateHand(
                hand.cards
            );

        scoreElement.textContent =
            handResult.total.toString();

        scoreElement.classList.toggle(
            "scoreBust",
            handResult.busted
        );

        scoreElement.classList.toggle(
            "scoreBlackjack",
            handResult.blackjack &&
            !hand.splitHand
        );
    },

    renderHandStates(game) {
        const handElements = [
            this.playerHandOne,
            this.playerHandTwo
        ];

        for (
            let index = 0;
            index < handElements.length;
            index++
        ) {
            const handElement =
                handElements[index];

            const hand =
                game.playerHands[index];

            if (!handElement || !hand) {
                continue;
            }

            const isActive =
                game.roundActive &&
                !game.dealerTurn &&
                !game.roundFinished &&
                game.activeHandIndex === index &&
                !hand.finished;

            handElement.classList.toggle(
                "activeHand",
                isActive
            );

            handElement.classList.toggle(
                "finishedHand",
                hand.finished
            );

            handElement.classList.toggle(
                "winningHand",
                hand.result === "win" ||
                hand.result === "blackjack"
            );

            handElement.classList.toggle(
                "losingHand",
                hand.result === "lose" ||
                hand.result === "bust"
            );

            handElement.classList.toggle(
                "pushHand",
                hand.result === "push"
            );
        }
    },

    createCardElement(card) {
        const cardElement =
            document.createElement("div");

        cardElement.className =
            "playingCard";

        if (card.hidden) {
            cardElement.classList.add(
                "cardBack"
            );

            return cardElement;
        }

        if (card.color === "red") {
            cardElement.classList.add(
                "redSuit"
            );
        }

        const topCorner =
            document.createElement("div");

        topCorner.className =
            "cardCorner top";

        const topRank =
            document.createElement("span");

        topRank.className =
            "cardRank";

        topRank.textContent =
            card.rank;

        const topSuit =
            document.createElement("span");

        topSuit.className =
            "cardSuitSmall";

        topSuit.textContent =
            card.symbol;

        topCorner.append(
            topRank,
            topSuit
        );

        const centerSuit =
            document.createElement("div");

        centerSuit.className =
            "cardSuitCenter";

        centerSuit.textContent =
            card.symbol;

        const bottomCorner =
            document.createElement("div");

        bottomCorner.className =
            "cardCorner bottom";

        const bottomRank =
            document.createElement("span");

        bottomRank.className =
            "cardRank";

        bottomRank.textContent =
            card.rank;

        const bottomSuit =
            document.createElement("span");

        bottomSuit.className =
            "cardSuitSmall";

        bottomSuit.textContent =
            card.symbol;

        bottomCorner.append(
            bottomRank,
            bottomSuit
        );

        cardElement.append(
            topCorner,
            centerSuit,
            bottomCorner
        );

        return cardElement;
    },

    updateButtons(state) {
        if (!this.initialized) {
            this.initialize();
        }

        const showBetting =
            !state.roundActive &&
            !state.roundFinished;

        const showActions =
            state.roundActive &&
            !state.dealerTurn &&
            !state.roundFinished;

        const showRoundEnd =
            state.roundFinished;

        this.bettingArea.classList.toggle(
            "hidden",
            !showBetting
        );

        this.actionArea.classList.toggle(
            "hidden",
            !showActions
        );

        this.roundEndArea.classList.toggle(
            "hidden",
            !showRoundEnd
        );

        const locked =
            this.controlsLocked;

        this.dealButton.disabled =
            locked ||
            !showBetting ||
            state.currentBet <= 0 ||
            state.currentBet >
                state.balance;

        this.clearBetButton.disabled =
            locked ||
            !showBetting ||
            state.currentBet <= 0;

        for (
            const chipButton
            of this.chipButtons
        ) {
            const chipValue =
                Number(
                    chipButton.dataset.chipValue
                );

            chipButton.disabled =
                locked ||
                !showBetting ||
                state.currentBet +
                    chipValue >
                    state.balance;
        }

        this.hitButton.disabled =
            locked ||
            !state.canHit;

        this.standButton.disabled =
            locked ||
            !state.canStand;

        this.doubleButton.disabled =
            locked ||
            !state.canDouble;

        this.splitButton.disabled =
            locked ||
            !state.canSplit;

        this.newRoundButton.disabled =
            locked ||
            !showRoundEnd;

        this.doubleButton.classList.toggle(
            "highlightAction",
            state.canDouble
        );

        this.splitButton.classList.toggle(
            "highlightAction",
            state.canSplit
        );
    },

    setMessage(message) {
        if (!this.initialized) {
            this.initialize();
        }

        this.gameMessage.textContent =
            message;

        this.gameMessage.classList.remove(
            "messagePulse"
        );

        void this.gameMessage.offsetWidth;

        this.gameMessage.classList.add(
            "messagePulse"
        );
    },

    showRoundResults(game) {
        this.renderGame(game);

        for (
            let index = 0;
            index <
            game.playerHands.length;
            index++
        ) {
            const hand =
                game.playerHands[index];

            const handElement =
                index === 0
                    ? this.playerHandOne
                    : this.playerHandTwo;

            if (!handElement) {
                continue;
            }

            this.createResultBadge(
                handElement,
                hand
            );
        }

        const totalPayout =
            game.playerHands.reduce(
                (
                    sum,
                    hand
                ) =>
                    sum +
                    Number(
                        hand.payout || 0
                    ),
                0
            );

        const totalStake =
            game.playerHands.reduce(
                (
                    sum,
                    hand
                ) =>
                    sum +
                    Number(
                        hand.bet || 0
                    ),
                0
            );

        const netResult =
            totalPayout -
            totalStake;

        if (netResult > 0) {
            this.showToast(
                `Gewinn: +${this.formatNumber(
                    netResult
                )} €`
            );

            this.animateBalanceWin();

            return;
        }

        if (netResult === 0) {
            this.showToast(
                "Einsatz zurück – Push."
            );

            return;
        }

        this.showToast(
            `Verlust: ${this.formatNumber(
                Math.abs(netResult)
            )} €`
        );
    },

    createResultBadge(
        handElement,
        hand
    ) {
        const oldBadge =
            handElement.querySelector(
                ".resultBadge"
            );

        if (oldBadge) {
            oldBadge.remove();
        }

        if (!hand.result) {
            return;
        }

        const badge =
            document.createElement("div");

        badge.className =
            "resultBadge";

        switch (hand.result) {
            case "blackjack":
                badge.textContent =
                    "BLACKJACK";

                badge.classList.add(
                    "resultWin"
                );
                break;

            case "win":
                badge.textContent =
                    "GEWONNEN";

                badge.classList.add(
                    "resultWin"
                );
                break;

            case "push":
                badge.textContent =
                    "PUSH";

                badge.classList.add(
                    "resultPush"
                );
                break;

            case "bust":
            case "lose":
            default:
                badge.textContent =
                    hand.busted
                        ? "ÜBERKAUFT"
                        : "VERLOREN";

                badge.classList.add(
                    "resultLose"
                );
                break;
        }

        handElement.appendChild(badge);
    },

    clearResultBadges() {
        const badges =
            document.querySelectorAll(
                ".resultBadge"
            );

        for (
            const badge
            of badges
        ) {
            badge.remove();
        }
    },

    showToast(
        message,
        duration = 2200
    ) {
        if (!this.initialized) {
            this.initialize();
        }

        if (this.toastTimer) {
            clearTimeout(
                this.toastTimer
            );
        }

        this.toast.textContent =
            message;

        this.toast.classList.remove(
            "hidden"
        );

        this.toastTimer =
            setTimeout(
                () => {
                    this.toast.classList.add(
                        "hidden"
                    );
                },
                duration
            );
    },

    animateChip(chipButton) {
        chipButton.classList.remove(
            "chipSelected"
        );

        void chipButton.offsetWidth;

        chipButton.classList.add(
            "chipSelected"
        );

        setTimeout(
            () => {
                chipButton.classList.remove(
                    "chipSelected"
                );
            },
            300
        );
    },

    animateBalanceWin() {
        this.balanceValue.classList.remove(
            "balanceWin"
        );

        void this.balanceValue.offsetWidth;

        this.balanceValue.classList.add(
            "balanceWin"
        );

        setTimeout(
            () => {
                this.balanceValue.classList.remove(
                    "balanceWin"
                );
            },
            800
        );
    },

    wait(milliseconds) {
        return new Promise(resolve => {
            setTimeout(
                resolve,
                milliseconds
            );
        });
    },

    formatNumber(value) {
        const number =
            Number(value) || 0;

        const rounded =
            Math.round(
                number * 100
            ) / 100;

        return rounded.toLocaleString(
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
        );
    }
};


if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded",
        () => {
            UI.initialize();
        }
    );
} else {
    UI.initialize();
}
