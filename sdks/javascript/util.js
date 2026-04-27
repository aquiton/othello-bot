const DIRECTIONS = [
  [-1, -1], // TOP LEFT
  [-1, 0], // TOP
  [-1, 1], // TOP RIGHT
  [0, -1], // LEFT
  [0, 1], // RIGHT
  [1, -1], // BOTTOM LEFT
  [1, 0], // BOTTOM
  [1, 1], // BOTTOM RIGHT
];

// Every square has a strategic value.
// Corners (100) can never be flipped once taken (most valuable).
// Squares next to corners are negative (playing there hands opponent easy corner access).
// Edges are positive. Center squares are neutral (1).
const WEIGHT_TABLE = [
  [100, -20, 10, 5, 5, 10, -20, 100],
  [-20, -40, -5, -5, -5, -5, -40, -20],
  [10, -5, 1, 1, 1, 1, -5, 10],
  [5, -5, 1, 1, 1, 1, -5, 5],
  [5, -5, 1, 1, 1, 1, -5, 5],
  [10, -5, 1, 1, 1, 1, -5, 10],
  [-20, -40, -5, -5, -5, -5, -40, -20],
  [100, -20, 10, 5, 5, 10, -20, 100],
];

// How many turns ahead the bot thinks. Higher = smarter but slower.
const DEPTH = 4;

/*
  Checks if a row/col coordinate is inside the 8x8 board.
  @param {number} row - row index
  @param {number} col - column index
  @returns {boolean} true if on board, false if out of bounds
*/
function isOnBoard(row, col) {
  return row >= 0 && row < 8 && col >= 0 && col < 8;
}

/*
  Checks one direction from a possible square for the sandwich pattern:
  [possible square] → [opponent...opponent] → [my piece]
  If pattern exists, possible square would flip those opponent pieces.
  @param {number} player - current player (1 or 2)
  @param {number[][]} board - current 8x8 board state
  @param {number} row - candidate square row
  @param {number} col - candidate square column
  @param {number} dr - row direction step (-1, 0, or 1)
  @param {number} dc - column direction step (-1, 0, or 1)
  @returns {boolean} true if placing here flips at least one piece in this direction
*/
function hasFlipInDirection(player, board, row, col, dr, dc) {
  const opponent = player === 1 ? 2 : 1;
  let r = row + dr;
  let c = col + dc;
  let hasOpponent = false;

  // Walk forward if we see opponent piece
  while (isOnBoard(r, c) && board[r][c] === opponent) {
    hasOpponent = true;
    r += dr;
    c += dc;
  }

  return hasOpponent && isOnBoard(r, c) && board[r][c] === player;
}

/*
  Checks if placing a piece at [row, col] is a legal move.
  @param {number} player - current player (1 or 2)
  @param {number[][]} board - current 8x8 board state
  @param {number} row - candidate square row
  @param {number} col - candidate square column
  @returns {boolean} true if move is legal
*/
function isValidMove(player, board, row, col) {
  if (board[row][col] !== 0) return false;
  return DIRECTIONS.some(([dr, dc]) =>
    hasFlipInDirection(player, board, row, col, dr, dc),
  );
}

/*
  Scans the entire board and returns all valid moves for the player.
  @param {number} player - current player (1 or 2)
  @param {number[][]} board - current 8x8 board state
  @returns {number[][]} array of [row, col] for all valid moves
*/
function getValidMoves(player, board) {
  const moves = [];
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      if (isValidMove(player, board, row, col)) {
        moves.push([row, col]);
      }
    }
  }
  return moves;
}

/*
  Places a piece at [row, col] and flips all captured opponent pieces in every valid direction.
  Returns a new board — never modifies the original so minimax branches has its own board.
  @param {number} player - player placing the piece (1 or 2)
  @param {number[][]} board - current 8x8 board state
  @param {number} row - row to place piece
  @param {number} col - column to place piece
  @returns {number[][]} new board with piece placed and opponents flipped
*/
function applyMove(player, board, row, col) {
  const opponent = player === 1 ? 2 : 1;
  const newBoard = board.map((r) => [...r]); // copy of original board
  newBoard[row][col] = player;

  for (const [dr, dc] of DIRECTIONS) {
    if (!hasFlipInDirection(player, board, row, col, dr, dc)) continue;

    // Walk this direction and flip every opponent piece until we hit our own
    let r = row + dr;
    let c = col + dc;
    while (isOnBoard(r, c) && newBoard[r][c] === opponent) {
      newBoard[r][c] = player;
      r += dr;
      c += dc;
    }
  }

  return newBoard;
}

/*
  Scores the board from the bots perspective using the weight table.
  Add the weight of every square we own and then subtract the weight of every square opponent owns.
  @param {number} player - the bots player number (1 or 2)
  @param {number[][]} board - board state to evaluate
  @returns {number} score — positive means were winning positionally and negative means were losing
*/
function evaluateBoard(player, board) {
  const opponent = player === 1 ? 2 : 1;
  let score = 0;

  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      if (board[row][col] === player) score += WEIGHT_TABLE[row][col];
      else if (board[row][col] === opponent) score -= WEIGHT_TABLE[row][col];
    }
  }

  return score;
}

/*
  Recursively simulates future moves to find the best achievable score.
  Alternates between maximizing (our turn) and minimizing (opponent's turn) each level.
  At depth 0 or no moves available return the score of the board
  @param {number} player - the bots player number
  @param {number[][]} board - current board state at this level
  @param {number} depth - how many more levels to simulate
  @param {boolean} isMaximizing - true = our turn (pick highest) false = opponents turn (pick lowest)
  @returns {number} best score achievable from this board state
*/
function minimax(player, board, depth, isMaximizing) {
  const currentPlayer = isMaximizing ? player : player === 1 ? 2 : 1;
  const moves = getValidMoves(currentPlayer, board);

  // Base case — no more depth or no moves left, score what we have
  if (depth === 0 || moves.length === 0) {
    return evaluateBoard(player, board);
  }

  if (isMaximizing) {
    let best = -Infinity;
    for (const [row, col] of moves) {
      const newBoard = applyMove(currentPlayer, board, row, col);
      const score = minimax(player, newBoard, depth - 1, false); // opponent goes next
      best = Math.max(best, score);
    }
    return best;
  } else {
    let best = Infinity;
    for (const [row, col] of moves) {
      const newBoard = applyMove(currentPlayer, board, row, col);
      const score = minimax(player, newBoard, depth - 1, true); // our turn next
      best = Math.min(best, score);
    }
    return best;
  }
}

/*
  Entry point.
  Tries every valid move, runs minimax DEPTH turns ahead for each, returns the move with the best final score.
  @param {number} player - the bot's player number (1 or 2)
  @param {number[][]} board - current 8x8 board state from the server
  @returns {number[]} [row, col] of the best move to play
*/
function getMove(player, board) {
  const moves = getValidMoves(player, board);
  let bestScore = -Infinity;
  let bestMove = moves[0];

  for (const [row, col] of moves) {
    const newBoard = applyMove(player, board, row, col);
    const score = minimax(player, newBoard, DEPTH - 1, false); // opponent goes next
    if (score > bestScore) {
      bestScore = score;
      bestMove = [row, col];
    }
  }

  return bestMove;
}

function prepareResponse(move) {
  const response = `${JSON.stringify(move)}\n`;
  console.log(`Sending response ${response}`);
  return response;
}

module.exports = {
  getMove,
  getValidMoves,
  isValidMove,
  applyMove,
  evaluateBoard,
  prepareResponse,
};
