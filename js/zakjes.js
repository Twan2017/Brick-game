// Hoogste nummer op de zakjes in de doos, zoals gemeld in recensies (Brickset, The Brothers Brick, New Elementary,
// Brick Architect, Bricks for Bricks, The Brick Fan). Staat een set er niet bij, dan is het aantal onbekend: er wordt niets geschat.
const BEKEND = { 10252: 3, 10260: 5, 10270: 8, 10276: 40, 10278: 14, 10283: 17, 10294: 46, 10307: 74, 10316: 49, 10326: 33, 10341: 27, 10350: 20, 21061: 34, 21309: 12, 21318: 19, 21325: 14, 71043: 37, 75054: 7, 75192: 17, 75313: 18, 75331: 36, 75367: 48, 76269: 39, 910008: 22 };
export const zakjes = num => (num.endsWith('-1') ? BEKEND[num.slice(0, -2)] || 0 : 0);
