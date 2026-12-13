// Highlights the nav link of the section currently in view.

const siteNav = document.getElementById("site-nav");

if (siteNav) {
  const navLinks = Array.from(siteNav.querySelectorAll<HTMLAnchorElement>(".top-nav a"));
  const sections = navLinks
    .map((a) => document.getElementById(a.hash.slice(1)))
    .filter((el): el is HTMLElement => !!el);

  function setActiveLink() {
    const doc = document.documentElement;
    const marker = window.scrollY + window.innerHeight * 0.28;
    const atBottom = window.scrollY + window.innerHeight >= doc.scrollHeight - 2;

    let current = atBottom ? sections[sections.length - 1]?.id : undefined;
    if (!current) {
      for (const section of sections) {
        if (section.getBoundingClientRect().top + window.scrollY <= marker) current = section.id;
      }
    }

    navLinks.forEach((link) => {
      const active = link.hash.slice(1) === current;
      link.classList.toggle("is-active", active);
      if (active) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });
  }

  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      setActiveLink();
      ticking = false;
    });
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  setActiveLink();
}
