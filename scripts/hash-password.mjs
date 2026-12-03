#!/usr/bin/env node
/**
 * Print the ADMIN_PASSWORD_HASH value for a password.
 *
 *   node scripts/hash-password.mjs "the password"
 *
 * The same scrypt parameters as src/lib/admin/password.ts. The password is read
 * from the argument and never written anywhere; only the hash is printed, and the
 * hash is what goes in the env var.
 */
import { randomBytes, scryptSync } from "node:crypto";

const N = 16384;
const R = 8;
const P = 1;
const KEYLEN = 64;

const password = process.argv[2];
if (!password) {
  console.error('usage: node scripts/hash-password.mjs "the password"');
  process.exit(1);
}

const salt = randomBytes(16);
const hash = scryptSync(password, salt, KEYLEN, { N, r: R, p: P });
console.log(`scrypt$${N}$${R}$${P}$${salt.toString("base64")}$${hash.toString("base64")}`);
