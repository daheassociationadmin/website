"use strict";

function initializeMenu() {
  const header = document.querySelector("[data-menu]");
  const toggle = header.querySelector(".menu-toggle");
  const nav = document.getElementById(toggle.getAttribute("aria-controls"));
  const compact = window.matchMedia("(max-width: 66rem)");

  function setOpen(open) {
    header.toggleAttribute("data-menu-open", open);
    toggle.setAttribute("aria-expanded", String(open));
  }

  header.setAttribute("data-menu-ready", "");
  toggle.hidden = false;

  toggle.addEventListener("click", () => {
    setOpen(!header.hasAttribute("data-menu-open"));
  });

  nav.addEventListener("click", (event) => {
    if (event.target.closest("a")) setOpen(false);
  });

  document.addEventListener("click", (event) => {
    if (!header.contains(event.target)) setOpen(false);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && header.hasAttribute("data-menu-open")) {
      setOpen(false);
      toggle.focus();
    }
  });

  compact.addEventListener("change", () => setOpen(false));
}

function enableFilters(group, elements, buttonKey, itemKey, itemLabel, onFilter) {
  const items = Array.from(elements);
  const buttons = group.querySelectorAll("button");
  const status = group.querySelector("[role='status']");
  const pagination = group.closest("section").querySelector(".pagination");
  const previous = pagination?.querySelector("[data-previous-page]");
  const next = pagination?.querySelector("[data-next-page]");
  const pageCount = pagination?.querySelector("[data-page-count]");
  const pageSize = Number(pagination?.dataset.pageSize) || Math.max(1, items.length);
  let category = "all";
  let matching = items;
  let page = 0;

  function render() {
    const totalPages = Math.max(1, Math.ceil(matching.length / pageSize));
    const start = page * pageSize;
    const current = new Set(matching.slice(start, start + pageSize));

    for (const item of items) item.hidden = !current.has(item);
    for (const button of buttons) {
      button.setAttribute("aria-pressed", String(button.dataset[buttonKey] === category));
    }

    if (pagination) {
      pagination.hidden = totalPages === 1;
      previous.disabled = page === 0;
      next.disabled = page === totalPages - 1;
      pageCount.textContent = `第 ${page + 1} / ${totalPages} 頁`;
    }
    const resultCount = `共 ${matching.length} ${itemLabel}`;
    status.textContent = totalPages > 1 ? `${resultCount}，${pageCount.textContent}` : resultCount;
    onFilter?.();
  }

  function showCategory(nextCategory) {
    category = nextCategory;
    matching = category === "all" ? items : items.filter((item) => item.dataset[itemKey].split(" ").includes(category));
    page = 0;
    render();
  }

  function showItem(item) {
    if (!item.hidden) return;
    if (!matching.includes(item)) {
      category = "all";
      matching = items;
    }
    page = Math.floor(matching.indexOf(item) / pageSize);
    render();
  }

  function turnPage(step) {
    page += step;
    render();
    const results = document.getElementById(previous.getAttribute("aria-controls"));
    results.focus({ preventScroll: true });
    results.scrollIntoView({ block: "start" });
  }

  for (const button of buttons) {
    button.addEventListener("click", () => showCategory(button.dataset[buttonKey]));
  }
  previous?.addEventListener("click", () => turnPage(-1));
  next?.addEventListener("click", () => turnPage(1));
  group.hidden = false;
  render();
  return showItem;
}

function initializeEvents() {
  const group = document.querySelector(".event-filters");
  if (!group) return;

  const events = document.querySelectorAll(".event-card[data-event]");
  const categories = document.querySelectorAll(".event-category");
  const showItem = enableFilters(group, events, "eventFilter", "event", "項活動", () => {
    for (const category of categories) {
      category.hidden = !category.querySelector(".event-card:not([hidden])");
    }
  });

  function openEvent(card) {
    showItem(card);
    const details = card.querySelector(".event");
    details.open = true;
    return details;
  }

  for (const link of document.querySelectorAll("[data-open-detail]")) {
    link.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const card = document.getElementById(link.hash.slice(1));
      if (card?.matches(".event-card[data-event]")) {
        openEvent(card).querySelector("summary").focus({ preventScroll: true });
      }
    });
  }

  function openEventFromLocation() {
    const anchor = document.getElementById(window.location.hash.slice(1));
    const target = anchor?.closest(".event-card, .event-category");
    if (!target) return;

    if (target.matches(".event-card")) {
      openEvent(target);
    } else {
      const firstCard = target.querySelector(".event-card");
      if (firstCard) showItem(firstCard);
    }
    target.scrollIntoView({ block: "start" });
  }

  window.addEventListener("hashchange", openEventFromLocation);
  openEventFromLocation();
}

function initializePageSections() {
  const navigation = document.querySelector("[data-page-sections]");
  if (!navigation) return;

  const links = Array.from(navigation.querySelectorAll("a"));
  const panels = links.map((link) => document.getElementById(link.hash.slice(1)));
  const heading = navigation.closest(".page-heading");

  function showSectionFromLocation() {
    const target = document.getElementById(window.location.hash.slice(1));
    const requestedPanel = panels.find((panel) => panel.contains(target));
    const visiblePanel = panels.find((panel) => !panel.hidden);
    const selectedPanel = requestedPanel ?? (target ? visiblePanel : panels[0]);

    panels.forEach((panel, index) => {
      const selected = panel === selectedPanel;
      panel.hidden = !selected;
      links[index].setAttribute("aria-current", selected ? "location" : "false");
    });

    if (requestedPanel) {
      const scrollTarget = target === requestedPanel ? heading : target;
      scrollTarget.scrollIntoView({ block: "start" });
    }
  }

  window.addEventListener("hashchange", showSectionFromLocation);
  showSectionFromLocation();
}

function initializeJournal() {
  const group = document.querySelector(".blog-filters");
  if (!group) return;

  const posts = document.querySelectorAll(".blog-post[data-publication]");
  const showItem = enableFilters(group, posts, "blogFilter", "publication", "篇文章");

  function openArticleFromLocation() {
    const anchor = document.getElementById(window.location.hash.slice(1));
    const post = anchor?.closest(".blog-post");
    if (!post) return;
    showItem(post);
    post.scrollIntoView({ block: "start" });
  }

  window.addEventListener("hashchange", openArticleFromLocation);
  openArticleFromLocation();
}

// Keep legacy contact URLs working while directing every navigation link to the dedicated page.
function initializeContactLinks() {
  for (const link of document.querySelectorAll('a[href="partners.html#contact"], a[href="partners.html#contact-title"]')) {
    link.setAttribute("href", "contact.html");
  }
  function forwardLegacyContact() {
    if (window.location.pathname.endsWith("/partners.html") &&
        ["#contact", "#contact-title"].includes(window.location.hash)) {
      window.location.replace("contact.html" + window.location.hash);
    }
  }
  window.addEventListener("hashchange", forwardLegacyContact);
  forwardLegacyContact();
}

function initializeHomeLinks() {
  if (!document.body.hasAttribute("data-home")) return;

  const destinations = [
    ["about.html", [
      "mission", "join", "members",
    ]],
    ["events.html", [
      "events", "event-count", "organized-events", "lesson-plan-2027",
      "co-organized-events", "recommended-events",
      "young-historians", "culture-competition", "training-events", "galaxy-ai",
      "lesson-plan-competition", "talks-and-exchanges", "education-forum", "lesson-plan-awards",
      "heritage-teaching", "symposium-2025", "education-policy", "tourism-talk",
      "made-in-hong-kong", "film-humanities", "film-and-city", "film-and-music",
    ]],
    ["blog.html", [
      "articles", "teaching", "press",
    ]],
    ["partners.html", ["partners"]],
    ["contact.html", ["contact"]],
  ];

  function forwardMovedAnchor() {
    const hash = window.location.hash;
    const id = hash.slice(1).replace(/-title$/, "");
    const match = destinations.find(([, anchors]) => anchors.includes(id));
    if (match) window.location.replace(match[0] + hash);
  }

  window.addEventListener("hashchange", forwardMovedAnchor);
  forwardMovedAnchor();
}

initializeContactLinks();
initializeMenu();
initializeHomeLinks();
initializeEvents();
initializePageSections();
initializeJournal();

const year = document.getElementById("copyright-year");
year.textContent = new Intl.DateTimeFormat("en", { year: "numeric", timeZone: "Asia/Hong_Kong" }).format(new Date());

