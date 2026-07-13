"use strict";

/*
    ROYAL BLACKJACK – RUNDENSTATUS-FIX

    Entfernt beim Start einer neuen Runde:
    - GEWONNEN / VERLOREN / PUSH / BLACKJACK Hinweise
    - grüne, rote und blaue Handrahmen
    - alte Ergebniszustände
*/

const BlackjackRoundResetFix = {
    installed: false,

    initialize() {
        if (this.installed) {
            return;
        }

        if (
            typeof BlackjackGame === "undefined" ||
            typeof UI === "undefined"
        ) {
            console.error(
                "Rundenstatus-Fix: BlackjackGame oder UI wurde nicht gefunden."
            );
            return;
        }

        this.patchNewRound();
        this.installed = true;
    },

    patchNewRound() {
        if (BlackjackGame.__roundResetFixPatched) {
            return;
        }

        BlackjackGame.__roundResetFixPatched = true;

        const originalNewRound =
            BlackjackGame.newRound.bind(BlackjackGame);

        BlackjackGame.newRound = (...args) => {
            this.clearOldRoundVisuals();

            const result = originalNewRound(...args);

            this.clearOldRoundVisuals();

            if (
                typeof BlackjackGame.updateInterface === "function"
            ) {
                BlackjackGame.updateInterface();
            }

            return result;
        };
    },

    clearOldRoundVisuals() {
        if (
            typeof UI.clearResultBadges === "function"
        ) {
            UI.clearResultBadges();
        } else {
            document
                .querySelectorAll(".resultBadge")
                .forEach(element => element.remove());
        }

        const handElements = [
            document.getElementById("playerHandOne"),
            document.getElementById("playerHandTwo")
        ];

        for (const handElement of handElements) {
            if (!handElement) {
                continue;
            }

            handElement.classList.remove(
                "winningHand",
                "losingHand",
                "pushHand",
                "finishedHand"
            );
        }
    }
};

function startBlackjackRoundResetFix() {
    BlackjackRoundResetFix.initialize();
}

if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded",
        startBlackjackRoundResetFix
    );
} else {
    startBlackjackRoundResetFix();
}

