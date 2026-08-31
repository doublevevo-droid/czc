/* ==========================================================================
   МОНОЛИТ — script.js
   Логические блоки:
   1. Утилиты
   2. Шапка + мобильное меню
   3. Плавный скролл + активный пункт меню
   4. Reveal-анимации (IntersectionObserver)
   5. Анимированные счётчики
   6. Калькулятор стоимости
   7. Фильтр портфолио
   8. Слайдер отзывов (стрелки, точки, свайп, клавиатура)
   9. FAQ-аккордеон
   10. Маска телефона, валидация и отправка форм
   11. Модальные окна
   12. Плавающие элементы (наверх, мобильный CTA, параллакс)
   ========================================================================== */

"use strict";

/* --------------------------------------------------------------------------
   1. Утилиты
   -------------------------------------------------------------------------- */
const $  = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const isDesktop = () => window.matchMedia("(min-width: 1021px)").matches;

/** Форматирование числа в русский формат: 1 250 000 */
const fmt = (n) => new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 }).format(n);

/** Плавная анимация числа (rAF, easeOutCubic) */
function animateNumber(el, from, to, duration = 550) {
  if (prefersReduced) { el.textContent = fmt(to); el.dataset.value = to; return; }
  const start = performance.now();
  cancelAnimationFrame(el._raf);
  const tick = (now) => {
    const p = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = fmt(Math.round(from + (to - from) * eased));
    if (p < 1) el._raf = requestAnimationFrame(tick);
    else el.dataset.value = to;
  };
  el._raf = requestAnimationFrame(tick);
}

/* --------------------------------------------------------------------------
   2. Шапка + мобильное меню
   -------------------------------------------------------------------------- */
const header = $("#header");
const burger = $("#burger");
const mmenu = $("#mobileMenu");
const menuClose = $("#menuClose");

const onScrollHeader = () => header.classList.toggle("is-scrolled", window.scrollY > 24);
window.addEventListener("scroll", onScrollHeader, { passive: true });
onScrollHeader();

function setMenu(open) {
  mmenu.classList.toggle("is-open", open);
  mmenu.setAttribute("aria-hidden", String(!open));
  burger.classList.toggle("is-open", open);
  burger.setAttribute("aria-expanded", String(open));
  document.body.style.overflow = open ? "hidden" : "";
  if (open) menuClose.focus();
  else burger.focus();
}

burger.addEventListener("click", () => setMenu(true));
menuClose.addEventListener("click", () => setMenu(false));
$$(".mmenu__nav a, .mmenu__bottom .btn", mmenu).forEach((el) =>
  el.addEventListener("click", () => setMenu(false))
);
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && mmenu.classList.contains("is-open")) setMenu(false);
});

/* --------------------------------------------------------------------------
   3. Плавный скролл + активный пункт меню
   -------------------------------------------------------------------------- */
$$('a[href^="#"]').forEach((link) => {
  link.addEventListener("click", (e) => {
    const href = link.getAttribute("href");
    if (href.length < 2) return;
    const target = $(href);
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth", block: "start" });
    history.replaceState(null, "", href);
  });
});

/* Подсветка активного раздела в меню при скролле */
const navLinks = $$(".nav__link");
const navMap = new Map(navLinks.map((l) => [l.getAttribute("href").slice(1), l]));
const navObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        navLinks.forEach((l) => l.classList.remove("is-active"));
        navMap.get(entry.target.id)?.classList.add("is-active");
      }
    });
  },
  { rootMargin: "-38% 0px -55% 0px" }
);
["services", "works", "calculator", "about", "process", "reviews", "contact"].forEach((id) => {
  const sec = document.getElementById(id);
  if (sec) navObserver.observe(sec);
});

/* --------------------------------------------------------------------------
   4. Reveal-анимации (IntersectionObserver)
   -------------------------------------------------------------------------- */
const revealEls = $$("[data-reveal]");
revealEls.forEach((el) => {
  const delay = el.dataset.delay;
  if (delay) el.style.setProperty("--d", `${delay}ms`);
});

if (prefersReduced) {
  revealEls.forEach((el) => el.classList.add("in"));
} else {
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
  );
  revealEls.forEach((el) => revealObserver.observe(el));
}

/* Линия этапов рисуется, когда секция видна */
const steps = $(".steps");
if (steps) {
  const stepsObserver = new IntersectionObserver(
    ([entry]) => {
      if (entry.isIntersecting) {
        steps.classList.add("is-drawn");
        stepsObserver.unobserve(steps);
      }
    },
    { threshold: 0.2 }
  );
  stepsObserver.observe(steps);
}

/* --------------------------------------------------------------------------
   5. Анимированные счётчики
   -------------------------------------------------------------------------- */
const counters = $$("[data-count]");
const counterObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      const target = parseFloat(el.dataset.count);
      const decimals = parseInt(el.dataset.decimals || "0", 10);
      const suffix = el.dataset.suffix || "";

      if (prefersReduced) {
        el.textContent = target.toFixed(decimals).replace(".", ",") + suffix;
      } else {
        const start = performance.now();
        const duration = 1400;
        const tick = (now) => {
          const p = Math.min((now - start) / duration, 1);
          const eased = 1 - Math.pow(1 - p, 3);
          const val = (target * eased).toFixed(decimals).replace(".", ",");
          el.textContent = val + suffix;
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }
      counterObserver.unobserve(el);
    });
  },
  { threshold: 0.5 }
);
counters.forEach((el) => counterObserver.observe(el));

/* --------------------------------------------------------------------------
   6. Калькулятор стоимости
   -------------------------------------------------------------------------- */
const calc = {
  /* Ставки и коэффициенты (ориентировочные, для демо-расчёта) */
  workRates: { cosmetic: 8500, capital: 18000, premium: 32000, build: 65000 },
  workNames: {
    cosmetic: "Косметический ремонт",
    capital: "Капитальный ремонт",
    premium: "Премиальный ремонт",
    build: "Строительство",
  },
  objectK: { flat: 1, house: 1.05, office: 1.12, comm: 1.18 },
  objectNames: {
    flat: "Квартира",
    house: "Дом",
    office: "Офис",
    comm: "Коммерческое помещение",
  },
  extrasRates: {
    rough: 4500, electro: 1500, plumb: 1800,
    screed: 900, ceiling: 1200, walls: 1600, design: 2000,
  },
};

const calcSection = $("#calculator");
if (calcSection) {
  const areaRange = $("#areaRange");
  const areaNum = $("#areaNum");
  const outTotal = $("#sumTotal");
  const outBase = $("#sumBase");
  const outExtras = $("#sumExtras");
  const rowObject = $("#rowObject");
  const rowArea = $("#rowArea");
  const rowWork = $("#rowWork");

  /** Обновляет закрашенную часть ползунка */
  const paintRange = () => {
    const min = +areaRange.min, max = +areaRange.max, val = +areaRange.value;
    areaRange.style.setProperty("--fill", `${((val - min) / (max - min)) * 100}%`);
  };

  /** Пересчёт стоимости */
  function recalc(animate = true) {
    const object = $('input[name="object"]:checked').value;
    const work = $('input[name="work"]:checked').value;
    const area = Math.max(1, Math.min(999, +areaNum.value || 0));
    const extras = $$('input[name="extras"]:checked').map((i) => i.value);

    const base = Math.round((area * calc.workRates[work] * calc.objectK[object]) / 1000) * 1000;
    const extraSum = Math.round(
      (area * extras.reduce((sum, key) => sum + calc.extrasRates[key], 0)) / 1000
    ) * 1000;
    const total = base + extraSum;

    rowObject.textContent = calc.objectNames[object];
    rowArea.textContent = `${area} м²`;
    rowWork.textContent = calc.workNames[work];
    outBase.textContent = `${fmt(base)} ₽`;
    outExtras.textContent = `${fmt(extraSum)} ₽`;

    const prev = +outTotal.dataset.value || 0;
    if (animate) animateNumber(outTotal, prev, total);
    else { outTotal.textContent = fmt(total); outTotal.dataset.value = total; }

    calcSection.dataset.summary =
      `${calc.objectNames[object]}, ${area} м², ${calc.workNames[work].toLowerCase()}. ` +
      `Примерная стоимость: ${fmt(total)} ₽`;
  }

  /* Синхронизация ползунка и числового поля */
  areaRange.addEventListener("input", () => {
    areaNum.value = areaRange.value;
    paintRange();
    recalc();
  });
  areaNum.addEventListener("input", () => {
    const v = Math.max(+areaRange.min, Math.min(+areaRange.max, +areaNum.value || +areaRange.min));
    if (areaNum.value) areaRange.value = v;
    paintRange();
    recalc();
  });
  areaNum.addEventListener("blur", () => {
    areaNum.value = Math.max(10, +areaNum.value || 10);
    recalc();
  });

  calcSection.addEventListener("change", (e) => {
    if (e.target.matches('input[name="object"], input[name="work"], input[name="extras"]')) recalc();
  });

  paintRange();
  recalc(false);

  /* CTA калькулятора открывает модалку с готовым описанием */
  $("#calcCta").addEventListener("click", () => {
    openModal("leadModal", { message: `Заявка из калькулятора: ${calcSection.dataset.summary}` });
  });
}

/* --------------------------------------------------------------------------
   7. Фильтр портфолио
   -------------------------------------------------------------------------- */
const filterBtns = $$(".filter-btn");
const projectCards = $$(".project-card");
const worksCount = $("#worksCount");

filterBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    filterBtns.forEach((b) => b.classList.remove("is-active"));
    btn.classList.add("is-active");

    const filter = btn.dataset.filter;
    let shown = 0;

    projectCards.forEach((card) => {
      const match = filter === "all" || card.dataset.cat === filter || card.hasAttribute("data-never-hide");
      if (card.dataset.cat) {
        if (match) shown++;
      }
      card.hidden = !match;
      if (match && !prefersReduced) {
        card.classList.remove("card-in");
        void card.offsetWidth; /* перезапуск анимации */
        card.classList.add("card-in");
      }
    });

    if (worksCount) worksCount.textContent = `Показано: ${shown}`;
  });
});

/* --------------------------------------------------------------------------
   8. Слайдер отзывов
   -------------------------------------------------------------------------- */
(function initReviewsSlider() {
  const viewport = $("#revViewport");
  const track = $("#revTrack");
  const prevBtn = $("#revPrev");
  const nextBtn = $("#revNext");
  const dotsWrap = $("#revDots");
  if (!viewport || !track) return;

  const slides = $$(".review-slide", track);
  let index = 0;
  let visible = 1;
  let dots = [];

  const getVisible = () => (window.matchMedia("(min-width: 1024px)").matches ? 2 : 1);
  const maxIndex = () => Math.max(0, slides.length - visible);

  function buildDots() {
    dotsWrap.innerHTML = "";
    dots = [];
    for (let i = 0; i <= maxIndex(); i++) {
      const d = document.createElement("button");
      d.type = "button";
      d.setAttribute("aria-label", `Отзывы, страница ${i + 1}`);
      d.addEventListener("click", () => goTo(i));
      dotsWrap.appendChild(d);
      dots.push(d);
    }
  }

  function render() {
    track.style.transform = `translateX(-${index * (100 / visible)}%)`;
    prevBtn.disabled = index === 0;
    nextBtn.disabled = index === maxIndex();
    dots.forEach((d, i) => d.classList.toggle("is-active", i === index));
  }

  function goTo(i) {
    index = Math.max(0, Math.min(maxIndex(), i));
    render();
  }

  function layout() {
    visible = getVisible();
    slides.forEach((s) => (s.style.flexBasis = `${100 / visible}%`));
    index = Math.min(index, maxIndex());
    buildDots();
    render();
  }

  prevBtn.addEventListener("click", () => goTo(index - 1));
  nextBtn.addEventListener("click", () => goTo(index + 1));

  /* Клавиатура: стрелки, когда фокус на слайдере */
  viewport.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); goTo(index + 1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); goTo(index - 1); }
  });

  /* Свайп мышью и пальцем */
  let startX = 0, dragDelta = 0, dragging = false;

  viewport.addEventListener("pointerdown", (e) => {
    dragging = true;
    startX = e.clientX;
    dragDelta = 0;
    track.classList.add("is-dragging");
    viewport.setPointerCapture(e.pointerId);
  });
  viewport.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    dragDelta = e.clientX - startX;
    const base = -index * (100 / visible);
    const pxToPercent = (dragDelta / viewport.offsetWidth) * 100;
    track.style.transform = `translateX(${base + pxToPercent}%)`;
  });
  const endDrag = () => {
    if (!dragging) return;
    dragging = false;
    track.classList.remove("is-dragging");
    const threshold = viewport.offsetWidth * 0.14;
    if (dragDelta < -threshold) goTo(index + 1);
    else if (dragDelta > threshold) goTo(index - 1);
    else render();
  };
  viewport.addEventListener("pointerup", endDrag);
  viewport.addEventListener("pointercancel", endDrag);

  /* Не даём свайпу блокировать вертикальный скролл страницы на тачах */
  viewport.addEventListener(
    "touchmove",
    (e) => { if (dragging && Math.abs(dragDelta) > 10) e.preventDefault(); },
    { passive: false }
  );

  let resizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(layout, 150);
  });

  layout();
})();

/* --------------------------------------------------------------------------
   9. FAQ-аккордеон
   -------------------------------------------------------------------------- */
$$(".faq-item").forEach((item) => {
  const btn = $(".faq-item__q", item);
  btn.addEventListener("click", () => {
    const isOpen = item.classList.contains("is-open");
    /* Закрываем остальные — классический аккордеон */
    $$(".faq-item.is-open").forEach((other) => {
      other.classList.remove("is-open");
      $(".faq-item__q", other).setAttribute("aria-expanded", "false");
    });
    if (!isOpen) {
      item.classList.add("is-open");
      btn.setAttribute("aria-expanded", "true");
    }
  });
});

/* --------------------------------------------------------------------------
   10. Маска телефона, валидация и отправка форм
   -------------------------------------------------------------------------- */
/** Маска +7 (XXX) XXX-XX-XX */
function formatPhone(raw) {
  let d = raw.replace(/\D/g, "");
  if (d.startsWith("8")) d = "7" + d.slice(1);
  if (d && !d.startsWith("7")) d = "7" + d;
  d = d.slice(0, 11);

  let out = "";
  if (d.length > 0) out = "+7";
  if (d.length > 1) out += " (" + d.slice(1, 4);
  if (d.length >= 4) out += ")";
  if (d.length > 4) out += " " + d.slice(4, 7);
  if (d.length > 7) out += "-" + d.slice(7, 9);
  if (d.length > 9) out += "-" + d.slice(9, 11);
  return out;
}

$$('input[type="tel"]').forEach((input) => {
  input.addEventListener("input", () => {
    const pos = input.selectionStart;
    const before = input.value;
    input.value = formatPhone(input.value);
    /* Пытаемся сохранить позицию курсора */
    if (pos && before.length > input.value.length) input.setSelectionRange(input.value.length, input.value.length);
  });
  input.addEventListener("focus", () => { if (!input.value) input.value = "+7"; });
  input.addEventListener("blur", () => { if (input.value === "+7" || input.value === "+") input.value = ""; });
});

/** Валидация формы заявки; возвращает true, если всё корректно */
function validateForm(form) {
  let ok = true;

  const setError = (field, msg) => {
    const err = field.closest(".field")?.querySelector(".field__error");
    if (err) err.textContent = msg;
    ok = false;
  };
  const clearErrors = () =>
    $$(".field__error", form).forEach((e) => (e.textContent = ""));

  clearErrors();
  $$("input, textarea", form).forEach((i) => i.classList.remove("is-invalid"));

  const name = $('[name="name"]', form);
  const phone = $('[name="phone"]', form);
  const agree = $('[name="agree"]', form);

  if (!name.value.trim() || name.value.trim().length < 2) {
    name.classList.add("is-invalid");
    setError(name, "Пожалуйста, укажите имя");
  }
  if (phone.value.replace(/\D/g, "").length !== 11) {
    phone.classList.add("is-invalid");
    setError(phone, "Введите корректный номер телефона");
  }
  if (agree && !agree.checked) {
    agree.classList.add("is-invalid");
    setError(agree, "Необходимо согласие на обработку данных");
  }
  return ok;
}

/** «Отправка» формы с состоянием загрузки и экраном успеха */
function bindLeadForm(form) {
  if (!form) return;
  const success = form.parentElement.querySelector(".form-success");

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!validateForm(form)) return;

    const submitBtn = $(".form-submit", form);
    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = "Отправляем…";

    /* Имитация запроса к серверу */
    setTimeout(() => {
      form.hidden = true;
      success.hidden = false;
      submitBtn.disabled = false;
      submitBtn.textContent = originalText;
      $(".form-success h3", success.parentElement)?.focus?.();
    }, 900);
  });

  /* Кнопка «Отправить ещё одну» возвращает форму */
  $("[data-reset-form]", success)?.addEventListener("click", () => {
    form.reset();
    success.hidden = true;
    form.hidden = false;
    $('[name="name"]', form)?.focus();
  });

  /* Сброс ошибки при вводе */
  form.addEventListener("input", (e) => {
    const err = e.target.closest(".field")?.querySelector(".field__error");
    if (err) err.textContent = "";
    e.target.classList.remove("is-invalid");
  });
}

bindLeadForm($("#contactForm"));
bindLeadForm($("#modalForm"));

/* --------------------------------------------------------------------------
   11. Модальные окна
   -------------------------------------------------------------------------- */
let lastFocused = null;

function openModal(id, prefill = {}) {
  const modal = document.getElementById(id);
  if (!modal) return;
  lastFocused = document.activeElement;

  modal.hidden = false;
  document.body.style.overflow = "hidden";

  if (prefill.message) {
    const textarea = $('[name="message"]', modal);
    if (textarea) textarea.value = prefill.message;
  }

  /* Возвращаем форму, если ранее был показан экран успеха */
  const form = $("form", modal);
  const success = $(".form-success", modal);
  if (form) form.hidden = false;
  if (success) success.hidden = true;

  requestAnimationFrame(() => $('[name="name"]', modal)?.focus());
}

function closeModal(modal) {
  modal.hidden = true;
  document.body.style.overflow = "";
  lastFocused?.focus?.();
}

$$("[data-open-modal]").forEach((btn) =>
  btn.addEventListener("click", () => openModal(btn.dataset.openModal))
);

$$(".modal").forEach((modal) => {
  modal.addEventListener("click", (e) => {
    if (e.target.closest("[data-close-modal]")) closeModal(modal);
  });
});

window.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  const open = $(".modal:not([hidden])");
  if (open) closeModal(open);
});

/* Лёгкая ловушка фокуса: Tab не выходит за пределы открытого окна */
window.addEventListener("keydown", (e) => {
  if (e.key !== "Tab") return;
  const modal = $(".modal:not([hidden])");
  if (!modal) return;
  const focusables = $$('a[href], button:not([disabled]), input, select, textarea', modal)
    .filter((el) => el.offsetParent !== null);
  if (!focusables.length) return;
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
});

/* --------------------------------------------------------------------------
   12. Плавающие элементы: «наверх», мобильный CTA, параллакс hero
   -------------------------------------------------------------------------- */
const toTop = $("#toTop");
const mcta = $("#mcta");
const heroImg = $("#heroImg");
const contactSection = $("#contact");
let contactVisible = false;
let ticking = false;

toTop.addEventListener("click", () =>
  window.scrollTo({ top: 0, behavior: prefersReduced ? "auto" : "smooth" })
);

if (contactSection) {
  new IntersectionObserver(
    ([entry]) => (contactVisible = entry.isIntersecting),
    { threshold: 0.15 }
  ).observe(contactSection);
}

function onScrollFrame() {
  const y = window.scrollY;

  toTop.classList.toggle("is-visible", y > 700);

  /* Мобильная панель CTA: появляется после hero, скрывается у контактов */
  const showMcta = y > 560 && !contactVisible;
  mcta.classList.toggle("is-visible", showMcta);
  document.body.classList.toggle("has-mcta", showMcta && window.innerWidth <= 640);

  /* Лёгкий параллакс фото hero (только desktop) */
  if (heroImg && isDesktop() && !prefersReduced && y < window.innerHeight * 1.2) {
    heroImg.style.transform = `scale(1.02) translateY(${y * 0.055}px)`;
  }

  ticking = false;
}

window.addEventListener("scroll", () => {
  if (!ticking) {
    ticking = true;
    requestAnimationFrame(onScrollFrame);
  }
}, { passive: true });

onScrollFrame();
