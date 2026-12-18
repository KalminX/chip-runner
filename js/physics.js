import {
    GRAVITY,
    MOVE_SPEED,
    JUMP_FORCE,
    SPIKE_HEIGHT,
    COYOTE_TIME,
    ENEMY_SPEED,
    FLYER_SPEED,
} from "./config.js";
import { levelWidth, platforms, goal } from "./level.js";
import { isMovingLeft, isMovingRight, isJumpPressed } from "./input.js";
import { playJump } from "./sound.js";
import { spawnBurst } from "./particles.js";
import { settings } from "./settings.js";

export function rectsOverlap(a, b) {
    return (
        a.x < b.x + b.w &&
        a.x + a.w > b.x &&
        a.y < b.y + b.h &&
        a.y + a.h > b.y
    );
}

function updateFlyer(enemy, dt, canvasHeight) {
    // Initialize sporadic flight state on first frame
    if (enemy.vx === undefined) {
        enemy.vx = enemy.dir * FLYER_SPEED * 0.6;
        enemy.vy = 0;
        enemy.targetVx = enemy.vx;
        enemy.targetVy = 0;
        enemy.decisionTimer = 0.2 + Math.random() * 0.5;
        enemy.wobbleTime = Math.random() * 10;
    }

    const minY = Math.max(40, enemy.baseY - enemy.amplitude * 1.5);
    const maxY = Math.min(
        canvasHeight - SPIKE_HEIGHT - enemy.h - 24,
        enemy.baseY + enemy.amplitude * 1.5
    );

    enemy.decisionTimer -= dt;
    if (enemy.decisionTimer <= 0) {
        // Pick a random next behavior: brief hover (20%) or sporadic dart (80%)
        if (Math.random() < 0.2) {
            enemy.targetVx = (Math.random() - 0.5) * 30;
            enemy.targetVy = (Math.random() - 0.5) * 30;
            enemy.decisionTimer = 0.25 + Math.random() * 0.35;
        } else {
            // Pick a random point inside the flyer's airspace and dart toward it
            const targetX = enemy.minX + Math.random() * (enemy.maxX - enemy.minX);
            const targetY = minY + Math.random() * (maxY - minY);
            const dx = targetX - enemy.x;
            const dy = targetY - enemy.y;
            const dist = Math.hypot(dx, dy) || 1;

            // Randomize burst speed (0.7x to 1.65x base flyer speed)
            const burstSpeed = FLYER_SPEED * (0.7 + Math.random() * 0.95);
            enemy.targetVx = (dx / dist) * burstSpeed;
            enemy.targetVy = (dy / dist) * burstSpeed;
            enemy.decisionTimer = 0.35 + Math.random() * 0.85;
        }
    }

    // Smoothly steer toward the chosen velocity + slight erratic jitter
    const steer = Math.min(1, dt * 5.5);
    enemy.vx += (enemy.targetVx - enemy.vx) * steer;
    enemy.vy += (enemy.targetVy - enemy.vy) * steer;

    enemy.wobbleTime += dt * 9;
    const jitterY = Math.sin(enemy.wobbleTime) * 18;

    enemy.x += enemy.vx * dt;
    enemy.y += (enemy.vy + jitterY) * dt;

    // Bounce and re-route if hitting airspace boundaries
    if (enemy.x <= enemy.minX) {
        enemy.x = enemy.minX;
        enemy.vx = Math.abs(enemy.vx);
        enemy.targetVx = Math.abs(enemy.targetVx);
    } else if (enemy.x >= enemy.maxX) {
        enemy.x = enemy.maxX;
        enemy.vx = -Math.abs(enemy.vx);
        enemy.targetVx = -Math.abs(enemy.targetVx);
    }

    if (enemy.y <= minY) {
        enemy.y = minY;
        enemy.vy = Math.abs(enemy.vy);
        enemy.targetVy = Math.abs(enemy.targetVy);
    } else if (enemy.y >= maxY) {
        enemy.y = maxY;
        enemy.vy = -Math.abs(enemy.vy);
        enemy.targetVy = -Math.abs(enemy.targetVy);
    }

    // Keep scanner eye facing horizontal movement direction
    if (Math.abs(enemy.vx) > 5) {
        enemy.dir = enemy.vx >= 0 ? 1 : -1;
    }
}

export function updatePhysics(game, dt, canvasWidth, canvasHeight) {
    const { player, chips, enemies } = game;

    // Horizontal movement
    player.vx = 0;
    if (isMovingLeft()) {
        player.vx -= MOVE_SPEED;
        player.facing = -1;
    }
    if (isMovingRight()) {
        player.vx += MOVE_SPEED;
        player.facing = 1;
    }

    player.x += player.vx * dt;
    if (player.x < 0) player.x = 0;
    if (player.x + player.w > levelWidth) player.x = levelWidth - player.w;

    for (const p of platforms) {
        if (rectsOverlap(player, p)) {
            if (player.vx > 0) player.x = p.x - player.w;
            else if (player.vx < 0) player.x = p.x + p.w;
        }
    }

    // Coyote time & jump
    if (player.onGround) {
        player.coyoteTimer = COYOTE_TIME;
    } else {
        player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
    }

    if (isJumpPressed() && player.coyoteTimer > 0) {
        player.vy = JUMP_FORCE;
        player.onGround = false;
        player.coyoteTimer = 0;
        playJump();
        spawnBurst(
            player.x + player.w / 2,
            player.y + player.h,
            settings.playerColor,
            8,
            90
        );
    }

    // Vertical movement & platform collision
    player.vy += GRAVITY * dt;
    player.y += player.vy * dt;
    player.onGround = false;

    for (const p of platforms) {
        if (rectsOverlap(player, p)) {
            if (player.vy > 0) {
                player.y = p.y - player.h;
                player.vy = 0;
                player.onGround = true;
            } else if (player.vy < 0) {
                player.y = p.y + p.h;
                player.vy = 0;
            }
        }
    }

    // Advance run animation when moving on the ground
    if (player.onGround && player.vx !== 0) {
        player.walkTimer += dt * 12;
    } else {
        player.walkTimer = 0;
    }

    // Smooth side-scrolling camera (keeps player slightly left of center to see ahead)
    const targetCameraX = player.x - canvasWidth * 0.35;
    game.cameraX += (targetCameraX - game.cameraX) * Math.min(1, dt * 8);
    game.cameraX = Math.max(0, Math.min(game.cameraX, levelWidth - canvasWidth));

    // Update enemies (ground patrols vs. sporadic flyers) & check player collision
    for (const enemy of enemies) {
        if (enemy.type === "flyer") {
            updateFlyer(enemy, dt, canvasHeight);
        } else {
            enemy.x += enemy.dir * ENEMY_SPEED * dt;
            if (enemy.x <= enemy.minX) {
                enemy.x = enemy.minX;
                enemy.dir = 1;
            } else if (enemy.x >= enemy.maxX) {
                enemy.x = enemy.maxX;
                enemy.dir = -1;
            }
        }

        if (rectsOverlap(player, enemy)) {
            game.state = "dead";
            spawnBurst(
                player.x + player.w / 2,
                player.y + player.h / 2,
                settings.playerColor,
                20,
                220
            );
            return { died: true, chipCollected: false, won: false };
        }
    }

    // Bottom spike hazard collision
    if (player.y + player.h >= canvasHeight - SPIKE_HEIGHT + 4) {
        game.state = "dead";
        spawnBurst(
            player.x + player.w / 2,
            player.y + player.h / 2,
            settings.playerColor,
            20,
            220
        );
        return { died: true, chipCollected: false, won: false };
    }

    // Collectible chips
    let chipCollected = false;
    for (const chip of chips) {
        if (!chip.collected && rectsOverlap(player, chip)) {
            chip.collected = true;
            game.collected++;
            chipCollected = true;
            spawnBurst(
                chip.x + chip.w / 2,
                chip.y + chip.h / 2,
                settings.coinColor,
                14,
                160
            );
        }
    }

    // Goal check
    if (rectsOverlap(player, goal)) {
        game.state = "won";
        return { died: false, chipCollected, won: true };
    }

    return { died: false, chipCollected, won: false };
}
