/**
 * StepDance core chart/timing helpers.
 * Pure logic that can run both in browser and Node tests.
 */
(function stepDanceCoreModule(root) {
    'use strict';

    const LANE_IDS = ['left', 'down', 'up', 'right'];

    const DIFFICULTY_ALIASES = {
        easy: ['beginner', 'easy', 'basic', 'light', 'novice'],
        medium: ['medium', 'normal', 'standard', 'another', 'difficult'],
        expert: ['hard', 'challenge', 'expert', 'oni', 'maniac']
    };

    function normalizeText(input) {
        return String(input || '').replace(/\r/g, '');
    }

    function normalizeDifficultyKey(value, fallback = 'medium') {
        const normalized = String(value || '').trim().toLowerCase();
        return normalized === 'easy' || normalized === 'medium' || normalized === 'expert'
            ? normalized
            : fallback;
    }

    function extractTagValue(block, tagName) {
        if (!block) return '';
        const regex = new RegExp(`#${tagName}:([\\s\\S]*?);`, 'i');
        const match = block.match(regex);
        return match ? match[1].trim() : '';
    }

    function parseBeatValuePairs(raw) {
        const pairs = [];
        if (!raw) return pairs;

        const chunks = String(raw)
            .split(',')
            .map((part) => part.trim())
            .filter(Boolean);

        for (const chunk of chunks) {
            const [beatRaw, valueRaw] = chunk.split('=');
            const beat = Number(beatRaw);
            const value = Number(valueRaw);
            if (!Number.isFinite(beat) || !Number.isFinite(value)) continue;
            pairs.push({ beat, value });
        }

        pairs.sort((a, b) => a.beat - b.beat);
        return pairs;
    }

    function parseTimingData(sscText) {
        const normalized = normalizeText(sscText);
        const rawOffset = Number(extractTagValue(normalized, 'OFFSET'));
        const offset = Number.isFinite(rawOffset) ? rawOffset : 0;

        let bpms = parseBeatValuePairs(extractTagValue(normalized, 'BPMS'))
            .map((item) => ({
                beat: item.beat,
                bpm: item.value
            }))
            .filter((item) => item.bpm > 0);

        if (!bpms.length) {
            bpms = [{ beat: 0, bpm: 120 }];
        } else if (bpms[0].beat > 0) {
            bpms.unshift({ beat: 0, bpm: bpms[0].bpm });
        }

        const stops = parseBeatValuePairs(extractTagValue(normalized, 'STOPS'))
            .map((item) => ({
                beat: item.beat,
                duration: Math.max(0, item.value)
            }))
            .filter((item) => item.duration > 0);

        return { offset, bpms, stops };
    }

    function beatToSeconds(beat, timing) {
        const beatNum = Number(beat);
        if (!Number.isFinite(beatNum)) return 0;

        const safeTiming = timing || parseTimingData('');
        const bpms = safeTiming.bpms || [{ beat: 0, bpm: 120 }];
        const stops = safeTiming.stops || [];
        const offset = Number.isFinite(safeTiming.offset) ? safeTiming.offset : 0;

        let seconds = 0;

        for (let i = 0; i < bpms.length; i++) {
            const segment = bpms[i];
            const nextSegment = bpms[i + 1];
            const segmentStart = segment.beat;

            if (beatNum <= segmentStart) break;

            const segmentEnd = nextSegment
                ? Math.min(beatNum, nextSegment.beat)
                : beatNum;

            if (segmentEnd > segmentStart) {
                seconds += (segmentEnd - segmentStart) * (60 / segment.bpm);
            }

            if (nextSegment && beatNum < nextSegment.beat) break;
        }

        for (const stop of stops) {
            if (stop.beat <= beatNum) {
                seconds += stop.duration;
            } else {
                break;
            }
        }

        return seconds - offset;
    }

    function getNotedataBlocks(sscText) {
        const normalized = normalizeText(sscText);
        const parts = normalized.split(/#NOTEDATA\s*:/i);
        parts.shift();
        return parts.map((part) => `#NOTEDATA:${part}`);
    }

    function parseChartBlock(block) {
        const stepstype = extractTagValue(block, 'STEPSTYPE').trim().toLowerCase();
        const difficulty = extractTagValue(block, 'DIFFICULTY').trim();
        const description = extractTagValue(block, 'DESCRIPTION').trim();
        const chartName = extractTagValue(block, 'CHARTNAME').trim();
        const meterRaw = Number(extractTagValue(block, 'METER'));
        const notesRaw = extractTagValue(block, 'NOTES');

        return {
            stepstype,
            difficulty,
            description,
            chartName,
            meter: Number.isFinite(meterRaw) ? meterRaw : null,
            notesRaw
        };
    }

    function getDifficultyDistance(chartDifficulty, targetDifficulty) {
        const normalizedChartDifficulty = String(chartDifficulty || '').trim().toLowerCase();
        const normalizedTarget = normalizeDifficultyKey(targetDifficulty);
        const aliases = DIFFICULTY_ALIASES[normalizedTarget] || [];

        if (aliases.includes(normalizedChartDifficulty)) return 0;

        if (normalizedTarget === 'easy') {
            if (DIFFICULTY_ALIASES.medium.includes(normalizedChartDifficulty)) return 1;
            if (DIFFICULTY_ALIASES.expert.includes(normalizedChartDifficulty)) return 2;
            return 3;
        }

        if (normalizedTarget === 'medium') {
            if (DIFFICULTY_ALIASES.easy.includes(normalizedChartDifficulty)) return 1;
            if (DIFFICULTY_ALIASES.expert.includes(normalizedChartDifficulty)) return 1;
            return 2;
        }

        if (normalizedTarget === 'expert') {
            if (DIFFICULTY_ALIASES.medium.includes(normalizedChartDifficulty)) return 1;
            if (DIFFICULTY_ALIASES.easy.includes(normalizedChartDifficulty)) return 2;
            return 3;
        }

        return 2;
    }

    function getMeasureRows(rawMeasure) {
        const rows = [];
        if (!rawMeasure) return rows;

        const lines = normalizeText(rawMeasure).split('\n');
        for (const rawLine of lines) {
            const line = rawLine.trim();
            if (!line || line.startsWith('//')) continue;
            if (!/^[0-9A-Za-z]{4}$/.test(line)) continue;
            rows.push(line.toUpperCase());
        }

        return rows;
    }

    function parseNotes(notesRaw, timing) {
        const tapNotes = [];
        const holdNotes = [];
        const mineNotes = [];

        const measures = normalizeText(notesRaw)
            .split(',')
            .map((measure) => measure.trim());

        const openHoldsByLane = [null, null, null, null];

        function laneIdFromIndex(index) {
            return LANE_IDS[index] || 'left';
        }

        function pushTap(laneIndex, beat) {
            tapNotes.push({
                lane: laneIdFromIndex(laneIndex),
                beat,
                time: beatToSeconds(beat, timing)
            });
        }

        function pushHold(laneIndex, startBeat, endBeat) {
            const safeEndBeat = Math.max(endBeat, startBeat + 1 / 192);
            holdNotes.push({
                lane: laneIdFromIndex(laneIndex),
                startBeat,
                endBeat: safeEndBeat,
                startTime: beatToSeconds(startBeat, timing),
                endTime: beatToSeconds(safeEndBeat, timing)
            });
        }

        for (let measureIndex = 0; measureIndex < measures.length; measureIndex++) {
            const measureRows = getMeasureRows(measures[measureIndex]);
            if (!measureRows.length) continue;

            const beatPerRow = 4 / measureRows.length;

            for (let rowIndex = 0; rowIndex < measureRows.length; rowIndex++) {
                const row = measureRows[rowIndex];
                const beat = measureIndex * 4 + rowIndex * beatPerRow;

                for (let laneIndex = 0; laneIndex < 4; laneIndex++) {
                    const token = row[laneIndex] || '0';

                    if (token === '0') continue;

                    if (token === '1') {
                        pushTap(laneIndex, beat);
                        continue;
                    }

                    if (token === '2' || token === '4') {
                        const openBeat = openHoldsByLane[laneIndex];
                        if (openBeat !== null) {
                            pushHold(laneIndex, openBeat, beat);
                        }
                        openHoldsByLane[laneIndex] = beat;
                        continue;
                    }

                    if (token === '3') {
                        const openBeat = openHoldsByLane[laneIndex];
                        if (openBeat === null) {
                            pushTap(laneIndex, beat);
                        } else {
                            pushHold(laneIndex, openBeat, beat);
                            openHoldsByLane[laneIndex] = null;
                        }
                        continue;
                    }

                    if (token === 'M') {
                        mineNotes.push({
                            lane: laneIdFromIndex(laneIndex),
                            beat,
                            time: beatToSeconds(beat, timing)
                        });
                    }
                }
            }
        }

        for (let laneIndex = 0; laneIndex < openHoldsByLane.length; laneIndex++) {
            const openBeat = openHoldsByLane[laneIndex];
            if (openBeat === null) continue;
            pushHold(laneIndex, openBeat, openBeat + 1);
        }

        tapNotes.sort((a, b) => a.time - b.time || a.beat - b.beat);
        holdNotes.sort((a, b) => a.startTime - b.startTime || a.startBeat - b.startBeat);
        mineNotes.sort((a, b) => a.time - b.time || a.beat - b.beat);

        const allNotes = [
            ...tapNotes.map((note) => ({ type: 'tap', lane: note.lane, time: note.time, beat: note.beat })),
            ...holdNotes.map((note) => ({
                type: 'hold',
                lane: note.lane,
                time: note.startTime,
                endTime: note.endTime,
                beat: note.startBeat,
                endBeat: note.endBeat
            }))
        ].sort((a, b) => a.time - b.time);

        return {
            tapNotes,
            holdNotes,
            mineNotes,
            allNotes
        };
    }

    function pickDanceSingleChart(charts, difficultyKey) {
        const targetDifficulty = normalizeDifficultyKey(difficultyKey);
        const danceSingleCharts = charts
            .filter((chart) => chart.stepstype === 'dance-single')
            .filter((chart) => typeof chart.notesRaw === 'string' && chart.notesRaw.trim().length > 0);

        if (!danceSingleCharts.length) return null;

        const ranked = danceSingleCharts
            .map((chart) => ({
                chart,
                distance: getDifficultyDistance(chart.difficulty, targetDifficulty),
                meter: Number.isFinite(chart.meter) ? chart.meter : 0
            }))
            .sort((a, b) => {
                if (a.distance !== b.distance) return a.distance - b.distance;
                return a.meter - b.meter;
            });

        return ranked[0].chart;
    }

    function parseSscData(sscText, difficultyKey = 'medium') {
        const normalized = normalizeText(sscText);
        const timing = parseTimingData(normalized);
        const title = extractTagValue(normalized, 'TITLE');
        const artist = extractTagValue(normalized, 'ARTIST');
        const music = extractTagValue(normalized, 'MUSIC');

        const chartBlocks = getNotedataBlocks(normalized).map(parseChartBlock);
        const selectedChart = pickDanceSingleChart(chartBlocks, difficultyKey);

        if (!selectedChart) {
            return {
                title,
                artist,
                music,
                timing,
                chart: null,
                tapNotes: [],
                holdNotes: [],
                mineNotes: [],
                allNotes: []
            };
        }

        const notes = parseNotes(selectedChart.notesRaw, timing);

        return {
            title,
            artist,
            music,
            timing,
            chart: {
                stepstype: selectedChart.stepstype,
                difficulty: selectedChart.difficulty,
                description: selectedChart.description,
                chartName: selectedChart.chartName,
                meter: selectedChart.meter
            },
            tapNotes: notes.tapNotes,
            holdNotes: notes.holdNotes,
            mineNotes: notes.mineNotes,
            allNotes: notes.allNotes
        };
    }

    const api = {
        LANE_IDS,
        normalizeDifficultyKey,
        parseTimingData,
        beatToSeconds,
        parseSscData
    };

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = api;
    }

    root.StepDanceCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
