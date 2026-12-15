const { spawn } = require('child_process');

const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';

const procs = [
  spawn(npmCmd, ['run', 'start:api'], { stdio: 'inherit', shell: process.platform === 'win32' }),
  spawn(npmCmd, ['run', 'start:desktop'], { stdio: 'inherit', shell: process.platform === 'win32' })
];

function shutdown(signal) {
  for (const proc of procs) {
    if (!proc.killed) {
      proc.kill(signal);
    }
  }
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

procs.forEach((proc) => {
  proc.on('exit', (code) => {
    if (code && code !== 0) {
      shutdown('SIGTERM');
    }
  });
});
