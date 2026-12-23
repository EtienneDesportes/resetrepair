/* ---------- Schéma électronique d'une ligne d'alimentation ---------- */
export function schema() {
  const t = (x, y, s, k = '') => `<text x="${x}" y="${y}" text-anchor="middle" class="${k}">${s}</text>`;
  return `<svg id="schema" viewBox="0 0 1100 400" role="img" aria-label="Schéma d'une ligne d'alimentation : entrée 12 volts, fusible, mosfet, bobine, condensateur, masse, avec trois points de mesure">
<g class="fil" fill="none" stroke="#fff" stroke-width="3">
<path pathLength="1" d="M60 150H190"/><path pathLength="1" d="M190 128H290V172H190ZM190 150H290"/><path pathLength="1" d="M290 150H420"/>
<path pathLength="1" d="M420 150V120M400 120H440M400 108V132M440 108V132M400 96H440M420 96V60H360"/><path pathLength="1" d="M440 150H420M440 120V150H560"/>
<path pathLength="1" d="M560 150c0-34 40-34 40 0c0-34 40-34 40 0c0-34 40-34 40 0c0-34 40-34 40 0"/><path pathLength="1" d="M720 150H1000"/>
<path pathLength="1" d="M820 150V215M786 215H854M786 233H854M820 233V310"/><path pathLength="1" d="M786 310H854M798 322H842M810 334H830"/>
<path pathLength="1" d="M1000 112H1060V188H1000Z"/></g>
<g class="noms">${t(60, 118, '12 V')}${t(240, 208, 'Fusible')}${t(420, 208, 'Mosfet')}${t(640, 208, 'Bobine')}${t(728, 262, 'Condensateur')}${t(1030, 226, 'Processeur')}</g>
${[[340, 'A'], [520, 'B'], [900, 'C']].map(([x, l]) => `<g class="pt"><circle cx="${x}" cy="150" r="17"/>${t(x, 157, l, 'l')}</g>`).join('')}</svg>`;
}
