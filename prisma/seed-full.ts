// LOLO FASHION seed — delegates to the catalog builder, which generates
// products.json from public/images/products/ and upserts the database.
import { execSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
execSync('node scripts/build-lolo-catalog.mjs', { cwd: root, stdio: 'inherit' })
