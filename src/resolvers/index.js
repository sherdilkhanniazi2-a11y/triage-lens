import Resolver from '@forge/resolver';
import api, { route } from '@forge/api';
import { triageIssue } from './triage';

const resolver = new Resolver();

resolver.define('getTriage', async ({ context }) => {
  const issueKey = context.extension.issue.key;
  const res = await api.asUser().requestJira(
    route`/rest/api/3/issue/${issueKey}?fields=summary,description,status,priority,assignee,reporter,created,updated,issuelinks,comment`
  );
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Jira request failed (${res.status}): ${text.slice(0, 200)}`);
  }
  const issue = await res.json();
  return triageIssue(issue);
});

export const handler = resolver.getDefinitions();
