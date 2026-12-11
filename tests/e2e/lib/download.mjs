import { readdirSync, readFileSync, unlinkSync } from 'node:fs'
import path from 'node:path'

/** Clicks a control that downloads a CSV and returns the file's lines (BOM stripped), or null. */
export async function downloadCsv(t, buttonText) {
  for (const f of readdirSync(t.downloadDir)) if (f.endsWith('.csv')) unlinkSync(path.join(t.downloadDir, f))
  await t.evaluate(`__t.click(${JSON.stringify(buttonText)})`)
  let file
  for (let i = 0; i < 50 && !file; i++) {
    await t.sleep(100)
    file = readdirSync(t.downloadDir).find((f) => f.endsWith('.csv'))
  }
  if (!file) return null
  await t.sleep(100)
  return { name: file, lines: readFileSync(path.join(t.downloadDir, file), 'utf8').replace(/^\uFEFF/, '').trim().split(/\r?\n/) }
}
