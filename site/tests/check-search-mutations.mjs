import assert from 'node:assert/strict';
import {affectsSearchIndex} from '../.vitepress/theme/features/reader/search-index.ts';
class Element {
  constructor(tag = 'div', classes = '', parent = null, attrs = {}) {
    this.tag = tag;
    this.classes = classes;
    this.parentElement = parent;
    this.attrs = attrs;
    this.nodeType = 1;
  }
  classList = {contains: (name) => this.classes.split(/\s+/).includes(name)};
  getAttribute(name) {
    return name === 'class' ? this.classes : (this.attrs[name] ?? null);
  }
  matches(selector) {
    return selector
      .split(',')
      .some((s) =>
        s.startsWith('.')
          ? this.classList.contains(s.slice(1))
          : s === '[aria-hidden="true"]'
            ? this.attrs['aria-hidden'] === 'true'
            : s === this.tag,
      );
  }
  closest(selector) {
    return this.matches(selector)
      ? this
      : (this.parentElement?.closest(selector) ?? null);
  }
}
const article = new Element(),
  lab = new Element('div', 'code-lab', article),
  code = new Element('span', 'token', lab),
  prose = new Element('p', '', article);
const attribute = (target, name = 'class', oldValue = '') => ({
  type: 'attributes',
  target,
  attributeName: name,
  oldValue,
});
const change = (target, added = [], removed = []) => ({
  type: 'childList',
  target,
  addedNodes: added,
  removedNodes: removed,
});
const text = (parent) => ({
  nodeType: 3,
  textContent: 'text',
  parentElement: parent,
});
assert.equal(affectsSearchIndex([change(code, [text(code)])]), false);
assert.equal(affectsSearchIndex([attribute(code, 'style')]), false);
assert.equal(
  affectsSearchIndex([attribute(lab, 'class', 'code-lab running')]),
  false,
);
assert.equal(
  affectsSearchIndex([{type: 'characterData', target: text(code)}]),
  false,
);
assert.equal(
  affectsSearchIndex([change(prose, [new Element('button')])]),
  false,
);
assert.equal(
  affectsSearchIndex([change(article, [], [new Element('div', 'code-lab')])]),
  false,
);
assert.equal(affectsSearchIndex([change(prose, [text(prose)])]), true);
assert.equal(
  affectsSearchIndex([change(article, [], [prose])]),
  true,
  'removed indexed subtrees invalidate even after detachment',
);
assert.equal(affectsSearchIndex([attribute(prose, 'style')]), true);
assert.equal(affectsSearchIndex([attribute(prose, 'hidden')]), true);
assert.equal(
  affectsSearchIndex([attribute(new Element('details'), 'open')]),
  true,
);
assert.equal(
  affectsSearchIndex([attribute(new Element('div', 'code-folded'), 'class')]),
  true,
);
assert.equal(
  affectsSearchIndex([attribute(lab, 'class', '')]),
  true,
  'new exclusion boundaries invalidate previously indexed nodes',
);
const decoration = new Element('g', '', article, {'aria-hidden': 'true'});
assert.equal(
  affectsSearchIndex([change(decoration, [text(decoration)])]),
  false,
);
assert.equal(
  affectsSearchIndex([attribute(decoration, 'aria-hidden', null)]),
  true,
);
delete decoration.attrs['aria-hidden'];
assert.equal(
  affectsSearchIndex([attribute(decoration, 'aria-hidden', 'true')]),
  true,
  'removed exclusion boundaries are indexed again',
);
lab.classes = '';
assert.equal(affectsSearchIndex([attribute(lab, 'class', 'code-lab')]), true);
console.log(
  'PASS: ignored subtree changes, added/removed text, visibility, folding and exclusion-boundary transitions',
);
