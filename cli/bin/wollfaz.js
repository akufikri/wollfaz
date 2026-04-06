#!/usr/bin/env node

'use strict';

const https = require('https');
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execSync, spawnSync } = require('child_process');
const readline = require('readline');
const zlib = require('zlib');

// ─── Config ────────────────────────────────────────────────────────────────────
const REPO_OWNER = 'akufikri';
const REPO_NAME  = 'wollfaz';
const BRANCH     = 'main';
const TARBALL_URL = `https://github.com/${REPO_OWNER}/${REPO_NAME}/archive/refs/heads/${BRANCH}.tar.gz`;
const VERSION    = '1.0.0';

// ─── Colors ────────────────────────────────────────────────────────────────────
const c = {
  reset:  '\x1b[0m',
  bold:   '\x1b[1m',
  dim:    '\x1b[2m',
  cyan:   '\x1b[36m',
  green:  '\x1b[32m',
  yellow: '\x1b[33m',
  red:    '\x1b[31m',
  blue:   '\x1b[34m',
  gray:   '\x1b[90m',
};

const bold   = (s) => `${c.bold}${s}${c.reset}`;
const dim    = (s) => `${c.dim}${s}${c.reset}`;
const cyan   = (s) => `${c.cyan}${s}${c.reset}`;
const green  = (s) => `${c.green}${s}${c.reset}`;
const yellow = (s) => `${c.yellow}${s}${c.reset}`;
const red    = (s) => `${c.red}${s}${c.reset}`;
const gray   = (s) => `${c.gray}${s}${c.reset}`;

// ─── Banner ────────────────────────────────────────────────────────────────────
function printBanner() {
  console.log('');
  console.log(bold(cyan('  ██╗    ██╗ ██████╗ ██╗     ██╗     ███████╗ █████╗ ███████╗')));
  console.log(bold(cyan('  ██║    ██║██╔═══██╗██║     ██║     ██╔════╝██╔══██╗╚════██║')));
  console.log(bold(cyan('  ██║ █╗ ██║██║   ██║██║     ██║     █████╗  ███████║    ██╔╝')));
  console.log(bold(cyan('  ██║███╗██║██║   ██║██║     ██║     ██╔══╝  ██╔══██║   ██╔╝ ')));
  console.log(bold(cyan('  ╚███╔███╔╝╚██████╔╝███████╗███████╗██║     ██║  ██║   ██║  ')));
  console.log(bold(cyan('   ╚══╝╚══╝  ╚═════╝ ╚══════╝╚══════╝╚═╝     ╚═╝  ╚═╝   ╚═╝  ')));
  console.log('');
  console.log(`  ${bold('wollfaz')} ${gray(`v${VERSION}`)} — plug-and-play skills for AI coding agents`);
  console.log('');
}

// ─── Help ──────────────────────────────────────────────────────────────────────
function printHelp() {
  console.log(`${bold('Usage:')}  npx wollfaz [options]`);
  console.log('');
  console.log(`${bold('Options:')}`);
  console.log(`  ${cyan('--global')}        Install to ~/.claude/skills/  ${gray('(default)')}`);
  console.log(`  ${cyan('--local')}         Install to .claude/skills/ in current directory`);
  console.log(`  ${cyan('--mcp')}           Also configure MCP server in settings.json`);
  console.log(`  ${cyan('--force')}         Overwrite existing installation without prompting`);
  console.log(`  ${cyan('--help')}          Show this help message`);
  console.log('');
  console.log(`${bold('Examples:')}`);
  console.log(`  ${gray('npx wollfaz')}                  Install globally`);
  console.log(`  ${gray('npx wollfaz --local')}          Install for current project`);
  console.log(`  ${gray('npx wollfaz --mcp')}            Install + configure MCP`);
  console.log(`  ${gray('npx wollfaz --local --force')}  Force reinstall locally`);
  console.log('');
}

// ─── Args ──────────────────────────────────────────────────────────────────────
function parseArgs() {
  const args = process.argv.slice(2);
  return {
    global:  args.includes('--global') || !args.includes('--local'),
    local:   args.includes('--local'),
    mcp:     args.includes('--mcp'),
    force:   args.includes('--force'),
    help:    args.includes('--help') || args.includes('-h'),
  };
}

// ─── Prompt ────────────────────────────────────────────────────────────────────
function ask(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    rl.question(question, (answer) => { rl.close(); resolve(answer.trim()); });
  });
}

// ─── HTTP ──────────────────────────────────────────────────────────────────────
function download(url, destPath, redirects = 0) {
  return new Promise((resolve, reject) => {
    if (redirects > 5) return reject(new Error('Too many redirects'));
    const proto = url.startsWith('https') ? https : http;
    proto.get(url, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        return resolve(download(res.headers.location, destPath, redirects + 1));
      }
      if (res.statusCode !== 200) {
        return reject(new Error(`HTTP ${res.statusCode} for ${url}`));
      }
      const out = fs.createWriteStream(destPath);
      res.pipe(out);
      out.on('finish', () => out.close(resolve));
      out.on('error', reject);
    }).on('error', reject);
  });
}

// ─── Extract ───────────────────────────────────────────────────────────────────
function extractTarball(tarPath, destDir) {
  fs.mkdirSync(destDir, { recursive: true });
  // skills/ is at wollfaz-main/skills/ inside the tarball
  const result = spawnSync(
    'tar',
    ['-xzf', tarPath, '--strip-components=2', '-C', destDir, `${REPO_NAME}-${BRANCH}/skills`],
    { stdio: 'pipe' }
  );
  if (result.status !== 0) {
    throw new Error(`tar failed: ${result.stderr?.toString()}`);
  }
}

// ─── Count files ───────────────────────────────────────────────────────────────
function countFiles(dir) {
  let count = 0;
  function walk(d) {
    for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
      if (entry.isDirectory()) walk(path.join(d, entry.name));
      else count++;
    }
  }
  try { walk(dir); } catch {}
  return count;
}

// ─── MCP Config ────────────────────────────────────────────────────────────────
function configureMcp(skillsDir) {
  const settingsPath = path.join(os.homedir(), '.claude', 'settings.json');
  let settings = {};
  try {
    settings = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
  } catch {}

  // Add wollfaz MCP server entry
  if (!settings.mcpServers) settings.mcpServers = {};
  settings.mcpServers.wollfaz = {
    command: 'npx',
    args: ['-y', 'wollfaz-mcp', '--skills-dir', skillsDir],
    description: 'wollfaz skills as MCP prompts',
  };

  fs.mkdirSync(path.dirname(settingsPath), { recursive: true });
  fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2) + '\n');
  return settingsPath;
}

// ─── Main ──────────────────────────────────────────────────────────────────────
async function main() {
  printBanner();
  const opts = parseArgs();

  if (opts.help) { printHelp(); process.exit(0); }

  // Determine target directory
  const targetDir = opts.local
    ? path.join(process.cwd(), '.claude', 'skills')
    : path.join(os.homedir(), '.claude', 'skills');

  const scope = opts.local ? 'project-local' : 'global';
  console.log(`  ${bold('Target:')}  ${cyan(targetDir)}  ${gray(`(${scope})`)}`);
  console.log('');

  // Check existing installation
  if (fs.existsSync(targetDir) && !opts.force) {
    const existing = fs.readdirSync(targetDir).filter(d => {
      return fs.existsSync(path.join(targetDir, d, 'SKILL.md'));
    });
    if (existing.length > 0) {
      console.log(yellow(`  ⚠  Found existing skills: ${existing.join(', ')}`));
      const answer = await ask(`  Overwrite? ${gray('[y/N]')} `);
      if (!answer.toLowerCase().startsWith('y')) {
        console.log(`\n  ${gray('Aborted.')}\n`);
        process.exit(0);
      }
      console.log('');
    }
  }

  // Download
  const tmpPath = path.join(os.tmpdir(), `wollfaz-${Date.now()}.tar.gz`);
  process.stdout.write(`  ${bold('→')} Downloading skills...`);
  try {
    await download(TARBALL_URL, tmpPath);
    console.log(green(' ✓'));
  } catch (err) {
    console.log(red(' ✗'));
    console.error(`\n  ${red('Error:')} ${err.message}\n`);
    process.exit(1);
  }

  // Extract
  process.stdout.write(`  ${bold('→')} Installing to ${dim(targetDir)}...`);
  try {
    extractTarball(tmpPath, targetDir);
    console.log(green(' ✓'));
  } catch (err) {
    console.log(red(' ✗'));
    console.error(`\n  ${red('Error:')} ${err.message}\n`);
    fs.rmSync(tmpPath, { force: true });
    process.exit(1);
  } finally {
    fs.rmSync(tmpPath, { force: true });
  }

  // MCP config
  if (opts.mcp) {
    process.stdout.write(`  ${bold('→')} Configuring MCP server...`);
    try {
      const settingsPath = configureMcp(targetDir);
      console.log(green(' ✓'));
      console.log(`     ${gray(`Updated ${settingsPath}`)}`);
    } catch (err) {
      console.log(yellow(' ⚠  (skipped — ' + err.message + ')'));
    }
  }

  // Summary
  const installed = fs.readdirSync(targetDir).filter(d =>
    fs.existsSync(path.join(targetDir, d, 'SKILL.md'))
  );
  const fileCount = countFiles(targetDir);

  console.log('');
  console.log(`  ${green(bold('✓ wollfaz installed!'))}  ${gray(`${fileCount} files, ${installed.length} skills`)}`);
  console.log('');
  console.log(`  ${bold('Skills available:')}`);
  for (const skill of installed) {
    console.log(`    ${cyan('/')}${skill}`);
  }
  console.log('');
  console.log(`  ${bold('Usage:')}  Type ${cyan('/')} in your AI agent to see all skills`);
  if (opts.mcp) {
    console.log(`  ${bold('MCP:')}    Restart your AI agent to load the MCP server`);
  }
  console.log('');
  console.log(`  ${gray(`Docs: https://github.com/${REPO_OWNER}/${REPO_NAME}`)}`);
  console.log('');
}

main().catch((err) => {
  console.error(`\n  ${red('Unexpected error:')} ${err.message}\n`);
  process.exit(1);
});
