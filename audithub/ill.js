/* Illustrazioni dell'hub: SVG piatti nei colori del tema. Uso: <div data-ill="hero"></div> */
(function () {
  var A = 'class="ill" viewBox="';
  var ILL = {
    hero: '<svg ' + A + '0 0 520 340" role="img" aria-label="Impianto industriale con serbatoio sferico, recipiente a pressione e lista di controllo">' +
      '<rect width="520" height="340" rx="14" class="bs"/>' +
      '<circle cx="92" cy="76" r="26" class="a" opacity=".9"/>' +
      '<path class="b" d="M0 272H520V326a14 14 0 0 1-14 14H14A14 14 0 0 1 0 326Z"/>' +
      '<rect x="36" y="196" width="212" height="76" class="b"/>' +
      '<path class="b" d="M36 196V162L88 196ZM88 196V162L140 196ZM140 196V162L192 196ZM192 196V162L248 196Z"/>' +
      '<rect x="52" y="214" width="28" height="16" class="t"/><rect x="96" y="214" width="28" height="16" class="t"/><rect x="140" y="214" width="28" height="16" class="t"/><rect x="214" y="226" width="22" height="46" class="a"/>' +
      '<rect x="262" y="104" width="20" height="168" class="b"/><rect x="262" y="104" width="20" height="10" class="a"/><rect x="262" y="124" width="20" height="8" class="a"/>' +
      '<circle cx="276" cy="86" r="9" class="t" opacity=".8"/><circle cx="294" cy="68" r="12" class="t" opacity=".6"/><circle cx="318" cy="56" r="8" class="t" opacity=".45"/>' +
      '<path class="l" d="M350 238L336 272M406 238L420 272M378 250V272"/>' +
      '<circle cx="378" cy="204" r="46" class="s sk"/><path class="la" d="M334 196H422"/><rect x="372" y="152" width="12" height="10" class="b"/>' +
      '<rect x="440" y="234" width="72" height="32" rx="16" class="s sk"/><path class="b" d="M454 266h12v6h-12zM486 266h12v6h-12z"/>' +
      '<rect x="474" y="216" width="4" height="18" class="b"/><circle cx="476" cy="212" r="10" class="s sk"/><path class="la" d="M476 212L482 206" style="stroke-width:3"/>' +
      '<rect x="318" y="24" width="170" height="106" rx="10" class="s sk"/><path class="b" d="M318 46V34a10 10 0 0 1 10-10H478a10 10 0 0 1 10 10V46Z"/>' +
      '<path class="la" d="M334 66l5 5 9-10M334 88l5 5 9-10M334 110l5 5 9-10"/>' +
      '<path class="ln" d="M360 66H458M360 88H440M360 110H452"/>' +
      '<circle cx="468" cy="116" r="19" class="s" style="stroke:var(--accent);stroke-width:5"/><path d="M482 130L500 148" class="la" style="stroke-width:8"/></svg>',

    hse: '<svg ' + A + '0 0 160 110" role="img" aria-label="Documento normativo con lente">' +
      '<rect x="26" y="12" width="72" height="88" rx="7" class="s sk"/><rect x="38" y="24" width="32" height="6" class="b"/>' +
      '<path class="ln" d="M38 42H86M38 56H80M38 70H60"/>' +
      '<circle cx="106" cy="62" r="26" class="s" style="stroke:var(--accent);stroke-width:5"/><path class="la" d="M125 82L142 99" style="stroke-width:8"/>' +
      '<text x="106" y="72" text-anchor="middle" font-size="28" font-weight="600" font-family="IBM Plex Sans Condensed, Georgia, serif">§</text></svg>',

    ped: '<svg ' + A + '0 0 160 110" role="img" aria-label="Recipiente a pressione con manometro">' +
      '<path class="l" d="M128 72h16V40"/><rect x="26" y="50" width="104" height="44" rx="22" class="s sk"/>' +
      '<path class="b" d="M44 94h14v8H44zM98 94h14v8H98z"/><rect x="76" y="34" width="4" height="16" class="b"/>' +
      '<circle cx="78" cy="26" r="17" class="s sk"/><path class="la" d="M78 28L88 18" style="stroke-width:3.5"/><path class="ln" d="M66 30h-2M78 14v-2M90 30h2" style="stroke-width:2.5"/></svg>',

    seveso: '<svg ' + A + '0 0 160 110" role="img" aria-label="Serbatoi di stoccaggio e segnale di pericolo">' +
      '<rect x="14" y="44" width="46" height="58" rx="8" class="s sk"/><path class="la" d="M14 66H60" style="stroke-width:3.5"/>' +
      '<rect x="66" y="62" width="40" height="40" rx="8" class="s sk"/><path class="l" d="M60 80H66"/>' +
      '<path d="M128 14l24 24-24 24-24-24z" class="a"/>' +
      '<path d="M128 24c6 7 9 10 7 17a7 7 0 0 1-14 0c0-3 2-5 3-8 1 2 2 3 4 2 1-4 0-7 0-11z" fill="#fff"/>' +
      '<path class="l" d="M0 102H160"/></svg>',

    fire: '<svg ' + A + '0 0 160 110" role="img" aria-label="Edificio ed estintore">' +
      '<rect x="22" y="40" width="74" height="62" rx="4" class="s sk"/>' +
      '<rect x="32" y="52" width="14" height="12" class="t"/><rect x="54" y="52" width="14" height="12" class="t"/><rect x="76" y="52" width="10" height="12" class="t"/>' +
      '<rect x="32" y="72" width="14" height="12" class="t"/><rect x="54" y="72" width="14" height="12" class="t"/><rect x="72" y="80" width="16" height="22" class="b"/>' +
      '<path d="M59 8c8 9 12 14 9 22a10 10 0 0 1-20 0c0-4 3-7 5-11 2 3 3 4 5 3 2-5 1-9 1-14z" class="a"/>' +
      '<rect x="112" y="54" width="26" height="48" rx="9" class="a"/><rect x="119" y="42" width="12" height="12" class="b"/>' +
      '<path class="l" d="M119 46h-10M131 46q12-4 14 8"/><rect x="112" y="68" width="26" height="12" fill="#fff" opacity=".85"/></svg>',

    piano: '<svg ' + A + '0 0 160 110" role="img" aria-label="Pianificazione con lista di controllo e calendario">' +
      '<rect x="24" y="14" width="78" height="90" rx="8" class="s sk"/><rect x="48" y="8" width="30" height="15" rx="4" class="b"/>' +
      '<path class="la" d="M38 42l5 5 9-10M38 62l5 5 9-10M38 82l5 5 9-10" style="stroke-width:4"/>' +
      '<path class="ln" d="M62 42H90M62 62H88M62 82H80"/>' +
      '<rect x="92" y="56" width="52" height="46" rx="6" class="s sk"/><path class="b" d="M92 70V62a6 6 0 0 1 6-6H138a6 6 0 0 1 6 6V70Z"/>' +
      '<path class="t" d="M102 80h6v6h-6zM116 80h6v6h-6zM130 80h6v6h-6zM102 92h6v6h-6zM116 92h6v6h-6z"/><rect x="130" y="92" width="6" height="6" class="a"/></svg>'
  };
  function fill() {
    var els = document.querySelectorAll('[data-ill]');
    for (var i = 0; i < els.length; i++) {
      var k = els[i].getAttribute('data-ill');
      if (ILL[k]) els[i].innerHTML = ILL[k];
    }
  }
  window.AH_ILL = ILL;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fill); else fill();
})();
