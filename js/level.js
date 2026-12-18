export const levelWidth = 2600;

export const playerSpawn = {
    x: 36,
    y: 344,
    w: 16,
    h: 26,
};

export const goal = {
    x: 2510,
    y: 154,
    w: 36,
    h: 56,
};

export const platforms = [
    { x: 0, y: 370, w: 180, h: 14 }, // Extends from the left edge
    { x: 240, y: 330, w: 140, h: 14 },
    { x: 450, y: 280, w: 180, h: 14 },
    { x: 700, y: 340, w: 130, h: 14 },
    { x: 900, y: 290, w: 200, h: 14 },
    { x: 1170, y: 230, w: 110, h: 14 },
    { x: 1350, y: 185, w: 150, h: 14 },
    { x: 1580, y: 250, w: 220, h: 14 },
    { x: 1870, y: 320, w: 140, h: 14 },
    { x: 2080, y: 260, w: 190, h: 14 },
    { x: 2340, y: 210, w: 260, h: 14 }, // Goal platform extending to the right edge
];

export const initialChips = [
    { x: 304, y: 296 },
    { x: 758, y: 306 },
    { x: 994, y: 235 },
    { x: 1419, y: 150 },
    { x: 1934, y: 286 },
    { x: 2169, y: 205 },
    { x: 2410, y: 176 },
];

export const initialEnemies = [
    // Ground patrol drones
    { type: "ground", x: 470, y: 264, w: 18, h: 16, minX: 452, maxX: 610, dir: 1 },
    { type: "ground", x: 720, y: 324, w: 18, h: 16, minX: 702, maxX: 810, dir: -1 },
    { type: "ground", x: 960, y: 274, w: 18, h: 16, minX: 902, maxX: 1080, dir: -1 },
    { type: "ground", x: 1380, y: 169, w: 18, h: 16, minX: 1352, maxX: 1480, dir: 1 },
    { type: "ground", x: 1650, y: 234, w: 18, h: 16, minX: 1582, maxX: 1780, dir: 1 },
    { type: "ground", x: 1900, y: 304, w: 18, h: 16, minX: 1872, maxX: 1990, dir: -1 },
    { type: "ground", x: 2140, y: 244, w: 18, h: 16, minX: 2082, maxX: 2250, dir: -1 },

    // Winged flying sentinels
    { type: "flyer", x: 580, y: 195, baseY: 195, w: 24, h: 16, minX: 540, maxX: 760, dir: 1, amplitude: 24, freq: 3.2, phase: 0 },
    { type: "flyer", x: 1120, y: 155, baseY: 155, w: 24, h: 16, minX: 1060, maxX: 1310, dir: -1, amplitude: 28, freq: 3.6, phase: 1.4 },
    { type: "flyer", x: 1720, y: 165, baseY: 165, w: 24, h: 16, minX: 1640, maxX: 1920, dir: 1, amplitude: 26, freq: 3.0, phase: 2.8 },
    { type: "flyer", x: 2260, y: 135, baseY: 135, w: 24, h: 16, minX: 2200, maxX: 2440, dir: -1, amplitude: 22, freq: 3.8, phase: 4.1 },
];
