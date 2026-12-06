import previews from './page-previews.data.mts';
import type {Preview} from './page-previews.data.mts';
export declare const data: Omit<Preview, 'summary' | 'sections'>[];
export default {
  ...previews,
  async load() {
    return (await previews.load()).map(
      ({summary, sections, ...metadata}) => metadata,
    );
  },
};
