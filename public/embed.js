/**
 * Lake Pass booking widget loader.
 *
 * Usage on any marina website:
 *   <div data-lakepass-widget data-marina="eagle-cove" data-primary="#0e7490"></div>
 *   <script src="https://YOUR-LAKEPASS-HOST/embed.js" async></script>
 *
 * The script injects a responsive iframe and auto-sizes it as the booking
 * flow progresses (via postMessage from the widget).
 */
(function () {
  var script = document.currentScript;
  var origin;
  try {
    origin = new URL(script.src).origin;
  } catch (e) {
    origin = "";
  }

  function mount(el) {
    if (el.dataset.lakepassMounted) return;
    el.dataset.lakepassMounted = "1";

    var marina = el.getAttribute("data-marina");
    if (!marina) {
      el.innerHTML = "<p style='color:#b91c1c;font:13px sans-serif'>Lake Pass: missing data-marina attribute.</p>";
      return;
    }
    var primary = el.getAttribute("data-primary") || "";
    var src = origin + "/widget/" + encodeURIComponent(marina);
    if (primary) src += "?primary=" + encodeURIComponent(primary);

    var iframe = document.createElement("iframe");
    iframe.src = src;
    iframe.title = "Lake Pass booking widget";
    iframe.style.width = "100%";
    iframe.style.border = "0";
    iframe.style.minHeight = "420px";
    iframe.style.height = "560px";
    iframe.style.borderRadius = el.getAttribute("data-radius") || "16px";
    iframe.style.boxShadow = "0 4px 24px rgba(15, 23, 42, 0.08)";
    iframe.setAttribute("loading", "lazy");
    el.appendChild(iframe);

    window.addEventListener("message", function (e) {
      if (origin && e.origin !== origin) return;
      var d = e.data;
      if (d && d.type === "lakepass:resize" && e.source === iframe.contentWindow) {
        iframe.style.height = Math.max(420, d.height) + "px";
      }
    });
  }

  function init() {
    var nodes = document.querySelectorAll("[data-lakepass-widget]");
    for (var i = 0; i < nodes.length; i++) mount(nodes[i]);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
