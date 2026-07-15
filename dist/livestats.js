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
const focusWidgetView = (configuredWidgetId) => invoke("controller_widget_focus_view", { configuredWidgetId });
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
          String(this.payload?.configuredWidgetId ?? "").trim()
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
      const renderTemplate = createTemplateRenderer(finalTemplate);
      const html = renderTemplate(scope);
      const nextMarkup = `<style>${finalStyles}</style>${html}`;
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
    this.previousTeamScores = null;
    this.previousPlayerGoals = /* @__PURE__ */ new Map();
    this.goalScoredTimer = null;
    this.hasFocusedCurrentMatch = false;
    this.focusRequired = false;
    this.matchEnded = false;
    this.config = ctx.payload ?? {};
    this.showConfig = signal(false);
    this.connected = signal(false);
    this.inMatch = signal(false);
    this.isReplay = signal(false);
    this.goalScored = signal(false);
    this.goalDetails = signal(null);
    this.state = signal(null);
    const configuredEffectsLevel = this.getConfigValue("visualEffects");
    this.effectsLevel = signal(this.isEffectsLevel(configuredEffectsLevel) ? configuredEffectsLevel : "default");
  }
  afterRender() {
    this.statusElement = this.ctx.mount.querySelector('[data-role="status"]');
    this.updateStatusElement();
  }
  onInit() {
    this.dataMonitorTimer = setInterval(() => {
      this.updateInactiveMatchState();
    }, 1e3);
    this.connect();
  }
  onUpdate(payload) {
    const hadEventAccess = this.hasEventAccessPermission();
    this.config = payload ?? {};
    const hasEventAccess = this.hasEventAccessPermission();
    if (this.focusRequired && !this.shouldAutoFocus()) {
      this.updateFocusRequirement(false);
    } else if (this.inMatch() && this.shouldAutoFocus()) {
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
    if (message.Event.toLowerCase().includes("goal")) {
      console.log("[Rocket League] Goal event received", {
        event: message.Event,
        receivedAt: (/* @__PURE__ */ new Date()).toISOString(),
        data: message.Data
      });
    }
    switch (message.Event) {
      case "UpdateState": {
        if (this.matchEnded) {
          this.isReplay.set(this.isReplayState(message.Data));
          this.state.set(message.Data);
          this.inMatch.set(false);
          break;
        }
        if (this.isMatchState(message.Data)) {
          const isFirstLiveState = !this.hasFocusedCurrentMatch;
          this.hasFocusedCurrentMatch = true;
          this.updateCurrentPlayer(message.Data);
          const isReplay = this.isReplayState(message.Data);
          this.isReplay.set(isReplay);
          this.updateGoalScored(message.Data);
          this.state.set(message.Data);
          this.inMatch.set(true);
          if (isFirstLiveState && !isReplay) {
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
          this.setStatus("NOT IN A MATCH");
        }
        break;
      }
      case "MatchCreated":
      case "MatchStarted":
      case "RoundStarted": {
        this.matchEnded = false;
        if (message.Event === "MatchCreated" || message.Event === "MatchStarted") {
          this.clearGoalScored();
        }
        if (message.Event !== "RoundStarted") {
          this.hasFocusedCurrentMatch = false;
        }
        this.inMatch.set(true);
        this.setStatus("IN A MATCH");
        break;
      }
      case "MatchEnded":
      case "MatchDestroyed": {
        this.clearCurrentPlayer();
        this.isReplay.set(false);
        this.hasFocusedCurrentMatch = false;
        this.matchEnded = true;
        this.updateFocusRequirement(false);
        this.state.set(null);
        this.clearGoalScored();
        this.inMatch.set(false);
        this.setStatus("NOT IN A MATCH");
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
    const total = blue + orange;
    return total > 0 ? blue / total * 100 : 50;
  }
  formatTime(value) {
    const seconds = Math.max(0, Math.floor(this.getNumber(value) ?? 0));
    const minutesPart = Math.floor(seconds / 60).toString().padStart(2, "0");
    const secondsPart = (seconds % 60).toString().padStart(2, "0");
    return `${minutesPart}:${secondsPart}`;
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
  updateGoalScored(data) {
    const scores = this.getTeamScores(data);
    const previousPlayerGoals = this.previousPlayerGoals;
    const currentPlayerGoals = this.getPlayerGoals(data);
    if (!scores || this.isReplayState(data)) {
      this.previousTeamScores = scores;
      this.previousPlayerGoals = currentPlayerGoals;
      return;
    }
    const previousScores = this.previousTeamScores;
    this.previousTeamScores = scores;
    this.previousPlayerGoals = currentPlayerGoals;
    if (previousScores && (scores[0] > previousScores[0] || scores[1] > previousScores[1])) {
      const scoringTeams = [0, 1].filter(
        (teamNum) => scores[teamNum] > previousScores[teamNum]
      );
      const game = this.isRecord(data.Game) ? data.Game : null;
      const ball = game && this.isRecord(game.Ball) ? game.Ball : null;
      const ballSpeed = ball ? this.getNumber(ball.Speed) : null;
      const timeSeconds = game ? this.getNumber(game.TimeSeconds) : null;
      const players = Array.isArray(data.Players) ? data.Players : [];
      const scorers = players.filter((player) => {
        if (!this.isRecord(player)) {
          return false;
        }
        const playerKey = this.getPlayerKey(player);
        const goals = this.getNumber(player.Goals) ?? 0;
        return goals > (previousPlayerGoals.get(playerKey) ?? 0);
      }).map((player) => ({
        name: player.Name ?? null,
        teamNum: player.TeamNum ?? null,
        shortcut: player.Shortcut ?? null,
        goals: player.Goals ?? 0,
        playerSpeed: player.Speed ?? null
      }));
      const scoringPlayer = scorers[0] ?? null;
      this.goalDetails.set({
        playerName: scoringPlayer && typeof scoringPlayer.name === "string" ? scoringPlayer.name : null,
        teamNum: scoringPlayer ? this.getNumber(scoringPlayer.teamNum) : null,
        ballSpeed,
        timeSeconds
      });
      console.log("[Rocket League] Goal detected from UpdateState", {
        event: "UpdateState",
        receivedAt: (/* @__PURE__ */ new Date()).toISOString(),
        scoringTeams,
        teamScores: scores,
        matchTimeSeconds: timeSeconds,
        scorers,
        goalSpeed: ballSpeed,
        data
      });
      this.setGoalScored();
    }
  }
  getPlayerGoals(data) {
    const goals = /* @__PURE__ */ new Map();
    const players = Array.isArray(data.Players) ? data.Players : [];
    for (const player of players) {
      if (!this.isRecord(player)) {
        continue;
      }
      goals.set(this.getPlayerKey(player), this.getNumber(player.Goals) ?? 0);
    }
    return goals;
  }
  getPlayerKey(player) {
    return String(
      player.PrimaryId ?? `${player.Name ?? ""}:${player.TeamNum ?? ""}:${player.Shortcut ?? ""}`
    );
  }
  getTeamScores(data) {
    const game = this.isRecord(data.Game) ? data.Game : null;
    const teams = game && Array.isArray(game.Teams) ? game.Teams : null;
    if (!teams) {
      return null;
    }
    const scores = [0, 0];
    let foundTeam = false;
    for (const team of teams) {
      if (!this.isRecord(team)) {
        continue;
      }
      const teamNum = this.getNumber(team.TeamNum);
      if (teamNum !== 0 && teamNum !== 1) {
        continue;
      }
      scores[teamNum] = this.getNumber(team.Score) ?? 0;
      foundTeam = true;
    }
    return foundTeam ? scores : null;
  }
  setGoalScored() {
    this.goalScored.set(true);
    if (this.goalScoredTimer) {
      clearTimeout(this.goalScoredTimer);
    }
    this.goalScoredTimer = setTimeout(() => {
      this.goalScoredTimer = null;
      this.goalScored.set(false);
    }, 5e3);
  }
  clearGoalScored() {
    if (this.goalScoredTimer) {
      clearTimeout(this.goalScoredTimer);
      this.goalScoredTimer = null;
    }
    this.previousTeamScores = null;
    this.previousPlayerGoals.clear();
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
    if (!target || isReplay || game?.bHasTarget !== true) {
      this.clearCurrentPlayer();
      return;
    }
    this.currentPlayerName = typeof target.Name === "string" ? target.Name : null;
    this.currentPlayerShortcut = this.getNumber(target.Shortcut);
    this.currentPlayerTeam = this.getNumber(target.TeamNum);
    this.playerTeam = this.currentPlayerTeam;
    this.opposingTeam = this.currentPlayerTeam === 0 ? 1 : this.currentPlayerTeam === 1 ? 0 : null;
  }
  clearCurrentPlayer() {
    this.currentPlayerName = null;
    this.currentPlayerShortcut = null;
    this.currentPlayerTeam = null;
    this.playerTeam = null;
    this.opposingTeam = null;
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
    if (!this.connected()) {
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
      this.setStatus("NOT IN A MATCH?");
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

  <div class="goal-score-wrapper {{ goalScored() && !isReplay() ? 'active' : ''}}">
    <div class="goal-score">
      <div class="goal-label">GOAL!</div>
      <div class="goal-player">{{goalDetails()?.playerName ?? 'Unknown player'}}</div>
      <div class="goal-details">
        <span>{{goalDetails()?.ballSpeed ?? '--'}} speed</span>
        <span>{{formatTime(goalDetails()?.timeSeconds)}}</span>
      </div>
    </div>
  </div>

  <div class="replay-wrapper {{isReplay() ? 'active' : ''}}">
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
      <div class="center" style="--team-color-1: #{{state()?.Game?.Teams?.filter(team => team.TeamNum === 0)[0]?.ColorPrimary}}; --team-color-2: #{{state()?.Game?.Teams?.filter(team => team.TeamNum === 1)[0]?.ColorPrimary}}">
        <div class="scoreboard">
          <div class="score-1">{{state()?.Game?.Teams[0].Score}}</div>
          <div class="time">{{formatTime(state()?.Game?.TimeSeconds)}}</div>
          <div class="score-2">{{state()?.Game?.Teams[1].Score}}</div>
        </div>
        <div class="comparison-stats">
          <div class="comparison-stat">
            <div class="comparison-label">Score</div>
            <div class="comparison-bar" style="--blue-share: {{comparisonShare('Score')}}%"></div>
          </div>
          <div class="comparison-stat">
            <div class="comparison-label">Goals</div>
            <div class="comparison-bar" style="--blue-share: {{comparisonShare('Goals')}}%"></div>
          </div>
          <div class="comparison-stat">
            <div class="comparison-label">Assists</div>
            <div class="comparison-bar" style="--blue-share: {{comparisonShare('Assists')}}%"></div>
          </div>
          <div class="comparison-stat">
            <div class="comparison-label">Shots</div>
            <div class="comparison-bar" style="--blue-share: {{comparisonShare('Shots')}}%"></div>
          </div>
          <div class="comparison-stat">
            <div class="comparison-label">Saves</div>
            <div class="comparison-bar" style="--blue-share: {{comparisonShare('Saves')}}%"></div>
          </div>
          <div class="comparison-stat">
            <div class="comparison-label">Demos</div>
            <div class="comparison-bar" style="--blue-share: {{comparisonShare('Demos')}}%"></div>
          </div>
        </div>

      </div>
      
      {{#each (state()?.Game?.Teams ?? []) }}
        <div class="{{ this.TeamNum === 0 ? 'left' : 'right' }}" style="--team-color: #{{state()?.Game?.Teams?.filter(team => team.TeamNum === this.TeamNum)[0]?.ColorPrimary}}">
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
      {{#if effectsLevel() === 'max' || effectsLevel() == 'hurting' }}
        <div class="animated-background">
          <div class='grad'>
            <div class='squares'>
              <div class='square'></div><div class='square'></div><div class='square'></div><div class='square'></div><div class='square'></div><div class='square'></div><div class='square'></div><div class='square'></div><div class='square'></div><div class='square'></div>
            </div>
          </div>
        </div>
      {{/if}}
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
const styles = '.widget {\n  --widget-margin: .25em;\n  --combined-invert-size: calc(var(--widget-margin) * 2);\n  position: fixed;\n  top: 0;\n  left: 0;\n  width: calc(var(--host-width) - var(--combined-invert-size));\n  height: calc(var(--host-height) - var(--combined-invert-size));\n  background: black;\n  margin: var(--widget-margin);\n  border-radius: 0.25em;\n  border: var(--border-size) solid rgba(255, 255, 255, 0.1);\n  overflow: hidden;\n  font-size: calc((var(--host-width) + var(--host-height)) / 40);\n}\n.widget:after {\n  content: "";\n  position: absolute;\n  top: 0;\n  left: 0;\n  height: 100%;\n  width: 100%;\n  box-shadow: inset 0px 0px 0px 5px rgba(255, 255, 255, 0.2);\n  z-index: 99;\n  pointer-events: none;\n}\n\n.inner-container {\n  position: absolute;\n  top: 0;\n  left: 0;\n  width: 100%;\n  height: 100%;\n  z-index: 98;\n}\n.inner-container .status-wrapper {\n  display: flex;\n  flex-direction: column;\n  justify-content: center;\n  align-items: center;\n  height: 100%;\n}\n.inner-container .status-wrapper .dc-icon {\n  animation: pulse 1s linear infinite;\n  max-width: 3em;\n}\n.inner-container .status-wrapper .dc-icon img {\n  max-width: 100%;\n}\n\n.match-container {\n  display: flex;\n  position: relative;\n  width: 100%;\n  height: 100%;\n  font-size: 0.25em;\n}\n.match-container:before {\n  content: "";\n  position: absolute;\n  top: 0;\n  left: 0;\n  width: 100%;\n  height: 100%;\n  background: url(http://asset.localhost/G%3A%2Fgrx%2FFlockSuite%2Fdisplayduck%2Fpacks-local%2Fenabled%2Fdisplayduck-rocket-league/img/rltop.jpg);\n  background-size: cover;\n  background-position: center center;\n  opacity: 0.5;\n  filter: blur(10px);\n}\n.match-container .left,\n.match-container .right {\n  display: flex;\n  flex-direction: column;\n  position: absolute;\n  justify-content: center;\n  top: 0;\n  height: 100%;\n  width: 100%;\n  padding: 0 1em;\n  width: calc(var(--host-width) * 0.3);\n  height: var(--host-height);\n}\n.match-container .left .player-container {\n  border-left: 1em solid var(--team-color);\n}\n.match-container .left .player-container .player-title {\n  order: 2;\n  align-items: end;\n}\n.match-container .left .player-container .player-title .detail {\n  align-items: end;\n}\n.match-container .left .player-container:after {\n  left: 0;\n}\n.match-container .right {\n  right: 0;\n  text-align: right;\n}\n.match-container .right .player-container {\n  border-right: 1em solid var(--team-color);\n}\n.match-container .right .player-container:after {\n  right: 0;\n}\n.match-container .right .displayname {\n  order: 1 !important;\n}\n.match-container .right .platform-image {\n  order: 2 !important;\n}\n.match-container .player-container {\n  --team-size: 4;\n  --boost-height: .35em;\n  --card-padding: .5em;\n  --max-card-height: calc(calc(var(--host-height) / var(--team-size)) - calc(var(--card-padding) * 6));\n  position: relative;\n  display: flex;\n  margin-bottom: 1em;\n  border-radius: 0.5em;\n  padding: var(--card-padding);\n  background: rgba(0, 0, 0, 0.75);\n  height: var(--max-card-height);\n  max-height: calc(var(--host-height) * 0.3);\n  overflow: hidden;\n  padding-top: calc(var(--card-padding) + var(--boost-height));\n}\n.match-container .player-container:before {\n  background: var(--team-color);\n  content: "";\n  left: 0;\n  top: 0;\n  position: absolute;\n  width: 100%;\n  height: 100%;\n  z-index: -1;\n  opacity: 0.2;\n}\n.match-container .player-container:after {\n  content: "";\n  position: absolute;\n  top: 0;\n  height: var(--boost-height);\n  width: var(--boost);\n  transition: width 100ms linear;\n  background: rgba(255, 255, 255, 0.75);\n}\n.match-container .player-container .player-score .detail,\n.match-container .player-container .player-title .detail {\n  align-items: center;\n  width: 100%;\n}\n.match-container .player-container .player-score {\n  flex-wrap: nowrap;\n}\n.match-container .player-container .player-title {\n  flex-direction: column;\n  flex-wrap: nowrap !important;\n  align-items: start;\n  flex-grow: 1;\n}\n.match-container .player-container .player-title .detail {\n  align-items: start;\n  width: 100%;\n}\n.match-container .player-container .player-title .detail:first-child {\n  justify-content: end;\n}\n.match-container .player-container .player-title .detail:last-child {\n  justify-content: start;\n}\n.match-container .player-container .player-title,\n.match-container .player-container .player-score,\n.match-container .player-container .player-details {\n  display: flex;\n  flex-wrap: wrap;\n  width: 25%;\n}\n.match-container .player-container .player-title .detail,\n.match-container .player-container .player-score .detail,\n.match-container .player-container .player-details .detail {\n  display: flex;\n  flex-direction: column;\n  justify-content: center;\n  flex-grow: 1;\n  width: 50%;\n}\n.match-container .player-container .player-title .detail .name,\n.match-container .player-container .player-score .detail .name,\n.match-container .player-container .player-details .detail .name {\n  display: flex;\n  justify-content: center;\n  align-items: end;\n  font-size: 0.7em;\n  line-height: 0.5em;\n  text-transform: uppercase;\n}\n.match-container .player-container .player-title .detail .value,\n.match-container .player-container .player-score .detail .value,\n.match-container .player-container .player-details .detail .value {\n  display: flex;\n  justify-content: center;\n  align-items: center;\n  font-size: 1.5em;\n  font-weight: 100;\n}\n.match-container .player-container .player-title .detail .value .name,\n.match-container .player-container .player-score .detail .value .name,\n.match-container .player-container .player-details .detail .value .name {\n  flex-direction: row;\n  align-items: center;\n  flex-wrap: nowrap;\n  font-weight: bold;\n}\n.match-container .player-container .player-title .detail .value .name .displayname,\n.match-container .player-container .player-score .detail .value .name .displayname,\n.match-container .player-container .player-details .detail .value .name .displayname {\n  font-size: 2em;\n  color: var(--text-color);\n  opacity: 0.75;\n  order: 2;\n}\n.match-container .player-container .player-title .detail .value .name .displayname:has(span),\n.match-container .player-container .player-score .detail .value .name .displayname:has(span),\n.match-container .player-container .player-details .detail .value .name .displayname:has(span) {\n  color: white;\n  opacity: 1;\n}\n.match-container .player-container .player-title .detail .value .name .platform-image,\n.match-container .player-container .player-score .detail .value .name .platform-image,\n.match-container .player-container .player-details .detail .value .name .platform-image {\n  display: flex;\n  align-items: center;\n  height: 2em;\n  margin: 0 0.25em;\n  opacity: 0.5;\n  order: 1;\n}\n.match-container .player-container .player-title .detail .value .name .platform-image img,\n.match-container .player-container .player-score .detail .value .name .platform-image img,\n.match-container .player-container .player-details .detail .value .name .platform-image img {\n  height: 1.5em;\n}\n\n.goal-score-wrapper {\n  position: absolute;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  top: 0;\n  left: 0;\n  width: 100%;\n  height: 100%;\n  background: rgba(0, 0, 0, 0.5);\n  backdrop-filter: blur(30px);\n  z-index: 9999;\n  opacity: 0;\n  transition: opacity 350ms ease-in-out;\n}\n.goal-score-wrapper.active {\n  opacity: 1;\n}\n.goal-score-wrapper.active .goal-score {\n  transform: scale(1);\n}\n.goal-score-wrapper .goal-score {\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  gap: 0.35em;\n  transition: transform 350ms ease-in-out;\n  transition-delay: 350ms;\n  transform: scale(0);\n}\n.goal-score-wrapper .goal-score .goal-label {\n  font-size: 3em;\n}\n.goal-score-wrapper .goal-score .goal-player {\n  font-size: 1.5em;\n}\n.goal-score-wrapper .goal-score .goal-details {\n  display: flex;\n  gap: 1em;\n  opacity: 0.75;\n}\n\n.replay-wrapper {\n  position: absolute;\n  display: flex;\n  align-items: center;\n  top: calc(var(--host-height) * 0.18 * -1);\n  left: 0;\n  width: 100%;\n  height: calc(var(--host-height) * 0.18);\n  background: rgba(0, 0, 0, 0.5);\n  overflow: hidden;\n  pointer-events: none;\n  z-index: 9999;\n  mask-image: linear-gradient(90deg, transparent 0%, #000 8%, #000 92%, transparent 100%);\n  transition: top 180ms ease;\n  backdrop-filter: blur(30px);\n}\n.replay-wrapper.active {\n  top: 0;\n}\n.replay-wrapper .replay {\n  display: flex;\n  flex: none;\n  width: max-content;\n  animation: replay-marquee 60s linear infinite;\n  will-change: transform;\n}\n.replay-wrapper .replay .replay-group {\n  display: flex;\n  flex: none;\n  align-items: center;\n  padding-right: 3em;\n}\n.replay-wrapper .replay span {\n  flex: none;\n  color: #fff;\n  font-size: 1em;\n  font-weight: 900;\n  letter-spacing: 0.04em;\n  margin-right: 5em;\n  line-height: 1;\n  text-transform: uppercase;\n}\n\n@keyframes replay-marquee {\n  from {\n    transform: translate3d(0, 0, 0);\n  }\n  to {\n    transform: translate3d(-50%, 0, 0);\n  }\n}\n@media (prefers-reduced-motion: reduce) {\n  .replay-wrapper .replay {\n    animation: none;\n  }\n}\n.center {\n  display: flex;\n  flex-direction: column;\n  width: calc(var(--host-width) * 0.3);\n  height: 100%;\n  position: absolute;\n  top: 0;\n  left: calc(var(--host-width) * 0.35);\n}\n.center .scoreboard {\n  position: relative;\n  width: 100%;\n  height: calc(var(--host-height) * 0.18);\n  background: #1c1c1c;\n  background: linear-gradient(0deg, rgb(28, 28, 28) 0%, rgb(10, 10, 10) 100%);\n  display: flex;\n  clip-path: polygon(0 0, 100% 0, 90% 100%, 10% 100%);\n}\n.center .scoreboard:before, .center .scoreboard:after {\n  content: "";\n  position: absolute;\n  width: 50%;\n  height: 100%;\n  top: 0;\n  opacity: 0.5;\n}\n.center .scoreboard:before {\n  background: radial-gradient(circle, var(--team-color-1) 0%, transparent 100%);\n  left: -25%;\n}\n.center .scoreboard:after {\n  background: radial-gradient(circle, var(--team-color-2) 0%, transparent 100%);\n  right: -25%;\n}\n.center .scoreboard .score-1,\n.center .scoreboard .score-2,\n.center .scoreboard .time {\n  display: flex;\n  justify-content: center;\n  align-items: center;\n  font-size: 3em;\n  font-weight: bold;\n}\n.center .scoreboard .score-1,\n.center .scoreboard .score-2 {\n  width: 25%;\n  padding: 0 1em;\n}\n.center .scoreboard .time {\n  width: 50%;\n  font-weight: 100;\n}\n.center .comparison-stats {\n  display: flex;\n  flex: 1;\n  flex-direction: column;\n  justify-content: space-evenly;\n  gap: 0.6em;\n  padding: 1em 1.5em 2em;\n}\n.center .comparison-stat {\n  width: 100%;\n}\n.center .comparison-label {\n  margin-bottom: 0.5em;\n  color: rgba(255, 255, 255, 0.65);\n  font-size: 1.1em;\n  font-weight: 600;\n  line-height: 1;\n  text-align: center;\n  text-transform: uppercase;\n}\n.center .comparison-bar {\n  --blue-share: 50%;\n  position: relative;\n  width: 100%;\n  height: 0.35em;\n  background: linear-gradient(90deg, var(--team-color-1, #1873ff) 0 var(--blue-share), var(--team-color-2, #c26418) var(--blue-share) 100%);\n  box-shadow: 0 0 0.3em rgba(0, 0, 0, 0.5);\n  transition: background 120ms linear;\n}\n.center .comparison-bar:after {\n  content: "";\n  position: absolute;\n  top: -0.35em;\n  left: var(--blue-share);\n  width: 0.16em;\n  height: 1.05em;\n  background: #fff;\n  box-shadow: 0 0 0.25em rgba(255, 255, 255, 0.75);\n  transform: translateX(-50%);\n  transition: left 120ms linear;\n}\n\n.animated-background {\n  background: var(--color-background);\n}\n.animated-background .grad {\n  height: var(--host-height);\n}\n.animated-background .grad:before {\n  z-index: 1000;\n  content: "";\n  position: absolute;\n  top: 0;\n  left: 0;\n  right: 0;\n  height: 60%;\n  background-image: linear-gradient(-180deg, rgba(255, 255, 255, 0.2) 0%, rgba(0, 0, 0, 0) 100%);\n}\n.animated-background .grad:after {\n  z-index: 1000;\n  content: "";\n  position: absolute;\n  bottom: 0;\n  left: 0;\n  right: 0;\n  height: 20%;\n  background-image: linear-gradient(0deg, rgba(255, 255, 255, 0.2) 0%, rgba(0, 0, 0, 0) 100%);\n}\n.animated-background .squares {\n  height: 100%;\n  display: flex;\n  justify-content: space-around;\n  overflow: hidden;\n}\n.animated-background .square {\n  -webkit-animation: squares 9.5s linear infinite;\n  animation: squares 9.5s linear infinite;\n  align-self: flex-end;\n  width: 1em;\n  height: 1em;\n  transform: translateY(100%);\n  background: var(--color-team);\n  opacity: 0.5;\n}\n.animated-background .square:nth-child(2) {\n  height: 1.5em;\n  width: 3em;\n  -webkit-animation-delay: 1s;\n  animation-delay: 1s;\n  -webkit-animation-duration: 17s;\n  animation-duration: 17s;\n  -webkit-filter: blur(5px);\n  filter: blur(5px);\n}\n.animated-background .square:nth-child(3) {\n  height: 2em;\n  width: 1em;\n  -webkit-animation-delay: 1.5s;\n  animation-delay: 1.5s;\n  -webkit-animation-duration: 8s;\n  animation-duration: 8s;\n  -webkit-filter: blur();\n  filter: blur();\n}\n.animated-background .square:nth-child(4) {\n  height: 1em;\n  width: 1.5em;\n  -webkit-animation-delay: 0.5s;\n  animation-delay: 0.5s;\n  -webkit-filter: blur(3px);\n  filter: blur(3px);\n  -webkit-animation-duration: 13s;\n  animation-duration: 13s;\n}\n.animated-background .square:nth-child(5) {\n  height: 1.25em;\n  width: 2em;\n  -webkit-animation-delay: 4s;\n  animation-delay: 4s;\n  -webkit-filter: blur(2px);\n  filter: blur(2px);\n  -webkit-animation-duration: 11s;\n  animation-duration: 11s;\n}\n.animated-background .square:nth-child(6) {\n  height: 2.5em;\n  width: 2em;\n  -webkit-animation-delay: 2s;\n  animation-delay: 2s;\n  -webkit-filter: blur(1px);\n  filter: blur(1px);\n  -webkit-animation-duration: 9s;\n  animation-duration: 9s;\n}\n.animated-background .square:nth-child(7) {\n  height: 5em;\n  width: 2em;\n  -webkit-filter: blur(2.5px);\n  filter: blur(2.5px);\n  -webkit-animation-duration: 12s;\n  animation-duration: 12s;\n}\n.animated-background .square:nth-child(8) {\n  height: 1em;\n  width: 3em;\n  -webkit-animation-delay: 5s;\n  animation-delay: 5s;\n  -webkit-filter: blur(6px);\n  filter: blur(6px);\n  -webkit-animation-duration: 18s;\n  animation-duration: 18s;\n}\n.animated-background .square:nth-child(9) {\n  height: 1.5em;\n  width: 2em;\n  -webkit-filter: blur(0.5px);\n  filter: blur(0.5px);\n  -webkit-animation-duration: 9s;\n  animation-duration: 9s;\n}\n.animated-background .square:nth-child(9) {\n  height: 3em;\n  width: 2.4em;\n  -webkit-animation-delay: 6s;\n  animation-delay: 6s;\n  -webkit-filter: blur(0.5px);\n  filter: blur(0.5px);\n  -webkit-animation-duration: 12s;\n  animation-duration: 12s;\n}\n\n@-webkit-keyframes squares {\n  from {\n    transform: translateY(100%) rotate(-50deg);\n  }\n  to {\n    transform: translateY(calc(-100vh - 100%)) rotate(20deg);\n  }\n}\n@keyframes squares {\n  from {\n    transform: translateY(100%) rotate(-50deg);\n  }\n  to {\n    transform: translateY(calc(-100vh - 100%)) rotate(20deg);\n  }\n}\n@keyframes pulse {\n  0%, 100% {\n    opacity: 1;\n  }\n  50% {\n    opacity: 0.5;\n  }\n}';
const DisplayDuckWidget2 = createWidgetClass(DisplayDuckWidget$1, { template, styles });
const Widget = DisplayDuckWidget2;
const displayduckRocketLeague_livestats_entry = { DisplayDuckWidget: DisplayDuckWidget2, Widget };
export {
  DisplayDuckWidget2 as DisplayDuckWidget,
  Widget,
  displayduckRocketLeague_livestats_entry as default
};
//# sourceMappingURL=livestats.js.map
