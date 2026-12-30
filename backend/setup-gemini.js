import { stdin, stdout } from 'node:process'
import { storeKey } from './config/key-file.js'

async function readHidden(buffer) {
  let length = 0
  stdout.write('Paste the Gemini API key (hidden), then press Return: ')
  stdin.setRawMode(true)
  try {
    for await (const chunk of stdin.iterator({ destroyOnReturn: false })) {
      try {
        for (const byte of chunk) {
          if (byte === 3 || byte === 4) return 0
          if (byte === 13 || byte === 10) return length
          if (byte === 8 || byte === 127) length = Math.max(0, length - 1)
          else if (length < buffer.length) buffer[length++] = byte
          else throw new Error('Input too long')
        }
      } finally {
        chunk.fill(0)
      }
    }
    return 0
  } finally {
    stdin.setRawMode(false)
    stdin.pause()
    stdout.write('\n')
  }
}

const args = process.argv.slice(2)
if (!stdin.isTTY || !stdout.isTTY || (args.length && (args.length !== 1 || args[0] !== '--replace'))) {
  console.error('Run ./scripts/setup-gemini in your own terminal. Never pass a key on the command line.')
  process.exitCode = 1
} else {
  const buffer = Buffer.alloc(512)
  try {
    const length = await readHidden(buffer)
    if (length === 0) console.log('Cancelled.')
    else {
      await storeKey('.local', buffer.subarray(0, length), args[0] === '--replace')
      console.log('Saved privately. Open AI Tutor and choose Gemini. No request was sent.')
    }
  } catch (error) {
    console.error(error.code === 'EEXIST' ? 'Already configured. Use --replace only to rotate the key.'
      : 'Setup stopped. Check the private directory and paste a bare key without quotes or spaces.')
    process.exitCode = 1
  } finally {
    buffer.fill(0)
  }
}
