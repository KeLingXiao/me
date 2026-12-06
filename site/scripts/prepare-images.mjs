import path from 'node:path';
import {prepareImages} from './lib/image-pipeline.mjs';
const site = path.resolve(import.meta.dirname, '..');
await prepareImages({site, root: path.dirname(site)});
