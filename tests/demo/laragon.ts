import { Client } from 'pg'
import { migrate } from '../db/global-setup'

// The database of npm run laragon. It is made and filled once; after that everything done in the app stays in it.
const NAME = 'ee_membership', FULL = 'E+E Members Club, data contoh'

/** Something the user can solve: scripts/demo.mjs shows only the sentence. */
const tell = (message: string) => Object.assign(new Error(message), { plain: true })

export async function laragonDb(port: number) {
  const at = { host: '127.0.0.1', port }, boss = new Client({ ...at, user: 'postgres', password: 'postgres', database: 'postgres' })
  try { await boss.connect() } catch { throw tell(`PostgreSQL di Laragon tidak menjawab di port ${port}. Buka Laragon, lalu Menu > PostgreSQL > Start PostgreSQL.`) }
  boss.on('error', () => {}) // PostgreSQL was stopped while the app runs: the next request says so
  const [old] = (await boss.query("select shobj_description(oid, 'pg_database') as note from pg_database where datname = $1", [NAME])).rows
  // Never clean up what this did not make itself just now.
  if (old && old.note !== FULL) { await boss.end(); throw tell(`Database ${NAME} sudah ada, tetapi bukan buatan perintah ini atau pengisiannya terputus. Hapus atau ganti namanya dulu, lalu coba lagi.`) }
  const drop = async () => { if (!old) await boss.query(`drop database ${NAME} with (force)`); await boss.end() }
  if (!old) {
    await boss.query(`create database ${NAME} template template0 encoding 'UTF8' locale 'C'`)
    try {
      await boss.query(`alter database ${NAME} set timezone to 'UTC'`)
      await migrate(port, NAME, 'postgres')
    } catch (e) { await drop(); throw e }
  }
  let kept = !!old
  return {
    ...at, database: NAME, full: kept,
    keep: async () => { await boss.query(`comment on database ${NAME} is '${FULL}'`); kept = true },
    stop: () => (kept ? boss.end() : drop()),
  }
}
