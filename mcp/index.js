#!/usr/bin/env node

/**
 * wollfaz MCP Server
 *
 * Exposes wollfaz skills as MCP prompts so any MCP-compatible AI agent
 * (Claude Desktop, Cursor, Continue, etc.) can access them.
 *
 * Usage:
 *   npx wollfaz-mcp
 *   npx wollfaz-mcp --skills-dir /custom/path/to/skills
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  ListPromptsRequestSchema,
  GetPromptRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import fs from 'fs';
import path from 'path';
import os from 'os';

// ─── Resolve skills directory ──────────────────────────────────────────────────
function resolveSkillsDir() {
  const idx = process.argv.indexOf('--skills-dir');
  if (idx !== -1 && process.argv[idx + 1]) {
    return path.resolve(process.argv[idx + 1]);
  }
  // Default: ~/.claude/skills
  return path.join(os.homedir(), '.claude', 'skills');
}

// ─── Parse SKILL.md frontmatter ───────────────────────────────────────────────
function parseFrontmatter(content) {
  const match = content.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) return { frontmatter: {}, body: content };

  const raw = match[1];
  const body = match[2].trimStart();
  const frontmatter = {};

  for (const line of raw.split('\n')) {
    const colon = line.indexOf(':');
    if (colon === -1) continue;
    const key = line.slice(0, colon).trim();
    const value = line.slice(colon + 1).trim().replace(/^["']|["']$/g, '');
    if (value) frontmatter[key] = value;
  }

  return { frontmatter, body };
}

// ─── Load skills ──────────────────────────────────────────────────────────────
function loadSkills(skillsDir) {
  const skills = [];

  if (!fs.existsSync(skillsDir)) return skills;

  for (const entry of fs.readdirSync(skillsDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const skillFile = path.join(skillsDir, entry.name, 'SKILL.md');
    if (!fs.existsSync(skillFile)) continue;

    try {
      const content = fs.readFileSync(skillFile, 'utf8');
      const { frontmatter, body } = parseFrontmatter(content);

      skills.push({
        name: frontmatter.name || entry.name,
        description: frontmatter.description || `wollfaz skill: ${entry.name}`,
        argumentHint: frontmatter['argument-hint'] || '',
        body,
        raw: content,
      });
    } catch {
      // Skip unreadable skills
    }
  }

  return skills;
}

// ─── Server ───────────────────────────────────────────────────────────────────
async function main() {
  const skillsDir = resolveSkillsDir();
  const skills = loadSkills(skillsDir);

  const server = new Server(
    { name: 'wollfaz', version: '1.0.0' },
    { capabilities: { prompts: {} } }
  );

  // List all available skills as MCP prompts
  server.setRequestHandler(ListPromptsRequestSchema, async () => ({
    prompts: skills.map((s) => ({
      name: s.name,
      description: s.description,
      arguments: s.argumentHint
        ? [{ name: 'args', description: s.argumentHint, required: false }]
        : [],
    })),
  }));

  // Return skill content when a prompt is requested
  server.setRequestHandler(GetPromptRequestSchema, async (req) => {
    const skill = skills.find((s) => s.name === req.params.name);
    if (!skill) {
      throw new Error(`Skill not found: ${req.params.name}`);
    }

    let content = skill.body;

    // Substitute $args placeholder if arguments provided
    const args = req.params.arguments?.args;
    if (args) {
      content = content.replace(/\$args/g, args);
    }

    return {
      description: skill.description,
      messages: [
        {
          role: 'user',
          content: { type: 'text', text: content },
        },
      ],
    };
  });

  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  process.stderr.write(`wollfaz-mcp error: ${err.message}\n`);
  process.exit(1);
});
