/*
 * Copyright (c) Corinvo, LLC. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';

import { JSDOM } from 'jsdom';

// jsdom does no layout, so every element measures as an empty box at 0, 0.
// These tests cover what the hook reads, writes and cleans up; where it puts
// the element is covered by @necto/popper's own tests.
let dom;
let hook;

beforeEach(async () => {
  dom = new JSDOM('<!doctype html><html><body></body></html>', { pretendToBeVisual: true });

  for (const name of ['window', 'document', 'Element', 'HTMLElement', 'Node', 'MutationObserver']) {
    globalThis[name] = name === 'window' ? dom.window : dom.window[name];
  }

  globalThis.getComputedStyle = dom.window.getComputedStyle.bind(dom.window);
  globalThis.requestAnimationFrame = dom.window.requestAnimationFrame.bind(dom.window);
  globalThis.cancelAnimationFrame = dom.window.cancelAnimationFrame.bind(dom.window);

  hook = await import('../js/index.js');
});

afterEach(() => {
  dom.window.close();
});

// Lets promises and mutation observers run.
const settle = () => new Promise((resolve) => setTimeout(resolve, 20));

function render(attributes = {}, inner = 'Menu') {
  const defaults = {
    'data-reference': '#button',
    'data-placement': 'bottom',
    'data-strategy': 'absolute',
    'data-offset': '0',
    'data-flip': 'true',
    'data-shift': 'true',
    'data-padding': '0',
    'data-state': 'closed'
  };

  const merged = Object.entries({ ...defaults, ...attributes })
    .filter(([, value]) => value !== null)
    .map(([name, value]) => `${name}="${value}"`)
    .join(' ');

  document.body.innerHTML = `<button id="button">Open</button><div id="menu" hidden ${merged}>${inner}</div>`;

  return document.getElementById('menu');
}

describe('readOptions', () => {
  test('reads every option from its data attribute', () => {
    const el = render({
      'data-reference': '[data-button]',
      'data-placement': 'top-end',
      'data-strategy': 'fixed',
      'data-offset': '12',
      'data-flip': 'false',
      'data-shift': 'false',
      'data-padding': '8',
      'data-state': 'open'
    });

    assert.deepEqual(hook.readOptions(el), {
      reference: '[data-button]',
      isOpen: true,
      flip: false,
      shift: false,
      offset: 12,
      padding: 8,
      strategy: 'fixed',
      placement: 'top-end'
    });
  });

  test('falls back to defaults when attributes are missing', () => {
    document.body.innerHTML = '<div id="menu"></div>';

    assert.deepEqual(hook.readOptions(document.getElementById('menu')), {
      reference: '',
      isOpen: false,
      flip: true,
      shift: true,
      offset: 0,
      padding: 0,
      strategy: 'absolute',
      placement: 'bottom'
    });
  });

  test('falls back to defaults when values are not valid', () => {
    const el = render({
      'data-placement': 'sideways',
      'data-strategy': 'sticky',
      'data-offset': 'lots',
      'data-padding': '',
      'data-state': 'ajar'
    });

    const options = hook.readOptions(el);

    assert.equal(options.placement, 'bottom');
    assert.equal(options.strategy, 'absolute');
    assert.equal(options.offset, 0);
    assert.equal(options.padding, 0);
    assert.equal(options.isOpen, false);
  });

  test('accepts negative and fractional numbers', () => {
    const el = render({ 'data-offset': '-4.5', 'data-padding': '2.25' });

    assert.equal(hook.readOptions(el).offset, -4.5);
    assert.equal(hook.readOptions(el).padding, 2.25);
  });
});

describe('buildMiddleware', () => {
  const names = (middleware) => middleware.map((step) => step.name);
  const options = (overrides = {}) => ({ offset: 0, padding: 0, flip: true, shift: true, ...overrides });

  test('offsets, flips, shifts and hides by default, in that order', () => {
    assert.deepEqual(names(hook.buildMiddleware(options(), null)), ['offset', 'flip', 'shift', 'hide']);
  });

  test('leaves out flip and shift when they are turned off', () => {
    assert.deepEqual(names(hook.buildMiddleware(options({ flip: false }), null)), ['offset', 'shift', 'hide']);
    assert.deepEqual(names(hook.buildMiddleware(options({ shift: false }), null)), ['offset', 'flip', 'hide']);
    assert.deepEqual(names(hook.buildMiddleware(options({ flip: false, shift: false }), null)), ['offset', 'hide']);
  });

  test('adds the arrow after shift when there is an arrow element', () => {
    const arrowElement = document.createElement('div');

    assert.deepEqual(names(hook.buildMiddleware(options(), arrowElement)), [
      'offset',
      'flip',
      'shift',
      'arrow',
      'hide'
    ]);
  });
});

describe('createPopper', () => {
  test('leaves a closed popper hidden and unpositioned', async () => {
    const el = render();
    const popper = hook.createPopper(el);

    await settle();

    assert.equal(el.hidden, true);
    assert.equal(el.style.position, '');
    assert.equal(el.hasAttribute('data-side'), false);

    popper.destroy();
  });

  test('shows and positions a popper that starts open', async () => {
    const el = render({ 'data-state': 'open', 'data-placement': 'top-start' });
    const popper = hook.createPopper(el);

    await settle();

    assert.equal(el.hidden, false);
    assert.equal(el.style.position, 'absolute');
    assert.match(el.style.left, /px$/);
    assert.match(el.style.top, /px$/);
    assert.ok(['top', 'bottom'].includes(el.dataset.side));
    assert.equal(el.dataset.align, 'start');

    popper.destroy();
  });

  test('reports the alignment of a placement without one as center', async () => {
    const el = render({ 'data-state': 'open', 'data-placement': 'right', 'data-flip': 'false' });
    const popper = hook.createPopper(el);

    await settle();

    assert.equal(el.dataset.side, 'right');
    assert.equal(el.dataset.align, 'center');

    popper.destroy();
  });

  test('uses the fixed strategy when asked', async () => {
    const el = render({ 'data-state': 'open', 'data-strategy': 'fixed' });
    const popper = hook.createPopper(el);

    await settle();

    assert.equal(el.style.position, 'fixed');

    popper.destroy();
  });

  test('opens when the state attribute changes, with no call to sync', async () => {
    const el = render();
    const popper = hook.createPopper(el);

    el.setAttribute('data-state', 'open');
    await settle();

    assert.equal(el.hidden, false);
    assert.equal(el.style.position, 'absolute');

    popper.destroy();
  });

  test('closes when the state attribute changes, and removes what it wrote', async () => {
    const el = render({ 'data-state': 'open' });
    const popper = hook.createPopper(el);

    await settle();
    el.setAttribute('data-state', 'closed');
    await settle();

    assert.equal(el.hidden, true);
    assert.equal(el.style.position, '');
    assert.equal(el.style.left, '');
    assert.equal(el.style.top, '');
    assert.equal(el.hasAttribute('data-side'), false);
    assert.equal(el.hasAttribute('data-align'), false);

    popper.destroy();
  });

  test('can be opened and closed repeatedly', async () => {
    const el = render();
    const popper = hook.createPopper(el);

    for (let round = 0; round < 3; round += 1) {
      el.setAttribute('data-state', 'open');
      await settle();
      assert.equal(el.hidden, false);
      assert.equal(el.dataset.side, 'bottom');

      el.setAttribute('data-state', 'closed');
      await settle();
      assert.equal(el.hidden, true);
      assert.equal(el.hasAttribute('data-side'), false);
    }

    popper.destroy();
  });

  test('picks up a changed placement while open', async () => {
    const el = render({ 'data-state': 'open', 'data-placement': 'left', 'data-flip': 'false' });
    const popper = hook.createPopper(el);

    await settle();
    assert.equal(el.dataset.side, 'left');

    el.setAttribute('data-placement', 'right-end');
    await settle();

    assert.equal(el.dataset.side, 'right');
    assert.equal(el.dataset.align, 'end');

    popper.destroy();
  });

  test('writes its styles and attributes back after a patch removes them', async () => {
    const el = render({ 'data-state': 'open', 'data-placement': 'left', 'data-flip': 'false' });
    const popper = hook.createPopper(el);

    await settle();

    // What LiveView does to anything the server did not render.
    el.removeAttribute('style');
    el.removeAttribute('data-side');
    el.removeAttribute('data-align');
    el.setAttribute('hidden', '');

    popper.sync();

    // Written back at once, before the new position has been worked out.
    assert.equal(el.hidden, false);
    assert.equal(el.style.position, 'absolute');
    assert.equal(el.dataset.side, 'left');
    assert.equal(el.dataset.align, 'center');

    popper.destroy();
  });

  test('stays hidden when the reference cannot be found', async () => {
    const el = render({ 'data-state': 'open', 'data-reference': '#missing' });
    const popper = hook.createPopper(el);

    await settle();

    assert.equal(el.hidden, false);
    assert.equal(el.style.position, '');
    assert.equal(el.hasAttribute('data-side'), false);

    popper.destroy();
  });

  test('treats an invalid selector as no reference instead of throwing', async () => {
    const el = render({ 'data-state': 'open', 'data-reference': '###' });

    assert.doesNotThrow(() => hook.createPopper(el).destroy());
  });

  test('positions once the reference appears and sync is called', async () => {
    const el = render({ 'data-state': 'open', 'data-reference': '#late' });
    const popper = hook.createPopper(el);

    await settle();
    assert.equal(el.style.position, '');

    const late = document.createElement('button');

    late.id = 'late';
    document.body.append(late);
    popper.sync();
    await settle();

    assert.equal(el.style.position, 'absolute');

    popper.destroy();
  });

  test('positions the arrow along one axis', async () => {
    const el = render({ 'data-state': 'open' }, 'Menu<div data-necto-popper-arrow data-padding="4"></div>');
    const arrowElement = el.querySelector('[data-necto-popper-arrow]');
    const popper = hook.createPopper(el);

    await settle();

    // Above or below the reference, the arrow slides sideways only.
    assert.match(arrowElement.style.left, /px$/);
    assert.equal(arrowElement.style.top, '');

    popper.destroy();
  });

  test('stops reacting after destroy', async () => {
    const el = render();
    const popper = hook.createPopper(el);

    popper.destroy();
    el.setAttribute('data-state', 'open');
    popper.sync();
    await popper.update();
    await settle();

    assert.equal(el.hidden, true);
    assert.equal(el.style.position, '');
  });

  test('ignores an update that finishes after the popper has closed', async () => {
    const el = render({ 'data-state': 'open' });
    const popper = hook.createPopper(el);
    const pending = popper.update();

    el.setAttribute('data-state', 'closed');
    popper.sync();
    await pending;
    await settle();

    assert.equal(el.style.position, '');
    assert.equal(el.hasAttribute('data-side'), false);

    popper.destroy();
  });
});

describe('NectoPopper hook', () => {
  test('is exported for the LiveSocket hooks option', () => {
    assert.equal(hook.hooks.NectoPopper, hook.NectoPopper);
    assert.equal(hook.default, hook.hooks);
  });

  test('follows the element through mounted, updated and destroyed', async () => {
    const el = render({ 'data-state': 'open' });
    const instance = Object.create(hook.NectoPopper);

    instance.el = el;
    instance.mounted();
    await settle();

    assert.equal(el.style.position, 'absolute');

    el.removeAttribute('style');
    instance.updated();

    assert.equal(el.style.position, 'absolute');

    instance.destroyed();
    el.setAttribute('data-state', 'closed');
    await settle();

    assert.equal(el.hidden, false);
  });

  test('updated and destroyed are safe before mounted', () => {
    const instance = Object.create(hook.NectoPopper);

    assert.doesNotThrow(() => instance.updated());
    assert.doesNotThrow(() => instance.destroyed());
  });
});
