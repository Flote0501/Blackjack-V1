"use strict";

/*
    ROYAL BLACKJACK – KARTENANIMATIONS-FIX

    Verhindert, dass beim Neuzeichnen alle Karten erneut zucken.
    Es wird nur die tatsächlich neu hinzugekommene Karte animiert.
*/

const BlackjackCardAnimationFix = {
    observers: [],
    previousCounts: new Map(),
    installed: false,

    initialize() {
        if (this.installed) {
            return;
        }

        this.injectStyles();

        const containers = [
            document.getElementById("dealerCards"),
            document.getElementById("playerCardsOne"),
            document.getElementById("playerCardsTwo")
        ].filter(Boolean);

        for (const container of containers) {
            this.previousCounts.set(
                container.id,
                container.children.length
            );

            const observer = new MutationObserver(() => {
                this.handleContainerChange(container);
            });

            observer.observe(container, {
                childList: true
            });

            this.observers.push(observer);
        }

        this.installed = true;
    },

    injectStyles() {
        const oldStyle =
            document.getElementById(
                "blackjackCardAnimationFixStyles"
            );

        if (oldStyle) {
            oldStyle.remove();
        }

        const style =
            document.createElement("style");

        style.id =
            "blackjackCardAnimationFixStyles";

        style.textContent = `
            .playingCard {
                animation: none !important;
                will-change: transform, opacity;
                backface-visibility: hidden;
                -webkit-backface-visibility: hidden;
                transform: translateZ(0);
            }

            .playingCard.cardDealSmooth {
                animation:
                    blackjackCardDealSmooth
                    0.42s
                    cubic-bezier(
                        0.18,
                        0.82,
                        0.28,
                        1.18
                    )
                    both !important;
            }

            .playingCard.cardRevealSmooth {
                animation:
                    blackjackCardRevealSmooth
                    0.38s
                    cubic-bezier(
                        0.2,
                        0.75,
                        0.3,
                        1
                    )
                    both !important;
            }

            @keyframes blackjackCardDealSmooth {
                0% {
                    opacity: 0;
                    transform:
                        translate3d(
                            34px,
                            -48px,
                            0
                        )
                        rotate(5deg)
                        scale(0.82);
                }

                55% {
                    opacity: 1;
                    transform:
                        translate3d(
                            -3px,
                            3px,
                            0
                        )
                        rotate(-1deg)
                        scale(1.025);
                }

                100% {
                    opacity: 1;
                    transform:
                        translate3d(
                            0,
                            0,
                            0
                        )
                        rotate(0deg)
                        scale(1);
                }
            }

            @keyframes blackjackCardRevealSmooth {
                0% {
                    opacity: 0.55;
                    transform:
                        perspective(700px)
                        rotateY(88deg)
                        scale(0.96);
                }

                52% {
                    opacity: 1;
                    transform:
                        perspective(700px)
                        rotateY(-5deg)
                        scale(1.015);
                }

                100% {
                    opacity: 1;
                    transform:
                        perspective(700px)
                        rotateY(0deg)
                        scale(1);
                }
            }

            .cardsRow {
                transform: translateZ(0);
                backface-visibility: hidden;
                -webkit-backface-visibility: hidden;
            }
        `;

        document.head.appendChild(style);
    },

    handleContainerChange(container) {
        requestAnimationFrame(() => {
            const currentCount =
                container.children.length;

            const previousCount =
                this.previousCounts.get(
                    container.id
                ) ?? 0;

            const cards = [
                ...container.querySelectorAll(
                    ".playingCard"
                )
            ];

            for (const card of cards) {
                card.classList.remove(
                    "cardDealSmooth",
                    "cardRevealSmooth"
                );
            }

            if (
                currentCount > previousCount &&
                cards.length > 0
            ) {
                const newestCard =
                    cards[cards.length - 1];

                void newestCard.offsetWidth;

                newestCard.classList.add(
                    "cardDealSmooth"
                );
            } else if (
                currentCount === previousCount &&
                cards.length > 0
            ) {
                const lastCard =
                    cards[cards.length - 1];

                const isVisibleCard =
                    !lastCard.classList.contains(
                        "cardBack"
                    );

                const wasPreviouslyBack =
                    container.dataset.lastCardWasBack ===
                    "true";

                if (
                    wasPreviouslyBack &&
                    isVisibleCard
                ) {
                    void lastCard.offsetWidth;

                    lastCard.classList.add(
                        "cardRevealSmooth"
                    );
                }
            }

            const lastCard =
                cards[cards.length - 1];

            container.dataset.lastCardWasBack =
                String(
                    Boolean(
                        lastCard &&
                        lastCard.classList.contains(
                            "cardBack"
                        )
                    )
                );

            this.previousCounts.set(
                container.id,
                currentCount
            );
        });
    }
};

function startBlackjackCardAnimationFix() {
    BlackjackCardAnimationFix.initialize();
}

if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded",
        startBlackjackCardAnimationFix
    );
} else {
    startBlackjackCardAnimationFix();
}

