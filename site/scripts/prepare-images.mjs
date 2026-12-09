import path from 'node:path';
import {prepareImages} from '../.vitepress/content/media/image-pipeline.mjs';
const site = path.resolve(import.meta.dirname, '..');
await prepareImages({site, root: path.dirname(site)});
