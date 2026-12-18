const SETTINGS_KEY = "chipRunner_settings";

export const defaultSettings = {
    volume: 0.7,
    sfxEnabled: true,
    playerColor: "#39ff14",
    coinColor: "#39ff14",
    particlesEnabled: true,
    backgroundType: "grid", // "grid" | "particles" | "perlin" | "voronoi"
};

function loadSettings() {
    try {
        const raw = localStorage.getItem(SETTINGS_KEY);
        if (!raw) return { ...defaultSettings };
        return { ...defaultSettings, ...JSON.parse(raw) };
    } catch {
        return { ...defaultSettings };
    }
}

export const settings = loadSettings();

export function updateSetting(key, value) {
    settings[key] = value;
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export function resetSettings() {
    Object.assign(settings, defaultSettings);
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}
