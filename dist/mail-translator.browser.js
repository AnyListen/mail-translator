var MailTranslator = (function (exports) {
  'use strict';

  /*! @license DOMPurify 3.4.12 | (c) Cure53 and other contributors | Released under the Apache license 2.0 and Mozilla Public License 2.0 | github.com/cure53/DOMPurify/blob/3.4.12/LICENSE */

  function _arrayLikeToArray(r, a) {
    (null == a || a > r.length) && (a = r.length);
    for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e];
    return n;
  }
  function _arrayWithHoles(r) {
    if (Array.isArray(r)) return r;
  }
  function _iterableToArrayLimit(r, l) {
    var t = null == r ? null : "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"];
    if (null != t) {
      var e,
        n,
        i,
        u,
        a = [],
        f = true,
        o = false;
      try {
        if (i = (t = t.call(r)).next, 0 === l) ; else for (; !(f = (e = i.call(t)).done) && (a.push(e.value), a.length !== l); f = !0);
      } catch (r) {
        o = true, n = r;
      } finally {
        try {
          if (!f && null != t.return && (u = t.return(), Object(u) !== u)) return;
        } finally {
          if (o) throw n;
        }
      }
      return a;
    }
  }
  function _nonIterableRest() {
    throw new TypeError("Invalid attempt to destructure non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
  }
  function _slicedToArray(r, e) {
    return _arrayWithHoles(r) || _iterableToArrayLimit(r, e) || _unsupportedIterableToArray(r, e) || _nonIterableRest();
  }
  function _unsupportedIterableToArray(r, a) {
    if (r) {
      if ("string" == typeof r) return _arrayLikeToArray(r, a);
      var t = {}.toString.call(r).slice(8, -1);
      return "Object" === t && r.constructor && (t = r.constructor.name), "Map" === t || "Set" === t ? Array.from(r) : "Arguments" === t || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t) ? _arrayLikeToArray(r, a) : void 0;
    }
  }

  const entries = Object.entries,
    setPrototypeOf = Object.setPrototypeOf,
    isFrozen = Object.isFrozen,
    getPrototypeOf = Object.getPrototypeOf,
    getOwnPropertyDescriptor = Object.getOwnPropertyDescriptor;
  let freeze = Object.freeze,
    seal = Object.seal,
    create = Object.create; // eslint-disable-line import/no-mutable-exports
  let _ref = typeof Reflect !== 'undefined' && Reflect,
    apply = _ref.apply,
    construct = _ref.construct;
  if (!freeze) {
    freeze = function freeze(x) {
      return x;
    };
  }
  if (!seal) {
    seal = function seal(x) {
      return x;
    };
  }
  if (!apply) {
    apply = function apply(func, thisArg) {
      for (var _len = arguments.length, args = new Array(_len > 2 ? _len - 2 : 0), _key = 2; _key < _len; _key++) {
        args[_key - 2] = arguments[_key];
      }
      return func.apply(thisArg, args);
    };
  }
  if (!construct) {
    construct = function construct(Func) {
      for (var _len2 = arguments.length, args = new Array(_len2 > 1 ? _len2 - 1 : 0), _key2 = 1; _key2 < _len2; _key2++) {
        args[_key2 - 1] = arguments[_key2];
      }
      return new Func(...args);
    };
  }
  const arrayForEach = unapply(Array.prototype.forEach);
  const arrayLastIndexOf = unapply(Array.prototype.lastIndexOf);
  const arrayPop = unapply(Array.prototype.pop);
  const arrayPush = unapply(Array.prototype.push);
  const arraySplice = unapply(Array.prototype.splice);
  const arrayIsArray = Array.isArray;
  const stringToLowerCase = unapply(String.prototype.toLowerCase);
  const stringToString = unapply(String.prototype.toString);
  const stringMatch = unapply(String.prototype.match);
  const stringReplace = unapply(String.prototype.replace);
  const stringIndexOf = unapply(String.prototype.indexOf);
  const stringTrim = unapply(String.prototype.trim);
  const numberToString = unapply(Number.prototype.toString);
  const booleanToString = unapply(Boolean.prototype.toString);
  const bigintToString = typeof BigInt === 'undefined' ? null : unapply(BigInt.prototype.toString);
  const symbolToString = typeof Symbol === 'undefined' ? null : unapply(Symbol.prototype.toString);
  const objectHasOwnProperty = unapply(Object.prototype.hasOwnProperty);
  const objectToString = unapply(Object.prototype.toString);
  const regExpTest = unapply(RegExp.prototype.test);
  const typeErrorCreate = unconstruct(TypeError);
  /**
   * Creates a new function that calls the given function with a specified thisArg and arguments.
   *
   * @param func - The function to be wrapped and called.
   * @returns A new function that calls the given function with a specified thisArg and arguments.
   */
  function unapply(func) {
    return function (thisArg) {
      if (thisArg instanceof RegExp) {
        thisArg.lastIndex = 0;
      }
      for (var _len3 = arguments.length, args = new Array(_len3 > 1 ? _len3 - 1 : 0), _key3 = 1; _key3 < _len3; _key3++) {
        args[_key3 - 1] = arguments[_key3];
      }
      return apply(func, thisArg, args);
    };
  }
  /**
   * Creates a new function that constructs an instance of the given constructor function with the provided arguments.
   *
   * @param func - The constructor function to be wrapped and called.
   * @returns A new function that constructs an instance of the given constructor function with the provided arguments.
   */
  function unconstruct(Func) {
    return function () {
      for (var _len4 = arguments.length, args = new Array(_len4), _key4 = 0; _key4 < _len4; _key4++) {
        args[_key4] = arguments[_key4];
      }
      return construct(Func, args);
    };
  }
  /**
   * Add properties to a lookup table
   *
   * @param set - The set to which elements will be added.
   * @param array - The array containing elements to be added to the set.
   * @param transformCaseFunc - An optional function to transform the case of each element before adding to the set.
   * @returns The modified set with added elements.
   */
  function addToSet(set, array) {
    let transformCaseFunc = arguments.length > 2 && arguments[2] !== undefined ? arguments[2] : stringToLowerCase;
    if (setPrototypeOf) {
      // Make 'in' and truthy checks like Boolean(set.constructor)
      // independent of any properties defined on Object.prototype.
      // Prevent prototype setters from intercepting set as a this value.
      setPrototypeOf(set, null);
    }
    if (!arrayIsArray(array)) {
      return set;
    }
    let l = array.length;
    while (l--) {
      let element = array[l];
      if (typeof element === 'string') {
        const lcElement = transformCaseFunc(element);
        if (lcElement !== element) {
          // Config presets (e.g. tags.js, attrs.js) are immutable.
          if (!isFrozen(array)) {
            array[l] = lcElement;
          }
          element = lcElement;
        }
      }
      set[element] = true;
    }
    return set;
  }
  /**
   * Clean up an array to harden against CSPP
   *
   * @param array - The array to be cleaned.
   * @returns The cleaned version of the array
   */
  function cleanArray(array) {
    for (let index = 0; index < array.length; index++) {
      const isPropertyExist = objectHasOwnProperty(array, index);
      if (!isPropertyExist) {
        array[index] = null;
      }
    }
    return array;
  }
  /**
   * Shallow clone an object
   *
   * @param object - The object to be cloned.
   * @returns A new object that copies the original.
   */
  function clone(object) {
    const newObject = create(null);
    for (const _ref2 of entries(object)) {
      var _ref3 = _slicedToArray(_ref2, 2);
      const property = _ref3[0];
      const value = _ref3[1];
      const isPropertyExist = objectHasOwnProperty(object, property);
      if (isPropertyExist) {
        if (arrayIsArray(value)) {
          newObject[property] = cleanArray(value);
        } else if (value && typeof value === 'object' && value.constructor === Object) {
          newObject[property] = clone(value);
        } else {
          newObject[property] = value;
        }
      }
    }
    return newObject;
  }
  /**
   * Convert non-node values into strings without depending on direct property access.
   *
   * @param value - The value to stringify.
   * @returns A string representation of the provided value.
   */
  function stringifyValue(value) {
    switch (typeof value) {
      case 'string':
        {
          return value;
        }
      case 'number':
        {
          return numberToString(value);
        }
      case 'boolean':
        {
          return booleanToString(value);
        }
      case 'bigint':
        {
          return bigintToString ? bigintToString(value) : '0';
        }
      case 'symbol':
        {
          return symbolToString ? symbolToString(value) : 'Symbol()';
        }
      case 'undefined':
        {
          return objectToString(value);
        }
      case 'function':
      case 'object':
        {
          if (value === null) {
            return objectToString(value);
          }
          const valueAsRecord = value;
          const valueToString = lookupGetter(valueAsRecord, 'toString');
          if (typeof valueToString === 'function') {
            const stringified = valueToString(valueAsRecord);
            return typeof stringified === 'string' ? stringified : objectToString(stringified);
          }
          return objectToString(value);
        }
      default:
        {
          return objectToString(value);
        }
    }
  }
  /**
   * This method automatically checks if the prop is function or getter and behaves accordingly.
   *
   * @param object - The object to look up the getter function in its prototype chain.
   * @param prop - The property name for which to find the getter function.
   * @returns The getter function found in the prototype chain or a fallback function.
   */
  function lookupGetter(object, prop) {
    while (object !== null) {
      const desc = getOwnPropertyDescriptor(object, prop);
      if (desc) {
        if (desc.get) {
          return unapply(desc.get);
        }
        if (typeof desc.value === 'function') {
          return unapply(desc.value);
        }
      }
      object = getPrototypeOf(object);
    }
    function fallbackValue() {
      return null;
    }
    return fallbackValue;
  }
  function isRegex(value) {
    try {
      regExpTest(value, '');
      return true;
    } catch (_unused) {
      return false;
    }
  }

  const html$1 = freeze(['a', 'abbr', 'acronym', 'address', 'area', 'article', 'aside', 'audio', 'b', 'bdi', 'bdo', 'big', 'blink', 'blockquote', 'body', 'br', 'button', 'canvas', 'caption', 'center', 'cite', 'code', 'col', 'colgroup', 'content', 'data', 'datalist', 'dd', 'decorator', 'del', 'details', 'dfn', 'dialog', 'dir', 'div', 'dl', 'dt', 'element', 'em', 'fieldset', 'figcaption', 'figure', 'font', 'footer', 'form', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'head', 'header', 'hgroup', 'hr', 'html', 'i', 'img', 'input', 'ins', 'kbd', 'label', 'legend', 'li', 'main', 'map', 'mark', 'marquee', 'menu', 'menuitem', 'meter', 'nav', 'nobr', 'ol', 'optgroup', 'option', 'output', 'p', 'picture', 'pre', 'progress', 'q', 'rp', 'rt', 'ruby', 's', 'samp', 'search', 'section', 'select', 'shadow', 'slot', 'small', 'source', 'spacer', 'span', 'strike', 'strong', 'style', 'sub', 'summary', 'sup', 'table', 'tbody', 'td', 'template', 'textarea', 'tfoot', 'th', 'thead', 'time', 'tr', 'track', 'tt', 'u', 'ul', 'var', 'video', 'wbr']);
  const svg$1 = freeze(['svg', 'a', 'altglyph', 'altglyphdef', 'altglyphitem', 'animatecolor', 'animatemotion', 'animatetransform', 'circle', 'clippath', 'defs', 'desc', 'ellipse', 'enterkeyhint', 'exportparts', 'filter', 'font', 'g', 'glyph', 'glyphref', 'hkern', 'image', 'inputmode', 'line', 'lineargradient', 'marker', 'mask', 'metadata', 'mpath', 'part', 'path', 'pattern', 'polygon', 'polyline', 'radialgradient', 'rect', 'stop', 'style', 'switch', 'symbol', 'text', 'textpath', 'title', 'tref', 'tspan', 'view', 'vkern']);
  const svgFilters = freeze(['feBlend', 'feColorMatrix', 'feComponentTransfer', 'feComposite', 'feConvolveMatrix', 'feDiffuseLighting', 'feDisplacementMap', 'feDistantLight', 'feDropShadow', 'feFlood', 'feFuncA', 'feFuncB', 'feFuncG', 'feFuncR', 'feGaussianBlur', 'feImage', 'feMerge', 'feMergeNode', 'feMorphology', 'feOffset', 'fePointLight', 'feSpecularLighting', 'feSpotLight', 'feTile', 'feTurbulence']);
  // List of SVG elements that are disallowed by default.
  // We still need to know them so that we can do namespace
  // checks properly in case one wants to add them to
  // allow-list.
  const svgDisallowed = freeze(['animate', 'color-profile', 'cursor', 'discard', 'font-face', 'font-face-format', 'font-face-name', 'font-face-src', 'font-face-uri', 'foreignobject', 'hatch', 'hatchpath', 'mesh', 'meshgradient', 'meshpatch', 'meshrow', 'missing-glyph', 'script', 'set', 'solidcolor', 'unknown', 'use']);
  const mathMl$1 = freeze(['math', 'menclose', 'merror', 'mfenced', 'mfrac', 'mglyph', 'mi', 'mlabeledtr', 'mmultiscripts', 'mn', 'mo', 'mover', 'mpadded', 'mphantom', 'mroot', 'mrow', 'ms', 'mspace', 'msqrt', 'mstyle', 'msub', 'msup', 'msubsup', 'mtable', 'mtd', 'mtext', 'mtr', 'munder', 'munderover', 'mprescripts']);
  // Similarly to SVG, we want to know all MathML elements,
  // even those that we disallow by default.
  const mathMlDisallowed = freeze(['maction', 'maligngroup', 'malignmark', 'mlongdiv', 'mscarries', 'mscarry', 'msgroup', 'mstack', 'msline', 'msrow', 'semantics', 'annotation', 'annotation-xml', 'mprescripts', 'none']);
  const text = freeze(['#text']);

  const html = freeze(['accept', 'action', 'align', 'alt', 'autocapitalize', 'autocomplete', 'autopictureinpicture', 'autoplay', 'background', 'bgcolor', 'border', 'capture', 'cellpadding', 'cellspacing', 'checked', 'cite', 'class', 'clear', 'color', 'cols', 'colspan', 'command', 'commandfor', 'controls', 'controlslist', 'coords', 'crossorigin', 'datetime', 'decoding', 'default', 'dir', 'disabled', 'disablepictureinpicture', 'disableremoteplayback', 'download', 'draggable', 'enctype', 'enterkeyhint', 'exportparts', 'face', 'for', 'headers', 'height', 'hidden', 'high', 'href', 'hreflang', 'id', 'inert', 'inputmode', 'integrity', 'ismap', 'kind', 'label', 'lang', 'list', 'loading', 'loop', 'low', 'max', 'maxlength', 'media', 'method', 'min', 'minlength', 'multiple', 'muted', 'name', 'nonce', 'noshade', 'novalidate', 'nowrap', 'open', 'optimum', 'part', 'pattern', 'placeholder', 'playsinline', 'popover', 'popovertarget', 'popovertargetaction', 'poster', 'preload', 'pubdate', 'radiogroup', 'readonly', 'rel', 'required', 'rev', 'reversed', 'role', 'rows', 'rowspan', 'spellcheck', 'scope', 'selected', 'shape', 'size', 'sizes', 'slot', 'span', 'srclang', 'start', 'src', 'srcset', 'step', 'style', 'summary', 'tabindex', 'title', 'translate', 'type', 'usemap', 'valign', 'value', 'width', 'wrap', 'xmlns']);
  const svg = freeze(['accent-height', 'accumulate', 'additive', 'alignment-baseline', 'amplitude', 'ascent', 'attributename', 'attributetype', 'azimuth', 'basefrequency', 'baseline-shift', 'begin', 'bias', 'by', 'class', 'clip', 'clippathunits', 'clip-path', 'clip-rule', 'color', 'color-interpolation', 'color-interpolation-filters', 'color-profile', 'color-rendering', 'cx', 'cy', 'd', 'dx', 'dy', 'diffuseconstant', 'direction', 'display', 'divisor', 'dominant-baseline', 'dur', 'edgemode', 'elevation', 'end', 'exponent', 'fill', 'fill-opacity', 'fill-rule', 'filter', 'filterunits', 'flood-color', 'flood-opacity', 'font-family', 'font-size', 'font-size-adjust', 'font-stretch', 'font-style', 'font-variant', 'font-weight', 'fx', 'fy', 'g1', 'g2', 'glyph-name', 'glyphref', 'gradientunits', 'gradienttransform', 'height', 'href', 'id', 'image-rendering', 'in', 'in2', 'intercept', 'k', 'k1', 'k2', 'k3', 'k4', 'kerning', 'keypoints', 'keysplines', 'keytimes', 'lang', 'lengthadjust', 'letter-spacing', 'kernelmatrix', 'kernelunitlength', 'lighting-color', 'local', 'marker-end', 'marker-mid', 'marker-start', 'markerheight', 'markerunits', 'markerwidth', 'maskcontentunits', 'maskunits', 'max', 'mask', 'mask-type', 'media', 'method', 'mode', 'min', 'name', 'numoctaves', 'offset', 'operator', 'opacity', 'order', 'orient', 'orientation', 'origin', 'overflow', 'paint-order', 'path', 'pathlength', 'patterncontentunits', 'patterntransform', 'patternunits', 'points', 'preservealpha', 'preserveaspectratio', 'primitiveunits', 'r', 'rx', 'ry', 'radius', 'refx', 'refy', 'repeatcount', 'repeatdur', 'restart', 'result', 'rotate', 'scale', 'seed', 'shape-rendering', 'slope', 'specularconstant', 'specularexponent', 'spreadmethod', 'startoffset', 'stddeviation', 'stitchtiles', 'stop-color', 'stop-opacity', 'stroke-dasharray', 'stroke-dashoffset', 'stroke-linecap', 'stroke-linejoin', 'stroke-miterlimit', 'stroke-opacity', 'stroke', 'stroke-width', 'style', 'surfacescale', 'systemlanguage', 'tabindex', 'tablevalues', 'targetx', 'targety', 'transform', 'transform-origin', 'text-anchor', 'text-decoration', 'text-orientation', 'text-rendering', 'textlength', 'type', 'u1', 'u2', 'unicode', 'values', 'viewbox', 'visibility', 'version', 'vert-adv-y', 'vert-origin-x', 'vert-origin-y', 'width', 'word-spacing', 'wrap', 'writing-mode', 'xchannelselector', 'ychannelselector', 'x', 'x1', 'x2', 'xmlns', 'y', 'y1', 'y2', 'z', 'zoomandpan']);
  const mathMl = freeze(['accent', 'accentunder', 'align', 'bevelled', 'close', 'columnalign', 'columnlines', 'columnspacing', 'columnspan', 'denomalign', 'depth', 'dir', 'display', 'displaystyle', 'encoding', 'fence', 'frame', 'height', 'href', 'id', 'largeop', 'length', 'linethickness', 'lquote', 'lspace', 'mathbackground', 'mathcolor', 'mathsize', 'mathvariant', 'maxsize', 'minsize', 'movablelimits', 'notation', 'numalign', 'open', 'rowalign', 'rowlines', 'rowspacing', 'rowspan', 'rspace', 'rquote', 'scriptlevel', 'scriptminsize', 'scriptsizemultiplier', 'selection', 'separator', 'separators', 'stretchy', 'subscriptshift', 'supscriptshift', 'symmetric', 'voffset', 'width', 'xmlns']);
  const xml = freeze(['xlink:href', 'xml:id', 'xlink:title', 'xml:space', 'xmlns:xlink']);

  const MUSTACHE_EXPR = seal(/{{[\w\W]*|^[\w\W]*}}/g);
  const ERB_EXPR = seal(/<%[\w\W]*|^[\w\W]*%>/g);
  const TMPLIT_EXPR = seal(/\${[\w\W]*/g);
  const DATA_ATTR = seal(/^data-[\-\w.\u00B7-\uFFFF]+$/); // eslint-disable-line no-useless-escape
  const ARIA_ATTR = seal(/^aria-[\-\w]+$/); // eslint-disable-line no-useless-escape
  const IS_ALLOWED_URI = seal(/^(?:(?:(?:f|ht)tps?|mailto|tel|callto|sms|cid|xmpp|matrix):|[^a-z]|[a-z+.\-]+(?:[^a-z+.\-:]|$))/i // eslint-disable-line no-useless-escape
  );
  const IS_SCRIPT_OR_DATA = seal(/^(?:\w+script|data):/i);
  const ATTR_WHITESPACE = seal(/[\u0000-\u0020\u00A0\u1680\u180E\u2000-\u2029\u205F\u3000]/g // eslint-disable-line no-control-regex
  );
  const DOCTYPE_NAME = seal(/^html$/i);
  const CUSTOM_ELEMENT = seal(/^[a-z][.\w]*(-[.\w]+)+$/i);
  // Markup-significant character probes used by _sanitizeElements.
  // Shared module-level instances are safe despite the sticky /g flags:
  // unapply() resets lastIndex for RegExp receivers before every call.
  const ELEMENT_MARKUP_PROBE = seal(/<[/\w!]/g);
  const COMMENT_MARKUP_PROBE = seal(/<[/\w]/g);
  const FALLBACK_TAG_CLOSE = seal(/<\/no(script|embed|frames)/i);
  const SELF_CLOSING_TAG = seal(/\/>/i);

  // https://developer.mozilla.org/en-US/docs/Web/API/Node/nodeType
  const NODE_TYPE = {
    element: 1,
    attribute: 2,
    text: 3,
    cdataSection: 4,
    entityReference: 5,
    // Deprecated
    entityNode: 6,
    // Deprecated
    processingInstruction: 7,
    comment: 8,
    document: 9,
    documentType: 10,
    documentFragment: 11,
    notation: 12 // Deprecated
  };
  const getGlobal = function getGlobal() {
    return typeof window === 'undefined' ? null : window;
  };
  /**
   * Creates a no-op policy for internal use only.
   * Don't export this function outside this module!
   * @param trustedTypes The policy factory.
   * @param purifyHostElement The Script element used to load DOMPurify (to determine policy name suffix).
   * @return The policy created (or null, if Trusted Types
   * are not supported or creating the policy failed).
   */
  const _createTrustedTypesPolicy = function _createTrustedTypesPolicy(trustedTypes, purifyHostElement) {
    if (typeof trustedTypes !== 'object' || typeof trustedTypes.createPolicy !== 'function') {
      return null;
    }
    // Allow the callers to control the unique policy name
    // by adding a data-tt-policy-suffix to the script element with the DOMPurify.
    // Policy creation with duplicate names throws in Trusted Types.
    let suffix = null;
    const ATTR_NAME = 'data-tt-policy-suffix';
    if (purifyHostElement && purifyHostElement.hasAttribute(ATTR_NAME)) {
      suffix = purifyHostElement.getAttribute(ATTR_NAME);
    }
    const policyName = 'dompurify' + (suffix ? '#' + suffix : '');
    try {
      return trustedTypes.createPolicy(policyName, {
        createHTML(html) {
          return html;
        },
        createScriptURL(scriptUrl) {
          return scriptUrl;
        }
      });
    } catch (_) {
      // Policy creation failed (most likely another DOMPurify script has
      // already run). Skip creating the policy, as this will only cause errors
      // if TT are enforced.
      console.warn('TrustedTypes policy ' + policyName + ' could not be created.');
      return null;
    }
  };
  const _createHooksMap = function _createHooksMap() {
    return {
      afterSanitizeAttributes: [],
      afterSanitizeElements: [],
      afterSanitizeShadowDOM: [],
      beforeSanitizeAttributes: [],
      beforeSanitizeElements: [],
      beforeSanitizeShadowDOM: [],
      uponSanitizeAttribute: [],
      uponSanitizeElement: [],
      uponSanitizeShadowNode: []
    };
  };
  /**
   * Resolve a set-valued configuration option: a fresh set built from
   * cfg[key] when it is an own array property (seeded with a clone of
   * options.base when given, case-normalized via options.transform),
   * the fallback set otherwise.
   *
   * @param cfg the cloned, prototype-free configuration object
   * @param key the configuration property to read
   * @param fallback the set to use when the option is absent or not an array
   * @param options transform and optional base set to merge into
   * @returns the resolved set
   */
  const _resolveSetOption = function _resolveSetOption(cfg, key, fallback, options) {
    return objectHasOwnProperty(cfg, key) && arrayIsArray(cfg[key]) ? addToSet(options.base ? clone(options.base) : {}, cfg[key], options.transform) : fallback;
  };
  function createDOMPurify() {
    let window = arguments.length > 0 && arguments[0] !== undefined ? arguments[0] : getGlobal();
    const DOMPurify = root => createDOMPurify(root);
    DOMPurify.version = '3.4.12';
    DOMPurify.removed = [];
    if (!window || !window.document || window.document.nodeType !== NODE_TYPE.document || !window.Element) {
      // Not running in a browser, provide a factory function
      // so that you can pass your own Window
      DOMPurify.isSupported = false;
      return DOMPurify;
    }
    let document = window.document;
    const originalDocument = document;
    const currentScript = originalDocument.currentScript;
    window.DocumentFragment;
      const HTMLTemplateElement = window.HTMLTemplateElement,
      Node = window.Node,
      Element = window.Element,
      NodeFilter = window.NodeFilter,
      _window$NamedNodeMap = window.NamedNodeMap;
      _window$NamedNodeMap === void 0 ? window.NamedNodeMap || window.MozNamedAttrMap : _window$NamedNodeMap;
      window.HTMLFormElement;
      const DOMParser = window.DOMParser,
      trustedTypes = window.trustedTypes;
    const ElementPrototype = Element.prototype;
    const cloneNode = lookupGetter(ElementPrototype, 'cloneNode');
    const remove = lookupGetter(ElementPrototype, 'remove');
    const getNextSibling = lookupGetter(ElementPrototype, 'nextSibling');
    const getChildNodes = lookupGetter(ElementPrototype, 'childNodes');
    const getParentNode = lookupGetter(ElementPrototype, 'parentNode');
    const getShadowRoot = lookupGetter(ElementPrototype, 'shadowRoot');
    const getAttributes = lookupGetter(ElementPrototype, 'attributes');
    const getNodeType = Node && Node.prototype ? lookupGetter(Node.prototype, 'nodeType') : null;
    const getNodeName = Node && Node.prototype ? lookupGetter(Node.prototype, 'nodeName') : null;
    // As per issue #47, the web-components registry is inherited by a
    // new document created via createHTMLDocument. As per the spec
    // (http://w3c.github.io/webcomponents/spec/custom/#creating-and-passing-registries)
    // a new empty registry is used when creating a template contents owner
    // document, so we use that as our parent document to ensure nothing
    // is inherited.
    if (typeof HTMLTemplateElement === 'function') {
      const template = document.createElement('template');
      if (template.content && template.content.ownerDocument) {
        document = template.content.ownerDocument;
      }
    }
    let trustedTypesPolicy;
    let emptyHTML = '';
    // The instance's own internal Trusted Types policy. Unlike a caller-supplied
    // `TRUSTED_TYPES_POLICY`, this is created at most once — Trusted Types throws
    // on duplicate policy names — and is the only policy allowed to persist
    // across configurations and survive `clearConfig()`.
    let defaultTrustedTypesPolicy;
    let defaultTrustedTypesPolicyResolved = false;
    // Tracks whether we are already inside a call to the configured Trusted Types
    // policy (`createHTML` or `createScriptURL`). If a supplied policy callback
    // itself calls `DOMPurify.sanitize` (the cause of #1422), `sanitize` would
    // re-enter the policy and recurse until the stack overflows. We detect that
    // re-entry and throw a clear, actionable error instead. The guard is shared
    // across both callbacks, because either one re-entering `sanitize` triggers
    // the same unbounded recursion.
    let IN_TRUSTED_TYPES_POLICY = 0;
    const _assertNotInTrustedTypesPolicy = function _assertNotInTrustedTypesPolicy() {
      if (IN_TRUSTED_TYPES_POLICY > 0) {
        throw typeErrorCreate('A configured TRUSTED_TYPES_POLICY callback (createHTML or ' + 'createScriptURL) must not call DOMPurify.sanitize, as that causes ' + 'infinite recursion. Do not pass a policy whose callbacks wrap ' + 'DOMPurify as TRUSTED_TYPES_POLICY; see the "DOMPurify and Trusted ' + 'Types" section of the README.');
      }
    };
    const _createTrustedHTML = function _createTrustedHTML(html) {
      _assertNotInTrustedTypesPolicy();
      IN_TRUSTED_TYPES_POLICY++;
      try {
        return trustedTypesPolicy.createHTML(html);
      } finally {
        IN_TRUSTED_TYPES_POLICY--;
      }
    };
    const _createTrustedScriptURL = function _createTrustedScriptURL(scriptUrl) {
      _assertNotInTrustedTypesPolicy();
      IN_TRUSTED_TYPES_POLICY++;
      try {
        return trustedTypesPolicy.createScriptURL(scriptUrl);
      } finally {
        IN_TRUSTED_TYPES_POLICY--;
      }
    };
    // Lazily resolve (and cache) the instance's internal default policy.
    // Resolution is attempted at most once: a successful `createPolicy` cannot be
    // repeated (Trusted Types throws on duplicate names), and a failed or
    // unsupported attempt must not be retried on every parse.
    const _getDefaultTrustedTypesPolicy = function _getDefaultTrustedTypesPolicy() {
      if (!defaultTrustedTypesPolicyResolved) {
        defaultTrustedTypesPolicy = _createTrustedTypesPolicy(trustedTypes, currentScript);
        defaultTrustedTypesPolicyResolved = true;
      }
      return defaultTrustedTypesPolicy;
    };
    const _document = document,
      implementation = _document.implementation,
      createNodeIterator = _document.createNodeIterator,
      createDocumentFragment = _document.createDocumentFragment,
      getElementsByTagName = _document.getElementsByTagName;
    const importNode = originalDocument.importNode;
    let hooks = _createHooksMap();
    /**
     * Expose whether this browser supports running the full DOMPurify.
     */
    DOMPurify.isSupported = typeof entries === 'function' && typeof getParentNode === 'function' && implementation && implementation.createHTMLDocument !== undefined;
    const MUSTACHE_EXPR$1 = MUSTACHE_EXPR,
      ERB_EXPR$1 = ERB_EXPR,
      TMPLIT_EXPR$1 = TMPLIT_EXPR,
      DATA_ATTR$1 = DATA_ATTR,
      ARIA_ATTR$1 = ARIA_ATTR,
      IS_SCRIPT_OR_DATA$1 = IS_SCRIPT_OR_DATA,
      ATTR_WHITESPACE$1 = ATTR_WHITESPACE,
      CUSTOM_ELEMENT$1 = CUSTOM_ELEMENT;
    let IS_ALLOWED_URI$1 = IS_ALLOWED_URI;
    /**
     * We consider the elements and attributes below to be safe. Ideally
     * don't add any new ones but feel free to remove unwanted ones.
     */
    /* allowed element names */
    let ALLOWED_TAGS = null;
    const DEFAULT_ALLOWED_TAGS = addToSet({}, [...html$1, ...svg$1, ...svgFilters, ...mathMl$1, ...text]);
    /* Allowed attribute names */
    let ALLOWED_ATTR = null;
    const DEFAULT_ALLOWED_ATTR = addToSet({}, [...html, ...svg, ...mathMl, ...xml]);
    /*
     * Configure how DOMPurify should handle custom elements and their attributes as well as customized built-in elements.
     * @property {RegExp|Function|null} tagNameCheck one of [null, regexPattern, predicate]. Default: `null` (disallow any custom elements)
     * @property {RegExp|Function|null} attributeNameCheck one of [null, regexPattern, predicate]. Default: `null` (disallow any attributes not on the allow list)
     * @property {boolean} allowCustomizedBuiltInElements allow custom elements derived from built-ins if they pass CUSTOM_ELEMENT_HANDLING.tagNameCheck. Default: `false`.
     */
    let CUSTOM_ELEMENT_HANDLING = Object.seal(create(null, {
      tagNameCheck: {
        writable: true,
        configurable: false,
        enumerable: true,
        value: null
      },
      attributeNameCheck: {
        writable: true,
        configurable: false,
        enumerable: true,
        value: null
      },
      allowCustomizedBuiltInElements: {
        writable: true,
        configurable: false,
        enumerable: true,
        value: false
      }
    }));
    /* Explicitly forbidden tags (overrides ALLOWED_TAGS/ADD_TAGS) */
    let FORBID_TAGS = null;
    /* Explicitly forbidden attributes (overrides ALLOWED_ATTR/ADD_ATTR) */
    let FORBID_ATTR = null;
    /* Config object to store ADD_TAGS/ADD_ATTR functions (when used as functions) */
    const EXTRA_ELEMENT_HANDLING = Object.seal(create(null, {
      tagCheck: {
        writable: true,
        configurable: false,
        enumerable: true,
        value: null
      },
      attributeCheck: {
        writable: true,
        configurable: false,
        enumerable: true,
        value: null
      }
    }));
    /* Decide if ARIA attributes are okay */
    let ALLOW_ARIA_ATTR = true;
    /* Decide if custom data attributes are okay */
    let ALLOW_DATA_ATTR = true;
    /* Decide if unknown protocols are okay */
    let ALLOW_UNKNOWN_PROTOCOLS = false;
    /* Decide if self-closing tags in attributes are allowed.
     * Usually removed due to a mXSS issue in jQuery 3.0 */
    let ALLOW_SELF_CLOSE_IN_ATTR = true;
    /* Output should be safe for common template engines.
     * This means, DOMPurify removes data attributes, mustaches and ERB
     */
    let SAFE_FOR_TEMPLATES = false;
    /* Output should be safe even for XML used within HTML and alike.
     * This means, DOMPurify removes comments when containing risky content.
     */
    let SAFE_FOR_XML = true;
    /* Decide if document with <html>... should be returned */
    let WHOLE_DOCUMENT = false;
    /* Track whether config is already set on this instance of DOMPurify. */
    let SET_CONFIG = false;
    /* Pristine allowlist bindings captured at setConfig() time. On the
     * persistent-config path sanitize() restores the sets from these before
     * the per-walk hook clone-guard, so a hook's in-call widening cannot
     * carry across calls. Null until setConfig() is called; reset by
     * clearConfig(). */
    let SET_CONFIG_ALLOWED_TAGS = null;
    let SET_CONFIG_ALLOWED_ATTR = null;
    /* Decide if all elements (e.g. style, script) must be children of
     * document.body. By default, browsers might move them to document.head */
    let FORCE_BODY = false;
    /* Decide if a DOM `HTMLBodyElement` should be returned, instead of a html
     * string (or a TrustedHTML object if Trusted Types are supported).
     * If `WHOLE_DOCUMENT` is enabled a `HTMLHtmlElement` will be returned instead
     */
    let RETURN_DOM = false;
    /* Decide if a DOM `DocumentFragment` should be returned, instead of a html
     * string  (or a TrustedHTML object if Trusted Types are supported) */
    let RETURN_DOM_FRAGMENT = false;
    /* Try to return a Trusted Type object instead of a string, return a string in
     * case Trusted Types are not supported  */
    let RETURN_TRUSTED_TYPE = false;
    /* Output should be free from DOM clobbering attacks?
     * This sanitizes markups named with colliding, clobberable built-in DOM APIs.
     */
    let SANITIZE_DOM = true;
    /* Achieve full DOM Clobbering protection by isolating the namespace of named
     * properties and JS variables, mitigating attacks that abuse the HTML/DOM spec rules.
     *
     * HTML/DOM spec rules that enable DOM Clobbering:
     *   - Named Access on Window (§7.3.3)
     *   - DOM Tree Accessors (§3.1.5)
     *   - Form Element Parent-Child Relations (§4.10.3)
     *   - Iframe srcdoc / Nested WindowProxies (§4.8.5)
     *   - HTMLCollection (§4.2.10.2)
     *
     * Namespace isolation is implemented by prefixing `id` and `name` attributes
     * with a constant string, i.e., `user-content-`
     */
    let SANITIZE_NAMED_PROPS = false;
    const SANITIZE_NAMED_PROPS_PREFIX = 'user-content-';
    /* Keep element content when removing element? */
    let KEEP_CONTENT = true;
    /* If a `Node` is passed to sanitize(), then performs sanitization in-place instead
     * of importing it into a new Document and returning a sanitized copy */
    let IN_PLACE = false;
    /* Allow usage of profiles like html, svg and mathMl */
    let USE_PROFILES = {};
    /* Tags to ignore content of when KEEP_CONTENT is true */
    let FORBID_CONTENTS = null;
    const DEFAULT_FORBID_CONTENTS = addToSet({}, ['annotation-xml', 'audio', 'colgroup', 'desc', 'foreignobject', 'head', 'iframe', 'math', 'mi', 'mn', 'mo', 'ms', 'mtext', 'noembed', 'noframes', 'noscript', 'plaintext', 'script',
    // <selectedcontent> mirrors the selected <option>'s subtree, cloned by
    // the UA (customizable <select>) — including any on* handlers — and the
    // engine re-mirrors synchronously whenever a removal changes which
    // option/selectedcontent is current, even inside DOMPurify's inert
    // DOMParser document. Hoisting its children on removal re-inserts a fresh
    // mirror target ahead of the walk, which the engine refills, looping
    // forever (DoS) and amplifying output. Dropping its content on removal
    // (rather than hoisting) breaks that cascade; the content is a duplicate
    // of the option, which is sanitized on its own. See campaign-3 F1/F6.
    'selectedcontent', 'style', 'svg', 'template', 'thead', 'title', 'video', 'xmp']);
    /* Tags that are safe for data: URIs */
    let DATA_URI_TAGS = null;
    const DEFAULT_DATA_URI_TAGS = addToSet({}, ['audio', 'video', 'img', 'source', 'image', 'track']);
    /* Attributes safe for values like "javascript:" */
    let URI_SAFE_ATTRIBUTES = null;
    const DEFAULT_URI_SAFE_ATTRIBUTES = addToSet({}, ['alt', 'class', 'for', 'id', 'label', 'name', 'pattern', 'placeholder', 'role', 'summary', 'title', 'value', 'style', 'xmlns']);
    const MATHML_NAMESPACE = 'http://www.w3.org/1998/Math/MathML';
    const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';
    const HTML_NAMESPACE = 'http://www.w3.org/1999/xhtml';
    /* Document namespace */
    let NAMESPACE = HTML_NAMESPACE;
    let IS_EMPTY_INPUT = false;
    /* Allowed XHTML+XML namespaces */
    let ALLOWED_NAMESPACES = null;
    const DEFAULT_ALLOWED_NAMESPACES = addToSet({}, [MATHML_NAMESPACE, SVG_NAMESPACE, HTML_NAMESPACE], stringToString);
    const DEFAULT_MATHML_TEXT_INTEGRATION_POINTS = freeze(['mi', 'mo', 'mn', 'ms', 'mtext']);
    let MATHML_TEXT_INTEGRATION_POINTS = addToSet({}, DEFAULT_MATHML_TEXT_INTEGRATION_POINTS);
    const DEFAULT_HTML_INTEGRATION_POINTS = freeze(['annotation-xml']);
    let HTML_INTEGRATION_POINTS = addToSet({}, DEFAULT_HTML_INTEGRATION_POINTS);
    // Certain elements are allowed in both SVG and HTML
    // namespace. We need to specify them explicitly
    // so that they don't get erroneously deleted from
    // HTML namespace.
    const COMMON_SVG_AND_HTML_ELEMENTS = addToSet({}, ['title', 'style', 'font', 'a', 'script']);
    /* Parsing of strict XHTML documents */
    let PARSER_MEDIA_TYPE = null;
    const SUPPORTED_PARSER_MEDIA_TYPES = ['application/xhtml+xml', 'text/html'];
    const DEFAULT_PARSER_MEDIA_TYPE = 'text/html';
    let transformCaseFunc = null;
    /* Keep a reference to config to pass to hooks */
    let CONFIG = null;
    /* Ideally, do not touch anything below this line */
    /* ______________________________________________ */
    const formElement = document.createElement('form');
    const isRegexOrFunction = function isRegexOrFunction(testValue) {
      return testValue instanceof RegExp || testValue instanceof Function;
    };
    /**
     * _parseConfig
     *
     * @param cfg optional config literal
     */
    // eslint-disable-next-line complexity
    const _parseConfig = function _parseConfig() {
      let cfg = arguments.length > 0 && arguments[0] !== undefined ? arguments[0] : {};
      if (CONFIG && CONFIG === cfg) {
        return;
      }
      /* Shield configuration object from tampering */
      if (!cfg || typeof cfg !== 'object') {
        cfg = {};
      }
      /* Shield configuration object from prototype pollution */
      cfg = clone(cfg);
      PARSER_MEDIA_TYPE =
      // eslint-disable-next-line unicorn/prefer-includes
      SUPPORTED_PARSER_MEDIA_TYPES.indexOf(cfg.PARSER_MEDIA_TYPE) === -1 ? DEFAULT_PARSER_MEDIA_TYPE : cfg.PARSER_MEDIA_TYPE;
      // HTML tags and attributes are not case-sensitive, converting to lowercase. Keeping XHTML as is.
      transformCaseFunc = PARSER_MEDIA_TYPE === 'application/xhtml+xml' ? stringToString : stringToLowerCase;
      /* Set configuration parameters */
      ALLOWED_TAGS = _resolveSetOption(cfg, 'ALLOWED_TAGS', DEFAULT_ALLOWED_TAGS, {
        transform: transformCaseFunc
      });
      ALLOWED_ATTR = _resolveSetOption(cfg, 'ALLOWED_ATTR', DEFAULT_ALLOWED_ATTR, {
        transform: transformCaseFunc
      });
      ALLOWED_NAMESPACES = _resolveSetOption(cfg, 'ALLOWED_NAMESPACES', DEFAULT_ALLOWED_NAMESPACES, {
        transform: stringToString
      });
      URI_SAFE_ATTRIBUTES = _resolveSetOption(cfg, 'ADD_URI_SAFE_ATTR', DEFAULT_URI_SAFE_ATTRIBUTES, {
        transform: transformCaseFunc,
        base: DEFAULT_URI_SAFE_ATTRIBUTES
      });
      DATA_URI_TAGS = _resolveSetOption(cfg, 'ADD_DATA_URI_TAGS', DEFAULT_DATA_URI_TAGS, {
        transform: transformCaseFunc,
        base: DEFAULT_DATA_URI_TAGS
      });
      FORBID_CONTENTS = _resolveSetOption(cfg, 'FORBID_CONTENTS', DEFAULT_FORBID_CONTENTS, {
        transform: transformCaseFunc
      });
      FORBID_TAGS = _resolveSetOption(cfg, 'FORBID_TAGS', clone({}), {
        transform: transformCaseFunc
      });
      FORBID_ATTR = _resolveSetOption(cfg, 'FORBID_ATTR', clone({}), {
        transform: transformCaseFunc
      });
      USE_PROFILES = objectHasOwnProperty(cfg, 'USE_PROFILES') ? cfg.USE_PROFILES && typeof cfg.USE_PROFILES === 'object' ? clone(cfg.USE_PROFILES) : cfg.USE_PROFILES : false;
      ALLOW_ARIA_ATTR = cfg.ALLOW_ARIA_ATTR !== false; // Default true
      ALLOW_DATA_ATTR = cfg.ALLOW_DATA_ATTR !== false; // Default true
      ALLOW_UNKNOWN_PROTOCOLS = cfg.ALLOW_UNKNOWN_PROTOCOLS || false; // Default false
      ALLOW_SELF_CLOSE_IN_ATTR = cfg.ALLOW_SELF_CLOSE_IN_ATTR !== false; // Default true
      SAFE_FOR_TEMPLATES = cfg.SAFE_FOR_TEMPLATES || false; // Default false
      SAFE_FOR_XML = cfg.SAFE_FOR_XML !== false; // Default true
      WHOLE_DOCUMENT = cfg.WHOLE_DOCUMENT || false; // Default false
      RETURN_DOM = cfg.RETURN_DOM || false; // Default false
      RETURN_DOM_FRAGMENT = cfg.RETURN_DOM_FRAGMENT || false; // Default false
      RETURN_TRUSTED_TYPE = cfg.RETURN_TRUSTED_TYPE || false; // Default false
      FORCE_BODY = cfg.FORCE_BODY || false; // Default false
      SANITIZE_DOM = cfg.SANITIZE_DOM !== false; // Default true
      SANITIZE_NAMED_PROPS = cfg.SANITIZE_NAMED_PROPS || false; // Default false
      KEEP_CONTENT = cfg.KEEP_CONTENT !== false; // Default true
      IN_PLACE = cfg.IN_PLACE || false; // Default false
      IS_ALLOWED_URI$1 = isRegex(cfg.ALLOWED_URI_REGEXP) ? cfg.ALLOWED_URI_REGEXP : IS_ALLOWED_URI; // Default regexp
      NAMESPACE = typeof cfg.NAMESPACE === 'string' ? cfg.NAMESPACE : HTML_NAMESPACE; // Default HTML namespace
      MATHML_TEXT_INTEGRATION_POINTS = objectHasOwnProperty(cfg, 'MATHML_TEXT_INTEGRATION_POINTS') && cfg.MATHML_TEXT_INTEGRATION_POINTS && typeof cfg.MATHML_TEXT_INTEGRATION_POINTS === 'object' ? clone(cfg.MATHML_TEXT_INTEGRATION_POINTS) : addToSet({}, DEFAULT_MATHML_TEXT_INTEGRATION_POINTS); // Default built-in map
      HTML_INTEGRATION_POINTS = objectHasOwnProperty(cfg, 'HTML_INTEGRATION_POINTS') && cfg.HTML_INTEGRATION_POINTS && typeof cfg.HTML_INTEGRATION_POINTS === 'object' ? clone(cfg.HTML_INTEGRATION_POINTS) : addToSet({}, DEFAULT_HTML_INTEGRATION_POINTS); // Default built-in map
      const customElementHandling = objectHasOwnProperty(cfg, 'CUSTOM_ELEMENT_HANDLING') && cfg.CUSTOM_ELEMENT_HANDLING && typeof cfg.CUSTOM_ELEMENT_HANDLING === 'object' ? clone(cfg.CUSTOM_ELEMENT_HANDLING) : create(null);
      CUSTOM_ELEMENT_HANDLING = create(null);
      if (objectHasOwnProperty(customElementHandling, 'tagNameCheck') && isRegexOrFunction(customElementHandling.tagNameCheck)) {
        CUSTOM_ELEMENT_HANDLING.tagNameCheck = customElementHandling.tagNameCheck; // Default undefined
      }
      if (objectHasOwnProperty(customElementHandling, 'attributeNameCheck') && isRegexOrFunction(customElementHandling.attributeNameCheck)) {
        CUSTOM_ELEMENT_HANDLING.attributeNameCheck = customElementHandling.attributeNameCheck; // Default undefined
      }
      if (objectHasOwnProperty(customElementHandling, 'allowCustomizedBuiltInElements') && typeof customElementHandling.allowCustomizedBuiltInElements === 'boolean') {
        CUSTOM_ELEMENT_HANDLING.allowCustomizedBuiltInElements = customElementHandling.allowCustomizedBuiltInElements; // Default undefined
      }
      seal(CUSTOM_ELEMENT_HANDLING);
      if (SAFE_FOR_TEMPLATES) {
        ALLOW_DATA_ATTR = false;
      }
      if (RETURN_DOM_FRAGMENT) {
        RETURN_DOM = true;
      }
      /* Parse profile info */
      if (USE_PROFILES) {
        ALLOWED_TAGS = addToSet({}, text);
        ALLOWED_ATTR = create(null);
        if (USE_PROFILES.html === true) {
          addToSet(ALLOWED_TAGS, html$1);
          addToSet(ALLOWED_ATTR, html);
        }
        if (USE_PROFILES.svg === true) {
          addToSet(ALLOWED_TAGS, svg$1);
          addToSet(ALLOWED_ATTR, svg);
          addToSet(ALLOWED_ATTR, xml);
        }
        if (USE_PROFILES.svgFilters === true) {
          addToSet(ALLOWED_TAGS, svgFilters);
          addToSet(ALLOWED_ATTR, svg);
          addToSet(ALLOWED_ATTR, xml);
        }
        if (USE_PROFILES.mathMl === true) {
          addToSet(ALLOWED_TAGS, mathMl$1);
          addToSet(ALLOWED_ATTR, mathMl);
          addToSet(ALLOWED_ATTR, xml);
        }
      }
      /* Always reset function-based ADD_TAGS / ADD_ATTR checks to prevent
       * leaking across calls when switching from function to array config */
      EXTRA_ELEMENT_HANDLING.tagCheck = null;
      EXTRA_ELEMENT_HANDLING.attributeCheck = null;
      /* Merge configuration parameters */
      if (objectHasOwnProperty(cfg, 'ADD_TAGS')) {
        if (typeof cfg.ADD_TAGS === 'function') {
          EXTRA_ELEMENT_HANDLING.tagCheck = cfg.ADD_TAGS;
        } else if (arrayIsArray(cfg.ADD_TAGS)) {
          if (ALLOWED_TAGS === DEFAULT_ALLOWED_TAGS) {
            ALLOWED_TAGS = clone(ALLOWED_TAGS);
          }
          addToSet(ALLOWED_TAGS, cfg.ADD_TAGS, transformCaseFunc);
        }
      }
      if (objectHasOwnProperty(cfg, 'ADD_ATTR')) {
        if (typeof cfg.ADD_ATTR === 'function') {
          EXTRA_ELEMENT_HANDLING.attributeCheck = cfg.ADD_ATTR;
        } else if (arrayIsArray(cfg.ADD_ATTR)) {
          if (ALLOWED_ATTR === DEFAULT_ALLOWED_ATTR) {
            ALLOWED_ATTR = clone(ALLOWED_ATTR);
          }
          addToSet(ALLOWED_ATTR, cfg.ADD_ATTR, transformCaseFunc);
        }
      }
      if (objectHasOwnProperty(cfg, 'ADD_URI_SAFE_ATTR') && arrayIsArray(cfg.ADD_URI_SAFE_ATTR)) {
        addToSet(URI_SAFE_ATTRIBUTES, cfg.ADD_URI_SAFE_ATTR, transformCaseFunc);
      }
      if (objectHasOwnProperty(cfg, 'FORBID_CONTENTS') && arrayIsArray(cfg.FORBID_CONTENTS)) {
        if (FORBID_CONTENTS === DEFAULT_FORBID_CONTENTS) {
          FORBID_CONTENTS = clone(FORBID_CONTENTS);
        }
        addToSet(FORBID_CONTENTS, cfg.FORBID_CONTENTS, transformCaseFunc);
      }
      if (objectHasOwnProperty(cfg, 'ADD_FORBID_CONTENTS') && arrayIsArray(cfg.ADD_FORBID_CONTENTS)) {
        if (FORBID_CONTENTS === DEFAULT_FORBID_CONTENTS) {
          FORBID_CONTENTS = clone(FORBID_CONTENTS);
        }
        addToSet(FORBID_CONTENTS, cfg.ADD_FORBID_CONTENTS, transformCaseFunc);
      }
      /* Add #text in case KEEP_CONTENT is set to true */
      if (KEEP_CONTENT) {
        ALLOWED_TAGS['#text'] = true;
      }
      /* Add html, head and body to ALLOWED_TAGS in case WHOLE_DOCUMENT is true */
      if (WHOLE_DOCUMENT) {
        addToSet(ALLOWED_TAGS, ['html', 'head', 'body']);
      }
      /* Add tbody to ALLOWED_TAGS in case tables are permitted, see #286, #365 */
      if (ALLOWED_TAGS.table) {
        addToSet(ALLOWED_TAGS, ['tbody']);
        delete FORBID_TAGS.tbody;
      }
      // Re-derive the active Trusted Types policy from this configuration on
      // every parse. The active policy must never be sticky closure state that
      // outlives the config that set it: a caller-supplied policy left in place
      // after `clearConfig()` — or after a later call that supplied none, or
      // `TRUSTED_TYPES_POLICY: null` — could sign a subsequent "default"
      // `RETURN_TRUSTED_TYPE` result with a foreign, possibly unsafe policy.
      // See GHSA-vxr8-fq34-vvx9.
      if (cfg.TRUSTED_TYPES_POLICY) {
        if (typeof cfg.TRUSTED_TYPES_POLICY.createHTML !== 'function') {
          throw typeErrorCreate('TRUSTED_TYPES_POLICY configuration option must provide a "createHTML" hook.');
        }
        if (typeof cfg.TRUSTED_TYPES_POLICY.createScriptURL !== 'function') {
          throw typeErrorCreate('TRUSTED_TYPES_POLICY configuration option must provide a "createScriptURL" hook.');
        }
        // A caller-supplied policy applies to this configuration only.
        const previousTrustedTypesPolicy = trustedTypesPolicy;
        trustedTypesPolicy = cfg.TRUSTED_TYPES_POLICY;
        // Sign local variables required by `sanitize`. If the supplied policy's
        // `createHTML` is circular (i.e. it calls `DOMPurify.sanitize`), this
        // throws via the re-entrancy guard. Restore the previous policy first so
        // the instance is not left in a poisoned state. See #1422.
        try {
          emptyHTML = _createTrustedHTML('');
        } catch (error) {
          trustedTypesPolicy = previousTrustedTypesPolicy;
          throw error;
        }
      } else if (cfg.TRUSTED_TYPES_POLICY === null) {
        // Explicit opt-out for this call: perform no Trusted Types signing and
        // create nothing (so a strict `trusted-types` CSP that disallows a
        // `dompurify` policy can still call `sanitize` from inside its own
        // policy — see #1422). Resetting to `undefined` rather than a sticky
        // `null` also drops any previously retained caller policy, so it cannot
        // resurface on a later call, while still allowing the next config-less
        // call to restore the internal default policy. See GHSA-vxr8-fq34-vvx9.
        trustedTypesPolicy = undefined;
        emptyHTML = '';
      } else {
        // No policy supplied: keep the currently active policy if one is set — a
        // previously supplied policy is intentionally sticky across config-less
        // calls — otherwise fall back to the instance's own internal policy,
        // created at most once. (A policy supplied for a *single* call still
        // lingers by design; what must not linger is a policy whose configuration
        // has been torn down via `clearConfig()`, which restores the default.)
        if (trustedTypesPolicy === undefined) {
          trustedTypesPolicy = _getDefaultTrustedTypesPolicy();
        }
        // Sign internal variables only when a policy is active. A falsy policy
        // (Trusted Types unsupported, creation failed, or an explicit opt-out)
        // leaves `emptyHTML` as a plain string, so we never call `.createHTML` on
        // a non-policy and throw. See #1422.
        if (trustedTypesPolicy && typeof emptyHTML === 'string') {
          emptyHTML = _createTrustedHTML('');
        }
      }
      // Prevent further manipulation of configuration.
      // Not available in IE8, Safari 5, etc.
      if (freeze) {
        freeze(cfg);
      }
      CONFIG = cfg;
    };
    /* Keep track of all possible SVG and MathML tags
     * so that we can perform the namespace checks
     * correctly. */
    const ALL_SVG_TAGS = addToSet({}, [...svg$1, ...svgFilters, ...svgDisallowed]);
    const ALL_MATHML_TAGS = addToSet({}, [...mathMl$1, ...mathMlDisallowed]);
    /**
     * Namespace rules for an element in the SVG namespace.
     *
     * @param tagName the element's lowercase tag name
     * @param parent the (possibly simulated) parent node
     * @param parentTagName the parent's lowercase tag name
     * @returns true if a spec-compliant parser could produce this element
     */
    const _checkSvgNamespace = function _checkSvgNamespace(tagName, parent, parentTagName) {
      // The only way to switch from HTML namespace to SVG
      // is via <svg>. If it happens via any other tag, then
      // it should be killed.
      if (parent.namespaceURI === HTML_NAMESPACE) {
        return tagName === 'svg';
      }
      // The only way to switch from MathML to SVG is via <svg>
      // if the parent is either <annotation-xml> or a MathML
      // text integration point.
      if (parent.namespaceURI === MATHML_NAMESPACE) {
        return tagName === 'svg' && (parentTagName === 'annotation-xml' || MATHML_TEXT_INTEGRATION_POINTS[parentTagName]);
      }
      // We only allow elements that are defined in SVG
      // spec. All others are disallowed in SVG namespace.
      return Boolean(ALL_SVG_TAGS[tagName]);
    };
    /**
     * Namespace rules for an element in the MathML namespace.
     *
     * @param tagName the element's lowercase tag name
     * @param parent the (possibly simulated) parent node
     * @param parentTagName the parent's lowercase tag name
     * @returns true if a spec-compliant parser could produce this element
     */
    const _checkMathMlNamespace = function _checkMathMlNamespace(tagName, parent, parentTagName) {
      // The only way to switch from HTML namespace to MathML
      // is via <math>. If it happens via any other tag, then
      // it should be killed.
      if (parent.namespaceURI === HTML_NAMESPACE) {
        return tagName === 'math';
      }
      // The only way to switch from SVG to MathML is via
      // <math> and HTML integration points
      if (parent.namespaceURI === SVG_NAMESPACE) {
        return tagName === 'math' && HTML_INTEGRATION_POINTS[parentTagName];
      }
      // We only allow elements that are defined in MathML
      // spec. All others are disallowed in MathML namespace.
      return Boolean(ALL_MATHML_TAGS[tagName]);
    };
    /**
     * Namespace rules for an element in the HTML namespace.
     *
     * @param tagName the element's lowercase tag name
     * @param parent the (possibly simulated) parent node
     * @param parentTagName the parent's lowercase tag name
     * @returns true if a spec-compliant parser could produce this element
     */
    const _checkHtmlNamespace = function _checkHtmlNamespace(tagName, parent, parentTagName) {
      // The only way to switch from SVG to HTML is via
      // HTML integration points, and from MathML to HTML
      // is via MathML text integration points
      if (parent.namespaceURI === SVG_NAMESPACE && !HTML_INTEGRATION_POINTS[parentTagName]) {
        return false;
      }
      if (parent.namespaceURI === MATHML_NAMESPACE && !MATHML_TEXT_INTEGRATION_POINTS[parentTagName]) {
        return false;
      }
      // We disallow tags that are specific for MathML
      // or SVG and should never appear in HTML namespace
      return !ALL_MATHML_TAGS[tagName] && (COMMON_SVG_AND_HTML_ELEMENTS[tagName] || !ALL_SVG_TAGS[tagName]);
    };
    /**
     * @param element a DOM element whose namespace is being checked
     * @returns Return false if the element has a
     *  namespace that a spec-compliant parser would never
     *  return. Return true otherwise.
     */
    const _checkValidNamespace = function _checkValidNamespace(element) {
      let parent = getParentNode(element);
      // In JSDOM, if we're inside shadow DOM, then parentNode
      // can be null. We just simulate parent in this case.
      if (!parent || !parent.tagName) {
        parent = {
          namespaceURI: NAMESPACE,
          tagName: 'template'
        };
      }
      const tagName = stringToLowerCase(element.tagName);
      const parentTagName = stringToLowerCase(parent.tagName);
      if (!ALLOWED_NAMESPACES[element.namespaceURI]) {
        return false;
      }
      if (element.namespaceURI === SVG_NAMESPACE) {
        return _checkSvgNamespace(tagName, parent, parentTagName);
      }
      if (element.namespaceURI === MATHML_NAMESPACE) {
        return _checkMathMlNamespace(tagName, parent, parentTagName);
      }
      if (element.namespaceURI === HTML_NAMESPACE) {
        return _checkHtmlNamespace(tagName, parent, parentTagName);
      }
      // For XHTML and XML documents that support custom namespaces
      if (PARSER_MEDIA_TYPE === 'application/xhtml+xml' && ALLOWED_NAMESPACES[element.namespaceURI]) {
        return true;
      }
      // The code should never reach this place (this means
      // that the element somehow got namespace that is not
      // HTML, SVG, MathML or allowed via ALLOWED_NAMESPACES).
      // Return false just in case.
      return false;
    };
    /**
     * _forceRemove
     *
     * @param node a DOM node
     */
    const _forceRemove = function _forceRemove(node) {
      arrayPush(DOMPurify.removed, {
        element: node
      });
      try {
        // eslint-disable-next-line unicorn/prefer-dom-node-remove
        getParentNode(node).removeChild(node);
      } catch (_) {
        /* The normal detach failed — this is reached for a parentless node
           (getParentNode() is null, so .removeChild throws). Element.prototype
           .remove() is itself a spec no-op on a parentless node, so a recorded
           "removal" would otherwise hand the caller back an intact,
           payload-bearing node (e.g. a detached IN_PLACE root the mXSS canary or
           the style-with-element-child rule decided to kill). Fail closed by
           throwing — exactly as a clobbered root does at the IN_PLACE entry —
           rather than trying to "neutralize" the node via its own methods.
           Neutralizing would mean calling getAttributeNames()/removeAttribute()
           on the node, both of which a <form> root can clobber via a named child
           (and _isClobbered does not even probe getAttributeNames), so the
           neutralize step could itself be silently defeated, leaving the payload
           intact. A throw touches only the cached, clobber-safe remove() and
           getParentNode(). Generalizes GHSA-r47g-fvhr-h676 (clobbered-form root)
           to every root-kill reason. REPORT-3.
                  This lives inside the catch, so it never fires for a normally-removed
           in-tree node: those have a parent, removeChild() succeeds, and the
           catch is not entered. Only a kept (parentless) root reaches here. */
        remove(node);
        if (!getParentNode(node)) {
          throw typeErrorCreate('a node selected for removal could not be detached from its tree ' + 'and cannot be safely returned; refusing to sanitize in place');
        }
      }
    };
    /**
     * _neutralizeRoot
     *
     * Fail-closed teardown of an in-place root after the sanitize walk aborts
     * (campaign-3 F2). An internal throw mid-walk — e.g. a page-registered
     * custom element's reaction detaches a node so `_forceRemove`'s deliberate
     * parentless guard throws, or any other re-entrant engine mutation — would
     * otherwise leave the caller's *live* tree half-sanitized, with everything
     * after the abort point still carrying its handlers. There is no safe way
     * to resume the walk (the tree mutated under us), so we strip the root bare:
     * remove every child and every attribute, then let the caller's catch see
     * the original error. Clobber-safe (cached `remove`/`childNodes`/`attributes`
     * getters; the root was already clobber-pre-flighted at the IN_PLACE entry).
     *
     * @param root the in-place root to empty
     */
    const _neutralizeRoot = function _neutralizeRoot(root) {
      /* Strip every disallowed attribute (on* handlers included) off the whole
         subtree BEFORE detaching anything. Detaching first would hand back
         handler-bearing originals (e.g. an already-loading `<img onerror>`)
         whose queued resource event still fires in page scope after we throw.
         Clobber-safe reads; a doomed clobbered node's own attributes are
         irrelevant while its non-clobbered descendants are reached and scrubbed. */
      _neutralizeSubtree(root);
      const childNodes = getChildNodes(root);
      if (childNodes) {
        const snapshot = [];
        arrayForEach(childNodes, child => {
          arrayPush(snapshot, child);
        });
        arrayForEach(snapshot, child => {
          try {
            remove(child);
          } catch (_) {
            /* Best-effort teardown; a still-attached child is handled below */
          }
        });
      }
      const attributes = getAttributes(root);
      if (attributes) {
        for (let i = attributes.length - 1; i >= 0; --i) {
          const attribute = attributes[i];
          const name = attribute && attribute.name;
          if (typeof name === 'string') {
            try {
              root.removeAttribute(name);
            } catch (_) {
              /* Clobbered removeAttribute — ignore (fail-closed best effort) */
            }
          }
        }
      }
    };
    /**
     * _removeAttribute
     *
     * @param name an Attribute name
     * @param element a DOM node
     */
    const _removeAttribute = function _removeAttribute(name, element) {
      try {
        arrayPush(DOMPurify.removed, {
          attribute: element.getAttributeNode(name),
          from: element
        });
      } catch (_) {
        arrayPush(DOMPurify.removed, {
          attribute: null,
          from: element
        });
      }
      element.removeAttribute(name);
      // We void attribute values for unremovable "is" attributes
      if (name === 'is') {
        if (RETURN_DOM || RETURN_DOM_FRAGMENT) {
          try {
            _forceRemove(element);
          } catch (_) {}
        } else {
          try {
            element.setAttribute(name, '');
          } catch (_) {}
        }
      }
    };
    /**
     * _stripDisallowedAttributes
     *
     * Removes every attribute the active configuration does not allow from a
     * single element, using the same allowlist as the main attribute pass (so
     * `on*` handlers go, but no `/^on/` blocklist is introduced). Used only to
     * neutralise nodes that are being discarded from an in-place tree.
     *
     * @param element the element to strip
     */
    const _stripDisallowedAttributes = function _stripDisallowedAttributes(element) {
      const attributes = getAttributes(element);
      if (!attributes) {
        return;
      }
      for (let i = attributes.length - 1; i >= 0; --i) {
        const attribute = attributes[i];
        const name = attribute && attribute.name;
        if (typeof name !== 'string' || ALLOWED_ATTR[transformCaseFunc(name)]) {
          continue;
        }
        try {
          element.removeAttribute(name);
        } catch (_) {
          /* Clobbered removeAttribute on a doomed node — ignore */
        }
      }
    };
    /**
     * _neutralizeSubtree
     *
     * Completes the audit-5 F1 fix across every removal path. The KEEP_CONTENT
     * move-hoist neutralises only disallowed-tag removals; clobber, mXSS-canary,
     * namespace, comment, processing-instruction and KEEP_CONTENT:false removals
     * all drop their subtree wholesale via `_forceRemove`. On the IN_PLACE path
     * those dropped nodes are detached from the caller's LIVE tree but a
     * handler-bearing original among them (an `<img onerror>`/`<video>` that was
     * loading) keeps its queued resource event, which fires in page scope after
     * sanitize returns. This walks a removed subtree and strips every attribute
     * the active configuration does not allow — so `on*` handlers are cancelled
     * through the SAME allowlist that governs kept nodes, not a separate `/^on/`
     * blocklist. Run synchronously before sanitize returns, i.e. before any
     * queued event can fire. Hook-free by design: these nodes leave the output,
     * so firing attribute hooks for them would be surprising. Clobber-safe reads;
     * a doomed clobbered node may shadow `removeAttribute` (its own attributes are
     * irrelevant — it is discarded — while its non-clobbered descendants, e.g.
     * the `<img>`, are reached and scrubbed).
     *
     * @param root the root of a removed subtree to neutralise
     */
    const _neutralizeSubtree = function _neutralizeSubtree(root) {
      const stack = [root];
      while (stack.length > 0) {
        const node = stack.pop();
        const nodeType = getNodeType ? getNodeType(node) : node.nodeType;
        if (nodeType === NODE_TYPE.element) {
          _stripDisallowedAttributes(node);
        }
        const childNodes = getChildNodes(node);
        if (childNodes) {
          for (let i = childNodes.length - 1; i >= 0; --i) {
            stack.push(childNodes[i]);
          }
        }
      }
    };
    /**
     * _neutralizePatchLinkage
     *
     * IN_PLACE entry pre-pass (declarative-partial-updates / streaming
     * hardening, https://github.com/WICG/declarative-partial-updates).
     *
     * The main walk strips patch linkage (`for`/`patchsrc`) and removes range
     * markers (PIs / markup comments) node-by-node, in document order, AS it
     * reaches each node. On a live in-place root that leaves a window: from the
     * moment the root is connected until the walk arrives at a given node, that
     * node's linkage is live. A patch applied on connection/stream can fire as
     * a microtask during the walk and inject or teleport an unsanitized DOM
     * range into a region the iterator has already passed and will not revisit,
     * so the post-return "tree is sanitized" contract is violated. Sweep the
     * whole tree once up front and sever every linkage before the walk begins,
     * closing that window.
     *
     * This CANNOT undo a patch that already fired before sanitize ran — that is
     * the irreducible "do not IN_PLACE a live-connected attacker tree" caveat —
     * but it closes everything from sanitize-start onward. Gated on SAFE_FOR_XML
     * to group with the rest of the declarative-partial-updates handling and
     * stay overridable, consistent with the codebase.
     *
     * Clobber-safe traversal (cached childNodes getter); per-node try/catch so a
     * clobbered root cannot defeat the sweep of its non-clobbered descendants.
     *
     * NOTE (pending real-Chrome confirmation, see test/declarative-patch-probe
     * .html Q1): this mirrors the existing policy of keeping `for` on
     * <label>/<output>. If the shipping feature can drive a patch through a
     * surviving `for`-on-label/output + `id` pair, this pre-pass and the
     * attribute check at _isBasicCustomElement's caller must additionally drop
     * that pair on the IN_PLACE path. Left as-is until the taxonomy is verified.
     *
     * @param root the in-place root to sweep
     */
    const _neutralizePatchLinkage = function _neutralizePatchLinkage(root) {
      if (!SAFE_FOR_XML) {
        return;
      }
      const stack = [root];
      while (stack.length > 0) {
        const node = stack.pop();
        const nodeType = getNodeType ? getNodeType(node) : node.nodeType;
        /* Remove range markers (the target side of a patch linkage): every
           processing instruction, and any markup-bearing comment. */
        if (nodeType === NODE_TYPE.processingInstruction || nodeType === NODE_TYPE.comment && regExpTest(COMMENT_MARKUP_PROBE, node.data)) {
          try {
            remove(node);
          } catch (_) {
            /* Best-effort */
          }
          continue;
        }
        /* Strip patch-source attributes (the source side) off elements. */
        if (nodeType === NODE_TYPE.element) {
          const element = node;
          const lcTag = transformCaseFunc(getNodeName ? getNodeName(node) : node.nodeName);
          try {
            if (element.hasAttribute && element.hasAttribute('patchsrc')) {
              element.removeAttribute('patchsrc');
            }
            if (element.hasAttribute && element.hasAttribute('for') && lcTag !== 'label' && lcTag !== 'output') {
              element.removeAttribute('for');
            }
          } catch (_) {
            /* Clobbered removeAttribute/hasAttribute on a doomed node — ignore */
          }
        }
        const childNodes = getChildNodes(node);
        if (childNodes) {
          for (let i = childNodes.length - 1; i >= 0; --i) {
            stack.push(childNodes[i]);
          }
        }
      }
    };
    /**
     * _initDocument
     *
     * @param dirty - a string of dirty markup
     * @return a DOM, filled with the dirty markup
     */
    const _initDocument = function _initDocument(dirty) {
      /* Create a HTML document */
      let doc = null;
      let leadingWhitespace = null;
      if (FORCE_BODY) {
        dirty = '<remove></remove>' + dirty;
      } else {
        /* If FORCE_BODY isn't used, leading whitespace needs to be preserved manually */
        const matches = stringMatch(dirty, /^[\r\n\t ]+/);
        leadingWhitespace = matches && matches[0];
      }
      if (PARSER_MEDIA_TYPE === 'application/xhtml+xml' && NAMESPACE === HTML_NAMESPACE) {
        // Root of XHTML doc must contain xmlns declaration (see https://www.w3.org/TR/xhtml1/normative.html#strict)
        dirty = '<html xmlns="http://www.w3.org/1999/xhtml"><head></head><body>' + dirty + '</body></html>';
      }
      const dirtyPayload = trustedTypesPolicy ? _createTrustedHTML(dirty) : dirty;
      /*
       * Use the DOMParser API by default, fallback later if needs be
       * DOMParser not work for svg when has multiple root element.
       */
      if (NAMESPACE === HTML_NAMESPACE) {
        try {
          doc = new DOMParser().parseFromString(dirtyPayload, PARSER_MEDIA_TYPE);
        } catch (_) {}
      }
      /* Use createHTMLDocument in case DOMParser is not available */
      if (!doc || !doc.documentElement) {
        doc = implementation.createDocument(NAMESPACE, 'template', null);
        try {
          doc.documentElement.innerHTML = IS_EMPTY_INPUT ? emptyHTML : dirtyPayload;
        } catch (_) {
          // Syntax error if dirtyPayload is invalid xml
        }
      }
      const body = doc.body || doc.documentElement;
      if (dirty && leadingWhitespace) {
        body.insertBefore(document.createTextNode(leadingWhitespace), body.childNodes[0] || null);
      }
      /* Work on whole document or just its body */
      if (NAMESPACE === HTML_NAMESPACE) {
        return getElementsByTagName.call(doc, WHOLE_DOCUMENT ? 'html' : 'body')[0];
      }
      return WHOLE_DOCUMENT ? doc.documentElement : body;
    };
    /**
     * Creates a NodeIterator object that you can use to traverse filtered lists of nodes or elements in a document.
     *
     * @param root The root element or node to start traversing on.
     * @return The created NodeIterator
     */
    const _createNodeIterator = function _createNodeIterator(root) {
      return createNodeIterator.call(root.ownerDocument || root, root,
      // eslint-disable-next-line no-bitwise
      NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_COMMENT | NodeFilter.SHOW_TEXT | NodeFilter.SHOW_PROCESSING_INSTRUCTION | NodeFilter.SHOW_CDATA_SECTION, null);
    };
    /**
     * Replace template expression syntax (mustache, ERB, template
     * literal) with a space; shared by all SAFE_FOR_TEMPLATES scrub
     * sites. Order matters: mustache, then ERB, then template literal.
     *
     * @param value the string to scrub
     * @returns the scrubbed string
     */
    const _stripTemplateExpressions = function _stripTemplateExpressions(value) {
      value = stringReplace(value, MUSTACHE_EXPR$1, ' ');
      value = stringReplace(value, ERB_EXPR$1, ' ');
      value = stringReplace(value, TMPLIT_EXPR$1, ' ');
      return value;
    };
    /**
     * Strip template-engine expressions ({{...}}, ${...}, <%...%>) from the
     * character data of an element subtree. Used as the final safety net for
     * SAFE_FOR_TEMPLATES on every DOM-returning code path so that expressions
     * which only form after text-node normalization (e.g. fragments split across
     * stripped elements) cannot survive into a template-evaluating framework.
     *
     * Walks text/comment/CDATA/processing-instruction nodes and mutates `.data`
     * in place rather than round-tripping through innerHTML. This preserves
     * descendant node references (important for IN_PLACE callers), avoids a
     * serialize/reparse cycle, and reads literal character data — which means
     * `<%...%>` in text content matches the ERB regex against its real bytes
     * instead of the HTML-entity-escaped form innerHTML would produce.
     *
     * Attribute values are not visited here; SAFE_FOR_TEMPLATES handling for
     * attributes is performed during the per-node `_sanitizeAttributes` pass.
     *
     * @param node The root element whose character data should be scrubbed.
     */
    const _scrubTemplateExpressions2 = function _scrubTemplateExpressions(node) {
      var _node$querySelectorAl;
      node.normalize();
      const walker = createNodeIterator.call(node.ownerDocument || node, node,
      // eslint-disable-next-line no-bitwise
      NodeFilter.SHOW_TEXT | NodeFilter.SHOW_COMMENT | NodeFilter.SHOW_CDATA_SECTION | NodeFilter.SHOW_PROCESSING_INSTRUCTION, null);
      let currentNode = walker.nextNode();
      while (currentNode) {
        currentNode.data = _stripTemplateExpressions(currentNode.data);
        currentNode = walker.nextNode();
      }
      // NodeIterator does not descend into <template>.content per the DOM spec,
      // so we must explicitly recurse into each template's content fragment,
      // mirroring the approach used by _sanitizeShadowDOM.
      const templates = (_node$querySelectorAl = node.querySelectorAll) === null || _node$querySelectorAl === void 0 ? void 0 : _node$querySelectorAl.call(node, 'template');
      if (templates) {
        arrayForEach(templates, tmpl => {
          if (_isDocumentFragment(tmpl.content)) {
            _scrubTemplateExpressions2(tmpl.content);
          }
        });
      }
    };
    /**
     * _isClobbered
     *
     * Detect DOM-clobbering on HTMLFormElement nodes. Form is the only HTML
     * interface with [LegacyOverrideBuiltIns]; a descendant element with a
     * `name` attribute matching a prototype property shadows that property
     * on direct reads. We use this check at the IN_PLACE entry-point and
     * during attribute sanitization to refuse clobbered forms.
     *
     * @param element element to check for clobbering attacks
     * @return true if clobbered, false if safe
     */
    const _isClobbered = function _isClobbered(element) {
      // Realm-independent tag-name probe. If we can't determine the tag
      // name at all, we can't reason about clobbering — return false
      // (the caller's other defences still apply).
      const realTagName = getNodeName ? getNodeName(element) : null;
      if (typeof realTagName !== 'string') {
        return false;
      }
      if (transformCaseFunc(realTagName) !== 'form') {
        return false;
      }
      return typeof element.nodeName !== 'string' || typeof element.textContent !== 'string' || typeof element.removeChild !== 'function' ||
      // Realm-safe NamedNodeMap detection: equality against the cached
      // prototype getter. Clobbered .attributes (e.g. <input name="attributes">)
      // makes the direct read diverge from the cached read; a clean form
      // (same-realm OR foreign-realm) has both reads pointing at the same
      // canonical NamedNodeMap.
      element.attributes !== getAttributes(element) || typeof element.removeAttribute !== 'function' || typeof element.setAttribute !== 'function' || typeof element.namespaceURI !== 'string' || typeof element.insertBefore !== 'function' || typeof element.hasChildNodes !== 'function' ||
      // NodeType clobbering probe. Cached Node.prototype.nodeType getter
      // returns the integer 1 for any Element regardless of realm; direct
      // read on a clobbered form (e.g. <input name="nodeType">) returns
      // the named child element. Cheap addition — nodeType is read from
      // an internal slot, no serialization cost — and removes a residual
      // clobbering surface used by several mXSS / PI / comment branches
      // in _sanitizeElements that compare currentNode.nodeType directly.
      element.nodeType !== getNodeType(element) ||
      // HTMLFormElement has [LegacyOverrideBuiltIns]: a descendant named
      // "childNodes" shadows the prototype getter. Direct reads of
      // form.childNodes from a clobbered form return the named child
      // instead of the real NodeList, so any walk that reads it directly
      // skips the form's real children. Compare the direct read to the
      // cached Node.prototype getter — when the form's named-property
      // getter intercepts the read, the two values differ and we flag
      // the form. This catches every clobbering child type (input,
      // select, etc.) regardless of whether the named child happens to
      // carry a numeric .length, which a typeof-based probe would miss
      // (e.g. HTMLSelectElement.length is a defined unsigned-long).
      element.childNodes !== getChildNodes(element);
    };
    /**
     * Checks whether the given value is a DocumentFragment from any realm.
     *
     * The realm-independent replacement reads `nodeType` through the cached
     * Node.prototype getter and compares to the DOCUMENT_FRAGMENT_NODE
     * constant (11). nodeType is a numeric value resolved from the node's
     * internal slot, identical across realms for the same kind of node.
     *
     * @param value object to check
     * @return true if value is a DocumentFragment-shaped node from any realm
     */
    const _isDocumentFragment = function _isDocumentFragment(value) {
      if (!getNodeType || typeof value !== 'object' || value === null) {
        return false;
      }
      try {
        return getNodeType(value) === NODE_TYPE.documentFragment;
      } catch (_) {
        return false;
      }
    };
    /**
     * Checks whether the given object is a DOM node, including nodes that
     * originate from a different window/realm (e.g. an iframe's
     * contentDocument). The previous `value instanceof Node` check was
     * realm-bound: nodes from a different window failed it, causing
     * sanitize() to silently stringify them and reset IN_PLACE to false,
     * returning the original node unsanitized. See GHSA-4w3q-35jp-p934.
     *
     * @param value object to check whether it's a DOM node
     * @return true if value is a DOM node from any realm
     */
    const _isNode = function _isNode(value) {
      if (!getNodeType || typeof value !== 'object' || value === null) {
        return false;
      }
      try {
        return typeof getNodeType(value) === 'number';
      } catch (_) {
        return false;
      }
    };
    function _executeHooks(hooks, currentNode, data) {
      if (hooks.length === 0) {
        return;
      }
      arrayForEach(hooks, hook => {
        hook.call(DOMPurify, currentNode, data, CONFIG);
      });
    }
    /**
     * Structural-threat checks that condemn a node regardless of the
     * allowlists: mXSS via namespace confusion, risky CSS construction,
     * processing instructions, markup-bearing comments. Pure predicate;
     * the caller removes. Check order is load-bearing.
     *
     * @param currentNode the node to inspect
     * @param tagName the node's transformCaseFunc'd tag name
     * @return true if the node must be removed
     */
    const _isUnsafeNode = function _isUnsafeNode(currentNode, tagName) {
      /* Detect mXSS attempts abusing namespace confusion */
      if (SAFE_FOR_XML && currentNode.hasChildNodes() && !_isNode(currentNode.firstElementChild) && regExpTest(ELEMENT_MARKUP_PROBE, currentNode.textContent) && regExpTest(ELEMENT_MARKUP_PROBE, currentNode.innerHTML)) {
        return true;
      }
      /* Remove risky CSS construction leading to mXSS */
      if (SAFE_FOR_XML && currentNode.namespaceURI === HTML_NAMESPACE && tagName === 'style' && _isNode(currentNode.firstElementChild)) {
        return true;
      }
      /* Remove any occurrence of processing instructions */
      if (currentNode.nodeType === NODE_TYPE.processingInstruction) {
        return true;
      }
      /* Remove any kind of possibly harmful comments */
      if (SAFE_FOR_XML && currentNode.nodeType === NODE_TYPE.comment && regExpTest(COMMENT_MARKUP_PROBE, currentNode.data)) {
        return true;
      }
      return false;
    };
    /**
     * Handle a node whose tag is forbidden or not allowlisted: keep
     * allowed custom elements (false return exits _sanitizeElements
     * early - the namespace and fallback-tag removal checks are
     * intentionally skipped for kept custom elements), else hoist
     * content per KEEP_CONTENT and remove.
     *
     * A kept custom element is the ONLY case in which this function
     * returns false, so the caller uses that return value to run the
     * afterSanitizeElements hook on the kept element and keep the
     * element-hook lifecycle consistent with normal allowlisted
     * elements (GHSA-c2j3-45gr-mqc4).
     *
     * @param currentNode the disallowed node
     * @param tagName the node's transformCaseFunc'd tag name
     * @return true if the node was removed, false if kept
     */
    const _sanitizeDisallowedNode = function _sanitizeDisallowedNode(currentNode, tagName) {
      /* Check if we have a custom element to handle */
      if (!FORBID_TAGS[tagName] && _isBasicCustomElement(tagName)) {
        if (CUSTOM_ELEMENT_HANDLING.tagNameCheck instanceof RegExp && regExpTest(CUSTOM_ELEMENT_HANDLING.tagNameCheck, tagName)) {
          return false;
        }
        if (CUSTOM_ELEMENT_HANDLING.tagNameCheck instanceof Function && CUSTOM_ELEMENT_HANDLING.tagNameCheck(tagName)) {
          return false;
        }
      }
      /* Keep content except for bad-listed elements.
           Use the cached prototype getters exclusively — the previous code
           had `|| currentNode.parentNode` / `|| currentNode.childNodes`
           fallbacks, but the cached getters always return the canonical
           value (or null for a real parent-less node), so the fallback
           path was dead in safe cases and a clobbering surface in unsafe
           ones. Falsy cached results stay falsy; the `if (childNodes &&
           parentNode)` check already gates correctly. */
      if (KEEP_CONTENT && !FORBID_CONTENTS[tagName]) {
        const parentNode = getParentNode(currentNode);
        const childNodes = getChildNodes(currentNode);
        if (childNodes && parentNode) {
          const childCount = childNodes.length;
          /* In-place: hoist the *original* children so the iterator visits
               and sanitises them through the same allowlist pass as every other
               node. The caller built the tree in the live document, so the
               originals carry already-queued resource events (`<img onerror>`,
               `<video>`/`<audio>` error, lazy/`onload`, …); cloning would leave
               those originals detached but still armed, firing in page scope
               while the returned tree looked clean. Moving is safe in-place: the
               root is pre-validated as an allowed tag and so is never the node
               being removed, which keeps `parentNode` inside the iterator root
               and the relocated child inside the serialised tree.
                        Otherwise (string / DOM-copy paths): clone. The iterator is rooted
               at — and the result serialised from — `body`, so a restrictive
               ALLOWED_TAGS that removes `body` itself must leave its content in
               place, which only cloning does; and those paths parse into an
               inert document, so their discarded originals never had a queued
               event to neutralise.
                        `childNodes` is live; a tail-to-head walk keeps `childNodes[i]`
               valid whether we move (drops the trailing entry) or clone (leaves
               the list intact). */
          for (let i = childCount - 1; i >= 0; --i) {
            const hoisted = IN_PLACE ? childNodes[i] : cloneNode(childNodes[i], true);
            parentNode.insertBefore(hoisted, getNextSibling(currentNode));
          }
        }
      }
      _forceRemove(currentNode);
      return true;
    };
    /**
     * _sanitizeElements
     *
     * @protect nodeName
     * @protect textContent
     * @protect removeChild
     * @param currentNode to check for permission to exist
     * @return true if node was killed, false if left alive
     */
    // eslint-disable-next-line complexity
    const _sanitizeElements = function _sanitizeElements(currentNode, root) {
      /* Execute a hook if present */
      _executeHooks(hooks.beforeSanitizeElements, currentNode, null);
      /* A hook may have detached the node — treat it as removed (see the
         detached-node comment after the uponSanitizeElement hook below). */
      if (currentNode !== root && getParentNode(currentNode) === null) {
        return true;
      }
      /* Check if element is clobbered or can clobber */
      if (_isClobbered(currentNode)) {
        _forceRemove(currentNode);
        return true;
      }
      /* Now let's check the element's type and name */
      const tagName = transformCaseFunc(getNodeName ? getNodeName(currentNode) : currentNode.nodeName);
      /* Execute a hook if present */
      _executeHooks(hooks.uponSanitizeElement, currentNode, {
        tagName,
        allowedTags: ALLOWED_TAGS
      });
      /* A hook may have detached the node from the tree — a long-standing
         user pattern (issue #469; draw.io-style foreignObject filtering).
         Per the cached, unclobberable parentNode getter the node is
         genuinely out of the tree, so it can reach neither the serialized
         output nor an IN_PLACE live tree; treat it as removed and stop
         processing it. Without this guard, the unsafe-node / namespace
         checks below would call _forceRemove on a parentless node and hit
         the REPORT-3 fail-closed throw — which exists for nodes DOMPurify
         wants gone but *cannot* detach (clobbered / parentless roots), the
         opposite of a node that is already safely gone. The walk root is
         exempt: a detached IN_PLACE root is legitimate input and must still
         be fully sanitized, and a kill-decision on it must keep hitting the
         REPORT-3 throw. Nodes detached by hooks are the hook's
         responsibility: they are not recorded in DOMPurify.removed and are
         not neutralized by the post-walk IN_PLACE pass. */
      if (currentNode !== root && getParentNode(currentNode) === null) {
        return true;
      }
      /* Remove mXSS vectors, processing instructions and risky comments */
      if (_isUnsafeNode(currentNode, tagName)) {
        _forceRemove(currentNode);
        return true;
      }
      /* Remove element if anything forbids its presence */
      if (FORBID_TAGS[tagName] || !(EXTRA_ELEMENT_HANDLING.tagCheck instanceof Function && EXTRA_ELEMENT_HANDLING.tagCheck(tagName)) && !ALLOWED_TAGS[tagName]) {
        const removed = _sanitizeDisallowedNode(currentNode, tagName);
        /* A false return means the node is a custom element kept via
           CUSTOM_ELEMENT_HANDLING - the only keep path through
           _sanitizeDisallowedNode. Run afterSanitizeElements on it so the
           element-hook lifecycle matches normal allowlisted elements: a
           security policy applied in this hook (e.g. stripping an attribute
           from every surviving element) must not silently skip kept custom
           elements (GHSA-c2j3-45gr-mqc4). This mirrors the normal-element
           tail below - the hook runs, then the walker's subsequent
           _sanitizeAttributes pass sanitizes the element's attributes. The
           deliberately skipped namespace and fallback-tag removal checks stay
           skipped; they are removal decisions, not the hook contract. */
        if (removed === false) {
          _executeHooks(hooks.afterSanitizeElements, currentNode, null);
        }
        return removed;
      }
      /* Check whether element has a valid namespace.
         Realm-safe check (GHSA-hpcv-96wg-7vj8): use the cached Node.prototype
         nodeType getter rather than `instanceof Element`, which is realm-
         bound and short-circuits to false for any node minted in a different
         realm — letting a foreign-realm element with a forbidden namespace
         slip past the namespace check entirely. */
      const nt = getNodeType ? getNodeType(currentNode) : currentNode.nodeType;
      if (nt === NODE_TYPE.element && !_checkValidNamespace(currentNode)) {
        _forceRemove(currentNode);
        return true;
      }
      /* Make sure that older browsers don't get fallback-tag mXSS */
      if ((tagName === 'noscript' || tagName === 'noembed' || tagName === 'noframes') && regExpTest(FALLBACK_TAG_CLOSE, currentNode.innerHTML)) {
        _forceRemove(currentNode);
        return true;
      }
      /* Sanitize element content to be template-safe */
      if (SAFE_FOR_TEMPLATES && currentNode.nodeType === NODE_TYPE.text) {
        /* Get the element's text content */
        const content = _stripTemplateExpressions(currentNode.textContent);
        if (currentNode.textContent !== content) {
          arrayPush(DOMPurify.removed, {
            element: currentNode.cloneNode()
          });
          currentNode.textContent = content;
        }
      }
      /* Execute a hook if present */
      _executeHooks(hooks.afterSanitizeElements, currentNode, null);
      return false;
    };
    /**
     * _isValidAttribute
     *
     * @param lcTag Lowercase tag name of containing element.
     * @param lcName Lowercase attribute name.
     * @param value Attribute value.
     * @return Returns true if `value` is valid, otherwise false.
     */
    // eslint-disable-next-line complexity
    const _isValidAttribute = function _isValidAttribute(lcTag, lcName, value) {
      /* FORBID_ATTR must always win, even if ADD_ATTR predicate would allow it */
      if (FORBID_ATTR[lcName]) {
        return false;
      }
      /* Reject declarative-partial-updates patch-linkage attributes
         (https://github.com/WICG/declarative-partial-updates).
              Empirical note (Chrome 150, verified — see
         test/declarative-patch-probe-v3.html): expansion is NOT applied after
         sanitization. For the string path it fires during sanitize()'s own
         parse, so the walk sees and sanitizes the fully materialized expanded
         tree — teleports into MathML/SVG integration points included; a
         weaponized `<template for>`->`<img onerror>` comes back with the handler
         stripped. For the IN_PLACE path it fires on connection, before the walk.
         Either way DOMPurify is NOT blind to the patch.
              This removal is therefore defense-in-depth rather than the sole barrier:
         it prevents live linkage from surviving into the OUTPUT and re-expanding
         in the caller's context, and keeps behaviour deterministic if a future
         engine defers expansion. `for` is legitimate only on <label>/<output>;
         anywhere else (notably <template for>) it links the element to a patch
         target and teleports or removes an arbitrary DOM range by id/marker name.
         `patchsrc` fetches remote markup and is treated as a script-loading
         mechanism (CSP). Gated on SAFE_FOR_XML so the removal groups with the
         other structural-threat checks and stays overridable, consistent with
         the rest of the codebase. PI range markers are already removed by
         _isUnsafeNode. */
      if (SAFE_FOR_XML && lcName === 'patchsrc') {
        return false;
      }
      if (SAFE_FOR_XML && lcName === 'for' && lcTag !== 'label' && lcTag !== 'output') {
        return false;
      }
      /* Make sure attribute cannot clobber */
      if (SANITIZE_DOM && (lcName === 'id' || lcName === 'name') && (value in document || value in formElement)) {
        return false;
      }
      const nameIsPermitted = ALLOWED_ATTR[lcName] || EXTRA_ELEMENT_HANDLING.attributeCheck instanceof Function && EXTRA_ELEMENT_HANDLING.attributeCheck(lcName, lcTag);
      /* Allow valid data-* attributes: At least one character after "-"
          (https://html.spec.whatwg.org/multipage/dom.html#embedding-custom-non-visible-data-with-the-data-*-attributes)
          XML-compatible (https://html.spec.whatwg.org/multipage/infrastructure.html#xml-compatible and http://www.w3.org/TR/xml/#d0e804)
          We don't need to check the value; it's always URI safe. */
      if (ALLOW_DATA_ATTR && regExpTest(DATA_ATTR$1, lcName)) ; else if (ALLOW_ARIA_ATTR && regExpTest(ARIA_ATTR$1, lcName)) ; else if (!nameIsPermitted) {
        if (
        // First condition does a very basic check if a) it's basically a valid custom element tagname AND
        // b) if the tagName passes whatever the user has configured for CUSTOM_ELEMENT_HANDLING.tagNameCheck
        // and c) if the attribute name passes whatever the user has configured for CUSTOM_ELEMENT_HANDLING.attributeNameCheck
        _isBasicCustomElement(lcTag) && (CUSTOM_ELEMENT_HANDLING.tagNameCheck instanceof RegExp && regExpTest(CUSTOM_ELEMENT_HANDLING.tagNameCheck, lcTag) || CUSTOM_ELEMENT_HANDLING.tagNameCheck instanceof Function && CUSTOM_ELEMENT_HANDLING.tagNameCheck(lcTag)) && (CUSTOM_ELEMENT_HANDLING.attributeNameCheck instanceof RegExp && regExpTest(CUSTOM_ELEMENT_HANDLING.attributeNameCheck, lcName) || CUSTOM_ELEMENT_HANDLING.attributeNameCheck instanceof Function && CUSTOM_ELEMENT_HANDLING.attributeNameCheck(lcName, lcTag)) ||
        // Alternative, second condition checks if it's an `is`-attribute, AND
        // the value passes whatever the user has configured for CUSTOM_ELEMENT_HANDLING.tagNameCheck
        lcName === 'is' && CUSTOM_ELEMENT_HANDLING.allowCustomizedBuiltInElements && (CUSTOM_ELEMENT_HANDLING.tagNameCheck instanceof RegExp && regExpTest(CUSTOM_ELEMENT_HANDLING.tagNameCheck, value) || CUSTOM_ELEMENT_HANDLING.tagNameCheck instanceof Function && CUSTOM_ELEMENT_HANDLING.tagNameCheck(value))) ; else {
          return false;
        }
        /* Check value is safe. First, is attr inert? If so, is safe */
      } else if (URI_SAFE_ATTRIBUTES[lcName]) ; else if (regExpTest(IS_ALLOWED_URI$1, stringReplace(value, ATTR_WHITESPACE$1, ''))) ; else if ((lcName === 'src' || lcName === 'xlink:href' || lcName === 'href') && lcTag !== 'script' && stringIndexOf(value, 'data:') === 0 && DATA_URI_TAGS[lcTag]) ; else if (ALLOW_UNKNOWN_PROTOCOLS && !regExpTest(IS_SCRIPT_OR_DATA$1, stringReplace(value, ATTR_WHITESPACE$1, ''))) ; else if (value) {
        return false;
      } else ;
      return true;
    };
    /* Names the HTML spec reserves from valid-custom-element-name; these must
     * never be treated as basic custom elements even when a permissive
     * CUSTOM_ELEMENT_HANDLING.tagNameCheck is configured. */
    const RESERVED_CUSTOM_ELEMENT_NAMES = addToSet({}, ['annotation-xml', 'color-profile', 'font-face', 'font-face-format', 'font-face-name', 'font-face-src', 'font-face-uri', 'missing-glyph']);
    /**
     * _isBasicCustomElement
     * checks if at least one dash is included in tagName, and it's not the first char
     * for more sophisticated checking see https://github.com/sindresorhus/validate-element-name
     *
     * @param tagName name of the tag of the node to sanitize
     * @returns Returns true if the tag name meets the basic criteria for a custom element, otherwise false.
     */
    const _isBasicCustomElement = function _isBasicCustomElement(tagName) {
      return !RESERVED_CUSTOM_ELEMENT_NAMES[stringToLowerCase(tagName)] && regExpTest(CUSTOM_ELEMENT$1, tagName);
    };
    /**
     * Wrap an attribute value in the matching Trusted Types object when
     * the active policy requires it. Namespaced attributes pass through
     * unchanged (no TT support yet, see
     * https://bugs.chromium.org/p/chromium/issues/detail?id=1305293).
     *
     * @param lcTag lowercase tag name of the containing element
     * @param lcName lowercase attribute name
     * @param namespaceURI the attribute's namespace, if any
     * @param value the attribute value to wrap
     * @return the value, wrapped when Trusted Types demand it
     */
    const _applyTrustedTypesToAttribute = function _applyTrustedTypesToAttribute(lcTag, lcName, namespaceURI, value) {
      if (trustedTypesPolicy && typeof trustedTypes === 'object' && typeof trustedTypes.getAttributeType === 'function' && !namespaceURI) {
        switch (trustedTypes.getAttributeType(lcTag, lcName)) {
          case 'TrustedHTML':
            {
              return _createTrustedHTML(value);
            }
          case 'TrustedScriptURL':
            {
              return _createTrustedScriptURL(value);
            }
        }
      }
      return value;
    };
    /**
     * Write a modified attribute value back onto the element. On
     * success, re-probe for clobbering introduced by the new value and
     * remove the element when found; otherwise pop the removal entry
     * recorded by the earlier _removeAttribute (long-standing pairing
     * with the SANITIZE_NAMED_PROPS path - do not "fix" casually). On
     * failure, remove the attribute instead.
     *
     * @param currentNode the element carrying the attribute
     * @param name the attribute name as present on the element
     * @param namespaceURI the attribute's namespace, if any
     * @param value the new attribute value
     */
    const _setAttributeValue = function _setAttributeValue(currentNode, name, namespaceURI, value) {
      try {
        if (namespaceURI) {
          currentNode.setAttributeNS(namespaceURI, name, value);
        } else {
          /* Fallback to setAttribute() for browser-unrecognized namespaces e.g. "x-schema". */
          currentNode.setAttribute(name, value);
        }
        if (_isClobbered(currentNode)) {
          _forceRemove(currentNode);
        } else {
          arrayPop(DOMPurify.removed);
        }
      } catch (_) {
        _removeAttribute(name, currentNode);
      }
    };
    /**
     * _sanitizeAttributes
     *
     * @protect attributes
     * @protect nodeName
     * @protect removeAttribute
     * @protect setAttribute
     *
     * @param currentNode to sanitize
     */
    const _sanitizeAttributes = function _sanitizeAttributes(currentNode) {
      /* Execute a hook if present */
      _executeHooks(hooks.beforeSanitizeAttributes, currentNode, null);
      const attributes = currentNode.attributes;
      /* Check if we have attributes; if not we might have a text node */
      if (!attributes || _isClobbered(currentNode)) {
        return;
      }
      const hookEvent = {
        attrName: '',
        attrValue: '',
        keepAttr: true,
        allowedAttributes: ALLOWED_ATTR,
        forceKeepAttr: undefined
      };
      let l = attributes.length;
      const lcTag = transformCaseFunc(currentNode.nodeName);
      /* Go backwards over all attributes; safely remove bad ones */
      while (l--) {
        const attr = attributes[l];
        const name = attr.name,
          namespaceURI = attr.namespaceURI,
          attrValue = attr.value;
        const lcName = transformCaseFunc(name);
        const initValue = attrValue;
        let value = name === 'value' ? initValue : stringTrim(initValue);
        /* Execute a hook if present */
        hookEvent.attrName = lcName;
        hookEvent.attrValue = value;
        hookEvent.keepAttr = true;
        hookEvent.forceKeepAttr = undefined; // Allows developers to see this is a property they can set
        _executeHooks(hooks.uponSanitizeAttribute, currentNode, hookEvent);
        value = hookEvent.attrValue;
        /* Full DOM Clobbering protection via namespace isolation,
         * Prefix id and name attributes with `user-content-`
         */
        if (SANITIZE_NAMED_PROPS && (lcName === 'id' || lcName === 'name') && stringIndexOf(value, SANITIZE_NAMED_PROPS_PREFIX) !== 0) {
          // Remove the attribute with this value
          _removeAttribute(name, currentNode);
          // Prefix the value and later re-create the attribute with the sanitized value
          value = SANITIZE_NAMED_PROPS_PREFIX + value;
        }
        // Else: already prefixed, leave the attribute alone — the prefix is
        // itself the clobbering protection, and re-applying it is incorrect.
        /* Work around a security issue with comments inside attributes */
        if (SAFE_FOR_XML && regExpTest(/((--!?|])>)|<\/(style|script|title|xmp|textarea|noscript|iframe|noembed|noframes)/i, value)) {
          _removeAttribute(name, currentNode);
          continue;
        }
        /* Make sure we cannot easily use animated hrefs, even if animations are allowed */
        if (lcName === 'attributename' && stringMatch(value, 'href')) {
          _removeAttribute(name, currentNode);
          continue;
        }
        /* Did the hooks force-keep the attribute? */
        if (hookEvent.forceKeepAttr) {
          continue;
        }
        /* Did the hooks approve of the attribute? */
        if (!hookEvent.keepAttr) {
          _removeAttribute(name, currentNode);
          continue;
        }
        /* Work around a security issue in jQuery 3.0 */
        if (!ALLOW_SELF_CLOSE_IN_ATTR && regExpTest(SELF_CLOSING_TAG, value)) {
          _removeAttribute(name, currentNode);
          continue;
        }
        /* Sanitize attribute content to be template-safe */
        if (SAFE_FOR_TEMPLATES) {
          value = _stripTemplateExpressions(value);
        }
        /* Is `value` valid for this attribute? */
        if (!_isValidAttribute(lcTag, lcName, value)) {
          _removeAttribute(name, currentNode);
          continue;
        }
        /* Handle attributes that require Trusted Types */
        value = _applyTrustedTypesToAttribute(lcTag, lcName, namespaceURI, value);
        /* Handle invalid data-* attribute set by try-catching it */
        if (value !== initValue) {
          _setAttributeValue(currentNode, name, namespaceURI, value);
        }
      }
      /* Execute a hook if present */
      _executeHooks(hooks.afterSanitizeAttributes, currentNode, null);
    };
    /**
     * _sanitizeShadowDOM
     *
     * @param fragment to iterate over recursively
     */
    const _sanitizeShadowDOM2 = function _sanitizeShadowDOM(fragment) {
      let shadowNode = null;
      const shadowIterator = _createNodeIterator(fragment);
      /* Execute a hook if present */
      _executeHooks(hooks.beforeSanitizeShadowDOM, fragment, null);
      while (shadowNode = shadowIterator.nextNode()) {
        /* Execute a hook if present */
        _executeHooks(hooks.uponSanitizeShadowNode, shadowNode, null);
        /* Sanitize tags and elements */
        _sanitizeElements(shadowNode, fragment);
        /* Check attributes next */
        _sanitizeAttributes(shadowNode);
        /* Deep shadow DOM detected.
           Realm-safe check (GHSA-hpcv-96wg-7vj8): use nodeType against the
           DOCUMENT_FRAGMENT_NODE constant rather than instanceof, so we
           recurse into <template>.content from foreign realms too. */
        if (_isDocumentFragment(shadowNode.content)) {
          _sanitizeShadowDOM2(shadowNode.content);
        }
        /* An element iterated here may itself host an attached
           shadow root. The default NodeIterator does not enter shadow
           trees, so a shadow root nested inside template.content was
           previously reached by no walk at all (the pre-pass at
           _sanitizeAttachedShadowRoots descends via childNodes, which
           doesn't enter template.content; the template-content recursion
           above iterates the content but never inspected shadowRoot).
           Walk it explicitly. The nodeType guard avoids reading
           shadowRoot off text / comment / CDATA / PI nodes that the
           iterator also surfaces. */
        const shadowNodeType = getNodeType ? getNodeType(shadowNode) : shadowNode.nodeType;
        if (shadowNodeType === NODE_TYPE.element) {
          const innerSr = getShadowRoot(shadowNode);
          if (_isDocumentFragment(innerSr)) {
            _sanitizeAttachedShadowRoots(innerSr);
            _sanitizeShadowDOM2(innerSr);
          }
        }
      }
      /* Execute a hook if present */
      _executeHooks(hooks.afterSanitizeShadowDOM, fragment, null);
    };
    /**
     * _sanitizeAttachedShadowRoots
     *
     * Walks `root` and feeds every attached shadow root we encounter into
     * the existing _sanitizeShadowDOM pipeline. The default node iterator
     * does not descend into shadow trees, so nodes inside an attached
     * shadow root would otherwise be skipped entirely.
     *
     * Two real input paths put attached shadow roots in front of us:
     *   1. IN_PLACE on a DOM node that already has shadow roots attached.
     *   2. DOM-node input where importNode(dirty, true) deep-clones the
     *      shadow root because it was created with `clonable: true`.
     *
     * This pass runs once, up front, so the main iteration loop (and the
     * existing _sanitizeShadowDOM template-content recursion) stay
     * untouched — string-input paths are not affected.
     *
     * @param root the subtree root to walk for attached shadow roots
     */
    const _sanitizeAttachedShadowRoots = function _sanitizeAttachedShadowRoots(root) {
      /* Iterative (explicit stack) rather than per-child recursion. DOM APIs
         impose no depth cap, so an attacker-shaped tree (JSON/CRDT/editor data
         built straight into the DOM — the IN_PLACE surface) deeper than the JS
         call-stack budget would otherwise overflow native recursion here and
         throw at the IN_PLACE entry pre-pass, before a single node is
         sanitized, leaving the caller's live tree untouched (fail-open). See
         campaign-3 F4. A heap stack keeps depth off the call stack.
              Each work item is either a node to descend into, or a deferred
         `_sanitizeShadowDOM` for an already-walked shadow root. The deferred
         form preserves the original post-order discipline: a shadow root's
         nested shadow roots are discovered before the outer shadow is
         sanitized (which may remove hosts). Pushes are in reverse of the
         desired processing order (LIFO): template content, then children, then
         the shadow-sanitize, then the shadow walk — so the order matches the
         previous recursion exactly. */
      const stack = [{
        node: root,
        shadow: null
      }];
      while (stack.length > 0) {
        const item = stack.pop();
        /* Deferred shadow-DOM sanitisation: runs after its subtree was walked. */
        if (item.shadow) {
          _sanitizeShadowDOM2(item.shadow);
          continue;
        }
        const node = item.node;
        const nodeType = getNodeType ? getNodeType(node) : node.nodeType;
        const isElement = nodeType === NODE_TYPE.element;
        /* (pushed last → processed first) Children, snapshotted in reverse so
           the first child is processed first. Snapshotting matters because a
           hook may detach siblings mid-walk. */
        const childNodes = getChildNodes(node);
        if (childNodes) {
          for (let i = childNodes.length - 1; i >= 0; --i) {
            stack.push({
              node: childNodes[i],
              shadow: null
            });
          }
        }
        /* (pushed before children → processed after them, matching the old
           "template content last" order) When the node is a <template>,
           descend into its content. */
        if (isElement) {
          const rootName = getNodeName ? getNodeName(node) : null;
          if (typeof rootName === 'string' && transformCaseFunc(rootName) === 'template') {
            const content = node.content;
            if (_isDocumentFragment(content)) {
              stack.push({
                node: content,
                shadow: null
              });
            }
          }
        }
        /* Shadow root (processed first): walk its subtree, then sanitise it.
           Realm-safe check (GHSA-hpcv-96wg-7vj8): nodeType-based detection
           rather than `instanceof DocumentFragment`, which is realm-bound and
           silently skipped foreign-realm shadow roots (e.g.
           iframe.contentDocument attachShadow). */
        if (isElement) {
          const sr = getShadowRoot(node);
          if (_isDocumentFragment(sr)) {
            /* Push the deferred sanitise first so it pops after the shadow
               walk we push next, i.e. nested shadow roots are discovered
               before this one is sanitised. */
            stack.push({
              node: null,
              shadow: sr
            }, {
              node: sr,
              shadow: null
            });
          }
        }
      }
    };
    // eslint-disable-next-line complexity
    DOMPurify.sanitize = function (dirty) {
      let cfg = arguments.length > 1 && arguments[1] !== undefined ? arguments[1] : {};
      let body = null;
      let importedNode = null;
      let currentNode = null;
      let returnNode = null;
      /* Make sure we have a string to sanitize.
        DO NOT return early, as this will return the wrong type if
        the user has requested a DOM object rather than a string */
      IS_EMPTY_INPUT = !dirty;
      if (IS_EMPTY_INPUT) {
        dirty = '<!-->';
      }
      /* Stringify, in case dirty is an object */
      if (typeof dirty !== 'string' && !_isNode(dirty)) {
        dirty = stringifyValue(dirty);
        if (typeof dirty !== 'string') {
          throw typeErrorCreate('dirty is not a string, aborting');
        }
      }
      /* Return dirty HTML if DOMPurify cannot run */
      if (!DOMPurify.isSupported) {
        return dirty;
      }
      /* Assign config vars */
      if (SET_CONFIG) {
        /* Persistent setConfig() path: _parseConfig is skipped, so the sets are
         * not re-derived per call. Restore them from the pristine bindings
         * captured at setConfig() time so a previous call's hook clone (mutated
         * below) does not carry over. */
        ALLOWED_TAGS = SET_CONFIG_ALLOWED_TAGS;
        ALLOWED_ATTR = SET_CONFIG_ALLOWED_ATTR;
      } else {
        _parseConfig(cfg);
      }
      /* Clone the hook-mutable allowlists before the walk whenever an
       * uponSanitize* hook is registered. The hook event exposes ALLOWED_TAGS
       * and ALLOWED_ATTR by reference (as allowedTags / allowedAttributes), so
       * a hook that widens them would otherwise mutate the shared set
       * permanently: across later calls and across every element. Cloning per
       * walk keeps documented in-call widening working while scoping it to the
       * call. A single guard for both config paths - the per-call path rebinds
       * the sets in _parseConfig each call, the persistent path restores them
       * from the captured bindings just above - so the two cannot diverge. */
      if (hooks.uponSanitizeElement.length > 0 || hooks.uponSanitizeAttribute.length > 0) {
        ALLOWED_TAGS = clone(ALLOWED_TAGS);
      }
      if (hooks.uponSanitizeAttribute.length > 0) {
        ALLOWED_ATTR = clone(ALLOWED_ATTR);
      }
      /* Clean up removed elements */
      DOMPurify.removed = [];
      /* Resolve IN_PLACE for this call without mutating persistent config.
         Writing the IN_PLACE closure variable here leaks under setConfig(),
         where _parseConfig is skipped on later calls: a single string call would
         disable in-place mode for every subsequent node call, returning a
         sanitized copy while leaving the caller's node — which in-place callers
         keep using and whose return value they ignore — unsanitized. REPORT-2. */
      const inPlace = IN_PLACE && typeof dirty !== 'string' && _isNode(dirty);
      if (inPlace) {
        /* Declarative-partial-updates / streaming pre-pass: sever every patch
           linkage across the live tree BEFORE the walk, so no patch can fire
           mid-walk and inject into an already-processed region. Runs first, so
           it also covers the forbidden/clobbered roots that throw below. */
        _neutralizePatchLinkage(dirty);
        /* Do some early pre-sanitization to avoid unsafe root nodes.
           Read nodeName through the cached prototype getter — a clobbering
           child named "nodeName" on the form root would otherwise shadow
           the property and let this check skip the root-allowlist
           validation entirely. */
        const nn = getNodeName ? getNodeName(dirty) : dirty.nodeName;
        if (typeof nn === 'string') {
          const tagName = transformCaseFunc(nn);
          if (!ALLOWED_TAGS[tagName] || FORBID_TAGS[tagName]) {
            /* Fail closed on a live root: neutralize handlers/children before
               throwing, exactly as the mid-walk abort path does. */
            _neutralizeRoot(dirty);
            throw typeErrorCreate('root node is forbidden and cannot be sanitized in-place');
          }
        }
        /* Pre-flight the root through _isClobbered. The iterator-driven
           removal path can not detach a parent-less root: _forceRemove
           falls through to Element.prototype.remove(), which per spec
           is a no-op on a node with no parent. A clobbered root would
           then survive the main loop with its attributes uninspected,
           because _sanitizeAttributes early-returns on _isClobbered. The
           result would be an attacker-controlled form, complete with any
           event-handler attributes the caller passed in, handed back to
           the application unsanitized. Refuse to sanitize such a root
           the same way we refuse a forbidden tag. GHSA-r47g-fvhr-h676. */
        if (_isClobbered(dirty)) {
          /* Fail closed on a live clobbered root before throwing.
             _neutralizeRoot's reads are clobber-safe (cached getters); the
             form's non-clobbered descendants, e.g. an armed <img>, are scrubbed. */
          _neutralizeRoot(dirty);
          throw typeErrorCreate('root node is clobbered and cannot be sanitized in-place');
        }
        /* Sanitize attached shadow roots before the main iterator runs.
           The iterator does not descend into shadow trees. Same fail-closed
           barrier as the main walk (campaign-3 F2): a custom-element reaction
           inside a shadow root could abort this pre-pass before the walk runs,
           which would otherwise leave the entire live tree unsanitized. */
        try {
          _sanitizeAttachedShadowRoots(dirty);
        } catch (error) {
          _neutralizeRoot(dirty);
          throw error;
        }
      } else if (_isNode(dirty)) {
        /* If dirty is a DOM element, append to an empty document to avoid
           elements being stripped by the parser */
        body = _initDocument('<!---->');
        importedNode = body.ownerDocument.importNode(dirty, true);
        if (importedNode.nodeType === NODE_TYPE.element && importedNode.nodeName === 'BODY') {
          /* Node is already a body, use as is */
          body = importedNode;
        } else if (importedNode.nodeName === 'HTML') {
          body = importedNode;
        } else {
          // eslint-disable-next-line unicorn/prefer-dom-node-append
          body.appendChild(importedNode);
        }
        /* Clonable shadow roots are deep-cloned by importNode(); sanitize
           them before the main iterator runs, since the iterator does not
           descend into shadow trees. The walk routes every read through a
           cached prototype getter so clobbering descendants on a form root
           cannot hide a shadow host from this pass. */
        _sanitizeAttachedShadowRoots(importedNode);
      } else {
        /* Exit directly if we have nothing to do */
        if (!RETURN_DOM && !SAFE_FOR_TEMPLATES && !WHOLE_DOCUMENT &&
        // eslint-disable-next-line unicorn/prefer-includes
        dirty.indexOf('<') === -1) {
          return trustedTypesPolicy && RETURN_TRUSTED_TYPE ? _createTrustedHTML(dirty) : dirty;
        }
        /* Initialize the document to work on */
        body = _initDocument(dirty);
        /* Check we have a DOM node from the data */
        if (!body) {
          return RETURN_DOM ? null : RETURN_TRUSTED_TYPE ? emptyHTML : '';
        }
      }
      /* Remove first element node (ours) if FORCE_BODY is set */
      if (body && FORCE_BODY) {
        _forceRemove(body.firstChild);
      }
      /* Get node iterator */
      const walkRoot = inPlace ? dirty : body;
      const nodeIterator = _createNodeIterator(walkRoot);
      /* Now start iterating over the created document.
         The walk runs inside an exception barrier (campaign-3 F2): a re-entrant
         engine/custom-element mutation can detach a node mid-walk so
         `_forceRemove`'s parentless guard throws, aborting the loop. Without the
         barrier the caller's in-place tree would be left half-sanitized with the
         unvisited tail still armed. On any throw we fail closed — strip the
         in-place root bare — then rethrow so the existing throw contract is
         preserved. (String/DOM-copy paths never return the partial body, so the
         propagating throw is already fail-closed there.) */
      try {
        while (currentNode = nodeIterator.nextNode()) {
          /* Sanitize tags and elements */
          _sanitizeElements(currentNode, walkRoot);
          /* Check attributes next */
          _sanitizeAttributes(currentNode);
          /* Shadow DOM detected, sanitize it.
             Realm-safe check (GHSA-hpcv-96wg-7vj8): nodeType-based detection
             instead of instanceof, so foreign-realm <template>.content is
             walked correctly. */
          if (_isDocumentFragment(currentNode.content)) {
            _sanitizeShadowDOM2(currentNode.content);
          }
        }
      } catch (error) {
        if (inPlace) {
          _neutralizeRoot(dirty);
          /* Nodes _forceRemove'd earlier in the aborted walk are already
             detached from the root, so _neutralizeRoot's subtree pass does not
             reach them. Defuse them too, mirroring the success-path loop below. */
          arrayForEach(DOMPurify.removed, entry => {
            if (entry.element) {
              _neutralizeSubtree(entry.element);
            }
          });
        }
        throw error;
      }
      /* If we sanitized `dirty` in-place, return it. */
      if (inPlace) {
        /* Fail-closed completion of the audit-5 F1 fix: every node removed from
           the caller's live tree is detached but may still hold a queued
           resource-event handler that fires in page scope after we return. The
           move-hoist covers only disallowed-tag KEEP_CONTENT removals; strip the
           non-allow-listed attributes off every other removed subtree (clobber,
           mXSS, namespace, comments, KEEP_CONTENT:false, …) so those handlers are
           cancelled before any event can fire. Runs synchronously, pre-return. */
        arrayForEach(DOMPurify.removed, entry => {
          if (entry.element) {
            _neutralizeSubtree(entry.element);
          }
        });
        if (SAFE_FOR_TEMPLATES) {
          _scrubTemplateExpressions2(dirty);
        }
        return dirty;
      }
      /* Return sanitized string or DOM */
      if (RETURN_DOM) {
        if (SAFE_FOR_TEMPLATES) {
          _scrubTemplateExpressions2(body);
        }
        if (RETURN_DOM_FRAGMENT) {
          returnNode = createDocumentFragment.call(body.ownerDocument);
          while (body.firstChild) {
            // eslint-disable-next-line unicorn/prefer-dom-node-append
            returnNode.appendChild(body.firstChild);
          }
        } else {
          returnNode = body;
        }
        if (ALLOWED_ATTR.shadowroot || ALLOWED_ATTR.shadowrootmode) {
          /*
            AdoptNode() is not used because internal state is not reset
            (e.g. the past names map of a HTMLFormElement), this is safe
            in theory but we would rather not risk another attack vector.
            The state that is cloned by importNode() is explicitly defined
            by the specs.
          */
          returnNode = importNode.call(originalDocument, returnNode, true);
        }
        return returnNode;
      }
      let serializedHTML = WHOLE_DOCUMENT ? body.outerHTML : body.innerHTML;
      /* Serialize doctype if allowed */
      if (WHOLE_DOCUMENT && ALLOWED_TAGS['!doctype'] && body.ownerDocument && body.ownerDocument.doctype && body.ownerDocument.doctype.name && regExpTest(DOCTYPE_NAME, body.ownerDocument.doctype.name)) {
        serializedHTML = '<!DOCTYPE ' + body.ownerDocument.doctype.name + '>\n' + serializedHTML;
      }
      /* Sanitize final string template-safe */
      if (SAFE_FOR_TEMPLATES) {
        serializedHTML = _stripTemplateExpressions(serializedHTML);
      }
      return trustedTypesPolicy && RETURN_TRUSTED_TYPE ? _createTrustedHTML(serializedHTML) : serializedHTML;
    };
    DOMPurify.setConfig = function () {
      let cfg = arguments.length > 0 && arguments[0] !== undefined ? arguments[0] : {};
      _parseConfig(cfg);
      SET_CONFIG = true;
      SET_CONFIG_ALLOWED_TAGS = ALLOWED_TAGS;
      SET_CONFIG_ALLOWED_ATTR = ALLOWED_ATTR;
    };
    DOMPurify.clearConfig = function () {
      CONFIG = null;
      SET_CONFIG = false;
      SET_CONFIG_ALLOWED_TAGS = null;
      SET_CONFIG_ALLOWED_ATTR = null;
      // Drop any caller-supplied Trusted Types policy so it cannot poison later
      // `RETURN_TRUSTED_TYPE` output. The internal default policy (cached, and
      // never recreated — Trusted Types throws on duplicate names) is restored by
      // the next `_parseConfig`. See GHSA-vxr8-fq34-vvx9.
      trustedTypesPolicy = defaultTrustedTypesPolicy;
      emptyHTML = '';
    };
    DOMPurify.isValidAttribute = function (tag, attr, value) {
      /* Initialize shared config vars if necessary. */
      if (!CONFIG) {
        _parseConfig({});
      }
      const lcTag = transformCaseFunc(tag);
      const lcName = transformCaseFunc(attr);
      return _isValidAttribute(lcTag, lcName, value);
    };
    DOMPurify.addHook = function (entryPoint, hookFunction) {
      if (typeof hookFunction !== 'function') {
        return;
      }
      /* Reject unknown entry points. Without this, a non-hook key (e.g.
       * '__proto__') indexes off the prototype chain rather than a real
       * hook array, and arrayPush then writes to Object.prototype. Guard
       * with an own-property check against the known hook names. */
      if (!objectHasOwnProperty(hooks, entryPoint)) {
        return;
      }
      arrayPush(hooks[entryPoint], hookFunction);
    };
    DOMPurify.removeHook = function (entryPoint, hookFunction) {
      if (!objectHasOwnProperty(hooks, entryPoint)) {
        return undefined;
      }
      if (hookFunction !== undefined) {
        const index = arrayLastIndexOf(hooks[entryPoint], hookFunction);
        return index === -1 ? undefined : arraySplice(hooks[entryPoint], index, 1)[0];
      }
      return arrayPop(hooks[entryPoint]);
    };
    DOMPurify.removeHooks = function (entryPoint) {
      if (!objectHasOwnProperty(hooks, entryPoint)) {
        return;
      }
      hooks[entryPoint] = [];
    };
    DOMPurify.removeAllHooks = function () {
      hooks = _createHooksMap();
    };
    return DOMPurify;
  }
  var purify = createDOMPurify();

  /**
   * @file sanitizer.js
   * @description 基于 DOMPurify 的 HTML 净化模块。
   *
   * 与 html-translator 的差异：
   *   - 直接依赖 dompurify (17.2k stars) 而非 isomorphic-dompurify (2k stars) 包装层
   *   - Node.js 环境下显式使用 jsdom (21.6k stars) 提供 window，浏览器环境直接使用原生 DOM
   */


  /**
   * 严格模式清洗配置（第一重：移除所有潜在危险内容）
   */
  const SANITIZE_STRICT_CONFIG = {
    ALLOWED_TAGS: [
      'p', 'div', 'span', 'a', 'b', 'i', 'em', 'strong', 'u',
      'br', 'hr', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
      'ul', 'ol', 'li', 'blockquote', 'code', 'pre',
      'img', 'table', 'tr', 'td', 'th', 'thead', 'tbody', 'tfoot',
      'dl', 'dt', 'dd', 'section', 'article', 'header', 'footer',
      'nav', 'aside', 'main', 'figure', 'figcaption', 'details', 'summary'
    ],
    ALLOWED_ATTR: [
      'href', 'title', 'alt', 'src', 'class', 'id', 'style', 'target', 'rel',
      'width', 'height', 'align', 'valign', 'colspan', 'rowspan', 'bgcolor',
      'cellpadding', 'cellspacing', 'border', 'dir', 'lang', 'spellcheck'
    ],
    FORBID_TAGS: ['script', 'style', 'noscript', 'iframe', 'object', 'embed', 'form'],
    FORBID_ATTR: ['onerror', 'onclick', 'onload', 'onmouseover'],
    KEEP_CONTENT: true
  };

  /**
   * 白名单模式清洗配置（第二重）
   */
  const SANITIZE_WHITELIST_CONFIG = {
    ...SANITIZE_STRICT_CONFIG,
    ADD_TAGS: [],
    ADD_ATTR: []
  };

  /**
   * 检测 HTML 是否为完整文档结构
   */
  function isFullDocument(html) {
    const lower = html.toLowerCase();
    return lower.includes('<html') || (lower.includes('<head') && lower.includes('<body'));
  }

  /**
   * Node.js 端的 jsdom window 实例（按需加载并缓存）。
   *
   * 加载策略：
   *   1. 浏览器环境：跳过（使用全局 window）
   *   2. Node.js CJS / Jest：使用 undefined 同步加载
   *   3. Node.js ESM：用户需调用 init({ jsdom }) 手动注入
   */
  let _nodeWindow = null;
  let _nodeWindowInitialized = false;

  function ensureNodeWindow() {
    if (_nodeWindowInitialized) return _nodeWindow;
    _nodeWindowInitialized = true;

    // 浏览器环境跳过
    if (typeof window !== 'undefined') {
      return null;
    }

    // Node.js CJS / Jest：尝试 require
    try {
      if (false) ;
    } catch (_err) {
      // require 不可用或 jsdom 未安装
    }

    return null;
  }

  /**
   * 手动初始化 Node.js ESM 环境下的 jsdom。
   *
   * Node.js ESM 模式下 `require` 不可用，用户需在首次调用 translate() 之前执行：
   *
   * ```js
   * import { init } from 'mail-translator';
   * import * as jsdom from 'jsdom';
   * init({ jsdom });
   * ```
   *
   * 浏览器、Node.js CJS、Jest 环境下无需调用此函数。
   *
   * @param {Object} [options]
   * @param {Object} [options.jsdom] - jsdom 模块对象（需包含 JSDOM 类）
   */
  function init$2(options = {}) {
    if (options.jsdom) {
      const JSDOM = options.jsdom.JSDOM || (options.jsdom.default && options.jsdom.default.JSDOM);
      if (JSDOM) {
        _nodeWindow = new JSDOM('<!DOCTYPE html><html><body></body></html>').window;
        _nodeWindowInitialized = true;
      }
    } else {
      ensureNodeWindow();
    }
  }

  /**
   * 获取一个已初始化的 DOMPurify 实例
   * @returns {{sanitize: Function} | null}
   */
  function getPurify() {
    // 浏览器环境，DOMPurify 默认已可用（已绑定到全局 window）
    if (typeof window !== 'undefined' && window.document) {
      // dompurify 在浏览器中默认导出是已初始化的实例
      if (purify && typeof purify.sanitize === 'function') {
        return purify;
      }
      // 某些打包场景下默认导出是 createDOMPurify 函数
      if (purify && typeof purify === 'function') {
        return purify(window);
      }
      if (purify && typeof purify.createDOMPurify === 'function') {
        return purify.createDOMPurify(window);
      }
      return null;
    }
    // Node.js 环境，使用 jsdom window 创建独立实例
    const nodeWindow = ensureNodeWindow();
    if (!nodeWindow) {
      return null;
    }
    // 默认导出可能是 createDOMPurify 函数（Node.js 无 window 时）
    if (purify && typeof purify === 'function') {
      return purify(nodeWindow);
    }
    if (purify && typeof purify.createDOMPurify === 'function') {
      return purify.createDOMPurify(nodeWindow);
    }
    // 默认导出已经是实例（绑定了 jsdom window 的少见场景）
    if (purify && typeof purify.sanitize === 'function') {
      return purify;
    }
    return null;
  }

  /**
   * 第一重清洗：严格模式
   * @param {string} html
   * @returns {string}
   */
  function sanitizeInput(html) {
    if (!html || typeof html !== 'string') {
      return '';
    }
    const purify = getPurify();
    if (!purify) {
      return html;
    }
    const config = { ...SANITIZE_STRICT_CONFIG };
    if (isFullDocument(html)) {
      config.WHOLE_DOCUMENT = true;
    }
    return purify.sanitize(html, config);
  }

  /**
   * 第二重清洗：白名单模式
   * @param {string} html
   * @returns {string}
   */
  function sanitizeOutput(html) {
    if (!html || typeof html !== 'string') {
      return '';
    }
    const purify = getPurify();
    if (!purify) {
      return html;
    }
    return purify.sanitize(html, SANITIZE_WHITELIST_CONFIG);
  }

  /**
   * 第三重清洗：返回安全的 DocumentFragment
   * @param {string} html
   * @returns {DocumentFragment | null}
   */
  function sanitizeForDOM(html) {
    if (!html || typeof html !== 'string') {
      return null;
    }
    const purify = getPurify();
    if (!purify) {
      return null;
    }
    return purify.sanitize(html, {
      ...SANITIZE_WHITELIST_CONFIG,
      RETURN_DOM_FRAGMENT: true
    });
  }

  /**
   * @file types.js
   * @description 节点分类常量与占位符前缀定义。无外部依赖。
   */

  /**
   * @typedef {'original' | 'bilingual' | 'translated'} TranslationMode
   */

  /**
   * @typedef {Object} BatchOptions
   * @property {number} [batchSize=10] 每批最大文本数量
   * @property {number} [batchLength=10000] 每批最大字符长度
   */

  /**
   * @typedef {Object} TranslateOptions
   * @property {string} sourceLang
   * @property {string} targetLang
   * @property {string} [context]
   * @property {Map<string, string>} [glossary]
   * @property {BatchOptions} [batch] 批量翻译配置
   * @property {import('./style-injector.js').StyleConfig} [style] 样式配置
   */

  /**
   * @typedef {Object} TransApi
   * @property {(texts: string[], options: TranslateOptions) => Promise<string[]>} translate
   * @property {boolean} [supportsStream]
   */

  /**
   * @typedef {Object} TranslationMetadata
   * @property {number} unitCount
   * @property {number} charCount
   * @property {number} apiCallCount
   * @property {number} duration
   * @property {number} cacheHitRate
   */

  /**
   * 节点分类常量
   * @type {{BLOCK: Set<string>, INLINE: Set<string>, SKIP: Set<string>, ATOMIC: Set<string>}}
   */
  const NODE_CATEGORIES = {
    /** 块级元素，作为翻译单元的边界 */
    BLOCK: new Set([
      'html', 'body',
      'p', 'div', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
      'ul', 'ol', 'li', 'blockquote', 'pre', 'table',
      'tr', 'td', 'th', 'thead', 'tbody', 'tfoot', 'hr',
      'dl', 'dt', 'dd', 'section', 'article', 'header', 'footer',
      'nav', 'aside', 'main', 'figure', 'figcaption', 'details', 'summary'
    ]),

    /** 行内元素，合并到当前翻译单元 */
    INLINE: new Set([
      'span', 'a', 'b', 'i', 'em', 'strong', 'u',
      'code', 'small', 'sub', 'sup', 'mark', 'abbr',
      'cite', 'dfn', 'kbd', 'samp', 'var', 'br'
    ]),

    /** 跳过不翻译的元素 */
    SKIP: new Set([
      'script', 'style', 'noscript', 'iframe', 'object',
      'embed', 'form', 'button', 'input', 'textarea',
      'select', 'option', 'canvas', 'svg', 'math'
    ]),

    /** 原子元素，整体替换为占位符 */
    ATOMIC: new Set([
      'img', 'video', 'audio', 'source', 'track', 'picture'
    ])
  };

  /**
   * 占位符前缀常量
   * @type {{TAG: string, ATOM: string, ENT: string, TERM: string}}
   */
  const PLACEHOLDER_PREFIXES = {
    /** 标签占位符前缀 */
    TAG: '__T',
    /** 原子元素占位符前缀 */
    ATOM: '__A',
    /** HTML 实体占位符前缀 */
    ENT: '__E',
    /** 术语占位符前缀 */
    TERM: '__R'
  };

  /**
   * @file dom-environment.js
   * @description 跨环境 DOM 抽象层：浏览器使用原生 DOMParser，Node.js 使用 jsdom。
   *              替代 html-translator 中的 linkedom，使用更通用的 WHATWG DOM 标准。
   */


  /** DOM 节点类型常量 */
  const ELEMENT_NODE = 1;
  const TEXT_NODE = 3;

  /**
   * Node.js 端的 jsdom 模块（按需加载并缓存）。
   *
   * 加载策略（按优先级）：
   *   1. 浏览器环境：跳过（typeof window !== 'undefined'）
   *   2. Node.js CJS / Jest：使用 undefined 同步加载
   *   3. Node.js ESM：用户需调用 init({ jsdom }) 手动注入，否则降级到桩实现
   */
  let _jsdomModule = null;
  let _jsdomInitialized = false;

  function ensureJSDOM() {
    if (_jsdomInitialized) return _jsdomModule;
    _jsdomInitialized = true;

    // 浏览器环境跳过
    if (typeof window !== 'undefined') {
      return null;
    }

    // Node.js CJS / Jest：尝试 require
    try {
      if (false) ;
    } catch (_err) {
      // require 不可用或 jsdom 未安装
    }

    return null;
  }

  /**
   * 手动初始化 Node.js ESM 环境下的 jsdom。
   *
   * Node.js ESM 模式下 `require` 不可用，用户需在首次调用 translate() 之前执行：
   *
   * ```js
   * import { init } from 'mail-translator';
   * import * as jsdom from 'jsdom';
   * init({ jsdom });
   * ```
   *
   * 浏览器、Node.js CJS、Jest 环境下无需调用此函数。
   *
   * @param {Object} [options]
   * @param {Object} [options.jsdom] - jsdom 模块对象（需包含 JSDOM 类）
   */
  function init$1(options = {}) {
    if (options.jsdom) {
      _jsdomModule = options.jsdom;
      _jsdomInitialized = true;
    } else {
      ensureJSDOM();
    }
  }

  /**
   * 检测 HTML 是否为片段（不含 <html>/<body> 标签）
   */
  function isFragmentHTML(html) {
    const lower = html.toLowerCase();
    return !lower.includes('<html') && !lower.includes('<body');
  }

  /**
   * 检测字符串是否包含 HTML 元素标签
   */
  function containsHTMLElements(html) {
    return /<[a-zA-Z][a-zA-Z0-9]*[\s/>]/.test(html);
  }

  /**
   * 将 HTML 字符串解析为 Document 对象
   * - 浏览器：原生 DOMParser
   * - Node.js：jsdom
   *
   * 注意：对片段 HTML 自动包裹完整 <html><body>，避免 jsdom/DOMParser 将首个元素当作根元素。
   *
   * @param {string} html
   * @returns {Document}
   */
  function parseToDocument(html) {
    if (!html || typeof html !== 'string') {
      return createEmptyDocument();
    }

    let input = html;
    if (isFragmentHTML(html)) {
      if (!containsHTMLElements(html)) {
        input = '<div>' + html + '</div>';
      }
      input = '<html><body>' + input + '</body></html>';
    }

    // 浏览器环境
    if (typeof window !== 'undefined' && typeof window.DOMParser === 'function') {
      const parser = new DOMParser();
      return parser.parseFromString(input, 'text/html');
    }

    // Node.js 环境：惰性加载 jsdom
    const jsdom = ensureJSDOM();
    if (jsdom && jsdom.JSDOM) {
      const dom = new jsdom.JSDOM(input);
      return dom.window.document;
    }

    // 兜底：返回空文档
    return createEmptyDocument();
  }

  /**
   * 创建空 Document 对象（兜底场景）
   */
  function createEmptyDocument() {
    if (typeof document !== 'undefined' && typeof document.implementation !== 'undefined') {
      return document.implementation.createHTMLDocument('');
    }
    const jsdom = ensureJSDOM();
    if (jsdom && jsdom.JSDOM) {
      return new jsdom.JSDOM('<!DOCTYPE html><html><body></body></html>').window.document;
    }
    // 极端兜底：返回一个最小化的桩对象
    return {
      body: { childNodes: [], innerHTML: '' },
      documentElement: { childNodes: [], innerHTML: '' },
      createElement: () => ({ childNodes: [], appendChild: () => {}, insertBefore: () => {} }),
      createDocumentFragment: () => ({ childNodes: [], appendChild: () => {} })
    };
  }

  /**
   * 获取文档的有效根节点
   */
  function getEffectiveRoot(document) {
    if (!document) return null;
    const body = document.body;
    if (body && body.childNodes && body.childNodes.length > 0) {
      return body;
    }

    const docEl = document.documentElement;
    if (!docEl) {
      return document;
    }

    const docElTag = (docEl.tagName || '').toLowerCase();
    if (docElTag !== 'html') {
      return docEl;
    }

    const children = docEl.childNodes;
    if (children) {
      for (let i = 0; i < children.length; i++) {
        const child = children[i];
        const childTag = (child.tagName || '').toLowerCase();
        if ((childTag === 'head' || childTag === 'body') && child.childNodes.length === 0) {
          continue;
        }
        return child;
      }
    }
    return docEl;
  }

  /**
   * 创建元素
   */
  function createElement(document, tagName) {
    try {
      return document.createElement(tagName);
    } catch (_err) {
      return null;
    }
  }

  /**
   * 序列化 Document 回 HTML 字符串
   */
  function serializeDocument(document) {
    if (!document) return '';

    if (document.body && document.body.childNodes && document.body.childNodes.length > 0) {
      return document.body.innerHTML;
    }

    if (document.documentElement) {
      const tagName = (document.documentElement.tagName || '').toLowerCase();
      if (tagName !== 'html') {
        return document.documentElement.outerHTML || document.documentElement.innerHTML || '';
      }
      let result = '';
      const children = document.documentElement.childNodes;
      for (let i = 0; i < children.length; i++) {
        const child = children[i];
        const childTag = (child.tagName || '').toLowerCase();
        if ((childTag === 'head' || childTag === 'body') && child.childNodes.length === 0) {
          continue;
        }
        result += child.outerHTML || child.textContent || '';
      }
      return result;
    }
    return '';
  }

  /**
   * @file serializer.js
   * @description 占位符管理器：将 DOM 节点序列化为带占位符的纯文本。
   *              与 html-translator API 一致：占位符格式 {{__A1}}、<__T1>content</__T1>
   */


  /**
   * 占位符管理器
   * 负责生成唯一占位符 ID 并维护占位符到原始内容的映射
   */
  class PlaceholderManager {
    constructor() {
      /** @type {number} */
      this.counter = 0;
      /** @type {Map<string, any>} */
      this.map = new Map();
    }

    /**
     * 生成唯一的占位符 ID
     * @param {string} prefix - 占位符前缀（如 '__T', '__A', '__E'）
     * @returns {string}
     */
    generateId(prefix) {
      return `${prefix}${++this.counter}`;
    }

    /**
     * 序列化单个节点为文本和占位符
     * @param {Node} node
     * @returns {string}
     */
    serializeNode(node) {
      if (!node) return '';

      // 处理元素节点
      if (node.nodeType === ELEMENT_NODE) {
        const tagName = (node.tagName || '').toLowerCase();

        // ATOMIC 节点：生成原子占位符 {{__A{n}}}
        if (this.isAtomicNode(tagName)) {
          const atomId = this.generateId(PLACEHOLDER_PREFIXES.ATOM);
          const placeholder = `{{${atomId}}}`;
          this.map.set(placeholder, node.outerHTML || node.toString());
          return placeholder;
        }

        // BR 节点：作为原子占位符（避免被翻译 API 在标签两侧插入空格）
        if (tagName === 'br') {
          const brId = this.generateId(PLACEHOLDER_PREFIXES.ATOM);
          const placeholder = `{{${brId}}}`;
          this.map.set(placeholder, '<br>');
          return placeholder;
        }

        // INLINE 节点：生成标签占位符 <__T{n}>content</__T{n}>
        if (this.isInlineNode(tagName)) {
          const tagId = this.generateId(PLACEHOLDER_PREFIXES.TAG);
          const openTag = `<${tagId}>`;
          const closeTag = `</${tagId}>`;

          this.map.set(tagId, {
            tag: tagName,
            attrs: this.extractAttributes(node)
          });

          // 递归序列化子节点
          let innerContent = '';
          const children = node.childNodes || [];
          for (let i = 0; i < children.length; i++) {
            innerContent += this.serializeNode(children[i]);
          }

          return `${openTag}${innerContent}${closeTag}`;
        }

        // 其他元素节点：递归序列化子节点
        let content = '';
        const children = node.childNodes || [];
        for (let i = 0; i < children.length; i++) {
          content += this.serializeNode(children[i]);
        }
        return content;
      }

      // 处理文本节点
      if (node.nodeType === TEXT_NODE) {
        return this.serializeTextContent(node.textContent);
      }

      return '';
    }

    /**
     * 序列化翻译单元
     * @param {import('./types.js').TranslationUnit} unit
     * @returns {{text: string, placeholderMap: Map<string, any>}}
     */
    serializeUnit(unit) {
      let text = '';
      const nodes = unit.nodes || [];
      for (let i = 0; i < nodes.length; i++) {
        text += this.serializeNode(nodes[i]);
      }
      return {
        text,
        placeholderMap: new Map(this.map)
      };
    }

    /**
     * 获取当前占位符映射表
     * @returns {Map<string, any>}
     */
    getPlaceholderMap() {
      return new Map(this.map);
    }

    /**
     * 重置管理器
     */
    reset() {
      this.counter = 0;
      this.map.clear();
    }

    /**
     * @param {string} tagName
     * @returns {boolean}
     * @private
     */
    isAtomicNode(tagName) {
      const atomicTags = ['img', 'video', 'audio', 'source', 'track', 'picture'];
      return atomicTags.includes(tagName);
    }

    /**
     * @param {string} tagName
     * @returns {boolean}
     * @private
     */
    isInlineNode(tagName) {
      const inlineTags = [
        'span', 'a', 'b', 'i', 'em', 'strong', 'u',
        'code', 'small', 'sub', 'sup', 'mark', 'abbr',
        'cite', 'dfn', 'kbd', 'samp', 'var', 'br'
      ];
      return inlineTags.includes(tagName);
    }

    /**
     * 提取节点属性
     * @param {Node} node
     * @returns {Object}
     * @private
     */
    extractAttributes(node) {
      const attrs = {};
      if (node.attributes) {
        for (let i = 0; i < node.attributes.length; i++) {
          const attr = node.attributes[i];
          attrs[attr.name] = attr.value;
        }
      }
      return attrs;
    }

    /**
     * 序列化文本内容
     * HTML 实体由 jsdom/原生 DOM 自动处理，无需手动占位符化
     * @param {string} text
     * @returns {string}
     * @private
     */
    serializeTextContent(text) {
      if (!text) return '';
      return text;
    }
  }

  /**
   * @file parser-walker.js
   * @description HTML 解析与可翻译叶子块元素提取。
   *              逻辑与 html-translator 保持一致，DOM 操作通过 dom-environment.js 抽象层，
   *              浏览器使用原生 DOMParser，Node.js 使用 jsdom。
   */


  /**
   * 提取可翻译的叶子块元素列表
   * 每个元素代表一个独立的翻译单元
   *
   * @param {Document} document
   * @returns {{element: Element, text: string, serialized: string, placeholderMap: Map}[]}
   */
  function extractTranslatableElements(document) {
    const elements = [];
    // 共享 PlaceholderManager，保证所有单元的占位符 ID 全局唯一
    const sharedManager = new PlaceholderManager();

    function walk(node) {
      if (!node) return;

      if (node.nodeType === ELEMENT_NODE) {
        const tagName = (node.tagName || '').toLowerCase();

        // SKIP 类别：整棵子树跳过
        if (NODE_CATEGORIES.SKIP.has(tagName)) {
          return;
        }

        // BLOCK 元素：检查是否为叶子块
        if (NODE_CATEGORIES.BLOCK.has(tagName)) {
          if (isLeafBlock(node)) {
            const text = getDirectTextContent(node);
            if (text.trim().length > 0) {
              const serialized = sharedManager.serializeNode(node);
              elements.push({
                element: node,
                text,
                serialized: serialized && serialized.trim().length > 0 ? serialized : text,
                placeholderMap: new Map(sharedManager.map)
              });
            }
          } else {
            // 非叶子块：先提取混合内容（直接文本 + 行内元素），再递归子块
            const mixedWrapper = extractMixedContent(node, elements, sharedManager);
            const children = node.childNodes;
            if (children) {
              for (let i = 0; i < children.length; i++) {
                // 跳过 extractMixedContent 创建的 wrapper，避免重复生成翻译单元
                if (mixedWrapper && children[i] === mixedWrapper) continue;
                walk(children[i]);
              }
            }
            return;
          }
        }
      }

      // 递归遍历子节点
      const children = node.childNodes;
      if (children) {
        for (let i = 0; i < children.length; i++) {
          walk(children[i]);
        }
      }
    }

    const root = getEffectiveRoot(document);
    if (root) {
      walk(root);
    }

    // 用完整的 sharedManager map 回填每个单元，保证 LLM 跨单元混用占位符时仍能正确解析
    const completeMap = new Map(sharedManager.map);
    for (const elem of elements) {
      elem.placeholderMap = new Map(completeMap);
    }

    return elements;
  }

  /**
   * 判断是否为叶子块元素（不包含其他块级子元素）
   */
  function isLeafBlock(element) {
    const children = element.childNodes;
    if (!children) return true;

    for (let i = 0; i < children.length; i++) {
      const child = children[i];
      if (child.nodeType === ELEMENT_NODE) {
        const tagName = (child.tagName || '').toLowerCase();
        if (tagName === 'br') continue;
        if (NODE_CATEGORIES.BLOCK.has(tagName)) {
          return false;
        }
      }
    }
    return true;
  }

  /**
   * 获取元素的直接文本内容（包含内联标签的文本）
   */
  function getDirectTextContent(element) {
    let text = '';
    const children = element.childNodes;
    if (!children) return text;

    for (let i = 0; i < children.length; i++) {
      const child = children[i];
      if (child.nodeType === TEXT_NODE) {
        text += child.textContent;
      } else if (child.nodeType === ELEMENT_NODE) {
        const tagName = (child.tagName || '').toLowerCase();
        if (NODE_CATEGORIES.INLINE.has(tagName)) {
          text += child.textContent;
        }
      }
    }
    return text;
  }

  /**
   * 从非叶子块元素中提取混合内容（直接文本节点和行内元素）
   * 当一个块级元素同时包含文本和子块级元素时，
   * 将非块级子节点包裹到一个 <span> 中作为独立的翻译单元
   */
  function extractMixedContent(element, elements, sharedManager) {
    const children = element.childNodes;
    if (!children) return null;

    const nonBlockNodes = [];
    let hasNonBlockText = false;

    for (let i = 0; i < children.length; i++) {
      const child = children[i];
      if (child.nodeType === TEXT_NODE) {
        nonBlockNodes.push(child);
        if (child.textContent.trim().length > 0) hasNonBlockText = true;
      } else if (child.nodeType === ELEMENT_NODE) {
        const tag = (child.tagName || '').toLowerCase();
        if (!NODE_CATEGORIES.BLOCK.has(tag) && !NODE_CATEGORIES.SKIP.has(tag)) {
          nonBlockNodes.push(child);
          if (child.textContent.trim().length > 0) hasNonBlockText = true;
        }
      }
    }

    if (!hasNonBlockText || nonBlockNodes.length === 0) return null;

    // 创建包裹 span，将非块级节点移入其中
    const ownerDoc = element.ownerDocument || element;
    const wrapper = createElement(ownerDoc, 'span');
    if (!wrapper) return null;

    const insertBefore = nonBlockNodes[0];
    try {
      element.insertBefore(wrapper, insertBefore);
    } catch (_err) {
      return null;
    }

    for (const n of nonBlockNodes) {
      try {
        wrapper.appendChild(n);
      } catch (_err) {
        // 忽略个别节点迁移失败
      }
    }

    const text = getDirectTextContent(wrapper);
    if (text.trim().length > 0) {
      const manager = sharedManager || new PlaceholderManager();
      const serialized = manager.serializeNode(wrapper);
      elements.push({
        element: wrapper,
        text,
        serialized: serialized && serialized.trim().length > 0 ? serialized : text,
        placeholderMap: new Map(manager.map)
      });
    }

    return wrapper;
  }

  /**
   * 兼容旧 API
   * @param {Document} document
   */
  function extractTranslationUnits(document) {
    const elements = extractTranslatableElements(document);
    return elements.map((item, index) => ({
      id: `unit_${index + 1}`,
      text: item.text,
      placeholderMap: new Map(),
      nodes: [item.element],
      element: item.element
    }));
  }

  /**
   * @file deserializer.js
   * @description 将译文 + 占位符映射还原为原始 DOM 结构。
   *              采用自底向上策略，从最深层嵌套开始逐层恢复原始标签。
   *              API 与 html-translator 完全一致：restoreTranslation(translatedText, placeholderMap)
   */


  /**
   * 将译文和占位符映射还原为原始 DOM 结构
   *
   * @param {string} translatedText - 翻译后的文本（含占位符）
   * @param {Map<string, any>} placeholderMap - 占位符 ID 到原始内容的映射
   * @returns {string} 还原后的 HTML 字符串
   */
  function restoreTranslation(translatedText, placeholderMap) {
    if (!translatedText || typeof translatedText !== 'string') {
      return '';
    }

    if (!placeholderMap || placeholderMap.size === 0) {
      return translatedText;
    }

    // 步骤0: 归一化 LLM 破坏的占位符格式
    let result = normalizePlaceholders(translatedText, placeholderMap);

    // 步骤1: 还原标签占位符 <__T{n}>content</__T{n}> → 原始标签
    // 按 ID 数字从大到小排序（自底向上，深层先处理）
    const tagEntries = [];
    const atomEntries = [];

    for (const [placeholderId, placeholderInfo] of placeholderMap.entries()) {
      if (placeholderInfo && typeof placeholderInfo === 'object' && placeholderInfo.tag) {
        tagEntries.push({ id: placeholderId, info: placeholderInfo });
      } else {
        atomEntries.push({ id: placeholderId, content: placeholderInfo });
      }
    }

    // 标签占位符按 ID 数字降序排列
    tagEntries.sort((entryA, entryB) => {
      const numA = parseInt(entryA.id.replace(PLACEHOLDER_PREFIXES.TAG, ''), 10) || 0;
      const numB = parseInt(entryB.id.replace(PLACEHOLDER_PREFIXES.TAG, ''), 10) || 0;
      return numB - numA;
    });

    // 还原每个标签占位符
    for (const { id, info } of tagEntries) {
      const openTagRegex = new RegExp(`<${escapeRegExp(id)}>`, 'g');
      new RegExp(`</${escapeRegExp(id)}>`, 'g');

      if (openTagRegex.test(result)) {
        let attrsString = '';
        if (info.attrs && typeof info.attrs === 'object') {
          attrsString = Object.entries(info.attrs)
            .map(([attrName, attrValue]) => `${attrName}="${escapeHtmlAttr(attrValue)}"`)
            .join(' ');
        }

        const openReplacement = attrsString ? `<${info.tag} ${attrsString}>` : `<${info.tag}>`;
        const closeReplacement = `</${info.tag}>`;

        // 注意：上面的 test 已经消耗了 lastIndex，需重置或使用新的正则
        result = result.replace(new RegExp(`<${escapeRegExp(id)}>`, 'g'), openReplacement);
        result = result.replace(new RegExp(`</${escapeRegExp(id)}>`, 'g'), closeReplacement);
      }
    }

    // 步骤2: 还原原子/实体占位符 {{__A/E/R{n}}} → 原始内容
    for (const { id, content } of atomEntries) {
      if (result.includes(id)) {
        result = result.split(id).join(String(content));
      }
      // 兼容旧版格式 {{__A1__}}
      const legacyId = id.replace('}}', '__}}');
      if (legacyId !== id && result.includes(legacyId)) {
        result = result.split(legacyId).join(String(content));
      }
    }

    // 步骤3: 最终清理 - 消除所有残留的占位符格式
    // 3a: 清理残留的 TAG 占位符标签
    result = result.replace(/<\/?\s*_?_\s*T\s*\d[\s\d]*>/g, '');
    // 3b: 清理残留的 HTML 实体编码的 TAG 占位符
    result = result.replace(/&lt;\/?\s*_?_\s*T\s*\d[\s\d]*&gt;/gi, '');
    // 3c: 清理残留的 ATOM 占位符（替换为 <br>）
    result = result.replace(/\{\{?\s*_?_\s*[AER]\s*\d[\s\d]*\}\}?/g, '<br>');

    return result;
  }

  /**
   * 归一化 LLM 翻译后破坏的占位符格式
   *
   * 修复模式：
   * 1. 标签占位符中间插入空格：<__ T3>、<__ T4 9>
   * 2. 原子占位符花括号丢失或插入空格：{__A13}}、{{ __A13 }}
   * 3. 相邻占位符粘连
   * 4. HTML 实体转义的占位符：&lt;__T16&gt;
   * 5. 全角花括号
   *
   * @param {string} text
   * @param {Map<string, any>} placeholderMap
   * @returns {string}
   * @private
   */
  function normalizePlaceholders(text, placeholderMap) {
    let result = text;

    // 阶段0a: 还原 HTML 实体转义的尖括号
    result = result.replace(/&lt;(\/?\s*__\s*T\s*\d)/gi, '<$1');
    result = result.replace(/(__\s*T\s*\d[\s\d]*)&gt;/gi, '$1>');

    // 阶段0b: 全角花括号转半角
    result = result.replace(/[\uff5b]/g, '{');
    result = result.replace(/[\uff5d]/g, '}');

    // 阶段0c: 花括号内丢失前缀（如 {{14}} → {{__A14}}）
    result = result.replace(/\{\{(\d+)\}\}/g, (match, num) => {
      for (const prefix of ['A', 'E', 'R']) {
        const key = `{{__${prefix}${num}}}`;
        if (placeholderMap.has(key)) return key;
      }
      return '<br>';
    });

    // 阶段1: TAG 占位符空格归一化
    result = result.replace(
      /<(\/?)\s*_?_\s*T\s*(\d[\s\d]*)>/g,
      (match, slash, digits) => `<${slash}__T${digits.replace(/\s+/g, '')}>`
    );

    // 阶段2: ATOM/ENT/TERM 占位符花括号归一化
    result = result.replace(
      /\{\{?\{?\s*_?_\s*([AER])\s*(\d[\s\d]*?)\s*\}\}?\}?/g,
      (match, typeChar, digits) => {
        const normalizedDigits = digits.replace(/\s+/g, '');
        return `{{__${typeChar}${normalizedDigits}}}`;
      }
    );

    return result;
  }

  /**
   * 转义正则表达式特殊字符
   * @param {string} string
   * @returns {string}
   * @private
   */
  function escapeRegExp(string) {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  /**
   * 转义 HTML 属性值
   * @param {string} value
   * @returns {string}
   * @private
   */
  function escapeHtmlAttr(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  /**
   * @file lru-cache.js
   * @description 原生 JS 实现的 LRU (Least Recently Used) 缓存。
   *              利用 Map 维护插入顺序的特性，在访问/写入时删除并重新插入以更新顺序。
   *              无外部依赖。
   */

  /**
   * LRU 缓存实现
   * @template K, V
   */
  class LRUCache {
    /**
     * @param {Object} [options]
     * @param {number} [options.max=1000] 最大条目数
     * @param {number} [options.ttl=0] 过期时间（毫秒），0 表示不过期
     */
    constructor(options = {}) {
      const { max = 1000, ttl = 0 } = options;
      this.max = max;
      this.ttl = ttl;
      /** @type {Map<K, {value: V, expire: number}>} */
      this._map = new Map();
    }

    /**
     * 读取缓存
     * @param {K} key
     * @returns {V | undefined}
     */
    get(key) {
      const entry = this._map.get(key);
      if (entry === undefined) {
        return undefined;
      }
      // TTL 检查
      if (this.ttl > 0 && Date.now() > entry.expire) {
        this._map.delete(key);
        return undefined;
      }
      // 命中后重新插入到 Map 末尾（最近使用）
      this._map.delete(key);
      this._map.set(key, entry);
      return entry.value;
    }

    /**
     * 写入缓存
     * @param {K} key
     * @param {V} value
     */
    set(key, value) {
      // 已存在则先删除，保证顺序
      if (this._map.has(key)) {
        this._map.delete(key);
      } else if (this._map.size >= this.max) {
        // 超过容量，淘汰 Map 中最先插入的 key（最久未使用）
        const oldestKey = this._map.keys().next().value;
        this._map.delete(oldestKey);
      }
      const expire = this.ttl > 0 ? Date.now() + this.ttl : 0;
      this._map.set(key, { value, expire });
    }

    /**
     * @param {K} key
     * @returns {boolean}
     */
    has(key) {
      const entry = this._map.get(key);
      if (entry === undefined) return false;
      if (this.ttl > 0 && Date.now() > entry.expire) {
        this._map.delete(key);
        return false;
      }
      return true;
    }

    /**
     * @param {K} key
     */
    delete(key) {
      return this._map.delete(key);
    }

    clear() {
      this._map.clear();
    }

    /** @returns {number} */
    get size() {
      return this._map.size;
    }
  }

  /**
   * @file batch-queue.js
   * @description 自定义批量翻译队列：并发控制 + LRU 缓存 + 贪心分批。
   *              不依赖 p-queue，使用原生 Promise + 简单的运行计数实现并发限制。
   */


  /**
   * 翻译批量请求队列管理器
   */
  class TranslationBatchQueue {
    /**
     * @param {Object} [options]
     * @param {number} [options.concurrency=3] 最大并发数
     * @param {number} [options.batchSize=10] 每批最大文本数量
     * @param {number} [options.batchLength=10000] 每批最大字符长度
     * @param {number} [options.cacheMax=1000] 缓存最大条目数
     * @param {number} [options.cacheTTL=3600000] 缓存过期时间（毫秒），默认 1 小时
     */
    constructor(options = {}) {
      const {
        concurrency = 3,
        batchSize = 10,
        batchLength = 10000,
        cacheMax = 1000,
        cacheTTL = 3600000
      } = options;

      this.concurrency = concurrency;
      this.batchSize = batchSize;
      this.batchLength = batchLength;

      /** @type {Array<() => Promise<void>>} */
      this._pending = [];
      this._running = 0;

      this.cache = new LRUCache({ max: cacheMax, ttl: cacheTTL });

      this.stats = {
        totalRequests: 0,
        cacheHits: 0,
        cacheMisses: 0
      };
    }

    /**
     * 更新批量配置（运行时动态调整）
     * @param {Object} options
     * @param {number} [options.batchSize] 每批最大文本数量
     * @param {number} [options.batchLength] 每批最大字符长度
     * @param {number} [options.concurrency] 最大并发数
     */
    setBatchOptions(options = {}) {
      if (options.batchSize !== undefined) this.batchSize = options.batchSize;
      if (options.batchLength !== undefined) this.batchLength = options.batchLength;
      if (options.concurrency !== undefined) this.concurrency = options.concurrency;
    }

    /**
     * 获取当前批量配置
     * @returns {{batchSize: number, batchLength: number, concurrency: number}}
     */
    getBatchOptions() {
      return {
        batchSize: this.batchSize,
        batchLength: this.batchLength,
        concurrency: this.concurrency
      };
    }

    /**
     * 将翻译任务加入队列
     * @param {string[]} texts - 待翻译的文本数组
     * @param {(texts: string[], options: Object) => Promise<string[]>} transApi - 翻译 API 函数
     * @param {Object} options - 翻译选项
     * @param {Object} [batchOptions] - 本次调用的批量配置覆盖
     * @param {number} [batchOptions.batchSize] 本次每批最大文本数量
     * @param {number} [batchOptions.batchLength] 本次每批最大字符长度
     * @returns {Promise<string[]>}
     */
    async enqueue(texts, transApi, options, batchOptions) {
      if (!texts || texts.length === 0) {
        return [];
      }

      this.stats.totalRequests += texts.length;

      // 步骤1: 检查缓存，分离命中与未命中
      const cachedResults = new Array(texts.length);
      const uncachedTexts = [];
      const uncachedIndices = [];

      for (let i = 0; i < texts.length; i++) {
        const text = texts[i];
        const cacheKey = this.generateCacheKey(text, options);
        const cached = this.cache.get(cacheKey);

        if (cached !== undefined) {
          this.stats.cacheHits++;
          cachedResults[i] = cached;
        } else {
          this.stats.cacheMisses++;
          uncachedTexts.push(text);
          uncachedIndices.push(i);
        }
      }

      // 全部命中缓存，直接返回
      if (uncachedTexts.length === 0) {
        return cachedResults;
      }

      // 步骤2: 分批处理未命中的文本（支持 per-call 覆盖）
      const batches = this.createBatches(uncachedTexts, batchOptions);

      // 步骤3: 通过并发限制器提交各批次
      const batchPromises = batches.map((batch) => {
        return this._runWithConcurrency(async () => {
          try {
            const translatedBatch = await transApi(batch, options);
            // 写入缓存
            for (let i = 0; i < batch.length; i++) {
              const cacheKey = this.generateCacheKey(batch[i], options);
              this.cache.set(cacheKey, translatedBatch[i]);
            }
            return translatedBatch;
          } catch (error) {
            console.error('Translation batch failed:', error);
            // 降级：返回原文
            return batch;
          }
        });
      });

      const batchResults = await Promise.all(batchPromises);
      const flatResults = batchResults.flat();

      // 步骤4: 合并结果到正确位置
      const finalResults = cachedResults.slice();
      let flatIndex = 0;
      for (let i = 0; i < uncachedIndices.length; i++) {
        finalResults[uncachedIndices[i]] = flatResults[flatIndex++];
      }

      return finalResults;
    }

    /**
     * 通过并发限制器执行任务
     * @param {() => Promise<*>} task
     * @returns {Promise<*>}
     * @private
     */
    _runWithConcurrency(task) {
      return new Promise((resolve, reject) => {
        const run = async () => {
          this._running++;
          try {
            const result = await task();
            resolve(result);
          } catch (err) {
            reject(err);
          } finally {
            this._running--;
            this._drain();
          }
        };

        if (this._running < this.concurrency) {
          run();
        } else {
          this._pending.push(run);
        }
      });
    }

    /**
     * 排空等待队列
     * @private
     */
    _drain() {
      while (this._pending.length > 0 && this._running < this.concurrency) {
        const next = this._pending.shift();
        next();
      }
    }

    /**
     * 生成缓存键
     * @param {string} text
     * @param {Object} options
     * @returns {string}
     */
    generateCacheKey(text, options) {
      const parts = [text];
      if (options && options.targetLang) parts.push(options.targetLang);
      if (options && options.sourceLang) parts.push(options.sourceLang);
      return parts.join('|');
    }

    /**
     * 贪心策略分批
     * @param {string[]} texts
     * @param {Object} [overrides] - 可选的批量配置覆盖
     * @param {number} [overrides.batchSize] 每批最大文本数量
     * @param {number} [overrides.batchLength] 每批最大字符长度
     * @returns {string[][]}
     */
    createBatches(texts, overrides) {
      const batchSize = (overrides && overrides.batchSize) || this.batchSize;
      const batchLength = (overrides && overrides.batchLength) || this.batchLength;
      const batches = [];
      let currentBatch = [];
      let currentLength = 0;

      for (const text of texts) {
        const textLength = text.length;
        if (
          currentBatch.length >= batchSize ||
          (currentLength + textLength > batchLength && currentBatch.length > 0)
        ) {
          batches.push(currentBatch);
          currentBatch = [];
          currentLength = 0;
        }
        currentBatch.push(text);
        currentLength += textLength;
      }

      if (currentBatch.length > 0) {
        batches.push(currentBatch);
      }

      return batches;
    }

    /**
     * 获取缓存统计信息
     * @returns {{size: number, hitRate: number}}
     */
    getCacheStats() {
      const total = this.stats.cacheHits + this.stats.cacheMisses;
      const hitRate = total > 0 ? this.stats.cacheHits / total : 0;
      return {
        size: this.cache.size,
        hitRate: Math.round(hitRate * 100) / 100
      };
    }

    /**
     * 清空缓存
     */
    clearCache() {
      this.cache.clear();
      this.stats.cacheHits = 0;
      this.stats.cacheMisses = 0;
    }

    /**
     * 销毁队列和缓存
     */
    destroy() {
      this._pending = [];
      this._running = 0;
      this.cache.clear();
      this.stats = {
        totalRequests: 0,
        cacheHits: 0,
        cacheMisses: 0
      };
    }
  }

  /**
   * @file style-injector.js
   * @description 原生 CSS 注入（替代 html-translator 中的 goober 依赖）。
   *              支持自定义样式配置，用户可通过 options.style 精确控制译文外观。
   */

  /**
   * 默认样式配置
   * 用户可通过 translate(html, api, { style: {...} }) 覆盖任意字段
   */
  const DEFAULT_STYLE_CONFIG = {
    /** 译文文字样式 */
    target: {
      color: '#0066cc',
      fontSize: 'inherit',
      fontWeight: 'normal',
      fontStyle: 'normal',
      backgroundColor: 'rgba(0, 102, 204, 0.06)',
      padding: '2px 6px',
      borderRadius: '3px',
      textDecoration: 'none'
    },
    /** 分隔符样式 */
    separator: {
      display: 'block',
      height: '1px',
      backgroundColor: '#d0d7de',
      margin: '6px 0',
      borderStyle: 'none',
      borderWidth: '0'
    },
    /** 译文容器（kt-target-wrapper）样式 */
    wrapper: {
      margin: '6px 0',
      padding: '0'
    },
    /** 原文样式（通常不需要自定义） */
    source: {
      color: 'inherit',
      fontSize: 'inherit',
      fontWeight: 'inherit'
    },
    /** 自定义 CSS（优先级最高，会追加到生成的 CSS 末尾） */
    customCSS: ''
  };

  /**
   * 深度合并两个对象（用于合并用户样式配置与默认配置）
   * @param {Object} defaults
   * @param {Object} overrides
   * @returns {Object}
   */
  function mergeConfig(defaults, overrides) {
    if (!overrides) return defaults;
    const result = { ...defaults };
    for (const key of Object.keys(overrides)) {
      if (
        overrides[key] &&
        typeof overrides[key] === 'object' &&
        !Array.isArray(overrides[key]) &&
        defaults[key] &&
        typeof defaults[key] === 'object'
      ) {
        result[key] = mergeConfig(defaults[key], overrides[key]);
      } else {
        result[key] = overrides[key];
      }
    }
    return result;
  }

  /**
   * 合并用户样式配置与默认配置
   * @param {Object} [userConfig]
   * @returns {Object}
   */
  function mergeStyleConfig(userConfig) {
    return mergeConfig(DEFAULT_STYLE_CONFIG, userConfig);
  }

  /**
   * 将样式对象转换为 CSS 声明字符串
   * @param {Object} styleObj
   * @returns {string}
   */
  function styleObjToCSS(styleObj) {
    return Object.entries(styleObj)
      .filter(([, value]) => value !== undefined && value !== null && value !== '')
      .map(([prop, value]) => {
        // camelCase → kebab-case
        const cssProp = prop.replace(/[A-Z]/g, m => '-' + m.toLowerCase());
        return `  ${cssProp}: ${value};`;
      })
      .join('\n');
  }

  /**
   * 根据样式配置生成完整的 CSS 字符串
   * @param {Object} [userConfig] - 用户自定义样式配置
   * @returns {string}
   */
  function generateTranslationCSS(userConfig) {
    const config = mergeStyleConfig(userConfig);

    let css = '';

    // 译文容器
    if (config.wrapper && Object.keys(config.wrapper).length > 0) {
      css += `.kt-target-wrapper {\n${styleObjToCSS(config.wrapper)}\n}\n`;
    }

    // 原文
    if (config.source && Object.keys(config.source).length > 0) {
      css += `.kt-source {\n${styleObjToCSS(config.source)}\n}\n`;
    }

    // 译文
    if (config.target && Object.keys(config.target).length > 0) {
      css += `.kt-target {\n${styleObjToCSS(config.target)}\n}\n`;
    }

    // 分隔符
    if (config.separator && Object.keys(config.separator).length > 0) {
      css += `.kt-separator {\n${styleObjToCSS(config.separator)}\n}\n`;
    }

    // 翻译单元基础样式
    css += `.kt-trans-unit {\n  margin: 8px 0;\n  padding: 4px 0;\n  line-height: 1.6;\n}\n`;

    // 三态切换（不可自定义，保证功能正常）
    css += `[data-kt-mode="original"] .kt-target,
[data-kt-mode="original"] .kt-target-wrapper,
[data-kt-mode="original"] .kt-separator { display: none !important; }

[data-kt-mode="translated"] .kt-source,
[data-kt-mode="translated"] .kt-separator { display: none !important; }
`;

    // 用户自定义 CSS（优先级最高）
    if (config.customCSS) {
      css += '\n/* User custom CSS */\n' + config.customCSS + '\n';
    }

    return css;
  }

  /** @type {boolean} */
  let _stylesInjected = false;

  /**
   * 注入翻译相关的 CSS 样式到 document.head 或指定容器
   *
   * @param {HTMLElement|ShadowRoot} [target] - 目标容器元素或 ShadowRoot
   * @param {Object} [styleConfig] - 自定义样式配置
   * @returns {string} 注入的 CSS 文本
   */
  function injectTranslationStyles(target, styleConfig) {
    const css = generateTranslationCSS(styleConfig);

    // 浏览器环境：注入到 document.head 或 target 容器
    if (typeof document !== 'undefined') {
      // 如果提供了自定义配置，每次都创建新的 style 元素（支持运行时修改）
      // 如果没有自定义配置且已注入过，跳过
      if (!styleConfig && _stylesInjected && !target) {
        return css;
      }

      const styleElement = document.createElement('style');
      styleElement.setAttribute('data-mail-translator', 'true');
      styleElement.textContent = css;

      if (target && typeof target.appendChild === 'function') {
        target.appendChild(styleElement);
      } else if (document.head) {
        document.head.appendChild(styleElement);
      }
    }

    if (!styleConfig) {
      _stylesInjected = true;
    }

    return css;
  }

  /**
   * 获取原始 CSS 文本（用于自定义注入场景）
   * @param {Object} [styleConfig]
   * @returns {string}
   */
  function getTranslationCSSText(styleConfig) {
    return generateTranslationCSS(styleConfig);
  }

  /**
   * 生成内联 <style> 标签字符串（用于将样式嵌入到 HTML 输出中）
   * @param {Object} [styleConfig]
   * @returns {string}
   */
  function getInlineStyleTag(styleConfig) {
    const css = generateTranslationCSS(styleConfig);
    return `<style data-mail-translator="true">\n${css}\n</style>`;
  }

  /**
   * @file mode-manager.js
   * @description 翻译结果管理器：三态切换、元数据访问、沉浸式双语 HTML 构建。
   *              支持自定义译文样式，getHTML('bilingual') 返回自包含的 HTML（含内联样式）。
   */


  /**
   * 翻译结果管理器
   * 支持三态切换、自定义样式和数据访问
   */
  class TranslationResult {
    /**
     * @param {string} originalHTML - 原始 HTML
     * @param {string} translatedHTML - 翻译后的 HTML
     * @param {string} bilingualHTML - 双语对照 HTML
     * @param {Object} metadata - 翻译元数据
     * @param {Object} [styleConfig] - 自定义样式配置
     */
    constructor(originalHTML, translatedHTML, bilingualHTML, metadata, styleConfig) {
      this.originalHTML = originalHTML;
      this.translatedHTML = translatedHTML;
      this._bilingualHTML = bilingualHTML;
      this.metadata = metadata;
      /** @type {'original' | 'bilingual' | 'translated'} */
      this.currentMode = 'bilingual';
      /** @type {Object} 样式配置 */
      this._styleConfig = styleConfig || null;

      // 浏览器环境下自动注入默认样式
      if (typeof document !== 'undefined') {
        try {
          injectTranslationStyles(null, this._styleConfig);
        } catch (_err) {
          // 注入失败不影响核心功能
        }
      }
    }

    /**
     * 获取指定模式的 HTML
     * - bilingual 模式返回自包含 HTML（含内联 <style> 标签）
     * - original / translated 模式返回纯 HTML
     *
     * @param {'original' | 'bilingual' | 'translated'} mode
     * @returns {string}
     */
    getHTML(mode) {
      const targetMode = mode || this.currentMode;
      switch (targetMode) {
        case 'original':
          return this.originalHTML;
        case 'translated':
          return this.translatedHTML;
        case 'bilingual':
          return this._getBilingualWithStyles();
        default:
          console.warn(`Unknown mode: ${mode}, fallback to bilingual`);
          return this._getBilingualWithStyles();
      }
    }

    /**
     * 获取带内联样式的双语 HTML（自包含）
     * @returns {string}
     * @private
     */
    _getBilingualWithStyles() {
      const styleTag = getInlineStyleTag(this._styleConfig);
      return styleTag + '\n' + this._bilingualHTML;
    }

    /**
     * 获取不带内联样式的双语 HTML（原始内容）
     * 适用于已通过 injectTranslationStyles() 注入样式的场景
     * @returns {string}
     */
    getBilingualHTMLRaw() {
      return this._bilingualHTML;
    }

    /**
     * 设置当前模式并返回对应 HTML
     * @param {'original' | 'bilingual' | 'translated'} mode
     * @returns {string}
     */
    setMode(mode) {
      if (!['original', 'bilingual', 'translated'].includes(mode)) {
        console.warn(`Invalid mode: ${mode}, keeping current mode`);
        return this.getHTML(this.currentMode);
      }
      this.currentMode = mode;
      return this.getHTML(mode);
    }

    /**
     * 获取当前模式
     * @returns {'original' | 'bilingual' | 'translated'}
     */
    getCurrentMode() {
      return this.currentMode;
    }

    /**
     * 获取翻译元数据
     * @returns {Object}
     */
    getMetadata() {
      return this.metadata;
    }

    /**
     * 获取当前样式配置
     * @returns {Object}
     */
    getStyle() {
      return mergeStyleConfig(this._styleConfig);
    }

    /**
     * 更新样式配置（运行时修改）
     * 下次调用 getHTML('bilingual') 将使用新样式
     *
     * @param {Object} styleConfig - 新的样式配置（会与默认配置合并）
     * @returns {string} 更新后的双语 HTML（含内联样式）
     */
    setStyle(styleConfig) {
      this._styleConfig = styleConfig || null;
      // 浏览器环境下重新注入样式
      if (typeof document !== 'undefined') {
        try {
          injectTranslationStyles(null, this._styleConfig);
        } catch (_err) {
          // 注入失败不影响核心功能
        }
      }
      return this.getHTML('bilingual');
    }

    /**
     * 获取当前样式生成的 CSS 文本
     * @returns {string}
     */
    getCSS() {
      return generateTranslationCSS(this._styleConfig);
    }

    /**
     * 销毁实例，释放资源
     */
    destroy() {
      this.originalHTML = null;
      this.translatedHTML = null;
      this._bilingualHTML = null;
      this.metadata = null;
      this._styleConfig = null;
    }
  }

  /**
   * 构建单个元素的沉浸式双语 HTML
   * 将译文以 wrapper 形式嵌入到原文元素内部
   *
   * @param {string} originalInnerHTML
   * @param {string} translatedInnerHTML
   * @param {string} tagName - 原始元素标签名
   * @returns {string}
   */
  function buildElementBilingualHTML(originalInnerHTML, translatedInnerHTML, tagName) {
    if (!originalInnerHTML || !translatedInnerHTML) {
      return originalInnerHTML || translatedInnerHTML || '';
    }
    // 沉浸式结构：原文保留 + 译文以 kt-target-wrapper 嵌入末尾
    // 使用 div 作为分隔符（比 br 更容易自定义样式：高度、颜色、边框等）
    return `${originalInnerHTML}<div class="kt-target-wrapper">` +
      `<div class="kt-separator"></div>` +
      `<span class="kt-target">${translatedInnerHTML}</span>` +
      `</div>`;
  }

  /**
   * 构建整段双语对照 HTML（降级用）
   *
   * @param {string} originalHTML
   * @param {string} translatedHTML
   * @returns {string}
   */
  function buildBilingualHTML(originalHTML, translatedHTML) {
    if (!originalHTML || !translatedHTML) {
      return originalHTML || translatedHTML || '';
    }
    return `<div class="kt-trans-unit" data-kt-mode="bilingual">` +
      `<div class="kt-source">${originalHTML}</div>` +
      `<div class="kt-separator"></div>` +
      `<div class="kt-target">${translatedHTML}</div>` +
      `</div>`;
  }

  /**
   * @file translate.js
   * @description 核心翻译入口函数 translate(html, transApi, options)。
   *              采用 DOM patching 方式：在原始 DOM 上替换文本后序列化整个 DOM，
   *              构建原文/双语/译文三种模式的 HTML。
   *              API 与 html-translator 完全一致。
   */


  // 全局批量翻译队列实例（单例）
  // 用户可通过 translate() 的 options.batch 传入配置，或直接调用 globalBatchQueue.setBatchOptions()
  const globalBatchQueue = new TranslationBatchQueue();

  /**
   * 核心翻译入口函数
   *
   * @param {string} html - 待翻译的原始 HTML 字符串
   * @param {import('./types.js').TransApi} transApi - 翻译 API 适配器对象
   * @param {import('./types.js').TranslateOptions} [options] - 翻译选项
   * @returns {Promise<TranslationResult>}
   */
  async function translate(html, transApi, options = {}) {
    const startTime = Date.now();

    if (!html || typeof html !== 'string') {
      return new TranslationResult('', '', '', {
        unitCount: 0,
        charCount: 0,
        apiCallCount: 0,
        duration: Date.now() - startTime,
        cacheHitRate: 0
      }, options.style);
    }

    if (!transApi || typeof transApi.translate !== 'function') {
      throw new Error('Invalid transApi: must be an object with a translate(texts, options) method');
    }

    try {
      // 步骤1: 清洗输入 HTML
      const cleanedHTML = sanitizeInput(html);

      // 步骤2: 解析为 DOM 文档
      const document = parseToDocument(cleanedHTML);

      // 步骤3: 提取可翻译的叶子块元素
      const translatableElements = extractTranslatableElements(document);

      // 没有可翻译内容，直接返回原文
      if (!translatableElements || translatableElements.length === 0) {
        const sanitizedOriginal = sanitizeOutput(cleanedHTML);
        return createFallbackResult(sanitizedOriginal, startTime, 0);
      }

      // 步骤4: 收集待翻译文本和占位符映射
      const textsToTranslate = [];
      const elementPlaceholderMaps = [];

      for (const item of translatableElements) {
        textsToTranslate.push(item.serialized);
        elementPlaceholderMaps.push(item.placeholderMap);
      }

      if (textsToTranslate.length === 0) {
        const sanitizedOriginal = sanitizeOutput(cleanedHTML);
        return createFallbackResult(sanitizedOriginal, startTime, translatableElements.length);
      }

      // 步骤5: 批量翻译
      const translateOptions = {
        targetLang: options.targetLang || 'en',
        sourceLang: options.sourceLang || 'auto',
        context: options.context,
        glossary: options.glossary
      };

      let translatedTexts;
      try {
        // 支持用户通过 options.batch 配置批量翻译参数（batchSize / batchLength）
        translatedTexts = await globalBatchQueue.enqueue(
          textsToTranslate,
          (texts, opts) => transApi.translate(texts, opts),
          translateOptions,
          options.batch
        );
      } catch (apiError) {
        console.error('Translation API call failed, falling back to original:', apiError);
        const sanitizedOriginal = sanitizeOutput(cleanedHTML);
        return createFallbackResult(sanitizedOriginal, startTime, translatableElements.length);
      }

      // 步骤6: DOM patching - 构建三种模式的 HTML
      const sanitizedOriginalHTML = sanitizeOutput(serializeDocument(document));

      // 保存每个元素的原始 innerHTML，用于双语模式重建
      const savedOriginalInnerHTMLs = translatableElements.map(item => item.element.innerHTML);

      // 步骤7: 构建译文模式 HTML
      for (let i = 0; i < translatableElements.length; i++) {
        const element = translatableElements[i].element;
        const translatedText = translatedTexts[i];
        const placeholderMap = elementPlaceholderMaps[i];

        const restoredHTML = restoreTranslation(translatedText, placeholderMap);
        try {
          element.innerHTML = restoredHTML;
        } catch (err) {
          console.warn('[mail-translator] Failed to patch element innerHTML:', err && err.message);
        }
      }

      const sanitizedTranslatedHTML = sanitizeOutput(serializeDocument(document));

      // 步骤8: 重新 patching 为双语模式
      for (let i = 0; i < translatableElements.length; i++) {
        const element = translatableElements[i].element;
        const translatedText = translatedTexts[i];
        const placeholderMap = elementPlaceholderMaps[i];

        const restoredHTML = restoreTranslation(translatedText, placeholderMap);
        const originalInnerHTML = savedOriginalInnerHTMLs[i];

        const bilingualContent = buildElementBilingualHTML(
          originalInnerHTML,
          restoredHTML,
          element.tagName
        );
        try {
          element.innerHTML = bilingualContent;
        } catch (err) {
          console.warn('[mail-translator] Failed to patch bilingual innerHTML:', err && err.message);
        }
      }

      const bilingualHTML = sanitizeOutput(serializeDocument(document));

      // 步骤9: 构建元数据
      const duration = Date.now() - startTime;
      const cacheStats = globalBatchQueue.getCacheStats();

      const metadata = {
        unitCount: translatableElements.length,
        charCount: textsToTranslate.reduce((sum, text) => sum + text.length, 0),
        apiCallCount: Math.ceil(textsToTranslate.length / globalBatchQueue.batchSize),
        duration,
        cacheHitRate: cacheStats.hitRate
      };

      return new TranslationResult(
        sanitizedOriginalHTML,
        sanitizedTranslatedHTML,
        bilingualHTML,
        metadata,
        options.style
      );
    } catch (error) {
      console.error('Translation failed:', error);
      const sanitizedHTML = sanitizeOutput(html);
      return createFallbackResult(sanitizedHTML, startTime, 0, error.message, options.style);
    }
  }

  /**
   * 创建降级/兜底的翻译结果
   */
  function createFallbackResult(html, startTime, unitCount, errorMessage, styleConfig) {
    const duration = Date.now() - startTime;

    const metadata = {
      unitCount,
      charCount: html.length,
      apiCallCount: 0,
      duration,
      cacheHitRate: 0
    };

    if (errorMessage) {
      metadata.error = errorMessage;
    }

    return new TranslationResult(
      html,
      html,
      buildBilingualHTML(html, html),
      metadata,
      styleConfig
    );
  }

  /**
   * @file src/builtin-apis.js
   * @description 内置翻译 API 适配器集合。
   *
   * 所有适配器都遵循 mail-translator 的 TransApi 接口：
   *   { name: string, async translate(texts: string[], options: {sourceLang, targetLang, ...}) => string[] }
   *
   * 包含两类适配器：
   *
   * A. 传统翻译 API（无需 API Key，浏览器直接调用）：
   *   1. Microsoft Edge Translate
   *   2. Tencent Transmart
   *
   * B. 大模型翻译 API（需 API Key，OpenAI 兼容格式）：
   *   3. 智谱 GLM-4-Flash          — 永久免费，无限调用，128K 上下文
   *   4. 讯飞星火 Spark Lite         — 永久免费，无限 Token
   *   5. 火山引擎豆包 Doubao Lite    — 每日 200 万 Tokens 刷新
   *   6. 阿里云百炼 Qwen-Turbo       — 每月 100 万 Tokens 永久免费
   *   7. DeepSeek V4-Flash           — 500 万+ Tokens 永久有效
   *   8. 百度千帆 ERNIE-Lite         — 永久免费，QPS 限速
   *   9. 腾讯云混元 Hunyuan-Lite     — 永久免费，不限 Token
   */

  // ============ 公共常量与语言映射 ============

  const DEFAULT_UA =
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36';

  /** 腾讯 Transmart 语言映射 */
  function tencentMap(code) {
    const m = { auto: 'auto', 'zh-CN': 'zh', 'zh-TW': 'zh', fi: 'fil' };
    return m[code] || code;
  }

  /** 微软语言映射 */
  function msMap(code) {
    if (code === 'auto') return '';
    if (code === 'zh-CN') return 'zh-Hans';
    if (code === 'zh-TW') return 'zh-Hant';
    return code;
  }

  // ============ 1. Microsoft Edge Translate ============

  let _msToken = null;
  let _msTokenExpire = 0;

  async function getMsToken() {
    // JWT Token 缓存 5 分钟
    const now = Date.now();
    if (_msToken && now < _msTokenExpire) {
      return _msToken;
    }
    const res = await fetch('https://edge.microsoft.com/translate/auth');
    if (!res.ok) {
      throw new Error(`Microsoft auth HTTP ${res.status}`);
    }
    _msToken = await res.text();
    _msTokenExpire = now + 5 * 60 * 1000;
    return _msToken;
  }

  const microsoftTransApi = {
    name: 'Microsoft Edge Translate',
    async translate(texts, options) {
      const from = msMap(options.sourceLang || 'auto');
      const to = msMap(options.targetLang || 'zh-CN');

      const token = await getMsToken();
      const params = new URLSearchParams({ 'api-version': '3.0' });
      if (from) params.set('from', from);
      params.set('to', to);
      const url = `https://api-edge.cognitive.microsofttranslator.com/translate?${params}`;

      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(texts.map(text => ({ Text: text })))
      });
      if (!res.ok) {
        throw new Error(`Microsoft Translate HTTP ${res.status}`);
      }
      const data = await res.json();
      // 真批量：每段返回一个 translations 数组
      return data.map(item =>
        (item.translations || []).map(tr => tr.text).join('')
      );
    }
  };

  // ============ 2. Tencent Transmart ============

  const tencentTransApi = {
    name: 'Tencent Transmart',
    async translate(texts, options) {
      const from = tencentMap(options.sourceLang || 'auto');
      const to = tencentMap(options.targetLang || 'zh-CN');

      const body = {
        header: {
          fn: 'auto_translation',
          client_key: 'browser-chrome-110.0.0-Mac OS-df4bd4c5-a65d-44b2-a40f-42f34f3535f2-1677486696487'
        },
        type: 'plain',
        model_category: 'normal',
        source: { text_list: texts, lang: from },
        target: { lang: to }
      };

      const res = await fetch('https://transmart.qq.com/api/imt', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': DEFAULT_UA,
          Referer: 'https://transmart.qq.com/zh-CN/index'
        },
        body: JSON.stringify(body)
      });
      if (!res.ok) {
        throw new Error(`Tencent Transmart HTTP ${res.status}`);
      }
      const data = await res.json();
      // 真批量：auto_translation 数组与输入一一对应
      return (data.auto_translation || []).map(t => t);
    }
  };

  // ============ 3. 通用 OpenAI 兼容 LLM 翻译适配器 ============

  /**
   * 构建翻译系统提示词
   * @param {string} sourceLang - 源语言
   * @param {string} targetLang - 目标语言
   * @param {Object} [options] - 额外选项
   * @param {Map<string, string>} [options.glossary] - 术语表
   * @returns {string}
   */
  function buildTranslationSystemPrompt(sourceLang, targetLang, options = {}) {
    const lines = [
      `You are a professional translator. Translate the following texts from ${sourceLang === 'auto' ? 'the source language (auto-detect)' : sourceLang} to ${targetLang}.`,
      'Rules:',
      '- Return a JSON array of translated strings, one for each input text.',
      '- Preserve any placeholders (e.g. __T0, __A1, __E2) exactly as they appear.',
      '- Keep HTML entities and inline tags intact.',
      '- Do not add explanations or extra text outside the JSON array.',
      '- If a text is empty or untranslatable, return it as-is.',
    ];

    if (options.glossary && options.glossary.size > 0) {
      lines.push('- Use the following glossary for consistent terminology:');
      for (const [src, tgt] of options.glossary) {
        lines.push(`  "${src}" → "${tgt}"`);
      }
    }

    return lines.join('\n');
  }

  /**
   * 解析 LLM 返回的文本为字符串数组。
   * 支持直接 JSON 数组、Markdown 代码块包裹的 JSON、以及纯文本回退。
   * @param {string} raw - LLM 返回的原始文本
   * @param {number} expectedLength - 期望的数组长度
   * @returns {string[]}
   */
  function parseLLMTranslationResponse(raw, expectedLength) {
    if (!raw || typeof raw !== 'string') {
      throw new Error('LLM returned empty response');
    }

    // 尝试直接解析 JSON
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.map(item => String(item));
      }
    } catch (_) { /* fall through */ }

    // 尝试提取 Markdown 代码块中的 JSON
    const codeBlockMatch = raw.match(/```(?:json)?\s*\n?([\s\S]*?)\n?```/);
    if (codeBlockMatch) {
      try {
        const parsed = JSON.parse(codeBlockMatch[1].trim());
        if (Array.isArray(parsed)) {
          return parsed.map(item => String(item));
        }
      } catch (_) { /* fall through */ }
    }

    // 尝试提取文本中的 JSON 数组
    const arrayMatch = raw.match(/\[[\s\S]*\]/);
    if (arrayMatch) {
      try {
        const parsed = JSON.parse(arrayMatch[0]);
        if (Array.isArray(parsed)) {
          return parsed.map(item => String(item));
        }
      } catch (_) { /* fall through */ }
    }

    // 回退：如果只有一条文本，整段作为翻译结果
    if (expectedLength === 1) {
      return [raw.trim()];
    }

    throw new Error(`Failed to parse LLM response as JSON array: ${raw.slice(0, 200)}`);
  }

  /**
   * 创建兼容 OpenAI Chat Completions API 的翻译适配器。
   * 适用于所有支持 OpenAI 兼容接口的大模型厂商。
   *
   * @param {Object} config
   * @param {string} config.name - 适配器名称
   * @param {string} config.baseUrl - API 基础地址（不含 /chat/completions）
   * @param {string} config.apiKey - API Key
   * @param {string} config.model - 模型名称/ID
   * @param {Object} [config.extraHeaders] - 额外的请求头
   * @param {Object} [config.extraBody] - 额外的请求体参数
   * @param {number} [config.temperature=0.3] - 温度参数
   * @param {Function} [config.langMap] - 语言代码映射函数
   * @returns {import('./types.js').TransApi & { name: string }}
   */
  function createOpenAICompatibleTransApi(config) {
    const {
      name,
      baseUrl,
      apiKey,
      model,
      extraHeaders = {},
      extraBody = {},
      temperature = 0.3,
      langMap = (code) => code
    } = config;

    if (!apiKey) {
      throw new Error(`[${name}] apiKey is required. Please provide your API key.`);
    }

    // 标准化 base URL：确保以 /chat/completions 结尾
    const endpoint = baseUrl.endsWith('/chat/completions')
      ? baseUrl
      : `${baseUrl.replace(/\/+$/, '')}/chat/completions`;

    return {
      name,
      async translate(texts, options = {}) {
        if (!texts || texts.length === 0) return [];

        const sourceLang = langMap(options.sourceLang || 'auto');
        const targetLang = langMap(options.targetLang || 'zh-CN');

        const systemPrompt = buildTranslationSystemPrompt(sourceLang, targetLang, options);

        // 将文本数组以编号列表形式发送，便于模型逐条翻译
        const userContent = texts.map((text, i) => `${i + 1}. ${text}`).join('\n');

        const body = {
          model,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userContent }
          ],
          temperature,
          stream: false,
          ...extraBody
        };

        const res = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`,
            ...extraHeaders
          },
          body: JSON.stringify(body)
        });

        if (!res.ok) {
          const errorText = await res.text().catch(() => '');
          throw new Error(`[${name}] HTTP ${res.status}: ${errorText.slice(0, 200)}`);
        }

        const data = await res.json();
        const content = data?.choices?.[0]?.message?.content;
        if (!content) {
          throw new Error(`[${name}] Empty response from model`);
        }

        return parseLLMTranslationResponse(content, texts.length);
      }
    };
  }

  // ============ 4. 智谱 GLM-4-Flash ============
  // 永久免费 | 无限调用 | 128K 上下文 | 30 并发
  // 官网: https://open.bigmodel.cn  |  注册: 手机号

  /**
   * 创建智谱 GLM-4-Flash 翻译适配器
   * @param {string} apiKey - 智谱 API Key (从 https://open.bigmodel.cn 获取)
   * @param {Object} [overrides] - 可选覆盖参数
   * @param {string} [overrides.model='glm-4-flash'] - 模型名称
   */
  function createZhipuTransApi(apiKey, overrides = {}) {
    return createOpenAICompatibleTransApi({
      name: 'Zhipu GLM-4-Flash',
      baseUrl: 'https://open.bigmodel.cn/api/paas/v4',
      apiKey,
      model: overrides.model || 'glm-4-flash',
      temperature: 0.3,
      ...overrides
    });
  }

  // ============ 5. 讯飞星火 Spark Lite ============
  // 永久免费 | 无限 Token | 2 QPS
  // 官网: https://xinghuo.xfyun.cn  |  注册: 实名认证

  /**
   * 创建讯飞星火翻译适配器
   * @param {string} apiKey - 讯飞星火 API Key (从 https://console.xfyun.cn 获取)
   * @param {Object} [overrides] - 可选覆盖参数
   * @param {string} [overrides.model='lite'] - 模型名称: lite(免费) / generalv3.5 / 4.0Ultra
   */
  function createSparkTransApi(apiKey, overrides = {}) {
    return createOpenAICompatibleTransApi({
      name: 'iFlytek Spark',
      baseUrl: 'https://spark-api-open.xf-yun.com/v1',
      apiKey,
      model: overrides.model || 'lite',
      temperature: 0.3,
      ...overrides
    });
  }

  // ============ 6. 火山引擎豆包 Doubao ============
  // 每日 200 万 Tokens 刷新 | Lite 模型免费
  // 官网: https://console.volcengine.com/ark  |  注册: 实名认证

  /**
   * 创建火山引擎豆包翻译适配器
   * @param {string} apiKey - 火山方舟 API Key (从 https://console.volcengine.com/ark 获取)
   * @param {Object} [overrides] - 可选覆盖参数
   * @param {string} overrides.model - 推理接入点 Endpoint ID (ep-xxx 格式，必须提供)
   */
  function createDoubaoTransApi(apiKey, overrides = {}) {
    if (!overrides.model) {
      throw new Error('[Doubao] model (Endpoint ID, e.g. ep-xxx) is required. Create an inference endpoint at https://console.volcengine.com/ark');
    }
    return createOpenAICompatibleTransApi({
      name: 'Doubao',
      baseUrl: 'https://ark.cn-beijing.volces.com/api/v3',
      apiKey,
      temperature: 0.3,
      ...overrides
    });
  }

  // ============ 7. 阿里云百炼 Qwen ============
  // Qwen-Turbo 每月 100 万 Tokens 永久免费 | 70+ 模型可选
  // 官网: https://bailian.console.aliyun.com  |  注册: 支付宝/淘宝

  /**
   * 创建阿里云百炼（通义千问）翻译适配器
   * @param {string} apiKey - 百炼 API Key (从 https://dashscope.console.aliyun.com 获取)
   * @param {Object} [overrides] - 可选覆盖参数
   * @param {string} [overrides.model='qwen-turbo'] - 模型名称: qwen-turbo(永久免费) / qwen-plus / qwen-max
   */
  function createQwenTransApi(apiKey, overrides = {}) {
    return createOpenAICompatibleTransApi({
      name: 'Alibaba Qwen',
      baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
      apiKey,
      model: overrides.model || 'qwen-turbo',
      temperature: 0.3,
      ...overrides
    });
  }

  // ============ 8. DeepSeek ============
  // 500 万+ Tokens 永久有效 | V4-Flash 轻量推理
  // 官网: https://platform.deepseek.com  |  注册: 手机号

  /**
   * 创建 DeepSeek 翻译适配器
   * @param {string} apiKey - DeepSeek API Key (从 https://platform.deepseek.com 获取)
   * @param {Object} [overrides] - 可选覆盖参数
   * @param {string} [overrides.model='deepseek-chat'] - 模型名称: deepseek-chat(V3) / deepseek-reasoner(R1)
   */
  function createDeepSeekTransApi(apiKey, overrides = {}) {
    return createOpenAICompatibleTransApi({
      name: 'DeepSeek',
      baseUrl: 'https://api.deepseek.com/v1',
      apiKey,
      model: overrides.model || 'deepseek-chat',
      temperature: 0.3,
      ...overrides
    });
  }

  // ============ 9. 百度千帆 ERNIE ============
  // ERNIE-Speed/Lite 永久免费 | QPS 限速 5-50 | 中文理解强
  // 官网: https://qianfan.baidubce.com  |  注册: 百度账号 + 实名认证

  /**
   * 创建百度千帆翻译适配器
   * @param {string} apiKey - 百度千帆 API Key (从 https://qianfan.baidubce.com 获取)
   * @param {Object} [overrides] - 可选覆盖参数
   * @param {string} [overrides.model='ernie-lite-8k'] - 模型名称: ernie-lite-8k(免费) / ernie-speed-128k(免费) / ernie-4.0-turbo-8k
   */
  function createBaiduTransApi(apiKey, overrides = {}) {
    return createOpenAICompatibleTransApi({
      name: 'Baidu ERNIE',
      baseUrl: 'https://qianfan.baidubce.com/v2',
      apiKey,
      model: overrides.model || 'ernie-lite-8k',
      temperature: 0.3,
      ...overrides
    });
  }

  // ============ 10. 腾讯云混元 Hunyuan ============
  // Hunyuan-Lite 永久免费 | 不限 Token 总量 | QPS 限速
  // 官网: https://cloud.tencent.com/product/hunyuan  |  注册: 微信/QQ 登录

  /**
   * 创建腾讯云混元翻译适配器
   * @param {string} apiKey - 混元 API Key (从 https://console.cloud.tencent.com/hunyuan 获取)
   * @param {Object} [overrides] - 可选覆盖参数
   * @param {string} [overrides.model='hunyuan-lite'] - 模型名称: hunyuan-lite(免费) / hunyuan-turbo / hunyuan-t1
   */
  function createHunyuanTransApi(apiKey, overrides = {}) {
    return createOpenAICompatibleTransApi({
      name: 'Tencent Hunyuan',
      baseUrl: 'https://api.hunyuan.cloud.tencent.com/v1',
      apiKey,
      model: overrides.model || 'hunyuan-lite',
      temperature: 0.3,
      ...overrides
    });
  }

  // ============ 统一注册表 ============

  /** 无需 API Key 的内置翻译服务 */
  const BUILTIN_TRANSLATOR_APIS = [
    microsoftTransApi,
    tencentTransApi
  ];

  const BUILTIN_API_MAP = BUILTIN_TRANSLATOR_APIS.reduce((acc, api) => {
    acc[api.name] = api;
    return acc;
  }, {});

  /**
   * LLM 翻译适配器工厂集合。
   * 用户可通过工厂函数传入自己的 API Key 创建适配器实例。
   *
   * @example
   *   const zhipuApi = createZhipuTransApi('your-api-key');
   *   const result = await translate(html, zhipuApi, { targetLang: 'zh-CN' });
   */
  const LLM_API_FACTORIES = {
    'Zhipu GLM-4-Flash': createZhipuTransApi,
    'iFlytek Spark': createSparkTransApi,
    'Doubao': createDoubaoTransApi,
    'Alibaba Qwen': createQwenTransApi,
    'DeepSeek': createDeepSeekTransApi,
    'Baidu ERNIE': createBaiduTransApi,
    'Tencent Hunyuan': createHunyuanTransApi
  };

  /**
   * @file index.js
   * @description mail-translator 公开 API 入口。
   *              与 html-translator 的公开 API 保持完全一致：
   *                - translate(html, transApi, options) → TranslationResult
   *                - TranslationResult.getHTML(mode) / setMode(mode) / getMetadata() / destroy()
   *
   * 同时导出底层模块以便高级用户自定义组合使用。
   */


  /**
   * 手动初始化 Node.js ESM 环境下的 jsdom。
   * 浏览器、Node.js CJS、Jest 环境下无需调用此函数。
   *
   * @param {Object} [options]
   * @param {Object} [options.jsdom] - jsdom 模块对象
   */
  function init(options) {
    init$1(options);
    init$2(options);
  }

  exports.BUILTIN_API_MAP = BUILTIN_API_MAP;
  exports.BUILTIN_TRANSLATOR_APIS = BUILTIN_TRANSLATOR_APIS;
  exports.DEFAULT_STYLE_CONFIG = DEFAULT_STYLE_CONFIG;
  exports.LLM_API_FACTORIES = LLM_API_FACTORIES;
  exports.LRUCache = LRUCache;
  exports.NODE_CATEGORIES = NODE_CATEGORIES;
  exports.PLACEHOLDER_PREFIXES = PLACEHOLDER_PREFIXES;
  exports.PlaceholderManager = PlaceholderManager;
  exports.TranslationBatchQueue = TranslationBatchQueue;
  exports.TranslationResult = TranslationResult;
  exports.buildBilingualHTML = buildBilingualHTML;
  exports.buildElementBilingualHTML = buildElementBilingualHTML;
  exports.createBaiduTransApi = createBaiduTransApi;
  exports.createDeepSeekTransApi = createDeepSeekTransApi;
  exports.createDoubaoTransApi = createDoubaoTransApi;
  exports.createHunyuanTransApi = createHunyuanTransApi;
  exports.createOpenAICompatibleTransApi = createOpenAICompatibleTransApi;
  exports.createQwenTransApi = createQwenTransApi;
  exports.createSparkTransApi = createSparkTransApi;
  exports.createZhipuTransApi = createZhipuTransApi;
  exports.extractTranslatableElements = extractTranslatableElements;
  exports.extractTranslationUnits = extractTranslationUnits;
  exports.generateTranslationCSS = generateTranslationCSS;
  exports.getInlineStyleTag = getInlineStyleTag;
  exports.getTranslationCSSText = getTranslationCSSText;
  exports.globalBatchQueue = globalBatchQueue;
  exports.init = init;
  exports.injectTranslationStyles = injectTranslationStyles;
  exports.mergeStyleConfig = mergeStyleConfig;
  exports.microsoftTransApi = microsoftTransApi;
  exports.parseToDocument = parseToDocument;
  exports.restoreTranslation = restoreTranslation;
  exports.sanitizeForDOM = sanitizeForDOM;
  exports.sanitizeInput = sanitizeInput;
  exports.sanitizeOutput = sanitizeOutput;
  exports.tencentTransApi = tencentTransApi;
  exports.translate = translate;

  return exports;

})({});
