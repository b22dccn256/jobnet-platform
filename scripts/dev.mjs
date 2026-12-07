import { execFileSync, spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const IS_WIN = process.platform === 'win32';
const NPM_CMD = IS_WIN ? 'npm.cmd' : 'npm';

const args = new Set(process.argv.slice(2));
const includeChatbot = !args.has('--no-chatbot');
const enableWarmup = !args.has('--no-warmup');

// Next.js dev chỉ biên dịch một trang khi nó được mở lần đầu (mất 1.5-5s/trang).
// Sau khi Frontend sẵn sàng, gọi trước các trang chính ở chế độ nền để lúc người dùng bấm vào là mở ngay.
const WARMUP_ROUTES = [
  '/',
  '/jobs',
  '/jobs/000000000000000000000000',
  '/companies',
  '/companies/000000000000000000000000',
  '/market-insights',
  '/login',
  '/register',
  '/recommended',
  '/applied',
  '/saved',
  '/cv',
  '/chatbot',
  '/employer/dashboard',
  '/employer/jobs',
  '/employer/jobs/new',
  '/employer/candidates',
  '/employer/suggestions',
  '/employer/upgrade',
  '/admin/reports',
  '/admin/jobs-moderation',
  '/admin/categories',
  '/admin/users',
  '/admin/packages',
];

function prefixStreamLines(stream, label, color, onLine) {
  let buffer = '';
  stream.on('data', (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      if (line.length > 0) {
        process.stdout.write(`${color}[${label}]${COLORS.reset} ${line}\n`);
        onLine?.(line);
      }
    }
  });
  stream.on('end', () => {
    if (buffer.length > 0) {
      process.stdout.write(`${color}[${label}]${COLORS.reset} ${buffer}\n`);
      onLine?.(buffer);
    }
  });
}

let warmupStarted = false;
async function warmupFrontendRoutes() {
  if (warmupStarted || !enableWarmup) return;
  warmupStarted = true;
  const base = 'http://localhost:3000';
  const started = Date.now();
  let ok = 0;
  logLauncher(`Đang biên dịch sẵn ${WARMUP_ROUTES.length} trang ở chế độ nền...`, COLORS.yellow);
  const queue = [...WARMUP_ROUTES];
  const worker = async () => {
    while (queue.length > 0 && !shuttingDown) {
      const route = queue.shift();
      try {
        await fetch(`${base}${route}`, { signal: AbortSignal.timeout(120_000) });
        ok += 1;
      } catch {
        // Bỏ qua: route vẫn sẽ được biên dịch khi người dùng mở.
      }
    }
  };
  await Promise.all([worker(), worker()]);
  if (!shuttingDown) {
    logLauncher(
      `Đã biên dịch sẵn ${ok}/${WARMUP_ROUTES.length} trang (${Math.round((Date.now() - started) / 1000)}s). Mở http://localhost:3000`,
      COLORS.green,
    );
  }
}

const COLORS = {
  reset: '\x1b[0m',
  cyan: '\x1b[36m',
  green: '\x1b[32m',
  magenta: '\x1b[35m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
};

function logLauncher(msg, color = COLORS.yellow) {
  console.log(`${color}[DEV     ]${COLORS.reset} ${msg}`);
}

function resolveChatbotPython() {
  const candidates = IS_WIN
    ? [path.join(ROOT_DIR, 'chatbot', '.venv', 'Scripts', 'python.exe')]
    : [
        path.join(ROOT_DIR, 'chatbot', '.venv', 'bin', 'python'),
        path.join(ROOT_DIR, 'chatbot', '.venv', 'bin', 'python3'),
      ];
  return candidates.find((p) => existsSync(p)) ?? null;
}

const missingDeps = [];
if (!existsSync(path.join(ROOT_DIR, 'backend', 'node_modules'))) {
  missingDeps.push('backend');
}
if (!existsSync(path.join(ROOT_DIR, 'frontend', 'node_modules'))) {
  missingDeps.push('frontend');
}
if (missingDeps.length > 0) {
  logLauncher(
    `Thiếu node_modules ở: ${missingDeps.join(', ')}. Hãy chạy "npm run install:all" trước.`,
    COLORS.red,
  );
  process.exit(1);
}

if (!existsSync(path.join(ROOT_DIR, '.env'))) {
  logLauncher('Chưa thấy file .env ở thư mục gốc (nên copy từ .env.example).', COLORS.yellow);
}

const services = [
  {
    name: 'BACKEND ',
    color: COLORS.cyan,
    cmd: NPM_CMD,
    cmdArgs: ['run', 'start:dev'],
    cwd: path.join(ROOT_DIR, 'backend'),
    required: true,
    url: 'http://localhost:4000/api/docs',
  },
  {
    name: 'FRONTEND',
    color: COLORS.green,
    cmd: NPM_CMD,
    cmdArgs: ['run', 'dev'],
    cwd: path.join(ROOT_DIR, 'frontend'),
    required: true,
    url: 'http://localhost:3000',
  },
];

if (includeChatbot) {
  const pyBin = resolveChatbotPython();
  if (pyBin) {
    services.push({
      name: 'CHATBOT ',
      color: COLORS.magenta,
      cmd: pyBin,
      cmdArgs: ['run.py'],
      cwd: path.join(ROOT_DIR, 'chatbot'),
      required: false,
      url: 'http://localhost:8000/health',
    });
  } else {
    logLauncher(
      'Chưa thấy chatbot/.venv — bỏ qua Flask Chatbot (Backend sẽ tự fallback).',
      COLORS.yellow,
    );
  }
}

const children = [];
let shuttingDown = false;

function killChildTree(child) {
  if (!child.pid || child.exitCode !== null || child.killed) return;
  try {
    if (IS_WIN) {
      spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
    } else {
      process.kill(-child.pid, 'SIGTERM');
    }
  } catch {
    try {
      child.kill('SIGTERM');
    } catch {
      // ignore already exited child
    }
  }
}

function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  logLauncher('Đang dừng toàn bộ services...', COLORS.yellow);
  for (const child of children) {
    killChildTree(child);
  }
  const forceTimer = setTimeout(() => {
    for (const child of children) {
      if (!IS_WIN && child.pid && child.exitCode === null) {
        try {
          process.kill(-child.pid, 'SIGKILL');
        } catch {
          // ignore
        }
      }
    }
    process.exit(exitCode);
  }, 3000);
  forceTimer.unref();

  const waitLoop = setInterval(() => {
    const alive = children.some((c) => c.exitCode === null && c.signalCode === null);
    if (!alive) {
      clearInterval(waitLoop);
      clearTimeout(forceTimer);
      process.exit(exitCode);
    }
  }, 100);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
process.on('SIGHUP', () => shutdown(0));

function freeBusyPorts(ports) {
  const freed = [];
  for (const port of ports) {
    try {
      if (IS_WIN) {
        const out = execFileSync('netstat', ['-ano', '-p', 'tcp'], { encoding: 'utf8' });
        const pids = new Set();
        for (const line of out.split(/\r?\n/)) {
          if (line.includes(`:${port} `) && line.includes('LISTENING')) {
            const parts = line.trim().split(/\s+/);
            const pid = Number(parts[parts.length - 1]);
            if (pid && pid !== process.pid) pids.add(pid);
          }
        }
        for (const pid of pids) {
          try {
            execFileSync('taskkill', ['/pid', String(pid), '/T', '/F'], { stdio: 'ignore' });
            freed.push(port);
          } catch {
            // ignore
          }
        }
      } else {
        const out = execFileSync('lsof', ['-ti', `tcp:${port}`, '-sTCP:LISTEN'], {
          encoding: 'utf8',
          stdio: ['ignore', 'pipe', 'ignore'],
        }).trim();
        const pids = out
          .split(/\r?\n/)
          .map((s) => Number(s.trim()))
          .filter((pid) => pid && pid !== process.pid);
        for (const pid of pids) {
          try {
            process.kill(pid, 'SIGKILL');
            freed.push(port);
          } catch {
            // ignore
          }
        }
      }
    } catch {
      // Port is already free
    }
  }
  if (freed.length > 0) {
    logLauncher(
      `Đã tự động giải phóng cổng đang bận từ phiên trước: ${[...new Set(freed)].join(', ')}`,
      COLORS.yellow,
    );
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 300);
  }
}

freeBusyPorts([3000, 4000, ...(includeChatbot ? [8000] : [])]);

logLauncher('Khởi động dự án JobNet:');
for (const svc of services) {
  logLauncher(`  • ${svc.name.trim()} -> ${svc.url}`, svc.color);
}

for (const svc of services) {
  const child = spawn(svc.cmd, svc.cmdArgs, {
    cwd: svc.cwd,
    env: { ...process.env, FORCE_COLOR: '1' },
    stdio: ['ignore', 'pipe', 'pipe'],
    detached: !IS_WIN,
    shell: IS_WIN,
  });

  children.push(child);
  const onLine =
    svc.name.trim() === 'FRONTEND'
      ? (line) => {
          if (/Ready in/i.test(line)) {
            // Đợi Backend khởi động thêm một chút để các trang SSR lấy được dữ liệu khi biên dịch sẵn.
            setTimeout(() => void warmupFrontendRoutes(), 3000);
          }
        }
      : undefined;
  prefixStreamLines(child.stdout, svc.name, svc.color, onLine);
  prefixStreamLines(child.stderr, svc.name, svc.color, onLine);

  child.on('exit', (code, signal) => {
    if (shuttingDown) return;
    if (svc.required) {
      logLauncher(
        `${svc.name.trim()} vừa thoát bất ngờ (code=${code ?? 'null'}, signal=${signal ?? 'none'}).`,
        COLORS.red,
      );
      shutdown(code && code !== 0 ? code : 1);
    } else {
      logLauncher(
        `${svc.name.trim()} đã dừng (code=${code ?? 'null'}). Backend & Frontend vẫn tiếp tục chạy.`,
        COLORS.yellow,
      );
    }
  });
}
