export const seasonStart = '2026-12-04';
export const seasonEnd = '2027-01-31';

// Cada linha corresponde a uma semana civil. O prólogo começa na sexta.
const programme = [
  ['plan', '', ''],
  ['diagnostic|E01.1', 'math|E01.2', 'portuguese', 'history|E01.3', 'geo'],
  ['geo|E02.1', 'math|E02.2', 'portuguese', 'essay|E02.3', 'history'],
  ['history|E03.1', 'portuguese|E03.2', 'math|E03.3', '', ''],
  ['geo|E04.1', 'essay|E04.2', 'math|E04.3', '', ''],
  ['math|E05.1', 'history|E05.2', 'geo', 'portuguese|E05.3', 'essay'],
  ['portuguese|E06.1', 'geo|E06.2', 'history', 'essay|E06.3', 'simulation'],
  ['math|E07.1', 'history|E07.2', 'portuguese', 'geo|E07.3', 'essay'],
  ['review|E08.1', 'math|E08.2', 'simulation', 'essay|E08.3', 'reflection']
];
const optional = {
  '2026-12-04': ['B14'], '2026-12-05': ['G06','G07'], '2026-12-07': ['B01'], '2026-12-08': ['D08'],
  '2026-12-09': ['B03'], '2026-12-11': ['G04'], '2026-12-14': ['B02'], '2026-12-16': ['B15'],
  '2026-12-21': ['B12'], '2026-12-22': ['A06','D07'], '2026-12-23': ['B06'],
  '2026-12-28': ['B13'], '2026-12-29': ['B04'], '2026-12-30': ['B05'],
  '2027-01-04': ['B10'], '2027-01-06': ['B11'], '2027-01-07': ['D05'], '2027-01-09': ['G02'],
  '2027-01-11': ['B07'], '2027-01-13': ['B08'], '2027-01-15': ['C01'], '2027-01-16': ['G08'],
  '2027-01-18': ['B09'], '2027-01-19': ['A05','D03'], '2027-01-20': ['B16'], '2027-01-22': ['D04'], '2027-01-23': ['G10'],
  '2027-01-25': ['C02'], '2027-01-27': ['D06'], '2027-01-29': ['C03']
};

export function dateAfter(date, days) {
  const calendar = new Date(date + 'T12:00:00Z');
  calendar.setUTCDate(calendar.getUTCDate() + days);
  return calendar.toISOString().slice(0, 10);
}

export function localDate(date = new Date()) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map(part => String(part).padStart(2, '0')).join('-');
}

export const season = programme.flatMap((week, index) => index === 0 ? week : [...week, '', ''])
  .map((line, index) => {
    const date = dateAfter(seasonStart, index);
    const weekday = new Date(date + 'T12:00:00Z').getUTCDay();
    const [primary, companion] = line.split('|');
    return {
      date, primary, companion, optional: optional[date] ?? [],
      rest: !line ? (weekday === 6 ? 'Descanso' : weekday === 0 ? 'Família e descanso' : 'Pausa de fim de ano') : ''
    };
  });
