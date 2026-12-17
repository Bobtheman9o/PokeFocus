import { PNG } from 'pngjs'
export const frame = (width: number, height: number) => {
  const image = new PNG({ width, height })
  const colors = new Map<string, number>()
  const g = {
    fillStyle: '',
    globalAlpha: 1,
    fillRect(x: number, y: number, w: number, h: number) {
      const c = this.fillStyle
      let color = colors.get(c)
      if (!color) {
        const hex = c === 'white' ? 'ffffff' : c.slice(1)
        color = (parseInt(hex.slice(4, 6) + hex.slice(2, 4) + hex.slice(0, 2), 16) + 0xff000000) >>> 0
        colors.set(c, color)
      }
      for (let b = Math.max(0, y); b < Math.min(height, y + h); b++)
        for (let a = Math.max(0, x); a < Math.min(width, x + w); a++) {
          const p = 4 * (width * b + a)
          if (this.globalAlpha === 1) image.data.writeUInt32LE(color, p)
          else
            for (let j = 0; j < 3; j++)
              image.data[p + j] = Math.round(
                image.data[p + j] * (1 - this.globalAlpha) + ((color >>> (8 * j)) & 255) * this.globalAlpha,
              )
        }
    },
  }
  return { image, g }
}
export function scale(input: PNG, factor: number) {
  const out = new PNG({ width: input.width * factor, height: input.height * factor })
  for (let y = 0; y < out.height; y++)
    for (let x = 0; x < out.width; x++)
      out.data.writeUInt32LE(
        input.data.readUInt32LE((Math.floor(y / factor) * input.width + Math.floor(x / factor)) * 4),
        (y * out.width + x) * 4,
      )
  return out
}
