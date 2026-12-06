import previews from './page-previews.data.mts';
import type {Preview} from './page-previews.data.mts';
export declare const data: {
  articles: Pick<Preview, 'url' | 'title'>[];
  latest: Preview[];
};
export default {
  ...previews,
  async load() {
    const entries = (await previews.load()).filter((a) => a.topic);
    return {
      articles: entries.map(({url, title}) => ({url, title})),
      latest: [...entries]
        .sort(
          (a, b) =>
            (Date.parse(b.updated) || 0) - (Date.parse(a.updated) || 0) ||
            a.url.localeCompare(b.url),
        )
        .slice(0, 4),
    };
  },
};
