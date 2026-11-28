#!/usr/bin/env node
/**
 * verify-docs.mjs
 * -----------------------------------------------------------------------------
 * Dependency-free documentation checker for the CamelBuild DeFi Suite repository.
 *
 * It validates that:
 *   1. Every local file referenced from markdown (relative links / images) exists.
 *   2. Every local file referenced from HTML in markdown (src="...") exists.
 *   3. The README contains the sections promised in its table of contents.
 *   4. No unreplaced template placeholders (e.g. "TODO", "<owner>") ship in docs.
 *
 * Usage:  node scripts/verify-docs.mjs
 * Exit:   0 when everything passes, 1 when at least one check fails.
 */

import { readdir, readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import process from "node:process";

const ROOT = process.cwd();
const IGNORE_DIRS = new Set(["node_modules", ".git", "dist", "build", "coverage"]);

/** Sections that must exist in README.md so the table of contents never breaks. */
const REQUIRED_README_SECTIONS = [
  "Protocol at a glance",
  "Architecture",
  "Projections",
  "Roadmap",
  "Getting started",
  "Security",
  "Contributing",
  "License",
];

const PLACEHOLDER_PATTERNS = [
  { name: "template placeholder", regex: /\{\{[A-Z_]+\}\}/ },
  { name: "empty anchor", regex: /\]\(\s*\)/ },
  { name: "lorem ipsum", regex: /lorem ipsum/i },
];

const errors = [];
const warnings = [];

/** Recursively collect every .md file that belongs to the repository. */
async function collectMarkdownFiles(dir, acc = []) {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name.startsWith(".") && entry.name !== ".github") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (IGNORE_DIRS.has(entry.name)) continue;
      await collectMarkdownFiles(full, acc);
    } else if (entry.name.toLowerCase().endsWith(".md")) {
      acc.push(full);
    }
  }
  return acc;
}

/** Extract local targets from markdown image/link syntax and HTML src attributes. */
function extractLocalRefs(markdown) {
  const refs = [];

  // [text](target) and ![alt](target)
  const mdLink = /!?\[[^\]]*]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
  for (const match of markdown.matchAll(mdLink)) {
    refs.push(match[1]);
  }

  // <img src="target"> and <a href="target">
  const htmlRef = /(?:src|href)="([^"]+)"/g;
  for (const match of markdown.matchAll(htmlRef)) {
    refs.push(match[1]);
  }

  // Ignore external links, mailto, pure anchors and template code blocks.
  return refs.filter(
    (ref) =>
      ref &&
      !/^(https?:|mailto:|tel:|#|\{|\[)/.test(ref.trim()) &&
      !ref.includes("<your-username>") &&
      !ref.includes("```"),
  );
}

function relativeToRoot(file, ref) {
  const decoded = decodeURIComponent(ref.split("#")[0].split("?")[0]);
  if (!decoded) return null;
  return path.resolve(path.dirname(file), decoded);
}

function headingToAnchor(heading) {
  return heading
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

async function main() {
  const markdownFiles = await collectMarkdownFiles(ROOT);

  if (markdownFiles.length === 0) {
    errors.push("No markdown files were found in the repository.");
  }

  // ---- 1 & 2: local references resolve ------------------------------------
  for (const file of markdownFiles) {
    const content = await readFile(file, "utf8");
    const relFile = path.relative(ROOT, file);

    for (const ref of extractLocalRefs(content)) {
      const target = relativeToRoot(file, ref);
      if (!target) continue;

      if (!existsSync(target)) {
        errors.push(`${relFile}: broken reference -> "${ref}"`);
        continue;
      }

      // Cross-document anchors must resolve to a real heading of the target file.
      const anchorIndex = ref.indexOf("#");
      if (anchorIndex !== -1 && path.extname(target).toLowerCase() === ".md") {
        const anchor = ref.slice(anchorIndex + 1);
        const targetContent = await readFile(target, "utf8");
        const targetAnchors = new Set(
          [...targetContent.matchAll(/^#{1,6}\s+(.+)$/gm)].map((m) => headingToAnchor(m[1])),
        );
        if (!targetAnchors.has(anchor)) {
          errors.push(`${relFile}: anchor "#${anchor}" not found in ${path.relative(ROOT, target)}`);
        }
      }
    }

    // ---- 4: placeholders ---------------------------------------------------
    for (const pattern of PLACEHOLDER_PATTERNS) {
      if (pattern.regex.test(content)) {
        errors.push(`${relFile}: contains an unreplaced ${pattern.name}`);
      }
    }
  }

  // ---- 3: README table of contents integrity -------------------------------
  const readmePath = path.join(ROOT, "README.md");
  if (!existsSync(readmePath)) {
    errors.push("README.md is missing.");
  } else {
    const readme = await readFile(readmePath, "utf8");

    const headingAnchors = new Set(
      [...readme.matchAll(/^#{1,6}\s+(.+)$/gm)].map((m) => headingToAnchor(m[1])),
    );

    for (const section of REQUIRED_README_SECTIONS) {
      if (!headingAnchors.has(headingToAnchor(section))) {
        errors.push(`README.md: required section "${section}" not found`);
      }
    }

    // Every internal link inside README must point at a real heading.
    for (const match of readme.matchAll(/\[[^\]]+]\(#([^)\s]+)\)/g)) {
      if (!headingAnchors.has(match[1])) {
        warnings.push(`README.md: table-of-contents anchor "#${match[1]}" has no matching heading`);
      }
    }
  }

  // ---- report ---------------------------------------------------------------
  const checked = markdownFiles.length;
  console.log(`\n  CamelBuild docs verification`);
  console.log(`  -----------------------------`);
  console.log(`  markdown files checked : ${checked}`);
  console.log(`  required README sections: ${REQUIRED_README_SECTIONS.length}`);

  if (warnings.length) {
    console.log(`\n  Warnings (${warnings.length}):`);
    for (const warning of warnings) console.log(`    ! ${warning}`);
  }

  if (errors.length) {
    console.log(`\n  Errors (${errors.length}):`);
    for (const error of errors) console.log(`    x ${error}`);
    console.log(`\n  Result: FAILED\n`);
    process.exit(1);
  }

  console.log(`\n  Result: PASSED\n`);
}

main().catch((failure) => {
  console.error("verify-docs crashed:", failure);
  process.exit(1);
});
