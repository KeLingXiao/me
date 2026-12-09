import DefaultTheme from 'vitepress/theme';
import Layout from './Layout.vue';
import CodeFileTabs from './components/CodeFileTabs.vue';
import {defineAsyncComponent} from 'vue';
import './style.css';
import './learning.css';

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
      defineAsyncComponent(() => import('./components/MermaidDiagram.vue')),
    );
    app.component(
      'CodeRunner',
      defineAsyncComponent(() => import('./components/CodeRunner.vue')),
    );
    app.component(
      'KnowledgeGraph',
      defineAsyncComponent(() => import('./components/KnowledgeGraph.vue')),
    );
    app.component(
      'LearningHome',
      defineAsyncComponent(() => import('./components/LearningHome.vue')),
    );
    app.component(
      'TopicOverview',
      defineAsyncComponent(() => import('./components/TopicOverview.vue')),
    );
  },
};
