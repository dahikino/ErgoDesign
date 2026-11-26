#!/usr/bin/env node
// ErgoDesign Cross-Platform Skill Installer (Linux, macOS, Windows — Zero Dependencies)
// Links (or copies) skills/ergo-design into detected AI coding agents.
// On Windows, uses NTFS directory junctions (works without Administrator / Developer Mode)
// with automatic fallback to recursive copy if junction creation is restricted.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SKILL_SRC = path.join(__dirname, 'skills', 'ergo-design');
const SKILL_NAME = 'ergo-design';
const HOME = os.homedir();
const IS_WIN = process.platform === 'win32';

function printHelp() {
  console.log(`ErgoDesign Cross-Platform Skill Installer (Linux, macOS, Windows)

Usage:
  node install.mjs --all [--copy]            Install into all detected global agent skill directories
  node install.mjs --antigravity             Install to ~/.gemini/config/skills/ergo-design
  node install.mjs --agents                  Install to ~/.agents/skills/ergo-design (Open Standard)
  node install.mjs --claude                  Install to ~/.claude/skills/ergo-design
  node install.mjs --codex                   Install to ~/.codex/skills/ergo-design
  node install.mjs --cursor                  Install to ~/.cursor/skills/ergo-design
  node install.mjs --opencode                Install to OpenCode skills directory
  node install.mjs --windsurf                Install to ~/.codeium/windsurf/skills/ergo-design
  node install.mjs --project <dir> [--copy]  Install into <dir>/.agents/skills/ergo-design
  node install.mjs --uninstall --all         Remove installed global links/copies

Options:
  --copy       Copy files instead of linking/junctioning (recommended for vendoring into a project)
  --uninstall  Remove ergo-design from selected target(s)
  --dry-run    Show planned actions without modifying the filesystem
  -h, --help   Show this help message`);
}

function getAgentPaths() {
  const openCodeBase = IS_WIN && process.env.APPDATA && fs.existsSync(path.join(process.env.APPDATA, 'opencode'))
    ? path.join(process.env.APPDATA, 'opencode')
    : path.join(HOME, '.config', 'opencode');

  return {
    antigravity: {
      probe: path.join(HOME, '.gemini'),
      skillsDir: path.join(HOME, '.gemini', 'config', 'skills'),
    },
    agents: {
      probe: HOME, // Always available universal standard
      skillsDir: path.join(HOME, '.agents', 'skills'),
    },
    claude: {
      probe: path.join(HOME, '.claude'),
      skillsDir: path.join(HOME, '.claude', 'skills'),
    },
    codex: {
      probe: path.join(HOME, '.codex'),
      skillsDir: path.join(HOME, '.codex', 'skills'),
    },
    cursor: {
      probe: path.join(HOME, '.cursor'),
      skillsDir: path.join(HOME, '.cursor', 'skills'),
    },
    opencode: {
      probe: openCodeBase,
      skillsDir: path.join(openCodeBase, 'skills'),
    },
    windsurf: {
      probe: path.join(HOME, '.codeium', 'windsurf'),
      skillsDir: path.join(HOME, '.codeium', 'windsurf', 'skills'),
    },
  };
}

function removeExisting(dest) {
  try {
    const st = fs.lstatSync(dest);
    if (st.isSymbolicLink()) fs.unlinkSync(dest);
    else fs.rmSync(dest, { recursive: true, force: true });
    return true;
  } catch {
    return false;
  }
}

function installTo(skillsDir, { mode, dryRun }) {
  const dest = path.join(skillsDir, SKILL_NAME);
  if (dryRun) {
    console.log(`  [dry-run]   ${mode === 'copy' ? 'copy' : IS_WIN ? 'junction' : 'symlink'} ${dest} -> ${SKILL_SRC}`);
    return;
  }

  fs.mkdirSync(skillsDir, { recursive: true });
  removeExisting(dest);

  if (mode === 'copy') {
    fs.cpSync(SKILL_SRC, dest, { recursive: true });
    console.log(`  [copied]    ${dest}`);
    return;
  }

  try {
    // 'junction' on Windows needs no Administrator/Developer Mode privileges
    fs.symlinkSync(SKILL_SRC, dest, IS_WIN ? 'junction' : 'dir');
    console.log(`  [${IS_WIN ? 'junction' : 'symlinked'}] ${dest} -> ${SKILL_SRC}`);
  } catch (err) {
    fs.cpSync(SKILL_SRC, dest, { recursive: true });
    console.log(`  [copied]    ${dest} (fallback: ${err.code || err.message})`);
  }
}

function uninstallFrom(skillsDir, { dryRun }) {
  const dest = path.join(skillsDir, SKILL_NAME);
  if (dryRun) {
    console.log(`  [dry-run]   remove ${dest}`);
    return;
  }
  if (removeExisting(dest)) console.log(`  [removed]   ${dest}`);
  else console.log(`  [skipped]   ${dest} (not installed)`);
}

function main() {
  if (!fs.existsSync(path.join(SKILL_SRC, 'SKILL.md'))) {
    console.error(`Error: Could not find ${path.join(SKILL_SRC, 'SKILL.md')}`);
    process.exit(1);
  }

  const argv = process.argv.slice(2);
  if (!argv.length || argv.includes('-h') || argv.includes('--help')) {
    printHelp();
    return;
  }

  const agentPaths = getAgentPaths();
  let mode = 'link';
  let action = 'install';
  let dryRun = false;
  let allMode = false;
  const targets = [];

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--all') allMode = true;
    else if (a === '--copy') mode = 'copy';
    else if (a === '--uninstall') action = 'uninstall';
    else if (a === '--dry-run') dryRun = true;
    else if (a === '--project') {
      const p = argv[++i];
      if (!p) {
        console.error('Error: --project requires a directory path');
        process.exit(1);
      }
      targets.push(path.join(path.resolve(p), '.agents', 'skills'));
    } else if (a.startsWith('--') && agentPaths[a.slice(2)]) {
      targets.push(agentPaths[a.slice(2)].skillsDir);
    } else {
      console.error(`Unknown option: ${a}`);
      printHelp();
      process.exit(1);
    }
  }

  if (allMode) {
    for (const [name, cfg] of Object.entries(agentPaths)) {
      if (name === 'agents' || fs.existsSync(cfg.probe)) {
        targets.push(cfg.skillsDir);
      }
    }
  }

  const uniqueTargets = [...new Set(targets.map(t => path.resolve(t)))];
  if (!uniqueTargets.length) {
    console.log('No target directories selected. Run `node install.mjs --help`.');
    return;
  }

  console.log(`ErgoDesign Installer (${process.platform} | Node ${process.version})`);
  for (const dir of uniqueTargets) {
    if (action === 'uninstall') uninstallFrom(dir, { dryRun });
    else installTo(dir, { mode, dryRun });
  }

  if (action === 'install' && !dryRun) {
    const verifyCmd = `node "${path.join(SKILL_SRC, 'scripts', 'search-design.mjs')}" --stats`;
    console.log('\nErgoDesign installed cleanly (no MCP servers or npm packages required).');
    console.log(`Verify with: ${verifyCmd}`);
  }
}

main();
