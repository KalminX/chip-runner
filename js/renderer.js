import { NEON, SPIKE_HEIGHT, SPIKE_WIDTH } from "./config.js";
import { platforms, goal } from "./level.js";
import { settings } from "./settings.js";
import { drawBackground } from "./background.js";
import { drawParticles } from "./particles.js";

export const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

function drawSpikes(cameraX) {
    ctx.fillStyle = NEON;
    const startIndex = Math.floor(cameraX / SPIKE_WIDTH);
    const endIndex = Math.ceil((cameraX + canvas.width) / SPIKE_WIDTH);

    for (let i = startIndex; i <= endIndex; i++) {
        const x = i * SPIKE_WIDTH;
        ctx.beginPath();
        ctx.moveTo(x, canvas.height);
        ctx.lineTo(x + SPIKE_WIDTH / 2, canvas.height - SPIKE_HEIGHT);
        ctx.lineTo(x + SPIKE_WIDTH, canvas.height);
        ctx.closePath();
        ctx.fill();
    }
}

function drawChip(chip, timeMs) {
    const bob = Math.sin(timeMs / 220 + chip.x) * 3;
    const r = chip.w / 2 + 1;
    const cx = chip.x + chip.w / 2;
    const cy = chip.y + chip.h / 2 + bob;
    const coinColor = settings.coinColor;

    ctx.save();
    ctx.shadowColor = coinColor;
    ctx.shadowBlur = 6;

    // Circular coin body with glossy radial highlight
    const grad = ctx.createRadialGradient(
        cx - r * 0.3,
        cy - r * 0.3,
        r * 0.1,
        cx,
        cy,
        r
    );
    grad.addColorStop(0, "#ffffff");
    grad.addColorStop(0.55, coinColor);
    grad.addColorStop(1, "#111111");

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = coinColor;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Sweeping diagonal reflection
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r - 0.5, 0, Math.PI * 2);
    ctx.clip();

    const cycle = (timeMs / 1000 + chip.x * 0.01) % 2.2;
    if (cycle < 0.55) {
        const progress = cycle / 0.55;
        const offset = -r * 2 + progress * r * 4;

        ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(cx + offset - r, cy - r);
        ctx.lineTo(cx + offset + r, cy + r);
        ctx.stroke();
    }
    ctx.restore();

    // Twinkling 4-point glister
    const twinkle = Math.sin(timeMs / 180 + chip.x * 0.5);
    if (twinkle > 0.35) {
        const size = (twinkle - 0.35) * 6;
        const sx = cx + r * 0.55;
        const sy = cy - r * 0.55;

        ctx.fillStyle = "#ffffff";
        ctx.fillRect(sx - size, sy - 0.75, size * 2, 1.5);
        ctx.fillRect(sx - 0.75, sy - size, 1.5, size * 2);
    }

    ctx.restore();
}

function drawGroundEnemy(enemy, timeMs) {
    const x = Math.round(enemy.x);
    const y = Math.round(enemy.y);
    const step = Math.floor(timeMs / 140) % 2;

    // Main drone chassis
    ctx.fillStyle = NEON;
    ctx.fillRect(x + 2, y + 2, enemy.w - 4, 10);

    // Top antennae
    ctx.fillRect(x + 4, y, 2, 2);
    ctx.fillRect(x + enemy.w - 6, y, 2, 2);

    // Animated pixel legs
    ctx.fillRect(x + (step ? 2 : 0), y + 12, 3, 4);
    ctx.fillRect(x + 8, y + 12, 2, 4);
    ctx.fillRect(x + enemy.w - (step ? 5 : 3), y + 12, 3, 4);

    // Visor cutout & glowing scanner eye facing patrol direction
    ctx.fillStyle = "#000000";
    ctx.fillRect(x + 4, y + 5, enemy.w - 8, 4);

    ctx.fillStyle = "#ffffff";
    const eyeX = enemy.dir === 1 ? x + enemy.w - 7 : x + 5;
    ctx.fillRect(eyeX, y + 6, 2, 2);
}

function drawFlyerEnemy(enemy, timeMs) {
    const cx = Math.round(enemy.x + enemy.w / 2);
    const cy = Math.round(enemy.y + enemy.h / 2);
    const flap = Math.sin(timeMs / 75 + (enemy.phase || 0));
    const wingTipY = -10 + flap * 11;
    const midJointY = -4 + flap * 5;

    ctx.save();

    // Articulated left & right energy wings (translucent membrane + neon frame)
    for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(cx + side * 4, cy - 2);
        ctx.lineTo(cx + side * 12, cy + midJointY);
        ctx.lineTo(cx + side * 21, cy + wingTipY);
        ctx.lineTo(cx + side * 15, cy + wingTipY * 0.45 + 5);
        ctx.lineTo(cx + side * 9, cy + 4);
        ctx.closePath();

        ctx.fillStyle = "rgba(57, 255, 20, 0.25)";
        ctx.fill();
        ctx.strokeStyle = NEON;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Inner wing strut for mechanical detail
        ctx.beginPath();
        ctx.moveTo(cx + side * 6, cy);
        ctx.lineTo(cx + side * 15, cy + wingTipY * 0.6 + 2);
        ctx.strokeStyle = "rgba(255, 255, 255, 0.6)";
        ctx.lineWidth = 1;
        ctx.stroke();
    }

    // Sleek armored diamond chassis
    ctx.beginPath();
    ctx.moveTo(cx, cy - 8);
    ctx.lineTo(cx + 8, cy);
    ctx.lineTo(cx + 4, cy + 7);
    ctx.lineTo(cx - 4, cy + 7);
    ctx.lineTo(cx - 8, cy);
    ctx.closePath();
    ctx.fillStyle = NEON;
    ctx.fill();

    // Dark recessed visor
    ctx.fillStyle = "#000000";
    ctx.fillRect(cx - 5, cy - 3, 10, 4);

    // Bright directional scanner eye
    ctx.fillStyle = "#ffffff";
    const eyeX = enemy.dir === 1 ? cx + 1 : cx - 4;
    ctx.fillRect(eyeX, cy - 2, 3, 2);

    // Pulsing thruster core beneath the chassis
    const thrusterH = 2 + Math.floor((Math.sin(timeMs / 50) + 1) * 1.5);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(cx - 1, cy + 7, 2, thrusterH);

    ctx.restore();
}

function drawEnemy(enemy, timeMs) {
    if (enemy.type === "flyer") {
        drawFlyerEnemy(enemy, timeMs);
    } else {
        drawGroundEnemy(enemy, timeMs);
    }
}

function drawGoal(timeMs) {
    const pulse = 0.2 + 0.18 * Math.sin(timeMs / 200);

    // Glowing portal interior
    ctx.fillStyle = `rgba(57, 255, 20, ${pulse})`;
    ctx.fillRect(goal.x + 3, goal.y + 3, goal.w - 6, goal.h - 3);

    // Scrolling energy bars inside the gate
    ctx.fillStyle = NEON;
    const barOffset = (timeMs / 40) % 12;
    for (let y = goal.y + 4 + barOffset; y < goal.y + goal.h - 2; y += 12) {
        ctx.fillRect(goal.x + 5, y, goal.w - 10, 2);
    }

    // Outer frame
    ctx.strokeStyle = NEON;
    ctx.lineWidth = 3;
    ctx.strokeRect(goal.x, goal.y, goal.w, goal.h);

    // Label above the gate
    ctx.font = "bold 11px 'Courier New', monospace";
    ctx.textAlign = "center";
    ctx.fillText("EXIT", goal.x + goal.w / 2, goal.y - 8);
}

function drawPlayer(player) {
    const x = Math.round(player.x);
    const y = Math.round(player.y);
    const isMoving = player.vx !== 0;
    const stride = Math.sin(player.walkTimer);
    const playerColor = settings.playerColor;

    ctx.save();
    ctx.shadowColor = playerColor;
    ctx.shadowBlur = 6;
    ctx.fillStyle = playerColor;

    // Head (8x7 centered)
    ctx.fillRect(x + 4, y, 8, 7);

    // Eye cutout facing movement direction
    ctx.fillStyle = "#000000";
    const eyeX = player.facing === 1 ? x + 9 : x + 5;
    ctx.fillRect(eyeX, y + 2, 2, 2);

    // Torso
    ctx.fillStyle = playerColor;
    ctx.fillRect(x + 4, y + 8, 8, 10);

    // Arms
    if (!player.onGround) {
        ctx.fillRect(x + 1, y + 6, 3, 6);
        ctx.fillRect(x + 12, y + 6, 3, 6);
    } else if (isMoving) {
        const armShift = stride > 0 ? 1 : -1;
        ctx.fillRect(x + 1, y + 9 + armShift, 3, 7);
        ctx.fillRect(x + 12, y + 9 - armShift, 3, 7);
    } else {
        ctx.fillRect(x + 1, y + 9, 3, 8);
        ctx.fillRect(x + 12, y + 9, 3, 8);
    }

    // Legs
    if (!player.onGround) {
        ctx.fillRect(x + 3, y + 18, 4, 6);
        ctx.fillRect(x + 9, y + 18, 4, 4);
    } else if (isMoving) {
        if (stride >= 0) {
            ctx.fillRect(x + 3, y + 18, 4, 8);
            ctx.fillRect(x + 10, y + 18, 4, 5);
        } else {
            ctx.fillRect(x + 2, y + 18, 4, 5);
            ctx.fillRect(x + 9, y + 18, 4, 8);
        }
    } else {
        ctx.fillRect(x + 4, y + 18, 3, 8);
        ctx.fillRect(x + 9, y + 18, 3, 8);
    }

    ctx.restore();
}

export function render(game, timeMs) {
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Selected animated background in screen space
    drawBackground(ctx, canvas, game.cameraX, timeMs);

    // Translate into scrolling world space
    ctx.save();
    ctx.translate(-Math.round(game.cameraX), 0);

    ctx.shadowColor = NEON;
    ctx.shadowBlur = 6;

    // Platforms
    ctx.fillStyle = NEON;
    for (const p of platforms) {
        ctx.fillRect(p.x, p.y, p.w, p.h);
    }

    // Goal gate
    drawGoal(timeMs);

    // Chips
    for (const chip of game.chips) {
        if (!chip.collected) drawChip(chip, timeMs);
    }

    // Enemies, spikes, particles & player
    for (const enemy of game.enemies) {
        drawEnemy(enemy, timeMs);
    }
    drawSpikes(game.cameraX);
    drawParticles(ctx);
    drawPlayer(game.player);

    ctx.shadowBlur = 0;
    ctx.restore();
}
