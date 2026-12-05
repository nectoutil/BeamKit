/*
 * Copyright (c) Corinvo, LLC. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {
  flip,
  hide,
  shift,
  arrow,
  offset,
  getSide,
  autoUpdate,
  isPlacement,
  getAlignment,
  computePosition
} from '@necto/popper';

// Finds the arrow inside a popper.
export const ARROW_SELECTOR = '[data-necto-popper-arrow]';

// The attributes the server renders. A change to any of them repositions the popper.
export const OPTION_ATTRIBUTES = [
  'data-state',
  'data-reference',
  'data-placement',
  'data-strategy',
  'data-offset',
  'data-flip',
  'data-shift',
  'data-padding'
];

// The placement used when the attribute is missing or not a placement.
export const DEFAULT_PLACEMENT = 'bottom';

/**
 * Reads a number from an attribute value, with 0 for anything that is not one.
 */
function toNumber(value) {
  const number = Number(value);

  return Number.isFinite(number) ? number : 0;
}

/**
 * Reads the options the server rendered onto a popper element.
 *
 * @param {HTMLElement} el - The popper element.
 * @returns The options, with defaults for anything missing or invalid.
 */
export function readOptions(el) {
  const { state, reference, placement, strategy, flip, shift } = el.dataset;

  return {
    reference: reference ?? '',
    isOpen: state === 'open',
    flip: flip !== 'false',
    shift: shift !== 'false',
    offset: toNumber(el.dataset.offset),
    padding: toNumber(el.dataset.padding),
    strategy: strategy === 'fixed' ? 'fixed' : 'absolute',
    placement: placement && isPlacement(placement) ? placement : DEFAULT_PLACEMENT
  };
}

/**
 * Builds the positioning steps for a set of options.
 *
 * @param options - The options from `readOptions`.
 * @param {HTMLElement | null} arrowElement - The popper's arrow, if it has one.
 * @returns The middleware to pass to `computePosition`.
 */
export function buildMiddleware(options, arrowElement) {
  const boundary = { padding: options.padding };
  const middleware = [offset(options.offset)];

  if (options.flip) {
    middleware.push(flip(boundary));
  }

  if (options.shift) {
    middleware.push(shift(boundary));
  }

  if (arrowElement) {
    middleware.push(
      arrow({ element: arrowElement, padding: toNumber(arrowElement.dataset.padding) })
    );
  }

  middleware.push(hide());

  return middleware;
}

/**
 * Finds the element a popper is positioned against. An invalid selector is
 * treated as no match rather than an error.
 */
function findReference(el, selector) {
  if (!selector) {
    return null;
  }

  try {
    return el.ownerDocument.querySelector(selector);
  } catch {
    return null;
  }
}

/**
 * Keeps an element positioned next to its reference for as long as its
 * `data-state` is `open`.
 *
 * It needs no LiveView, so it can also be used on its own.
 *
 * @param {HTMLElement} el - The popper element, as rendered by `Necto.Popper.popper/1`.
 * @returns `sync` re-reads the element after its attributes or content change,
 *   `update` repositions it, and `destroy` stops everything.
 */
export function createPopper(el) {
  let run = 0;
  let reference = null;
  let isDestroyed = false;
  let stopAutoUpdate = null;

  // What was last written to the element. LiveView removes anything the server
  // did not render when it patches the element, so this is written back after.
  let applied = null;

  function write() {
    if (!applied) {
      return;
    }

    Object.assign(el.style, applied.style);
    el.dataset.side = applied.side;
    el.dataset.align = applied.align;
    el.toggleAttribute('data-reference-hidden', applied.isReferenceHidden);
  }

  function clear() {
    applied = null;

    el.style.removeProperty('position');
    el.style.removeProperty('left');
    el.style.removeProperty('top');
    el.removeAttribute('data-side');
    el.removeAttribute('data-align');
    el.removeAttribute('data-reference-hidden');
  }

  function stop() {
    stopAutoUpdate?.();
    stopAutoUpdate = null;
    reference = null;
    run += 1;
  }

  async function update() {
    const options = readOptions(el);
    const target = reference;

    if (isDestroyed || !target || !options.isOpen) {
      return;
    }

    const current = ++run;
    const arrowElement = el.querySelector(ARROW_SELECTOR);

    const result = await computePosition(target, el, {
      placement: options.placement,
      strategy: options.strategy,
      middleware: buildMiddleware(options, arrowElement)
    });

    // A newer update, a close or a destroy happened while this one was running.
    if (isDestroyed || current !== run) {
      return;
    }

    applied = {
      side: getSide(result.placement),
      align: getAlignment(result.placement) ?? 'center',
      isReferenceHidden: result.middlewareData?.hide?.referenceHidden === true,
      style: {
        position: result.strategy,
        left: `${result.x}px`,
        top: `${result.y}px`
      }
    };

    write();

    const arrowData = result.middlewareData?.arrow;

    if (arrowElement && arrowData) {
      arrowElement.style.left = arrowData.x == null ? '' : `${arrowData.x}px`;
      arrowElement.style.top = arrowData.y == null ? '' : `${arrowData.y}px`;
    }
  }

  function sync() {
    if (isDestroyed) {
      return;
    }

    const options = readOptions(el);
    const target = options.isOpen ? findReference(el, options.reference) : null;

    el.hidden = !options.isOpen;

    if (!target) {
      stop();
      clear();

      return;
    }

    write();

    if (target !== reference) {
      stop();
      reference = target;
      stopAutoUpdate = autoUpdate(target, el, update);
    }

    update();
  }

  const observer = new MutationObserver(sync);

  observer.observe(el, { attributes: true, attributeFilter: OPTION_ATTRIBUTES });

  sync();

  return {
    sync,
    update,
    destroy() {
      isDestroyed = true;
      observer.disconnect();
      stop();
    }
  };
}

/**
 * The LiveView hook for `Necto.Popper.popper/1`.
 */
export const NectoPopper = {
  mounted() {
    this.popper = createPopper(this.el);
  },
  updated() {
    this.popper?.sync();
  },
  destroyed() {
    this.popper?.destroy();
  }
};

// Spread into the `hooks` option of the LiveSocket.
export const hooks = { NectoPopper };

export default hooks;
