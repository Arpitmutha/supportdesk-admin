import { readdirSync, readFileSync, unlinkSync } from 'node:fs'
import path from 'node:path'

/** Clicks a control that downloads a file with the given extension and returns its text, or null. */
export async function downloadFile(t, buttonText, ext) {
  for (const f of readdirSync(t.downloadDir)) if (f.endsWith(ext)) unlinkSync(path.join(t.downloadDir, f))
  await t.evaluate(`__t.click(${JSON.stringify(buttonText)})`)
  let file
  for (let i = 0; i < 50 && !file; i++) {
    await t.sleep(100)
    file = readdirSync(t.downloadDir).find((f) => f.endsWith(ext))
  }
  if (!file) return null
  await t.sleep(100)
  const full = path.join(t.downloadDir, file)
  return { name: file, path: full, text: readFileSync(full, 'utf8').replace(/^\uFEFF/, '') }
}

/** Clicks a control that downloads a CSV and returns the file's lines (BOM stripped), or null. */
export async function downloadCsv(t, buttonText) {
  const file = await downloadFile(t, buttonText, '.csv')
  return file && { name: file.name, lines: file.text.trim().split(/\r?\n/) }
}
