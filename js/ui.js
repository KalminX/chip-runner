import { settings, updateSetting, resetSettings } from "./settings.js";
import { syncAudioVolume } from "./sound.js";

const chipsDisplay = document.getElementById("chips-display");
const timerDisplay = document.getElementById("timer-display");
const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlay-title");
const overlaySub = document.getElementById("overlay-sub");

export function updateChips(collected, total) {
    chipsDisplay.textContent = `CHIPS: ${collected}/${total}`;
}

export function updateTimer(elapsed) {
    timerDisplay.textContent = `TIME: ${elapsed.toFixed(2)}`;
}

export function showOverlay(title, subtitle) {
    overlayTitle.textContent = title;
    overlaySub.textContent = subtitle;
    overlay.classList.remove("hidden");
}

export function hideOverlay() {
    overlay.classList.add("hidden");
}

export function initSettingsUI(onToggleModal) {
    const settingsBtn = document.getElementById("settings-btn");
    const closeBtn = document.getElementById("settings-close-btn");
    const resetDefaultsBtn = document.getElementById("settings-reset-btn");
    const modal = document.getElementById("settings-modal");

    const volumeInput = document.getElementById("setting-volume");
    const volumeVal = document.getElementById("setting-volume-val");
    const sfxInput = document.getElementById("setting-sfx");
    const particlesInput = document.getElementById("setting-particles");
    const playerColorInput = document.getElementById("setting-player-color");
    const coinColorInput = document.getElementById("setting-coin-color");
    const bgSelect = document.getElementById("setting-bg");

    function syncControls() {
        volumeInput.value = settings.volume;
        volumeVal.textContent = `${Math.round(settings.volume * 100)}%`;
        sfxInput.checked = settings.sfxEnabled;
        particlesInput.checked = settings.particlesEnabled;
        playerColorInput.value = settings.playerColor;
        coinColorInput.value = settings.coinColor;
        bgSelect.value = settings.backgroundType;
    }

    function openModal() {
        syncControls();
        modal.classList.remove("hidden");
        onToggleModal(true);
    }

    function closeModal() {
        modal.classList.add("hidden");
        onToggleModal(false);
    }

    settingsBtn.addEventListener("click", openModal);
    closeBtn.addEventListener("click", closeModal);

    modal.addEventListener("click", (e) => {
        if (e.target === modal) closeModal();
    });

    window.addEventListener("keydown", (e) => {
        if (e.code === "Escape" && !modal.classList.contains("hidden")) {
            closeModal();
        }
    });

    volumeInput.addEventListener("input", () => {
        const val = parseFloat(volumeInput.value);
        updateSetting("volume", val);
        volumeVal.textContent = `${Math.round(val * 100)}%`;
        syncAudioVolume();
    });

    sfxInput.addEventListener("change", () => {
        updateSetting("sfxEnabled", sfxInput.checked);
    });

    particlesInput.addEventListener("change", () => {
        updateSetting("particlesEnabled", particlesInput.checked);
    });

    playerColorInput.addEventListener("input", () => {
        updateSetting("playerColor", playerColorInput.value);
    });

    coinColorInput.addEventListener("input", () => {
        updateSetting("coinColor", coinColorInput.value);
    });

    bgSelect.addEventListener("change", () => {
        updateSetting("backgroundType", bgSelect.value);
    });

    resetDefaultsBtn.addEventListener("click", () => {
        resetSettings();
        syncControls();
        syncAudioVolume();
    });

    syncControls();
}
