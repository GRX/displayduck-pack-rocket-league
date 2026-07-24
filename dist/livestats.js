const expressionCache = /* @__PURE__ */ new Map();
const escapeHtml = (value) => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
const compileExpression = (expression) => {
  const cached = expressionCache.get(expression);
  if (cached) {
    return cached;
  }
  const transformed = expression.replace(/\bthis\b/g, "__item");
  const fn = new Function("scope", `with (scope) { return (${transformed}); }`);
  expressionCache.set(expression, fn);
  return fn;
};
const evaluate = (expression, scope) => {
  try {
    return compileExpression(expression)(scope);
  } catch {
    return "";
  }
};
const parseNodes = (template2, from = 0, stopAt) => {
  const nodes = [];
  let index = from;
  while (index < template2.length) {
    const start = template2.indexOf("{{", index);
    if (start === -1) {
      nodes.push({ type: "text", value: template2.slice(index) });
      return { nodes, index: template2.length };
    }
    if (start > index) {
      nodes.push({ type: "text", value: template2.slice(index, start) });
    }
    const close = template2.indexOf("}}", start + 2);
    if (close === -1) {
      nodes.push({ type: "text", value: template2.slice(start) });
      return { nodes, index: template2.length };
    }
    const token = template2.slice(start + 2, close).trim();
    index = close + 2;
    if (token === "/if" || token === "/each") {
      if (stopAt === token) {
        return { nodes, index };
      }
      nodes.push({ type: "text", value: `{{${token}}}` });
      continue;
    }
    if (token.startsWith("#if ")) {
      const child = parseNodes(template2, index, "/if");
      nodes.push({
        type: "if",
        condition: token.slice(4).trim(),
        children: child.nodes
      });
      index = child.index;
      continue;
    }
    if (token.startsWith("#each ")) {
      const child = parseNodes(template2, index, "/each");
      nodes.push({
        type: "each",
        source: token.slice(6).trim(),
        children: child.nodes
      });
      index = child.index;
      continue;
    }
    nodes.push({ type: "expr", value: token });
  }
  return { nodes, index };
};
const renderNodes = (nodes, scope) => {
  let output = "";
  for (const node of nodes) {
    if (node.type === "text") {
      output += node.value;
      continue;
    }
    if (node.type === "expr") {
      output += escapeHtml(evaluate(node.value, scope));
      continue;
    }
    if (node.type === "if") {
      if (Boolean(evaluate(node.condition, scope))) {
        output += renderNodes(node.children, scope);
      }
      continue;
    }
    const items = evaluate(node.source, scope);
    if (!Array.isArray(items)) {
      continue;
    }
    for (const item of items) {
      const childScope = Object.create(scope);
      childScope.__item = item;
      output += renderNodes(node.children, childScope);
    }
  }
  return output;
};
const createTemplateRenderer = (template2) => {
  const parsed = parseNodes(template2).nodes;
  return (scope) => renderNodes(parsed, scope);
};
typeof SuppressedError === "function" ? SuppressedError : function(error, suppressed, message) {
  var e = new Error(message);
  return e.name = "SuppressedError", e.error = error, e.suppressed = suppressed, e;
};
function transformCallback(callback, once = false) {
  return window.__TAURI_INTERNALS__.transformCallback(callback, once);
}
async function invoke(cmd, args = {}, options) {
  return window.__TAURI_INTERNALS__.invoke(cmd, args, options);
}
function convertFileSrc(filePath, protocol = "asset") {
  return window.__TAURI_INTERNALS__.convertFileSrc(filePath, protocol);
}
var TauriEvent;
(function(TauriEvent2) {
  TauriEvent2["WINDOW_RESIZED"] = "tauri://resize";
  TauriEvent2["WINDOW_MOVED"] = "tauri://move";
  TauriEvent2["WINDOW_CLOSE_REQUESTED"] = "tauri://close-requested";
  TauriEvent2["WINDOW_DESTROYED"] = "tauri://destroyed";
  TauriEvent2["WINDOW_FOCUS"] = "tauri://focus";
  TauriEvent2["WINDOW_BLUR"] = "tauri://blur";
  TauriEvent2["WINDOW_SCALE_FACTOR_CHANGED"] = "tauri://scale-change";
  TauriEvent2["WINDOW_THEME_CHANGED"] = "tauri://theme-changed";
  TauriEvent2["WINDOW_CREATED"] = "tauri://window-created";
  TauriEvent2["WEBVIEW_CREATED"] = "tauri://webview-created";
  TauriEvent2["DRAG_ENTER"] = "tauri://drag-enter";
  TauriEvent2["DRAG_OVER"] = "tauri://drag-over";
  TauriEvent2["DRAG_DROP"] = "tauri://drag-drop";
  TauriEvent2["DRAG_LEAVE"] = "tauri://drag-leave";
})(TauriEvent || (TauriEvent = {}));
async function _unlisten(event, eventId) {
  window.__TAURI_EVENT_PLUGIN_INTERNALS__.unregisterListener(event, eventId);
  await invoke("plugin:event|unlisten", {
    event,
    eventId
  });
}
async function listen(event, handler, options) {
  var _a;
  const target = (_a = void 0) !== null && _a !== void 0 ? _a : { kind: "Any" };
  return invoke("plugin:event|listen", {
    event,
    target,
    handler: transformCallback(handler)
  }).then((eventId) => {
    return async () => _unlisten(event, eventId);
  });
}
const OPEN_EVENT = "pack-tcp-socket-open";
const DATA_EVENT = "pack-tcp-socket-data";
const CLOSE_EVENT = "pack-tcp-socket-close";
const CONNECT_TIMEOUT_MS = 5e3;
const toBase64 = (bytes) => {
  let binary = "";
  for (let index = 0; index < bytes.length; index += 1) {
    binary += String.fromCharCode(bytes[index]);
  }
  return btoa(binary);
};
const fromBase64 = (value) => {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
};
const normalizeBinary = (value) => {
  if (value instanceof Uint8Array) {
    return value;
  }
  if (value instanceof ArrayBuffer) {
    return new Uint8Array(value);
  }
  return Uint8Array.from(value);
};
const createSessionId = () => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `tcp-${Date.now()}-${Math.random().toString(16).slice(2)}`;
};
class RuntimeTcpSocket {
  constructor(options, hasEventAccess) {
    this.hasEventAccess = hasEventAccess;
    this.isConnected = false;
    this.connecting = null;
    this.tauriListenersReady = null;
    this.tauriUnlisteners = [];
    this.listeners = {
      open: /* @__PURE__ */ new Set(),
      data: /* @__PURE__ */ new Set(),
      close: /* @__PURE__ */ new Set(),
      error: /* @__PURE__ */ new Set()
    };
    this.host = String(options.host ?? "").trim();
    this.port = Number(options.port);
    this.sessionId = createSessionId();
  }
  get connected() {
    return this.isConnected;
  }
  async connect() {
    if (!this.hasEventAccess) {
      throw new Error("TCP socket access requires the Allow event access permission.");
    }
    if (this.isConnected) {
      return;
    }
    if (this.connecting) {
      return this.connecting;
    }
    if (!this.host || !Number.isInteger(this.port) || this.port < 1 || this.port > 65535) {
      throw new Error("A valid TCP socket host and port are required.");
    }
    this.connecting = this.connectInternal();
    try {
      await this.connecting;
    } finally {
      this.connecting = null;
    }
  }
  async send(data) {
    if (!this.isConnected) {
      throw new Error("TCP socket is not connected.");
    }
    await invoke("pack_tcp_socket_write", {
      sessionId: this.sessionId,
      dataBase64: toBase64(normalizeBinary(data))
    });
  }
  async write(data) {
    await this.send(data);
  }
  async close() {
    try {
      await invoke("pack_tcp_socket_disconnect", { sessionId: this.sessionId });
    } finally {
      this.isConnected = false;
      this.teardownTauriListeners();
    }
  }
  on(eventName, handler) {
    this.listeners[eventName].add(handler);
    return () => this.listeners[eventName].delete(handler);
  }
  async connectInternal() {
    await this.ensureTauriListeners();
    await new Promise(async (resolve, reject) => {
      let settled = false;
      const timeoutId = setTimeout(() => {
        if (settled) return;
        settled = true;
        cleanup();
        reject(new Error(`TCP socket connection timed out for ${this.host}:${this.port}`));
      }, CONNECT_TIMEOUT_MS);
      const offOpen = this.on("open", () => {
        if (settled) return;
        settled = true;
        cleanup();
        resolve();
      });
      const offClose = this.on("close", (payload) => {
        if (settled) return;
        settled = true;
        cleanup();
        reject(new Error(payload.error ?? `TCP socket closed before opening.`));
      });
      const cleanup = () => {
        clearTimeout(timeoutId);
        offOpen();
        offClose();
      };
      try {
        await invoke("pack_tcp_socket_connect", {
          sessionId: this.sessionId,
          host: this.host,
          port: this.port,
          allowEventAccess: this.hasEventAccess
        });
      } catch (error) {
        if (settled) return;
        settled = true;
        cleanup();
        reject(error);
      }
    });
  }
  async ensureTauriListeners() {
    if (this.tauriListenersReady) {
      return this.tauriListenersReady;
    }
    this.tauriListenersReady = (async () => {
      this.tauriUnlisteners = [
        await listen(OPEN_EVENT, (event) => {
          if (event.payload.sessionId !== this.sessionId) return;
          this.isConnected = true;
          this.emit("open", {
            host: this.host,
            port: this.port
          });
        }),
        await listen(DATA_EVENT, (event) => {
          if (event.payload.sessionId !== this.sessionId) return;
          try {
            this.emit("data", fromBase64(event.payload.dataBase64));
          } catch (error) {
            this.emit("error", {
              host: this.host,
              port: this.port,
              error: error instanceof Error ? error.message : "Invalid TCP socket data."
            });
          }
        }),
        await listen(CLOSE_EVENT, (event) => {
          if (event.payload.sessionId !== this.sessionId) return;
          this.isConnected = false;
          if (event.payload.error) {
            this.emit("error", {
              host: this.host,
              port: this.port,
              error: event.payload.error
            });
          }
          this.emit("close", {
            host: this.host,
            port: this.port,
            error: event.payload.error
          });
        })
      ];
    })();
    return this.tauriListenersReady;
  }
  teardownTauriListeners() {
    for (const unlisten of this.tauriUnlisteners) {
      try {
        unlisten();
      } catch {
      }
    }
    this.tauriUnlisteners = [];
    this.tauriListenersReady = null;
  }
  emit(eventName, payload) {
    for (const listener of this.listeners[eventName]) {
      listener(payload);
    }
  }
}
const createTcpSocket = (options) => {
  return new RuntimeTcpSocket(options, options.allowEventAccess === true);
};
const isSignal = (value) => {
  if (typeof value !== "function") {
    return false;
  }
  const candidate = value;
  return candidate._isSignal === true && typeof candidate.set === "function" && typeof candidate.subscribe === "function";
};
const signal = (initialValue) => {
  let current = initialValue;
  const subscribers = /* @__PURE__ */ new Set();
  const read = (() => current);
  read._isSignal = true;
  read.set = (value) => {
    if (Object.is(current, value)) {
      return;
    }
    current = value;
    for (const subscriber of subscribers) {
      subscriber(current);
    }
  };
  read.update = (updater) => {
    read.set(updater(current));
  };
  read.subscribe = (subscriber) => {
    subscribers.add(subscriber);
    return () => subscribers.delete(subscriber);
  };
  return read;
};
const focusWidgetView = (configuredWidgetId, requestId = "") => invoke("controller_widget_focus_view", {
  configuredWidgetId,
  requestId
});
const isWidgetViewFocused = async (configuredWidgetId, focusRequestId) => {
  const requestId = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  let unlisten = null;
  let resolveResponse = null;
  const response = new Promise((resolve) => {
    resolveResponse = resolve;
  });
  try {
    unlisten = await listen(
      "displayduck-widget-focus-state-response",
      (event) => {
        if (event.payload.requestId !== requestId || event.payload.configuredWidgetId !== configuredWidgetId) {
          return;
        }
        resolveResponse?.(event.payload.focused === true);
      }
    );
    await invoke("controller_widget_get_focus_state", {
      configuredWidgetId,
      focusRequestId,
      requestId
    });
    return await Promise.race([
      response,
      new Promise((resolve) => setTimeout(() => resolve(false), 1e3))
    ]);
  } finally {
    unlisten?.();
  }
};
const setWidgetFocusRequirement = (configuredWidgetId, required, requestId) => invoke("controller_widget_set_focus_requirement", {
  configuredWidgetId,
  required,
  requestId
});
const bindSignals = (source, onChange) => {
  const unsubscribers = [];
  for (const key of Object.keys(source)) {
    const value = source[key];
    if (isSignal(value)) {
      unsubscribers.push(value.subscribe(() => onChange()));
    }
  }
  return () => {
    for (const unsubscribe of unsubscribers) {
      unsubscribe();
    }
  };
};
const createScope = (instance, payload) => {
  return new Proxy(
    { payload },
    {
      get(target, property) {
        if (typeof property !== "string") {
          return void 0;
        }
        if (property in target) {
          return target[property];
        }
        const value = instance[property];
        if (typeof value === "function") {
          return value.bind(instance);
        }
        return value;
      },
      has(target, property) {
        if (typeof property !== "string") {
          return false;
        }
        return property in target || property in instance;
      }
    }
  );
};
const RELATIVE_URL_ATTRIBUTES = ["src", "href", "poster"];
const PACK_INSTALL_PATH_PLACEHOLDER = "{{pack-install-path}}/";
const ASSETS_PLACEHOLDER = "{{ASSETS}}";
const isExternalAssetUrl = (value) => {
  const trimmed = value.trim();
  return trimmed.length === 0 || trimmed.startsWith("data:") || trimmed.startsWith("blob:") || trimmed.startsWith("http://") || trimmed.startsWith("https://") || trimmed.startsWith("file:") || trimmed.startsWith("asset:") || trimmed.startsWith("mailto:") || trimmed.startsWith("tel:") || trimmed.startsWith("javascript:") || trimmed.startsWith("//") || trimmed.startsWith("/") || trimmed.startsWith("#");
};
const extractWidgetRelativePath = (value) => {
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }
  if (!isExternalAssetUrl(trimmed)) {
    return trimmed.replace(/^\.\/+/, "").replace(/^\/+/, "");
  }
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    try {
      const url = new URL(trimmed);
      if (url.origin === window.location.origin) {
        return `${url.pathname}${url.search}${url.hash}`.replace(/^\/+/, "");
      }
    } catch {
      return null;
    }
  }
  return null;
};
const normalizeJoinedAssetPath = (widgetDirectory, relativePath) => {
  const normalizedBase = widgetDirectory.replaceAll("\\", "/").replace(/\/+$/, "");
  const combined = `${normalizedBase}/${relativePath.trim()}`;
  const segments = combined.split("/");
  const resolved = [];
  for (const segment of segments) {
    if (!segment || segment === ".") {
      if (resolved.length === 0 && combined.startsWith("/")) {
        resolved.push("");
      }
      continue;
    }
    if (segment === "..") {
      if (resolved.length > 1 || resolved.length === 1 && resolved[0] !== "") {
        resolved.pop();
      }
      continue;
    }
    resolved.push(segment);
  }
  return resolved.join("/") || normalizedBase;
};
const resolveAssetUrl = (widgetDirectory, value) => {
  const relativePath = extractWidgetRelativePath(value);
  if (!widgetDirectory || !relativePath) {
    return value;
  }
  try {
    return convertFileSrc(normalizeJoinedAssetPath(widgetDirectory, relativePath));
  } catch {
    return value;
  }
};
const resolveAssetsBaseUrl = (widgetDirectory) => {
  const normalizedDirectory = widgetDirectory.trim().replaceAll("\\", "/").replace(/\/+$/, "");
  if (!normalizedDirectory) {
    return "";
  }
  try {
    return convertFileSrc(normalizedDirectory);
  } catch {
    return normalizedDirectory;
  }
};
const rewriteSrcset = (value, widgetDirectory) => {
  return value.split(",").map((entry) => {
    const trimmed = entry.trim();
    if (!trimmed) {
      return trimmed;
    }
    const [url, descriptor] = trimmed.split(/\s+/, 2);
    const nextUrl = resolveAssetUrl(widgetDirectory, url);
    return descriptor ? `${nextUrl} ${descriptor}` : nextUrl;
  }).join(", ");
};
const rewriteInlineStyleUrls = (value, widgetDirectory) => {
  return value.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/gi, (full, quote, urlValue) => {
    const nextUrl = resolveAssetUrl(widgetDirectory, urlValue);
    if (nextUrl === urlValue) {
      return full;
    }
    return `url("${nextUrl}")`;
  });
};
const rewriteElementAssetUrls = (element, widgetDirectory) => {
  for (const attribute of RELATIVE_URL_ATTRIBUTES) {
    const currentValue = element.getAttribute(attribute);
    if (!currentValue) {
      continue;
    }
    const nextValue = resolveAssetUrl(widgetDirectory, currentValue);
    if (nextValue !== currentValue) {
      element.setAttribute(attribute, nextValue);
    }
  }
  const currentSrcset = element.getAttribute("srcset");
  if (currentSrcset) {
    const nextSrcset = rewriteSrcset(currentSrcset, widgetDirectory);
    if (nextSrcset !== currentSrcset) {
      element.setAttribute("srcset", nextSrcset);
    }
  }
  const currentStyle = element.getAttribute("style");
  if (currentStyle) {
    const nextStyle = rewriteInlineStyleUrls(currentStyle, widgetDirectory);
    if (nextStyle !== currentStyle) {
      element.setAttribute("style", nextStyle);
    }
  }
};
const rewriteTreeAssetUrls = (root, widgetDirectory) => {
  if (!widgetDirectory) {
    return;
  }
  if (root instanceof Element) {
    rewriteElementAssetUrls(root, widgetDirectory);
  }
  for (const element of Array.from(root.querySelectorAll("*"))) {
    rewriteElementAssetUrls(element, widgetDirectory);
  }
};
const rewriteInstallPathPlaceholders = (input, widgetDirectory) => {
  if (!widgetDirectory) {
    return input;
  }
  let output = input;
  const assetsBaseUrl = resolveAssetsBaseUrl(widgetDirectory);
  if (assetsBaseUrl && output.includes(ASSETS_PLACEHOLDER)) {
    output = output.replaceAll(ASSETS_PLACEHOLDER, assetsBaseUrl);
  }
  if (!output.includes(PACK_INSTALL_PATH_PLACEHOLDER)) {
    return output;
  }
  return output.replace(/\{\{pack-install-path\}\}\/([^"')\s]+)/g, (full, relativePath) => {
    return resolveAssetUrl(widgetDirectory, relativePath);
  });
};
const extractFontFaceRules = (styles2) => {
  const fontFacePattern = /@font-face\s*\{[^{}]*\}/gi;
  const fontStyles = styles2.match(fontFacePattern)?.join("\n") ?? "";
  return {
    scopedStyles: fontStyles ? styles2.replace(fontFacePattern, "") : styles2,
    fontStyles
  };
};
const createWidgetClass = (WidgetImpl, options) => {
  return class RuntimeWidget {
    constructor({
      mount,
      payload,
      setLoading
    }) {
      this.cleanups = [];
      this.hasRendered = false;
      this.renderScheduled = false;
      this.destroyed = false;
      this.globalFontStyle = null;
      this.focusRequestId = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      this.widgetDirectory = "";
      this.mount = mount;
      this.payload = payload ?? {};
      this.setLoading = typeof setLoading === "function" ? setLoading : (() => {
      });
      this.assetObserver = new MutationObserver((mutations) => {
        if (!this.widgetDirectory) {
          return;
        }
        for (const mutation of mutations) {
          if (mutation.type === "attributes" && mutation.target instanceof Element) {
            rewriteElementAssetUrls(mutation.target, this.widgetDirectory);
            continue;
          }
          for (const node of Array.from(mutation.addedNodes)) {
            if (node instanceof Element) {
              rewriteTreeAssetUrls(node, this.widgetDirectory);
            }
          }
        }
      });
      this.logic = new WidgetImpl({
        mount,
        payload: this.payload,
        setLoading: (loading) => this.setLoading(Boolean(loading)),
        focusWidgetView: () => focusWidgetView(
          String(this.payload?.configuredWidgetId ?? "").trim(),
          this.focusRequestId
        ),
        isWidgetViewFocused: () => isWidgetViewFocused(
          String(this.payload?.configuredWidgetId ?? "").trim(),
          this.focusRequestId
        ),
        setRequireFocus: (required) => setWidgetFocusRequirement(
          String(this.payload?.configuredWidgetId ?? "").trim(),
          Boolean(required),
          this.focusRequestId
        ),
        createTcpSocket: (options2) => new RuntimeTcpSocket(
          options2,
          this.hasEventAccessPermission()
        ),
        on: (eventName, selector, handler) => this.on(eventName, selector, handler)
      });
      this.cleanupSignalSubscriptions = bindSignals(this.logic, () => this.scheduleRender());
      this.assetObserver.observe(this.mount, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ["src", "href", "poster", "srcset", "style"]
      });
    }
    onInit() {
      this.render();
      this.logic.onInit?.();
    }
    onUpdate(payload) {
      this.payload = payload ?? {};
      this.logic.onUpdate?.(this.payload);
      this.render();
    }
    onDestroy() {
      this.destroyed = true;
      this.renderScheduled = false;
      this.globalFontStyle?.remove();
      this.globalFontStyle = null;
      this.cleanupSignalSubscriptions();
      while (this.cleanups.length > 0) {
        const cleanup = this.cleanups.pop();
        cleanup?.();
      }
      this.assetObserver.disconnect();
      this.logic.onDestroy?.();
      this.mount.innerHTML = "";
      this.hasRendered = false;
    }
    hasEventAccessPermission() {
      const config = this.payload?.config;
      return Boolean(
        config && typeof config === "object" && config.allowEventAccess === true
      );
    }
    render() {
      this.renderScheduled = false;
      const scope = createScope(this.logic, this.payload);
      this.widgetDirectory = String(
        this.payload?.widgetDirectory ?? this.payload?.directory ?? ""
      ).trim();
      const finalTemplate = rewriteInstallPathPlaceholders(options.template, this.widgetDirectory);
      const finalStyles = rewriteInstallPathPlaceholders(options.styles, this.widgetDirectory);
      const { scopedStyles, fontStyles } = extractFontFaceRules(finalStyles);
      this.syncGlobalFontStyle(fontStyles);
      const renderTemplate = createTemplateRenderer(finalTemplate);
      const html = renderTemplate(scope);
      const nextMarkup = `<style>${scopedStyles}</style>${html}`;
      if (!this.hasRendered) {
        this.mount.innerHTML = nextMarkup;
        this.hasRendered = true;
      } else {
        this.reconcileMarkup(nextMarkup);
      }
      this.mount.setAttribute("data-displayduck-render-empty", html.trim().length === 0 ? "true" : "false");
      rewriteTreeAssetUrls(this.mount, this.widgetDirectory);
      this.logic.afterRender?.();
    }
    syncGlobalFontStyle(fontStyles) {
      if (!fontStyles) {
        this.globalFontStyle?.remove();
        this.globalFontStyle = null;
        return;
      }
      if (!this.globalFontStyle) {
        this.globalFontStyle = this.mount.ownerDocument.createElement("style");
        this.globalFontStyle.dataset.displayduckPackFonts = "true";
        this.mount.ownerDocument.head.appendChild(this.globalFontStyle);
      }
      if (this.globalFontStyle.textContent !== fontStyles) {
        this.globalFontStyle.textContent = fontStyles;
      }
    }
    scheduleRender() {
      if (this.renderScheduled || this.destroyed) {
        return;
      }
      this.renderScheduled = true;
      queueMicrotask(() => {
        if (!this.destroyed && this.renderScheduled) {
          this.render();
        }
      });
    }
    reconcileMarkup(markup) {
      const nextMount = document.createElement("div");
      nextMount.innerHTML = markup;
      this.reconcileChildren(this.mount, nextMount);
    }
    reconcileChildren(currentParent, nextParent) {
      const currentChildren = Array.from(currentParent.childNodes);
      const nextChildren = Array.from(nextParent.childNodes);
      const sharedLength = Math.min(currentChildren.length, nextChildren.length);
      for (let index = 0; index < sharedLength; index += 1) {
        this.reconcileNode(currentChildren[index], nextChildren[index]);
      }
      for (let index = sharedLength; index < nextChildren.length; index += 1) {
        currentParent.appendChild(nextChildren[index].cloneNode(true));
      }
      for (let index = currentChildren.length - 1; index >= nextChildren.length; index -= 1) {
        currentChildren[index].remove();
      }
    }
    reconcileNode(currentNode, nextNode) {
      if (currentNode.nodeType !== nextNode.nodeType) {
        currentNode.replaceWith(nextNode.cloneNode(true));
        return;
      }
      if (currentNode.nodeType === Node.TEXT_NODE) {
        if (currentNode.nodeValue !== nextNode.nodeValue) {
          currentNode.nodeValue = nextNode.nodeValue;
        }
        return;
      }
      if (!(currentNode instanceof Element) || !(nextNode instanceof Element)) {
        return;
      }
      if (currentNode.tagName !== nextNode.tagName) {
        currentNode.replaceWith(nextNode.cloneNode(true));
        return;
      }
      for (const attribute of Array.from(currentNode.attributes)) {
        if (!nextNode.hasAttribute(attribute.name)) {
          currentNode.removeAttribute(attribute.name);
        }
      }
      for (const attribute of Array.from(nextNode.attributes)) {
        if (currentNode.getAttribute(attribute.name) !== attribute.value) {
          currentNode.setAttribute(attribute.name, attribute.value);
        }
      }
      this.reconcileChildren(currentNode, nextNode);
    }
    on(eventName, selector, handler) {
      const listener = (event) => {
        const target = event.target;
        const matched = target?.closest(selector);
        if (!matched || !this.mount.contains(matched)) {
          return;
        }
        handler(event, matched);
      };
      this.mount.addEventListener(eventName, listener);
      const cleanup = () => this.mount.removeEventListener(eventName, listener);
      this.cleanups.push(cleanup);
      return cleanup;
    }
  };
};
const comparisonStats = [
  "Score",
  "Goals",
  "Assists",
  "Shots",
  "Saves",
  "Demos"
];
let rocketLeagueMatchLifecycle = "unknown";
let DisplayDuckWidget$1 = class DisplayDuckWidget {
  constructor(ctx) {
    this.ctx = ctx;
    this.socket = null;
    this.currentPlayerName = null;
    this.currentPlayerShortcut = null;
    this.currentPlayerTeam = null;
    this.playerTeam = null;
    this.opposingTeam = null;
    this.status = "NO ACTIVE MATCH";
    this.lastEvent = null;
    this.error = null;
    this.statusElement = null;
    this.socketUnsubscribers = [];
    this.socketConnectInFlight = null;
    this.receiveBuffer = "";
    this.textDecoder = new TextDecoder();
    this.reconnectTimer = null;
    this.dataMonitorTimer = null;
    this.lastMessageAt = 0;
    this.hasFocusedCurrentMatch = false;
    this.focusRequired = false;
    this.focusCheckInFlight = false;
    this.lastFocusRepairAt = 0;
    this.matchEnded = false;
    this.rememberedPlayerTeam = null;
    this.config = ctx.payload ?? {};
    this.showConfig = signal(false);
    this.connected = signal(false);
    this.inMatch = signal(false);
    this.isReplay = signal(false);
    this.goalScored = signal(false);
    this.goalDetails = signal(null);
    this.state = signal(null);
    const configuredGoalAnimation = this.getConfigValue("goalAnimation");
    this.showGoalAnimation = signal(
      typeof configuredGoalAnimation === "boolean" ? configuredGoalAnimation : true
    );
  }
  afterRender() {
    this.statusElement = this.ctx.mount.querySelector('[data-role="status"]');
    this.updateStatusElement();
  }
  onInit() {
    this.dataMonitorTimer = setInterval(() => {
      this.updateInactiveMatchState();
      void this.maintainFocus();
    }, 1e3);
    this.connect();
  }
  onUpdate(payload) {
    const hadEventAccess = this.hasEventAccessPermission();
    this.config = payload ?? {};
    const hasEventAccess = this.hasEventAccessPermission();
    const configuredGoalAnimation = this.getConfigValue("goalAnimation");
    this.showGoalAnimation.set(
      typeof configuredGoalAnimation === "boolean" ? configuredGoalAnimation : true
    );
    const canFocusCurrentMatch = rocketLeagueMatchLifecycle !== "ended" || this.matchEnded;
    if (this.focusRequired && (!this.shouldAutoFocus() || !canFocusCurrentMatch)) {
      this.updateFocusRequirement(false);
    } else if ((this.inMatch() || this.matchEnded) && this.shouldAutoFocus() && canFocusCurrentMatch) {
      this.updateFocusRequirement(true);
    }
    if (!hasEventAccess) {
      this.disconnect();
      this.setEventAccessDeniedStatus();
      return;
    }
    if (!hadEventAccess) {
      this.connect();
    }
  }
  onDestroy() {
    this.disconnect();
    this.clearGoalScored();
    if (this.dataMonitorTimer) {
      clearInterval(this.dataMonitorTimer);
      this.dataMonitorTimer = null;
    }
    this.statusElement = null;
  }
  connect() {
    if (this.socket?.connected || this.socketConnectInFlight) {
      return;
    }
    this.clearReconnectTimer();
    if (!this.hasEventAccessPermission()) {
      this.setEventAccessDeniedStatus();
      return;
    }
    this.error = null;
    this.setStatus("CONNECTING TO ROCKET LEAGUE");
    const socket = createTcpSocket({
      host: "127.0.0.1",
      port: this.getStatsPort(),
      allowEventAccess: this.hasEventAccessPermission()
    });
    this.socket = socket;
    this.receiveBuffer = "";
    this.lastMessageAt = 0;
    this.socketUnsubscribers = [
      socket.on("open", () => {
        if (this.socket !== socket) {
          return;
        }
        this.connected.set(true);
        this.error = null;
        this.lastMessageAt = 0;
        this.setStatus("CONNECTED TO ROCKET LEAGUE");
      }),
      socket.on("data", (data) => {
        if (this.socket !== socket) {
          return;
        }
        this.handleSocketData(data);
      }),
      socket.on("error", (payload) => {
        if (this.socket !== socket) {
          return;
        }
        this.error = payload.error;
      }),
      socket.on("close", (payload) => {
        if (this.socket !== socket) {
          return;
        }
        this.detachSocket(socket);
        this.connected.set(false);
        this.inMatch.set(false);
        this.isReplay.set(false);
        this.hasFocusedCurrentMatch = false;
        this.matchEnded = false;
        this.updateFocusRequirement(false);
        this.clearCurrentPlayer();
        this.state.set(null);
        this.clearGoalScored();
        this.lastMessageAt = 0;
        this.error = payload.error;
        this.setStatus("UNABLE TO CONNECT TO ROCKET LEAGUE");
        this.scheduleReconnect();
      })
    ];
    this.socketConnectInFlight = socket.connect().catch((error) => {
      if (this.socket !== socket) {
        return;
      }
      this.detachSocket(socket);
      this.connected.set(false);
      this.inMatch.set(false);
      this.isReplay.set(false);
      this.hasFocusedCurrentMatch = false;
      this.matchEnded = false;
      this.updateFocusRequirement(false);
      this.clearCurrentPlayer();
      this.clearGoalScored();
      const message = error instanceof Error ? error.message : String(error);
      if (message.toLowerCase().includes("allow event access")) {
        this.setEventAccessDeniedStatus();
        return;
      }
      this.error = message;
      this.setStatus("UNABLE TO CONNECT TO ROCKET LEAGUE");
      this.scheduleReconnect();
    }).finally(() => {
      if (this.socketConnectInFlight) {
        this.socketConnectInFlight = null;
      }
    });
  }
  disconnect() {
    this.clearReconnectTimer();
    const socket = this.socket;
    this.socket = null;
    this.detachSocket(socket);
    this.connected.set(false);
    this.inMatch.set(false);
    this.isReplay.set(false);
    this.hasFocusedCurrentMatch = false;
    this.matchEnded = false;
    this.updateFocusRequirement(false);
    this.clearCurrentPlayer();
    this.state.set(null);
    this.clearGoalScored();
    this.lastMessageAt = 0;
    this.setStatus("UNABLE TO CONNECT TO ROCKET LEAGUE");
    if (socket) {
      void socket.close();
    }
  }
  handleSocketData(data) {
    const decodedChunk = this.textDecoder.decode(data, { stream: true });
    this.receiveBuffer += decodedChunk;
    this.receiveBuffer = this.receiveBuffer.replaceAll("\0", "");
    while (true) {
      const firstContent = this.receiveBuffer.search(/\S/);
      if (firstContent === -1) {
        this.receiveBuffer = "";
        return;
      }
      if (this.receiveBuffer[firstContent] !== "{") {
        this.receiveBuffer = this.receiveBuffer.slice(firstContent + 1);
        continue;
      }
      let depth = 0;
      let inString = false;
      let escaped = false;
      let end = -1;
      for (let index = firstContent; index < this.receiveBuffer.length; index += 1) {
        const character = this.receiveBuffer[index];
        if (inString) {
          if (escaped) {
            escaped = false;
          } else if (character === "\\") {
            escaped = true;
          } else if (character === '"') {
            inString = false;
          }
          continue;
        }
        if (character === '"') {
          inString = true;
        } else if (character === "{") {
          depth += 1;
        } else if (character === "}") {
          depth -= 1;
          if (depth === 0) {
            end = index + 1;
            break;
          }
        }
      }
      if (end === -1) {
        this.receiveBuffer = this.receiveBuffer.slice(firstContent);
        return;
      }
      const rawMessage = this.receiveBuffer.slice(firstContent, end);
      this.receiveBuffer = this.receiveBuffer.slice(end);
      try {
        const message = this.parseRocketLeagueMessage(rawMessage);
        if (!message) {
          throw new Error("Rocket League message has an unsupported shape.");
        }
        this.lastEvent = message;
        this.lastMessageAt = Date.now();
        this.error = null;
        this.handleRocketLeagueMessage(message);
      } catch (error) {
        this.error = error instanceof Error ? error.message : "Failed to parse Rocket League message";
      }
    }
  }
  parseRocketLeagueMessage(rawMessage) {
    let value = JSON.parse(rawMessage);
    if (this.isRecord(value) && "message" in value) {
      value = value.message;
    }
    if (typeof value === "string") {
      value = JSON.parse(value);
    }
    if (!this.isRecord(value) || typeof value.Event !== "string") {
      return null;
    }
    let data = value.Data;
    if (typeof data === "string") {
      data = JSON.parse(data);
    }
    return {
      Event: value.Event,
      Data: this.isRecord(data) ? data : {}
    };
  }
  isRecord(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
  }
  handleRocketLeagueMessage(message) {
    switch (message.Event) {
      case "GoalScored": {
        this.handleGoalScored(message.Data);
        break;
      }
      case "GoalReplayStart": {
        this.isReplay.set(true);
        break;
      }
      case "GoalReplayEnd": {
        this.isReplay.set(false);
        break;
      }
      case "UpdateState": {
        if (!this.matchEnded && rocketLeagueMatchLifecycle === "ended" && this.isMatchState(message.Data)) {
          this.matchEnded = true;
          this.isReplay.set(false);
          this.hasFocusedCurrentMatch = false;
          this.inMatch.set(true);
          this.state.set(message.Data);
          this.updateFocusRequirement(this.shouldAutoFocus());
          this.setStatus("MATCH ENDED");
        }
        if (this.matchEnded) {
          if (this.isMatchState(message.Data)) {
            this.isReplay.set(this.isReplayState(message.Data));
            this.state.set(message.Data);
            this.inMatch.set(true);
          } else {
            this.matchEnded = false;
            this.clearCurrentPlayer();
            this.isReplay.set(false);
            this.hasFocusedCurrentMatch = false;
            this.updateFocusRequirement(false);
            this.state.set(null);
            this.inMatch.set(false);
            this.setStatus("WAITING FOR MATCH START");
          }
          break;
        }
        if (this.isMatchState(message.Data)) {
          const isFirstLiveState = !this.hasFocusedCurrentMatch;
          if (rocketLeagueMatchLifecycle === "unknown") {
            rocketLeagueMatchLifecycle = "active";
          }
          this.hasFocusedCurrentMatch = true;
          this.updateCurrentPlayer(message.Data);
          const isReplay = this.isReplayState(message.Data);
          this.isReplay.set(isReplay);
          this.state.set(message.Data);
          this.inMatch.set(true);
          if (isFirstLiveState && !isReplay && rocketLeagueMatchLifecycle === "active") {
            this.updateFocusRequirement(this.shouldAutoFocus());
          }
          this.setStatus("IN A MATCH");
        } else {
          this.clearCurrentPlayer();
          this.isReplay.set(false);
          this.hasFocusedCurrentMatch = false;
          this.updateFocusRequirement(false);
          this.state.set(null);
          this.clearGoalScored();
          this.inMatch.set(false);
          this.setStatus("WAITING FOR MATCH START");
        }
        break;
      }
      case "MatchCreated":
      case "MatchStarted":
      case "RoundStarted": {
        rocketLeagueMatchLifecycle = "active";
        this.matchEnded = false;
        if (message.Event === "RoundStarted") {
          this.clearGoalScored();
        }
        if (message.Event === "MatchCreated" || message.Event === "MatchStarted") {
          this.clearCurrentPlayer();
          this.clearGoalScored();
        }
        if (message.Event !== "RoundStarted") {
          this.hasFocusedCurrentMatch = false;
        }
        this.inMatch.set(true);
        this.setStatus("IN A MATCH");
        break;
      }
      case "MatchEnded": {
        rocketLeagueMatchLifecycle = "ended";
        this.isReplay.set(false);
        this.hasFocusedCurrentMatch = false;
        this.matchEnded = true;
        this.clearGoalScored();
        this.inMatch.set(this.isMatchState(this.state() ?? {}));
        this.setStatus("MATCH ENDED");
        break;
      }
      case "MatchDestroyed": {
        rocketLeagueMatchLifecycle = "ended";
        this.clearCurrentPlayer();
        this.isReplay.set(false);
        this.hasFocusedCurrentMatch = false;
        this.matchEnded = false;
        this.updateFocusRequirement(false);
        this.state.set(null);
        this.clearGoalScored();
        this.inMatch.set(false);
        this.setStatus("WAITING FOR MATCH START");
        break;
      }
    }
  }
  getComparisonTotals(data) {
    const totals = Object.fromEntries(
      comparisonStats.map((stat) => [stat, [0, 0]])
    );
    const game = this.isRecord(data.Game) ? data.Game : null;
    const teams = game && Array.isArray(game.Teams) ? game.Teams : [];
    const players = Array.isArray(data.Players) ? data.Players : [];
    for (const team of teams) {
      if (!this.isRecord(team)) {
        continue;
      }
      const teamNum = this.getNumber(team.TeamNum);
      if (teamNum !== 0 && teamNum !== 1) {
        continue;
      }
      const score = this.getNumber(team.Score) ?? 0;
      totals.Score[teamNum] = score;
    }
    for (const player of players) {
      if (!this.isRecord(player)) {
        continue;
      }
      const teamNum = this.getNumber(player.TeamNum);
      if (teamNum !== 0 && teamNum !== 1) {
        continue;
      }
      for (const stat of comparisonStats) {
        if (stat === "Score") {
          continue;
        }
        totals[stat][teamNum] += this.getNumber(player[stat]) ?? 0;
      }
    }
    return totals;
  }
  comparisonShare(stat) {
    const state = this.state();
    if (!state || !comparisonStats.includes(stat)) {
      return 50;
    }
    const [blue, orange] = this.getComparisonTotals(state)[stat];
    const left = this.leftTeamNum() === 0 ? blue : orange;
    const total = blue + orange;
    return total > 0 ? left / total * 100 : 50;
  }
  leftTeamNum() {
    const team = this.playerTeam ?? this.rememberedPlayerTeam;
    return team === 0 || team === 1 ? team : 0;
  }
  rightTeamNum() {
    return this.leftTeamNum() === 0 ? 1 : 0;
  }
  formatTime(value) {
    const seconds = Math.max(0, Math.floor(this.getNumber(value) ?? 0));
    const minutesPart = Math.floor(seconds / 60).toString().padStart(2, "0");
    const secondsPart = (seconds % 60).toString().padStart(2, "0");
    return `${minutesPart}:${secondsPart}`;
  }
  formatBallSpeedMph(value) {
    const speedKmh = this.getNumber(value);
    return speedKmh === null ? "--" : `${Math.round(speedKmh * 0.621371)} MPH`;
  }
  formatBallSpeedKmh(value) {
    const speedKmh = this.getNumber(value);
    return speedKmh === null ? "--" : `${Math.round(speedKmh)} KM/H`;
  }
  /** Local and offline matches may not contain a MatchGuid. */
  isMatchState(data) {
    const game = data.Game;
    const players = data.Players;
    const hasGame = game !== null && typeof game === "object" && !Array.isArray(game);
    const hasPlayers = Array.isArray(players);
    return hasGame || hasPlayers;
  }
  isReplayState(data) {
    const game = this.isRecord(data.Game) ? data.Game : null;
    return data.bReplay === true || game?.bReplay === true;
  }
  handleGoalScored(data) {
    const scorer = this.isRecord(data.Scorer) ? data.Scorer : null;
    const ballLastTouch = this.isRecord(data.BallLastTouch) ? data.BallLastTouch : null;
    const rawBallSpeed = this.getNumber(data.GoalSpeed) ?? (ballLastTouch ? this.getNumber(ballLastTouch.Speed) : null);
    const playerName = scorer && typeof scorer.Name === "string" ? scorer.Name.trim() : "";
    if (rawBallSpeed === 0 && playerName === "") {
      this.clearGoalScored();
      return;
    }
    this.goalDetails.set({
      playerName: playerName || null,
      teamNum: scorer ? this.getNumber(scorer.TeamNum) : null,
      ballSpeed: rawBallSpeed === null ? null : Math.round(rawBallSpeed),
      timeSeconds: this.getNumber(data.GoalTime)
    });
    this.setGoalScored();
  }
  setGoalScored() {
    this.goalScored.set(true);
  }
  clearGoalScored() {
    this.goalDetails.set(null);
    this.goalScored.set(false);
  }
  isCurrentPlayer(player) {
    if (!this.isRecord(player)) {
      return false;
    }
    const shortcut = this.getNumber(player.Shortcut);
    const team = this.getNumber(player.TeamNum);
    if (shortcut !== null && team !== null && this.currentPlayerShortcut !== null && this.currentPlayerTeam !== null) {
      return shortcut === this.currentPlayerShortcut && team === this.currentPlayerTeam;
    }
    return typeof player.Name === "string" && this.currentPlayerName !== null && player.Name === this.currentPlayerName;
  }
  updateCurrentPlayer(data) {
    const game = this.isRecord(data.Game) ? data.Game : null;
    const target = game && this.isRecord(game.Target) ? game.Target : null;
    const isReplay = data.bReplay === true || game?.bReplay === true;
    if (isReplay) {
      return;
    }
    if (!target || game?.bHasTarget !== true) {
      this.clearCurrentPlayer(true);
      return;
    }
    this.currentPlayerName = typeof target.Name === "string" ? target.Name : null;
    this.currentPlayerShortcut = this.getNumber(target.Shortcut);
    this.currentPlayerTeam = this.getNumber(target.TeamNum);
    this.playerTeam = this.currentPlayerTeam;
    if (this.currentPlayerTeam === 0 || this.currentPlayerTeam === 1) {
      this.rememberedPlayerTeam = this.currentPlayerTeam;
    }
    this.opposingTeam = this.currentPlayerTeam === 0 ? 1 : this.currentPlayerTeam === 1 ? 0 : null;
  }
  clearCurrentPlayer(preserveTeam = false) {
    this.currentPlayerName = null;
    this.currentPlayerShortcut = null;
    this.currentPlayerTeam = null;
    this.playerTeam = null;
    this.opposingTeam = null;
    if (!preserveTeam) {
      this.rememberedPlayerTeam = null;
    }
  }
  getNumber(value) {
    return typeof value === "number" && Number.isFinite(value) ? value : null;
  }
  getStatsPort() {
    const configuredPort = Number(this.getConfigValue("statsPort"));
    return Number.isInteger(configuredPort) && configuredPort > 0 && configuredPort <= 65535 ? configuredPort : 49123;
  }
  hasEventAccessPermission() {
    return this.getConfigValue("allowEventAccess") === true;
  }
  shouldAutoFocus() {
    return this.getConfigValue("autoFocus") === true && this.getConfigValue("allowFocusGrab") === true;
  }
  updateFocusRequirement(required) {
    if (this.focusRequired === required) {
      return;
    }
    this.focusRequired = required;
    void this.ctx.setRequireFocus(required).catch((error) => {
      if (required) {
        this.focusRequired = false;
      }
      console.error("Failed to update the Rocket League widget focus requirement.", error);
    });
  }
  async maintainFocus() {
    if (!this.focusRequired || !this.shouldAutoFocus() || !this.inMatch() && !this.matchEnded || rocketLeagueMatchLifecycle === "ended" && !this.matchEnded || this.focusCheckInFlight || Date.now() - this.lastFocusRepairAt < 1500) {
      return;
    }
    this.focusCheckInFlight = true;
    try {
      if (!await this.ctx.isWidgetViewFocused()) {
        this.lastFocusRepairAt = Date.now();
        await this.ctx.focusWidgetView();
      }
    } catch (error) {
      console.error("Failed to verify the Rocket League widget focus.", error);
    } finally {
      this.focusCheckInFlight = false;
    }
  }
  setEventAccessDeniedStatus() {
    this.connected.set(false);
    this.inMatch.set(false);
    this.isReplay.set(false);
    this.hasFocusedCurrentMatch = false;
    this.matchEnded = false;
    this.updateFocusRequirement(false);
    this.clearCurrentPlayer();
    this.state.set(null);
    this.lastMessageAt = 0;
    this.error = "Allow event access is disabled in the widget settings.";
    this.setStatus("ENABLE EVENT ACCESS IN WIDGET SETTINGS");
  }
  getConfigValue(key) {
    const payloadConfig = this.config.config;
    if (!payloadConfig || typeof payloadConfig !== "object" || Array.isArray(payloadConfig)) {
      return void 0;
    }
    return payloadConfig[key];
  }
  isEffectsLevel(value) {
    return value === "none" || value === "reduced" || value === "default" || value === "max" || value === "hurting";
  }
  updateInactiveMatchState() {
    if (!this.connected() || this.matchEnded) {
      return;
    }
    if (!this.lastMessageAt || Date.now() - this.lastMessageAt >= 5e3) {
      this.clearCurrentPlayer();
      this.isReplay.set(false);
      this.hasFocusedCurrentMatch = false;
      this.matchEnded = false;
      this.updateFocusRequirement(false);
      this.state.set(null);
      this.clearGoalScored();
      this.inMatch.set(false);
      this.setStatus("WAITING FOR MATCH START");
    }
  }
  setStatus(status) {
    if (this.status === status) {
      return;
    }
    this.status = status;
    this.updateStatusElement();
  }
  updateStatusElement() {
    if (this.statusElement) {
      this.statusElement.textContent = this.status;
    }
  }
  scheduleReconnect() {
    if (this.reconnectTimer || !this.hasEventAccessPermission()) {
      return;
    }
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, 5e3);
  }
  clearReconnectTimer() {
    if (!this.reconnectTimer) {
      return;
    }
    clearTimeout(this.reconnectTimer);
    this.reconnectTimer = null;
  }
  detachSocket(socket) {
    if (!socket) {
      return;
    }
    for (const unsubscribe of this.socketUnsubscribers) {
      unsubscribe();
    }
    this.socketUnsubscribers = [];
  }
};
const template = `<div class="widget">
  {{#if showGoalAnimation() && goalScored() }}
    <div class="goal-score-wrapper" style="--team-color: #{{ state()?.Game?.Teams?.filter(team => team.TeamNum === goalDetails()?.teamNum)[0]?.ColorPrimary || '0fff0f' }}">
      <div class="goal-score">
        <div class="goal-label-group">
          <div class="goal-label">
            <div class="goal-label-line">
              <span>GOAL!</span><span>GOAL!</span><span>GOAL!</span><span>GOAL!</span><span>GOAL!</span><span>GOAL!</span><span>GOAL!</span><span>GOAL!</span>
            </div>
            <div class="goal-label-line">
              <span>GOAL!</span><span>GOAL!</span><span>GOAL!</span><span>GOAL!</span><span>GOAL!</span><span>GOAL!</span><span>GOAL!</span><span>GOAL!</span>
            </div>
            <div class="goal-label-line">
              <span>GOAL!</span><span>GOAL!</span><span>GOAL!</span><span>GOAL!</span><span>GOAL!</span><span>GOAL!</span><span>GOAL!</span><span>GOAL!</span>
            </div>
            <div class="goal-label-line">
              <span>GOAL!</span><span>GOAL!</span><span>GOAL!</span><span>GOAL!</span><span>GOAL!</span><span>GOAL!</span><span>GOAL!</span><span>GOAL!</span>
            </div>
          </div>
        </div>
        <div class="goal-details-wrapper">
          <div class="goal-player">{{goalDetails()?.playerName ?? 'Unknown player'}}</div>
          <div class="goal-details">
            <div>{{formatBallSpeedMph(goalDetails()?.ballSpeed)}}<span>•</span>{{formatBallSpeedKmh(goalDetails()?.ballSpeed)}} <img src="{{ASSETS}}/img/goal_points.webp" /></div>
            <div>{{formatTime(goalDetails()?.timeSeconds)}} <img src="{{ASSETS}}/img/goal_clock.webp" /></div>
          </div>
        </div>
      </div>
    </div>
  {{/if}}

  <div class="replay-wrapper {{( !showGoalAnimation() && isReplay()) ? 'active' : ''}}">
    <div class="replay">
      <div class="replay-group">
        <span>replay</span><span>replay</span><span>replay</span><span>replay</span>
        <span>replay</span><span>replay</span><span>replay</span><span>replay</span>
        <span>replay</span><span>replay</span><span>replay</span><span>replay</span>
        <span>replay</span>
      </div>
      <div class="replay-group" aria-hidden="true">
        <span>replay</span><span>replay</span><span>replay</span><span>replay</span>
        <span>replay</span><span>replay</span><span>replay</span><span>replay</span>
        <span>replay</span><span>replay</span><span>replay</span><span>replay</span>
        <span>replay</span>
      </div>
    </div>
  </div>

  {{#if inMatch() }}
    <div class="match-container">
      <div class="center" style="--team-color-1: #{{state()?.Game?.Teams?.filter(team => team.TeamNum === leftTeamNum())[0]?.ColorPrimary}}; --team-color-2: #{{state()?.Game?.Teams?.filter(team => team.TeamNum === rightTeamNum())[0]?.ColorPrimary}}">
        <div class="scoreboard">
          <div class="score-1">{{state()?.Game?.Teams?.filter(team => team.TeamNum === leftTeamNum())[0]?.Score}}</div>
          <div class="time">{{formatTime(state()?.Game?.TimeSeconds)}}</div>
          <div class="score-2">{{state()?.Game?.Teams?.filter(team => team.TeamNum === rightTeamNum())[0]?.Score}}</div>
        </div>
        <div class="comparison-stats">
          <div class="comparison-stat">
            <div class="comparison-label">Score</div>
            <div class="comparison-bar" style="--left-share: {{comparisonShare('Score')}}%"></div>
          </div>
          <div class="comparison-stat">
            <div class="comparison-label">Goals</div>
            <div class="comparison-bar" style="--left-share: {{comparisonShare('Goals')}}%"></div>
          </div>
          <div class="comparison-stat">
            <div class="comparison-label">Assists</div>
            <div class="comparison-bar" style="--left-share: {{comparisonShare('Assists')}}%"></div>
          </div>
          <div class="comparison-stat">
            <div class="comparison-label">Shots</div>
            <div class="comparison-bar" style="--left-share: {{comparisonShare('Shots')}}%"></div>
          </div>
          <div class="comparison-stat">
            <div class="comparison-label">Saves</div>
            <div class="comparison-bar" style="--left-share: {{comparisonShare('Saves')}}%"></div>
          </div>
          <div class="comparison-stat">
            <div class="comparison-label">Demos</div>
            <div class="comparison-bar" style="--left-share: {{comparisonShare('Demos')}}%"></div>
          </div>
        </div>

      </div>
      
      {{#each (state()?.Game?.Teams ?? []) }}
        <div class="{{ this.TeamNum === leftTeamNum() ? 'left' : 'right' }}" style="--team-color: #{{state()?.Game?.Teams?.filter(team => team.TeamNum === this.TeamNum)[0]?.ColorPrimary}}">
          {{#each (state()?.Players ?? []).filter(player => player.TeamNum === this.TeamNum)}}
            <div class="player-container" style="--boost: {{ this.Boost }}%; --team-sizez: {{state()?.Game?.Teams.length}}">
              
              <div class="player-title">
                <div class="detail">
                  <div class="name"></div>
                  <div class="value">
                    <div class="name">
                      <div class="displayname">
                        {{ #if currentPlayerName === this.Name }} <span> {{/if}}
                          {{ this.Name }}
                        {{ #if currentPlayerName === this.Name }} </span> {{/if}}
                      </div>
                      <div class="platform-image">
                        {{#if this.PrimaryId.toLowerCase().startsWith('steam')}}
                          <img src="{{ASSETS}}/img/steam.png" />
                        {{/if}}
                        {{#if this.PrimaryId.toLowerCase().startsWith('xbox')}}
                          <img src="{{ASSETS}}/img/xbox.png" />
                        {{/if}}
                        {{#if this.PrimaryId.toLowerCase().startsWith('ps')}}
                          <img src="{{ASSETS}}/img/playstation.png" />
                        {{/if}}
                        {{#if this.PrimaryId.toLowerCase().startsWith('epic')}}
                          <img src="{{ASSETS}}/img/epic.png" />
                        {{/if}}
                        {{#if this.PrimaryId.toLowerCase().startsWith('nintendo') || this.PrimaryId.toLowerCase().startsWith('switch')}}
                          <img src="{{ASSETS}}/img/switch.png" />
                        {{/if}}
                      </div>
                    </div>
                  </div>
                </div>
                <div class="detail">
                  <div class="value">{{ this.Score }}</div>
                </div>
              </div>
              <div class="player-details">
                <div class="detail">
                  <div class="name">Goals</div>
                  <div class="value">{{ this.Goals }}</div>
                </div>
                <div class="detail">
                  <div class="name">Assists</div>
                  <div class="value">{{ this.Assists }}</div>
                </div>
                <div class="detail">
                  <div class="name">Saves</div>
                  <div class="value">{{ this.Saves }}</div>
                </div>   
                <div class="detail">
                  <div class="name">Shots</div>
                  <div class="value">{{ this.Shots }}</div>
                </div>       
              </div>
            </div>
          {{/each}}
        </div>
      {{/each}}
    </div>
  {{/if}}
  {{#if !inMatch() }}
    <div class="animated-background">
      <div class='grad'>
      </div>
    </div>
    <div class="inner-container">
      <div class="status-wrapper">
        {{#if !connected()}}
          <div class="dc-icon">
            <img src="{{ASSETS}}/img/rldc.png" />
          </div>
        {{/if}}
        <div class="status" data-role="status"></div>
      </div>
    </div>
  {{/if}}
  </div>
</div>
 
`;
const styles = '@font-face {\n  font-family: "rl-replica";\n  src: url("data:font/woff2;charset=utf-8;base64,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") format("woff2");\n  font-weight: bold;\n  font-style: normal;\n  font-display: swap;\n}\n@font-face {\n  font-family: "rl-replica";\n  src: url("data:font/woff2;charset=utf-8;base64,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") format("woff2");\n  font-weight: 900;\n  font-style: normal;\n  font-display: swap;\n}\n@font-face {\n  font-family: "rl-replica";\n  src: url("data:font/woff2;charset=utf-8;base64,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") format("woff2");\n  font-weight: 300;\n  font-style: normal;\n  font-display: swap;\n}\n@font-face {\n  font-family: "rl-replica";\n  src: url("data:font/woff2;charset=utf-8;base64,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") format("woff2");\n  font-weight: 500;\n  font-style: normal;\n  font-display: swap;\n}\n@font-face {\n  font-family: "rl-replica";\n  src: url("data:font/woff2;charset=utf-8;base64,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") format("woff2");\n  font-weight: 100;\n  font-style: normal;\n  font-display: swap;\n}\n@font-face {\n  font-family: "rl-replica";\n  src: url("data:font/woff2;charset=utf-8;base64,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") format("woff2");\n  font-weight: bold;\n  font-style: normal;\n  font-display: swap;\n}\n.widget {\n  --widget-margin: .25em;\n  --combined-invert-size: calc(var(--widget-margin) * 2);\n  position: fixed;\n  top: 0;\n  left: 0;\n  width: calc(var(--host-width) - var(--combined-invert-size));\n  height: calc(var(--host-height) - var(--combined-invert-size));\n  background: black;\n  margin: var(--widget-margin);\n  border-radius: 0.25em;\n  overflow: hidden;\n  font-family: "rl-replica", sans-serif;\n  font-size: calc((var(--host-width) + var(--host-height)) / 40);\n}\n\n.inner-container {\n  position: absolute;\n  top: 0;\n  left: 0;\n  width: 100%;\n  height: 100%;\n  z-index: 98;\n}\n.inner-container .status-wrapper {\n  display: flex;\n  flex-direction: column;\n  justify-content: center;\n  align-items: center;\n  height: 100%;\n}\n.inner-container .status-wrapper .dc-icon {\n  animation: pulse 1s linear infinite;\n  max-width: 3em;\n}\n.inner-container .status-wrapper .dc-icon img {\n  max-width: 100%;\n}\n.inner-container .status-wrapper .status {\n  text-shadow: 1px 1px 1px #535353, 1px 2px 1px #535353, 1px 3px 1px #535353, 1px 4px 1px #535353, 1px 5px 1px #535353;\n}\n\n.match-container {\n  display: flex;\n  position: relative;\n  width: 100%;\n  height: 100%;\n  font-size: 0.25em;\n}\n.match-container:before {\n  content: "";\n  position: absolute;\n  top: 0;\n  left: 0;\n  width: 100%;\n  height: 100%;\n  background: url("{{ASSETS}}/img/bg.png");\n  background-size: cover;\n  background-position: center center;\n  opacity: 0.5;\n}\n.match-container .left,\n.match-container .right {\n  display: flex;\n  flex-direction: column;\n  position: absolute;\n  justify-content: center;\n  top: 0;\n  height: 100%;\n  width: 100%;\n  padding: 0 1em;\n  width: calc(var(--host-width) * 0.3);\n  height: var(--host-height);\n}\n.match-container .left .player-container {\n  border-left: 1em solid var(--team-color);\n}\n.match-container .left .player-container .player-title {\n  order: 2;\n  align-items: end;\n}\n.match-container .left .player-container .player-title .detail {\n  align-items: end;\n}\n.match-container .left .player-container:after {\n  left: 0;\n}\n.match-container .right {\n  right: 0;\n  text-align: right;\n}\n.match-container .right .player-container {\n  border-right: 1em solid var(--team-color);\n}\n.match-container .right .player-container:after {\n  right: 0;\n}\n.match-container .right .displayname {\n  order: 1 !important;\n  justify-content: start !important;\n}\n.match-container .right .platform-image {\n  order: 2 !important;\n}\n.match-container .player-container {\n  --team-size: 4;\n  --boost-height: .35em;\n  --card-padding: .5em;\n  --max-card-height: calc(calc(var(--host-height) / var(--team-size)) - calc(var(--card-padding) * 6));\n  position: relative;\n  display: flex;\n  margin-bottom: 1em;\n  border-radius: 0.5em;\n  padding: var(--card-padding);\n  background: rgba(0, 0, 0, 0.75);\n  height: var(--max-card-height);\n  max-height: 0;\n  overflow: hidden;\n  padding-top: calc(var(--card-padding) + var(--boost-height));\n  transform: scale(0.7);\n  opacity: 0;\n  animation: playerIn 250ms forwards;\n}\n.match-container .player-container:before {\n  background: var(--team-color);\n  content: "";\n  left: 0;\n  top: 0;\n  position: absolute;\n  width: 100%;\n  height: 100%;\n  z-index: -1;\n  opacity: 0.05;\n}\n.match-container .player-container:after {\n  content: "";\n  position: absolute;\n  top: 0;\n  height: var(--boost-height);\n  width: var(--boost);\n  transition: width 100ms linear;\n  background: rgba(255, 255, 255, 0.75);\n}\n.match-container .player-container .player-score .detail,\n.match-container .player-container .player-title .detail {\n  align-items: center;\n  width: 100%;\n}\n.match-container .player-container .player-score {\n  flex-wrap: nowrap;\n}\n.match-container .player-container .player-title {\n  flex-direction: column;\n  flex-wrap: nowrap !important;\n  align-items: start;\n  flex-grow: 1;\n}\n.match-container .player-container .player-title .detail {\n  align-items: start;\n  width: 100%;\n}\n.match-container .player-container .player-title .detail:first-child {\n  justify-content: end;\n}\n.match-container .player-container .player-title .detail:last-child {\n  justify-content: start;\n}\n.match-container .player-container .player-title,\n.match-container .player-container .player-score,\n.match-container .player-container .player-details {\n  display: flex;\n  flex-wrap: wrap;\n  width: 25%;\n}\n.match-container .player-container .player-title .detail,\n.match-container .player-container .player-score .detail,\n.match-container .player-container .player-details .detail {\n  display: flex;\n  flex-direction: column;\n  justify-content: center;\n  flex-grow: 1;\n  width: 50%;\n}\n.match-container .player-container .player-title .detail .name,\n.match-container .player-container .player-score .detail .name,\n.match-container .player-container .player-details .detail .name {\n  display: flex;\n  justify-content: center;\n  align-items: end;\n  font-size: 0.7em;\n  line-height: 0.5em;\n  text-transform: uppercase;\n}\n.match-container .player-container .player-title .detail .value,\n.match-container .player-container .player-score .detail .value,\n.match-container .player-container .player-details .detail .value {\n  display: flex;\n  justify-content: center;\n  align-items: center;\n  font-size: 1.5em;\n  font-weight: 100;\n}\n.match-container .player-container .player-title .detail .value .name,\n.match-container .player-container .player-score .detail .value .name,\n.match-container .player-container .player-details .detail .value .name {\n  flex-direction: row;\n  align-items: center;\n  flex-wrap: nowrap;\n  font-weight: bold;\n}\n.match-container .player-container .player-title .detail .value .name .displayname,\n.match-container .player-container .player-score .detail .value .name .displayname,\n.match-container .player-container .player-details .detail .value .name .displayname {\n  display: flex;\n  align-items: center;\n  justify-content: end;\n  font-size: 2em;\n  height: 1em;\n  color: var(--text-color);\n  opacity: 0.75;\n  order: 2;\n  flex-wrap: nowrap;\n  text-wrap: nowrap;\n  overflow: hidden;\n  max-width: 12em;\n  text-overflow: ellipsis;\n}\n.match-container .player-container .player-title .detail .value .name .displayname:has(span),\n.match-container .player-container .player-score .detail .value .name .displayname:has(span),\n.match-container .player-container .player-details .detail .value .name .displayname:has(span) {\n  color: white;\n  opacity: 1;\n}\n.match-container .player-container .player-title .detail .value .name .platform-image,\n.match-container .player-container .player-score .detail .value .name .platform-image,\n.match-container .player-container .player-details .detail .value .name .platform-image {\n  display: flex;\n  align-items: center;\n  padding-top: 0.4em;\n  margin: 0 0.25em;\n  opacity: 0.5;\n  order: 1;\n}\n.match-container .player-container .player-title .detail .value .name .platform-image img,\n.match-container .player-container .player-score .detail .value .name .platform-image img,\n.match-container .player-container .player-details .detail .value .name .platform-image img {\n  height: 1.5em;\n}\n\n.goal-score-wrapper {\n  position: absolute;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  top: 0;\n  left: 0;\n  width: 100%;\n  height: 100%;\n  background: rgba(0, 0, 0, 0.5);\n  backdrop-filter: blur(30px);\n  z-index: 9999;\n  transition: opacity 350ms ease-in-out;\n}\n.goal-score-wrapper .goal-score {\n  position: relative;\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  width: 100%;\n  height: 100%;\n  gap: 0.35em;\n}\n.goal-score-wrapper .goal-score:before {\n  content: "";\n  position: absolute;\n  top: 0;\n  left: 0;\n  width: 100%;\n  height: 100%;\n  background: linear-gradient(-45deg, var(--team-color), #000, var(--team-color), #000);\n  background-size: 400% 400%;\n  animation: gradient 10s ease infinite;\n  opacity: 0.25;\n}\n.goal-score-wrapper .goal-score .goal-label-group {\n  position: absolute;\n  top: 0;\n  left: -50%;\n  width: 100%;\n  font-size: 2em;\n  font-weight: bold;\n}\n.goal-score-wrapper .goal-score .goal-label-group .goal-label {\n  transform: rotate(-35deg);\n}\n.goal-score-wrapper .goal-score .goal-label-group .goal-label .goal-label-line {\n  animation: float-left 30s linear infinite;\n}\n.goal-score-wrapper .goal-score .goal-label-group .goal-label .goal-label-line:nth-child(even) {\n  padding-left: 2em;\n}\n.goal-score-wrapper .goal-score .goal-label-group .goal-label span {\n  margin-right: 1em;\n}\n.goal-score-wrapper .goal-score .goal-details-wrapper {\n  display: flex;\n  align-items: end;\n  flex-direction: column;\n  position: absolute;\n  top: 10%;\n  height: 80%;\n  right: 1em;\n  width: 50%;\n  overflow: hidden;\n  color: var(--team-color);\n}\n.goal-score-wrapper .goal-score .goal-details-wrapper .goal-player {\n  text-align: right;\n  font-size: 1.5em;\n  font-weight: 600;\n}\n.goal-score-wrapper .goal-score .goal-details-wrapper .goal-details {\n  display: flex;\n  flex-direction: column;\n  text-align: right;\n  flex-grow: 1;\n  gap: 1em;\n  font-size: 0.8em;\n  opacity: 0.75;\n  color: #fff;\n}\n.goal-score-wrapper .goal-score .goal-details-wrapper .goal-details div {\n  display: flex;\n  justify-content: end;\n  align-items: center;\n}\n.goal-score-wrapper .goal-score .goal-details-wrapper .goal-details div:first-child {\n  align-items: start;\n  flex-grow: 1;\n}\n.goal-score-wrapper .goal-score .goal-details-wrapper .goal-details div span {\n  padding: 0 0.5em;\n}\n.goal-score-wrapper .goal-score .goal-details-wrapper .goal-details div img {\n  width: 1.5em;\n  margin-left: 0.25em;\n}\n\n.replay-wrapper {\n  position: absolute;\n  display: flex;\n  align-items: center;\n  top: calc(var(--host-height) * 0.18 * -1);\n  left: 0;\n  width: 100%;\n  height: calc(var(--host-height) * 0.18);\n  background: rgba(0, 0, 0, 0.5);\n  overflow: hidden;\n  pointer-events: none;\n  z-index: 9999;\n  mask-image: linear-gradient(90deg, transparent 0%, #000 8%, #000 92%, transparent 100%);\n  transition: top 180ms ease;\n  backdrop-filter: blur(30px);\n}\n.replay-wrapper.active {\n  top: 0;\n}\n.replay-wrapper .replay {\n  display: flex;\n  flex: none;\n  width: max-content;\n  animation: replay-marquee 60s linear infinite;\n  will-change: transform;\n}\n.replay-wrapper .replay .replay-group {\n  display: flex;\n  flex: none;\n  align-items: center;\n  padding-right: 3em;\n}\n.replay-wrapper .replay span {\n  flex: none;\n  color: #fff;\n  font-size: 1em;\n  font-weight: 900;\n  letter-spacing: 0.04em;\n  margin-right: 5em;\n  line-height: 1;\n  text-transform: uppercase;\n}\n\n@keyframes replay-marquee {\n  from {\n    transform: translate3d(0, 0, 0);\n  }\n  to {\n    transform: translate3d(-50%, 0, 0);\n  }\n}\n@media (prefers-reduced-motion: reduce) {\n  .replay-wrapper .replay {\n    animation: none;\n  }\n}\n.center {\n  display: flex;\n  flex-direction: column;\n  width: calc(var(--host-width) * 0.3);\n  height: 100%;\n  position: absolute;\n  top: 0;\n  left: calc(var(--host-width) * 0.35);\n}\n.center .scoreboard {\n  position: relative;\n  width: 100%;\n  height: calc(var(--host-height) * 0.18);\n  background: #1c1c1c;\n  background: linear-gradient(0deg, rgb(28, 28, 28) 0%, rgb(10, 10, 10) 100%);\n  display: flex;\n  clip-path: polygon(0 0, 100% 0, 90% 100%, 10% 100%);\n}\n.center .scoreboard:before, .center .scoreboard:after {\n  content: "";\n  position: absolute;\n  width: 50%;\n  height: 100%;\n  top: 0;\n  opacity: 0.5;\n}\n.center .scoreboard:before {\n  background: radial-gradient(circle, var(--team-color-1) 0%, transparent 100%);\n  left: -25%;\n}\n.center .scoreboard:after {\n  background: radial-gradient(circle, var(--team-color-2) 0%, transparent 100%);\n  right: -25%;\n}\n.center .scoreboard .score-1,\n.center .scoreboard .score-2,\n.center .scoreboard .time {\n  display: flex;\n  justify-content: center;\n  align-items: center;\n  font-size: 3em;\n  font-weight: bold;\n}\n.center .scoreboard .score-1,\n.center .scoreboard .score-2 {\n  width: 25%;\n  padding: 0 1em;\n}\n.center .scoreboard .time {\n  width: 50%;\n  font-weight: 100;\n}\n.center .comparison-stats {\n  display: flex;\n  flex: 1;\n  flex-direction: column;\n  justify-content: space-evenly;\n  gap: 0.6em;\n  padding: 1em 1.5em 2em;\n}\n.center .comparison-stat {\n  width: 100%;\n}\n.center .comparison-label {\n  margin-bottom: 0.5em;\n  color: rgba(255, 255, 255, 0.65);\n  font-size: 1.1em;\n  font-weight: 600;\n  line-height: 1;\n  text-align: center;\n  text-transform: uppercase;\n}\n.center .comparison-bar {\n  --left-share: 50%;\n  position: relative;\n  width: 100%;\n  height: 0.35em;\n  background: linear-gradient(90deg, var(--team-color-1, #1873ff) 0 var(--left-share), var(--team-color-2, #c26418) var(--left-share) 100%);\n  box-shadow: 0 0 0.3em rgba(0, 0, 0, 0.5);\n  transition: background 120ms linear;\n}\n.center .comparison-bar:after {\n  content: "";\n  position: absolute;\n  top: -0.35em;\n  left: var(--left-share);\n  width: 0.16em;\n  height: 1.05em;\n  background: #fff;\n  box-shadow: 0 0 0.25em rgba(255, 255, 255, 0.75);\n  transform: translateX(-50%);\n  transition: left 120ms linear;\n}\n\n.animated-background {\n  background: var(--color-background);\n}\n.animated-background .grad {\n  height: var(--host-height);\n  background: url("{{ASSETS}}/img/bg.png");\n  background-size: cover;\n  background-position: center center;\n}\n.animated-background .squares {\n  height: 100%;\n  display: flex;\n  justify-content: space-around;\n  overflow: hidden;\n}\n.animated-background .square {\n  -webkit-animation: squares 9.5s linear infinite;\n  animation: squares 9.5s linear infinite;\n  align-self: flex-end;\n  width: 1em;\n  height: 1em;\n  transform: translateY(100%);\n  background: #fff;\n  opacity: 0.5;\n}\n.animated-background .square:nth-child(2) {\n  height: 1.5em;\n  width: 3em;\n  -webkit-animation-delay: 1s;\n  animation-delay: 1s;\n  -webkit-animation-duration: 17s;\n  animation-duration: 17s;\n  -webkit-filter: blur(5px);\n  filter: blur(5px);\n}\n.animated-background .square:nth-child(3) {\n  height: 2em;\n  width: 1em;\n  -webkit-animation-delay: 1.5s;\n  animation-delay: 1.5s;\n  -webkit-animation-duration: 8s;\n  animation-duration: 8s;\n  -webkit-filter: blur();\n  filter: blur();\n}\n.animated-background .square:nth-child(4) {\n  height: 1em;\n  width: 1.5em;\n  -webkit-animation-delay: 0.5s;\n  animation-delay: 0.5s;\n  -webkit-filter: blur(3px);\n  filter: blur(3px);\n  -webkit-animation-duration: 13s;\n  animation-duration: 13s;\n}\n.animated-background .square:nth-child(5) {\n  height: 1.25em;\n  width: 2em;\n  -webkit-animation-delay: 4s;\n  animation-delay: 4s;\n  -webkit-filter: blur(2px);\n  filter: blur(2px);\n  -webkit-animation-duration: 11s;\n  animation-duration: 11s;\n}\n.animated-background .square:nth-child(6) {\n  height: 2.5em;\n  width: 2em;\n  -webkit-animation-delay: 2s;\n  animation-delay: 2s;\n  -webkit-filter: blur(1px);\n  filter: blur(1px);\n  -webkit-animation-duration: 9s;\n  animation-duration: 9s;\n}\n.animated-background .square:nth-child(7) {\n  height: 5em;\n  width: 2em;\n  -webkit-filter: blur(2.5px);\n  filter: blur(2.5px);\n  -webkit-animation-duration: 12s;\n  animation-duration: 12s;\n}\n.animated-background .square:nth-child(8) {\n  height: 1em;\n  width: 3em;\n  -webkit-animation-delay: 5s;\n  animation-delay: 5s;\n  -webkit-filter: blur(6px);\n  filter: blur(6px);\n  -webkit-animation-duration: 18s;\n  animation-duration: 18s;\n}\n.animated-background .square:nth-child(9) {\n  height: 1.5em;\n  width: 2em;\n  -webkit-filter: blur(0.5px);\n  filter: blur(0.5px);\n  -webkit-animation-duration: 9s;\n  animation-duration: 9s;\n}\n.animated-background .square:nth-child(9) {\n  height: 3em;\n  width: 2.4em;\n  -webkit-animation-delay: 6s;\n  animation-delay: 6s;\n  -webkit-filter: blur(0.5px);\n  filter: blur(0.5px);\n  -webkit-animation-duration: 12s;\n  animation-duration: 12s;\n}\n\n@-webkit-keyframes squares {\n  from {\n    transform: translateY(100%) rotate(-50deg);\n  }\n  to {\n    transform: translateY(calc(-100vh - 100%)) rotate(20deg);\n  }\n}\n@keyframes squares {\n  from {\n    transform: translateY(100%) rotate(-50deg);\n  }\n  to {\n    transform: translateY(calc(-100vh - 100%)) rotate(20deg);\n  }\n}\n@keyframes pulse {\n  0%, 100% {\n    opacity: 1;\n  }\n  50% {\n    opacity: 0.5;\n  }\n}\n@keyframes float-left {\n  from {\n    transform: translateX(0);\n  }\n  to {\n    transform: translateX(-100%);\n  }\n}\n@keyframes gradient {\n  0% {\n    background-position: 0% 50%;\n  }\n  50% {\n    background-position: 100% 50%;\n  }\n  100% {\n    background-position: 0% 50%;\n  }\n}\n@keyframes playerIn {\n  0% {\n    transform: scale(0.7);\n    opacity: 0;\n    max-height: 0;\n  }\n  100% {\n    transform: scale(1);\n    opacity: 1;\n    max-height: calc(var(--host-height) * 0.3);\n  }\n}';
const DisplayDuckWidget2 = createWidgetClass(DisplayDuckWidget$1, { template, styles });
const Widget = DisplayDuckWidget2;
const displayduckRocketLeague_livestats_entry = { DisplayDuckWidget: DisplayDuckWidget2, Widget };
export {
  DisplayDuckWidget2 as DisplayDuckWidget,
  Widget,
  displayduckRocketLeague_livestats_entry as default
};
//# sourceMappingURL=livestats.js.map
