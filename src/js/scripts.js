"use strict";

(() => {
  let __scrollY = 0;
  let __normalScrollY = 0;
  const isDesktop = () => window.innerWidth >= 1024.98;
  const tabletBreak = 1024.98;
  const mobileBreak = 767.98;
  const mobileXSBreak = 360;
  const Mask = document.querySelector(".mask"),
    WindBody = document.body,
    HTML = document.documentElement;
  history.scrollRestoration = "manual";
  window.scrollTo(0, 0);

  const delay = (time, callback) => setTimeout(callback, time);

  window.__APP_STATE__ = {
    observer: null,
  };

  const detectDevice = () => {
    const html = document.documentElement;

    const init = () => {
      const viewport = document.querySelector('meta[name="viewport"]');
      const userAgent = navigator.userAgent.toLowerCase();
      const orientation = window.matchMedia("(orientation: portrait)").matches;

      html.classList.toggle("is-device-mac", userAgent.includes("mac"));
      html.classList.toggle("is-device-macos", userAgent.includes("mac"));
      html.classList.toggle("is-device-iphone", /iphone/.test(userAgent));
      html.classList.toggle("is-device-ipod", /ipod/.test(userAgent));
      html.classList.toggle("is-device-ipad", /ipad/.test(userAgent));
      html.classList.toggle(
        "is-device-ios",
        /(iphone|ipod|ipad)/.test(userAgent)
      );
      html.classList.toggle("is-device-android", userAgent.includes("android"));

      if (navigator.maxTouchPoints === 1 && !userAgent.includes("mobile")) {
        html.classList.add("is-device-emulation");
      } else {
        html.classList.remove("is-device-emulation");
      }

      if (
        (html.classList.contains("is-device-mac") ||
          html.classList.contains("is-device-ios") ||
          html.classList.contains("is-device-android")) &&
        navigator.maxTouchPoints >= 1
      ) {
        html.classList.add("is-device-touchable");
      } else {
        html.classList.remove("is-device-touchable");
      }

      if (window.innerWidth < mobileBreak) {
        if (window.screen.width < mobileXSBreak) {
          viewport?.setAttribute(
            "content",
            `width=${mobileXSBreak}, user-scalable=0`
          );
        } else {
          viewport?.setAttribute(
            "content",
            "width=device-width, initial-scale=1, maximum-scale=1, user-scalable=0"
          );
        }
        html.classList.add("is-device-mobile");
        html.classList.remove("is-device-desktop", "is-device-tablet");
      } else {
        html.classList.add("is-device-desktop");
        html.classList.remove("is-device-mobile");

        if (
          (window.screen.width >= mobileBreak &&
            window.screen.width <= tabletBreak) ||
          (window.screen.width < mobileBreak &&
            window.screen.height >= mobileBreak &&
            !orientation)
        ) {
          html.classList.add("is-device-tablet");
        } else {
          html.classList.remove("is-device-tablet");
        }

        viewport?.setAttribute(
          "content",
          "width=device-width, initial-scale=1, shrink-to-fit=no, user-scalable=0"
        );
      }
    };

    window.addEventListener("load", init);
    window.addEventListener("resize", init);
    init();
  };

  const app = () => {
    if (window.innerWidth < 1024.98) return;
    const isTablet = () => window.innerWidth < 1024.98;
    gsap.registerPlugin(Observer);

    const panels = Array.from(document.querySelectorAll(".panel"));
    const outers = panels.map((p) => p.querySelector(".group-central"));
    const inners = panels.map((p) => p.querySelector(".inner"));
    const images = panels.map((p) => p.querySelector(".group-bg"));
    const headings = panels.map((p) =>
      Array.from(p.querySelectorAll(".hero-title")).filter(
        (el) => !el.classList.contains("js-title-fade")
      )
    );
    const subs = panels.map((p) =>
      Array.from(p.querySelectorAll(".hero-sub")).filter(Boolean)
    );
    const stage = document.querySelector(".slider-stage");
    const navEl = document.getElementById("nav");
    const navItems = navEl ? navEl.querySelectorAll(".nav-item") : [];
    const headerLogo = document.getElementById("logo-primary");

    if (
      !headerLogo ||
      !stage ||
      !panels ||
      !outers ||
      !inners ||
      !images ||
      !headings ||
      !subs
    )
      return;

    const s = {
      cur: -1,
      lastPanel: 0,
      animating: false,
      active: true,
      switching: false,
      hidden: false,
      wheelLock: false,
      navLock: false,
      touchY: 0,
    };

    window.__APP_STATE__.sliderState = s;

    // const updateLogo = (i) => {
    //   if (!headerLogo) return;
    //   const visible = isTablet() || i === 0;
    //   headerLogo.classList.toggle("is-visible", visible);
    // };

    const SLIDER_COUNT = panels.length;

    const updateNav = (i) =>
      navItems.forEach((n, j) =>
        n.classList.toggle("active", j === i && j < SLIDER_COUNT)
      );

    const updateNavByTarget = (targetId) =>
      navItems.forEach((n) =>
        n.classList.toggle("active", n.dataset.target === targetId)
      );

    const showUI = () => {
      if (isTablet()) return;
      gsap.set(stage, {
        autoAlpha: 1,
        pointerEvents: "auto",
      });
    };

    const getOffset = (el, container) => {
      let top = 0;
      let current = el;
      while (current && current !== container) {
        top += current.offsetTop;
        current = current.offsetParent;
      }
      return top;
    };

    /* ---------------- NAV ---------------- */
    if (navItems.length) {
      navItems.forEach((item, idx) => {
        item.addEventListener("click", () => {
          if (s.navLock) return;

          if (isTablet()) {
            const target = document.getElementById(item.dataset.target);
            if (!target) return;
            target.scrollIntoView({
              behavior: "smooth",
            });
            return;
          }

          if (idx < SLIDER_COUNT) {
            if (!s.active) {
              s.navLock = true;
              relock(idx, () => (s.navLock = false));
            } else {
              if (s.animating) return;
              goto(idx, idx > s.cur ? 1 : -1);
            }
          } else {
            const target = document.getElementById(item.dataset.target);
            if (!target) return;

            s.navLock = true;
            updateNavByTarget(item.dataset.target);

            const normalScroll = document.querySelector(".normal-scroll");

            release(() => {
              if (normalScroll) {
                const y = getOffset(target, normalScroll);

                window.scrollTo({
                  top: y,
                  behavior: "smooth",
                });
              } else {
                target.scrollIntoView({
                  behavior: "smooth",
                });
              }

              setTimeout(() => (s.navLock = false), 1000);
            });
          }
        });
      });
    }

    /* ---------------- EXPLORE CTA ---------------- */
    const exploreBtn = document.querySelector(
      ".section-top-keyvisual .hero-sub",
    );

    if (exploreBtn) {
      exploreBtn.addEventListener("click", (e) => {
        e.preventDefault();
        if (s.animating || s.navLock) return;

        const hash = (exploreBtn.getAttribute("href") || "").split("#")[1];
        const panelIndex = panels.findIndex((panel) => panel.id === hash);
        if (panelIndex < 0) return;

        if (!s.active) {
          s.navLock = true;
          relock(panelIndex, () => (s.navLock = false));
        } else {
          goto(panelIndex, panelIndex > s.cur ? 1 : -1);
        }
      });
    }

    const mobileLinks = document.querySelectorAll(
      ".navigation-menu .item-link"
    );

    if (mobileLinks.length) {
      mobileLinks.forEach((link) => {
        link.addEventListener("click", (e) => {
          const href = link.getAttribute("href") || "";
          const hash = href.split("#")[1];

          // If no hash, allow normal navigation
          if (!hash) {
            window.dispatchEvent(new CustomEvent("header:close-menu"));
            return;
          }

          e.preventDefault();

          const panelIndex = panels.findIndex((panel) => panel.id === hash);
          const navItem = Array.from(navItems).find(
            (item) => item.dataset.target === hash
          );
          if (!navItem && panelIndex < 0) return;

          window.dispatchEvent(new CustomEvent("header:close-menu"));

          setTimeout(() => {
            if (s.active) {
              observer?.enable();
            }

            if (panelIndex >= 0 && !s.active) {
              s.navLock = true;
              relock(panelIndex, () => (s.navLock = false));
            } else if (panelIndex >= 0 && !s.animating) {
              goto(panelIndex, panelIndex > s.cur ? 1 : -1);
            } else if (navItem) {
              navItem.click();
            }
          }, 550);
        });
      });
    }

    /* ---------------- GOTO ---------------- */
    const goto = (i, dir, cb) => {
      if (isTablet()) return;

      if (i >= panels.length) {
        s.animating = false;
        cb?.();
        return;
      }

      i = Math.max(i, 0);
      const d = dir === -1 ? -1 : 1;
      const same = i === s.cur;

      showUI();
      // updateLogo(i);

      if (same) {
        gsap.set(panels[i], {
          autoAlpha: 1,
          zIndex: 1,
        });

        const sameTargets = [outers[i], inners[i], images[i]].filter(Boolean);
        if (sameTargets.length)
          gsap.set(sameTargets, {
            clearProps: "transform",
          });

        if (headings[i]?.length)
          headings[i].forEach((h) =>
            gsap.set(h, {
              autoAlpha: 1,
              yPercent: 0,
            })
          );
        if (subs[i]?.length)
          subs[i].forEach((sub) =>
            gsap.set(sub, {
              autoAlpha: 1,
              yPercent: 0,
            })
          );

        panels.forEach((p, idx) => p.classList.toggle("is-active", idx === i));
        s.animating = false;
        cb?.();
        return;
      }

      s.animating = true;
      const prev = s.cur;

      const tl = gsap.timeline({
        defaults: {
          duration: 1.05,
          ease: "power1.inOut",
        },
        onStart: () => {
          gsap.set(panels[i], {
            autoAlpha: 1,
            zIndex: 1,
          });
          panels[i].classList.add("is-active");

          if (prev >= 0 && prev !== i) {
            setTimeout(() => {
              panels[prev].classList.remove("is-active");
            }, 500);
          }
        },
        onComplete: () => {
          s.animating = false;
          panels.forEach((p, idx) => {
            if (idx !== i)
              gsap.set(p, {
                autoAlpha: 0,
                zIndex: 0,
              });
          });
          panels[i].querySelectorAll(".swiper").forEach((el) => {
            if (el.swiper) el.swiper.update();
          });
          window.dispatchEvent(
            new CustomEvent("slider:panel-change", {
              detail: {
                index: i,
              },
            })
          );
          cb?.();
        },
      });

      if (prev >= 0) {
        gsap.set(panels[s.cur], {
          zIndex: 0,
        });

        if (images[s.cur]) {
          tl.to(
            images[s.cur], {
            yPercent: -14 * d,
          },
            0
          );
        }
      }

      const curTargets = [outers[i], inners[i]].filter(Boolean);
      if (curTargets.length) {
        tl.fromTo(
          curTargets, {
          yPercent: (j) => (j ? -100 * d : 100 * d),
          immediateRender: false,
        }, {
          yPercent: 0,
        },
          0
        );
      }

      if (images[i]) {
        tl.fromTo(
          images[i], {
          yPercent: 14 * d,
        }, {
          yPercent: 0,
        },
          0
        );
      }

      if (headings[i]?.length) {
        headings[i].forEach((h, j) => {
          tl.fromTo(
            h, {
            autoAlpha: 0,
            yPercent: 200 * d,
          }, {
            autoAlpha: 1,
            yPercent: 0,
            duration: 0.9,
            ease: "power2.out",
          },
            0.18
          );
        });
      }

      if (subs[i]?.length) {
        subs[i].forEach((sub, j) => {
          tl.fromTo(
            sub, {
            autoAlpha: 0,
            yPercent: 200 * d,
          }, {
            autoAlpha: 1,
            yPercent: 0,
            duration: 0.8,
            ease: "power2.out",
          },
            0.28
          );
        });
      }

      s.cur = i;

      window.__APP_STATE__.goto = goto;

      /* Update dark bg for panel with .js-bg */
      const currentPanel = panels[i];
      if (currentPanel) {
        const isBg = currentPanel.classList.contains("js-bg");
        const isLocation = currentPanel.classList.contains("js-bg-2");
        document.documentElement.classList.toggle("is-dark-bg", isBg);
        document.documentElement.classList.toggle(
          "is-dark-bg-02",
          isBg && isLocation
        );
      }
    };

    /* ---------------- RELEASE ---------------- */
    const release = (onDone) => {
      if (!s.active) {
        onDone?.();
        return;
      }

      s.lastPanel = s.cur;
      s.active = false;
      observer?.disable();
      document.documentElement.classList.remove("is-dark-bg", "is-dark-bg-02");
      const normalScroll = document.querySelector(".normal-scroll");

      gsap.to(stage, {
        autoAlpha: 0,
        duration: 0.6,
        ease: "power1.inOut",
        onComplete: () => {
          document.body.style.overflow = "";
          gsap.set(stage, {
            pointerEvents: "none",
            zIndex: -1,
          });

          window.scrollTo(0, 0);
          window.dispatchEvent(new Event("slider:released"));

          gsap.to(normalScroll, {
            autoAlpha: 1,
            duration: 0.5,
            onComplete: () => {
              onDone?.();
            },
          });
        },
      });
    };

    /* ---------------- RELOCK ---------------- */
    const relock = (targetPanel, onDone) => {
      if (isTablet()) return;
      if (s.active || s.switching) return;

      s.switching = true;
      const normalScroll = document.querySelector(".normal-scroll");

      const savedScrollTop = normalScroll ? normalScroll.scrollTop : 0;

      gsap.to(normalScroll, {
        autoAlpha: 0,
        duration: 0.6,
        onComplete: () => {
          document.body.style.overflow = "hidden";

          gsap.set(stage, {
            zIndex: "",
            pointerEvents: "auto",
            autoAlpha: 1,
          });

          const target = targetPanel ?? 0;

          panels.forEach((p, idx) => {
            gsap.set(p, {
              autoAlpha: idx === target ? 1 : 0,
              zIndex: idx === target ? 1 : 0,
            });
          });

          s.cur = target;
          s.active = true;
          s.switching = false;
          s.animating = false;
          panels.forEach((p, idx) =>
            p.classList.toggle("is-active", idx === target)
          );
          // updateLogo(target);
          observer?.enable();
          onDone?.();
          window.dispatchEvent(
            new CustomEvent("slider:panel-change", {
              detail: {
                index: target,
              },
            })
          );

          setTimeout(() => {
            window.dispatchEvent(new Event("scroll"));
          }, 50);
        },
      });
    };

    /* ---------------- OBSERVER (DESKTOP ONLY) ---------------- */
    let observer = null;

    const initObserver = () => {
      if (isTablet()) return;

      observer = Observer.create({
        type: "wheel,touch",
        wheelSpeed: -1,
        tolerance: 14,
        preventDefault: true,

        onDown: (self) => {
          if (!s.animating && s.active && !s.switching) {
            goto(s.cur - 1, -1);
          }
        },

        onUp: (self) => {
          if (!s.animating && s.active && !s.switching) {
            goto(s.cur + 1, 1);
          }
        },
      });

      window.__APP_STATE__.observer = observer;
    };

    /* ---------------- START ---------------- */
    if (!isTablet()) {
      const hash = window.location.hash?.replace("#", "");

      goto(0, 1, () => {
        if (!hash) return;

        history.replaceState(null, "", window.location.pathname);

        const matchedPanelIndex = panels.findIndex(
          (panel) => panel.id === hash
        );
        const matchedNavItem = Array.from(navItems).find(
          (item) => item.dataset.target === hash
        );

        setTimeout(() => {
          if (matchedPanelIndex >= 0) {
            goto(matchedPanelIndex, matchedPanelIndex > s.cur ? 1 : -1);
          } else if (matchedNavItem) {
            matchedNavItem.click();
          } else {
            const target = document.getElementById(hash);
            if (!target) return;
            if (s.active) {
              release(() =>
                target.scrollIntoView({
                  behavior: "smooth",
                })
              );
            } else {
              target.scrollIntoView({
                behavior: "smooth",
              });
            }
          }
        }, 100);
      });

      initObserver();
    } else {
      gsap.set(stage, {
        clearProps: "all",
      });
      panels.forEach((p) =>
        gsap.set(p, {
          clearProps: "all",
        })
      );
    }

    if (navItems.length) {
      const sectionIds = Array.from(navItems)
        .map((n) => n.dataset.target)
        .filter(Boolean);

      const sections = sectionIds
        .map((id) => document.getElementById(id))
        .filter(Boolean);

      if (sections.length) {
        const scrollSections = sections.filter(
          (sec) => !sec.classList.contains("panel")
        );
        const bgSections = scrollSections.filter((sec) =>
          sec.classList.contains("js-bg")
        );

        const updateDarkBg = () => {
          if (window.__APP_STATE__?.sliderState?.active) {
            return;
          }
          const anyVisible = bgSections.some((sec) => {
            const rect = sec.getBoundingClientRect();
            return rect.top < window.innerHeight && rect.bottom > 0;
          });
          document.documentElement.classList.toggle("is-dark-bg", anyVisible);
        };

        const updateNavOnScroll = () => {
          if (window.__APP_STATE__?.sliderState?.active) return;
          if (s.navLock) return;

          let best = null;
          let bestDist = Infinity;
          scrollSections.forEach((sec) => {
            const rect = sec.getBoundingClientRect();
            if (rect.bottom > 0) {
              const dist = Math.abs(rect.top);
              if (dist < bestDist) {
                bestDist = dist;
                best = sec;
              }
            }
          });
          if (best) updateNavByTarget(best.id);
        };

        window.addEventListener("scroll", updateDarkBg, {
          passive: true,
        });
        window.addEventListener("scroll", updateNavOnScroll, {
          passive: true,
        });

        const origRelease = release;
        window.addEventListener("slider:released", () => {
          setTimeout(() => {
            updateDarkBg();
            updateNavOnScroll();
          }, 650);
        });
      }
    }
  };

  const sliderKeyvisual = () => {
    const sliders = document.querySelectorAll(".js-slider-keyvisual");
    if (!sliders.length) return;

    updateParallax(sliders);

    sliders.forEach((element) => {
      const swiper = new Swiper(element, {
        loop: true,
        parallax: true,
        speed: 2000,
        autoplay: {
          delay: 3000,
          disableOnInteraction: false,
        },
        pagination: {
          el: element.querySelector(".swiper-pagination"),
          clickable: true,
        },
        grabCursor: true,
      });

      kvSliders.push(swiper);
    });

    window.addEventListener("resize", () => updateParallax(sliders));
  };

  let kvSliders = [];
  const updateParallax = (sliders) => {
    const isPC = window.matchMedia("(min-width: 768px)").matches;
    const parallaxValue = isPC ? 365 : 300;

    sliders.forEach((element) => {
      const slideImages = element.querySelectorAll(".slider-image");
      slideImages.forEach((img) => {
        img.dataset.swiperParallax = parallaxValue;
        img.dataset.swiperParallaxOpacity = 1;
      });
    });
  };

  // Helper

  const freezeWindow = (lock) => {
    const normalScroll = document.querySelector(".normal-scroll");

    if (lock) {
      __scrollY = window.scrollY || window.pageYOffset;
      __normalScrollY = normalScroll ? normalScroll.scrollTop : 0;

      const scrollbarWidth =
        window.innerWidth - document.documentElement.clientWidth;
      document.body.style.position = "fixed";
      document.body.style.top = `-${__scrollY}px`;
      document.body.style.left = "0";
      document.body.style.right = "0";
      document.body.style.width = "100%";
      document.body.style.overflow = "hidden";
      if (scrollbarWidth > 0) {
        document.body.style.paddingRight = scrollbarWidth + "px";
      }
    } else {
      const y = __scrollY;

      document.body.style.position = "";
      document.body.style.top = "";
      document.body.style.left = "";
      document.body.style.right = "";
      document.body.style.width = "";
      document.body.style.overflow = "";
      document.body.style.paddingRight = "";
      document.body.removeAttribute("style");

      if (y > 0) {
        window.scrollTo(0, y);
      }

      if (normalScroll) {
        normalScroll.scrollTop = __normalScrollY;
      }
    }
  };

  const getPopupElements = (id) => {
    const popup = document.getElementById(id);
    if (!popup) return null;

    return {
      popup,
      body: popup.querySelector(".popup-body"),
      title: popup.querySelector(".popup-title"),
      overlay: popup.querySelector(".popup-overlay"),
    };
  };

  const tabsGallery = () => {
    const getButtons = (tab, selector = ".tab-btn") =>
      Array.from(tab.querySelectorAll(selector)).filter(
        (button) => button.closest(".js-tabs") === tab
      );

    const getPanels = (tab) =>
      Array.from(tab.querySelectorAll(".tab-panel, .tabs, .tab-content")).filter(
        (panel) => panel.closest(".js-tabs") === tab
      );

    const getSelect = (tab) =>
      Array.from(tab.querySelectorAll(".js-tab-select")).find(
        (select) => select.closest(".js-tabs") === tab
      ) || null;

    const syncRelatedSite = (select, target) => {
      if (!select || !target) return;

      const title = select.querySelector(".related-site-title");
      const links = select.querySelectorAll(".related-site a[data-tab]");
      const match = Array.from(links).find(
        (link) => link.dataset.tab === target
      );
      if (!title || !match) return;

      title.textContent = match.textContent;

      links.forEach((link) => {
        link.classList.toggle("active", link === match);
      });

      select.classList.remove("is-open");
    };

    const getTargetPanel = (tab, target) => {
      if (!target) return null;

      const safeTarget = String(target).trim();
      const byId = tab.querySelector(`#${CSS.escape(safeTarget)}`);

      if (byId) return byId;

      return tab.querySelector(
        `.tab-panel[data-tab="${safeTarget}"], .tabs[data-tab="${safeTarget}"], .tab-content[data-tab="${safeTarget}"]`
      );
    };

    const activateTab = (tab, target, options = {}) => {
      if (!tab) return;

      const buttonSelector = options.buttonSelector || ".tab-btn";
      const buttons = getButtons(tab, buttonSelector);
      const panels = getPanels(tab);
      const targetPanel = getTargetPanel(tab, target);
      const button = buttons.find(
        (item) =>
          item.dataset.tab === target || item.getAttribute("data-tab") === target
      );

      if (!targetPanel) return;

      if (buttonSelector === ".inner-tab-btn") {
        const innerContainer = button?.closest(".tab-panel") || tab;
        const innerButtons = Array.from(innerContainer.querySelectorAll(".inner-tab-btn"));
        const innerPanels = Array.from(innerContainer.querySelectorAll(".inner-tab-panel"));

        innerButtons.forEach((item) => {
          item.classList.remove("active");
        });

        innerPanels.forEach((panel) => {
          panel.classList.remove("active");
        });

        if (button) {
          button.classList.add("active");
        }

        const matchingPanel = innerContainer.querySelector(
          `.inner-tab-panel#${target}`
        );
        if (matchingPanel) {
          matchingPanel.classList.add("active");
        }
      } else {
        buttons.forEach((item) => {
          item.classList.remove("active");
        });

        panels.forEach((panel) => {
          panel.classList.remove("active");
        });

        if (button) {
          button.classList.add("active");
        }

        targetPanel.classList.add("active");
      }

      const select = getSelect(tab);
      if (select && buttonSelector === ".tab-btn") {
        syncRelatedSite(select, target);
      }

      if (typeof gsap !== "undefined") {
        gsap.fromTo(
          targetPanel,
          {
            autoAlpha: 0,
          },
          {
            autoAlpha: 1,
            duration: 0.25,
            ease: "power1.out",
          }
        );
      }
    };

    document.addEventListener("click", (e) => {
      const innerBtn = e.target.closest(".js-tabs .inner-tab-btn");
      if (innerBtn) {
        const tab = innerBtn.closest(".js-tabs");
        if (!tab) return;
        activateTab(tab, innerBtn.dataset.tab, {
          buttonSelector: ".inner-tab-btn",
        });
        return;
      }

      const btn = e.target.closest(".js-tabs .tab-btn");
      if (!btn) return;

      const tab = btn.closest(".js-tabs");
      if (!tab) return;

      activateTab(tab, btn.dataset.tab);
    });

    document.addEventListener("click", (e) => {
      const title = e.target.closest(".js-tabs .related-site-title");
      if (title) {
        const select = title.closest(".related-site-wrap");
        if (select) {
          select.classList.toggle("is-open");
        }
        return;
      }

      const item = e.target.closest(".js-tabs .related-site a[data-tab]");
      if (item) {
        const select = item.closest(".related-site-wrap");
        if (select) select.classList.remove("is-open");

        const tab = item.closest(".js-tabs");
        if (!tab) return;

        activateTab(tab, item.dataset.tab);
        return;
      }

      // Close any open related-site dropdown when clicking outside it
      document
        .querySelectorAll(".js-tabs .related-site-wrap.is-open")
        .forEach((openSelect) => openSelect.classList.remove("is-open"));
    });

    document.querySelectorAll(".js-tabs").forEach((tab) => {
      const buttons = getButtons(tab, ".tab-btn");
      const panels = getPanels(tab);
      const select = getSelect(tab);

      if (!buttons.length || !panels.length) return;

      buttons.forEach((button) => {
        button.classList.remove("active");
      });

      panels.forEach((panel) => {
        panel.classList.remove("active");
      });

      const activeButton =
        buttons.find((button) => button.classList.contains("active")) || buttons[0];
      const activeTarget =
        activeButton?.dataset.tab ||
        select?.querySelector(".related-site a.active")?.dataset.tab ||
        select?.querySelector(".related-site-title")?.dataset.tab ||
        panels[0]?.dataset.tab;
      const initialPanel = getTargetPanel(tab, activeTarget) || panels[0];

      if (activeButton) {
        activeButton.classList.add("active");
      }

      if (initialPanel) {
        initialPanel.classList.add("active");
      }

      if (select && activeTarget) {
        syncRelatedSite(select, activeTarget);
      }
    });

    // Activate tower tab from URL query param (?tower=arco|soro|creta|vira|glory)
    // Chỉ chạy trên mobile (< 768px) vì select/related-site chỉ hiển thị dưới 768
    const mobileBreak = 767.98;
    const tower = new URLSearchParams(window.location.search).get("tower");
    if (tower && window.innerWidth < mobileBreak) {
      const towerMap = {
        arco: "tab1",
        soro: "tab2",
        creta: "tab3",
        vira: "tab4",
        glory: "tab5",
      };
      const target = towerMap[tower.toLowerCase()];
      if (target) {
        document.querySelectorAll(".js-tabs").forEach((tab) => {
          // Chỉ ảnh hưởng tới tabs có related-site dropdown (mobile)
          if (tab.querySelector(".related-site-wrap.js-tab-select") && getTargetPanel(tab, target)) {
            activateTab(tab, target);
          }
        });
      }
    }
  };

  const innerTabs = () => {
    const updateExternalClass = (buttonOrTab) => {
      const button = buttonOrTab?.closest?.(".inner-tab-btn") || buttonOrTab;
      const utilities = button?.closest(".list-utilities-premises") || buttonOrTab?.closest?.(".list-utilities-premises");
      const scopePanel = button?.closest(".tab-panel") || buttonOrTab?.closest?.(".tab-panel") || utilities?.querySelector(".tab-panel.active");
      const currentRightList = scopePanel?.querySelector(".block-right-list");
      const currentInnerList = scopePanel?.querySelector(".inner-block-list") || utilities?.querySelector(".inner-block-list");
      const clickedRightList = button?.closest(".block-right-list");
      const clickedInnerList = button?.closest(".inner-block-list");
      const innerBody = scopePanel?.querySelector(".inner-tab-body.active") || utilities?.querySelector(".inner-tab-body.active");
      const activeButton = scopePanel?.querySelector(".inner-tab-btn.active") || button;
      const isExternal = String(activeButton?.dataset.tab || "").endsWith("-2");

      const applyState = (element) => {
        if (!element) return;

        element.classList.toggle("is-external", isExternal);
        element.classList.toggle("is-internal", !isExternal);
      };

      utilities?.querySelectorAll(".inner-block-list, .block-right-list").forEach((element) => {
        element.classList.remove("is-external", "is-internal");
      });

      [currentInnerList, clickedInnerList, currentRightList, clickedRightList, innerBody].forEach(applyState);
    };

    document.addEventListener("click", (e) => {
      const btn = e.target.closest(".list-utilities-premises .inner-tab-btn");
      if (!btn) return;

      const tab =
        btn.closest(".tab-panel")?.querySelector(".js-inner-tabs") ||
        btn.closest(".js-inner-tabs");
      if (!tab) return;

      const target = btn.dataset.tab;
      const nextPanel = tab.querySelector(`.inner-tab-panel#${CSS.escape(target)}`);
      if (!nextPanel) return;

      // Always update the is-external class based on the clicked button,
      // even if tabsGallery already marked it as active.
      updateExternalClass(btn);

      if (btn.classList.contains("active")) return;

      const buttons = tab.querySelectorAll(".inner-tab-btn");
      const panels = tab.querySelectorAll(".inner-tab-panel");
      const currentPanel = tab.querySelector(".inner-tab-panel.active");

      buttons.forEach((button) => {
        button.classList.remove("active");
      });

      btn.classList.add("active");

      if (currentPanel && currentPanel !== nextPanel) {
        gsap.to(currentPanel, {
          autoAlpha: 0,
          duration: 0.2,
          ease: "power1.inOut",
          onComplete: () => {
            currentPanel.classList.remove("active");
            gsap.set(nextPanel, { autoAlpha: 0 });
            nextPanel.classList.add("active");
            gsap.to(nextPanel, {
              autoAlpha: 1,
              duration: 0.25,
              ease: "power1.out",
              onComplete: () => {
                updateExternalClass(tab);
              },
            });
          },
        });
      } else {
        panels.forEach((panel) => {
          panel.classList.remove("active");
        });

        nextPanel.classList.add("active");
        gsap.fromTo(
          nextPanel,
          {
            autoAlpha: 0,
          },
          {
            autoAlpha: 1,
            duration: 0.25,
            ease: "power1.out",
            onComplete: () => {
              updateExternalClass(tab);
            },
          }
        );
      }
    });

    document.addEventListener("click", (e) => {
      const btn = e.target.closest(".js-tabs .tab-btn");
      if (!btn) return;

      const utilities = btn.closest(".list-utilities-premises");
      // The .tab-btn lives in ul.inner-block-list, which is a sibling of
      // .tabs-content, so it is not inside a .tab-panel. Fall back to the
      // currently active panel to restore is-external on inner-block-list.
      const scopePanel =
        btn.closest(".tab-panel") || utilities?.querySelector(".tab-panel.active");
      const activeInnerTabs = scopePanel?.querySelector(".js-inner-tabs");

      utilities?.querySelectorAll(".inner-block-list, .block-right-list").forEach((element) => {
        element.classList.remove("is-external", "is-internal");
      });

      if (activeInnerTabs) {
        updateExternalClass(activeInnerTabs);
      }
    });

    document.querySelectorAll(".js-inner-tabs").forEach(updateExternalClass);
  };

  const createPopup = ({
    id,
    className = "",
    hasTitle = true
  }) => {
    if (document.getElementById(id)) return;

    const popup = document.createElement("div");
    popup.id = id;
    popup.className = `media-popup ${className}`;

    popup.innerHTML = `
      <div class="popup-overlay"></div>
      <div class="popup-box">
        <button class="popup-close trans js-close-popup"></button>
        <div class="popup-body" id="${id}-body"></div>
      </div>
    `;

    document.body.appendChild(popup);
  };

  const initPopup = () => {
    const media = getPopupElements("mediaPopup");
    const premises = getPopupElements("premisesPopup");
    const premisesDetail = getPopupElements("premisesDetailPopup");
    const $header = $("header.header-common");
    if (!$header.length || !media) return;

    const openTriggers = document.querySelectorAll(".js-open-popup");
    let currentPopup = null;
    const popupStack = [];

    const open = (popupId) => {
      const popupEl = getPopupElements(popupId);
      if (!popupEl) return;

      const {
        popup
      } = popupEl;

      // Nếu popup này chưa có trong stack thì thêm vào
      if (!popupStack.includes(popup)) {
        popupStack.push(popup);
      }

      currentPopup = popup;

      $header.removeClass("is-hide");
      document.body.style.overflow = "hidden";
      freezeWindow(true);

      window.__APP_STATE__?.observer?.disable();

      setTimeout(() => {
        popup.classList.add("is-open");
      }, 300);
    };

    const close = (popup) => {
      if (!popup) return;

      popup.classList.remove("is-open");

      // Xóa HTML động tương ứng
      if (popup === media?.popup) {
        media.body.innerHTML = "";
      }

      if (popup === premises?.popup) {
        premises.body.innerHTML = "";
      }

      if (popup === premisesDetail?.popup) {
        premisesDetail.body.innerHTML = "";
      }

      // Xóa popup khỏi stack
      const index = popupStack.indexOf(popup);

      if (index !== -1) {
        popupStack.splice(index, 1);
      }

      // Lấy popup trước đó
      currentPopup = popupStack[popupStack.length - 1] || null;

      // Nếu vẫn còn popup trước đó
      if (currentPopup) {
        currentPopup.classList.add("is-open");
        return;
      }

      // Không còn popup nào
      document.body.style.overflow = "";
      freezeWindow(false);

      if (window.__APP_STATE__?.sliderState?.active) {
        window.__APP_STATE__?.observer?.enable();
      }
    };

    // Mở popup
    openTriggers.forEach((trigger) => {
      trigger.addEventListener("click", (e) => {
        e.preventDefault();
        const popupId = trigger.dataset.popup;
        if (!popupId) return;
        open(popupId);
      });
    });

    // Đóng popup
    document.addEventListener("click", (e) => {
      if (!currentPopup) return;

      // click nút close (bất kỳ element nào có class close bên trong popup)
      if (e.target.closest(".js-close-popup")) {
        close(currentPopup);
        return;
      }

      // Không đóng khi tương tác bên trong nội dung popup (form, input, nút gửi...)
      if (e.target.closest(".popup-wrapper, .popup-box")) {
        return;
      }

      // click backdrop: #popup-consult (container là .popup-overlay)
      if (e.target === currentPopup) {
        close(currentPopup);
        return;
      }

      // click backdrop: media popup (lớp .popup-overlay con)
      const backdrop = currentPopup.querySelector(":scope > .popup-overlay");
      if (backdrop && e.target === backdrop) {
        close(currentPopup);
      }
    });

    // Đóng bằng phím Escape
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && currentPopup) {
        close(currentPopup);
      }
    });

    document.addEventListener("click", async (e) => {
      const slide = e.target.closest(".js-slide-image");
      const video = e.target.closest(".js-slide-video");
      const premisesItem = e.target.closest(".js-premises-item");
      const premisesDetailItem = e.target.closest(".js-premises-detail-item");

      if (slide && media) {
        const {
          body,
          title
        } = media;
        const images = JSON.parse(slide.dataset.gallery || "[]");
        if (!images.length) return;

        const slideItems = images
          .map(
            (img) => `
          <div class="swiper-slide">
            <div class="slide-wrapper">
              <div class="slide-image">
                <img class="object-common" src="${img.url}" alt="${img.alt}"
                  loading="eager" width="${img.w}" height="${img.h}" />
              </div>
            </div>
          </div>`
          )
          .join("");

        body.innerHTML = `
          <section class="section-gallery">
            <div class="wrapper">
              <div class="list-top-gallery-detail js-slider-gallery-detail">
                <div class="swiper">
                  <div class="swiper-wrapper">${slideItems}</div>
                  <div class="swiper-button-prev trans"></div>
                  <div class="swiper-button-next trans"></div>
                  <div class="swiper-controller">
                    <div></div>
                    <p class="swiper-title">${slide.dataset.title || ""}</p>
                    <div class="swiper-pagination"></div>
                  </div>
                </div>
              </div>
            </div>
          </section>`;

        open(media.popup.id);
        if (window.Swiper) sliderGalleryDetail(body);
        return;
      }

      if (video && media) {
        const {
          body,
          title
        } = media;
        const url = video.dataset.url;
        open(media.popup.id);

        const finalUrl = url.includes("?") ?
          url + "&autoplay=1&mute=1" :
          url + "?autoplay=1&mute=1";

        body.innerHTML = `
            <section class="section-gallery">
              <div class="wrapper">
                <div class="list-top-gallery-detail">
                  <div class="slide-video yt-iframe-wrap">
                    <iframe class="object-common"
                      src="${finalUrl}"
                      allow="autoplay; encrypted-media"
                      referrerpolicy="strict-origin-when-cross-origin"
                      allowfullscreen>
                    </iframe>
                  </div>
                </div>
                <div class="swiper-controller">
                  <p class="swiper-title">${video.dataset.title || ""}</p>
                </div>
              </div>
            </section>
          `;
        return;
      }

      if (premisesItem && premises) {
        const {
          body
        } = premises;

        open("premisesPopup");
        body.innerHTML = "Loading...";

        try {
          const html = await (await fetch(premisesItem.dataset.url)).text();
          body.innerHTML = html;
          initProductsTopSlider(body);
          hoverApartment(body);
        } catch {
          body.innerHTML = "Load failed";
        }
      }

      if (premisesDetailItem && premisesDetail) {
        const url = premisesDetailItem.dataset.url;
        if (!url) return;

        const {
          body
        } = premisesDetail;

        open("premisesDetailPopup", {
          lock: false,
        });
        body.innerHTML = "Loading...";

        try {
          body.innerHTML = await (await fetch(url)).text();
        } catch {
          body.innerHTML = "Load failed";
        }
      }
    });
  };

  const sliderGalleryDetail = (scope = document) => {
    const sliders = scope.querySelectorAll(".js-slider-gallery-detail");
    if (!sliders.length) return;

    sliders.forEach((container) => {
      const slider = container.querySelector(".swiper");
      if (!slider || slider.swiper) return;

      new Swiper(slider, {
        loop: true,
        speed: 500,
        slidesPerView: 1,
        navigation: {
          nextEl: slider.querySelector(".swiper-button-next"),
          prevEl: slider.querySelector(".swiper-button-prev"),
        },
        pagination: {
          el: slider.querySelector(".swiper-pagination"),
          type: "fraction",
        },
      });
    });
  };

  const initMobileAnimations = () => {
    if (isDesktop()) return;

    gsap.registerPlugin(ScrollTrigger);

    const targets = document.querySelectorAll(".js-title");
    if (!targets.length) return;

    targets.forEach((el) => {
      gsap.fromTo(
        el, {
        autoAlpha: 0,
        y: 100,
      }, {
        autoAlpha: 1,
        y: 0,
        duration: 0.8,
        ease: "power2.out",
        scrollTrigger: {
          trigger: el,
          start: "top 85%",
          toggleActions: "play none none none",
        },
      }
      );
    });
  };

  const topVideoPlayOnScroll = () => {
    const section = document.querySelector(".section-top-video");
    if (!section) return;

    const video = section.querySelector("video");
    if (!video) return;

    const bgVideo = section.querySelector(".bg-video");
    const controls = section.querySelector(".controls");
    const playbackButton = section.querySelector(".playback-button");
    const pauseIcon = section.querySelector(".pause-icon");
    const playIcon = section.querySelector(".play-icon");
    const volumeButton = section.querySelector(".volume-button");
    const volumeMuteIcon = section.querySelector(".volume-mute");
    const volumeHighIcon = section.querySelector(".volume-high");
    const fullscreenButton = section.querySelector(".fullscreen-button");
    const fullscreenIcon = section.querySelector(".fullscreen-icon");
    const fullscreenExitIcon = section.querySelector(".fullscreen-exit-icon");
    const videoProgress = section.querySelector(".video-progress");
    const progressbar = section.querySelector(".progressbar");
    const seek = section.querySelector(".seek");
    const timeElapsed = section.querySelector(".time-elapsed");
    const duration = section.querySelector(".duration");
    const playerVid = section.querySelector(".player-vid");
    const playerPauseIcon = playerVid?.querySelector(".pause-icon");
    const playerPlayIcon = playerVid?.querySelector(".play-icon");
    let playDelayTimer = null;
    let isSectionVisible = false;

    const formatTime = (seconds) => {
      const value = Number.isFinite(seconds) ? Math.floor(seconds) : 0;
      const mins = Math.floor(value / 60);
      const secs = value % 60;
      return `${mins}:${secs.toString().padStart(2, "0")}`;
    };

    const updatePlaybackIcon = () => {
      pauseIcon?.classList.toggle("display-none", video.paused);
      playIcon?.classList.toggle("display-none", !video.paused);
    };

    const updateVolumeIcon = () => {
      const isMuted = video.muted || video.volume === 0;
      volumeMuteIcon?.classList.toggle("display-none", !isMuted);
      volumeHighIcon?.classList.toggle("display-none", isMuted);
    };

    const updateFullscreenIcon = () => {
      const isFullscreen = document.fullscreenElement === section;
      fullscreenIcon?.classList.toggle("display-none", isFullscreen);
      fullscreenExitIcon?.classList.toggle("display-none", !isFullscreen);
    };

    const updatePlayerIcon = () => {
      playerPauseIcon?.classList.toggle("display-none", true);
      playerPlayIcon?.classList.toggle("display-none", false);
    };

    const showPlayerButton = () => {
      updatePlayerIcon();
      playerVid?.classList.remove("hide");
    };

    const hidePlayerButton = () => {
      playerVid?.classList.add("hide");
    };

    const updateProgress = () => {
      const videoDuration = video.duration || 0;
      const currentTime = video.currentTime || 0;
      const progress = videoDuration ? (currentTime / videoDuration) * 100 : 0;

      videoProgress?.style.setProperty("--video-progress", `${progress}%`);

      if (progressbar) {
        progressbar.max = videoDuration;
        progressbar.value = currentTime;
      }

      if (seek) {
        seek.max = videoDuration;
        seek.value = currentTime;
      }

      if (timeElapsed) timeElapsed.textContent = formatTime(currentTime);
      if (duration) duration.textContent = formatTime(videoDuration);
    };

    const resetVideo = () => {
      clearTimeout(playDelayTimer);
      playDelayTimer = null;
      isSectionVisible = false;
      pauseVideo();
      video.currentTime = 0;
      bgVideo?.classList.remove("hide");
      controls?.classList.add("hide");
      hidePlayerButton();
      updateProgress();
      updatePlaybackIcon();
    };

    const pauseToPoster = () => {
      clearTimeout(playDelayTimer);
      playDelayTimer = null;
      pauseVideo();
      bgVideo?.classList.remove("hide");
      controls?.classList.add("hide");
      showPlayerButton();
      updatePlaybackIcon();
    };

    const playVideo = () => {
      hidePlayerButton();
      const playPromise = video.play();
      if (playPromise) {
        playPromise.catch(() => { });
      }
    };

    const pauseVideo = () => {
      video.pause();
    };

    const updateVideoState = (isVisible) => {
      if (isVisible) {
        if (isSectionVisible) return;

        isSectionVisible = true;
        bgVideo?.classList.remove("hide");
        controls?.classList.add("hide");
        showPlayerButton();
        clearTimeout(playDelayTimer);
        playDelayTimer = setTimeout(() => {
          if (!isSectionVisible) return;
          bgVideo?.classList.add("hide");
          controls?.classList.remove("hide");
          playVideo();
        }, 1000);
      } else {
        resetVideo();
      }
    };

    const usesPanelState = () =>
      isDesktop() && section.classList.contains("panel");

    const checkPanelState = () => {
      if (usesPanelState()) {
        updateVideoState(section.classList.contains("is-active"));
      }
    };

    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (usesPanelState() && !section.classList.contains("is-active")) {
            resetVideo();
            return;
          }

          updateVideoState(entry.isIntersecting);
        }, {
        threshold: 0.35,
      }
      );

      observer.observe(section);
    } else {
      window.addEventListener(
        "scroll",
        () => {
          const rect = section.getBoundingClientRect();
          updateVideoState(
            rect.top < window.innerHeight * 0.65 &&
            rect.bottom > window.innerHeight * 0.35
          );
        }, {
        passive: true,
      }
      );
    }

    const panelObserver = new MutationObserver(checkPanelState);
    panelObserver.observe(section, {
      attributes: true,
      attributeFilter: ["class"],
    });

    playbackButton?.addEventListener("click", () => {
      if (video.paused) {
        playVideo();
      } else {
        pauseToPoster();
      }
    });

    video.addEventListener("click", () => {
      if (!video.paused) pauseToPoster();
    });

    playerVid?.addEventListener("click", () => {
      if (!isSectionVisible) return;
      bgVideo?.classList.add("hide");
      controls?.classList.remove("hide");
      playVideo();
    });

    volumeButton?.addEventListener("click", () => {
      video.muted = !video.muted;
      updateVolumeIcon();
    });

    seek?.addEventListener("input", () => {
      video.currentTime = Number(seek.value) || 0;
      updateProgress();
    });

    fullscreenButton?.addEventListener("click", () => {
      if (document.fullscreenElement) {
        document.exitFullscreen?.();
      } else {
        section.requestFullscreen?.();
      }
    });

    video.addEventListener("play", updatePlaybackIcon);
    video.addEventListener("pause", updatePlaybackIcon);
    video.addEventListener("timeupdate", updateProgress);
    video.addEventListener("loadedmetadata", updateProgress);
    video.addEventListener("volumechange", updateVolumeIcon);
    document.addEventListener("fullscreenchange", updateFullscreenIcon);

    updateProgress();
    updatePlaybackIcon();
    updateVolumeIcon();
    updateFullscreenIcon();
    updatePlayerIcon();
    if (section.classList.contains("is-active")) showPlayerButton();
    checkPanelState();
  };

  // End helper

  const initIntro = () => {
    const isTablet = () => window.innerWidth < 1024.98;
    const maskIntro = document.getElementById("mask");

    const revealTitleFade = () => {
      document.querySelectorAll(".js-title-fade").forEach((el, i) => {
        el.classList.remove("is-show");
        gsap.set(el, {
          clearProps: "opacity,visibility,transform",
        });
        void el.offsetHeight;

        setTimeout(() => {
          el.classList.add("is-show");
        }, i * 50);
      });
    };

    const startApp = () => {
      setTimeout(() => {
        if (!isTablet()) {
          document.body.style.overflow = "hidden";
        }
        app();
        initMobileAnimations();
      }, 600);
    };

    if (!maskIntro) {
      WindBody.classList.add("showed");
      revealTitleFade();
      startApp();
      return;
    }

    window.scrollTo(0, 0);

    if (!isTablet()) {
      document.body.style.overflow = "hidden";
    } else {
      freezeWindow(true);
    }

    delay(1000, () => {
      Mask?.classList.add("showed");
    });
    delay(3000, () => {
      Mask?.classList.add("hide");
    });
    delay(3800, () => {
      Mask?.remove();
      setTimeout(() => {
        WindBody.classList.add("showed");
        if (!isTablet()) {
          revealTitleFade();
        } else {
          document.querySelectorAll(".js-title-fade").forEach((el) => {
            el.classList.add("is-show");
          });
          freezeWindow(false);
        }
      }, 50);
    });

    startApp();
  };

  const scrollPage = () => {
    const $header = $("header.header-common");
    let lastScroll = window.scrollY;

    const onScroll = () => {
      if (window.__APP_STATE__.forceHideHeader) return;
      if (document.body.style.position === "fixed") return;

      if (isDesktop() && window.__APP_STATE__?.sliderState?.active) {
        lastScroll = window.scrollY;
        $header.removeClass("is-hide");
        return;
      }

      const currentScroll = window.scrollY;

      if (currentScroll <= 0) {
        $header.removeClass("is-hide");
        lastScroll = 0;
        return;
      }

      if (currentScroll > lastScroll) {
        $header.addClass("is-hide");
      } else {
        $header.removeClass("is-hide");
      }

      lastScroll = currentScroll;
    };

    $(window).on("scroll", onScroll);
  };

  const triggerClick = () => {
    const classClickActive = "is-click-active";

    const classClosing = "is-closing";

    const header = document.querySelector(".header-common");

    const overlayMenu = document.querySelector(".overlay-menu");

    const navigationWrapper = document.querySelector(".navigation-wrapper");

    const clickElements = document.querySelectorAll(".js-click");

    // const buttonClose = document.querySelector('.js-button-close');

    if (
      !header ||
      !overlayMenu ||
      !navigationWrapper ||
      !clickElements.length
      // !buttonClose
    ) {
      return;
    }

    let isOpen = false;

    // OPEN
    const openMenu = (element) => {
      // RESET
      overlayMenu.classList.remove(classClosing);

      navigationWrapper.classList.remove(classClosing);

      clickElements.forEach((el) => {
        el.classList.remove(classClosing);
        el.classList.remove(classClickActive);
      });

      // Remove is-menu-closing → CSS transitions width 0 → 100%
      header.classList.remove("is-menu-closing");

      // ACTIVE
      header.classList.add("is-menu-open");
      element.classList.add(classClickActive);
      overlayMenu.classList.add(classClickActive);
      navigationWrapper.classList.add(classClickActive);

      // LOCK SCROLL
      document.body.style.overflow = "hidden";
      // WinScroll.stop();
      freezeWindow(true);
      window.__APP_STATE__?.observer?.disable();

      isOpen = true;
    };

    // CLOSE
    const closeMenu = () => {
      isOpen = false;

      header.classList.add("is-menu-closing");

      overlayMenu.classList.remove(classClickActive);
      navigationWrapper.classList.remove(classClickActive);

      clickElements.forEach((el) => {
        el.classList.remove(classClickActive);
      });

      navigationWrapper.classList.add(classClosing);
      overlayMenu.classList.add(classClosing);

      clickElements.forEach((el) => {
        el.classList.add(classClosing);
      });

      setTimeout(() => {
        header.classList.remove("is-menu-open");

        header.classList.remove("is-menu-closing");

        overlayMenu.classList.remove(classClickActive, classClosing);

        navigationWrapper.classList.remove(classClickActive, classClosing);

        clickElements.forEach((el) => {
          el.classList.remove(classClickActive, classClosing);
        });

        document.body.style.overflow = "";
        freezeWindow(false);
        if (window.__APP_STATE__?.sliderState?.active) {
          window.__APP_STATE__?.observer?.enable();
        }
      }, 500);
    };

    window.addEventListener("header:close-menu", closeMenu);

    // TOGGLE
    clickElements.forEach((element) => {
      element.addEventListener("click", (e) => {
        e.stopPropagation();

        if (isOpen) {
          closeMenu();
        } else {
          openMenu(element);
        }
      });
    });

    // OVERLAY CLOSE
    overlayMenu.addEventListener("click", closeMenu);

    // BUTTON CLOSE
    // buttonClose.addEventListener('click', closeMenu);
  };

  const fadeInAnimation = () => {
    const fadeInElements = document.querySelectorAll(".js-fadein");
    const fadeInRightElements = document.querySelectorAll(".js-fadein-right");

    fadeInElements.forEach((element) => {
      gsap.fromTo(
        element, {
        opacity: 0,
        y: 50,
      }, {
        opacity: 1,
        y: 0,
        duration: 0.8,
        ease: "power2.out",
        scrollTrigger: {
          trigger: element,
          start: "top 80%",
          toggleActions: "play none none reverse",
        },
      }
      );
    });

    if (isDesktop()) return;

    fadeInRightElements.forEach((element) => {
      gsap.fromTo(
        element, {
        opacity: 0,
        x: 80,
        y: -80,
      }, {
        opacity: 1,
        x: 0,
        y: 0,
        duration: 0.8,
        ease: "power2.out",
        scrollTrigger: {
          trigger: element,
          start: "top 80%",
          toggleActions: "play none none reverse",
        },
      }
      );
    });
  };

  const measureAndAnimate = (el, wrapper, originalCount, speed, reverse) => {
    const allSlides = Array.from(wrapper.children);

    const firstSlide = allSlides[0];
    const firstOfSecondSet = allSlides[originalCount];

    const firstRect = firstSlide.getBoundingClientRect();
    const firstOfSecondRect = firstOfSecondSet.getBoundingClientRect();

    const oneSetWidth = firstOfSecondRect.left - firstRect.left;

    wrapper.style.willChange = "transform";
    wrapper.style.backfaceVisibility = "hidden";
    wrapper.style.webkitBackfaceVisibility = "hidden";

    const prefix = reverse ? "marquee-rev-px" : "marquee-px";
    const keyframeName = `${prefix}-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2)}`;
    const style = document.createElement("style");

    style.textContent = reverse ?
      `@keyframes ${keyframeName} { from { transform: translate3d(-${oneSetWidth}px, 0, 0); } to { transform: translate3d(0, 0, 0); } }` :
      `@keyframes ${keyframeName} { from { transform: translate3d(0, 0, 0); } to { transform: translate3d(-${oneSetWidth}px, 0, 0); } }`;
    document.head.appendChild(style);

    wrapper.style.width = "max-content";

    requestAnimationFrame(() => {
      wrapper.style.animation = `${keyframeName} ${speed}ms linear infinite`;
    });
  };

  const handleDarkBg = () => {
    if (window.innerWidth > tabletBreak) {
      return;
    }

    const bgSections = Array.from(document.querySelectorAll(".js-bg"));

    document.documentElement.classList.toggle(
      "is-dark-bg",
      bgSections.some((sec) => {
        const {
          top,
          bottom
        } = sec.getBoundingClientRect();
        return top < window.innerHeight && bottom > 0;
      })
    );
  };

  const sliderGalleryImages = () => {
    const sliders = document.querySelectorAll(".js-gallery-images");
    if (!sliders.length) return;

    sliders.forEach((container) => {
      const slider = container.querySelectorAll(".swiper")[0];

      new Swiper(slider, {
        loop: true,
        speed: 500,
        slidesPerView: 2,
        spaceBetween: 20,
        autoplay: {
          delay: 3000,
          disableOnInteraction: false,
        },
      });
    });
  };

  const sliderGalleryVideo = () => {
    const sliders = document.querySelectorAll(".js-gallery-videos");
    if (!sliders.length) return;

    sliders.forEach((container) => {
      const slider = container.querySelectorAll(".swiper")[0];

      new Swiper(slider, {
        loop: false,
        speed: 800,
        slidesPerView: "auto",
        spaceBetween: 50,
        initialSlide: 0,
        // autoplay: {
        //   delay: 3000,
        //   disableOnInteraction: false,
        // },
        centeredSlides: true,
        pagination: {
          el: container.querySelector(".swiper-pagination"),
          clickable: true,
        }
      });
    });
  };

  const partnersSlider = () => {
    const sliders = document.querySelectorAll(".js-partnet-slider");
    if (!sliders.length) return;

    sliders.forEach((slider) => {
      const groupNum = Number(slider.dataset.group) || 1;

      new Swiper(slider, {
        loop: true,
        speed: 1500,

        slidesPerView: groupNum,
        slidesPerGroup: groupNum,

        autoplay: {
          delay: 3000,
          disableOnInteraction: false,
        },

        pagination: {
          el: slider.querySelector(".swiper-pagination"),
          clickable: true,
        },

        breakpoints: {
          0: {
            slidesPerView: Math.ceil(groupNum / 2),
            slidesPerGroup: Math.ceil(groupNum / 2),
            grid: {
              rows: 2,
              fill: "row",
            },
          },

          768: {
            slidesPerView: 4,
            slidesPerGroup: 4,
            grid: {
              rows: 1,
            },
          },

          1025: {
            slidesPerView: groupNum,
            slidesPerGroup: groupNum,
            grid: {
              rows: 1,
            },
          },
        },
      });
    });
  };

  const initMapZoom = () => {
    const mapWrapper = document.querySelector(".js-map");
    const zoomInBtn = document.querySelector(".map-controller .button-plus");
    const zoomOutBtn = document.querySelector(
      ".map-controller .button-negative"
    );

    if (!mapWrapper || !zoomInBtn || !zoomOutBtn) return;

    const MIN_ZOOM = 1.1;
    const MAX_ZOOM = 2;

    let currentZoom = 1.1;
    let translateX = 0;
    let translateY = 0;

    let isDragging = false;
    let startX = 0;
    let startY = 0;

    let rafId = null;

    const updateUI = () => {
      if (rafId) return;

      rafId = requestAnimationFrame(() => {
        if (currentZoom === 1.1) {
          translateX = 0;
          translateY = 0;
        }

        mapWrapper.style.transform = `translate(${translateX}px, ${translateY}px) scale(${currentZoom})`;

        mapWrapper.classList.toggle("is-draggable", currentZoom > 1.2);

        zoomInBtn.classList.toggle("is-disabled", currentZoom >= MAX_ZOOM);
        zoomOutBtn.classList.toggle("is-disabled", currentZoom <= MIN_ZOOM);

        rafId = null;
      });
    };

    zoomInBtn.addEventListener("click", (e) => {
      e.preventDefault();
      currentZoom = Math.min(currentZoom + 0.5, MAX_ZOOM);
      updateUI();
    });

    zoomOutBtn.addEventListener("click", (e) => {
      e.preventDefault();
      currentZoom = Math.max(currentZoom - 0.5, MIN_ZOOM);
      updateUI();
    });

    mapWrapper.addEventListener("mousedown", (e) => {
      if (currentZoom === 1.1) return;
      isDragging = true;
      startX = e.clientX / currentZoom - translateX;
      startY = e.clientY / currentZoom - translateY;
      mapWrapper.style.cursor = "grabbing";
    });

    window.addEventListener("mousemove", (e) => {
      if (!isDragging || currentZoom === 1.1) return;
      translateX = e.clientX / currentZoom - startX;
      translateY = e.clientY / currentZoom - startY;
      updateUI();
    });

    window.addEventListener("mouseup", () => {
      isDragging = false;
      mapWrapper.style.cursor = currentZoom > 1.1 ? "grab" : "default";
    });

    mapWrapper.addEventListener("touchstart", (e) => {
      if (currentZoom === 1.1) return;
      const touch = e.touches[0];
      isDragging = true;
      startX = touch.clientX / currentZoom - translateX;
      startY = touch.clientY / currentZoom - translateY;
    });

    window.addEventListener(
      "touchmove",
      (e) => {
        if (!isDragging || currentZoom === 1.1) return;
        e.preventDefault();
        const touch = e.touches[0];
        translateX = touch.clientX / currentZoom - startX;
        translateY = touch.clientY / currentZoom - startY;
        updateUI();
      }, {
      passive: false,
    }
    );

    window.addEventListener("touchend", () => {
      isDragging = false;
    });

    updateUI();
  };

  const utilitiesSlider = () => {
    const sliders = document.querySelectorAll(".js-utilities-slider");
    if (!sliders.length) return;
    const isTablet = () => window.innerWidth < 1024.98;

    sliders.forEach((slider) => {
      new Swiper(slider, {
        loop: true,
        speed: 1000,
        parallax: true,
        autoplay: {
          delay: 5000,
          disableOnInteraction: false,
        },
        grabCursor: true,
        pagination: {
          el: slider.querySelector(".swiper-pagination"),
          type: "fraction",

          formatFractionCurrent(number) {
            return number;
          },

          formatFractionTotal(number) {
            return number;
          },

          renderFraction(currentClass, totalClass) {
            return `
            <span class="${currentClass}"></span>
            <span class="slash"> / </span>
            <span class="${totalClass}"></span>
          `;
          },
        },
        navigation: {
          nextEl: ".js-utilities-slider .button-next",
          prevEl: ".js-utilities-slider .button-prev",
        },
        on: {
          init: function () {
            let swiper = this;
            for (let i = 0; i < swiper.slides.length; i++) {
              $(".slide-img", swiper.slides[i]).attr({
                "data-swiper-parallax": (!isTablet() ? 0.75 : 0.3) * swiper.width,
                "data-swiper-parallax-opacity": 1,
              });

              $(".utilities-detail", swiper.slides[i]).attr({
                "data-swiper-parallax": (!isTablet() ? 0.65 : 0.3) * swiper.width,
              });

              $(".block-top-utilities", swiper.slides[i]).attr({
                "data-swiper-parallax": (!isTablet() ? 0.5 : 0.3) * swiper.width,
              });
            }
          },
          resize: function () {
            this.update();
          },
        },
      });
    });
  };

  const buttonTop = () => {
    const $btn = $(".js-button-top");
    if (!$btn.length) return;

    if (isDesktop()) {
      const toggleDesktop = () => {
        const s = window.__APP_STATE__?.sliderState;

        if (!s) {
          const threshold = 300;
          const scrollTop = $(window).scrollTop();
          $btn.toggleClass("is-active", scrollTop > threshold);
          return;
        }

        const hidden = s?.active && s?.cur <= 0;
        $btn.toggleClass("is-active", !hidden);
      };

      toggleDesktop();
      window.addEventListener("slider:panel-change", toggleDesktop);
      window.addEventListener("slider:released", toggleDesktop);

      const scrollHandler = () => {
        const s = window.__APP_STATE__?.sliderState;
        if (!s) {
          const scrollTop = $(window).scrollTop();
          const threshold = 300;
          $btn.toggleClass("is-active", scrollTop > threshold);
        }
      };
      $(window).on("scroll", scrollHandler);

      $btn.on("click", () => {
        document.activeElement?.blur();
        const s = window.__APP_STATE__?.sliderState;
        if (s?.active) {
          window.__APP_STATE__?.goto?.(0, 1);
        } else {
          $("html, body").animate({
            scrollTop: 0,
          },
            500
          );
        }
      });

      return;
    }

    const threshold = 300;

    const toggle = () => {
      const scrollTop = $(window).scrollTop();
      $btn.toggleClass("is-active", scrollTop > threshold);
    };

    toggle();
    $(window).on("scroll", toggle);

    $btn.on("click", () => {
      $("html, body").animate({
        scrollTop: 0,
      },
        500
      );
    });
  };

  const commonSliderMobile = () => {
    const containers = document.querySelectorAll(".js-slider-mobile");
    if (!containers.length) return;

    containers.forEach((container) => {
      const sliderEl = container.querySelector(".swiper");
      const attr = sliderEl.getAttribute("data-slider-delay") || "4000";
      let swiper = null;

      const init = () => {
        const isMobile = window.matchMedia("(max-width: 767.98px)").matches;

        if (isMobile) {
          if (swiper) return;

          swiper = new Swiper(sliderEl, {
            slidesPerView: "auto",
            spaceBetween: 20,
            speed: 600,
            loop: true,
            autoplay: {
              delay: attr,
              disableOnInteraction: false,
            },
            pagination: {
              el: container.querySelector(".swiper-pagination"),
              clickable: true,
            },
          });
          return;
        }

        if (swiper) {
          swiper.destroy(true, true);
          swiper = null;
        }
      };

      init();
      window.addEventListener("resize", init);
    });
  };

  const inlineSvg = () => {
    const svgImages = document.querySelectorAll(".js-inline-svg");

    if (!svgImages.length) return Promise.resolve();

    const promises = [];

    svgImages.forEach((img) => {
      const src = img.getAttribute("src");

      if (!src) return;

      promises.push(
        fetch(src)
          .then((response) => {
            if (!response.ok) {
              throw new Error(
                `HTTP ${response.status}: ${src}`
              );
            }

            return response.text();
          })
          .then((svg) => {
            const parser = new DOMParser();

            const svgDoc = parser.parseFromString(
              svg,
              "image/svg+xml"
            );

            const svgElement = svgDoc.querySelector("svg");

            if (!svgElement) {
              throw new Error(
                `Invalid SVG: ${src}`
              );
            }

            // Import SVG vào document hiện tại
            const importedSvg = document.importNode(
              svgElement,
              true
            );

            // Giữ lại class của img
            importedSvg.classList.add(
              ...img.classList
            );

            // Copy các attribute khác của img
            [...img.attributes].forEach((attr) => {
              if (
                attr.name !== "src" &&
                attr.name !== "class"
              ) {
                importedSvg.setAttribute(
                  attr.name,
                  attr.value
                );
              }
            });

            // Thay img bằng SVG inline
            img.replaceWith(importedSvg);
          })
          .catch((error) => {
            console.error(
              "Cannot load SVG:",
              error
            );
          })
      );
    });

    return Promise.allSettled(promises);
  };

  const focusImage = () => {
    const IMAGE_WIDTH = 1920;
    const IMAGE_HEIGHT = 980;

    const resetWrapper = (bg) => {
      ["position", "top", "left", "width", "height", "transform"].forEach(
        (property) => bg.style.removeProperty(property),
      );

      const img = bg.querySelector("img");
      if (img) {
        ["width", "height", "object-fit", "object-position"].forEach(
          (property) => img.style.removeProperty(property),
        );
      }
    };

    const updateWrapper = (bg) => {
      if (!bg) return;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const isProductMap =
        bg.closest(".product-map-image") ||
        bg.classList.contains("premises-background");

      if (isProductMap && vw < 768) {
        resetWrapper(bg);
        return;
      }

      const scaleX = vw / IMAGE_WIDTH;
      const scaleY = vh / IMAGE_HEIGHT;
      const scale = Math.max(scaleX, scaleY);

      const scaledWidth = IMAGE_WIDTH * scale;
      const scaledHeight = IMAGE_HEIGHT * scale;

      let leftPos = vw - scaledWidth;
      const topPos = (vh - scaledHeight) / 2;

      if (vw < 1800) {
        leftPos += 120;
      }

      if (vw < 1800 && vh > 1000) {
        leftPos += 150;
      }

      if (isProductMap && vw < 1800) {
        leftPos -= 80;
      }

      bg.style.position = "fixed";
      bg.style.top = `${topPos}px`;
      bg.style.left = `${leftPos}px`;
      bg.style.width = `${scaledWidth}px`;
      bg.style.height = `${scaledHeight}px`;
      bg.style.transform = `none`;

      const img = bg.querySelector("img");
      if (img) {
        img.style.width = "100%";
        img.style.height = "100%";
        img.style.objectFit = "cover";
        img.style.objectPosition = "center";
      }
    };

    // Xử lý wrapper cũ .js-focus-image > .products-bg
    const oldWrapper = document.querySelector(".js-focus-image");
    if (oldWrapper) {
      const productsBg = oldWrapper.querySelector(".products-bg");
      updateWrapper(productsBg);
    }

    // Xử lý .premises-bg bên trong .js-focus-image
    const premisesBgs = document.querySelectorAll(".js-focus-image .premises-bg");
    premisesBgs.forEach(updateWrapper);

    const productImages = document.querySelectorAll(
      ".product-map-image.js-focus-image .product-image",
    );
    productImages.forEach(updateWrapper);

    const productMapBackground = document
      .querySelector(".product-map-image.js-focus-image")
      ?.closest(".list-premises-tabs")
      ?.querySelector(":scope > .premises-background");
    updateWrapper(productMapBackground);

    if (!window.__focusImageResizeBound) {
      let resizeFrame;
      window.__focusImageResizeBound = true;

      window.addEventListener(
        "resize",
        () => {
          cancelAnimationFrame(resizeFrame);
          resizeFrame = requestAnimationFrame(focusImage);
        },
        { passive: true },
      );
    }
  };

  const initUtilitiesPairs = () => {
    const popup = document.getElementById("utilitiesDiagram");
    if (!popup) return;
    // data-pair nằm trên .item-wrapper, không phải .list-item
    const pairItems = popup.querySelectorAll(".item-wrapper[data-pair]");
    if (!pairItems.length) return;

    const toggle = document.createElement("div");
    toggle.className = "utilities-map-toggle";
    toggle.innerHTML = `
    <figure class="toggle-image">
      <img class="toggle-img object-common" src="" alt="" loading="lazy">
    </figure>
    <span class="toggle-text"></span>
  `;

    const getActivePanel = () =>
      popup.querySelector(".tab-panel.active");

    const getSvgContainer = (panel) => {
      if (!panel) return null;
      // SVG inline nằm trong inner-tab-panel.active
      return (
        panel.querySelector(".inner-tab-panel.active svg") ||
        panel.querySelector("svg")
      );
    };

    const getPairContent = (pair, source) => {
      const panel =
        source?.closest(".tab-panel") ||
        getActivePanel();
      const item =
        source?.closest(".item-wrapper[data-pair]") ||
        panel?.querySelector(
          `.item-wrapper[data-pair="${pair}"]`,
        ) ||
        popup.querySelector(`.item-wrapper[data-pair="${pair}"]`);
      return {
        image: item?.dataset.image || source?.dataset.image || "",
        text: item?.querySelector(".text")?.textContent?.trim() || "",
      };
    };

    const positionToggle = (source, pair) => {
      const panel =
        source?.closest(".tab-panel") ||
        getActivePanel();
      if (!panel) return;

      // Tìm .premises-bg bên trong .inner-tab-panel.active
      const activeInnerPanel = panel.querySelector(".inner-tab-panel.active");
      const premisesBg = activeInnerPanel?.querySelector(".premises-bg") || panel.querySelector(".premises-bg");
      if (!premisesBg) return;

      const svgContainer = getSvgContainer(panel);
      if (!svgContainer) return;

      const svgEl = svgContainer.nodeType === 1 ? svgContainer : svgContainer.querySelector("svg");
      if (!svgEl) return;

      const target = svgEl.querySelector(`[data-pair="${pair}"]`);
      if (!target || !premisesBg) return;
      if (toggle.parentNode !== premisesBg) premisesBg.appendChild(toggle);

      const premisesRect = premisesBg.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();
      toggle.style.left = `${targetRect.left - premisesRect.left + targetRect.width / 2}px`;
      toggle.style.top = `${targetRect.top - premisesRect.top + targetRect.height / 2 - 10}px`;
    };

    const setSvgPairActive = (pair) => {
      const panel = getActivePanel();
      if (!panel) return;
      const svgContainer = getSvgContainer(panel);
      if (!svgContainer) return;
      const svgEl = svgContainer.nodeType === 1 ? svgContainer : svgContainer.querySelector("svg");
      if (!svgEl) return;

      svgEl.querySelectorAll("[data-pair]").forEach((g) => {
        g.classList.toggle("is-active", g.getAttribute("data-pair") === pair);
      });
    };

    const setActivePair = (pair, source) => {
      pairItems.forEach((item) => {
        item.classList.toggle("is-active", item.dataset.pair === pair);
      });
      setSvgPairActive(pair);

      if (pair) {
        toggle.classList.add("is-active");
        const content = getPairContent(pair, source);
        const toggleFigure = toggle.querySelector(".toggle-image");
        const toggleImage = toggle.querySelector(".toggle-img");
        const toggleText = toggle.querySelector(".toggle-text");

        if (content.image) {
          toggleFigure.style.display = "";
          toggleImage.src = content.image;
          toggleImage.alt = content.text;
        } else {
          toggleFigure.style.display = "none";
          toggleImage.src = "";
        }

        if (toggleText) toggleText.textContent = content.text;
        positionToggle(source, pair);
      } else {
        toggle.classList.remove("is-active");
      }
    };

    // Đảm bảo toggle nằm trong đúng inner-tab-panel khi chuyển tab
    const ensureToggleInActivePanel = () => {
      const activePanel = getActivePanel();
      if (!activePanel) return;
      // Tìm .premises-bg bên trong .inner-tab-panel.active
      const activeInnerPanel = activePanel.querySelector(".inner-tab-panel.active");
      if (!activeInnerPanel) return;
      const premisesBg = activeInnerPanel.querySelector(".premises-bg");
      if (!premisesBg) return;
      if (toggle.parentNode !== premisesBg) {
        premisesBg.appendChild(toggle);
      }
    };

    pairItems.forEach((item) => {
      item.addEventListener("mouseenter", () =>
        setActivePair(item.dataset.pair, item),
      );
      item.addEventListener("mouseleave", () => setActivePair(""));
    });

    const addSvgHoverListeners = () => {
      const activePanel = getActivePanel();
      if (!activePanel) return;
      const svgContainer = getSvgContainer(activePanel);
      if (!svgContainer) return;
      const svgEl = svgContainer.nodeType === 1 ? svgContainer : svgContainer.querySelector("svg");
      if (!svgEl) return;

      svgEl.querySelectorAll("[data-pair]").forEach((g) => {
        g.style.cursor = "pointer";
        g.addEventListener("mouseenter", () =>
          setActivePair(g.getAttribute("data-pair"), g),
        );
        g.addEventListener("mouseleave", () => setActivePair(""));
      });
    };

    ensureToggleInActivePanel();

    addSvgHoverListeners();

    popup.querySelectorAll(".tab-btn").forEach((button) => {
      button.addEventListener("click", () => {
        setActivePair("");
        setTimeout(() => {
          addSvgHoverListeners();
          ensureToggleInActivePanel();
        }, 350);
      });
    });

    popup.querySelectorAll(".inner-tab-btn").forEach((button) => {
      button.addEventListener("click", () => {
        setActivePair("");
        setTimeout(() => {
          addSvgHoverListeners();
          ensureToggleInActivePanel();
        }, 350);
      });
    });
  };

  const initUtilitiesAnchor = () => {
    const targetId = "section-premises";

    const scrollToTarget = (tries = 0) => {
      const targetEl = document.getElementById(targetId);
      if (!targetEl) return;

      const sliderState = window.__APP_STATE__?.sliderState;
      const goto = window.__APP_STATE__?.goto;
      const targetPanelIndex = Array.from(document.querySelectorAll(".panel")).findIndex(
        (panel) => panel.id === targetId
      );

      if (sliderState?.active && goto && targetPanelIndex >= 0 && sliderState.cur >= 0) {
        goto(targetPanelIndex, targetPanelIndex > sliderState.cur ? 1 : -1);
        return;
      }

      if (sliderState?.active && goto && sliderState.cur < 0 && tries < 20) {
        setTimeout(() => scrollToTarget(tries + 1), 50);
        return;
      }

      window.location.hash = targetId;
      const top = targetEl.getBoundingClientRect().top + window.scrollY - 90;
      window.scrollTo({
        top,
        behavior: "smooth",
      });
    };

    if (window.location.hash === `#${targetId}`) {
      setTimeout(() => scrollToTarget(), 300);
    }

    document.addEventListener("click", (e) => {
      const anchor = e.target.closest(
        'a.block-top-utilities[href*="#section-premises"], a.block-top-utilities[href*="utilities"]'
      );
      if (!anchor) return;

      const href = anchor.getAttribute("href");
      if (!href) return;

      const url = new URL(href, window.location.href);

      if (url.hash === `#${targetId}` && url.pathname === window.location.pathname) {
        e.preventDefault();
        scrollToTarget();
        return;
      }

      if (url.hash === `#${targetId}`) {
        e.preventDefault();
        window.location.assign(`${url.pathname}${url.hash}`);
      }
    });
  };

  const initPremisesScroll = () => {
    const viewports = document.querySelectorAll(".list-premises-viewport");

    viewports.forEach((viewport) => {
      const track = viewport.querySelector(".list-premises-track");
      const slide = viewport.querySelector(".list-premises-slide.sm");
      const mobileSwiperEl = slide?.querySelector(".swiper");
      const prevBtn = slide?.querySelector(".swiper-controller-premises .button-prev");
      const nextBtn = slide?.querySelector(".swiper-controller-premises .button-next");
      const btn = viewport.querySelector(".premises-button-next");
      if (!viewport || !btn) return;

      const isMobile = window.innerWidth <= 767.98;

      if (isMobile && mobileSwiperEl) {
        if (mobileSwiperEl.swiper) {
          mobileSwiperEl.swiper.update();
          mobileSwiperEl.swiper.slideTo(0, 0);
        } else {
          const swiperConfig = {
            loop: true,
            slidesPerView: 1,
            spaceBetween: 40,
            allowTouchMove: true,
            speed: 500,
            observer: true,
            observeParents: true,
            autoplay: {
              speed: 4000,
              disableOnInteraction: false,
            },
            on: {
              init() {
                updateButton(this);
              },
              slideChange() {
                updateButton(this);
              },
            },
          };

          if (prevBtn && nextBtn) {
            swiperConfig.navigation = {
              prevEl: prevBtn,
              nextEl: nextBtn,
            };
          }

          const swiper = new Swiper(mobileSwiperEl, swiperConfig);

          mobileSwiperEl.swiper = swiper;
        }

        function updateButton(swiper) {
          const total = swiper.slides.length;
          const isLast = swiper.activeIndex >= total - 1;
          btn.style.display = total > 1 ? "" : "none";
          btn.classList.toggle("is-reverse", isLast);
        }

        btn.onclick = () => {
          const swiper = mobileSwiperEl.swiper;
          if (!swiper) return;

          if (swiper.activeIndex >= swiper.slides.length - 1) {
            swiper.slideTo(0);
          } else {
            swiper.slideNext();
          }
        };

        updateButton(mobileSwiperEl.swiper);
        return;
      }

      if (mobileSwiperEl?.swiper) {
        mobileSwiperEl.swiper.destroy(true, true);
        mobileSwiperEl.swiper = null;
      }

      if (!track) return;

      let currentIndex = 0;
      let maxIndex = 0;

      const getItemWidth = () => {
        const firstItem = track.querySelector(".list-premises-detail");
        return firstItem ? firstItem.offsetWidth : 0;
      };

      const update = () => {
        const viewportW = viewport.offsetWidth;
        const trackW = track.scrollWidth;
        const itemW = getItemWidth();

        if (itemW <= 0 || viewportW <= 0) {
          requestAnimationFrame(update);
          return;
        }

        maxIndex = Math.max(0, Math.ceil((trackW - viewportW) / itemW));

        btn.style.display = maxIndex <= 0 ? "none" : "";
      };

      const scrollTo = (index) => {
        const itemW = getItemWidth();
        if (itemW <= 0) return;

        index = Math.max(0, Math.min(index, maxIndex));
        track.style.transform = `translateX(-${index * itemW}px)`;
        btn.classList.toggle("is-reverse", index >= maxIndex);
      };

      btn.addEventListener("click", () => {
        if (currentIndex >= maxIndex) {
          currentIndex = 0;
        } else {
          currentIndex++;
        }
        scrollTo(currentIndex);
      });

      requestAnimationFrame(() => {
        requestAnimationFrame(update);
      });

      window.addEventListener("resize", () => {
        requestAnimationFrame(update);
      });
    });
  };

  const hoverApartment = (container) => {
    const root = container || document;
    const maps = root.matches?.(".product-map-image")
      ? [root]
      : root.querySelectorAll(".product-map-image");

    maps.forEach((map) => {
      if (map.dataset.hoverBound) return;

      const svg = map.querySelector(".product-image > svg");
      const noteDetail = svg?.querySelector(".note-detail");
      const paths = svg?.querySelectorAll("path.area");
      const apartmentName = noteDetail?.querySelector(".title-num");
      const detailValues = noteDetail
        ? Array.from(noteDetail.querySelectorAll(".box-bottom text"))
            .filter((text) => !text.classList.contains("title"))
            .slice(-4)
        : [];

      if (!svg || !noteDetail || !paths?.length || !apartmentName) return;
      map.dataset.hoverBound = "true";

      const viewBox = svg.viewBox.baseVal;
      const padding = 16;
      let activePath = null;

      noteDetail.style.pointerEvents = "none";
      noteDetail.classList.remove("is-visible");

      paths.forEach((path) => {
        path.style.cursor = "pointer";
      });

      const valueOrDash = (value, suffix = "") =>
        value ? `${value}${suffix}` : "—";

      const hideDetail = () => {
        activePath = null;
        noteDetail.classList.remove("is-visible");
      };

      const positionDetail = (path) => {
        const pathBox = path.getBBox();
        const detailBox = noteDetail.getBBox();
        const pathCenterY = pathBox.y + pathBox.height / 2;

        let x = pathBox.x + pathBox.width + padding;
        let y = pathCenterY - detailBox.height / 2;

        if (x + detailBox.width > viewBox.x + viewBox.width - padding) {
          x = pathBox.x - detailBox.width - padding;
        }

        x = Math.max(viewBox.x + padding, x);
        y = Math.max(viewBox.y + padding, y);
        y = Math.min(y, viewBox.y + viewBox.height - detailBox.height - padding);

        noteDetail.setAttribute(
          "transform",
          `translate(${x - detailBox.x}, ${y - detailBox.y})`,
        );
      };

      const showDetail = (path) => {
        if (activePath === path) return;

        const { pn, dtw, dttt, pb, pt } = path.dataset;
        if (!pn) return;

        activePath = path;
        apartmentName.textContent = pn;
        if (detailValues[0]) detailValues[0].textContent = valueOrDash(dtw, " m²");
        if (detailValues[1]) detailValues[1].textContent = valueOrDash(dttt, " m²");
        if (detailValues[2]) detailValues[2].textContent = valueOrDash(pt);
        if (detailValues[3]) detailValues[3].textContent = valueOrDash(pb);

        positionDetail(path);
        noteDetail.classList.add("is-visible");
      };

      paths.forEach((path) => {
        path.addEventListener("pointerenter", () => showDetail(path));
        path.addEventListener("pointerleave", (event) => {
          if (!event.relatedTarget?.closest?.("path.area")) hideDetail();
        });
        path.addEventListener("focus", () => showDetail(path));
      });

      svg.addEventListener("pointerleave", hideDetail);
      svg.addEventListener("focusout", (event) => {
        if (!svg.contains(event.relatedTarget)) hideDetail();
      });
    });
  };

  window.WebFontConfig = {
    custom: {
      families: ["Montserrat:n3,n4,n5,n6,n7"],
      urls: [
        "https://fonts.googleapis.com/css2?family=Montserrat:ital,wght@0,100..900;1,100..900&display=swap",
      ],
    },
  };

  (() => {
    const wf = document.createElement("script");
    wf.src = "https://ajax.googleapis.com/ajax/libs/webfont/1.6.26/webfont.js";
    wf.type = "text/javascript";
    wf.async = "true";
    const s = document.getElementsByTagName("script")[0];
    s.parentNode.insertBefore(wf, s);
  })();

  detectDevice();
  initIntro();
  triggerClick();
  fadeInAnimation();
  scrollPage();
  sliderKeyvisual();
  sliderGalleryImages();
  sliderGalleryVideo();
  partnersSlider();
  topVideoPlayOnScroll();
  initMapZoom();
  utilitiesSlider();
  buttonTop();
  commonSliderMobile();
  createPopup({
    id: "mediaPopup",
  });
  createPopup({
    id: "premisesPopup",
    hasTitle: false,
  });
  createPopup({
    id: "premisesDetailPopup",
    className: "premises-detail-popup",
    hasTitle: false,
  });
  initPopup();
  window.addEventListener("scroll", handleDarkBg, {
    passive: true
  });
  handleDarkBg();
  tabsGallery();
  innerTabs();
  inlineSvg().then(() => {
    initUtilitiesPairs();
    initPremisesScroll();
  });
  initUtilitiesAnchor();
  focusImage();
  hoverApartment();
})();
