// BookFlow: единая отправка событий в dataLayer,
// Яндекс Метрику, а в дальнейшем — GA4 и VK Pixel.
(function () {
  'use strict';

  const YANDEX_COUNTER_ID = 114853472;

  window.dataLayer = window.dataLayer || [];

  function track(eventName, params = {}) {
    const payload = { event: eventName, ...params };

    // 1. Передача события в dataLayer для GTM.
    window.dataLayer.push(payload);

    // 2. Передача события в Яндекс Метрику.
    if (typeof window.ym === 'function') {
      window.ym(YANDEX_COUNTER_ID, 'reachGoal', eventName, params);
    }

    console.info('[BookFlow event]', payload);
  }

  // Переходы к каталогу и форме регистрации.
  document
    .querySelectorAll(
      '[data-event="click_signup"], [data-event="click_catalog"], [data-event="click_catalog_more"]',
    )
    .forEach((element) => {
      element.addEventListener('click', () => {
        const eventName = element.dataset.event;
        const params = element.dataset.placement ? { placement: element.dataset.placement } : {};

        track(eventName, params);
      });
    });

  // Просмотр смысловых блоков — один раз за загрузку страницы.
  function observeOnce(selector, eventName, threshold = 0.25) {
    const element = document.querySelector(selector);
    if (!element || !('IntersectionObserver' in window)) return;

    let sent = false;

    const observer = new IntersectionObserver(
      (entries) => {
        if (!sent && entries.some((entry) => entry.isIntersecting)) {
          sent = true;
          track(eventName);
          observer.disconnect();
        }
      },
      { threshold },
    );

    observer.observe(element);
  }

  observeOnce('#features', 'view_features', 0.2);
  observeOnce('#catalog', 'view_catalog', 0.2);
  observeOnce('#pricing', 'view_pricing', 0.2);
  observeOnce('#signup', 'view_signup_form', 0.2);

  // Просмотр карточки книги.
  document.querySelectorAll('[data-event="view_book"]').forEach((button) => {
    button.addEventListener('click', () => {
      track('view_book', {
        book_name: button.dataset.book,
      });
    });
  });

  // Фильтрация каталога.
  document.querySelectorAll('.filter-chip').forEach((button) => {
    button.addEventListener('click', () => {
      document.querySelectorAll('.filter-chip').forEach((chip) => {
        chip.classList.remove('active');
      });

      button.classList.add('active');

      const filter = button.dataset.filter;

      document.querySelectorAll('.book-card').forEach((card) => {
        card.hidden = filter !== 'all' && card.dataset.format !== filter;
      });

      track('filter_catalog', {
        filter_type: filter,
      });
    });
  });

  // Демонстрационное оформление тарифа.
  const checkout = document.querySelector('#demoCheckout');
  const checkoutTitle = document.querySelector('#checkoutTitle');
  const checkoutDescription = document.querySelector('#checkoutDescription');
  const checkoutMessage = document.querySelector('#checkoutMessage');
  const checkoutComplete = document.querySelector('#checkoutComplete');
  const checkoutClose = document.querySelector('#checkoutClose');

  const planNames = {
    basic: 'Базовый',
    plus: 'Плюс',
    book: 'Отдельная книга',
  };

  let selectedPlan = null;

  function closeCheckout() {
    checkout.hidden = true;
    checkoutMessage.textContent = '';
    checkoutComplete.disabled = false;
    checkoutComplete.hidden = false;
  }

  document.querySelectorAll('.js-plan').forEach((button) => {
    button.addEventListener('click', () => {
      selectedPlan = button.dataset.plan;

      track('select_plan', {
        plan_id: selectedPlan,
      });

      track('demo_checkout_start', {
        plan_id: selectedPlan,
      });

      checkoutTitle.textContent = 'Оформление: ' + planNames[selectedPlan];

      checkoutDescription.textContent =
        'Вы выбрали предложение «' +
        planNames[selectedPlan] +
        '». Подтвердите демонстрационное оформление.';

      checkout.hidden = false;
      checkout.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    });
  });

  checkoutComplete.addEventListener('click', () => {
    if (!selectedPlan) return;

    track('demo_checkout_complete', {
      plan_id: selectedPlan,
    });

    checkoutMessage.textContent =
      'Готово! Демонстрационное оформление завершено. Оплата не производилась.';

    checkoutComplete.hidden = true;
  });

  checkoutClose.addEventListener('click', closeCheckout);

  // Начало заполнения формы.
  const form = document.querySelector('#signupForm');
  const email = document.querySelector('#email');
  const consent = document.querySelector('#consent');
  const formMessage = document.querySelector('#formMessage');

  let formStarted = false;

  function markFormStarted() {
    if (formStarted) return;

    formStarted = true;
    track('signup_form_start');
  }

  form.addEventListener('input', markFormStarted);
  form.addEventListener('change', markFormStarted);

  // Демонстрационная регистрация.
  form.addEventListener('submit', (event) => {
    event.preventDefault();

    if (!email.checkValidity()) {
      email.reportValidity();
      return;
    }

    if (!consent.checked) {
      consent.reportValidity();
      return;
    }

    track('demo_registration_complete', {
      method: 'demo_form',
    });

    formMessage.textContent =
      'Готово! Демонстрационная регистрация завершена — данные не отправлялись и не сохранялись.';

    form.reset();
    formStarted = false;
  });

  // Отдельная подписка на email-рассылку (не регистрация аккаунта).
  const newsletterForm = document.querySelector('#newsletterForm');
  if (newsletterForm) {
    const newsletterConsent = document.querySelector('#newsletterConsent');
    const newsletterMessage = document.querySelector('#newsletterMessage');
    let newsletterStarted = false;
    function markNewsletterStarted() {
      if (newsletterStarted) return;
      newsletterStarted = true;
      track('newsletter_form_start');
    }
    newsletterForm.addEventListener('input', markNewsletterStarted);
    newsletterForm.addEventListener('change', markNewsletterStarted);
    newsletterForm.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!newsletterForm.reportValidity()) return;
      if (!newsletterConsent.checked) {
        newsletterConsent.reportValidity();
        return;
      }
      // При подключении UniSender замените эту демонстрационную обработку
      // штатным embed-кодом или endpoint формы из аккаунта UniSender.
      track('newsletter_subscription', { method: 'website_form' });
      newsletterMessage.textContent = 'Спасибо за подписку! Скоро встретимся в твоей почте.';
      newsletterForm.reset();
      newsletterStarted = false;
    });
  }

})();
