import type {Theme} from 'vitepress';
import DefaultTheme from 'vitepress/theme';
import Layout from './Layout.vue';
import CodeFileTabs from './features/code/CodeFileTabs.vue';
import {defineAsyncComponent} from 'vue';
import './styles/style.css';
import './styles/learning.css';

export default {
  extends: DefaultTheme,
  Layout,
  enhanceApp({app}) {
    app.component('CodeFileTabs', CodeFileTabs);
    app.component(
      'AnimatedMedia',
      defineAsyncComponent(() => import('./components/AnimatedMedia.vue')),
    );
    app.component(
      'MermaidDiagram',
      defineAsyncComponent(
        () => import('./features/diagrams/MermaidDiagram.vue'),
      ),
    );
    app.component(
      'CodeRunner',
      defineAsyncComponent(() => import('./features/code/CodeRunner.vue')),
    );
    app.component(
      'KnowledgeGraph',
      defineAsyncComponent(() => import('./features/graph/KnowledgeGraph.vue')),
    );
    app.component(
      'LearningHome',
      defineAsyncComponent(() => import('./features/reader/LearningHome.vue')),
    );
    app.component(
      'TopicOverview',
      defineAsyncComponent(() => import('./components/TopicOverview.vue')),
    );
  },
} satisfies Theme;
