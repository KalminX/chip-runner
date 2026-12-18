import { NEON } from "./config.js";
import { settings } from "./settings.js";

// Low-resolution offscreen canvas for 60 FPS Perlin & Voronoi noise
const NOISE_W = 100;
const NOISE_H = 56;
const noiseCanvas = document.createElement("canvas");
noiseCanvas.width = NOISE_W;
noiseCanvas.height = NOISE_H;
const noiseCtx = noiseCanvas.getContext("2d");
const noiseImage = noiseCtx.createImageData(NOISE_W, NOISE_H);

// --- 1. Classic Parallax Grid ---
function drawGrid(ctx, canvas, cameraX) {
    const spacing = 48;
    const offsetX = -(cameraX * 0.35) % spacing;

    ctx.strokeStyle = "rgba(57, 255, 20, 0.08)";
    ctx.lineWidth = 1;
    ctx.beginPath();

    for (let x = offsetX; x < canvas.width; x += spacing) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
    }
    for (let y = 0; y < canvas.height; y += spacing) {
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
    }
    ctx.stroke();
}

// --- 2. Drifting Particle Field ---
const bgParticles = Array.from({ length: 65 }, (_, i) => ({
    x: (i * 137.5) % 800,
    y: (i * 73.1) % 450,
    depth: 0.15 + (i % 5) * 0.12,
    size: 1 + (i % 3),
    speedY: -8 - (i % 4) * 5,
}));

function drawParticleField(ctx, canvas, cameraX, timeMs) {
    const t = timeMs / 1000;
    ctx.save();
    ctx.fillStyle = NEON;

    for (const p of bgParticles) {
        let sx = (p.x - cameraX * p.depth) % canvas.width;
        if (sx < 0) sx += canvas.width;

        let sy = (p.y + t * p.speedY) % canvas.height;
        if (sy < 0) sy += canvas.height;

        ctx.globalAlpha = 0.15 + p.depth * 0.55;
        ctx.fillRect(Math.round(sx), Math.round(sy), p.size, p.size);
    }
    ctx.restore();
}

// --- 3. 2D Perlin Noise ---
const perm = new Uint8Array(512);
(() => {
    const p = Array.from({ length: 256 }, (_, i) => i);
    for (let i = 255; i > 0; i--) {
        const j = (i * 16807) % (i + 1);
        [p[i], p[j]] = [p[j], p[i]];
    }
    for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
})();

function fade(t) {
    return t * t * t * (t * (t * 6 - 15) + 10);
}

function lerp(a, b, t) {
    return a + t * (b - a);
}

function grad(hash, x, y) {
    const h = hash & 3;
    const u = h < 2 ? x : y;
    const v = h < 2 ? y : x;
    return ((h & 1) === 0 ? u : -u) + ((h & 2) === 0 ? v : -v);
}

function perlin2D(x, y) {
    const X = Math.floor(x) & 255;
    const Y = Math.floor(y) & 255;
    const xf = x - Math.floor(x);
    const yf = y - Math.floor(y);
    const u = fade(xf);
    const v = fade(yf);

    const aa = perm[perm[X] + Y];
    const ab = perm[perm[X] + Y + 1];
    const ba = perm[perm[X + 1] + Y];
    const bb = perm[perm[X + 1] + Y + 1];

    const x1 = lerp(grad(aa, xf, yf), grad(ba, xf - 1, yf), u);
    const x2 = lerp(grad(ab, xf, yf - 1), grad(bb, xf - 1, yf - 1), u);
    return (lerp(x1, x2, v) + 1) * 0.5; // Normalized 0..1
}

function drawPerlin(ctx, canvas, cameraX, timeMs) {
    const data = noiseImage.data;
    const t = timeMs * 0.00035;
    const scrollX = cameraX * 0.006;

    let idx = 0;
    for (let y = 0; y < NOISE_H; y++) {
        const ny = y * 0.08 + t;
        for (let x = 0; x < NOISE_W; x++) {
            const nx = x * 0.08 + scrollX;
            const n = perlin2D(nx, ny);
            const intensity = Math.pow(n, 2.2);

            data[idx++] = Math.floor(intensity * 25);  // R
            data[idx++] = Math.floor(intensity * 135); // G (neon green tint)
            data[idx++] = Math.floor(intensity * 15);  // B
            data[idx++] = 255;                         // A
        }
    }

    noiseCtx.putImageData(noiseImage, 0, 0);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(noiseCanvas, 0, 0, canvas.width, canvas.height);
    ctx.restore();
}

// --- 4. Animated Voronoi Cells ---
const voronoiSeeds = Array.from({ length: 14 }, (_, i) => ({
    px: (i * 1.7) % (Math.PI * 2),
    py: (i * 2.3) % (Math.PI * 2),
    sx: 0.25 + (i % 5) * 0.08,
    sy: 0.2 + (i % 4) * 0.09,
}));

function drawVoronoi(ctx, canvas, cameraX, timeMs) {
    const data = noiseImage.data;
    const t = timeMs * 0.001;
    const shiftX = (cameraX * 0.03) % NOISE_W;

    // Update moving cell centers
    const pts = voronoiSeeds.map((s) => {
        let x = (0.5 + 0.45 * Math.sin(t * s.sx + s.px)) * NOISE_W - shiftX;
        if (x < 0) x += NOISE_W;
        const y = (0.5 + 0.45 * Math.cos(t * s.sy + s.py)) * NOISE_H;
        return { x, y };
    });

    let idx = 0;
    for (let y = 0; y < NOISE_H; y++) {
        for (let x = 0; x < NOISE_W; x++) {
            let minDist1 = 99999;
            let minDist2 = 99999;

            for (let i = 0; i < pts.length; i++) {
                let dx = Math.abs(x - pts[i].x);
                if (dx > NOISE_W * 0.5) dx = NOISE_W - dx; // Seamless horizontal wrap
                const dy = y - pts[i].y;
                const d = dx * dx + dy * dy;

                if (d < minDist1) {
                    minDist2 = minDist1;
                    minDist1 = d;
                } else if (d < minDist2) {
                    minDist2 = d;
                }
            }

            // Highlight cell edges (difference between 2nd closest and closest point)
            const edge = Math.sqrt(minDist2) - Math.sqrt(minDist1);
            const glow = Math.max(0, 1 - edge * 0.28);

            data[idx++] = Math.floor(glow * 20);
            data[idx++] = Math.floor(glow * 120);
            data[idx++] = Math.floor(glow * 15);
            data[idx++] = 255;
        }
    }

    noiseCtx.putImageData(noiseImage, 0, 0);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(noiseCanvas, 0, 0, canvas.width, canvas.height);
    ctx.restore();
}

export function drawBackground(ctx, canvas, cameraX, timeMs) {
    switch (settings.backgroundType) {
        case "particles":
            drawParticleField(ctx, canvas, cameraX, timeMs);
            break;
        case "perlin":
            drawPerlin(ctx, canvas, cameraX, timeMs);
            break;
        case "voronoi":
            drawVoronoi(ctx, canvas, cameraX, timeMs);
            break;
        case "grid":
        default:
            drawGrid(ctx, canvas, cameraX);
            break;
    }
}
