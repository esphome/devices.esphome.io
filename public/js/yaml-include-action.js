// <yaml-include-action data-include="…"> — renders a small button that
// copies a paste-ready `packages:` snippet (e.g.
// `packages:\n  device: github://…@branch`) to the user's clipboard, so the
// device's yaml can be pulled straight from its upstream repository. ESPHome
// accepts the `github://` (also `codeberg://` / `gitlab://`) shorthand as a
// package value; an `!include` of the same string is treated as a local
// filename and fails, which is why the snippet uses the package form. The
// remark-yaml-include build-time plugin emits one of these right after every
// yaml code block that came from a `file=` fence, and after every `url=`
// block whose URL can be expressed as such a snippet.
//
// Loaded globally via Starlight's head config; plain ES2017+ to keep the
// bundle tiny (no framework, no transpilation).
(function () {
  "use strict";

  if (typeof window === "undefined" || !("customElements" in window)) return;
  if (window.customElements.get("yaml-include-action")) return;

  class YamlIncludeAction extends HTMLElement {
    connectedCallback() {
      if (this._wired) return;
      this._wired = true;

      var snippet = this.getAttribute("data-include") || "";
      if (!snippet) return;

      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "yaml-include-copy";
      btn.title = snippet;
      btn.textContent = "Copy package";

      var self = this;
      btn.addEventListener("click", function () {
        if (!navigator.clipboard) {
          self._flash(btn, "Clipboard unavailable");
          return;
        }
        navigator.clipboard
          .writeText(snippet)
          .then(function () {
            self._flash(btn, "Copied");
          })
          .catch(function () {
            self._flash(btn, "Copy failed");
          });
      });

      this.appendChild(btn);
    }

    _flash(btn, message) {
      var original = btn.textContent;
      btn.textContent = message;
      btn.classList.add("is-flashing");
      setTimeout(function () {
        btn.textContent = original;
        btn.classList.remove("is-flashing");
      }, 1500);
    }
  }

  window.customElements.define("yaml-include-action", YamlIncludeAction);
})();
