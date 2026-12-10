import {fileURLToPath} from 'node:url';
import {cachedGitLog} from '../content/git-history.ts';
export declare const data: ReturnType<typeof loader.load>;
const loader = {
  watch: ['../../../.git/logs/HEAD', '../../../.git/refs/heads/**'],
  load() {
    const counts: Record<string, number> = {};
    let available = true;
    try {
      const log = cachedGitLog(
        fileURLToPath(new URL('../../../', import.meta.url)),
        ['log', '--format=%cI', '--no-merges'],
      );
      const formatter = new Intl.DateTimeFormat('sv-SE', {
        timeZone: 'Asia/Tokyo',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      });
      for (const line of log.trim().split('\n')) {
        if (!line) continue;
        const date = formatter.format(new Date(line));
        counts[date] = (counts[date] || 0) + 1;
      }
    } catch {
      available = false;
    }
    const today = new Intl.DateTimeFormat('sv-SE', {
      timeZone: 'Asia/Tokyo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
    const end = new Date(today + 'T00:00:00Z');
    const start = new Date(end);
    start.setUTCDate(start.getUTCDate() - end.getUTCDay() - 51 * 7);
    const days = Array.from({length: 364}, (_, i) => {
      const day = new Date(start);
      day.setUTCDate(day.getUTCDate() + i);
      const date = day.toISOString().slice(0, 10);
      return {date, count: counts[date] || 0, future: date > today};
    });
    return {
      days,
      available,
      total: days.reduce((sum, day) => sum + day.count, 0),
    };
  },
};

export default loader;
