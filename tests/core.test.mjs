import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL, fileURLToPath} from 'node:url';
import {collectionProgress, newMetadata, nextSm2, problems, root, searchGroups, startProblemFiles, suggestions, testCommand} from '../src/core.mjs';

function item(id, dueDate = null) {
  const metadata = newMetadata(id, `Problem ${id}`);
  if (dueDate) metadata.variants.ts.sm2 = {...metadata.variants.ts.sm2, lastGrade: 5, dueDate};
  return {...metadata, sm2: metadata.variants.ts.sm2};
}

test('suggestions include overdue reviews oldest first and fill unused slots', () => {
  const items = [item(1, '2026-09-26'), item(2, '2026-09-20'), item(3), item(4), item(5), item(6), item(7), item(8)];
  const normal = suggestions(items, undefined, '2026-09-26');
  assert.deepEqual(normal.due.map(problem => problem.id), [2, 1]);
  assert.deepEqual(normal.fresh.map(problem => problem.id), [3, 4, 5, 6]);
  const larger = suggestions(items, 5, '2026-09-26');
  assert.deepEqual(larger.due.map(problem => problem.id), [2, 1]);
  assert.deepEqual(larger.fresh.map(problem => problem.id), [3, 4, 5]);
});

test('new and review suggestions include only their selected category', () => {
  const items = [item(1, '2026-09-20'), item(2), item(3, '2026-10-01'), item(4), item(5, '2026-09-25')];
  assert.deepEqual(suggestions(items, undefined, '2026-09-26', 'new').fresh.map(problem => problem.id), [2, 4]);
  assert.deepEqual(suggestions(items, undefined, '2026-09-26', 'new').due, []);
  assert.deepEqual(suggestions(items, 1, '2026-09-26', 'review').due.map(problem => problem.id), [1]);
  assert.deepEqual(suggestions(items, undefined, '2026-09-26', 'review').due.map(problem => problem.id), [1, 5]);
  assert.deepEqual(suggestions(items, undefined, '2026-09-26', 'review').fresh, []);
});

test('SM-2 advances on grades and restarts weak recall tomorrow', () => {
  const initial = newMetadata(1, 'One').variants.ts.sm2;
  const first = nextSm2(initial, 5, '2026-09-26');
  assert.equal(first.intervalDays, 1);
  assert.equal(first.dueDate, '2026-09-27');
  const second = nextSm2(first, 5, '2026-09-27');
  assert.equal(second.intervalDays, 6);
  const third = nextSm2(second, 5, '2026-10-03');
  assert.equal(third.intervalDays, 17);
  const weak = nextSm2(third, 1, '2026-10-19');
  assert.equal(weak.repetitions, 0);
  assert.equal(weak.dueDate, '2026-10-20');
  assert.throws(() => nextSm2(initial, 6), /Grade/);
});

test('search includes matches outside suggestions in current collection', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'avocado-search-'));
  try {
    const items = [item(1), item(2), item(3)].map(problem => {
      const problemDir = path.join(dir, String(problem.id));
      fs.mkdirSync(problemDir);
      fs.writeFileSync(path.join(problemDir, 'description.md'), problem.id === 3 ? 'Find a graph path' : 'Sort values');
      return {...problem, dir: problemDir};
    });
    const groups = searchGroups(items, {due: [], fresh: items.slice(0, 2)}, 'graph');
    assert.deepEqual(groups.current.map(problem => problem.id), [3]);
    assert.deepEqual(groups.fresh, []);
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
});

test('starting an attempt archives the previous solution and resets from template', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'avocado-attempt-'));
  try {
    fs.mkdirSync(path.join(dir, 'ts'));
    fs.writeFileSync(path.join(dir, 'ts', 'solution.template.ts'), 'export const answer = 0;\n');
    fs.writeFileSync(path.join(dir, 'ts', 'solution.ts'), 'export const answer = 42;\n');
    const result = startProblemFiles({dir, variants: {ts: {sm2: {lastGrade: 5}}}}, new Date('2026-09-26T12:00:00.000Z'));
    assert.equal(fs.readFileSync(result.archive, 'utf8'), 'export const answer = 42;\n');
    assert.equal(fs.readFileSync(result.solution, 'utf8'), 'export const answer = 0;\n');
    const again = startProblemFiles({dir, variants: {ts: {sm2: {lastGrade: 5}}}}, new Date('2026-09-26T12:00:00.000Z'));
    assert.equal(again.archive, null);
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
});

test('starting a new scaffold skips a redundant archive of its untouched starter', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'avocado-new-'));
  try {
    fs.mkdirSync(path.join(dir, 'ts'));
    fs.writeFileSync(path.join(dir, 'ts', 'solution.template.ts'), '// Start here\n');
    fs.writeFileSync(path.join(dir, 'ts', 'solution.ts'), '// Start here\n');
    const result = startProblemFiles({dir, variants: {ts: {sm2: {lastGrade: null}}}});
    assert.equal(result.archive, null);
    assert.equal(fs.existsSync(path.join(dir, 'ts', 'attempts')), false);
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
});

test('a React runner keeps the ts variant but uses tsx files and archives', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'avocado-react-'));
  try {
    fs.mkdirSync(path.join(dir, 'ts'));
    fs.writeFileSync(path.join(dir, 'ts', 'solution.template.tsx'), 'export {};\n');
    fs.writeFileSync(path.join(dir, 'ts', 'solution.tsx'), 'export const answer = 42;\n');
    const problem = {dir, language: 'ts', variants: {ts: {runner: 'typescript-react-vitest', sm2: {lastGrade: null}}}};
    const result = startProblemFiles(problem, new Date('2026-12-08T12:00:00.000Z'));
    assert.equal(result.solution, path.join(dir, 'ts', 'solution.tsx'));
    assert.equal(path.extname(result.archive), '.tsx');
    assert.match(testCommand({...problem, dir: path.join(root, 'x')}), /x\/ts\/solution\.test\.tsx$/);
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
});

test('scaffolding assigns a permanent number and writes a pending test', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'avocado-add-'));
  try {
    fs.mkdirSync(path.join(dir, 'src'));
    const source = fileURLToPath(new URL('../src/core.mjs', import.meta.url));
    const copy = path.join(dir, 'src', 'core.mjs');
    fs.copyFileSync(source, copy);
    const isolated = await import(pathToFileURL(copy).href);
    const first = isolated.addProblem('javascript', 'Binary Search');
    const second = isolated.addProblem('javascript', 'Merge Sort');
    assert.equal(first.id, 1);
    assert.equal(second.id, 2);
    assert.equal(fs.readFileSync(path.join(first.dir, 'ts', 'solution.ts'), 'utf8'), fs.readFileSync(path.join(first.dir, 'ts', 'solution.template.ts'), 'utf8'));
    assert.match(fs.readFileSync(path.join(first.dir, 'ts', 'solution.test.ts'), 'utf8'), /test.todo/);
    assert.equal(isolated.problems('javascript').length, 2);
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
});

test('a collection reference shares the target files and review history', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'avocado-reference-'));
  try {
    fs.mkdirSync(path.join(dir, 'src'));
    fs.copyFileSync(fileURLToPath(new URL('../src/core.mjs', import.meta.url)), path.join(dir, 'src', 'core.mjs'));
    const isolated = await import(pathToFileURL(path.join(dir, 'src', 'core.mjs')).href);
    const original = isolated.addProblem('blind75', 'Two Sum');
    const alias = path.join(dir, 'collections', 'grind75', '1-two-sum');
    fs.mkdirSync(alias, {recursive: true});
    fs.writeFileSync(path.join(alias, 'metadata.json'), JSON.stringify({id: 1, title: 'Array: Two Sum (Easy)', ref: {collection: 'blind75', id: original.id}}));

    const [entry] = isolated.problems('grind75');
    assert.equal(entry.title, 'Array: Two Sum (Easy)');
    assert.equal(entry.id, 1);
    assert.equal(entry.dir, original.dir);
    assert.equal(isolated.solutionPath(entry), path.join(original.dir, 'ts', 'solution.ts'));
    assert.equal(isolated.startProblem('grind75', 1).solution, path.join(original.dir, 'ts', 'solution.ts'));

    isolated.gradeProblem('grind75', 1, 5, '2026-09-28');
    const canonical = isolated.problemById('blind75', original.id);
    assert.equal(canonical.title, 'Two Sum');
    assert.equal(canonical.sm2.lastGrade, 5);
    assert.equal(isolated.problemById('grind75', 1).sm2.dueDate, '2026-09-29');
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(alias, 'metadata.json'), 'utf8')).ref, {collection: 'blind75', id: 1});
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
});

test('collection solved progress survives failed reviews, shares references, and clears on reset', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'avocado-solved-'));
  try {
    fs.mkdirSync(path.join(dir, 'src'));
    fs.copyFileSync(fileURLToPath(new URL('../src/core.mjs', import.meta.url)), path.join(dir, 'src', 'core.mjs'));
    const isolated = await import(pathToFileURL(path.join(dir, 'src', 'core.mjs')).href);
    isolated.addProblem('dsa', 'One');
    isolated.addProblem('dsa', 'Two');
    const alias = path.join(dir, 'collections', 'shared', '1-one');
    fs.mkdirSync(alias, {recursive: true});
    fs.writeFileSync(path.join(alias, 'metadata.json'), JSON.stringify({id: 1, title: 'One', ref: {collection: 'dsa', id: 1}}));
    const progress = collection => isolated.collectionProgress(isolated.problems(collection));

    assert.deepEqual(progress('dsa'), {solved: 0, total: 2});
    isolated.gradeProblem('dsa', 1, 2);
    assert.deepEqual(progress('dsa'), {solved: 0, total: 2});
    isolated.gradeProblem('shared', 1, 3);
    isolated.gradeProblem('dsa', 1, 0);
    assert.deepEqual(progress('dsa'), {solved: 1, total: 2});
    assert.deepEqual(progress('shared'), {solved: 1, total: 1});
    isolated.gradeProblem('dsa', 2, 5);
    isolated.gradeProblem('dsa', 2, 5);
    assert.deepEqual(progress('dsa'), {solved: 2, total: 2});
    isolated.resetProgress();
    assert.deepEqual(progress('dsa'), {solved: 2, total: 2});
    isolated.resetProgress(true);
    assert.deepEqual(progress('dsa'), {solved: 0, total: 2});
    assert.deepEqual(progress('shared'), {solved: 0, total: 1});
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
});

test('legacy successful grades count as solved and survive the next failed review without a read-time migration', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'avocado-legacy-solved-'));
  try {
    fs.mkdirSync(path.join(dir, 'src'));
    fs.copyFileSync(fileURLToPath(new URL('../src/core.mjs', import.meta.url)), path.join(dir, 'src', 'core.mjs'));
    const isolated = await import(pathToFileURL(path.join(dir, 'src', 'core.mjs')).href);
    const original = isolated.addProblem('dsa', 'One');
    const metadataPath = path.join(original.dir, 'metadata.json');
    const metadata = JSON.parse(fs.readFileSync(metadataPath, 'utf8'));
    delete metadata.variants.ts.solved;
    metadata.variants.ts.sm2.lastGrade = 4;
    const before = JSON.stringify(metadata, null, 2) + '\n';
    fs.writeFileSync(metadataPath, before);

    assert.deepEqual(isolated.collectionProgress(isolated.problems('dsa')), {solved: 1, total: 1});
    assert.equal(fs.readFileSync(metadataPath, 'utf8'), before);
    const updated = isolated.gradeProblem('dsa', 1, 1);
    assert.deepEqual(isolated.collectionProgress([updated]), {solved: 1, total: 1});
    assert.deepEqual(isolated.collectionProgress(isolated.problems('dsa')), {solved: 1, total: 1});
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
});

test('collection progress counts distinct problems solved in any language and seeds only successful legacy grades', () => {
  const first = {...item(1), dir: '/problems/one'};
  first.variants.py = {solved: true, sm2: {lastGrade: 0}};
  const alias = {...first, collection: 'shared', id: 10};
  const legacy = [0, 1, 2, 3, 4, 5].map((grade, index) => {
    const problem = item(index + 2);
    delete problem.variants.ts.solved;
    problem.variants.ts.sm2.lastGrade = grade;
    return problem;
  });
  assert.deepEqual(collectionProgress([first, alias, ...legacy, item(8)]), {solved: 4, total: 8});
  assert.deepEqual(collectionProgress([]), {solved: 0, total: 0});
});

test('reset previews and clears each underlying problem once', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'avocado-reset-'));
  try {
    fs.mkdirSync(path.join(dir, 'src'));
    fs.copyFileSync(fileURLToPath(new URL('../src/core.mjs', import.meta.url)), path.join(dir, 'src', 'core.mjs'));
    const isolated = await import(pathToFileURL(path.join(dir, 'src', 'core.mjs')).href);
    const original = isolated.addProblem('blind75', 'Two Sum');
    const alias = path.join(dir, 'collections', 'grind75', '1-two-sum');
    fs.mkdirSync(alias, {recursive: true});
    const reference = {id: 1, title: 'Array: Two Sum (Easy)', ref: {collection: 'blind75', id: 1}};
    fs.writeFileSync(path.join(alias, 'metadata.json'), JSON.stringify(reference, null, 2) + '\n');

    isolated.gradeProblem('grind75', 1, 5, '2026-09-28');
    const metadataPath = path.join(original.dir, 'metadata.json');
    const metadata = JSON.parse(fs.readFileSync(metadataPath, 'utf8'));
    metadata.variants.ts.notes = 'Keep this';
    fs.writeFileSync(metadataPath, JSON.stringify(metadata, null, 2) + '\n');
    const solution = path.join(original.dir, 'ts', 'solution.ts');
    fs.writeFileSync(solution, 'export const answer = 42;\n');
    const archiveDir = path.join(original.dir, 'ts', 'attempts');
    fs.mkdirSync(archiveDir);
    fs.writeFileSync(path.join(archiveDir, 'old.ts'), 'old attempt\n');

    const before = fs.readFileSync(metadataPath, 'utf8');
    assert.deepEqual(isolated.resetProgress(), {problems: 1, variants: 1, archives: 1});
    assert.equal(fs.readFileSync(metadataPath, 'utf8'), before);
    assert.equal(fs.readFileSync(solution, 'utf8'), 'export const answer = 42;\n');
    assert.equal(fs.existsSync(archiveDir), true);

    assert.deepEqual(isolated.resetProgress(true), {problems: 1, variants: 1, archives: 1});
    const reset = JSON.parse(fs.readFileSync(metadataPath, 'utf8'));
    assert.deepEqual(reset.variants.ts.sm2, isolated.newMetadata(1, 'Two Sum').variants.ts.sm2);
    assert.equal(reset.variants.ts.notes, 'Keep this');
    assert.equal(fs.readFileSync(solution, 'utf8'), fs.readFileSync(path.join(original.dir, 'ts', 'solution.template.ts'), 'utf8'));
    assert.equal(fs.existsSync(archiveDir), false);
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(alias, 'metadata.json'), 'utf8')), reference);
    assert.deepEqual(isolated.resetProgress(), {problems: 1, variants: 1, archives: 0});
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
});

test('reset checks every starter before changing any problem', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'avocado-reset-missing-'));
  try {
    fs.mkdirSync(path.join(dir, 'src'));
    fs.copyFileSync(fileURLToPath(new URL('../src/core.mjs', import.meta.url)), path.join(dir, 'src', 'core.mjs'));
    const isolated = await import(pathToFileURL(path.join(dir, 'src', 'core.mjs')).href);
    const first = isolated.addProblem('dsa', 'One');
    const second = isolated.addProblem('dsa', 'Two');
    isolated.gradeProblem('dsa', 1, 5, '2026-09-28');
    const metadataPath = path.join(first.dir, 'metadata.json');
    const before = fs.readFileSync(metadataPath, 'utf8');
    fs.rmSync(path.join(second.dir, 'ts', 'solution.template.ts'));

    assert.throws(() => isolated.resetProgress(true), /Missing starter template/);
    assert.equal(fs.readFileSync(metadataPath, 'utf8'), before);
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
});

test('grindall follows the topic-grouped source and directly shares existing problems', () => {
  const base = fileURLToPath(new URL('../collections/grindall/', import.meta.url));
  const source = fs.readFileSync(path.join(base, 'source.tsv'), 'utf8').trim().split('\n').slice(1);
  const entries = problems('grindall');
  assert.equal(source.length, 169);
  assert.equal(entries.length, 169);
  let references = 0;
  for (const [index, line] of source.entries()) {
    const [id, topic, name, difficulty, slug] = line.split('\t');
    assert.equal(Number(id), index + 1);
    const entry = entries[index];
    assert.equal(entry.id, index + 1);
    assert.equal(entry.title, `${topic}: ${name} (${difficulty})`);
    const dir = path.join(base, `${id}-${slug}`);
    const metadata = JSON.parse(fs.readFileSync(path.join(dir, 'metadata.json'), 'utf8'));
    if (metadata.ref) {
      references++;
      const owner = entries[index].dir;
      assert.equal(owner.includes(`/collections/${metadata.ref.collection}/`), true);
      assert.equal(JSON.parse(fs.readFileSync(path.join(owner, 'metadata.json'), 'utf8')).ref, undefined);
    } else {
      assert.equal(entry.dir, dir);
      assert.equal(fs.existsSync(path.join(dir, 'description.md')), true);
      assert.equal(fs.existsSync(path.join(dir, 'ts', 'solution.template.ts')), true);
      assert.equal(fs.existsSync(path.join(dir, 'ts', 'solution.test.ts')), true);
    }
  }
  assert.equal(references, 105);
});
