const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
const glyphs =
  '25755 65656 74447 65556 74647 74644 74557 55755 72227 11152 55655 44447 57755 57775 75557 75744 75573 75655 74717 72222 55557 55552 55775 55255 55222 71247 75557 26227 71747 71717 55711 74717 74757 71111 75757 75717'.split(
    ' ',
  )
export function caption(text: string, paint: (x: number, y: number) => void) {
  for (const [j, l] of [...text.toUpperCase()].entries()) {
    const glyph = glyphs[alphabet.indexOf(l)]
    if (!glyph) continue
    for (let v = 0; v < 5; v++)
      for (let u = 0; u < 3; u++) if (Number(glyph[v]) & (4 >> u)) paint(j * 4 + u, v)
  }
}
