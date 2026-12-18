import { playerSpawn, initialChips, initialEnemies } from "./level.js";
import { initInput } from "./input.js";
import { updatePhysics } from "./physics.js";
import { canvas, render } from "./renderer.js";
import {
    updateChips,
    updateTimer,
    showOverlay,
    hideOverlay,
    initSettingsUI,
} from "./ui.js";
import { playChip, playCrash, playWin } from "./sound.js";
import { updateParticles, clearParticles } from "./particles.js";

const STORAGE_KEY = "chipRunner_chips";

const game = {
    player: null,
    chips: [],
    enemies: [],
    collected: 0,
    elapsed: 0,
    cameraX: 0,
    state: "playing", // "playing" | "dead" | "won"
};

let isPaused = false;
let lastTime = 0;

function saveChips() {
    const collectedStates = game.chips.map((c) => c.collected);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(collectedStates));
}

function loadSavedChips() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length === initialChips.length) {
            return parsed;
        }
    } catch {
        // Ignore corrupted storage data
    }
    return null;
}

function resetGame() {
    const savedStates = loadSavedChips();
    const allCollected = savedStates && savedStates.every(Boolean);

    if (allCollected) {
        localStorage.removeItem(STORAGE_KEY);
    }

    game.player = {
        ...playerSpawn,
        vx: 0,
        vy: 0,
        facing: 1,
        walkTimer: 0,
        onGround: false,
        coyoteTimer: 0,
    };

    game.chips = initialChips.map((c, index) => ({
        x: c.x,
        y: c.y,
        w: 12,
        h: 12,
        collected: savedStates && !allCollected ? Boolean(savedStates[index]) : false,
    }));

    game.enemies = initialEnemies.map((e) => ({ ...e }));

    game.collected = game.chips.filter((c) => c.collected).length;
    game.elapsed = 0;
    game.cameraX = 0;
    game.state = "playing";

    clearParticles();
    updateChips(game.collected, game.chips.length);
    updateTimer(0);
    hideOverlay();
}

function update(dt) {
    if (isPaused) return;

    // Keep particles animating even on death/win screens
    updateParticles(dt);

    if (game.state !== "playing") return;

    game.elapsed += dt;
    updateTimer(game.elapsed);

    const result = updatePhysics(game, dt, canvas.width, canvas.height);

    if (result.died) {
        playCrash();
        showOverlay("SYSTEM CRASH", "PRESS R TO RETRY");
        return;
    }

    if (result.chipCollected) {
        playChip();
        saveChips();
        updateChips(game.collected, game.chips.length);
    }

    if (result.won) {
        playWin();
        showOverlay(
            "SECTOR CLEARED",
            `TIME: ${game.elapsed.toFixed(2)}s | CHIPS: ${game.collected}/${game.chips.length} — PRESS R TO PLAY AGAIN`
        );
    }
}

function loop(timestamp) {
    const dt = Math.min((timestamp - lastTime) / 1000, 0.05);
    lastTime = timestamp;

    update(dt);
    render(game, timestamp);

    requestAnimationFrame(loop);
}

initInput(resetGame);
initSettingsUI((modalOpen) => {
    isPaused = modalOpen;
});
resetGame();

requestAnimationFrame((t) => {
    lastTime = t;
    loop(t);
});
