// Bundle the production build into a portable file, including fonts and licenses.
const load = (path: string) => Bun.file('dist/' + path).text()
const data = (path: string) => {
  const ext = path.split('.').pop()!
  const mime = ext === 'svg' ? 'image/svg+xml' : ext === 'webp' ? 'image/webp' : 'font/' + ext
  return 'data:' + mime + ';base64,' + readFileSync('dist/' + path, 'base64')
}
import { readFileSync } from 'node:fs'
const html = await load('index.html')
const script = await load(html.match(/src="(\.\/assets\/[^"]+.js)"/)![1])
const css = await load(html.match(/href="(\.\/assets\/[^"]+.css)"/)![1])
const licenses = ['three', '@fontsource/dm-sans', '@fontsource/lora']
  .map((name) => readFileSync('node_modules/' + name + '/LICENSE', 'utf8'))
  .join('\n')
const packed = html
  .replace(/<script [^>]+><\/script>/, '')
  .replace(
    /<link rel="stylesheet" [^>]+>/,
    () =>
      '<style>' +
      css.replace(/url\((\.\.?\/[^)]+)\)/g, (_, path) => {
        const asset = new URL(path, 'https://offline.invalid/assets/').pathname.slice(1)
        return 'url(' + data(asset) + ')'
      }) +
      '</style>',
  )
  .replaceAll('./crystal.svg', data('crystal.svg'))
  .replace(
    '</body>',
    () =>
      '<script type="module">' +
      script.replace(/<\/script/gi, '<\\/script') +
      '</script>\n<!--\n' +
      licenses +
      '\n-->\n</body>',
  )
await Bun.write('dist/Winter-Express.html', packed)
