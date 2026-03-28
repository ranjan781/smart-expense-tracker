import { spawn } from 'child_process';

console.log('Starting Expense Tracker...');

const server = spawn('npx', ['next', 'dev', '-p', '3000'], {
  cwd: '/home/z/my-project',
  stdio: ['ignore', 'inherit', 'inherit'],
  detached: true,
  env: { ...process.env, PORT: '3000' }
});

server.unref();

console.log('Server started with PID:', server.pid);
console.log('Ready on http://localhost:3000');
