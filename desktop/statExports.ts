import { species } from '../src/collection'
import { timeText, type Report, type ExportName } from '../src/statistics'

type Field = number | string | null
export function csvCell(value: Field) {
  if (typeof value === 'number') return String(value)
  const field = value ?? ''
  const safe = /^[\s\u0000-\u001f]*[=+@\-＝＋＠－]|^[\t\n\r]/u.test(field) ? "'" + field : field
  return '"' + safe.replaceAll('"', '""') + '"'
}
export function csv(
  report: Report,
  kind: Exclude<ExportName, 'Weekly report'>,
  titles: boolean,
  notes: boolean,
) {
  const rows: Field[][] = []
  if (kind === 'Sessions') {
    rows.push([
      'Start date',
      'Start time',
      'End date',
      'End time',
      'Outcome',
      'Coverage',
      'Subject',
      ...(titles ? ['Task'] : []),
      'Routine',
      'Companion',
      'Selected productive ms',
      'Full productive ms',
      'Timer elapsed ms',
      'Restarts',
      'Berries',
      'Eligible minutes',
      'Reflection',
      ...(notes ? ['Private note'] : []),
    ])
    for (const { entry: e, ms } of report.history) {
      rows.push([
        e.date,
        timeText(e.start),
        e.endDay,
        e.endDay ? timeText(e.end) : '',
        e.status,
        e.legacy ? 'Legacy' : e.partial ? 'Partial' : 'Detailed',
        e.name || 'Uncategorised',
        ...(titles ? [e.title] : []),
        e.plan,
        species.find((s) => s.id === e.partner)?.name ?? '',
        e.legacy ? null : ms,
        e.legacy ? null : e.spans.reduce((a, b) => a + b.ms, 0),
        e.elapsed,
        e.legacy ? null : e.attempt,
        e.berries ?? (e.legacy ? null : 0),
        e.eligible,
        e.result,
        ...(notes ? [e.note] : []),
      ])
    }
  } else if (kind === 'Daily totals') {
    rows.push([
      'Local date',
      'Coverage',
      'Productive ms',
      'Preparation ms',
      'Focus ms',
      'Review ms',
      'Sessions touching day',
      'Completed tasks',
      'Goal minutes',
      'Reached goal',
      'Main subject',
    ])
    for (const d of report.daily) {
      const known = d.date >= report.tracking
      rows.push([
        d.date,
        known ? 'Detailed' : 'Before tracking',
        known ? d.ms : null,
        ...['Preparation', 'Focus', 'Review'].map((k) => (known ? (d.phases[k] ?? 0) : null)),
        d.count,
        d.tasks,
        d.goal,
        d.goal && known ? (d.ms >= d.goal * 60000 ? 'Yes' : 'No') : '',
        d.main,
      ])
    }
  } else {
    rows.push([
      'Subject',
      'Productive ms',
      'Share percent',
      'Sessions',
      'Completed',
      'Interrupted',
      'Completed tasks',
      'Active tasks now',
      'Estimated ms for paired tasks',
      'Actual ms for paired tasks',
      'Paired tasks',
      'Last study date',
    ])
    for (const s of report.subjects)
      rows.push([
        s.name,
        s.ms,
        report.summary.ms ? (s.ms * 100) / report.summary.ms : null,
        s.count,
        s.completed,
        s.interrupted,
        s.tasks,
        s.remaining,
        s.pairs ? s.estimated : null,
        s.pairs ? s.actual : null,
        s.pairs,
        s.last,
      ])
  }
  return '\uFEFF' + rows.map((row) => row.map(csvCell).join(',')).join('\r\n') + '\r\n'
}
