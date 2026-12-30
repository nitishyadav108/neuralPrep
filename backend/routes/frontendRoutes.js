import express from 'express'
import { fileURLToPath } from 'node:url'
import { readFile, access } from 'node:fs/promises'
import { join } from 'node:path'

const dist = fileURLToPath(new URL('../../frontend/dist/', import.meta.url))

export async function checkFrontend() {
  const html = await readFile(join(dist, 'index.html'), 'utf8')
  const assets = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map(match => match[1])
  if (!assets.some(path => path.endsWith('.js'))) throw new Error('Missing frontend')
  for (const asset of assets) await access(join(dist, asset))
}

export function frontendRoutes() {
  const router = express.Router()
  // Always deliver the current HTML even when builds have identical timestamps.
  router.get(['/', '/index.html'], async (req, res) => {
    res.type('html').end(await readFile(join(dist, 'index.html')))
  })
  router.use(express.static(dist, {
    index: false, redirect: false, etag: false, lastModified: false, cacheControl: false, dotfiles: 'deny',
  }))
  return router
}
