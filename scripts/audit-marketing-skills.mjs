import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const lock = JSON.parse(readFileSync('skills-lock.json', 'utf8'));
const installed = Object.keys(lock.skills).filter(
  name => lock.skills[name].source === 'coreyhaines31/marketingskills'
).sort();
assert.equal(installed.length, 53);
const results = [];

for (const name of installed) {
  const directory = join('.agents', 'skills', name);
  const result = { name, cases: 0, assertions: 0, referenceFiles: 0, rubricOnly: [] };
  try {
    const instructions = readFileSync(join(directory, 'SKILL.md'), 'utf8');
    const header = instructions.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    assert(header, 'Missing YAML front matter');
    assert(header[1].split(/\r?\n/).includes('name: ' + name), 'Name mismatch');
    assert.match(header[1], /^description:/m);
    result.purpose = header[1].match(/^description:\s*(.+)/m)[1];
    const files = readdirSync(directory, { recursive: true });
    for (const relative of files) {
      const file = join(directory, relative);
      if (statSync(file).isFile() && /\.(md|json|csv|txt|ya?ml|py|mjs)$/i.test(file)) {
        assert(readFileSync(file, 'utf8').trim(), 'Empty file: ' + relative);
        if (/^references[/\\]/.test(relative)) result.referenceFiles++;
      }
    }
    const suite = JSON.parse(readFileSync(join(directory, 'evals', 'evals.json'), 'utf8'));
    assert.equal(suite.skill_name, name);
    assert(Array.isArray(suite.evals) && suite.evals.length, 'Missing evaluation cases');
    const ids = new Set();
    for (const evaluation of suite.evals) {
      assert(Number.isInteger(evaluation.id) && !ids.has(evaluation.id), 'Invalid or duplicate id');
      ids.add(evaluation.id);
      for (const key of ['prompt', 'expected_output']) {
        assert(typeof evaluation[key] === 'string' && evaluation[key].trim(), 'Missing ' + key);
      }
      result.cases++;
      if (evaluation.assertions === undefined) {
        result.rubricOnly.push(evaluation.id);
        continue;
      }
      assert(Array.isArray(evaluation.assertions) && evaluation.assertions.length);
      for (const item of evaluation.assertions) assert(typeof item === 'string' && item.trim());
      result.assertions += evaluation.assertions.length;
    }
    result.status = result.rubricOnly.length ? 'PARTIAL' : 'PASS';
  } catch (error) {
    result.status = 'FAIL';
    result.error = error.message;
    process.exitCode = 1;
  }
  results.push(result);
}

console.log(JSON.stringify(results));
