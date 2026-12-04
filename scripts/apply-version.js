#!/usr/bin/env node
/**
 * Apply the single release VERSION to desktop + mobile source trees.
 *
 * Usage:
 *   node scripts/apply-version.js --version 1.12.1 --desktop ../Jeeman --mobile ../Jeeman-mobile
 *   node scripts/apply-version.js --version-file VERSION --desktop ./Jeeman --mobile ./Jeeman-mobile
 *
 * Android versionCode = major*1_000_000 + minor*1_000 + patch
 * (supports month-style versions like 1.12.1 and many patches).
 */
'use strict';

const fs = require('fs');
const path = require('path');

function usage(exitCode) {
  console.error(`Usage:
  node scripts/apply-version.js --version 1.12.1 --desktop <Jeeman> --mobile <Jeeman-mobile>
  node scripts/apply-version.js --version-file VERSION --desktop <Jeeman> --mobile <Jeeman-mobile>
  Optional: --write-env path/to/versions.env`);
  process.exit(exitCode);
}

function parseArgs(argv) {
  const out = {
    version: null,
    versionFile: null,
    desktop: null,
    mobile: null,
    writeEnv: null,
  };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    const next = argv[i + 1];
    if (a === '--version' && next) {
      out.version = next;
      i++;
    } else if (a === '--version-file' && next) {
      out.versionFile = next;
      i++;
    } else if (a === '--desktop' && next) {
      out.desktop = next;
      i++;
    } else if (a === '--mobile' && next) {
      out.mobile = next;
      i++;
    } else if (a === '--write-env' && next) {
      out.writeEnv = next;
      i++;
    } else if (a === '-h' || a === '--help') {
      usage(0);
    } else {
      console.error(`Unknown or incomplete argument: ${a}`);
      usage(1);
    }
  }
  return out;
}

function readVersion(args) {
  if (args.version) return String(args.version).trim();
  if (args.versionFile) {
    const raw = fs.readFileSync(args.versionFile, 'utf8');
    const line = raw
      .split(/\r?\n/)
      .map((l) => l.trim())
      .find((l) => l && !l.startsWith('#'));
    if (!line) throw new Error(`No version found in ${args.versionFile}`);
    return line;
  }
  throw new Error('Provide --version or --version-file');
}

function parseSemver(version) {
  const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(version);
  if (!m) {
    throw new Error(
      `VERSION must be X.Y.Z (digits only), got: ${JSON.stringify(version)}`
    );
  }
  const major = Number(m[1]);
  const minor = Number(m[2]);
  const patch = Number(m[3]);
  if (minor > 999 || patch > 999) {
    throw new Error(
      `minor/patch must be 0–999 for Android versionCode mapping (got ${version})`
    );
  }
  const versionCode = major * 1_000_000 + minor * 1_000 + patch;
  return { version, major, minor, patch, versionCode };
}

function setPackageJsonVersion(desktopRoot, version) {
  const pkgPath = path.join(desktopRoot, 'package.json');
  if (!fs.existsSync(pkgPath)) {
    throw new Error(`Missing ${pkgPath}`);
  }
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
  const prev = pkg.version;
  pkg.version = version;
  fs.writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`, 'utf8');
  console.log(`desktop package.json: ${prev} → ${version}`);
}

function setPubspecVersion(mobileRoot, version, versionCode) {
  const pubPath = path.join(mobileRoot, 'pubspec.yaml');
  if (!fs.existsSync(pubPath)) {
    throw new Error(`Missing ${pubPath}`);
  }
  const raw = fs.readFileSync(pubPath, 'utf8');
  const next = `version: ${version}+${versionCode}`;
  if (!/^version:\s*.+$/m.test(raw)) {
    throw new Error(`No version: line in ${pubPath}`);
  }
  const updated = raw.replace(/^version:\s*.+$/m, next);
  fs.writeFileSync(pubPath, updated, 'utf8');
  console.log(`mobile pubspec.yaml → ${next}`);
}

function main() {
  const args = parseArgs(process.argv);
  if (!args.desktop || !args.mobile) usage(1);

  const version = readVersion(args);
  const parsed = parseSemver(version);
  const desktopRoot = path.resolve(args.desktop);
  const mobileRoot = path.resolve(args.mobile);

  setPackageJsonVersion(desktopRoot, parsed.version);
  setPubspecVersion(mobileRoot, parsed.version, parsed.versionCode);

  const envLines = [
    `VERSION=${parsed.version}`,
    `VERSION_CODE=${parsed.versionCode}`,
    `TAG=v${parsed.version}`,
    `EXE_NAME=Jeeman-POS-Setup-${parsed.version}.exe`,
    `APK_NAME=Jeeman-${parsed.version}.apk`,
  ];
  for (const line of envLines) console.log(line);

  if (args.writeEnv) {
    fs.writeFileSync(path.resolve(args.writeEnv), `${envLines.join('\n')}\n`, 'utf8');
    console.log(`Wrote ${args.writeEnv}`);
  }
}

main();
