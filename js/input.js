import { startAmbience, toggleAmbience } from "./sound.js";

const keys = new Set();

const PREVENT_DEFAULT_KEYS = new Set([
    "ArrowUp",
    "ArrowDown",
    "ArrowLeft",
    "ArrowRight",
    "Space",
]);

function bindTouchButton(element, virtualKey) {
    if (!element) return;

    const press = (e) => {
        e.preventDefault();
        keys.add(virtualKey);
        element.classList.add("active");
    };

    const release = (e) => {
        e.preventDefault();
        keys.delete(virtualKey);
        element.classList.remove("active");
    };

    element.addEventListener("pointerdown", press);
    element.addEventListener("pointerup", release);
    element.addEventListener("pointercancel", release);
    element.addEventListener("pointerleave", release);
}

export function initInput(onReset) {
    const resetBtn = document.getElementById("reset-btn");

    // Unlock and start background ambience on the first user interaction
    const unlockAudio = () => startAmbience();
    window.addEventListener("keydown", unlockAudio, { once: true });
    window.addEventListener("pointerdown", unlockAudio, { once: true });

    window.addEventListener("keydown", (e) => {
        if (PREVENT_DEFAULT_KEYS.has(e.code)) {
            e.preventDefault();
        }
        if (e.code === "KeyR") {
            onReset();
            return;
        }
        if (e.code === "KeyM") {
            toggleAmbience();
            return;
        }
        keys.add(e.code);
    });

    window.addEventListener("keyup", (e) => {
        keys.delete(e.code);
    });

    window.addEventListener("blur", () => {
        keys.clear();
    });

    resetBtn.addEventListener("click", onReset);

    bindTouchButton(document.getElementById("btn-left"), "TouchLeft");
    bindTouchButton(document.getElementById("btn-right"), "TouchRight");
    bindTouchButton(document.getElementById("btn-jump"), "TouchJump");
}

export function isMovingLeft() {
    return keys.has("ArrowLeft") || keys.has("KeyA") || keys.has("TouchLeft");
}

export function isMovingRight() {
    return keys.has("ArrowRight") || keys.has("KeyD") || keys.has("TouchRight");
}

export function isJumpPressed() {
    return (
        keys.has("ArrowUp") ||
        keys.has("KeyW") ||
        keys.has("Space") ||
        keys.has("TouchJump")
    );
}
