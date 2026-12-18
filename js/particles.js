import { settings } from "./settings.js";

const particles = [];

export function spawnBurst(x, y, color, count = 12, speed = 150) {
    if (!settings.particlesEnabled) return;

    for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const mag = speed * (0.35 + Math.random() * 0.65);
        const maxLife = 0.25 + Math.random() * 0.35;

        particles.push({
            x,
            y,
            vx: Math.cos(angle) * mag,
            vy: Math.sin(angle) * mag - 40,
            size: 2 + Math.floor(Math.random() * 3),
            color,
            life: maxLife,
            maxLife,
        });
    }
}

export function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.vy += 420 * dt; // Light gravity
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;

        if (p.life <= 0) {
            particles.splice(i, 1);
        }
    }
}

export function drawParticles(ctx) {
    if (!settings.particlesEnabled || particles.length === 0) return;

    ctx.save();
    for (const p of particles) {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }
    ctx.restore();
}

export function clearParticles() {
    particles.length = 0;
}
