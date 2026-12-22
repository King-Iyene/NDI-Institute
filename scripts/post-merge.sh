#!/bin/bash
set -e
pnpm install --frozen-lockfile

# NOTE: this hook used to run `pnpm --filter db push` after every merge.
# That was removed on purpose. The production database (Supabase project
# "NDI Institute Portal") is shared with other apps (KSF website, E-Library,
# Techive, ...). `drizzle-kit push` makes the database match THIS repo's
# schema, so it would drop every table this repo does not define.
# Change the database schema by hand, on purpose, after taking a backup.
# See lib/db/drizzle.config.ts for the safeguards that now apply to `push`.
