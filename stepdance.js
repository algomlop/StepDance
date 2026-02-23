/**
 * StepDance - 4-lane hand position rhythm gameplay.
 * StepMania-like scrolling based on dance-single charts.
 */

if (!window.StepDanceCore) {
    throw new Error('StepDanceCore not found. Ensure stepdance_core.js is loaded before stepdance.js');
}

const LANE_META = [
    { id: 'left', label: 'Left', icon: '\u2190', color: '#67d8ff' },
    { id: 'down', label: 'Down', icon: '\u2193', color: '#7bff9a' },
    { id: 'up', label: 'Up', icon: '\u2191', color: '#ffd86c' },
    { id: 'right', label: 'Right', icon: '\u2192', color: '#ff83d0' }
];
const LANE_IDS = LANE_META.map((lane) => lane.id);
const LANE_META_BY_ID = Object.fromEntries(LANE_META.map((lane) => [lane.id, lane]));

const BUILT_IN_SONGS = [
    {
        id: 'topping',
        label: 'ILLIT - Topping',
        chartPath: 'songs/Topping/Topping.ssc',
        audioPath: 'songs/Topping/Topping.ogg'
    },
    {
        id: 'jellyous',
        label: 'ILLIT - jellyous',
        chartPath: 'songs/jellyous/jellyous.ssc',
        audioPath: 'songs/jellyous/jellyous.ogg'
    },
    {
        id: 'magnetic',
        label: 'ILLIT - Magnetic',
        chartPath: 'songs/Magnetic/Magnetic.ssc',
        audioPath: 'songs/Magnetic/Magnetic.ogg'
    },
    {
        id: 'tick_tack',
        label: 'ILLIT - Tick-Tack',
        chartPath: 'songs/Tick-Tack/Tick-Tack.ssc',
        audioPath: 'songs/Tick-Tack/Tick-Tack.ogg'
    },
    {
        id: 'cherish',
        label: 'ILLIT - Cherish (My Love)',
        chartPath: 'songs/Cherish (My Love)/Cherish (My Love).ssc',
        audioPath: 'songs/Cherish (My Love)/Cherish (My Love).ogg'
    },
    {
        id: 'toki_yo_tomare',
        label: 'SM - Toki Yo Tomare',
        chartPath: 'songs/Toki Yo Tomare/Toki Yo Tomare.ssc',
        audioPath: 'songs/Toki Yo Tomare/Toki Yo Tomare.ogg'
    },
    {
        id: 'do_the_dance',
        label: 'Billyeoon Goyangi - Do the Dance',
        chartPath: 'songs/Billyeoon Goyangi (Do the Dance)/Do the Dance.ssc',
        audioPath: 'songs/Billyeoon Goyangi (Do the Dance)/Do the Dance.ogg'
    }
];

const DIFFICULTY_KEYS = ['easy', 'medium', 'expert'];
const DEFAULT_DIFFICULTY_KEY = 'medium';
const DIFFICULTY_LABELS = {
    easy: 'Easy',
    medium: 'Medium',
    expert: 'Expert'
};

const DIFFICULTY_FALLBACK_PRESETS = {
    easy: {
        TAP_WINDOW_SEC: 0.22,
        GREAT_WINDOW_SEC: 0.14,
        PERFECT_WINDOW_SEC: 0.07,
        HOLD_SUCCESS_RATIO: 0.62,
        LANE_HIT_RADIUS_NORM: 0.09,
        OFF_TARGET_MISS_COOLDOWN_SEC: 0.45,
        SCORE_POINTS_PERFECT: 900,
        SCORE_POINTS_GREAT: 700,
        SCORE_POINTS_GOOD: 480,
        SCORE_POINTS_HOLD: 1100,
        COMBO_BONUS_PER_STEP: 0.03
    },
    medium: {
        TAP_WINDOW_SEC: 0.16,
        GREAT_WINDOW_SEC: 0.1,
        PERFECT_WINDOW_SEC: 0.05,
        HOLD_SUCCESS_RATIO: 0.75,
        LANE_HIT_RADIUS_NORM: 0.078,
        OFF_TARGET_MISS_COOLDOWN_SEC: 0.32,
        SCORE_POINTS_PERFECT: 1000,
        SCORE_POINTS_GREAT: 780,
        SCORE_POINTS_GOOD: 520,
        SCORE_POINTS_HOLD: 1200,
        COMBO_BONUS_PER_STEP: 0.04
    },
    expert: {
        TAP_WINDOW_SEC: 0.11,
        GREAT_WINDOW_SEC: 0.075,
        PERFECT_WINDOW_SEC: 0.038,
        HOLD_SUCCESS_RATIO: 0.86,
        LANE_HIT_RADIUS_NORM: 0.065,
        OFF_TARGET_MISS_COOLDOWN_SEC: 0.22,
        SCORE_POINTS_PERFECT: 1200,
        SCORE_POINTS_GREAT: 900,
        SCORE_POINTS_GOOD: 560,
        SCORE_POINTS_HOLD: 1350,
        COMBO_BONUS_PER_STEP: 0.05
    }
};

const DIFFICULTY_INPUT_FIELDS = [
    { id: 'difficultyTapWindow', key: 'TAP_WINDOW_SEC', min: 0.03, max: 0.4, decimals: 3 },
    { id: 'difficultyGreatWindow', key: 'GREAT_WINDOW_SEC', min: 0.02, max: 0.3, decimals: 3 },
    { id: 'difficultyPerfectWindow', key: 'PERFECT_WINDOW_SEC', min: 0.01, max: 0.2, decimals: 3 },
    { id: 'difficultyHoldRatio', key: 'HOLD_SUCCESS_RATIO', min: 0.3, max: 1, decimals: 2 },
    { id: 'difficultyHitRadius', key: 'LANE_HIT_RADIUS_NORM', min: 0.03, max: 0.2, decimals: 3 },
    { id: 'difficultyOffTargetCooldown', key: 'OFF_TARGET_MISS_COOLDOWN_SEC', min: 0.05, max: 2, decimals: 2 },
    { id: 'difficultyPerfectPoints', key: 'SCORE_POINTS_PERFECT', min: 100, max: 5000, decimals: 0, integer: true },
    { id: 'difficultyGreatPoints', key: 'SCORE_POINTS_GREAT', min: 50, max: 5000, decimals: 0, integer: true },
    { id: 'difficultyGoodPoints', key: 'SCORE_POINTS_GOOD', min: 20, max: 5000, decimals: 0, integer: true },
    { id: 'difficultyHoldPoints', key: 'SCORE_POINTS_HOLD', min: 50, max: 8000, decimals: 0, integer: true },
    { id: 'difficultyComboBonus', key: 'COMBO_BONUS_PER_STEP', min: 0, max: 0.2, decimals: 3 }
];

const FEEDBACK_TIER_CLASSES = ['feedback-good', 'feedback-great', 'feedback-perfect'];
const REWARD_SOUND_FILES = {
    feedbackGood: 'assets/sfx/feedback_good.mp3',
    feedbackGreat: 'assets/sfx/feedback_great.mp3',
    feedbackPerfect: 'assets/sfx/feedback_perfect.mp3',
    comboUp: 'assets/sfx/combo_up.mp3',
    comboMax: 'assets/sfx/combo_max.mp3'
};
const REWARD_SOUND_VOLUMES = {
    feedbackGood: 0.45,
    feedbackGreat: 0.5,
    feedbackPerfect: 0.6,
    comboUp: 0.55,
    comboMax: 0.7
};

const JUDGEMENT_META = {
    perfect: { accuracy: 1, feedbackText: 'PERFECT', feedbackClass: 'feedback-perfect', color: '#ffd84d', soundKey: 'feedbackPerfect' },
    great: { accuracy: 0.8, feedbackText: 'GREAT', feedbackClass: 'feedback-great', color: '#00d4ff', soundKey: 'feedbackGreat' },
    good: { accuracy: 0.55, feedbackText: 'GOOD', feedbackClass: 'feedback-good', color: '#00ff88', soundKey: 'feedbackGood' },
    miss: { accuracy: 0, feedbackText: 'MISS', feedbackClass: '', color: '#ff5d8f', soundKey: null }
};

const effectsState = window.stepDanceEffectsState || {
    enabled: false,
    active: false,
    strength: 0,
    x: 0.5,
    y: 0.5,
    hasInput: false
};
window.stepDanceEffectsState = effectsState;

let GameConfig = null;
let baseGameConfig = null;
let gameConfigPromise = null;
let difficultyPresets = normalizeDifficultyPresets();
let initialDifficultyPresets = copyDifficultyPresetMap(difficultyPresets);
let selectedDifficultyKey = DEFAULT_DIFFICULTY_KEY;
let isSyncingDifficultyInputs = false;

const DEFAULT_MEDIAPIPE_TASKS_WASM_BASE_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.32/wasm';
const DEFAULT_MEDIAPIPE_POSE_LITE_MODEL_ASSET_PATH = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
const DEFAULT_MEDIAPIPE_TASKS_VISION_BUNDLE_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.32/vision_bundle.mjs';

let poseLandmarker = null;
let poseTaskVision = null;
let poseDelegate = null;
let visionTasksModulePromise = null;
let camera = null;
let poseFrameRequestId = null;
let inputMode = 'webcam';
let isMirrorEnabled = null;
let effectsEnabled = null;
let debugEnabled = false;

let previewVideoEl = null;
let playerCanvas = null;
let playerCtx = null;
let calibrationCanvas = null;
let calibrationCtx = null;
let calibrationVideoEl = null;
let songAudioEl = null;

let currentSongAsset = null;
let currentChartData = null;
let runtimeChart = null;
let audioObjectUrl = null;
let playerVideoObjectUrl = null;

let currentHands = [];
const handGestureState = {
    leftHand: { score: 0, isClosed: false },
    rightHand: { score: 0, isClosed: false }
};
let touchedLanes = new Set();
let expectedLanes = new Set();
const consumedLanesScratch = new Set();

let lanePositions = getDefaultLanePositions();
let calibrationState = null;

let score = 0;
let combo = 0;
let maxComboAchieved = 0;
let currentAccuracy = 0;
let judgedCount = 0;
let judgedAccuracyPoints = 0;
let lastOffTargetPenaltySec = -Infinity;
let offTargetSinceSec = null;
let isPlaying = false;
let isCalibrated = false;
let isCountdownActive = false;
let statsTrackedSec = 0;
let lastStatsUpdateTimeSec = null;

let renderLoopStarted = false;
let debugOverlayEl = null;
let controlsIdleTimer = null;
let rewardSoundsInitialized = false;
let rewardSoundPlayers = {};
const rewardSoundFailures = new Set();

const DEFAULT_COMBO_INDICATOR_HOLD_SEC = 0.8;
const DEFAULT_CONTROLS_IDLE_HIDE_SEC = 1.5;
let comboIndicatorDisplayValue = 0;
let comboIndicatorVisibleUntilMs = 0;

function byId(id) {
    return document.getElementById(id);
}

function clamp01(value) {
    return Math.max(0, Math.min(1, value));
}

function clampNumber(value, min, max, fallback) {
    const num = Number(value);
    if (!Number.isFinite(num)) return fallback;
    return Math.max(min, Math.min(max, num));
}

function applyMirrorTransformToElement(element, mirrored) {
    if (!element) return;
    element.style.transform = mirrored ? 'scaleX(-1)' : 'scaleX(1)';
    element.style.transformOrigin = 'center center';
}

function applyMirrorVisualState() {
    const mirrored = !!isMirrorEnabled;
    applyMirrorTransformToElement(previewVideoEl, mirrored);
    applyMirrorTransformToElement(playerCanvas, mirrored);
    applyMirrorTransformToElement(calibrationVideoEl, mirrored);
    applyMirrorTransformToElement(calibrationCanvas, mirrored);
    applyMirrorTransformToElement(byId('effectsLayer'), mirrored);
}

function formatNumberForInput(value, decimals = 2) {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) return '';
    if (!Number.isFinite(decimals) || decimals <= 0) {
        return String(Math.round(numeric));
    }
    return numeric.toFixed(decimals).replace(/\.?0+$/, '');
}

function resolveDifficultyKey(value, fallback = DEFAULT_DIFFICULTY_KEY) {
    return StepDanceCore.normalizeDifficultyKey(value, fallback);
}

function copyDifficultyPresetMap(presetMap = {}) {
    const copied = {};
    for (const key of DIFFICULTY_KEYS) {
        copied[key] = { ...(presetMap[key] || {}) };
    }
    return copied;
}

function normalizeDifficultyPresets(rawPresets = null) {
    const normalized = {};
    for (const key of DIFFICULTY_KEYS) {
        const rawPreset = rawPresets && typeof rawPresets[key] === 'object' && rawPresets[key] !== null
            ? rawPresets[key]
            : {};
        normalized[key] = { ...DIFFICULTY_FALLBACK_PRESETS[key], ...rawPreset };
    }
    return normalized;
}

function encodePath(path) {
    return encodeURI(path).replace(/\(/g, '%28').replace(/\)/g, '%29');
}

function getLaneMeta(laneId) {
    return LANE_META_BY_ID[laneId] || LANE_META[0];
}

function getDefaultLanePositions() {
    return {
        left: { x: 0.2, y: 0.74 },
        down: { x: 0.4, y: 0.74 },
        up: { x: 0.6, y: 0.74 },
        right: { x: 0.8, y: 0.74 }
    };
}

function copyLanePositions(source) {
    const safeSource = source || getDefaultLanePositions();
    const copied = {};
    for (const laneId of LANE_IDS) {
        const point = safeSource[laneId] || getDefaultLanePositions()[laneId];
        copied[laneId] = {
            x: clamp01(Number(point.x)),
            y: clamp01(Number(point.y))
        };
    }
    return copied;
}

function getSongTimeSec() {
    if (!songAudioEl || !Number.isFinite(songAudioEl.currentTime)) {
        return 0;
    }
    return songAudioEl.currentTime;
}

function resetNoPoseTouches() {
    currentHands = [];
    handGestureState.leftHand.score = 0;
    handGestureState.leftHand.isClosed = false;
    handGestureState.rightHand.score = 0;
    handGestureState.rightHand.isClosed = false;
    touchedLanes.clear();
    effectsState.hasInput = false;
}

function getSelectedDifficultyPreset() {
    if (!difficultyPresets[selectedDifficultyKey]) {
        difficultyPresets[selectedDifficultyKey] = { ...DIFFICULTY_FALLBACK_PRESETS[selectedDifficultyKey] };
    }
    return difficultyPresets[selectedDifficultyKey];
}

function applyDifficultyVisualSettings(config = null) {
    const source = config || getSelectedDifficultyPreset();
    const root = document.documentElement;
    if (!root) return;

    const feedbackScale = clampNumber(source?.VISUAL_FEEDBACK_SCALE, 0.6, 1.8, 1);
    const feedbackAnimSec = clampNumber(source?.VISUAL_FEEDBACK_ANIMATION_SEC, 0.2, 2, 0.72);
    const comboPulseScale = clampNumber(source?.VISUAL_COMBO_PULSE_SCALE, 1, 1.8, 1.1);

    root.style.setProperty('--feedback-scale', String(feedbackScale));
    root.style.setProperty('--feedback-animation-sec', `${feedbackAnimSec}s`);
    root.style.setProperty('--combo-pulse-scale', String(comboPulseScale));
}

function updateDifficultySummary() {
    const summaryEl = byId('difficultySummary');
    if (!summaryEl) return;

    const preset = getSelectedDifficultyPreset();
    const source = GameConfig || preset;

    const tapWindow = clampNumber(source.TAP_WINDOW_SEC, 0.03, 0.4, 0.16);
    const greatWindow = clampNumber(source.GREAT_WINDOW_SEC, 0.02, tapWindow, Math.min(0.1, tapWindow));
    const perfectWindow = clampNumber(source.PERFECT_WINDOW_SEC, 0.01, greatWindow, Math.min(0.05, greatWindow));
    const holdRatio = clampNumber(source.HOLD_SUCCESS_RATIO, 0.3, 1, 0.75);
    const hitRadius = clampNumber(source.LANE_HIT_RADIUS_NORM, 0.03, 0.2, 0.078);
    const offTargetCooldown = clampNumber(source.OFF_TARGET_MISS_COOLDOWN_SEC, 0.05, 2, 0.32);
    const comboBonus = clampNumber(source.COMBO_BONUS_PER_STEP, 0, 0.2, 0.04);

    summaryEl.textContent =
        `${DIFFICULTY_LABELS[selectedDifficultyKey] || selectedDifficultyKey}: ` +
        `Tap ${tapWindow.toFixed(3)}s | Great ${greatWindow.toFixed(3)}s | Perfect ${perfectWindow.toFixed(3)}s | ` +
        `Hold ${Math.round(holdRatio * 100)}% | Radius ${(hitRadius * 100).toFixed(1)}% | ` +
        `Off-target cooldown ${offTargetCooldown.toFixed(2)}s | Combo bonus x${comboBonus.toFixed(3)}`;
}

function syncDifficultyInputValues() {
    const preset = getSelectedDifficultyPreset();
    isSyncingDifficultyInputs = true;

    for (const field of DIFFICULTY_INPUT_FIELDS) {
        const inputEl = byId(field.id);
        if (!inputEl) continue;
        inputEl.value = formatNumberForInput(preset[field.key], field.decimals);
    }

    isSyncingDifficultyInputs = false;
}

function applyDifficultyFieldEdit(field, inputEl) {
    if (isSyncingDifficultyInputs || !field || !inputEl) return;

    const parsed = Number(inputEl.value);
    if (!Number.isFinite(parsed)) {
        syncDifficultyInputValues();
        return;
    }

    let value = parsed;
    if (Number.isFinite(field.min)) value = Math.max(field.min, value);
    if (Number.isFinite(field.max)) value = Math.min(field.max, value);
    if (field.integer) value = Math.round(value);

    const updatedPreset = {
        ...getSelectedDifficultyPreset(),
        [field.key]: value
    };
    difficultyPresets[selectedDifficultyKey] = updatedPreset;
    applyDifficultyPresetToGameConfig(selectedDifficultyKey, { syncSelect: true, syncInputs: true });
}

function resetSelectedDifficultyPreset() {
    const baselinePreset = initialDifficultyPresets[selectedDifficultyKey] || DIFFICULTY_FALLBACK_PRESETS[selectedDifficultyKey];
    difficultyPresets[selectedDifficultyKey] = { ...baselinePreset };
    applyDifficultyPresetToGameConfig(selectedDifficultyKey, { syncSelect: true, syncInputs: true });
}

function applyDifficultyPresetToGameConfig(difficultyKey, options = {}) {
    selectedDifficultyKey = resolveDifficultyKey(difficultyKey, selectedDifficultyKey);
    const preset = getSelectedDifficultyPreset();

    if (baseGameConfig) {
        GameConfig = {
            ...baseGameConfig,
            ...preset,
            CURRENT_DIFFICULTY: selectedDifficultyKey
        };
    }

    if (options.syncSelect !== false) {
        const difficultySelect = byId('difficultySelect');
        if (difficultySelect) {
            difficultySelect.value = selectedDifficultyKey;
        }
    }

    if (options.syncInputs !== false) {
        syncDifficultyInputValues();
    }

    applyDifficultyVisualSettings(GameConfig || preset);
    updateDifficultySummary();
}

function initializeDifficultyControls() {
    const difficultySelect = byId('difficultySelect');
    if (difficultySelect) {
        selectedDifficultyKey = resolveDifficultyKey(difficultySelect.value, selectedDifficultyKey);
        difficultySelect.value = selectedDifficultyKey;
        difficultySelect.addEventListener('change', (event) => {
            difficultySelect.dataset.userSelected = 'true';
            applyDifficultyPresetToGameConfig(event.target.value, { syncSelect: false, syncInputs: true });
        });
    }

    for (const field of DIFFICULTY_INPUT_FIELDS) {
        const inputEl = byId(field.id);
        if (!inputEl) continue;
        inputEl.addEventListener('change', () => applyDifficultyFieldEdit(field, inputEl));
    }

    const resetBtn = byId('resetDifficultyConfigBtn');
    if (resetBtn) {
        resetBtn.addEventListener('click', resetSelectedDifficultyPreset);
    }

    applyDifficultyPresetToGameConfig(selectedDifficultyKey, { syncSelect: true, syncInputs: true });
}

function getGameConfig() {
    if (GameConfig) return Promise.resolve(GameConfig);
    if (gameConfigPromise) return gameConfigPromise;

    if (!window.loadAppConfig) {
        return Promise.reject(new Error('loadAppConfig not found. Ensure config_loader.js is loaded first.'));
    }

    gameConfigPromise = window.loadAppConfig()
        .then((config) => {
            const gameSection = config?.game || {};
            baseGameConfig = { ...config.common, ...gameSection };
            difficultyPresets = normalizeDifficultyPresets(gameSection.DIFFICULTY_PRESETS);
            initialDifficultyPresets = copyDifficultyPresetMap(difficultyPresets);

            const configDefaultDifficulty = resolveDifficultyKey(
                gameSection.DEFAULT_DIFFICULTY ?? baseGameConfig.DEFAULT_DIFFICULTY,
                DEFAULT_DIFFICULTY_KEY
            );
            const difficultySelect = byId('difficultySelect');
            const hasUserSelection = difficultySelect?.dataset?.userSelected === 'true';
            const selectedFromUI = hasUserSelection ? difficultySelect.value : configDefaultDifficulty;
            const requestedDifficulty = resolveDifficultyKey(selectedFromUI, configDefaultDifficulty);
            applyDifficultyPresetToGameConfig(requestedDifficulty, { syncSelect: true, syncInputs: true });

            return GameConfig;
        });

    return gameConfigPromise;
}

function initializeRewardSounds() {
    if (rewardSoundsInitialized) return;
    rewardSoundsInitialized = true;
    rewardSoundPlayers = {};

    for (const [soundKey, src] of Object.entries(REWARD_SOUND_FILES)) {
        const audio = new Audio(src);
        audio.preload = 'auto';
        audio.volume = REWARD_SOUND_VOLUMES[soundKey] ?? 0.5;
        audio.addEventListener('error', () => {
            rewardSoundFailures.add(soundKey);
        }, { once: true });
        rewardSoundPlayers[soundKey] = audio;
    }
}

function playRewardSound(soundKey) {
    const audio = rewardSoundPlayers[soundKey];
    if (!audio || rewardSoundFailures.has(soundKey)) return;

    try {
        audio.currentTime = 0;
        const playPromise = audio.play();
        if (playPromise && typeof playPromise.catch === 'function') {
            playPromise.catch(() => { });
        }
    } catch (error) {
        // ignore playback errors
    }
}

function clearFeedbackDisplay() {
    const feedback = byId('feedback');
    if (!feedback) return;
    feedback.textContent = '';
    feedback.style.removeProperty('color');
    feedback.classList.remove('show');
    feedback.classList.remove(...FEEDBACK_TIER_CLASSES);
}

function showFeedback(text, color, feedbackClass = '') {
    const feedback = byId('feedback');
    if (!feedback) return;

    feedback.classList.remove(...FEEDBACK_TIER_CLASSES);
    if (feedbackClass) {
        feedback.classList.add(feedbackClass);
    }

    feedback.textContent = text;
    if (color) {
        feedback.style.color = color;
    } else {
        feedback.style.removeProperty('color');
    }

    feedback.classList.remove('show');
    void feedback.offsetWidth;
    feedback.classList.add('show');
}

function getComboIndicatorHoldMs() {
    const holdSec = Number(GameConfig?.COMBO_INDICATOR_HOLD_SEC);
    const safeSec = Number.isFinite(holdSec) && holdSec >= 0 ? holdSec : DEFAULT_COMBO_INDICATOR_HOLD_SEC;
    return safeSec * 1000;
}

function getControlsIdleHideMs() {
    const hideSec = Number(GameConfig?.CONTROLS_IDLE_HIDE_SEC);
    const safeSec = Number.isFinite(hideSec) && hideSec >= 0 ? hideSec : DEFAULT_CONTROLS_IDLE_HIDE_SEC;
    return safeSec * 1000;
}

function setControlsVisible(visible) {
    const container = document.querySelector('.video-container');
    if (!container) return;
    container.classList.toggle('controls-visible', visible === true);
}

function scheduleControlsAutoHide() {
    if (controlsIdleTimer !== null) {
        clearTimeout(controlsIdleTimer);
        controlsIdleTimer = null;
    }

    const hideDelayMs = getControlsIdleHideMs();
    if (!Number.isFinite(hideDelayMs) || hideDelayMs <= 0) return;

    controlsIdleTimer = setTimeout(() => {
        setControlsVisible(false);
        controlsIdleTimer = null;
    }, hideDelayMs);
}

function notifyControlsActivity() {
    setControlsVisible(true);
    scheduleControlsAutoHide();
}

function initializeControlsAutoHide() {
    const container = document.querySelector('.video-container');
    if (!container || container.dataset.controlsAutoHideInit === 'true') return;

    container.dataset.controlsAutoHideInit = 'true';
    for (const eventName of ['mousemove', 'mouseenter', 'click', 'touchstart', 'touchmove']) {
        container.addEventListener(eventName, notifyControlsActivity, { passive: true });
    }
    notifyControlsActivity();
}

function updateComboIndicator() {
    const indicator = byId('comboIndicator');
    const comboVal = byId('comboValue');
    if (!indicator || !comboVal) return;

    const nowMs = performance.now();
    if (combo > 0) {
        comboIndicatorDisplayValue = combo;
        comboIndicatorVisibleUntilMs = nowMs + getComboIndicatorHoldMs();
    }

    const shouldShow = combo > 0 || (comboIndicatorDisplayValue > 0 && nowMs < comboIndicatorVisibleUntilMs);
    comboVal.textContent = shouldShow ? String(comboIndicatorDisplayValue) : '0';
    indicator.classList.toggle('active', shouldShow);

    if (!shouldShow) {
        comboIndicatorDisplayValue = 0;
        comboIndicatorVisibleUntilMs = 0;
    }
}

function buildRuntimeChart(parsedChartData) {
    const taps = parsedChartData.tapNotes.map((note) => ({
        lane: note.lane,
        color: getLaneMeta(note.lane).color,
        beat: note.beat,
        time: note.time,
        judged: false,
        judgement: null,
        errorSec: null
    }));

    const holds = parsedChartData.holdNotes.map((note) => ({
        lane: note.lane,
        color: getLaneMeta(note.lane).color,
        startBeat: note.startBeat,
        endBeat: note.endBeat,
        startTime: note.startTime,
        endTime: note.endTime,
        state: 'pending',
        heldGoodSec: 0,
        heldTotalSec: 0,
        lastUpdateSec: null,
        judged: false,
        judgement: null
    }));

    return {
        taps,
        holds,
        totalUnits: taps.length + holds.length,
        judgedUnits: 0,
        tapJudgeStartIndex: 0,
        holdJudgeStartIndex: 0,
        tapDrawStartIndex: 0,
        holdDrawStartIndex: 0
    };
}

function resetRunState() {
    score = 0;
    combo = 0;
    maxComboAchieved = 0;
    currentAccuracy = 0;
    judgedCount = 0;
    judgedAccuracyPoints = 0;
    offTargetSinceSec = null;
    lastOffTargetPenaltySec = -Infinity;
    statsTrackedSec = 0;
    lastStatsUpdateTimeSec = null;
    comboIndicatorDisplayValue = 0;
    comboIndicatorVisibleUntilMs = 0;
    expectedLanes.clear();

    if (currentChartData) {
        runtimeChart = buildRuntimeChart(currentChartData);
    } else {
        runtimeChart = null;
    }

    clearFeedbackDisplay();
    updateComboIndicator();
    updateUI();
    syncEffectsState();
}

async function loadTextFromPath(path) {
    const url = encodePath(path);
    const response = await fetch(url, { cache: 'no-store' });
    if (!response.ok) {
        throw new Error(`Failed to load ${path}: ${response.status}`);
    }
    return response.text();
}

function getSelectedBuiltInSong() {
    const select = byId('songSelect');
    const selectedId = select?.value;
    return BUILT_IN_SONGS.find((song) => song.id === selectedId) || BUILT_IN_SONGS[0];
}

function cleanupObjectUrls() {
    if (audioObjectUrl) {
        URL.revokeObjectURL(audioObjectUrl);
        audioObjectUrl = null;
    }
    if (playerVideoObjectUrl) {
        URL.revokeObjectURL(playerVideoObjectUrl);
        playerVideoObjectUrl = null;
    }
}

async function resolveSongAssets() {
    const customChartFile = byId('chartFile')?.files?.[0] || null;
    const customAudioFile = byId('audioFile')?.files?.[0] || null;

    if (customChartFile || customAudioFile) {
        if (!customChartFile || !customAudioFile) {
            throw new Error('When using custom assets, provide both a chart file (.ssc/.sm) and an audio file.');
        }
        const chartText = await customChartFile.text();
        audioObjectUrl = URL.createObjectURL(customAudioFile);
        return {
            title: customAudioFile.name.replace(/\.[^.]+$/, ''),
            artist: 'Custom',
            chartText,
            audioSrc: audioObjectUrl
        };
    }

    const builtIn = getSelectedBuiltInSong();
    const chartText = await loadTextFromPath(builtIn.chartPath);
    return {
        title: builtIn.label,
        artist: '',
        chartText,
        audioSrc: encodePath(builtIn.audioPath)
    };
}

function updateCurrentSongLabel() {
    const labelEl = byId('songName');
    if (!labelEl) return;

    if (!currentSongAsset) {
        labelEl.textContent = 'No song';
        return;
    }

    const parts = [];
    if (currentSongAsset.title) parts.push(currentSongAsset.title);
    if (currentChartData?.chart?.difficulty) parts.push(`[${currentChartData.chart.difficulty}]`);
    labelEl.textContent = parts.join(' ') || 'StepDance';
}

function applyMirror(landmarks) {
    if (!isMirrorEnabled || !landmarks || !GameConfig?.KEYPOINTS_MIRROR_SWAP) return landmarks;

    const mirrored = landmarks.map((lm) => ({
        ...lm,
        x: 1 - lm.x
    }));

    const swapped = [...mirrored];
    for (const [leftIdx, rightIdx] of GameConfig.KEYPOINTS_MIRROR_SWAP) {
        const temp = swapped[leftIdx];
        swapped[leftIdx] = swapped[rightIdx];
        swapped[rightIdx] = temp;
    }

    return swapped;
}

function getVisiblePoint(landmarks, index, minVisibility = 0.2) {
    const lm = landmarks?.[index];
    if (!lm) return null;
    const visibility = Number(lm.visibility ?? 1);
    if (!Number.isFinite(visibility) || visibility < minVisibility) return null;
    return {
        x: clamp01(lm.x),
        y: clamp01(lm.y),
        visibility
    };
}

function computeHandAnchor(landmarks, wristIdx, fingerIdxs, visibilityThreshold) {
    const wrist = getVisiblePoint(landmarks, wristIdx, visibilityThreshold);
    if (!wrist) return null;

    const fingers = fingerIdxs
        .map((idx) => getVisiblePoint(landmarks, idx, 0.12))
        .filter(Boolean);
    if (!fingers.length) {
        return wrist;
    }

    const mean = fingers.reduce((acc, point) => {
        acc.x += point.x;
        acc.y += point.y;
        return acc;
    }, { x: 0, y: 0 });
    mean.x /= fingers.length;
    mean.y /= fingers.length;

    return {
        x: clamp01(wrist.x * 0.38 + mean.x * 0.62),
        y: clamp01(wrist.y * 0.38 + mean.y * 0.62),
        visibility: wrist.visibility
    };
}

function distanceSq2d(a, b) {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    return dx * dx + dy * dy;
}

function distance2d(a, b) {
    return Math.sqrt(distanceSq2d(a, b));
}

function getBodyScale(landmarks) {
    const leftShoulder = getVisiblePoint(landmarks, 11, 0.2);
    const rightShoulder = getVisiblePoint(landmarks, 12, 0.2);
    if (leftShoulder && rightShoulder) {
        const shoulderWidth = distance2d(leftShoulder, rightShoulder);
        if (shoulderWidth >= 0.08) return shoulderWidth;
    }

    const leftHip = getVisiblePoint(landmarks, 23, 0.2);
    const rightHip = getVisiblePoint(landmarks, 24, 0.2);
    if (leftHip && rightHip) {
        const hipWidth = distance2d(leftHip, rightHip);
        if (hipWidth >= 0.08) return hipWidth;
    }

    return 0.28;
}

function computeHandMetrics(landmarks, side, bodyScale) {
    const isLeft = side === 'left';
    const wristIdx = isLeft ? 15 : 16;
    const fingerIdxs = isLeft ? [17, 19, 21] : [18, 20, 22];

    const wrist = getVisiblePoint(landmarks, wristIdx, 0.2);
    if (!wrist) return null;

    const fingers = fingerIdxs
        .map((idx) => getVisiblePoint(landmarks, idx, 0.2))
        .filter(Boolean);
    if (fingers.length < 2) return null;

    const scale = Math.max(0.12, Number(bodyScale) || 0.28);

    const wristToFingerMean = fingers.reduce((sum, finger) => sum + distance2d(wrist, finger), 0) / fingers.length;

    let spreadSum = 0;
    let spreadCount = 0;
    for (let i = 0; i < fingers.length; i++) {
        for (let j = i + 1; j < fingers.length; j++) {
            spreadSum += distance2d(fingers[i], fingers[j]);
            spreadCount += 1;
        }
    }
    const spreadMean = spreadCount ? (spreadSum / spreadCount) : 0;
    const pinch = fingers.length >= 3
        ? distance2d(fingers[1], fingers[2])
        : distance2d(fingers[0], fingers[1]);

    return {
        distanceNorm: wristToFingerMean / scale,
        spreadNorm: spreadMean / scale,
        pinchNorm: pinch / scale
    };
}

function computeClosedScoreFromMetrics(metrics) {
    const closeDistance = clampNumber(GameConfig?.HAND_CLOSE_DISTANCE_NORM, 0.08, 0.55, 0.22);
    const openDistance = clampNumber(GameConfig?.HAND_OPEN_DISTANCE_NORM, closeDistance + 0.03, 0.8, 0.3);
    const closeSpread = clampNumber(GameConfig?.HAND_CLOSE_SPREAD_NORM, 0.03, 0.45, 0.1);
    const openSpread = clampNumber(GameConfig?.HAND_OPEN_SPREAD_NORM, closeSpread + 0.03, 0.65, 0.16);
    const closePinch = clampNumber(GameConfig?.HAND_CLOSE_PINCH_NORM, 0.02, 0.35, 0.08);
    const openPinch = clampNumber(GameConfig?.HAND_OPEN_PINCH_NORM, closePinch + 0.02, 0.48, 0.12);

    const distanceScore = 1 - clamp01((metrics.distanceNorm - closeDistance) / Math.max(0.001, openDistance - closeDistance));
    const spreadScore = 1 - clamp01((metrics.spreadNorm - closeSpread) / Math.max(0.001, openSpread - closeSpread));
    const pinchScore = 1 - clamp01((metrics.pinchNorm - closePinch) / Math.max(0.001, openPinch - closePinch));
    return clamp01(distanceScore * 0.45 + spreadScore * 0.35 + pinchScore * 0.2);
}

function classifyClosedHand(handId, metrics) {
    const state = handGestureState[handId];
    if (!state) return false;

    if (!metrics) {
        state.score *= 0.84;
    } else {
        const instantScore = computeClosedScoreFromMetrics(metrics);
        const smoothing = state.isClosed ? 0.24 : 0.34;
        state.score = state.score * (1 - smoothing) + instantScore * smoothing;
    }

    if (state.isClosed) {
        if (state.score < 0.42) {
            state.isClosed = false;
        }
    } else if (state.score > 0.62) {
        state.isClosed = true;
    }

    return state.isClosed;
}

function extractHands(landmarks) {
    if (!landmarks || !landmarks.length) return [];

    const visibilityThreshold = clampNumber(GameConfig?.HAND_VISIBILITY_THRESHOLD, 0, 1, 0.45);
    const left = computeHandAnchor(landmarks, 15, [17, 19, 21], visibilityThreshold);
    const right = computeHandAnchor(landmarks, 16, [18, 20, 22], visibilityThreshold);
    const bodyScale = getBodyScale(landmarks);
    const leftMetrics = computeHandMetrics(landmarks, 'left', bodyScale);
    const rightMetrics = computeHandMetrics(landmarks, 'right', bodyScale);
    const leftClosed = classifyClosedHand('leftHand', leftMetrics);
    const rightClosed = classifyClosedHand('rightHand', rightMetrics);
    const hands = [];

    if (left) {
        hands.push({
            id: 'leftHand',
            x: left.x,
            y: left.y,
            visibility: left.visibility ?? 1,
            isClosed: leftClosed
        });
    }
    if (right) {
        hands.push({
            id: 'rightHand',
            x: right.x,
            y: right.y,
            visibility: right.visibility ?? 1,
            isClosed: rightClosed
        });
    }

    return hands;
}

function computeTouchedLanes(hands, targetSet = null) {
    const touched = targetSet || new Set();
    touched.clear();
    if (!hands || !hands.length) return touched;

    const hitRadius = clampNumber(GameConfig?.LANE_HIT_RADIUS_NORM, 0.03, 0.2, 0.078);
    const hitRadiusSq = hitRadius * hitRadius;

    for (const hand of hands) {
        for (const laneId of LANE_IDS) {
            const lanePos = lanePositions[laneId];
            if (!lanePos) continue;
            const dx = hand.x - lanePos.x;
            const dy = hand.y - lanePos.y;
            if ((dx * dx + dy * dy) <= hitRadiusSq) {
                touched.add(laneId);
            }
        }
    }

    return touched;
}

function updateEffectsInputFromHands(hands) {
    if (!effectsState) return;

    if (!hands || !hands.length) {
        effectsState.hasInput = false;
        return;
    }

    let sumX = 0;
    let sumY = 0;
    for (const hand of hands) {
        sumX += hand.x;
        sumY += hand.y;
    }

    const x = clamp01(sumX / hands.length);
    const y = clamp01(sumY / hands.length);
    const smooth = 0.35;

    if (effectsState.hasInput) {
        effectsState.x = effectsState.x * (1 - smooth) + x * smooth;
        effectsState.y = effectsState.y * (1 - smooth) + y * smooth;
    } else {
        effectsState.x = x;
        effectsState.y = y;
    }

    effectsState.hasInput = true;
}

function syncEffectsState() {
    const maxCombo = Number(GameConfig?.MAX_COMBO) || 200;
    const active = !!effectsEnabled && isPlaying && combo > 0;
    const comboBoost = clamp01(combo / Math.max(1, maxCombo));
    const accuracyBoost = clamp01(currentAccuracy);
    const strength = active ? Math.max(0.15, comboBoost * 0.5 + accuracyBoost * 0.5) : 0;

    effectsState.enabled = !!effectsEnabled;
    effectsState.active = active;
    effectsState.strength = strength;

    const layer = byId('effectsLayer');
    if (layer) {
        layer.classList.toggle('active', !!effectsEnabled);
    }

    if (effectsState.enabled && typeof window.stepDanceWakeEffectsLoop === 'function') {
        window.stepDanceWakeEffectsLoop();
    }
}

async function setupPoseEngine() {
    if (poseLandmarker) return;

    const isVisionTasksApi = (candidate) => !!candidate?.FilesetResolver && !!candidate?.PoseLandmarker;
    const getVisionTasksApi = async () => {
        if (isVisionTasksApi(window.vision)) return window.vision;
        if (isVisionTasksApi(window.MediaPipeTasksVision)) return window.MediaPipeTasksVision;

        if (!visionTasksModulePromise) {
            const visionBundleUrl = String(
                GameConfig?.MEDIAPIPE_TASKS_VISION_BUNDLE_URL || DEFAULT_MEDIAPIPE_TASKS_VISION_BUNDLE_URL
            );
            visionTasksModulePromise = import(visionBundleUrl);
        }

        let moduleApi = null;
        try {
            moduleApi = await visionTasksModulePromise;
        } catch (error) {
            throw new Error(`Failed to load MediaPipe Tasks Vision bundle: ${error?.message || error}`);
        }

        if (isVisionTasksApi(moduleApi)) return moduleApi;
        if (isVisionTasksApi(moduleApi?.default)) return moduleApi.default;
        if (isVisionTasksApi(window.vision)) return window.vision;
        if (isVisionTasksApi(window.MediaPipeTasksVision)) return window.MediaPipeTasksVision;

        throw new Error('MediaPipe Tasks Vision loaded but API was not found. Expected FilesetResolver and PoseLandmarker.');
    };

    const visionTasks = await getVisionTasksApi();

    const wasmBaseUrl = String(GameConfig?.MEDIAPIPE_TASKS_WASM_BASE_URL || DEFAULT_MEDIAPIPE_TASKS_WASM_BASE_URL);
    const modelAssetPath = String(GameConfig?.MEDIAPIPE_POSE_MODEL_ASSET_PATH || DEFAULT_MEDIAPIPE_POSE_LITE_MODEL_ASSET_PATH);
    const preferredDelegate = String(GameConfig?.MEDIAPIPE_DELEGATE || 'GPU').trim().toUpperCase() === 'CPU' ? 'CPU' : 'GPU';
    const numPoses = Math.max(1, Math.round(Number(GameConfig?.MEDIAPIPE_NUM_POSES ?? 1)));
    const minDetectionConfidence = clampNumber(GameConfig?.MEDIAPIPE_MIN_DETECTION_CONFIDENCE, 0, 1, 0.35);
    const minPresenceConfidence = clampNumber(GameConfig?.MEDIAPIPE_MIN_PRESENCE_CONFIDENCE, 0, 1, minDetectionConfidence);
    const minTrackingConfidence = clampNumber(GameConfig?.MEDIAPIPE_MIN_TRACKING_CONFIDENCE, 0, 1, 0.35);
    const outputSegmentationMasks = !!GameConfig?.MEDIAPIPE_OUTPUT_SEGMENTATION_MASKS;

    if (!poseTaskVision) {
        poseTaskVision = await visionTasks.FilesetResolver.forVisionTasks(wasmBaseUrl);
    }

    const buildOptions = (delegate) => ({
        baseOptions: {
            modelAssetPath,
            delegate
        },
        runningMode: 'VIDEO',
        numPoses,
        minPoseDetectionConfidence: minDetectionConfidence,
        minPosePresenceConfidence: minPresenceConfidence,
        minTrackingConfidence,
        outputSegmentationMasks
    });

    try {
        poseLandmarker = await visionTasks.PoseLandmarker.createFromOptions(
            poseTaskVision,
            buildOptions(preferredDelegate)
        );
        poseDelegate = preferredDelegate;
    } catch (error) {
        if (preferredDelegate !== 'GPU') {
            throw error;
        }

        console.warn('PoseLandmarker GPU delegate unavailable; falling back to CPU.', error);
        poseLandmarker = await visionTasks.PoseLandmarker.createFromOptions(
            poseTaskVision,
            buildOptions('CPU')
        );
        poseDelegate = 'CPU';
    }

    console.info(`PoseLandmarker ready with ${poseDelegate} delegate`);
}

async function stopInputProcessing() {
    if (poseFrameRequestId) {
        cancelAnimationFrame(poseFrameRequestId);
        poseFrameRequestId = null;
    }

    if (camera) {
        try {
            camera.stop();
        } catch (error) {
            // ignore
        }
        camera = null;
    }

    if (previewVideoEl && previewVideoEl.srcObject) {
        const stream = previewVideoEl.srcObject;
        const tracks = stream.getTracks ? stream.getTracks() : [];
        tracks.forEach((track) => track.stop());
        previewVideoEl.srcObject = null;
    }
}

function startVideoPoseLoop(videoEl) {
    function tick() {
        if (!videoEl || !poseLandmarker) return;
        if (!videoEl.paused && !videoEl.ended && videoEl.readyState >= 2) {
            const result = poseLandmarker.detectForVideo(videoEl, performance.now());
            const landmarks = result?.landmarks?.[0] || null;
            onPoseResults({ poseLandmarks: landmarks });
        }
        poseFrameRequestId = requestAnimationFrame(tick);
    }
    tick();
}

async function setupInputSource() {
    await stopInputProcessing();
    resetNoPoseTouches();

    inputMode = byId('inputMode')?.value || 'webcam';
    const playerVideoFile = byId('playerVideoFile')?.files?.[0] || null;

    if (inputMode === 'video' && !playerVideoFile) {
        throw new Error('Select a player video file when using Video input mode.');
    }

    previewVideoEl = byId('referenceVideo');
    calibrationVideoEl = byId('calibrationVideo');

    if (!previewVideoEl) {
        throw new Error('Missing #referenceVideo element.');
    }

    previewVideoEl.muted = true;
    previewVideoEl.playsInline = true;
    previewVideoEl.loop = false;
    previewVideoEl.onloadedmetadata = () => {
        resizeGameCanvas();
        applyMirrorVisualState();
    };
    if (calibrationVideoEl) {
        calibrationVideoEl.onloadedmetadata = () => {
            resizeCalibrationCanvas();
            applyMirrorVisualState();
            drawCalibrationOverlay(currentHands);
        };
    }

    if (inputMode === 'webcam') {
        camera = new Camera(previewVideoEl, {
            onFrame: () => {
                if (poseLandmarker && previewVideoEl.readyState >= 2) {
                    const result = poseLandmarker.detectForVideo(previewVideoEl, performance.now());
                    const landmarks = result?.landmarks?.[0] || null;
                    onPoseResults({ poseLandmarks: landmarks });
                }
            },
            width: 1280,
            height: 720
        });

        await camera.start();

        if (calibrationVideoEl) {
            calibrationVideoEl.srcObject = previewVideoEl.srcObject;
            calibrationVideoEl.muted = true;
            calibrationVideoEl.play().catch(() => { });
        }
    } else {
        playerVideoObjectUrl = URL.createObjectURL(playerVideoFile);
        previewVideoEl.srcObject = null;
        previewVideoEl.src = playerVideoObjectUrl;
        previewVideoEl.loop = true;
        previewVideoEl.currentTime = 0;
        await previewVideoEl.play().catch(() => { });

        if (calibrationVideoEl) {
            calibrationVideoEl.srcObject = null;
            calibrationVideoEl.src = playerVideoObjectUrl;
            calibrationVideoEl.currentTime = 0;
            calibrationVideoEl.loop = true;
            calibrationVideoEl.muted = true;
            calibrationVideoEl.play().catch(() => { });
        }

        startVideoPoseLoop(previewVideoEl);
    }

    applyMirrorVisualState();
    resizeGameCanvas();
    resizeCalibrationCanvas();
    if (!isCalibrated) {
        drawCalibrationOverlay(currentHands);
    }
}

function onPoseResults(results) {
    const landmarks = results?.poseLandmarks || null;

    if (!landmarks || !landmarks.length) {
        currentHands = [];
        handGestureState.leftHand.score = 0;
        handGestureState.leftHand.isClosed = false;
        handGestureState.rightHand.score = 0;
        handGestureState.rightHand.isClosed = false;
        touchedLanes.clear();
        effectsState.hasInput = false;
        if (!isCalibrated) {
            handleCalibrationFrame([]);
        }
        return;
    }

    currentHands = extractHands(landmarks);
    computeTouchedLanes(currentHands, touchedLanes);
    updateEffectsInputFromHands(currentHands);

    if (!isCalibrated) {
        handleCalibrationFrame(currentHands);
    }
}

function resetCalibrationState() {
    calibrationState = {
        dragLaneByHand: {
            leftHand: null,
            rightHand: null
        },
        pairClose: false,
        pairDistanceNorm: null,
        didMoveAnyLane: false,
        finishCloseFrames: 0
    };
}

function setCalibrationStatus(text) {
    const statusEl = byId('calibrationStatus');
    if (statusEl) statusEl.textContent = text;
}

function setCalibrationProgress(percent) {
    const progressEl = byId('calibrationProgress');
    if (progressEl) progressEl.style.width = `${clamp01(percent / 100) * 100}%`;
}

function getCalibrationFinishCloseFrames() {
    return Math.max(4, Math.round(Number(GameConfig?.CALIBRATION_FINISH_CLOSE_FRAMES ?? 10)));
}

function getCalibrationGrabRadiusNorm() {
    return clampNumber(GameConfig?.CALIBRATION_GRAB_RADIUS_NORM, 0.025, 0.22, 0.09);
}

function getCalibrationPairGrabDistanceNorm() {
    return clampNumber(GameConfig?.CALIBRATION_PAIR_GRAB_DISTANCE_NORM, 0.04, 0.5, 0.14);
}

function getCalibrationPairReleaseDistanceNorm() {
    const grab = getCalibrationPairGrabDistanceNorm();
    return clampNumber(GameConfig?.CALIBRATION_PAIR_RELEASE_DISTANCE_NORM, grab + 0.01, 0.7, 0.2);
}

function getCalibrationPairDistanceNorm(leftHand, rightHand) {
    if (!leftHand || !rightHand) return null;
    const dx = leftHand.x - rightHand.x;
    const dy = leftHand.y - rightHand.y;
    return Math.sqrt(dx * dx + dy * dy);
}

function getCalibrationLaneDistanceSq(hand, laneId) {
    const target = lanePositions[laneId];
    if (!target || !hand) return Infinity;
    const dx = hand.x - target.x;
    const dy = hand.y - target.y;
    return dx * dx + dy * dy;
}

function findNearestAvailableLaneForHand(hand, occupiedLanes, maxDistanceSq) {
    let bestLaneId = null;
    let bestDistSq = Infinity;
    for (const laneId of LANE_IDS) {
        if (occupiedLanes?.has(laneId)) continue;
        const distSq = getCalibrationLaneDistanceSq(hand, laneId);
        if (distSq <= maxDistanceSq && distSq < bestDistSq) {
            bestDistSq = distSq;
            bestLaneId = laneId;
        }
    }
    return bestLaneId;
}

function startCalibration() {
    isCountdownActive = false;
    hideCountdownOverlay();
    setGameControlsDisabled(false);
    isCalibrated = false;
    isPlaying = false;
    offTargetSinceSec = null;
    lastOffTargetPenaltySec = -Infinity;

    lanePositions = copyLanePositions(lanePositions || getDefaultLanePositions());
    resetCalibrationState();

    if (songAudioEl) {
        songAudioEl.pause();
        songAudioEl.currentTime = 0;
    }
    if (inputMode === 'video' && previewVideoEl) {
        previewVideoEl.currentTime = 0;
        previewVideoEl.play().catch(() => { });
    }
    if (calibrationVideoEl) {
        calibrationVideoEl.currentTime = 0;
        calibrationVideoEl.play().catch(() => { });
    }

    setCalibrationProgress(0);
    setCalibrationStatus('Bring both hands together to grab arrows. Separate both hands to release.');
    byId('calibrationScreen')?.classList.add('active');
    resizeCalibrationCanvas();
    applyMirrorVisualState();
    drawCalibrationOverlay(currentHands);
    requestAnimationFrame(() => {
        resizeCalibrationCanvas();
        drawCalibrationOverlay(currentHands);
    });
    syncEffectsState();
}

function skipCalibration() {
    lanePositions = copyLanePositions(lanePositions || getDefaultLanePositions());
    isCalibrated = true;
    byId('calibrationScreen')?.classList.remove('active');
    resizeGameCanvas();
    syncEffectsState();
    setTimeout(() => {
        startGameAfterCalibration();
    }, 80);
}

function finishCalibration() {
    isCalibrated = true;
    byId('calibrationScreen')?.classList.remove('active');
    showFeedback('CALIBRATED!', '#00ff88', 'feedback-good');
    resizeGameCanvas();
    syncEffectsState();

    setTimeout(() => {
        startGameAfterCalibration();
    }, 220);
}

function handleCalibrationFrame(hands) {
    if (!calibrationState) return;
    if (!calibrationCanvas || !calibrationCtx) return;

    const safeHands = Array.isArray(hands) ? hands : [];
    const handsById = new Map(safeHands.map((hand) => [hand.id, hand]));
    const grabRadiusNorm = getCalibrationGrabRadiusNorm();
    const grabRadiusSq = grabRadiusNorm * grabRadiusNorm;
    const leftHand = handsById.get('leftHand') || null;
    const rightHand = handsById.get('rightHand') || null;
    const hasTwoHands = !!leftHand && !!rightHand;
    const pairGrabDistance = getCalibrationPairGrabDistanceNorm();
    const pairReleaseDistance = getCalibrationPairReleaseDistanceNorm();

    if (!hasTwoHands) {
        calibrationState.pairClose = false;
        calibrationState.pairDistanceNorm = null;
        calibrationState.dragLaneByHand.leftHand = null;
        calibrationState.dragLaneByHand.rightHand = null;
    } else {
        const pairDistance = getCalibrationPairDistanceNorm(leftHand, rightHand);
        if (Number.isFinite(pairDistance)) {
            if (!Number.isFinite(calibrationState.pairDistanceNorm)) {
                calibrationState.pairDistanceNorm = pairDistance;
            } else {
                const smooth = 0.3;
                calibrationState.pairDistanceNorm =
                    calibrationState.pairDistanceNorm * (1 - smooth) + pairDistance * smooth;
            }

            if (calibrationState.pairClose) {
                if (calibrationState.pairDistanceNorm >= pairReleaseDistance) {
                    calibrationState.pairClose = false;
                }
            } else if (calibrationState.pairDistanceNorm <= pairGrabDistance) {
                calibrationState.pairClose = true;
            }
        }
    }

    if (!calibrationState.pairClose) {
        calibrationState.dragLaneByHand.leftHand = null;
        calibrationState.dragLaneByHand.rightHand = null;
    } else {
        const occupiedLanes = new Set(Object.values(calibrationState.dragLaneByHand).filter(Boolean));
        for (const hand of safeHands) {
            if (hand.id !== 'leftHand' && hand.id !== 'rightHand') continue;

            const grabbedLane = calibrationState.dragLaneByHand[hand.id];
            if (grabbedLane) {
                lanePositions[grabbedLane] = {
                    x: clamp01(hand.x),
                    y: clamp01(hand.y)
                };
                calibrationState.didMoveAnyLane = true;
                continue;
            }

            const laneToGrab = findNearestAvailableLaneForHand(hand, occupiedLanes, grabRadiusSq);
            if (!laneToGrab) continue;
            calibrationState.dragLaneByHand[hand.id] = laneToGrab;
            occupiedLanes.add(laneToGrab);
            lanePositions[laneToGrab] = {
                x: clamp01(hand.x),
                y: clamp01(hand.y)
            };
            calibrationState.didMoveAnyLane = true;
        }
    }

    drawCalibrationOverlay(safeHands);

    const finishCloseFrames = getCalibrationFinishCloseFrames();
    const grabbedLanes = Object.values(calibrationState.dragLaneByHand).filter(Boolean);
    const canFinish =
        hasTwoHands &&
        calibrationState.pairClose &&
        grabbedLanes.length === 0 &&
        calibrationState.didMoveAnyLane;

    if (canFinish) {
        calibrationState.finishCloseFrames += 1;
    } else {
        calibrationState.finishCloseFrames = 0;
    }

    const finishProgress = (calibrationState.finishCloseFrames / Math.max(1, finishCloseFrames)) * 100;
    setCalibrationProgress(finishProgress);

    if (canFinish) {
        setCalibrationStatus(
            `Hands together away from arrows... (${Math.min(calibrationState.finishCloseFrames, finishCloseFrames)}/${finishCloseFrames})`
        );
    } else {
        if (!hasTwoHands) {
            setCalibrationStatus('Show BOTH hands. Bring them together to grab arrows; separate to release.');
        } else if (calibrationState.pairClose && grabbedLanes.length) {
            const names = grabbedLanes.map((laneId) => laneId.toUpperCase()).join(' + ');
            setCalibrationStatus(`Moving ${names}. Separate both hands to release arrows.`);
        } else if (calibrationState.pairClose && !grabbedLanes.length) {
            if (calibrationState.didMoveAnyLane) {
                setCalibrationStatus('Hands together. Hold here to finish, or move over an arrow to keep adjusting.');
            } else {
                setCalibrationStatus('Hands together. Move either hand over an arrow to grab and reposition it.');
            }
        } else {
            setCalibrationStatus('Bring both hands together to grab arrows. Separate both hands to release.');
        }
    }

    if (calibrationState.finishCloseFrames >= finishCloseFrames) {
        setCalibrationProgress(100);
        setCalibrationStatus('Calibration complete.');
        finishCalibration();
    }
}

function drawCalibrationOverlay(hands) {
    if (!calibrationCanvas || !calibrationCtx) return;

    const width = calibrationCanvas.width;
    const height = calibrationCanvas.height;
    calibrationCtx.clearRect(0, 0, width, height);
    const grabbedLanes = new Set(
        calibrationState && calibrationState.dragLaneByHand
            ? Object.values(calibrationState.dragLaneByHand).filter(Boolean)
            : []
    );

    for (let i = 0; i < LANE_META.length; i++) {
        const lane = LANE_META[i];
        const point = lanePositions[lane.id];
        if (!point) continue;

        const x = point.x * width;
        const y = point.y * height;
        const radius = Math.max(12, Math.min(width, height) * 0.045);
        const isActive = grabbedLanes.has(lane.id);
        const alpha = isActive ? 1 : 0.72;

        calibrationCtx.globalAlpha = alpha;
        calibrationCtx.strokeStyle = lane.color;
        calibrationCtx.lineWidth = isActive ? 5 : 3;
        calibrationCtx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        calibrationCtx.beginPath();
        calibrationCtx.arc(x, y, radius, 0, Math.PI * 2);
        calibrationCtx.fill();
        calibrationCtx.stroke();

        calibrationCtx.font = `bold ${Math.round(radius)}px Orbitron, sans-serif`;
        calibrationCtx.textAlign = 'center';
        calibrationCtx.textBaseline = 'middle';
        calibrationCtx.fillStyle = lane.color;
        calibrationCtx.fillText(lane.icon, x, y + 1);
        calibrationCtx.globalAlpha = 1;
    }

    if (hands && hands.length) {
        for (const hand of hands) {
            const x = hand.x * width;
            const y = hand.y * height;
            const grabbedLane = calibrationState?.dragLaneByHand?.[hand.id] || null;
            const color = grabbedLane
                ? '#ffd86c'
                : (calibrationState?.pairClose ? '#7ee7ff' : '#ffffff');
            calibrationCtx.fillStyle = color;
            calibrationCtx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
            calibrationCtx.lineWidth = 2;
            calibrationCtx.shadowBlur = 14;
            calibrationCtx.shadowColor = color;
            calibrationCtx.beginPath();
            calibrationCtx.arc(x, y, grabbedLane ? 12 : 10, 0, Math.PI * 2);
            calibrationCtx.fill();
            calibrationCtx.stroke();
            calibrationCtx.shadowBlur = 0;
        }
    }
}

function getJudgementWindows() {
    const tapWindow = clampNumber(GameConfig?.TAP_WINDOW_SEC, 0.03, 0.4, 0.16);
    const greatWindow = clampNumber(GameConfig?.GREAT_WINDOW_SEC, 0.02, tapWindow, Math.min(0.1, tapWindow));
    const perfectWindow = clampNumber(GameConfig?.PERFECT_WINDOW_SEC, 0.01, greatWindow, Math.min(0.05, greatWindow));
    return { tapWindow, greatWindow, perfectWindow };
}

function getJudgementFromError(absErrorSec) {
    const { tapWindow, greatWindow, perfectWindow } = getJudgementWindows();
    if (absErrorSec <= perfectWindow) return 'perfect';
    if (absErrorSec <= greatWindow) return 'great';
    if (absErrorSec <= tapWindow) return 'good';
    return null;
}

function applyJudgement(judgementKey, options = {}) {
    const meta = JUDGEMENT_META[judgementKey] || JUDGEMENT_META.miss;
    const comboBonus = clampNumber(GameConfig?.COMBO_BONUS_PER_STEP, 0, 0.2, 0.04);
    const maxCombo = Math.max(1, Math.round(Number(GameConfig?.MAX_COMBO ?? 300)));
    const basePoints = Number(options.basePoints ?? 0);
    const isMiss = judgementKey === 'miss';

    judgedCount += 1;
    judgedAccuracyPoints += meta.accuracy;
    currentAccuracy = judgedCount > 0 ? clamp01(judgedAccuracyPoints / judgedCount) : 0;

    if (isMiss) {
        combo = 0;
    } else {
        combo = Math.min(maxCombo, combo + 1);
        maxComboAchieved = Math.max(maxComboAchieved, combo);
        const pointsMultiplier = 1 + combo * comboBonus;
        score += Math.max(0, Math.round(basePoints * pointsMultiplier));
    }

    if (options.showFeedback !== false) {
        showFeedback(meta.feedbackText, meta.color, meta.feedbackClass);
    }

    if (!isMiss) {
        if (meta.soundKey) playRewardSound(meta.soundKey);
        if (combo > 0 && combo % 10 === 0) {
            playRewardSound('comboUp');
        }
        if (combo >= maxCombo) {
            playRewardSound('comboMax');
        }
    }

    updateComboIndicator();
    updateUI();
    syncEffectsState();
}

function countJudgedUnit() {
    if (!runtimeChart) return;
    runtimeChart.judgedUnits += 1;
}

function advanceTapJudgementStart(nowSec, tapWindow) {
    if (!runtimeChart) return;
    const taps = runtimeChart.taps;

    while (runtimeChart.tapJudgeStartIndex < taps.length) {
        const tap = taps[runtimeChart.tapJudgeStartIndex];

        if (tap.judged) {
            runtimeChart.tapJudgeStartIndex += 1;
            continue;
        }

        if (nowSec - tap.time > tapWindow) {
            tap.judged = true;
            tap.judgement = 'miss';
            countJudgedUnit();
            applyJudgement('miss');
            runtimeChart.tapJudgeStartIndex += 1;
            continue;
        }

        break;
    }
}

function processTapJudgements(nowSec, consumedLanes) {
    if (!runtimeChart) return;

    const { tapWindow } = getJudgementWindows();
    const pointsPerfect = Math.max(0, Math.round(Number(GameConfig?.SCORE_POINTS_PERFECT ?? 1000)));
    const pointsGreat = Math.max(0, Math.round(Number(GameConfig?.SCORE_POINTS_GREAT ?? 780)));
    const pointsGood = Math.max(0, Math.round(Number(GameConfig?.SCORE_POINTS_GOOD ?? 520)));
    const taps = runtimeChart.taps;

    advanceTapJudgementStart(nowSec, tapWindow);

    for (let i = runtimeChart.tapJudgeStartIndex; i < taps.length; i++) {
        const tap = taps[i];
        if (tap.judged) continue;

        const delta = nowSec - tap.time;
        if (delta < -tapWindow) {
            break;
        }

        if (!touchedLanes.has(tap.lane) || consumedLanes.has(tap.lane)) {
            continue;
        }

        const absError = Math.abs(delta);
        const judgement = getJudgementFromError(absError);
        if (!judgement) {
            continue;
        }

        tap.judged = true;
        tap.judgement = judgement;
        tap.errorSec = absError;
        consumedLanes.add(tap.lane);
        countJudgedUnit();

        let basePoints = pointsGood;
        if (judgement === 'great') basePoints = pointsGreat;
        if (judgement === 'perfect') basePoints = pointsPerfect;

        applyJudgement(judgement, { basePoints });
    }

    advanceTapJudgementStart(nowSec, tapWindow);
}

function advanceHoldJudgementStart(nowSec, tapWindow) {
    if (!runtimeChart) return;
    const holds = runtimeChart.holds;

    while (runtimeChart.holdJudgeStartIndex < holds.length) {
        const hold = holds[runtimeChart.holdJudgeStartIndex];

        if (hold.judged) {
            runtimeChart.holdJudgeStartIndex += 1;
            continue;
        }

        if (hold.state === 'pending' && nowSec > hold.startTime + tapWindow) {
            hold.judged = true;
            hold.judgement = 'miss';
            countJudgedUnit();
            applyJudgement('miss');
            runtimeChart.holdJudgeStartIndex += 1;
            continue;
        }

        break;
    }
}

function processHoldJudgements(nowSec) {
    if (!runtimeChart) return;

    const { tapWindow } = getJudgementWindows();
    const holdSuccessRatio = clampNumber(GameConfig?.HOLD_SUCCESS_RATIO, 0.3, 1, 0.75);
    const holdPoints = Math.max(0, Math.round(Number(GameConfig?.SCORE_POINTS_HOLD ?? 1200)));
    const holds = runtimeChart.holds;

    advanceHoldJudgementStart(nowSec, tapWindow);

    for (let i = runtimeChart.holdJudgeStartIndex; i < holds.length; i++) {
        const hold = holds[i];
        if (hold.judged) continue;

        if (hold.state === 'pending') {
            if (hold.startTime - nowSec > tapWindow) break;

            if (Math.abs(nowSec - hold.startTime) <= tapWindow && touchedLanes.has(hold.lane)) {
                hold.state = 'holding';
                hold.lastUpdateSec = nowSec;
                continue;
            }
        }

        if (hold.state === 'holding') {
            const updateUntilSec = Math.min(nowSec, hold.endTime);
            if (hold.lastUpdateSec === null) {
                hold.lastUpdateSec = updateUntilSec;
            }

            const dt = Math.max(0, updateUntilSec - hold.lastUpdateSec);
            if (dt > 0) {
                hold.heldTotalSec += dt;
                if (touchedLanes.has(hold.lane)) {
                    hold.heldGoodSec += dt;
                }
                hold.lastUpdateSec = updateUntilSec;
            }

            if (nowSec < hold.endTime + tapWindow) {
                continue;
            }

            const heldRatio = hold.heldTotalSec > 0 ? hold.heldGoodSec / hold.heldTotalSec : 0;
            hold.judged = true;

            if (heldRatio >= holdSuccessRatio) {
                let judgement = 'good';
                if (heldRatio >= 0.92) judgement = 'perfect';
                else if (heldRatio >= 0.82) judgement = 'great';
                hold.judgement = judgement;
                countJudgedUnit();
                applyJudgement(judgement, { basePoints: holdPoints });
            } else {
                hold.judgement = 'miss';
                countJudgedUnit();
                applyJudgement('miss');
            }
        }
    }

    advanceHoldJudgementStart(nowSec, tapWindow);
}

function computeExpectedLanes(nowSec, targetSet = null) {
    const expected = targetSet || new Set();
    expected.clear();
    if (!runtimeChart) return expected;

    const { tapWindow } = getJudgementWindows();
    const taps = runtimeChart.taps;
    const holds = runtimeChart.holds;

    for (let i = runtimeChart.tapJudgeStartIndex; i < taps.length; i++) {
        const tap = taps[i];
        if (tap.judged) continue;
        const delta = nowSec - tap.time;
        if (delta < -tapWindow) {
            break;
        }
        if (Math.abs(delta) <= tapWindow) {
            expected.add(tap.lane);
        }
    }

    for (let i = runtimeChart.holdJudgeStartIndex; i < holds.length; i++) {
        const hold = holds[i];
        if (hold.judged) continue;
        if (hold.state === 'pending') {
            const delta = nowSec - hold.startTime;
            if (delta < -tapWindow) {
                break;
            }
            if (Math.abs(delta) <= tapWindow) {
                expected.add(hold.lane);
            }
            continue;
        }
        if (hold.state === 'holding' && nowSec <= hold.endTime + tapWindow) {
            expected.add(hold.lane);
        }
    }

    return expected;
}

function processOffTargetPenalty(nowSec) {
    const graceSec = clampNumber(GameConfig?.OFF_TARGET_GRACE_SEC, 0, 0.6, 0.06);
    const cooldownSec = clampNumber(GameConfig?.OFF_TARGET_MISS_COOLDOWN_SEC, 0.05, 2, 0.32);

    const offTargetLanes = [];
    for (const laneId of touchedLanes) {
        if (!expectedLanes.has(laneId)) {
            offTargetLanes.push(laneId);
        }
    }

    if (!offTargetLanes.length) {
        offTargetSinceSec = null;
        return;
    }

    if (offTargetSinceSec === null) {
        offTargetSinceSec = nowSec;
        return;
    }

    if (nowSec - offTargetSinceSec < graceSec) {
        return;
    }

    if (nowSec - lastOffTargetPenaltySec < cooldownSec) {
        return;
    }

    lastOffTargetPenaltySec = nowSec;
    offTargetSinceSec = nowSec;
    applyJudgement('miss');
}

function processGameplayFrame(nowSec) {
    if (!isPlaying || !runtimeChart) return;
    if (!Number.isFinite(nowSec)) return;

    if (lastStatsUpdateTimeSec === null || nowSec < lastStatsUpdateTimeSec) {
        lastStatsUpdateTimeSec = nowSec;
    }
    const dt = Math.max(0, nowSec - lastStatsUpdateTimeSec);
    statsTrackedSec += dt;
    lastStatsUpdateTimeSec = nowSec;

    consumedLanesScratch.clear();
    processTapJudgements(nowSec, consumedLanesScratch);
    processHoldJudgements(nowSec);
    computeExpectedLanes(nowSec, expectedLanes);
    processOffTargetPenalty(nowSec);
    if (debugEnabled) {
        updateDebugOverlay(nowSec);
    }
}

function drawArrowGlyph(ctx, x, y, laneId, size, options = {}) {
    const lane = getLaneMeta(laneId);
    const alpha = Number.isFinite(options.alpha) ? options.alpha : 1;
    const color = options.color || lane.color;
    const lineWidth = options.lineWidth || Math.max(2, size * 0.12);

    ctx.save();
    ctx.globalAlpha = clamp01(alpha);
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.fillStyle = options.fillColor || 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.font = `bold ${Math.round(size * 1.25)}px Orbitron, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(lane.icon, x, y + 1);
    ctx.restore();
}

function getTravelSeconds() {
    return clampNumber(GameConfig?.NOTE_TRAVEL_TIME_SEC, 0.4, 4, 1.35);
}

function getApproachDistancePx(canvasHeight) {
    const configured = Number(GameConfig?.NOTE_APPROACH_DISTANCE_PX);
    if (Number.isFinite(configured) && configured > 0) {
        return Math.min(canvasHeight * 0.95, configured);
    }
    return Math.min(canvasHeight * 0.7, Math.max(180, canvasHeight * 0.45));
}

function getNoteY(noteTimeSec, receptorY, nowSec, travelSec, approachDistancePx) {
    const progress = (noteTimeSec - nowSec) / travelSec;
    return receptorY + progress * approachDistancePx;
}

function getLaneRealtimeStatus(laneId) {
    if (!isPlaying) return 'neutral';
    const isTouched = touchedLanes.has(laneId);
    const isExpected = expectedLanes.has(laneId);
    if (isExpected && isTouched) return 'success';
    if (isExpected || isTouched) return 'miss';
    return 'neutral';
}

function getHandLaneContactStatus(hand) {
    if (!hand) return 'neutral';
    const hitRadius = clampNumber(GameConfig?.LANE_HIT_RADIUS_NORM, 0.03, 0.2, 0.078);
    const hitRadiusSq = hitRadius * hitRadius;

    let touchingExpected = false;
    let touchingAny = false;

    for (const laneId of LANE_IDS) {
        const lanePos = lanePositions[laneId];
        if (!lanePos) continue;
        const dx = hand.x - lanePos.x;
        const dy = hand.y - lanePos.y;
        const inside = (dx * dx + dy * dy) <= hitRadiusSq;
        if (!inside) continue;

        touchingAny = true;
        if (expectedLanes.has(laneId)) {
            touchingExpected = true;
            break;
        }
    }

    if (!isPlaying) return 'neutral';
    if (touchingExpected) return 'success';
    if (touchingAny) return 'miss';
    return 'neutral';
}

function getStatusColor(status) {
    if (status === 'success') return '#2cff85';
    if (status === 'miss') return '#ff4f6f';
    return '#ffffff';
}

function drawLanesAndHands() {
    if (!playerCtx || !playerCanvas) return;
    const width = playerCanvas.width;
    const height = playerCanvas.height;
    const baseRadius = Math.max(15, Math.min(width, height) * 0.045);

    for (const lane of LANE_META) {
        const pos = lanePositions[lane.id];
        if (!pos) continue;
        const x = pos.x * width;
        const y = pos.y * height;
        const isTouched = touchedLanes.has(lane.id);
        const isExpected = expectedLanes.has(lane.id);
        const laneStatus = getLaneRealtimeStatus(lane.id);
        const laneColor = laneStatus === 'neutral' ? lane.color : getStatusColor(laneStatus);
        const alpha = isExpected || laneStatus !== 'neutral' ? 1 : 0.75;
        const glow = laneStatus === 'success' ? 0.24 : (isTouched ? 0.16 : 0);

        playerCtx.save();
        playerCtx.shadowColor = laneColor;
        playerCtx.shadowBlur = laneStatus === 'success' ? 28 : (laneStatus === 'miss' ? 22 : (isExpected ? 24 : (isTouched ? 16 : 0)));
        drawArrowGlyph(playerCtx, x, y, lane.id, baseRadius, {
            alpha,
            color: laneColor,
            fillColor: `rgba(0, 0, 0, ${0.32 - glow})`,
            lineWidth: laneStatus !== 'neutral' ? 5 : (isExpected ? 4 : 3)
        });
        playerCtx.restore();
    }

    if (currentHands.length) {
        for (const hand of currentHands) {
            const x = hand.x * width;
            const y = hand.y * height;
            const handStatus = getHandLaneContactStatus(hand);
            const handColor = getStatusColor(handStatus);

            playerCtx.save();
            playerCtx.fillStyle = handColor;
            playerCtx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
            playerCtx.lineWidth = 2;
            playerCtx.shadowBlur = 10;
            playerCtx.shadowColor = handColor;
            playerCtx.beginPath();
            playerCtx.arc(x, y, handStatus === 'neutral' ? 8 : 10, 0, Math.PI * 2);
            playerCtx.fill();
            playerCtx.stroke();
            playerCtx.restore();
        }
    }
}

function drawNotes(nowSec) {
    if (!runtimeChart || !playerCtx || !playerCanvas) return;

    const width = playerCanvas.width;
    const height = playerCanvas.height;
    const travelSec = getTravelSeconds();
    const approachDistancePx = getApproachDistancePx(height);
    const noteSize = Math.max(12, Math.min(width, height) * 0.038);

    const drawMinY = -noteSize * 1.6;
    const drawMaxY = height + noteSize * 1.6;
    const minReceptorY = LANE_IDS.reduce((min, laneId) => {
        const lanePos = lanePositions[laneId];
        if (!lanePos) return min;
        return Math.min(min, lanePos.y * height);
    }, Infinity);
    const fallbackReceptorY = height * 0.74;
    const safeMinReceptorY = Number.isFinite(minReceptorY) ? minReceptorY : fallbackReceptorY;
    const safeApproachDistance = Math.max(1, approachDistancePx);
    const timeMaxVisible = nowSec + ((drawMaxY - safeMinReceptorY) / safeApproachDistance) * travelSec;
    const holds = runtimeChart.holds;
    const taps = runtimeChart.taps;

    while (runtimeChart.holdDrawStartIndex < holds.length) {
        const hold = holds[runtimeChart.holdDrawStartIndex];
        if (hold.judged && hold.judgement === 'miss') {
            runtimeChart.holdDrawStartIndex += 1;
            continue;
        }
        if (hold.judged && nowSec > hold.endTime + 0.25) {
            runtimeChart.holdDrawStartIndex += 1;
            continue;
        }
        break;
    }

    for (let i = runtimeChart.holdDrawStartIndex; i < holds.length; i++) {
        const hold = holds[i];
        if (hold.judged && hold.judgement === 'miss') continue;
        if (hold.judged && hold.judgement && nowSec > hold.endTime + 0.25) continue;
        if (hold.startTime > timeMaxVisible) break;

        const lanePos = lanePositions[hold.lane];
        if (!lanePos) continue;
        const x = lanePos.x * width;
        const receptorY = lanePos.y * height;
        const startY = getNoteY(hold.startTime, receptorY, nowSec, travelSec, approachDistancePx);
        const endY = getNoteY(hold.endTime, receptorY, nowSec, travelSec, approachDistancePx);

        if ((startY < drawMinY && endY < drawMinY) || (startY > drawMaxY && endY > drawMaxY)) continue;

        const laneColor = hold.color || getLaneMeta(hold.lane).color;
        playerCtx.save();
        playerCtx.globalAlpha = hold.state === 'holding' ? 0.92 : 0.74;
        playerCtx.strokeStyle = laneColor;
        playerCtx.lineWidth = Math.max(6, noteSize * 0.55);
        playerCtx.lineCap = 'round';
        playerCtx.beginPath();
        playerCtx.moveTo(x, startY);
        playerCtx.lineTo(x, endY);
        playerCtx.stroke();
        playerCtx.restore();

        drawArrowGlyph(playerCtx, x, startY, hold.lane, noteSize, {
            alpha: hold.state === 'holding' ? 1 : 0.85,
            color: laneColor,
            lineWidth: 3
        });
    }

    while (runtimeChart.tapDrawStartIndex < taps.length) {
        const tap = taps[runtimeChart.tapDrawStartIndex];
        if (tap.judged && nowSec > tap.time + 0.2) {
            runtimeChart.tapDrawStartIndex += 1;
            continue;
        }
        break;
    }

    for (let i = runtimeChart.tapDrawStartIndex; i < taps.length; i++) {
        const tap = taps[i];
        if (tap.judged && nowSec > tap.time + 0.2) continue;
        if (tap.time > timeMaxVisible) break;

        const lanePos = lanePositions[tap.lane];
        if (!lanePos) continue;
        const x = lanePos.x * width;
        const receptorY = lanePos.y * height;
        const y = getNoteY(tap.time, receptorY, nowSec, travelSec, approachDistancePx);
        if (y < drawMinY || y > drawMaxY) continue;

        let alpha = 0.95;
        let color = tap.color || getLaneMeta(tap.lane).color;
        if (tap.judged) {
            alpha = tap.judgement === 'miss' ? 0.2 : 0.45;
            if (tap.judgement === 'miss') color = '#ff557f';
        }

        drawArrowGlyph(playerCtx, x, y, tap.lane, noteSize, {
            alpha,
            color,
            lineWidth: 3
        });
    }
}

function drawGameFrame() {
    if (!playerCtx || !playerCanvas) return;
    const nowSec = getSongTimeSec();

    playerCtx.clearRect(0, 0, playerCanvas.width, playerCanvas.height);
    drawNotes(nowSec);
    drawLanesAndHands();
}

function ensureRenderLoop() {
    if (renderLoopStarted) return;
    renderLoopStarted = true;

    const loop = () => {
        requestAnimationFrame(loop);

        if (isPlaying) {
            processGameplayFrame(getSongTimeSec());
        }
        drawGameFrame();
    };

    loop();
}

function ensureDebugOverlay() {
    if (debugOverlayEl) return debugOverlayEl;

    const container = document.querySelector('.video-container') || document.body;
    debugOverlayEl = document.createElement('div');
    debugOverlayEl.id = 'stepDanceDebugOverlay';
    debugOverlayEl.style.position = 'absolute';
    debugOverlayEl.style.top = '16px';
    debugOverlayEl.style.left = '16px';
    debugOverlayEl.style.zIndex = '20';
    debugOverlayEl.style.pointerEvents = 'none';
    debugOverlayEl.style.background = 'rgba(0, 0, 0, 0.62)';
    debugOverlayEl.style.padding = '10px 14px';
    debugOverlayEl.style.border = '2px solid #00d4ff';
    debugOverlayEl.style.borderRadius = '8px';
    debugOverlayEl.style.color = '#ffffff';
    debugOverlayEl.style.fontFamily = 'Orbitron, sans-serif';
    debugOverlayEl.style.fontSize = '13px';
    debugOverlayEl.style.maxWidth = '64%';
    container.appendChild(debugOverlayEl);
    return debugOverlayEl;
}

function updateDebugOverlay(nowSec) {
    if (!debugEnabled) {
        if (debugOverlayEl) debugOverlayEl.style.display = 'none';
        return;
    }

    const overlay = ensureDebugOverlay();
    overlay.style.display = 'block';

    const touched = [...touchedLanes].join(', ') || '-';
    const expected = [...expectedLanes].join(', ') || '-';

    let nextInfo = '-';
    if (runtimeChart) {
        let nextTap = null;
        for (let i = runtimeChart.tapJudgeStartIndex; i < runtimeChart.taps.length; i++) {
            const tap = runtimeChart.taps[i];
            if (!tap.judged) {
                nextTap = tap;
                break;
            }
        }

        let nextHold = null;
        for (let i = runtimeChart.holdJudgeStartIndex; i < runtimeChart.holds.length; i++) {
            const hold = runtimeChart.holds[i];
            if (!hold.judged) {
                nextHold = hold;
                break;
            }
        }

        const candidates = [];
        if (nextTap) candidates.push({ lane: nextTap.lane, time: nextTap.time, type: 'tap' });
        if (nextHold) candidates.push({ lane: nextHold.lane, time: nextHold.startTime, type: 'hold' });
        candidates.sort((a, b) => a.time - b.time);
        if (candidates.length) {
            const next = candidates[0];
            nextInfo = `${next.type.toUpperCase()} ${next.lane} in ${(next.time - nowSec).toFixed(2)}s`;
        }
    }

    overlay.innerHTML = `
        <div><strong>Time:</strong> ${nowSec.toFixed(2)}s</div>
        <div><strong>Touched:</strong> ${touched}</div>
        <div><strong>Expected:</strong> ${expected}</div>
        <div><strong>Next:</strong> ${nextInfo}</div>
    `;
}

function resizeGameCanvas() {
    if (!playerCanvas || !previewVideoEl) return;

    const videoWidth = previewVideoEl.videoWidth || 1280;
    const videoHeight = previewVideoEl.videoHeight || 720;
    if (!videoWidth || !videoHeight) return;

    const videoAspect = videoWidth / videoHeight;
    const availableWidth = Math.min(window.innerWidth, 1200);
    const availableHeight = window.innerHeight;
    const availableAspect = availableWidth / availableHeight;

    let renderWidth;
    let renderHeight;
    if (availableAspect > videoAspect) {
        renderHeight = availableHeight;
        renderWidth = renderHeight * videoAspect;
    } else {
        renderWidth = availableWidth;
        renderHeight = renderWidth / videoAspect;
    }

    const mainPanel = document.querySelector('.main-panel');
    if (mainPanel) {
        mainPanel.style.height = `${renderHeight}px`;
        mainPanel.style.maxHeight = `${renderHeight}px`;
    }

    const videoContainer = document.querySelector('.video-container');
    if (videoContainer) {
        videoContainer.style.height = `${renderHeight}px`;
        videoContainer.style.minHeight = `${renderHeight}px`;
    }

    playerCanvas.width = videoWidth;
    playerCanvas.height = videoHeight;
    playerCanvas.style.width = `${renderWidth}px`;
    playerCanvas.style.height = `${renderHeight}px`;
    playerCanvas.style.left = '0px';
    playerCanvas.style.top = '0px';

    previewVideoEl.style.width = `${renderWidth}px`;
    previewVideoEl.style.height = `${renderHeight}px`;
    previewVideoEl.style.left = '0px';
    previewVideoEl.style.top = '0px';

    const fxLayer = byId('effectsLayer');
    if (fxLayer) {
        fxLayer.style.width = `${renderWidth}px`;
        fxLayer.style.height = `${renderHeight}px`;
        fxLayer.style.left = '0px';
        fxLayer.style.top = '0px';
    }

    if (window.stepDanceResizeEffects) {
        window.stepDanceResizeEffects(renderWidth, renderHeight);
    }

    applyMirrorVisualState();
}

function resizeCalibrationCanvas() {
    if (!calibrationCanvas || !calibrationVideoEl) return;

    const videoWidth = calibrationVideoEl.videoWidth || 640;
    const videoHeight = calibrationVideoEl.videoHeight || 480;
    if (!videoWidth || !videoHeight) return;

    const maxWidth = window.innerWidth - 30;
    const maxHeight = Math.max(220, window.innerHeight * 0.45);
    const videoAspect = videoWidth / videoHeight;
    const availableAspect = maxWidth / maxHeight;

    let renderWidth;
    let renderHeight;
    if (availableAspect > videoAspect) {
        renderHeight = Math.min(maxHeight, videoHeight);
        renderWidth = renderHeight * videoAspect;
    } else {
        renderWidth = Math.min(maxWidth, videoWidth);
        renderHeight = renderWidth / videoAspect;
    }

    const preview = document.querySelector('.calibration-preview');
    if (preview) {
        preview.style.width = `${renderWidth}px`;
        preview.style.height = `${renderHeight}px`;
        preview.style.margin = '0 auto 15px auto';
    }

    calibrationCanvas.width = videoWidth;
    calibrationCanvas.height = videoHeight;
    calibrationCanvas.style.width = `${renderWidth}px`;
    calibrationCanvas.style.height = `${renderHeight}px`;

    calibrationVideoEl.style.width = `${renderWidth}px`;
    calibrationVideoEl.style.height = `${renderHeight}px`;

    applyMirrorVisualState();
}

function setGameControlsDisabled(disabled) {
    for (const id of ['playPauseBtn', 'resetBtn', 'recalibrateBtn']) {
        const el = byId(id);
        if (el) {
            el.disabled = disabled;
        }
    }
}

function showCountdownValue(value) {
    const overlay = byId('countdownOverlay');
    const valueEl = byId('countdownValue');
    if (!overlay || !valueEl) return;
    valueEl.textContent = value;
    overlay.classList.remove('hidden');
}

function hideCountdownOverlay() {
    byId('countdownOverlay')?.classList.add('hidden');
}

function waitMs(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

function hideStatsScreen() {
    byId('statsScreen')?.classList.add('hidden');
}

function showStatsScreen() {
    const finalScoreEl = byId('finalScore');
    const finalAccuracyEl = byId('finalAccuracy');
    const finalComboEl = byId('finalCombo');
    const finalDurationEl = byId('finalDuration');
    const finalDifficultyEl = byId('finalDifficulty');
    const statsScreen = byId('statsScreen');

    if (finalScoreEl) finalScoreEl.textContent = String(Math.floor(score));
    if (finalAccuracyEl) finalAccuracyEl.textContent = `${Math.round(currentAccuracy * 100)}%`;
    if (finalComboEl) finalComboEl.textContent = String(maxComboAchieved);
    if (finalDurationEl) finalDurationEl.textContent = `${statsTrackedSec.toFixed(1)}s`;
    if (finalDifficultyEl) finalDifficultyEl.textContent = DIFFICULTY_LABELS[selectedDifficultyKey] || selectedDifficultyKey;
    if (statsScreen) statsScreen.classList.remove('hidden');
}

function handleSongEnded() {
    if (!songAudioEl) return;
    isPlaying = false;
    isCountdownActive = false;
    hideCountdownOverlay();
    byId('playPauseBtn').textContent = 'Play';

    if (inputMode === 'video' && previewVideoEl) {
        previewVideoEl.pause();
    }

    syncEffectsState();
    updateUI();
    showStatsScreen();
}

function startPlaybackFromBeginning() {
    if (!songAudioEl || !runtimeChart) return;

    isPlaying = true;
    hideStatsScreen();
    resetRunState();
    syncEffectsState();
    notifyControlsActivity();

    songAudioEl.currentTime = 0;
    const playPromise = songAudioEl.play();
    if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
            showFeedback('CLICK PLAY', '#00d4ff', 'feedback-great');
            isPlaying = false;
            byId('playPauseBtn').textContent = 'Play';
            syncEffectsState();
        });
    }

    if (inputMode === 'video' && previewVideoEl) {
        previewVideoEl.currentTime = 0;
        previewVideoEl.play().catch(() => { });
    }

    byId('playPauseBtn').textContent = 'Pause';
}

async function startSongWithCountdown() {
    if (!isCalibrated || !songAudioEl || !runtimeChart || isCountdownActive) return;

    hideStatsScreen();
    isCountdownActive = true;
    setGameControlsDisabled(true);
    isPlaying = false;

    try {
        for (const value of ['3', '2', '1']) {
            if (!isCountdownActive) return;
            showCountdownValue(value);
            await waitMs(800);
        }

        if (!isCountdownActive) return;
        startPlaybackFromBeginning();
    } finally {
        hideCountdownOverlay();
        setGameControlsDisabled(false);
        isCountdownActive = false;
    }
}

function startGameAfterCalibration() {
    startSongWithCountdown();
}

function togglePlayPause() {
    notifyControlsActivity();

    if (!isCalibrated) {
        alert('Please complete calibration first.');
        return;
    }
    if (!songAudioEl || !runtimeChart) {
        alert('No chart/song loaded yet.');
        return;
    }
    if (isCountdownActive) {
        return;
    }

    if (!isPlaying) {
        if (songAudioEl.ended || songAudioEl.currentTime <= 0.01) {
            startGameAfterCalibration();
            return;
        }

        isPlaying = true;
        songAudioEl.play().catch(() => { });
        if (inputMode === 'video' && previewVideoEl) {
            previewVideoEl.play().catch(() => { });
        }
        byId('playPauseBtn').textContent = 'Pause';
    } else {
        isPlaying = false;
        songAudioEl.pause();
        if (inputMode === 'video' && previewVideoEl) {
            previewVideoEl.pause();
        }
        byId('playPauseBtn').textContent = 'Play';
    }

    syncEffectsState();
}

function resetGame() {
    isCountdownActive = false;
    hideCountdownOverlay();
    hideStatsScreen();
    setGameControlsDisabled(false);
    isPlaying = false;

    if (songAudioEl) {
        songAudioEl.pause();
        songAudioEl.currentTime = 0;
    }
    if (inputMode === 'video' && previewVideoEl) {
        previewVideoEl.pause();
        previewVideoEl.currentTime = 0;
    }

    resetRunState();
    byId('playPauseBtn').textContent = 'Play';
    notifyControlsActivity();
}

function retrySong() {
    if (!isCalibrated) return;
    hideStatsScreen();
    startGameAfterCalibration();
}

function backToStart() {
    window.location.reload();
}

function updateUI() {
    byId('score').textContent = String(Math.floor(score));
    byId('combo').textContent = String(combo);
    byId('accuracy').textContent = `${Math.round(clamp01(currentAccuracy) * 100)}%`;

    const warningEl = byId('accuracyWarning');
    if (warningEl) {
        warningEl.textContent = touchedLanes.size > 0 && expectedLanes.size === 0 && isPlaying
            ? 'Off-chart touch'
            : '';
    }
}

function populateSongSelect() {
    const select = byId('songSelect');
    if (!select) return;

    select.innerHTML = '';
    for (const song of BUILT_IN_SONGS) {
        const option = document.createElement('option');
        option.value = song.id;
        option.textContent = song.label;
        select.appendChild(option);
    }
    if (BUILT_IN_SONGS.length) {
        select.value = BUILT_IN_SONGS[0].id;
    }
}

async function initGame() {
    const startBtn = byId('startBtn');
    const loadingEl = byId('loading');
    if (startBtn) startBtn.disabled = true;
    loadingEl?.classList.add('active');

    cleanupObjectUrls();

    try {
        await getGameConfig();
        initializeRewardSounds();
        applyDifficultyPresetToGameConfig(byId('difficultySelect')?.value, { syncSelect: true, syncInputs: true });

        const resolvedSong = await resolveSongAssets();
        const parsedChart = StepDanceCore.parseSscData(resolvedSong.chartText, selectedDifficultyKey);
        if (!parsedChart.chart || (!parsedChart.tapNotes.length && !parsedChart.holdNotes.length)) {
            throw new Error('No dance-single notes found for the selected difficulty.');
        }

        currentSongAsset = resolvedSong;
        currentChartData = parsedChart;
        runtimeChart = buildRuntimeChart(parsedChart);
        lanePositions = copyLanePositions(GameConfig?.DEFAULT_LANE_POSITIONS || getDefaultLanePositions());
        resetRunState();

        songAudioEl = byId('songAudio');
        if (!songAudioEl) {
            throw new Error('Missing #songAudio element.');
        }
        songAudioEl.src = resolvedSong.audioSrc;
        songAudioEl.currentTime = 0;
        songAudioEl.onended = handleSongEnded;

        playerCanvas = byId('playerCanvas');
        if (!playerCanvas) {
            throw new Error('Missing #playerCanvas element.');
        }
        playerCtx = playerCanvas.getContext('2d');
        calibrationCanvas = byId('calibrationCanvas');
        calibrationCtx = calibrationCanvas?.getContext('2d') || null;

        await setupPoseEngine();
        await setupInputSource();

        byId('setupScreen')?.classList.add('hidden');
        byId('gameScreen')?.classList.remove('hidden');
        hideStatsScreen();

        updateCurrentSongLabel();
        updateUI();
        syncEffectsState();
        resizeGameCanvas();
        resizeCalibrationCanvas();
        ensureRenderLoop();

        setTimeout(resizeGameCanvas, 120);
        setTimeout(resizeGameCanvas, 320);

        startCalibration();
    } catch (error) {
        console.error(error);
        alert(`Error starting StepDance: ${error.message}`);
    } finally {
        loadingEl?.classList.remove('active');
        if (startBtn) startBtn.disabled = false;
    }
}

function bindUIEvents() {
    byId('startBtn')?.addEventListener('click', initGame);
    byId('playPauseBtn')?.addEventListener('click', togglePlayPause);
    byId('resetBtn')?.addEventListener('click', resetGame);
    byId('recalibrateBtn')?.addEventListener('click', startCalibration);
    byId('skipCalibrationBtn')?.addEventListener('click', skipCalibration);
    byId('retrySongBtn')?.addEventListener('click', retrySong);
    byId('backToStartBtn')?.addEventListener('click', backToStart);

    byId('inputMode')?.addEventListener('change', (event) => {
        const mode = event.target.value;
        const playerVideoFile = byId('playerVideoFile');
        if (playerVideoFile) {
            playerVideoFile.style.display = mode === 'video' ? 'block' : 'none';
        }
    });

    byId('mirrorToggle')?.addEventListener('click', () => {
        const toggle = byId('mirrorToggle');
        isMirrorEnabled = !isMirrorEnabled;
        toggle?.classList.toggle('active', isMirrorEnabled);
        applyMirrorVisualState();
        if (!isCalibrated) {
            drawCalibrationOverlay(currentHands);
        }
    });

    byId('enable-effectsToggle')?.addEventListener('click', () => {
        const toggle = byId('enable-effectsToggle');
        effectsEnabled = !effectsEnabled;
        toggle?.classList.toggle('active', effectsEnabled);
        syncEffectsState();
    });

    byId('debugToggle')?.addEventListener('click', () => {
        const toggle = byId('debugToggle');
        debugEnabled = !debugEnabled;
        toggle?.classList.toggle('active', debugEnabled);
        updateDebugOverlay(getSongTimeSec());
    });

    window.addEventListener('resize', () => {
        resizeGameCanvas();
        resizeCalibrationCanvas();
        applyMirrorVisualState();
        if (!isCalibrated) {
            drawCalibrationOverlay(currentHands);
        }
    });
}

function initializeApp() {
    populateSongSelect();
    initializeDifficultyControls();
    bindUIEvents();
    initializeControlsAutoHide();

    getGameConfig()
        .then((config) => {
            if (isMirrorEnabled === null) {
                isMirrorEnabled = !!config.MIRROR_INPUT_DEFAULT;
            }
            if (effectsEnabled === null) {
                effectsEnabled = !!config.EFFECTS_ENABLED_DEFAULT;
            }
            debugEnabled = !!config.DEBUG_ENABLED_DEFAULT;

            byId('mirrorToggle')?.classList.toggle('active', !!isMirrorEnabled);
            byId('enable-effectsToggle')?.classList.toggle('active', !!effectsEnabled);
            byId('debugToggle')?.classList.toggle('active', !!debugEnabled);

            applyDifficultyPresetToGameConfig(selectedDifficultyKey, { syncSelect: true, syncInputs: true });
            lanePositions = copyLanePositions(config.DEFAULT_LANE_POSITIONS || getDefaultLanePositions());
            applyMirrorVisualState();
            syncEffectsState();
            updateUI();
        })
        .catch((error) => {
            console.error('Failed to initialize config:', error);
            alert(`Failed to load config.json: ${error.message}`);
        });
}

initializeApp();
