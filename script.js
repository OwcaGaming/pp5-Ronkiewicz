const gameManager = {
    players: {},
    currentPlayer: null,

    addPlayer(name) {
        if (!name || name.trim() === '') return false;
        if (this.players[name]) return false;

        this.players[name] = {
            stats: {
                wins: 0,
                losses: 0,
                draws: 0,
            },
        };
        this.saveAllPlayers();
        return true;
    },

    switchPlayer(name) {
        if (!this.players[name]) return false;
        this.currentPlayer = name;
        this.saveAllPlayers();
        return true;
    },

    getCurrentStats() {
        if (!this.currentPlayer || !this.players[this.currentPlayer]) {
            return { wins: 0, losses: 0, draws: 0 };
        }
        return this.players[this.currentPlayer].stats;
    },

    recordResult(outcome) {
        if (!this.currentPlayer) return;
        const stats = this.players[this.currentPlayer].stats;
        if (outcome === 'win') {
            stats.wins++;
        } else if (outcome === 'lose') {
            stats.losses++;
        } else if (outcome === 'draw') {
            stats.draws++;
        }
        this.saveAllPlayers();
    },

    saveAllPlayers() {
        const data = {
            players: this.players,
            currentPlayer: this.currentPlayer,
        };
        localStorage.setItem('blackjackGameData', JSON.stringify(data));
    },

    loadAllPlayers() {
        const saved = localStorage.getItem('blackjackGameData');
        if (saved) {
            const data = JSON.parse(saved);
            this.players = data.players || {};
            this.currentPlayer = data.currentPlayer;
        }
    },

    getAllPlayers() {
        return Object.keys(this.players);
    },

    getLeaderboard() {
        return Object.entries(this.players)
            .map(([name, data]) => ({
                name,
                ...data.stats,
                total: data.stats.wins + data.stats.losses + data.stats.draws,
                winRate:
                    data.stats.wins + data.stats.losses + data.stats.draws > 0
                        ? (
                              (data.stats.wins /
                                  (data.stats.wins +
                                      data.stats.losses +
                                      data.stats.draws)) *
                              100
                          ).toFixed(1)
                        : 0,
            }))
            .sort((a, b) => b.wins - a.wins);
    },
};

const game = {
    deck: [],
    myCards: [],
    dealerCards: [],
    myScore: 0,
    dealerScore: 0,
    status: 'waiting',
};

const SUITS = ['♠', '♥', '♦', '♣'];

const RANKS = [
    'A',
    '2',
    '3',
    '4',
    '5',
    '6',
    '7',
    '8',
    '9',
    '10',
    'J',
    'Q',
    'K',
];

const cardValues = {
    A: 11,
    2: 2,
    3: 3,
    4: 4,
    5: 5,
    6: 6,
    7: 7,
    8: 8,
    9: 9,
    10: 10,
    J: 10,
    Q: 10,
    K: 10,
};

function makeDeck() {
    let newDeck = [];

    for (let i = 0; i < SUITS.length; i++) {
        let suit = SUITS[i];
        for (let j = 0; j < RANKS.length; j++) {
            let rank = RANKS[j];
            let card = {
                suit: suit,
                rank: rank,
                value: cardValues[rank],
            };
            newDeck.push(card);
        }
    }

    return shuffleCards(newDeck);
}

function shuffleCards(deckToShuffle) {
    for (let i = deckToShuffle.length - 1; i > 0; i--) {
        let randomIndex = Math.floor(Math.random() * (i + 1));

        let temp = deckToShuffle[i];
        deckToShuffle[i] = deckToShuffle[randomIndex];
        deckToShuffle[randomIndex] = temp;
    }

    return deckToShuffle;
}

function getScore(hand) {
    let total = 0;
    let numAces = 0;

    for (let i = 0; i < hand.length; i++) {
        let card = hand[i];
        if (card.rank === 'A') {
            numAces = numAces + 1;
            total = total + 11;
        } else {
            total = total + card.value;
        }
    }

    while (total > 21 && numAces > 0) {
        total = total - 10;
        numAces = numAces - 1;
    }

    return total;
}

function makeCardElement(card, hidden) {
    let cardDiv = document.createElement('div');
    cardDiv.className = 'card';

    if (hidden === true) {
        cardDiv.className = 'card hidden';
        cardDiv.textContent = '?';
    } else {
        cardDiv.textContent = card.rank + ' ' + card.suit;
    }

    return cardDiv;
}

function updateScreen() {
    let playerCardsDiv = document.getElementById('player-cards');
    playerCardsDiv.innerHTML = '';

    for (let i = 0; i < game.myCards.length; i++) {
        let card = game.myCards[i];
        let cardElement = makeCardElement(card, false);
        playerCardsDiv.appendChild(cardElement);
    }

    let dealerCardsDiv = document.getElementById('dealer-cards');
    dealerCardsDiv.innerHTML = '';

    for (let i = 0; i < game.dealerCards.length; i++) {
        let card = game.dealerCards[i];
        let hideThisCard = i === 0 && game.status === 'playing';
        let cardElement = makeCardElement(card, hideThisCard);
        dealerCardsDiv.appendChild(cardElement);
    }

    game.myScore = getScore(game.myCards);
    document.getElementById('player-score').textContent = game.myScore;

    if (game.status === 'playing') {
        let visibleDealerCards = game.dealerCards.slice(1);
        let dealerScore = getScore(visibleDealerCards);
        document.getElementById('dealer-score').textContent =
            dealerScore + ' + ?';
    } else {
        game.dealerScore = getScore(game.dealerCards);
        document.getElementById('dealer-score').textContent = game.dealerScore;
    }

    showStatus();
}

function showStatus() {
    let statusBox = document.getElementById('status-display');
    statusBox.className = 'status-display';

    if (game.status === 'waiting') {
        statusBox.textContent = 'Click "Deal" to start a new game!';
    } else if (game.status === 'playing') {
        if (game.myScore > 21) {
            statusBox.textContent = 'Bust! You lose!';
            statusBox.classList.add('lose');
            endTheGame('lose');
        } else if (game.myScore === 21) {
            statusBox.textContent = 'Blackjack! Waiting for dealer...';
        } else {
            statusBox.textContent = 'Your turn - Hit or Stand?';
        }
    } else if (game.status === 'dealerTurn') {
        statusBox.textContent = "Dealer's turn...";
    } else if (game.status === 'finished') {
        determineWinner();
    }
}

function determineWinner() {
    let statusBox = document.getElementById('status-display');
    let playerScore = game.myScore;
    let dealerScore = game.dealerScore;

    let message = '';
    let result = '';

    if (dealerScore > 21) {
        message = 'Dealer busts! You win!';
        result = 'win';
    } else if (
        playerScore === 21 &&
        game.myCards.length === 2 &&
        dealerScore === 21 &&
        game.dealerCards.length === 2
    ) {
        message = 'Both blackjack - Dealer wins';
        result = 'lose';
    } else if (playerScore === 21 && game.myCards.length === 2) {
        message = 'Blackjack! You win!';
        result = 'win';
    } else if (dealerScore === 21 && game.dealerCards.length === 2) {
        message = 'Dealer Blackjack! You lose!';
        result = 'lose';
    } else if (playerScore > dealerScore) {
        message = 'You win!';
        result = 'win';
    } else if (dealerScore > playerScore) {
        message = 'Dealer wins!';
        result = 'lose';
    } else {
        message = "It's a draw!";
        result = 'draw';
    }

    statusBox.textContent = message;
    statusBox.classList.remove('win');
    statusBox.classList.remove('lose');

    if (result === 'win') {
        statusBox.classList.add('win');
    } else if (result === 'lose') {
        statusBox.classList.add('lose');
    }

    gameManager.recordResult(result);
    refreshStatsDisplay();
    updateLeaderboard();
}

async function dealersTurn() {
    game.status = 'dealerTurn';
    updateScreen();

    await sleep(500);

    while (getScore(game.dealerCards) < 17) {
        await sleep(1000);
        let nextCard = game.deck.pop();
        game.dealerCards.push(nextCard);
        updateScreen();
    }

    game.status = 'finished';
    updateScreen();
}

function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

function dealNewGame() {
    if (game.status === 'waiting' || game.status === 'finished') {
        game.deck = makeDeck();
        game.myCards = [];
        game.dealerCards = [];
        game.status = 'playing';

        game.myCards.push(game.deck.pop());
        game.dealerCards.push(game.deck.pop());
        game.myCards.push(game.deck.pop());
        game.dealerCards.push(game.deck.pop());

        updateScreen();

        let dealBtn = document.getElementById('deal-btn');
        let hitBtn = document.getElementById('hit-btn');
        let standBtn = document.getElementById('stand-btn');

        dealBtn.disabled = true;
        hitBtn.disabled = false;
        standBtn.disabled = false;

        if (game.myScore === 21) {
            setTimeout(function () {
                playerStands();
            }, 1000);
        }
    }
}

function playerHits() {
    if (game.status === 'playing') {
        let newCard = game.deck.pop();
        game.myCards.push(newCard);
        updateScreen();
    }
}

function playerStands() {
    if (game.status === 'playing') {
        document.getElementById('hit-btn').disabled = true;
        document.getElementById('stand-btn').disabled = true;

        dealersTurn().then(function () {
            document.getElementById('deal-btn').disabled = false;
        });
    }
}

function endTheGame(outcome) {
    game.status = 'finished';
    document.getElementById('hit-btn').disabled = true;
    document.getElementById('stand-btn').disabled = true;
    document.getElementById('deal-btn').disabled = false;
    gameManager.recordResult(outcome);
    refreshStatsDisplay();
    updateLeaderboard();
}

function saveStatsToStorage() {
    gameManager.saveAllPlayers();
}

function loadStatsFromStorage() {
    gameManager.loadAllPlayers();
    refreshStatsDisplay();
    updateLeaderboard();
}

function recordResult(outcome) {
    gameManager.recordResult(outcome);
}

function refreshStatsDisplay() {
    if (!gameManager.currentPlayer) {
        document.getElementById('stat-wins').textContent = '0';
        document.getElementById('stat-losses').textContent = '0';
        document.getElementById('stat-draws').textContent = '0';
        document.getElementById('stat-streak').textContent = '0';
        return;
    }

    const stats = gameManager.getCurrentStats();
    const totalGames = stats.wins + stats.losses + stats.draws;

    document.getElementById('stat-wins').textContent = stats.wins;
    document.getElementById('stat-losses').textContent = stats.losses;
    document.getElementById('stat-draws').textContent = stats.draws;
    document.getElementById('stat-streak').textContent = totalGames;
}

function updateLeaderboard() {
    const leaderboard = gameManager.getLeaderboard();
    const tbody = document.getElementById('leaderboard-body');

    if (leaderboard.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6">No players yet</td></tr>';
        return;
    }

    tbody.innerHTML = leaderboard
        .map(
            (player) => `
        <tr>
            <td>${player.name}${gameManager.currentPlayer === player.name ? ' (You)' : ''}</td>
            <td>${player.wins}</td>
            <td>${player.losses}</td>
            <td>${player.draws}</td>
            <td>${player.total}</td>
            <td>${player.winRate}%</td>
        </tr>
    `,
        )
        .join('');
}

function updatePlayerSelector() {
    const select = document.getElementById('player-select');
    const currentValue = select.value;

    select.innerHTML = '<option value="">Select a player...</option>';
    gameManager.getAllPlayers().forEach((player) => {
        const option = document.createElement('option');
        option.value = player;
        option.textContent = player;
        if (gameManager.currentPlayer === player) {
            option.selected = true;
        }
        select.appendChild(option);
    });
}

function clearAllStats() {
    if (!gameManager.currentPlayer) {
        alert('Please select a player first');
        return;
    }

    const userSure = confirm(
        `Are you sure you want to reset all statistics for ${gameManager.currentPlayer}?`,
    );

    if (userSure) {
        const stats = gameManager.getCurrentStats();
        stats.wins = 0;
        stats.losses = 0;
        stats.draws = 0;
        gameManager.saveAllPlayers();
        refreshStatsDisplay();
        updateLeaderboard();
    }
}

async function loadGameRules() {
    let rulesList = document.getElementById('rules-list');
    rulesList.innerHTML = '';

    try {
        let response = await fetch('rules.json');
        let rulesData = await response.json();
        let allRules = rulesData.rules;

        for (let i = 0; i < allRules.length; i++) {
            let rule = allRules[i];
            let listItem = document.createElement('li');
            listItem.textContent = rule;
            rulesList.appendChild(listItem);
        }
    } catch (err) {
        rulesList.innerHTML = '<li>Rules not available</li>';
    }
}

document.addEventListener('DOMContentLoaded', function () {
    // Load existing players
    gameManager.loadAllPlayers();
    updatePlayerSelector();
    updateLeaderboard();

    // Player management
    document
        .getElementById('add-player-btn')
        .addEventListener('click', function () {
            const input = document.getElementById('player-input');
            const playerName = input.value.trim();

            if (!playerName) {
                alert('Please enter a player name');
                return;
            }

            if (gameManager.addPlayer(playerName)) {
                input.value = '';
                gameManager.switchPlayer(playerName);
                updatePlayerSelector();
                updateCurrentPlayerDisplay();
                refreshStatsDisplay();
                updateLeaderboard();
                alert(`Welcome, ${playerName}!`);
            } else {
                alert('Player already exists or invalid name');
            }
        });

    document
        .getElementById('player-select')
        .addEventListener('change', function () {
            const playerName = this.value;
            if (playerName && gameManager.switchPlayer(playerName)) {
                updateCurrentPlayerDisplay();
                refreshStatsDisplay();
                updateLeaderboard();
            }
        });

    document
        .getElementById('player-input')
        .addEventListener('keypress', function (e) {
            if (e.key === 'Enter') {
                document.getElementById('add-player-btn').click();
            }
        });

    // Game controls
    document.getElementById('deal-btn').addEventListener('click', dealNewGame);
    document.getElementById('hit-btn').addEventListener('click', playerHits);
    document
        .getElementById('stand-btn')
        .addEventListener('click', playerStands);
    document
        .getElementById('reset-btn')
        .addEventListener('click', clearAllStats);

    loadStatsFromStorage();
    loadGameRules();
});

function updateCurrentPlayerDisplay() {
    const display = document.getElementById('current-player-name');
    if (gameManager.currentPlayer) {
        display.textContent = gameManager.currentPlayer;
    } else {
        display.textContent = 'No player selected';
    }
}
