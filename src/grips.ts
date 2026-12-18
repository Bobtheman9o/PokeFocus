import { brush, type Surface } from './drawing'

// The centre of each hooked tip lands one pixel below the crossbar, at
// the two bends in the handle. Only the curled part overlaps the wicker.
const colors = {
  pikachu: ['382430', 'df8125', 'ffb52e', 'ffdf32', 'fff57c'],
  dewbun: ['202444', '344983', '3474b7', '48a9dc', 'bef4f6'],
  squirtle: ['222c49', '2a557e', '478db0', '76c8dd', 'd3f9f8'],
  charmander: ['442437', 'a84028', 'dd5424', 'ff893c', 'ffda91'],
  popplio: ['182340', '182f65', '204997', '2968b9', '7dbaef'],
  bulbasaur: ['174c39', '247440', '459b45', '94d24a', 'cde861'],
  snivy: ['203632', '16603b', '2f9545', '61c446', '98de49'],
}
const fingertip = ['.1111', '145541', '1444431', '14344431', '.13344331', '..1123331', '.....121']
const pads = {
  pikachu: fingertip,
  dewbun: ['.11.11', '1551551', '14554441', '144444431', '134343431', '.1222331', '....111'],
  squirtle: [
    '..1111',
    '.155441',
    '14544431',
    '144444431',
    '1343444331',
    '.123334331',
    '...1122331',
    '......111',
  ],
  charmander: ['.1111', '145541', '1444431', '15454331', '.15123331', '..1.12331', '.....111'],
  popplio: [
    '...111',
    '..14541',
    '.1444431',
    '144443331',
    '1344443331',
    '.1344443331',
    '..134343331',
    '...1323231',
    '....11111',
  ],
  bulbasaur: ['.1111', '154441', '1431341', '131.1341', '11..1341', '....1331', '....131', '...131'],
  snivy: ['.1111', '154441', '1431341', '131.1341', '11..1341', '....131', '...131'],
}
export function clasp(g: Surface, id: keyof typeof colors, x: number, y: number, d: number) {
  const { box } = brush(g, x, y)
  const palette = colors[id]
  pads[id].forEach((row, j) => {
    for (let k = 0; k < row.length; k++) {
      const n = Number(row[k])
      if (n) box((k - 2) * d, j - 2, 1, 1, '#' + palette[n - 1])
    }
  })
}
