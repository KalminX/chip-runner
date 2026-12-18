import { settings } from "./settings.js";

let audioCtx = null;

function getCtx() {
    if (!audioCtx) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        audioCtx = new AudioContext();
    }
    if (audioCtx.state === "suspended") {
        audioCtx.resume();
    }
    return audioCtx;
}

function playTone(freq, endFreq, duration, type = "square", volume = 0.12, delay = 0) {
    if (!settings.sfxEnabled || settings.volume <= 0) return;

    const ctx = getCtx();
    const now = ctx.currentTime + delay;
    const scaledVolume = Math.max(0.001, volume * settings.volume);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    }

    gain.gain.setValueAtTime(scaledVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration);
}

export function playJump() {
    playTone(220, 560, 0.14, "square", 0.1);
}

export function playChip() {
    playTone(987, 987, 0.08, "square", 0.1, 0);      // B5
    playTone(1318, 1318, 0.18, "square", 0.1, 0.07); // E6
}

export function playCrash() {
    playTone(180, 45, 0.3, "sawtooth", 0.15);
}

export function playWin() {
    const notes = [523, 659, 784, 1046]; // C5, E5, G5, C6
    notes.forEach((freq, i) => {
        playTone(freq, freq, 0.16, "square", 0.1, i * 0.1);
    });
}

// --- Background Ambience ---
const BASE_AMBIENCE_VOL = 0.35;
const ambience = new Audio("./audio/ambience.mp3");
ambience.loop = true;
ambience.volume = BASE_AMBIENCE_VOL * settings.volume;

let ambienceStarted = false;

export function syncAudioVolume() {
    ambience.volume = BASE_AMBIENCE_VOL * settings.volume;
}

export function startAmbience() {
    if (ambienceStarted) return;
    syncAudioVolume();
    ambience
        .play()
        .then(() => {
            ambienceStarted = true;
        })
        .catch(() => {
            // Browser blocked autoplay; will retry on the next user interaction
        });
}

export function toggleAmbience() {
    if (ambience.paused) {
        syncAudioVolume();
        ambience.play().catch(() => { });
        return true; // playing
    } else {
        ambience.pause();
        return false; // muted
    }
}
