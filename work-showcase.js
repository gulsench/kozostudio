/**
 * Recent Builds — static 2×2 grid. Project data: ./projects/*.json + ./projects/index.json
 * Resolves URLs from the current page origin (works with www vs apex and Hostinger public_html).
 */
(function () {
  var siteRoot = function () {
    return new URL("./", window.location.href).href;
  };
  var projectFileUrl = function (filename) {
    return new URL(filename, new URL("projects/", siteRoot())).href;
  };
  var absoluteAsset = function (path) {
    if (!path || /^https?:\/\//i.test(path)) return path;
    return new URL(path.replace(/^\.\//, ""), siteRoot()).href;
  };

  function renderCard(card, index) {
    var el = document.createElement("div");
    el.className = "showcase-card work-card";
    el.setAttribute("role", "group");
    el.setAttribute("aria-label", card.title);
    el.dataset.showcaseIndex = String(index);

    var head = document.createElement("div");
    head.className = "showcase-card__head";
    var num = document.createElement("span");
    num.className = "showcase-card__num";
    num.textContent = card.number;
    var title = document.createElement("span");
    title.className = "showcase-card__title";
    title.textContent = card.title;
    head.appendChild(num);
    head.appendChild(title);

    var body = document.createElement("div");
    body.className = "showcase-card__body";

    var imgWrap = document.createElement("div");
    imgWrap.className = "showcase-card__img-wrap";
    var imgLink = document.createElement("a");
    imgLink.className = "showcase-card__img-link";
    imgLink.href = card.href;
    imgLink.target = "_blank";
    imgLink.rel = "noopener noreferrer";
    imgLink.setAttribute("aria-label", "View " + card.title + " site");
    var img = document.createElement("img");
    img.src = absoluteAsset(card.image.src);
    img.alt = card.image.alt || "";
    img.width = card.image.width || 1024;
    img.height = card.image.height || 520;
    img.loading = "lazy";
    img.decoding = "async";
    imgLink.appendChild(img);
    imgWrap.appendChild(imgLink);

    var tag = document.createElement("span");
    tag.className = "showcase-card__tag";
    tag.textContent = card.tag || "";

    var cta = document.createElement("a");
    cta.className = "showcase-card__cta";
    cta.href = card.href;
    cta.target = "_blank";
    cta.rel = "noopener noreferrer";
    cta.textContent = "View site";

    body.appendChild(imgWrap);
    body.appendChild(tag);
    body.appendChild(cta);

    el.appendChild(head);
    el.appendChild(body);

    return el;
  }

  function initShowcase(root, cards) {
    var track = document.createElement("div");
    track.className = "work-showcase__track";
    root.appendChild(track);

    cards.forEach(function (c, i) {
      track.appendChild(renderCard(c, i));
    });
  }

  async function boot() {
    var root = document.getElementById("work-showcase-root");
    if (!root) return;

    try {
      var idxRes = await fetch(projectFileUrl("index.json"), { credentials: "same-origin" });
      if (!idxRes.ok) throw new Error("index");
      var idx = await idxRes.json();
      var files = idx.projects || [];
      var cards = await Promise.all(
        files.map(function (f) {
          return fetch(projectFileUrl(f), { credentials: "same-origin" }).then(function (r) {
            if (!r.ok) throw new Error(f);
            return r.json();
          });
        })
      );
      initShowcase(root, cards);
      root.setAttribute("aria-busy", "false");
    } catch (err) {
      root.setAttribute("aria-busy", "false");
      root.innerHTML =
        '<p class="work-showcase__error">Projects could not be loaded. Please refresh the page or try again later.</p>';
      if (typeof console !== "undefined" && console.warn) {
        console.warn("[work-showcase]", err);
      }
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
