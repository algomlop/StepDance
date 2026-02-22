const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const core = require('../stepdance_core.js');

function testBeatToSecondsWithOffsetAndStops() {
    const ssc = `
#TITLE:Timing Test;
#OFFSET:1.500;
#BPMS:0.000=120.000,8.000=240.000;
#STOPS:12.000=0.250;
#NOTEDATA:;
#STEPSTYPE:dance-single;
#DIFFICULTY:Medium;
#NOTES:
0000
0000
0000
0001
;
`;
    const timing = core.parseTimingData(ssc);
    assert.equal(core.beatToSeconds(0, timing), -1.5);
    assert.equal(Number(core.beatToSeconds(4, timing).toFixed(3)), 0.5);
    assert.equal(Number(core.beatToSeconds(12, timing).toFixed(3)), 3.75);
}

function testDifficultySelectionAndHoldParsing() {
    const ssc = `
#TITLE:Chart Select Test;
#OFFSET:0.000;
#BPMS:0.000=120.000;
#NOTEDATA:;
#STEPSTYPE:dance-single;
#DIFFICULTY:Easy;
#NOTES:
1000
0000
0000
0000
;
#NOTEDATA:;
#STEPSTYPE:dance-single;
#DIFFICULTY:Hard;
#NOTES:
2000
0000
0000
3000
;
`;
    const easy = core.parseSscData(ssc, 'easy');
    assert.equal(easy.chart.difficulty.toLowerCase(), 'easy');
    assert.equal(easy.tapNotes.length, 1);
    assert.equal(easy.holdNotes.length, 0);

    const expert = core.parseSscData(ssc, 'expert');
    assert.equal(expert.chart.difficulty.toLowerCase(), 'hard');
    assert.equal(expert.tapNotes.length, 0);
    assert.equal(expert.holdNotes.length, 1);
    assert.ok(expert.holdNotes[0].endTime > expert.holdNotes[0].startTime);
}

function testBundledSongParsing() {
    const bundledChartPath = path.resolve(__dirname, '..', 'songs', 'Topping', 'Topping.ssc');
    const chartText = fs.readFileSync(bundledChartPath, 'utf8');
    const parsed = core.parseSscData(chartText, 'medium');

    assert.ok(parsed.chart);
    assert.equal(parsed.chart.stepstype, 'dance-single');
    assert.ok(parsed.tapNotes.length + parsed.holdNotes.length > 100);
}

function run() {
    testBeatToSecondsWithOffsetAndStops();
    testDifficultySelectionAndHoldParsing();
    testBundledSongParsing();
    console.log('StepDance core tests passed.');
}

run();
