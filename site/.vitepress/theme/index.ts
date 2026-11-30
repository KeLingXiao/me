import DefaultTheme from 'vitepress/theme'
import Layout from './Layout.vue'
import CodeRunner from './components/CodeRunner.vue'
import { defineAsyncComponent } from 'vue'
import './style.css'
import './learning.css'

export default {
  extends: DefaultTheme,
  Layout,
  enhanceApp({ app }) {
    app.component('MermaidDiagram', defineAsyncComponent(() => import('./components/MermaidDiagram.vue')))
    app.component('CodeRunner', CodeRunner)
    app.component('KnowledgeGraph', defineAsyncComponent(() => import('./components/KnowledgeGraph.vue')))
    app.component('LearningHome', defineAsyncComponent(() => import('./components/LearningHome.vue')))
    app.component('TopicOverview', defineAsyncComponent(() => import('./components/TopicOverview.vue')))
    app.component('LearningRoadmap', defineAsyncComponent(() => import('./components/LearningRoadmap.vue')))
    app.component('LearningSpace', defineAsyncComponent(() => import('./components/LearningSpace.vue')))
    app.component('InterviewReview', defineAsyncComponent(() => import('./components/InterviewReview.vue')))
  }
}
