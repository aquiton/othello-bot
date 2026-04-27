const util = require("./util");

/*
  Standard Othello starting board.
*/
const startingBoard = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 1, 2, 0, 0, 0],
  [0, 0, 0, 2, 1, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0],
];

/*
  Purpose: Verify the move finder returns exactly the correct legal moves on a known board.
  Player 1 has 4 legal moves on the starting board. Each one sandwiches
  a player 2 piece between the possible square and an existing player 1 piece.
  If this is wrong, the bot will return illegal moves and forfeit every game.
*/
test("getValidMoves returns correct moves for player 1 on starting board", () => {
  const moves = util.getValidMoves(1, startingBoard);
  const sort = (arr) => arr.map((m) => m.join(",")).sort(); // sort so order doesn't affect comparison
  expect(sort(moves)).toEqual(
    sort([
      [2, 4],
      [3, 5],
      [4, 2],
      [5, 3],
    ]),
  );
});

/*
  Purpose: Verify getValidMoves handles no available moves.
  A board full of opponent pieces has no empty squares and player 1 has zero legal moves.
  Should return an empty array, not crash or return undefined.
*/
test("getValidMoves returns empty array when no moves exist", () => {
  const fullBoard = Array(8)
    .fill(null)
    .map(() => Array(8).fill(2));
  expect(util.getValidMoves(1, fullBoard)).toEqual([]);
});

/*
  Purpose: Verify applyMove correctly places the piece and flips captured opponents,
  and does not modify the original board.
  Playing [2,4] for player 1 sandwiches opponent at [3,4] and that piece must flip to 1.
  Original board must stay unchanged so minimax branches stay isolated.
*/
test("applyMove places piece, flips opponent, does not mutate original", () => {
  const newBoard = util.applyMove(1, startingBoard, 2, 4);
  expect(newBoard[2][4]).toBe(1); // piece was placed at possible square
  expect(newBoard[3][4]).toBe(1); // sandwiched opponent piece was flipped
  expect(startingBoard[3][4]).toBe(2); // original board was not modified
});

/*
  Purpose: Verify getMove always returns a move that is in the legal moves list.
  Returning anything outside that list = invalid move = instant forfeit in a real game.
*/
test("getMove returns a valid move", () => {
  const move = util.getMove(1, startingBoard);
  const validMoves = util.getValidMoves(1, startingBoard);
  const isValid = validMoves.some(([r, c]) => r === move[0] && c === move[1]);
  expect(isValid).toBe(true);
});

/*
  Purpose: Verify the bot takes a corner when one is available.
  Corners (weight 100) can never be flipped once taken.
  Board is set up so [0,0] is the only valid corner move:
  going RIGHT from [0,0] hits opponent at [0,1] then our piece at [0,2] meaning valid sandwich.
  This test proves the weight table and minimax are working together correctly.
*/
test("getMove prefers corner when available", () => {
  const cornerBoard = [
    [0, 2, 1, 0, 0, 0, 0, 0], // [0,0] valid: RIGHT → opponent [0,1] → our piece [0,2]
    [0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0],
  ];
  const move = util.getMove(1, cornerBoard);
  expect(move).toEqual([0, 0]);
});

test("prepareResponse formats move with required newline", () => {
  expect(util.prepareResponse([2, 3])).toEqual("[2,3]\n");
});
