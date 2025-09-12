/*
 * SVG Icons module
 * Usage: window.icons.render('work', { class: 'w-5 h-5 text-blue-400', title: 'Work' })
 */
(function(){
  const ns = 'http://www.w3.org/2000/svg';
  const paths = {
    // Categories
    general: '<path d="M5 6h14v2H5zM5 11h14v2H5zM5 16h14v2H5z"/>',
    work: '<path d="M9 7V6a3 3 0 0 1 3-3h0a3 3 0 0 1 3 3v1h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h3zm2 0h2V6a1 1 0 0 0-1-1h0a1 1 0 0 0-1 1v1z"/>',
    personal: '<path d="M12 12a5 5 0 1 0-5-5 5 5 0 0 0 5 5zm0 2c-4.33 0-8 2.17-8 5v1h16v-1c0-2.83-3.67-5-8-5z"/>',
    shopping: '<path d="M7 4h-2l-1 2H2v2h2l3.6 7.59A2 2 0 0 0 9.4 18h7.2a2 2 0 0 0 1.8-1.2L22 8H6.42l-.94-2H7zm5 5a3 3 0 0 1 6 0h-2a1 1 0 0 0-2 0z"/>',
    health: '<path d="M12.1 21.35l-1.1-.99C5.14 15.36 2 12.28 2 8.5A5.5 5.5 0 0 1 7.5 3c1.74 0 3.41.81 4.5 2.09A6.001 6.001 0 0 1 22 8.5c0 3.78-3.14 6.86-8.9 11.86l-1 .99z"/>',
    finance: '<path d="M3 17h18v2H3zm2-3h2v2H5zm4-4h2v6H9zm4-6h2v12h-2zm4 8h2v4h-2z"/>',
  // UI status
  check: '<path d="M9 16.2l-3.5-3.5L4 14.2l5 5 12-12-1.5-1.5z"/>',
  warning: '<path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"/>',
  info: '<path d="M11 9h2V7h-2v2zm0 8h2v-6h-2v6zm1-14a10 10 0 1 0 10 10A10 10 0 0 0 12 3z"/>',
    // Actions
    plus: '<path d="M11 11V6h2v5h5v2h-5v5h-2v-5H6v-2z"/>',
    edit: '<path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0L15 4.25l3.75 3.75 1.96-1.96z"/>',
    trash: '<path d="M6 7h12v2H6zm2 3h2v8H8zm4 0h2v8h-2zm4 0h2v8h-2zM9 4h6l1 1h3v2H5V5h3l1-1z"/>',
    calendarPlus: '<path d="M7 2h2v2h6V2h2v2h3v16H4V4h3V2zm0 6h10V6H7v2zm5 4h-2v3H7v2h3v3h2v-3h3v-2h-3v-3z"/>',
    download: '<path d="M5 20h14v-2H5v2zM11 4h2v7h3l-4 4-4-4h3V4z"/>',
    email: '<path d="M2 6a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6zm2 0l8 5 8-5H4zm16 12V8l-8 5-8-5v10h16z"/>',
    share: '<path d="M16 5a3 3 0 1 0-2.83-4 3 3 0 0 0 2.83 4zM6 14a3 3 0 1 0 2.83 4A3 3 0 0 0 6 14zm10 0a3 3 0 1 0 2.83 4A3 3 0 0 0 16 14zM8.59 15.41l6.83-3.41-.9-1.79-6.83 3.41.9 1.79z"/>'
  };

  function render(name, { class: cls = 'w-5 h-5', title } = {}) {
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'currentColor');
    svg.setAttribute('aria-hidden', title ? 'false' : 'true');
    if (cls) svg.setAttribute('class', cls);
    if (title) {
      const t = document.createElementNS(ns, 'title');
      t.textContent = title; svg.appendChild(t);
    }
    const pathWrap = document.createElementNS(ns, 'g');
    pathWrap.innerHTML = paths[name] || '';
    svg.appendChild(pathWrap);
    return svg;
  }

  function toHTML(name, opts) {
    const tmp = document.createElement('div');
    tmp.appendChild(render(name, opts));
    return tmp.innerHTML;
  }

  window.icons = { render, toHTML, paths };
})();
