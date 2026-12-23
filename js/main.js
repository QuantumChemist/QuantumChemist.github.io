// Astronomischer Tag-Nacht- & Jahreszeiten-Himmel (ohne Triforce & ohne Audio)
function getCoordsFromTimezone(date) {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
  const tzCoords = {
    "Europe/Berlin": [52.52, 13.40],
    "Europe/London": [51.51, -0.13],
    "Europe/Paris": [48.86, 2.35],
    "Europe/Zurich": [47.37, 8.54],
    "Europe/Vienna": [48.21, 16.37],
    "America/New_York": [40.71, -74.01],
    "America/Chicago": [41.88, -87.63],
    "America/Denver": [39.74, -104.99],
    "America/Los_Angeles": [34.05, -118.24],
    "Asia/Tokyo": [35.68, 139.69],
    "Australia/Sydney": [-33.87, 151.21]
  };
  if (tzCoords[tz]) return tzCoords[tz];
  const lon = -(date.getTimezoneOffset() / 60) * 15;
  return [50, lon];
}

function getSunTimes(date, lat, lon) {
  const rad = Math.PI / 180;
  const start = new Date(date.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((date - start) / 86400000);
  const decl = 23.44 * Math.sin(rad * (360 / 365) * (dayOfYear - 81));
  const cosH = (Math.sin(rad * -0.833) - Math.sin(rad * lat) * Math.sin(rad * decl)) /
               (Math.cos(rad * lat) * Math.cos(rad * decl));

  if (cosH > 1) return { sunrise: 12, sunset: 12 };
  if (cosH < -1) return { sunrise: 0, sunset: 24 };

  const H = Math.acos(cosH) / rad / 15;
  const B = rad * (360 / 365) * (dayOfYear - 81);
  const eot = (9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B)) / 60;
  const tzOffset = -date.getTimezoneOffset() / 60;
  const solarNoon = 12 - (lon / 15 - tzOffset) - eot;

  return { sunrise: solarNoon - H, sunset: solarNoon + H };
}

function updateSkyByTimeOfDay() {
  const now = new Date();
  const nowHour = now.getHours() + now.getMinutes() / 60;
  const [lat, lon] = getCoordsFromTimezone(now);
  const { sunrise, sunset } = getSunTimes(now, lat, lon);
  const root = document.documentElement.style;

  const showStars = nowHour >= sunset + 0.75 || nowHour < sunrise - 0.75;
  root.setProperty("--stars-opacity", showStars ? "0.9" : "0");

  const startOfYear = new Date(now.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((now - startOfYear) / 86400000);
  const hemiSign = lat >= 0 ? 1 : -1;
  const summerFactor = 0.5 + 0.5 * hemiSign * Math.cos(((dayOfYear - 172) / 365) * 2 * Math.PI);

  const isDaytime = nowHour >= sunrise + 1.25 && nowHour < sunset - 0.5;
  // Zwischen 00:00 und 05:00 Uhr: Wolken faden innerhalb von 60s auf einen hauchzarten Schleier weg
  const isClearMidnight = nowHour >= 0 && nowHour < 5;

  let backClouds = "0.82";
  let frontClouds = "0.58";
  if (isClearMidnight) {
    backClouds = "0.05";
    frontClouds = "0.18";
  } else if (isDaytime) {
    backClouds = (0.82 - 0.48 * summerFactor).toFixed(2);
    frontClouds = (0.58 - 0.26 * summerFactor).toFixed(2);
  }
  root.setProperty("--clouds-back-opacity", backClouds);
  root.setProperty("--clouds-front-opacity", frontClouds);

  let isNight = false;
  if (nowHour >= sunrise - 0.75 && nowHour < sunrise + 1.25) {
    // Morgenrot rund um Sonnenaufgang
    root.setProperty("--sky-bg", summerFactor > 0.5 ? "#5a7db8" : "#4b5575");
    root.setProperty("--sky-tint-top", "rgba(74, 86, 134, 0.22)");
    root.setProperty("--sky-tint-bottom", "rgba(116, 84, 118, 0.30)");
    root.setProperty("--sky-filter", "brightness(1.16) saturate(1.12)");
  } else if (isDaytime) {
    // Tag: Im Sommer klares N64-Himmelblau; im Winter sanfter Dunst
    root.setProperty("--sky-bg", summerFactor > 0.5 ? "#3b78d8" : "#5b6d8f");
    root.setProperty("--sky-tint-top", summerFactor > 0.5 ? "rgba(56, 132, 232, 0.20)" : "rgba(92, 128, 186, 0.18)");
    root.setProperty("--sky-tint-bottom", summerFactor > 0.5 ? "rgba(110, 178, 248, 0.26)" : "rgba(72, 102, 156, 0.24)");
    root.setProperty("--sky-filter", summerFactor > 0.5 ? "brightness(1.34) saturate(1.18)" : "brightness(1.24) saturate(1.06)");
  } else if (nowHour >= sunset - 0.5 && nowHour < sunset + 0.75) {
    // Abenddämmerung
    root.setProperty("--sky-bg", "#363c54");
    root.setProperty("--sky-tint-top", "rgba(42, 48, 72, 0.36)");
    root.setProperty("--sky-tint-bottom", "rgba(28, 33, 54, 0.54)");
    root.setProperty("--sky-filter", "brightness(0.96) saturate(1)");
    isNight = true;
  } else {
    // Tiefe Nacht
    root.setProperty("--sky-bg", "#232a42");
    root.setProperty("--sky-tint-top", "rgba(14, 19, 38, 0.62)");
    root.setProperty("--sky-tint-bottom", "rgba(8, 12, 26, 0.78)");
    root.setProperty("--sky-filter", "brightness(0.68) saturate(0.9)");
    isNight = true;
  }

  document.body.classList.toggle("night-mode", isNight);
}

// Himmel sofort starten, damit beim Laden nichts aufblitzt
updateSkyByTimeOfDay();
setInterval(updateSkyByTimeOfDay, 15 * 1000);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) updateSkyByTimeOfDay();
});
window.addEventListener("focus", updateSkyByTimeOfDay);

document.addEventListener('DOMContentLoaded', function() {
  const yearElement = document.getElementById('current-year');
  if (yearElement) yearElement.textContent = new Date().getFullYear();

  // Smooth scrolling for anchor links
  const links = document.querySelectorAll('a[href^="#"]');
  for (const link of links) {
    link.addEventListener('click', function(e) {
      e.preventDefault();
      const targetId = this.getAttribute('href');
      if (targetId === '#') return;

      const targetElement = document.querySelector(targetId);
      if (targetElement) {
        const headerOffset = 90;
        const targetPosition = targetElement.getBoundingClientRect().top + window.scrollY - headerOffset;
        window.scrollTo({
          top: targetPosition,
          behavior: 'smooth'
        });

        // Mobiles Menü nach Klick schließen
        document.querySelector('.menu')?.classList.remove('active');
      }
    });
  }

  // Smart-Header: blendet beim Runterscrollen aus und beim Hochscrollen / Scroll-Stopp wieder ein
  const siteHeader = document.querySelector('header');
  const menu = document.querySelector('.menu');
  const sections = document.querySelectorAll('section');
  const menuItems = document.querySelectorAll('.menu a');
  let lastScrollY = window.scrollY;
  let scrollStopTimer = null;

  window.addEventListener('scroll', () => {
    const currentScrollY = window.scrollY;
    const menuOpen = menu?.classList.contains('active');

    clearTimeout(scrollStopTimer);

    if (currentScrollY <= 60 || menuOpen) {
      siteHeader?.classList.remove('header-hidden');
    } else if (currentScrollY > lastScrollY + 6) {
      siteHeader?.classList.add('header-hidden');
    } else if (currentScrollY < lastScrollY - 6) {
      siteHeader?.classList.remove('header-hidden');
    }

    // Nach Ende des Scrollens (450 ms Ruhe) Leiste wieder sanft einblenden
    scrollStopTimer = setTimeout(() => {
      siteHeader?.classList.remove('header-hidden');
    }, 450);

    // Aktiven Menüpunkt markieren
    let current = '';
    sections.forEach(section => {
      const sectionTop = section.offsetTop - 150;
      if (currentScrollY >= sectionTop) {
        current = section.getAttribute('id');
      }
    });

    menuItems.forEach(item => {
      item.classList.remove('active');
      if (item.getAttribute('href')?.substring(1) === current) {
        item.classList.add('active');
      }
    });

    lastScrollY = currentScrollY;
  }, { passive: true });

  // Mobile menu toggle (nutzt jetzt die Milchglas-.active-Klasse aus style.css)
  const mobileMenuToggle = document.querySelector('.mobile-menu-toggle');
  if (mobileMenuToggle && menu) {
    mobileMenuToggle.addEventListener('click', () => {
      menu.classList.toggle('active');
      siteHeader?.classList.remove('header-hidden');
    });
  }

  // Obfuscated mailto link
  const emailDomain = window.location.hostname.replace(/^www\./, '');
  const localPart = ['christina', 'ertural'].join('.');
  const atSymbol = String.fromCharCode(64);
  const mailRecipient = `${localPart}${atSymbol}${emailDomain}`;

  const contactLink = document.getElementById('contact-email-link');
  if (contactLink) {
    contactLink.href = `mailto:${mailRecipient}`;
  }

  // Form submission
  const contactForm = document.getElementById('contact-form');
  if (contactForm) {
    contactForm.addEventListener('submit', function(e) {
      e.preventDefault();

      const wasValid = contactForm.reportValidity();
      if (!wasValid) return;

      const name = contactForm.querySelector('#name')?.value.trim() || '';
      const email = contactForm.querySelector('#email')?.value.trim() || '';
      const message = contactForm.querySelector('#message')?.value.trim() || '';
      const websiteField = contactForm.querySelector('#website')?.value.trim();

      if (websiteField) return; // Honeypot triggered

      const subject = encodeURIComponent(`Website contact from ${name || 'Unknown'} (${email || 'no email'})`);
      const introLine = `Hello, Dr. Ertural!\n\nI wish you the utmost wonderful day. ${name ? `My name is ${name} and you can reach me at ${email}.` : 'I am reaching out via your website contact form.'}`;

      let bodyText = `${introLine}\nI hope this message finds you well. I would appreciate your attention to the following inquiry:\n${message || '[No inquiry text was provided.]'}\n`;
      if (email) {
        bodyText += `Feel free to respond directly at ${email}!\n`;
      }
      bodyText += `Thank you very much for your time and consideration.\n\nKind regards,\n${name || 'A website visitor'}`;

      const mailtoLink = `mailto:${mailRecipient}?subject=${subject}&body=${encodeURIComponent(bodyText)}`;

      const alertLines = [
        'Please send your message via email. Thank you! I will get back to you as soon as possible. \nAfter you click "OK", your email client will open with a pre-filled email.',
        '',
        `Your stats:\nForm validation result: ${wasValid ? 'valid' : 'invalid'}.`,
        name ? `Your name was: ${name}` : 'No name provided.',
        email ? `Your email was: ${email}` : 'No email provided.',
        message ? `Your message was:\n${message}` : 'No message provided.'
      ];

      alert(alertLines.join('\n'));
      window.location.href = mailtoLink;
      contactForm.reset();
    });
  }
});

(() => {
  const toggleBtn = document.getElementById('sky-toggle-btn');
  const panel = document.getElementById('sky-controls');
  const timeSlider = document.getElementById('sky-time-slider');
  const daySlider = document.getElementById('sky-day-slider');
  const timeLabel = document.getElementById('sky-time-label');
  const dayLabel = document.getElementById('sky-day-label');
  const liveBtn = document.getElementById('sky-live-btn');

  let isLive = true;

  // Toggle ein-/ausklappen
  toggleBtn.addEventListener('click', () => {
    const open = panel.hasAttribute('hidden');
    panel.toggleAttribute('hidden', !open);
    toggleBtn.setAttribute('aria-expanded', String(open));
  });

  // Sonnenhöhe (Elevation in Grad) für Berlin (52.52° N) aus Tag & Minute berechnen
  function getSolarElevation(dayOfYear, minutesOfDay, lat = 52.52) {
    const rad = Math.PI / 180;
    const decl = 23.44 * Math.sin(((2 * Math.PI) / 365) * (dayOfYear - 81));
    const hourAngle = ((minutesOfDay / 60) - 12) * 15;
    const sinAlt =
      Math.sin(lat * rad) * Math.sin(decl * rad) +
      Math.cos(lat * rad) * Math.cos(decl * rad) * Math.cos(hourAngle * rad);
    return Math.asin(Math.max(-1, Math.min(1, sinAlt))) / rad;
  }

  function applySkySimulation(dayOfYear, minutesOfDay) {
    const hh = String(Math.floor(minutesOfDay / 60)).padStart(2, '0');
    const mm = String(minutesOfDay % 60).padStart(2, '0');
    timeLabel.textContent = `${hh}:${mm}`;

    const date = new Date(new Date().getFullYear(), 0, dayOfYear, Math.floor(minutesOfDay / 60), minutesOfDay % 60);
    const shortDate = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    dayLabel.textContent = `${shortDate} (${dayOfYear})`;

    const elevation = getSolarElevation(dayOfYear, minutesOfDay);
    // Hier deine bestehende Render-Funktion mit (date, elevation) aufrufen:
    // renderSkyFromElevation(elevation, date);
  }

  function syncToRealTime() {
    isLive = true;
    liveBtn.classList.add('is-live');
    const now = new Date();
    const startOfYear = new Date(now.getFullYear(), 0, 0);
    const dayOfYear = Math.floor((now - startOfYear) / 86400000);
    const minutes = now.getHours() * 60 + now.getMinutes();

    daySlider.value = dayOfYear;
    timeSlider.value = minutes;
    applySkySimulation(dayOfYear, minutes);
  }

  [timeSlider, daySlider].forEach(slider => {
    slider.addEventListener('input', () => {
      isLive = false;
      liveBtn.classList.remove('is-live');
      applySkySimulation(Number(daySlider.value), Number(timeSlider.value));
    });
  });

  liveBtn.addEventListener('click', syncToRealTime);

  syncToRealTime();
  setInterval(() => { if (isLive) syncToRealTime(); }, 30000);
})();
