import { chmod, link, lstat, open, mkdir, rename, unlink } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { join } from 'node:path'

export async function storeKey(local, key, replace = false) {
  if (key.length < 16 || key.length > 512 || key.some(byte => byte < 33 || byte > 126 || byte === 34 || byte === 39)) {
    throw new Error('Invalid key')
  }
  if (!(await lstat(local)).isDirectory()) throw new Error('Unexpected local directory')
  const directory = join(local, 'secrets')
  await mkdir(directory, { mode: 0o700 }).catch(error => {
    if (error.code !== 'EEXIST') throw error
  })
  if (!(await lstat(directory)).isDirectory()) throw new Error('Unexpected secret directory')
  await chmod(directory, 0o700)
  const target = join(directory, 'gemini.key')
  const existing = await lstat(target).catch(error => {
    if (error.code !== 'ENOENT') throw error
  })
  if (existing && !existing.isFile()) throw new Error('Unexpected destination')
  const temp = join(directory, '.new-' + randomUUID())
  const file = await open(temp, 'wx', 0o600)
  try {
    try {
      await file.writeFile(key)
      await file.sync()
    } finally {
      await file.close()
    }
    // link fails atomically if another setup process has already saved a key.
    if (replace) await rename(temp, target)
    else await link(temp, target)
  } finally {
    await unlink(temp).catch(error => {
      if (error.code !== 'ENOENT') throw error
    })
  }
}
