// Triage Lens — pure triage logic (no Forge/Jira imports, so it can be
// unit-tested with plain node). Everything here is deterministic:
// no LLM calls, no external network — the app runs fully on Atlassian.

const DAY_MS = 24 * 60 * 60 * 1000;
const STALE_DAYS = 14;

// Recursively pull plain text out of an Atlassian Document Format (ADF) node.
export function adfToText(node) {
  if (!node) return '';
  if (typeof node === 'string') return node;
  if (Array.isArray(node)) return node.map(adfToText).join('');
  if (node.type === 'text') return node.text || '';
  if (node.content) return node.content.map(adfToText).join('');
  return '';
}

function daysBetween(earlierIso, laterIso) {
  return Math.floor((new Date(laterIso) - new Date(earlierIso)) / DAY_MS);
}

// issue: the Jira issue object returned by /rest/api/3/issue with
// fields=summary,description,status,priority,assignee,created,updated,
// issuelinks,comment. `nowIso` lets tests freeze time.
export function triageIssue(issue, nowIso = new Date().toISOString()) {
  const f = issue.fields || {};
  const descriptionText = adfToText(f.description).trim();
  const comments = (f.comment && f.comment.comments) || [];
  const links = f.issuelinks || [];

  const staleDays = daysBetween(f.updated, nowIso);
  const blockedBy = links.filter(
    (l) => l.type && l.type.inward === 'is blocked by' && l.inwardIssue
  );
  const blocks = links.filter(
    (l) => l.type && l.type.outward === 'blocks' && l.outwardIssue
  );

  const flags = [];
  if (staleDays > STALE_DAYS) {
    flags.push({ code: 'STALE', label: `Stale — no update in ${staleDays} days`, severity: 'high' });
  }
  if (blockedBy.length > 0) {
    flags.push({ code: 'BLOCKED', label: `Blocked by ${blockedBy.map((l) => l.inwardIssue.key).join(', ')}`, severity: 'high' });
  }
  if (!f.assignee) {
    flags.push({ code: 'NO_ASSIGNEE', label: 'No assignee — nobody owns this', severity: 'medium' });
  }
  if (!descriptionText) {
    flags.push({ code: 'NO_DESCRIPTION', label: 'Empty description — missing context', severity: 'medium' });
  }
  if (comments.length === 0 && staleDays > 3) {
    flags.push({ code: 'NO_DISCUSSION', label: 'No comments yet', severity: 'low' });
  }

  // Suggested next action — one clear action, highest severity first.
  let nextAction;
  if (blockedBy.length > 0) {
    nextAction = `Check the blocker ${blockedBy[0].inwardIssue.key} first — this issue cannot move until it does.`;
  } else if (!f.assignee) {
    nextAction = 'Assign an owner so this stops drifting.';
  } else if (staleDays > STALE_DAYS) {
    nextAction = `Ping ${f.assignee.displayName || 'the assignee'} or close it — it has been untouched for ${staleDays} days.`;
  } else if (!descriptionText) {
    nextAction = 'Add steps to reproduce / acceptance criteria so anyone can pick this up.';
  } else {
    nextAction = 'Ready to pick up — context is complete.';
  }

  // Suggested assignee: the most frequent commenter who is not the reporter.
  const commenterCounts = {};
  for (const c of comments) {
    const name = c.author && c.author.displayName;
    if (name) commenterCounts[name] = (commenterCounts[name] || 0) + 1;
  }
  const reporterName = f.reporter && f.reporter.displayName;
  const suggestedAssignee = Object.entries(commenterCounts)
    .filter(([name]) => name !== reporterName)
    .sort((a, b) => b[1] - a[1])[0]?.[0] || null;

  const linkedIssues = [
    ...blockedBy.map((l) => ({ key: l.inwardIssue.key, relation: 'blocked by' })),
    ...blocks.map((l) => ({ key: l.outwardIssue.key, relation: 'blocks' })),
  ];

  const highCount = flags.filter((x) => x.severity === 'high').length;
  const score = highCount > 0 ? 'Needs attention' : flags.length > 0 ? 'Watch' : 'Healthy';

  return {
    key: issue.key,
    summary: f.summary || '',
    status: (f.status && f.status.name) || '',
    priority: (f.priority && f.priority.name) || 'None',
    assignee: (f.assignee && f.assignee.displayName) || null,
    created: f.created,
    updated: f.updated,
    staleDays,
    commentCount: comments.length,
    descriptionPreview: descriptionText.slice(0, 280),
    flags,
    score,
    nextAction,
    suggestedAssignee,
    linkedIssues,
    recentComments: comments.slice(-3).map((c) => ({
      author: (c.author && c.author.displayName) || 'Unknown',
      body: adfToText(c.body).trim().slice(0, 200),
    })),
  };
}
