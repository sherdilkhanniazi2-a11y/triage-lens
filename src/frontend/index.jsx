import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
  Heading,
  Inline,
  Lozenge,
  SectionMessage,
  Spinner,
  Stack,
  Text,
} from '@forge/react';
import { invoke } from '@forge/bridge';

const scoreAppearance = (score) =>
  score === 'Healthy' ? 'success' : score === 'Watch' ? 'new' : 'removed';

const severityAppearance = (severity) =>
  severity === 'high' ? 'removed' : severity === 'medium' ? 'moved' : 'new';

const App = () => {
  const [triage, setTriage] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    invoke('getTriage').then(setTriage).catch((e) => setError(e.message));
  }, []);

  if (error) {
    return (
      <Stack space="space.200">
        <SectionMessage title="Triage Lens could not load" appearance="error">
          <Text>{error}</Text>
        </SectionMessage>
      </Stack>
    );
  }

  if (!triage) {
    return <Spinner size="medium" label="Reading issue context…" />;
  }

  return (
    <Stack space="space.200">
      <Inline space="space.100" alignBlock="center">
        <Heading size="medium">{triage.key}</Heading>
        <Lozenge appearance={scoreAppearance(triage.score)}>{triage.score}</Lozenge>
      </Inline>

      <Text>
        {triage.summary} — {triage.status} · Priority: {triage.priority} ·{' '}
        {triage.assignee ? `Assignee: ${triage.assignee}` : 'Unassigned'} ·{' '}
        {triage.commentCount} comments · updated {triage.staleDays} days ago
      </Text>

      {triage.descriptionPreview ? (
        <Text>{triage.descriptionPreview}</Text>
      ) : (
        <Text>No description on this issue.</Text>
      )}

      <SectionMessage title="Suggested next action" appearance="information">
        <Text>{triage.nextAction}</Text>
        {triage.suggestedAssignee ? (
          <Text>Suggested owner from discussion: {triage.suggestedAssignee}</Text>
        ) : null}
      </SectionMessage>

      {triage.flags.length > 0 ? (
        <Stack space="space.100">
          <Heading size="small">Flags</Heading>
          {triage.flags.map((flag) => (
            <Inline key={flag.code} space="space.100" alignBlock="center">
              <Lozenge appearance={severityAppearance(flag.severity)}>
                {flag.severity}
              </Lozenge>
              <Text>{flag.label}</Text>
            </Inline>
          ))}
        </Stack>
      ) : (
        <Text>No risk flags — this issue looks healthy.</Text>
      )}

      {triage.linkedIssues.length > 0 ? (
        <Stack space="space.100">
          <Heading size="small">Linked issues</Heading>
          {triage.linkedIssues.map((link) => (
            <Text key={`${link.relation}-${link.key}`}>
              {link.key} ({link.relation})
            </Text>
          ))}
        </Stack>
      ) : null}

      {triage.recentComments.length > 0 ? (
        <Stack space="space.100">
          <Heading size="small">Recent comments</Heading>
          {triage.recentComments.map((comment, i) => (
            <Text key={i}>
              {comment.author}: {comment.body}
            </Text>
          ))}
        </Stack>
      ) : null}
    </Stack>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
