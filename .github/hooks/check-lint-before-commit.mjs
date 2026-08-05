import { execSync } from 'node:child_process';

let input = '';

process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => {
  input += chunk;
});

process.stdin.on('end', () => {
  const lowerInput = input.toLowerCase();

  // O hook deve agir somente quando um comando de commit for detectado.
  if (!lowerInput.includes('git commit')) {
    process.stdout.write(
      JSON.stringify({
        hookSpecificOutput: {
          hookEventName: 'PreToolUse',
          permissionDecision: 'allow',
          permissionDecisionReason: 'Nao eh comando de commit.',
        },
      })
    );
    return;
  }

  try {
    execSync('npm --prefix backend run lint', { stdio: 'pipe' });
    execSync('npm --prefix frontend run lint', { stdio: 'pipe' });

    process.stdout.write(
      JSON.stringify({
        hookSpecificOutput: {
          hookEventName: 'PreToolUse',
          permissionDecision: 'allow',
          permissionDecisionReason: 'Lint de backend e frontend passou antes do commit.',
        },
      })
    );
  } catch (error) {
    process.stdout.write(
      JSON.stringify({
        hookSpecificOutput: {
          hookEventName: 'PreToolUse',
          permissionDecision: 'deny',
          permissionDecisionReason: 'Lint falhou. Commit bloqueado ate corrigir erros.',
        },
        systemMessage:
          'Commit bloqueado pelo hook de qualidade. Execute: npm --prefix backend run lint e npm --prefix frontend run lint.',
      })
    );
  }
});
