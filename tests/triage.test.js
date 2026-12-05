// Plain-node tests for src/triage.js (no Forge/Jira needed).
// Run: npm test   (or: node tests/triage.test.js)
import { adfToText, triageIssue } from '../src/triage.js';

let passed = 0;
let failed = 0;
function check(name, cond) {
  if (cond) { passed++; console.log(`  ok — ${name}`); }
  else { failed++; console.log(`  FAIL — ${name}`); }
}

const NOW = '2026-12-05T12:00:00.000Z';
const base = (overrides = {}) => ({
  key: 'PROJ-123',
  fields: {
    summary: 'Login button does nothing on mobile',
    description: { type: 'doc', version: 1, content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Tapping login does nothing.' }] }] },
    status: { name: 'In Progress' },
    priority: { name: 'High' },
    assignee: { displayName: 'Ayesha' },
    reporter: { displayName: 'Bilal' },
    created: '2026-11-20T09:00:00.000Z',
    updated: '2026-12-04T09:00:00.000Z',
    issuelinks: [],
    comment: { comments: [] },
    ...overrides,
  },
});

console.log('adfToText:');
check('extracts text from ADF', adfToText(base().fields.description) === 'Tapping login does nothing.');
check('empty node -> empty string', adfToText(null) === '');

console.log('triageIssue — healthy issue:');
const healthy = triageIssue(base(), NOW);
check('score is Healthy', healthy.score === 'Healthy');
check('no flags', healthy.flags.length === 0);
check('next action is ready-to-pick-up', healthy.nextAction.includes('Ready to pick up'));

console.log('triageIssue — stale + unassigned + blocked:');
const bad = triageIssue(base({
  assignee: null,
  updated: '2026-11-10T09:00:00.000Z',
  issuelinks: [{ type: { inward: 'is blocked by', outward: 'blocks' }, inwardIssue: { key: 'PROJ-99' } }],
  comment: { comments: [
    { author: { displayName: 'Ayesha' }, body: { type: 'doc', version: 1, content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Still waiting on API.' }] }] } },
    { author: { displayName: 'Ayesha' }, body: { type: 'doc', version: 1, content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Any update?' }] }] } },
    { author: { displayName: 'Bilal' }, body: { type: 'doc', version: 1, content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Filed it.' }] }] } },
  ] },
}), NOW);
check('score is Needs attention', bad.score === 'Needs attention');
check('STALE flag present', bad.flags.some((f) => f.code === 'STALE'));
check('BLOCKED flag present', bad.flags.some((f) => f.code === 'BLOCKED'));
check('NO_ASSIGNEE flag present', bad.flags.some((f) => f.code === 'NO_ASSIGNEE'));
check('next action mentions the blocker first', bad.nextAction.includes('PROJ-99'));
check('suggested assignee is the top commenter (not reporter)', bad.suggestedAssignee === 'Ayesha');
check('linked issue recorded', bad.linkedIssues.some((l) => l.key === 'PROJ-99' && l.relation === 'blocked by'));
check('recent comments kept (max 3)', bad.recentComments.length === 3);

console.log('triageIssue — empty description:');
const nodesc = triageIssue(base({ description: null }), NOW);
check('NO_DESCRIPTION flag present', nodesc.flags.some((f) => f.code === 'NO_DESCRIPTION'));

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
