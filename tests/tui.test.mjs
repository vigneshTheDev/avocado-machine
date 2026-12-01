import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {PassThrough, Writable} from 'node:stream';
import {stripVTControlCharacters} from 'node:util';
import React from 'react';
import {render} from 'ink';
import {startTui, renderMarkdownLines, calculateShortcutLines, practiceShortcuts} from '../src/tui.mjs';

test('startTui is exported and callable', () => {
  assert.equal(typeof startTui, 'function');
});

test('renderMarkdownLines handles empty content', () => {
  const lines = renderMarkdownLines('', 5, 40);
  assert.deepEqual(lines, ['Select a problem to see its description.']);
});

test('renderMarkdownLines caps output to maxLines and reflows to width', () => {
  const longText = 'This is a very long sentence that will definitely need to wrap across multiple lines because the target width is small.';
  const lines = renderMarkdownLines(longText, 2, 30);
  assert.equal(lines.length <= 2, true);
  for (const line of lines) {
    const clean = line.replace(/\u001b\[[0-9;]*m/g, '');
    assert.equal(clean.length <= 30, true);
  }
});

test('calculateShortcutLines accurately derives lines based on available columns', () => {
  // Narrow minimum terminal (60 cols, 58 avail): wraps to 3 lines
  assert.equal(calculateShortcutLines(practiceShortcuts, 58), 3);
  // Medium terminal (80 cols, 78 avail): wraps to 2 lines
  assert.equal(calculateShortcutLines(practiceShortcuts, 78), 2);
  // 130 terminal cols (128 avail): wraps to 2 lines
  assert.equal(calculateShortcutLines(practiceShortcuts, 128), 2);
  // Wide terminal (160 cols, 158 avail): fits in 1 line
  assert.equal(calculateShortcutLines(practiceShortcuts, 158), 1);
  // Empty shortcuts list
  assert.equal(calculateShortcutLines([], 80), 0);
});

test('TUI shows collection solved counts, refreshes after grading, and keeps totals across filters', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'avocado-tui-solved-'));
  let instance;
  try {
    fs.mkdirSync(path.join(dir, 'src'));
    for (const file of ['core.mjs', 'tui.mjs']) {
      fs.copyFileSync(fileURLToPath(new URL(`../src/${file}`, import.meta.url)), path.join(dir, 'src', file));
    }
    fs.symlinkSync(fileURLToPath(new URL('../node_modules', import.meta.url)), path.join(dir, 'node_modules'), 'dir');
    const core = await import(pathToFileURL(path.join(dir, 'src', 'core.mjs')).href);
    const {App} = await import(pathToFileURL(path.join(dir, 'src', 'tui.mjs')).href);
    core.addProblem('dsa', 'One');
    core.addProblem('dsa', 'Two');
    core.addProblem('dsa', 'Three');
    core.gradeProblem('dsa', 1, 5);
    fs.mkdirSync(path.join(dir, 'collections', 'empty'));

    const frames = [];
    const stdout = new Writable({write(chunk, encoding, callback) {
      const text = stripVTControlCharacters(chunk.toString());
      if (text.trim()) frames.push(text);
      callback();
    }});
    stdout.columns = 80;
    stdout.rows = 24;
    const stdin = new PassThrough();
    stdin.isTTY = true;
    stdin.setRawMode = () => {};
    stdin.ref = () => {};
    stdin.unref = () => {};
    instance = render(React.createElement(App, {initialCollection: 'dsa', initialCount: 1}), {
      stdout, stdin, stderr: stdout, debug: true, patchConsole: false
    });
    const frame = () => frames.at(-1);
    async function press(input) {
      stdin.write(input);
      await new Promise(resolve => setTimeout(resolve, 30));
      await instance.waitUntilRenderFlush();
    }
    async function command(input) {
      await press(input);
      await press('\r');
    }
    await instance.waitUntilRenderFlush();
    assert.match(frame(), /dsa.*1\/3 solved/);
    await command('/done 2 3');
    assert.match(frame(), /dsa.*2\/3 solved/);
    await command('/done 2 0');
    assert.match(frame(), /dsa.*2\/3 solved/);
    await press('s');
    await press('no-match');
    await press('\r');
    assert.match(frame(), /No matching problems/);
    assert.match(frame(), /dsa.*2\/3 solved/);
    for (const mode of ['new', 'review']) {
      await command(`/${mode} dsa`);
      assert.match(frame(), /dsa.*2\/3 solved/);
    }
    await press('\u001b');
    assert.match(frame(), /dsa\s+2\/3 solved/);
    assert.match(frame(), /empty\s+0\/0 solved/);
  } finally {
    instance?.cleanup();
    fs.rmSync(dir, {recursive: true, force: true});
  }
});
