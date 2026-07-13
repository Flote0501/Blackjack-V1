"use strict";

/*
    ROYAL BLACKJACK – COUNT-ERWEITERUNG

    Hi-Lo-System:
    2 bis 6 = +1
    7 bis 9 = 0
    10 bis Ass = -1

    Diese Datei verändert game.js, ui.js und cards.js
    nicht dauerhaft. Sie erweitert das vorhandene Spiel
    automatisch beim Laden.
*/

const BlackjackCountExtension = {
    runningCount: 0,

    countedCardIds: new Set(),

    panel: null,
    valuesContainer: null,
    toggleButton: null,
    runningValue: null,
    trueValue: null,
    decksValue: null,

    collapsed: false,
    installed: false,

    initialize() {
        if (this.installed) {
            return;
        }

        if (
            typeof BlackjackGame === "undefined" ||
            typeof CardEngine === "undefined"
        ) {
            console.error(
                "Count-Erweiterung: BlackjackGame oder CardEngine wurde nicht gefunden."
            );

            return;
        }

        this.createStyles();
        this.createPanel();
        this.patchGameFunctions();

        this.resetCount(false);
        this.render();

        this.installed = true;
    },

    createPanel() {
        const oldPanel =
            document.getElementById(
                "blackjackCountPanel"
            );

        if (oldPanel) {
            oldPanel.remove();
        }

        const panel =
            document.createElement("aside");

        panel.id =
            "blackjackCountPanel";

        panel.setAttribute(
            "aria-label",
            "Kartenzähler"
        );

        panel.innerHTML = `
            <button
                id="blackjackCountToggle"
                type="button"
            >
                COUNT AUSBLENDEN
            </button>

            <div id="blackjackCountValues">

                <div class="blackjackCountRow">
                    <span>RUNNING COUNT</span>
                    <strong id="blackjackRunningCount">0</strong>
                </div>

                <div class="blackjackCountRow">
                    <span>TRUE COUNT</span>
                    <strong id="blackjackTrueCount">0.0</strong>
                </div>

                <div class="blackjackCountRow blackjackDeckRow">
                    <span>DECKS ÜBRIG</span>
                    <strong id="blackjackDecksRemaining">4.0</strong>
                </div>

            </div>
        `;

        document.body.appendChild(
            panel
        );

        this.panel = panel;

        this.valuesContainer =
            document.getElementById(
                "blackjackCountValues"
            );

        this.toggleButton =
            document.getElementById(
                "blackjackCountToggle"
            );

        this.runningValue =
            document.getElementById(
                "blackjackRunningCount"
            );

        this.trueValue =
            document.getElementById(
                "blackjackTrueCount"
            );

        this.decksValue =
            document.getElementById(
                "blackjackDecksRemaining"
            );

        this.toggleButton.addEventListener(
            "click",
            () => {
                this.togglePanel();
            }
        );
    },

    createStyles() {
        const oldStyle =
            document.getElementById(
                "blackjackCountStyles"
            );

        if (oldStyle) {
            oldStyle.remove();
        }

        const style =
            document.createElement("style");

        style.id =
            "blackjackCountStyles";

        style.textContent = `
            #blackjackCountPanel {
                position: fixed;

                top: max(
                    76px,
                    calc(env(safe-area-inset-top) + 67px)
                );

                right: max(
                    8px,
                    env(safe-area-inset-right)
                );

                z-index: 80;

                width: clamp(
                    148px,
                    37vw,
                    210px
                );

                padding: 7px;

                border-radius: 15px;

                background:
                    linear-gradient(
                        145deg,
                        rgba(7, 20, 14, 0.96),
                        rgba(2, 8, 5, 0.97)
                    );

                border:
                    1px solid
                    rgba(241, 200, 91, 0.38);

                box-shadow:
                    0 10px 26px
                    rgba(0, 0, 0, 0.48),

                    inset 0 1px 0
                    rgba(255, 255, 255, 0.08);

                backdrop-filter: blur(10px);
                -webkit-backdrop-filter: blur(10px);

                transition:
                    width 0.18s ease,
                    transform 0.18s ease;

                font-family:
                    Arial,
                    Helvetica,
                    sans-serif;
            }

            #blackjackCountToggle {
                width: 100%;
                min-height: 30px;

                padding: 6px 8px;

                border: none;
                border-radius: 9px;

                background:
                    linear-gradient(
                        145deg,
                        #f1ca5d,
                        #9c6812
                    );

                color: #251700;

                font-family: inherit;

                font-size: clamp(
                    8px,
                    2vw,
                    11px
                );

                font-weight: 1000;
                letter-spacing: 0.5px;

                box-shadow:
                    inset 0 1px 0
                    rgba(255, 255, 255, 0.45),

                    0 4px 10px
                    rgba(0, 0, 0, 0.3);
            }

            #blackjackCountToggle:active {
                transform: scale(0.96);
            }

            #blackjackCountValues {
                display: flex;
                flex-direction: column;
                gap: 5px;

                margin-top: 7px;
            }

            .blackjackCountRow {
                min-height: 31px;

                padding: 5px 8px;

                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 7px;

                border-radius: 8px;

                background:
                    rgba(255, 255, 255, 0.055);

                color:
                    rgba(255, 255, 255, 0.66);

                font-size: clamp(
                    8px,
                    2vw,
                    10px
                );

                font-weight: 900;
                letter-spacing: 0.45px;
            }

            .blackjackCountRow strong {
                min-width: 42px;

                color: #f5d36b;

                font-size: clamp(
                    15px,
                    4vw,
                    21px
                );

                line-height: 1;
                text-align: right;

                text-shadow:
                    0 0 10px
                    rgba(245, 211, 107, 0.15);
            }

            .blackjackDeckRow {
                min-height: 26px;
                opacity: 0.78;
            }

            .blackjackDeckRow strong {
                font-size: clamp(
                    12px,
                    3vw,
                    16px
                );

                color:
                    rgba(255, 255, 255, 0.82);
            }

            #blackjackCountPanel.countCollapsed {
                width: auto;
                padding: 5px;
            }

            #blackjackCountPanel.countCollapsed
            #blackjackCountValues {
                display: none;
            }

            #blackjackCountPanel
            .countPositive {
                color: #65f59a !important;

                text-shadow:
                    0 0 11px
                    rgba(70, 255, 140, 0.38);
            }

            #blackjackCountPanel
            .countNegative {
                color: #ff6868 !important;

                text-shadow:
                    0 0 11px
                    rgba(255, 70, 70, 0.35);
            }

            #blackjackCountPanel
            .countNeutral {
                color: #f5d36b !important;
            }

            #blackjackCountPanel
            .countChanged {
                animation:
                    blackjackCountChanged
                    0.28s ease-out;
            }

            @keyframes blackjackCountChanged {
                0% {
                    transform: scale(0.8);
                    opacity: 0.4;
                }

                55% {
                    transform: scale(1.22);
                }

                100% {
                    transform: scale(1);
                    opacity: 1;
                }
            }

            @media (max-height: 700px) {
                #blackjackCountPanel {
                    top: max(
                        61px,
                        calc(
                            env(safe-area-inset-top)
                            + 54px
                        )
                    );
                }
            }

            @media (
                orientation: landscape
            ) and (
                max-height: 520px
            ) {
                #blackjackCountPanel {
                    top: max(
                        55px,
                        calc(
                            env(safe-area-inset-top)
                            + 49px
                        )
                    );

                    width: 155px;
                }

                .blackjackCountRow {
                    min-height: 25px;
                    padding: 4px 7px;
                }
            }
        `;

        document.head.appendChild(
            style
        );
    },

    patchGameFunctions() {
        if (
            BlackjackGame.__countExtensionPatched
        ) {
            return;
        }

        BlackjackGame.__countExtensionPatched =
            true;

        this.patchInitialize();
        this.patchEnsureDeck();
        this.patchPlayerCard();
        this.patchDealerCard();
        this.patchDealerReveal();
        this.patchInterfaceUpdate();
    },

    patchInitialize() {
        const originalInitialize =
            BlackjackGame.initialize.bind(
                BlackjackGame
            );

        BlackjackGame.initialize =
            (...argumentsList) => {
                const result =
                    originalInitialize(
                        ...argumentsList
                    );

                this.resetCount(false);

                return result;
            };
    },

    patchEnsureDeck() {
        const originalEnsureDeck =
            BlackjackGame.ensureDeck.bind(
                BlackjackGame
            );

        BlackjackGame.ensureDeck =
            (...argumentsList) => {
                const previousDeck =
                    BlackjackGame.deck;

                const previousLength =
                    Array.isArray(previousDeck)
                        ? previousDeck.length
                        : 0;

                const result =
                    originalEnsureDeck(
                        ...argumentsList
                    );

                const currentDeck =
                    BlackjackGame.deck;

                const deckWasReplaced =
                    currentDeck !==
                    previousDeck;

                const automaticShuffle =
                    previousLength < 40 &&
                    deckWasReplaced;

                if (automaticShuffle) {
                    this.resetCount(true);
                }

                return result;
            };
    },

    patchPlayerCard() {
        const originalGiveCardToPlayer =
            BlackjackGame
                .giveCardToPlayer
                .bind(BlackjackGame);

        BlackjackGame.giveCardToPlayer =
            async (...argumentsList) => {
                const card =
                    await originalGiveCardToPlayer(
                        ...argumentsList
                    );

                this.countCard(card);
                this.render();

                return card;
            };
    },

    patchDealerCard() {
        const originalGiveCardToDealer =
            BlackjackGame
                .giveCardToDealer
                .bind(BlackjackGame);

        BlackjackGame.giveCardToDealer =
            async (...argumentsList) => {
                const card =
                    await originalGiveCardToDealer(
                        ...argumentsList
                    );

                if (
                    card &&
                    !card.hidden
                ) {
                    this.countCard(card);
                }

                this.render();

                return card;
            };
    },

    patchDealerReveal() {
        const originalRevealDealerCard =
            BlackjackGame
                .revealDealerCard
                .bind(BlackjackGame);

        BlackjackGame.revealDealerCard =
            (...argumentsList) => {
                const previouslyHiddenCards =
                    BlackjackGame.dealerCards
                        .filter(
                            card =>
                                card &&
                                card.hidden
                        )
                        .slice();

                const result =
                    originalRevealDealerCard(
                        ...argumentsList
                    );

                for (
                    const card
                    of previouslyHiddenCards
                ) {
                    this.countCard(card);
                }

                this.render();

                return result;
            };
    },

    patchInterfaceUpdate() {
        const originalUpdateInterface =
            BlackjackGame
                .updateInterface
                .bind(BlackjackGame);

        BlackjackGame.updateInterface =
            (...argumentsList) => {
                const result =
                    originalUpdateInterface(
                        ...argumentsList
                    );

                this.render();

                return result;
            };
    },

    countCard(card) {
        if (!card) {
            return;
        }

        const cardId =
            card.id ||
            `${card.rank}-${card.suit}-${Math.random()}`;

        if (
            this.countedCardIds.has(
                cardId
            )
        ) {
            return;
        }

        this.runningCount +=
            this.getHiLoValue(card);

        this.countedCardIds.add(
            cardId
        );

        this.animateValues();
    },

    getHiLoValue(card) {
        if (!card) {
            return 0;
        }

        const rank =
            String(card.rank);

        if (
            rank === "2" ||
            rank === "3" ||
            rank === "4" ||
            rank === "5" ||
            rank === "6"
        ) {
            return 1;
        }

        if (
            rank === "7" ||
            rank === "8" ||
            rank === "9"
        ) {
            return 0;
        }

        return -1;
    },

    getDecksRemaining() {
        const cardsRemaining =
            Array.isArray(
                BlackjackGame.deck
            )
                ? BlackjackGame.deck.length
                : 0;

        return Math.max(
            cardsRemaining / 52,
            0.25
        );
    },

    getTrueCount() {
        return (
            this.runningCount /
            this.getDecksRemaining()
        );
    },

    resetCount(showMessage = false) {
        this.runningCount = 0;
        this.countedCardIds.clear();

        this.render();

        if (
            showMessage &&
            typeof UI !== "undefined" &&
            typeof UI.showToast ===
                "function"
        ) {
            UI.showToast(
                "Kartenschuh neu gemischt – Count auf 0 zurückgesetzt."
            );
        }
    },

    render() {
        if (
            !this.runningValue ||
            !this.trueValue ||
            !this.decksValue
        ) {
            return;
        }

        const trueCount =
            this.getTrueCount();

        const decksRemaining =
            this.getDecksRemaining();

        this.runningValue.textContent =
            this.formatSigned(
                this.runningCount,
                0
            );

        this.trueValue.textContent =
            this.formatSigned(
                trueCount,
                1
            );

        this.decksValue.textContent =
            decksRemaining.toFixed(1);

        this.applyValueColor(
            this.runningValue,
            this.runningCount
        );

        this.applyValueColor(
            this.trueValue,
            trueCount
        );
    },

    applyValueColor(
        element,
        value
    ) {
        element.classList.remove(
            "countPositive",
            "countNegative",
            "countNeutral"
        );

        if (value > 0.05) {
            element.classList.add(
                "countPositive"
            );

            return;
        }

        if (value < -0.05) {
            element.classList.add(
                "countNegative"
            );

            return;
        }

        element.classList.add(
            "countNeutral"
        );
    },

    formatSigned(
        value,
        decimals
    ) {
        const safeValue =
            Math.abs(value) < 0.05
                ? 0
                : value;

        const formatted =
            safeValue.toFixed(
                decimals
            );

        if (safeValue > 0) {
            return `+${formatted}`;
        }

        return formatted;
    },

    animateValues() {
        const elements = [
            this.runningValue,
            this.trueValue
        ];

        for (
            const element
            of elements
        ) {
            if (!element) {
                continue;
            }

            element.classList.remove(
                "countChanged"
            );

            void element.offsetWidth;

            element.classList.add(
                "countChanged"
            );
        }
    },

    togglePanel() {
        this.collapsed =
            !this.collapsed;

        this.panel.classList.toggle(
            "countCollapsed",
            this.collapsed
        );

        this.toggleButton.textContent =
            this.collapsed
                ? "COUNT ZEIGEN"
                : "COUNT AUSBLENDEN";
    }
};

function startBlackjackCountExtension() {
    BlackjackCountExtension.initialize();
}

if (
    document.readyState === "loading"
) {
    document.addEventListener(
        "DOMContentLoaded",
        startBlackjackCountExtension
    );
} else {
    startBlackjackCountExtension();
}
