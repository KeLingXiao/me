import {createConstellation} from './features/graph/constellation-layout';
import {createContentLoader} from 'vitepress';
import {normalizePage} from '../shared/links';
import {displayTitle} from '../shared/article-order';
import {topicFor} from '../shared/topics';
import {roadmaps} from './roadmaps';
import {withoutBase} from '../shared/site-config';
export interface GraphData {
  nodes: {
    id: string;
    url: string;
    title: string;
    group: string;
    topic: string;
    x: number;
    y: number;
    vx: number;
    vy: number;
    degree: number;
    radius: number;
    pinned: boolean;
  }[];
  edges: {from: string; to: string; kind: 'reference' | 'prerequisite'}[];
}
export declare const data: GraphData;
export default createContentLoader('notes/**/*.md', {
  includeSrc: true,
  render: true,
  transform(pages): GraphData {
    const nodes = pages
      .filter((p) => topicFor(p.url))
      .map((p) => ({
        id: normalizePage(p.url),
        url: p.url,
        title: displayTitle(
          p.frontmatter.title ||
            p.src?.match(/^#\s+(.+)$/m)?.[1] ||
            decodeURIComponent(p.url.split('/').pop() || ''),
        ),
        group: topicFor(p.url)!.title,
        topic: topicFor(p.url)!.id,
      }));
    const ids = new Set(nodes.map((n) => n.id));
    const edges = new Map<string, GraphData['edges'][number]>();
    for (const page of pages) {
      const from = normalizePage(page.url);
      if (!ids.has(from)) continue;
      for (const match of (page.html || '').matchAll(/href="([^"]+)"/g)) {
        const url = new URL(
          match[1].replace(/&amp;/g, '&'),
          'https://graph.local' + page.url,
        );
        if (
          url.origin !== 'https://graph.local' ||
          url.searchParams.has('code')
        )
          continue;
        const to = normalizePage(withoutBase(url.pathname));
        if (to === from || !ids.has(to)) continue;
        const key = from + '|' + to;
        edges.set(key, {from, to, kind: 'reference'});
      }
    }
    for (const roadmap of roadmaps) {
      for (let index = 1; index < roadmap.stages.length; index++) {
        const from = '/notes/' + roadmap.stages[index - 1].sources[0];
        const to = '/notes/' + roadmap.stages[index].sources[0];
        if (ids.has(from) && ids.has(to) && !edges.has(from + '|' + to))
          edges.set(from + '|' + to, {from, to, kind: 'prerequisite'});
      }
    }
    const links = [...edges.values()];
    return {
      nodes: createConstellation(
        nodes.sort((a, b) => a.id.localeCompare(b.id)),
        links,
      ),
      edges: links,
    };
  },
});
