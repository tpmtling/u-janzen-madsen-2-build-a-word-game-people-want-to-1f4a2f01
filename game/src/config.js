// Tunables for Rung Rush: one place holds every number the game plays by.
export const CONFIG = {
  wordLength: 4,
  roundsPerGame: 5,
  roundSeconds: 90,
  // A ladder rung pays 100 plus the rarity of the letter it changes to.
  baseRungPoints: 100,
  // A rung that uses the round's golden letter pays double.
  goldenMultiplier: 2,
  // Consecutive valid rungs without a miss raise the multiplier, up to x3.
  streakStep: 1,
  maxStreakMultiplier: 3,
  // A hint reveals one valid next rung and costs this many points.
  hintCost: 50,
  // Finishing a round before the clock runs out pays 10 per second left.
  timeBonusPerSecond: 10,
  // Ladders the game deals are this many rungs long (start -> target).
  minLadderLength: 4,
  maxLadderLength: 6,
};
