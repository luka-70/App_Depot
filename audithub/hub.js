/* Barra di navigazione comune. Va inclusa come primo elemento del body. */
(function () {
  var items = [
    ['index.html', 'Home', ''],
    ['hse.html', 'Norme HSE', ''],
    ['ped.html', 'PED', ''],
    ['seveso.html', 'Seveso III', ''],
    ['antincendio.html', 'Antincendio', ''],
    ['piano.html', 'Piano di audit', '']
  ];
  var file = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  if (file === '') file = 'index.html';
  var html = '<div class="ah-bar-in">' +
    '<a class="ah-brand" href="index.html" aria-label="AuditHub, pagina iniziale">' +
    '<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="2" y="2" width="28" height="28" rx="6" fill="none" stroke="currentColor" stroke-width="2"/>' +
    '<path d="M9 17.5l4.6 4.6L23 11" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<circle cx="24" cy="8" r="3" fill="var(--accent)"/></svg><span>AuditHub</span></a>' +
    '<nav class="ah-nav" aria-label="Sezioni">' +
    items.map(function (it) {
      var cur = (it[0] === file) ? ' aria-current="page"' : '';
      return '<a href="' + it[0] + '"' + cur + '>' + it[1] + '</a>';
    }).join('') + '</nav></div>';
  var bar = document.createElement('header');
  bar.className = 'ah-bar';
  bar.innerHTML = html;
  document.body.insertBefore(bar, document.body.firstChild);
})();
