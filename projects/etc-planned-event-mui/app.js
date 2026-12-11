/* ════════════════════════════════════════════════════════════════════
   PIMS · Geplantes Ereignis (Bauarbeiten) — React 18 + MUI v5, no build step.

   Ignat, 2026-10-21: "I need a new prototype … Please recreate a page with
   MUI elements as usual. We will make changes later. At the moment edit
   announcement is a popup but it will be sidesheet as you created previously
   for Emotional AI messages." The goal that comes next: copy one announcement
   onto the others of the event (Ortspunkt, Zulauf 1, 2, 3 …).

   So this is a RECREATION of his four production screenshots — same blocks,
   same order, same labels, same texts — with one change he asked for: the
   "Meldung bearbeiten" popup is a side sheet. The line diagram is a
   simplified drawing of the production one. All data is sample data taken
   from the screenshots.
   ════════════════════════════════════════════════════════════════════ */
/* ── 2026-12-09 merge (Ignat): the ELA side sheet from etc-message-generator-mui (Intelligent — was Empathisch,
   translate DE → EN, restore, unsaved popup, audio on save) replaces this page's own sheet —
   loaded from ../etc-message-generator-mui/{data,app}.js, driven through its SH hooks.
   Copying exists only for planned events, so it lives here (2026-12-11: only this — bulk removed):
     Kopieren — copy icon per row (texts; the ELA interval via the sheet checkbox)
     variant 2 · Mehrfachbearbeitung — checkboxes on every row; ticked rows turn the table
       header into "n ausgewählt · Meldungen bearbeiten"; the same sheet edits texts AND
       intervals of all of them together (Ignat, 2026-12-10; intervals "Nicht ändern" if they differ).
   Both variants: production's settings block with day circles (2026-12-10) and the comments side sheet.
   Wrapped in an IIFE so this page's names never clash with the sheet's globals. ── */
(() => {
const { useState } = React;
const html = htm.bind(React.createElement);
const M = MaterialUI;
const {
  ThemeProvider, createTheme, CssBaseline, Box, Button, IconButton, Typography, TextField, Chip,
  FormControl, InputLabel, Select, MenuItem, Drawer, Divider, Checkbox, FormControlLabel,
  ToggleButton, ToggleButtonGroup, Snackbar, Stack, Tabs, Tab, Paper, Tooltip, Switch, Badge,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Dialog, DialogTitle, DialogContent, DialogContentText, DialogActions,
} = M;

const Icon = ({ children, sx }) =>
  html`<span className="material-icons" aria-hidden="true" style=${{ fontSize: 20, ...(sx || {}) }}>${children}</span>`;

const theme = createTheme({
  palette: { primary: { main: '#2196F3', dark: '#1769AA', light: '#64B5F6' }, background: { default: '#F4F4F4' } },
  shape: { borderRadius: 4 },
  typography: { fontSize: 14 },
  components: {
    MuiButton:      { defaultProps: { disableElevation: true } },
    MuiIconButton:  { defaultProps: { size: 'small' } },
    MuiTextField:   { defaultProps: { size: 'small', variant: 'filled' } },
    MuiFormControl: { defaultProps: { size: 'small', variant: 'filled' } },
    MuiPaper:       { defaultProps: { elevation: 0 }, styleOverrides: { root: { border: '1px solid #E0E0E0' } } },
    MuiTableCell:   { styleOverrides: { root: { fontSize: 14 } } },
    MuiFormHelperText: { styleOverrides: { root: { fontSize: 14 } } },
    MuiTooltip:     { styleOverrides: { tooltip: { fontSize: 14 } } },
  },
});

/* ── BVG line colours ─────────────────────────────────────────────── */
const LINE_COLOR = { U1: '#7DAD4C', U2: '#DA421E', U3: '#16683D', U4: '#F0D722', U5: '#7E5330',
                     U6: '#8C6DAB', U7: '#528DBA', U8: '#224F86', U9: '#F3791D', S: '#008D4F' };
function LineBadge({ line, size = 'sm', dim }) {
  const big = size === 'lg';
  return html`<${Box} component="span" className="line-badge" data-line=${line}
    sx=${{ display: 'inline-block', bgcolor: dim ? '#E0E0E0' : LINE_COLOR[line] || '#666', color: line === 'U4' && !dim ? '#000' : '#fff',
           fontWeight: 700, borderRadius: '3px', px: big ? .75 : .5, lineHeight: big ? '30px' : '20px',
           fontSize: big ? 22 : 14, minWidth: big ? 40 : 30, textAlign: 'center' }}>${line}<//>`;
}
const SBadge = () => html`<${Box} component="span" sx=${{ display: 'inline-flex', width: 20, height: 20, borderRadius: '50%',
  bgcolor: LINE_COLOR.S, color: '#fff', fontWeight: 700, fontSize: 14, alignItems: 'center', justifyContent: 'center' }}>S<//>`;

/* ── The U2 line, as in the production diagram (simplified) ───────── */
const STATIONS = ['Rl', 'Sd', 'Nd', 'Th', 'Kd', 'So', 'Bmo', 'Obi', 'RP', 'Zo', 'Wt', 'No', 'Bs', 'Gu', 'MB', 'Pd', 'MH',
                  'Mi', 'Hv', 'Sp', 'Mk', 'Ko', 'A', 'Lu', 'Sz', 'EB', 'Sh', 'VIN', 'PA'];
const CLOSED = new Set(['Sd', 'No', 'Bs', 'Gu', 'MB']);           // "Kein Halt" — hatched
const AFFECTED = new Set(['MH', 'Mi', 'Hv', 'Sp', 'Mk', 'Ko']);   // the event's section — purple
const TRANSFERS = { Sd: ['S'], Kd: ['S'], Bmo: ['U7'], Zo: ['U9', 'S'], Wt: ['U1', 'U3'], No: ['U1', 'U3', 'U4'], Gu: ['U1', 'U3'],
                    Pd: ['S'], Mi: ['U6'], A: ['U5', 'U8', 'S'], Sh: ['S'], PA: ['S'] };
const LINES = ['U1', 'U2', 'U3', 'U4', 'U5', 'U6', 'U7', 'U8', 'U9'];
const LINES_WITH_MSG = new Set(['U2', 'U5', 'U6', 'U8']);

/* ── The event's announcements, verbatim from the screenshots ─────── */
const TYPE_COLOR = { 'Ortspunkt': '#66BB6A', 'Umstieg': '#FFA726', 'Kein Zugverkehr': '#EF5350', 'Zulauf': '#1A35B8' };
const TYPES = Object.keys(TYPE_COLOR);
/* Ignat, 2026-10-22: a new event starts with every announcement in place but no text yet —
   the demo for devs is "write one, copy it to the rest". */
/* Ignat, 2026-12-09: every announcement already carries its type's template ("each message
   already has a message from template"). Template wording is PROPOSED sample copy for the
   U2 Bauarbeiten Mohrenstraße (MH) – Klosterstraße (Ko), not captured production text. */
const TPL = {
  'Ortspunkt': { daisy: 'Bauarbeiten: kein Halt. Bitte Ersatzverkehr mit Bussen nutzen. ***',
    de: 'Wegen Bauarbeiten hält die U2 hier nicht. Bitte nutzen Sie den Ersatzverkehr mit Bussen.',
    en: 'Due to construction work, the U2 does not stop here. Please use the replacement bus service.' },
  'Umstieg': { daisy: 'Bauarbeiten: kein Zugverkehr Mohrenstraße – Klosterstraße. Hier in die Ersatzbusse umsteigen. ***',
    de: 'Wegen Bauarbeiten fährt die U2 nicht zwischen Mohrenstraße und Klosterstraße. Bitte steigen Sie hier in den Ersatzverkehr mit Bussen um.',
    en: 'Due to construction work, the U2 is not running between Mohrenstraße and Klosterstraße. Please change here to the replacement bus service.' },
  'Kein Zugverkehr': { daisy: 'Bauarbeiten: kein Zugverkehr Mohrenstraße – Klosterstraße. Ersatzverkehr mit Bussen. ***',
    de: 'Wegen Bauarbeiten kein Zugverkehr zwischen Mohrenstraße und Klosterstraße. Bitte nutzen Sie den Ersatzverkehr mit Bussen.',
    en: 'Due to construction work, no trains between Mohrenstraße and Klosterstraße. Please use the replacement bus service.' },
  'Zulauf': { daisy: 'U2: Bauarbeiten, kein Zugverkehr Mohrenstraße – Klosterstraße. Ersatzverkehr mit Bussen. ***',
    de: 'Wegen Bauarbeiten fährt die U2 nicht zwischen Mohrenstraße und Klosterstraße. Ein Ersatzverkehr mit Bussen ist eingerichtet.',
    en: 'Due to construction work, the U2 is not running between Mohrenstraße and Klosterstraße. A replacement bus service is in place.' },
};
const EMPATHETIC = [
  { de: 'Liebe Fahrgäste, wegen Bauarbeiten fährt die U2 zwischen Mohrenstraße und Klosterstraße nicht. Bitte nutzen Sie die Busse des Ersatzverkehrs. Vielen Dank für Ihr Verständnis.',
    en: 'Dear passengers, due to construction work the U2 is not running between Mohrenstraße and Klosterstraße. Please use the replacement buses. Thank you for your understanding.' },
  { de: 'Liebe Fahrgäste, zwischen Mohrenstraße und Klosterstraße wird an der U2 gebaut. Die Busse des Ersatzverkehrs bringen Sie sicher ans Ziel. Danke für Ihre Geduld.',
    en: 'Dear passengers, there is construction work on the U2 between Mohrenstraße and Klosterstraße. The replacement buses will take you safely to your destination. Thank you for your patience.' },
  { de: 'Liebe Fahrgäste, wir bauen für Sie: Zwischen Mohrenstraße und Klosterstraße fährt die U2 bis 04.11. nicht. Bitte steigen Sie in die Ersatzbusse um.',
    en: 'Dear passengers, we are building for you: the U2 is not running between Mohrenstraße and Klosterstraße until 04.11. Please change to the replacement buses.' },
];
['vorab', 'alt', 'haupt'].forEach(k => { TEXTS[k] = { standard: TPL['Zulauf'], empathetic: EMPATHETIC }; });
Object.assign(I18N, { vorab: { de: 'Vorabmeldung', en: 'Advance notice' }, alt: { de: 'Alt. Hauptmeldung', en: 'Alt. main announcement' } });
[...Object.values(TPL), ...EMPATHETIC].forEach(p => { TR.set(p.de, p.en); const a = splitS(p.de), b = splitS(p.en);
  if (a.length === b.length) a.forEach((x, i) => TR.set(x, b[i])); });
INTERVALS_DAISY.splice(0, 99, 'Endlostext', '1 min', '5 min', '10 min');
INTERVALS_ELA.splice(0, 99, '1 min', '5 min', '10 min', '15 min');
const tplText = type => ({ daisy: TPL[type].daisy, de: TPL[type].de, en: TPL[type].en });
let nextId = 10;
const SEED = [
  { type: 'Ortspunkt',       line: 'U2', stations: 'Mk - Hv',            tracks: '--'  },
  { type: 'Umstieg',         line: 'U2', stations: 'MH',                 tracks: '1,2' },
  { type: 'Umstieg',         line: 'U2', stations: 'Ko',                 tracks: '1,2' },
  { type: 'Kein Zugverkehr', line: 'U2', stations: 'Hv - Mk',            tracks: '--'  },
  { type: 'Zulauf',          line: 'U2', stations: 'Rl - Pd',            tracks: '--'  },
  { type: 'Zulauf',          line: 'U2', stations: 'PA - A',             tracks: '--'  },
  { type: 'Zulauf',          line: 'U5', stations: 'MUI - Al; Ff - Al',  tracks: '--'  },
  { type: 'Zulauf',          line: 'U6', stations: 'Ri - Mic; Ts - Mic', tracks: '--'  },
  { type: 'Zulauf',          line: 'U8', stations: 'Pk - Ap; Mr - Ap',   tracks: '--'  },
].map((m, i) => ({ id: i + 1, phase: 'haupt', active: true, daisyInterval: 'Endlostext', elaInterval: m.type === 'Zulauf' ? '10 min' : '5 min',
                   source: 'standard', snap: null, ...tplText(m.type), ...m }));

const DAYS = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
const PHASES = [['vorab', 'Vorabmeldung'], ['alt', 'Alt. Hauptmeldung'], ['haupt', 'Hauptmeldung']];
const PHASE_LABEL = { vorab: 'Vorabmeldung', alt: 'Alternative Hauptmeldung', haupt: 'Hauptmeldung' };
const fmtDate = iso => iso ? iso.split('-').reverse().join('.') : '–';

/* ── Small parts ──────────────────────────────────────────────────── */
function DayChips({ value, onChange, disabled, idPrefix }) {
  return html`<${Stack} direction="row" spacing=${.75} className="day-chips">
    ${DAYS.map(d => {
      const on = value.includes(d);
      return html`<${Box} key=${d} component="button" type="button" id=${idPrefix + '-' + d} disabled=${disabled} aria-pressed=${on}
        onClick=${() => onChange(on ? value.filter(x => x !== d) : [...value, d])}
        sx=${{ all: 'unset', boxSizing: 'border-box', width: 36, height: 36, borderRadius: '50%', display: 'flex', alignItems: 'center',
               justifyContent: 'center', fontSize: 14, cursor: disabled ? 'default' : 'pointer',
               bgcolor: disabled ? '#E0E0E0' : on ? 'primary.main' : '#fff', color: disabled ? '#fff' : on ? '#fff' : 'primary.main',
               border: disabled || on ? 'none' : '1px solid', borderColor: 'primary.main',
               '&:focus-visible': { outline: '2px solid #1769AA', outlineOffset: 2 } }}>${d}<//>`; })}
  <//>`;
}

function Diagram() {
  const box = (st, n) => {
    const closed = CLOSED.has(st), aff = AFFECTED.has(st);
    return html`<${Box} className=${'track-box' + (closed ? ' closed' : aff ? ' affected' : '')}
      sx=${{ width: 20, height: 20, mx: 'auto', my: .5, border: '1px solid', borderColor: closed ? '#E65100' : '#424242',
             borderRadius: '2px', fontSize: 14, lineHeight: '18px', textAlign: 'center',
             bgcolor: aff ? '#7C4DFF' : '#fff', color: aff ? '#fff' : '#212121',
             backgroundImage: closed ? 'repeating-linear-gradient(45deg, #FFB74D 0 3px, #fff 3px 6px)' : 'none' }}>${closed ? '' : n}<//>`;
  };
  return html`<${Paper} id="diagram" sx=${{ display: 'flex', mb: 2 }}>
    <${Stack} sx=${{ borderRight: '1px solid #E0E0E0', p: 1, gap: .5 }} id="lineList">
      ${LINES.map(l => html`<${Box} key=${l} sx=${{ position: 'relative', p: .25, bgcolor: l === 'U2' ? '#F4F4F4' : 'transparent', borderRadius: 1 }}
          data-selected=${l === 'U2'}>
        <${LineBadge} line=${l} size="lg" dim=${l !== 'U2' && !LINES_WITH_MSG.has(l)} />
        ${LINES_WITH_MSG.has(l) ? html`<${Box} sx=${{ position: 'absolute', top: 0, right: -2, width: 10, height: 10, borderRadius: '50%',
          bgcolor: l === 'U2' ? 'primary.main' : '#BDBDBD', border: '2px solid #fff' }} />` : null}
      <//>`)}
    <//>
    <${Box} sx=${{ flex: 1, p: 2, overflowX: 'auto' }}>
      <${Stack} direction="row" spacing=${1.5} alignItems="center" justifyContent="center" sx=${{ mb: 2 }}>
        <${LineBadge} line="U2" size="lg" />
        <${Typography} sx=${{ fontSize: 22 }} id="lineTitle">U Ruhleben - S+U Pankow<//>
      <//>
      <${Box} sx=${{ display: 'grid', gridTemplateColumns: `repeat(${STATIONS.length}, minmax(36px, 1fr))`, minWidth: 1000 }}>
        ${STATIONS.map(st => html`<${Box} key=${st} className="station-col" data-st=${st} sx=${{ textAlign: 'center' }}>
          <${Box} sx=${{ bgcolor: LINE_COLOR.U2, color: '#fff', fontWeight: 700, fontSize: 14, py: .5 }}>${st}<//>
          ${box(st, 1)}${box(st, 2)}
          <${Stack} alignItems="center" spacing=${.25} sx=${{ mt: .5 }}>
            ${(TRANSFERS[st] || []).map(t => t === 'S' ? html`<${SBadge} key=${t} />` : html`<${LineBadge} key=${t} line=${t} />`)}
          <//>
        <//>`)}
      <//>
    <//>
  <//>`;
}

/* ══ Variant 2 (Ignat, 2026-10-22: "Yes I like the ideas. Please implement them") ══
   · Typ and the fields that depend on it sit together in one "Ereignis" block
   · Vorab / Haupt / Alternative are one table — the same row for each phase:
     Aktiv · Zeitraum · Tage & Zeiten (as text, no fake buttons) · ✎ → side sheet
   · Interne Kommunikation leaves the page: 💬 with a count in the top bar → side sheet */
const TYP_OPTIONS = ['Kein Halt - einseitig', 'Kein Halt - beidseitig', 'Kein Zugverkehr', 'Unterbrechung', 'Pendelverkehr'];
const DAY_LONG = { So: 'Sonntag', Mo: 'Montag', Di: 'Dienstag', Mi: 'Mittwoch', Do: 'Donnerstag', Fr: 'Freitag', Sa: 'Samstag' };
const WEEK = DAYS;   // the summary follows production's week, Sunday first (So–Do · Fr–Sa)
const mkDays = (start, end, on, override) => Object.fromEntries(DAYS.map(d => [d, { on, start, end, ...((override || {})[d] || {}) }]));
/* Ignat, 2026-10-22 (2nd pass): no Aktiv column — a phase either has a schedule or says it has none.
   Alternative runs in the Hauptmeldung's period, only at other hours, so the two share one sheet. */
const PHASE_SEED = {
  vorab: { from: '', to: '', days: mkDays('04:30', '02:30', false) },
  haupt: { from: '2026-10-21', to: '2026-11-04', days: mkDays('04:30', '02:30', true, { Fr: { end: '04:29' }, Sa: { end: '04:29' } }) },
  alt:   { days: mkDays('22:00', '04:29', false) },
};
const MONTHS = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
/** "21.–28. Okt 2026" · "21. Okt – 4. Nov 2026" · "28. Dez 2026 – 3. Jan 2027" */
function periodWords(from, to) {
  if (!from || !to) return null;
  const [y1, m1, d1] = from.split('-').map(Number), [y2, m2, d2] = to.split('-').map(Number);
  if (y1 === y2 && m1 === m2) return d1 === d2 ? `${d1}. ${MONTHS[m1 - 1]} ${y1}` : `${d1}.–${d2}. ${MONTHS[m1 - 1]} ${y1}`;
  if (y1 === y2) return `${d1}. ${MONTHS[m1 - 1]} – ${d2}. ${MONTHS[m2 - 1]} ${y1}`;
  return `${d1}. ${MONTHS[m1 - 1]} ${y1} – ${d2}. ${MONTHS[m2 - 1]} ${y2}`;
}
/** "So–Do 04:30–02:30 · Fr–Sa 04:30–04:29", or "Täglich 00:00–23:59" */
function schedSummary(days, endFrom) {
  const on = WEEK.filter(d => days[d].on);
  if (!on.length) return null;
  const t = d => days[d].start + '–' + (endFrom ? endFrom[d].start : days[d].end);   // Alt. Hauptmeldung runs from its Start until the Hauptmeldung starts
  if (on.length === 7 && WEEK.every(d => t(d) === t('Mo'))) return 'Täglich ' + t('Mo');
  const runs = [];
  WEEK.forEach((d, i) => {
    if (!days[d].on) return;
    const last = runs[runs.length - 1];
    if (last && last.t === t(d) && WEEK.indexOf(last.to) === i - 1) last.to = d;
    else runs.push({ from: d, to: d, t: t(d) });
  });
  return runs.map(r => (r.from === r.to ? r.from : r.from + '–' + r.to) + ' ' + r.t).join(' · ');
}
const STATION_TRACKS = ['MH', 'Mi', 'Hv', 'Sp', 'Mk', 'Ko'];
const TRACK_OPTS = ['1', '2', '1, 2', '2, 1'];
function TypeFields({ typ, vals, setVals, showErr }) {
  const sel = (key, label, opts, w) => {
    const err = showErr && !vals[key];
    return html`<${FormControl} key=${key} sx=${{ minWidth: w || 110 }} error=${err}>
      <${InputLabel} id=${key + '-label'}>${label}<//>
      <${Select} labelId=${key + '-label'} id=${key} value=${vals[key] || ''} label=${label} onChange=${e => setVals(v => ({ ...v, [key]: e.target.value }))}>
        ${opts.map(o => html`<${MenuItem} key=${o} value=${o}>${o}<//>`)}
      <//>
      ${err ? html`<${M.FormHelperText}>Gleis wählen<//>` : null}
    <//>`;
  };
  if (typ === 'Pendelverkehr') return html`<${Stack} direction="row" spacing=${1.5} useFlexGap flexWrap="wrap" className="type-fields" data-typ=${typ}>
    ${sel('pMenge', 'Menge', ['1', '2', '3'], 90)}${sel('pTakt', 'Pendel 1 Takt', ['5', '10', '15', '20'], 120)}
    ${STATION_TRACKS.map(st => sel('pG' + st, 'Gleis ' + st, TRACK_OPTS))}<//>`;
  if (typ === 'Unterbrechung') return html`<${Stack} direction="row" spacing=${1.5} className="type-fields" data-typ=${typ}>
    ${sel('kMH', 'Gleis MH', TRACK_OPTS)}${sel('kKo', 'Gleis Ko', TRACK_OPTS)}<//>`;
  return null;
}
const TYPE_FIELDS_TITLE = { Pendelverkehr: 'Daten Pendelverkehr', Unterbrechung: 'Kehre in Gleis/en' };
const typeFieldsMissing = (typ, vals) => typ === 'Pendelverkehr' ? ['pMenge', 'pTakt', ...STATION_TRACKS.map(s => 'pG' + s)].some(k => !vals[k])
  : typ === 'Unterbrechung' ? ['kMH', 'kKo'].some(k => !vals[k]) : false;

function ScheduleTable({ phases, onEdit }) {
  const none = t => html`<${Box} component="span" className="sched-none">${t}<//>`;
  const rows = [
    ['vorab', phases.vorab.from, phases.vorab.to, phases.vorab.days, 'vorab'],
    ['haupt', phases.haupt.from, phases.haupt.to, phases.haupt.days, 'haupt'],
    ['alt',   phases.haupt.from, phases.haupt.to, phases.alt.days,  'haupt'],   // same period as Haupt
  ];
  return html`<${TableContainer} id="schedTable">
    <${Table} size="small" sx=${{ '& td, & th': { color: '#000' } }}>
      <${TableHead}><${TableRow}>
        ${['Phase', 'Zeitraum', 'Tage & Zeiten'].map(h => html`<${TableCell} key=${h} sx=${{ fontWeight: 500 }}>${h}<//>`)}<${TableCell} />
      <//><//>
      <${TableBody}>
        ${rows.map(([k, from, to, days, sheet]) => {
          const sum = schedSummary(days, k === 'alt' ? phases.haupt.days : null), per = periodWords(from, to);
          return html`<${TableRow} key=${k} className="sched-row" data-phase=${k} data-has=${!!(sum && per)}>
            <${TableCell} sx=${{ fontWeight: 500, width: 220 }}>${PHASE_LABEL[k]}<//>
            <${TableCell} className="sched-range" sx=${{ width: 260, whiteSpace: 'nowrap' }}>${per || none('Kein Zeitraum')}<//>
            <${TableCell} className="sched-days">${sum || none('Kein Zeitplan')}<//>
            <${TableCell} align="right" sx=${{ width: 60 }}>
              <${Tooltip} title="Zeiträume bearbeiten"><${IconButton} aria-label=${'Zeiträume bearbeiten: ' + PHASE_LABEL[k]} onClick=${() => onEdit(sheet)}><${Icon}>edit<//><//><//>
            <//>
          <//>`; })}
      <//>
    <//>
  <//>`;
}

/* One sheet per period, as production's dialog: Vorabmeldung alone; Hauptmeldung with
   Alt. Hauptmeldung to its left — same days, same period, Alt has a Start only (production structure). */
function ScheduleSheet({ sheet, phases, onClose, onSave }) {
  const [d, setD] = useState(null);
  React.useEffect(() => { setD(sheet ? JSON.parse(JSON.stringify(phases)) : null); }, [sheet]);
  if (!sheet || !d) return html`<${Drawer} anchor="right" open=${false} />`;
  const cols = sheet === 'vorab' ? ['vorab'] : ['alt', 'haupt'];
  const nT = k => k === 'alt' ? 1 : 2;   // time fields per column
  const dateKey = sheet;   // Vorab has its own period, Alternative uses Haupt's
  const setDay = (k, day, f, v) => setD(x => ({ ...x, [k]: { ...x[k], days: { ...x[k].days, [day]: { ...x[k].days[day], [f]: v } } } }));
  const per = d[dateKey], bad = per.from && per.to && per.to < per.from;
  const colW = k => '40px' + ' 104px'.repeat(nT(k));
  return html`<${Drawer} anchor="right" open=${true} onClose=${onClose} id="schedSheet"
    PaperProps=${{ sx: { width: cols.length === 2 ? 660 : 480, display: 'flex', flexDirection: 'column' } }}>
    <${Box} sx=${{ display: 'flex', alignItems: 'center', px: 3, py: 2, borderBottom: '1px solid #E0E0E0' }}>
      <${Typography} variant="h6" sx=${{ flex: 1, fontWeight: 500 }} id="schedTitle">${sheet === 'vorab' ? 'Vorabmeldung' : 'Hauptmeldung'}<//>
      <${IconButton} aria-label="Schließen" onClick=${onClose}><${Icon}>close<//><//>
    <//>
    <${Box} sx=${{ flex: 1, overflowY: 'auto', px: 3, py: 2.5 }}>
      <${Stack} direction="row" spacing=${2} sx=${{ mb: 3, maxWidth: 440 }}>
        <${TextField} id="sFrom" type="date" label="Datum von" value=${per.from} InputLabelProps=${{ shrink: true }} sx=${{ flex: 1 }}
          onChange=${e => setD(x => ({ ...x, [dateKey]: { ...x[dateKey], from: e.target.value } }))} />
        <${TextField} id="sTo" type="date" label="Datum bis" value=${per.to} InputLabelProps=${{ shrink: true }} sx=${{ flex: 1 }}
          error=${bad} helperText=${bad ? '„Datum bis“ liegt vor „Datum von“.' : ''}
          onChange=${e => setD(x => ({ ...x, [dateKey]: { ...x[dateKey], to: e.target.value } }))} />
      <//>
      <${Box} id="schedDays" sx=${{ display: 'grid', gridTemplateColumns: `140px ${cols.map(colW).join(' 24px ')}`, alignItems: 'center', columnGap: 1, rowGap: 1 }}>
        <${Typography} sx=${{ fontWeight: 500 }}>Tage<//>
        ${cols.map((k, i) => html`<${React.Fragment} key=${k}>${i ? html`<span />` : null}
          <${Typography} sx=${{ fontWeight: 500, gridColumn: 'span ' + (nT(k) + 1), textAlign: 'center', whiteSpace: 'nowrap' }}>${k === 'alt' ? 'Alt. Hauptmeldung' : PHASE_LABEL[k]}<//><//>`)}
        <span />
        ${cols.map((k, i) => html`<${React.Fragment} key=${k}>${i ? html`<span />` : null}<span /><${Typography} sx=${{ fontWeight: 500 }}>Start<//>${nT(k) === 2 ? html`<${Typography} sx=${{ fontWeight: 500 }}>Ende<//>` : null}<//>`)}
        ${DAYS.map(day => html`<${React.Fragment} key=${day}>
          <${Typography}>${DAY_LONG[day]}<//>
          ${cols.map((k, i) => { const v = d[k].days[day], lbl = DAY_LONG[day] + (k === 'alt' ? ' Alternative' : '');
            return html`<${React.Fragment} key=${k}>${i ? html`<span />` : null}
              <${Checkbox} checked=${v.on} data-col=${k} inputProps=${{ 'aria-label': lbl }} onChange=${e => setDay(k, day, 'on', e.target.checked)} />
              <${TextField} type="time" hiddenLabel value=${v.start} disabled=${!v.on} inputProps=${{ 'aria-label': lbl + ' Start' }} onChange=${e => setDay(k, day, 'start', e.target.value)} />
              ${nT(k) === 2 ? html`<${TextField} type="time" hiddenLabel value=${v.end} disabled=${!v.on} inputProps=${{ 'aria-label': lbl + ' Ende' }} onChange=${e => setDay(k, day, 'end', e.target.value)} />` : null}
            <//>`; })}
        <//>`)}
      <//>
      <${Button} sx=${{ mt: 2 }} disabled>Ausnahmeregelung hinzufügen<//>
    <//>
    <${Box} sx=${{ display: 'flex', justifyContent: 'flex-end', gap: 1, px: 3, py: 1.5, borderTop: '1px solid #E0E0E0' }}>
      <${Button} variant="outlined" onClick=${onClose}>Abbrechen<//>
      <${Button} variant="contained" id="schedSave" disabled=${bad} onClick=${() => onSave(d)}>Speichern<//>
    <//>
  <//>`;
}

const ME = 'M. Krüger';   // sample user
const COMMENTS_SEED = [
  { who: 'S. Weber', at: '21.10.2026 23:42', text: 'SEV-Busse ab Hv bestellt, Abfahrt Bussteig 2.' },
  { who: 'T. Yilmaz', at: '21.10.2026 22:15', text: 'Kehre in MH auf Gleis 1 bestätigt.' },
  { who: 'S. Weber', at: '21.10.2026 21:03', text: 'Ereignis angelegt.' },
];
function CommentsSheet({ open, onClose, comments, onAdd }) {
  const [txt, setTxt] = useState('');
  const send = () => { if (!txt.trim()) return; onAdd(txt.trim()); setTxt(''); };
  return html`<${Drawer} anchor="right" open=${open} onClose=${onClose} id="commentsSheet"
    PaperProps=${{ sx: { width: 420, display: 'flex', flexDirection: 'column' } }}>
    <${Box} sx=${{ display: 'flex', alignItems: 'center', px: 3, py: 2, borderBottom: '1px solid #E0E0E0' }}>
      <${Typography} variant="h6" sx=${{ flex: 1, fontWeight: 500 }}>Interne Kommunikation<//>
      <${IconButton} aria-label="Schließen" onClick=${onClose}><${Icon}>close<//><//>
    <//>
    <${Box} sx=${{ flex: 1, overflowY: 'auto', px: 3, py: 1 }} id="commentList">
      ${comments.length ? comments.map((c, i) => html`<${Box} key=${i} className="comment" sx=${{ py: 1.5, borderBottom: '1px solid #EEE' }}>
          <${Stack} direction="row" spacing=${1} alignItems="baseline">
            <${Typography} sx=${{ fontWeight: 500 }}>${c.who}<//>
            <${Typography} color="text.secondary">${c.at}<//>
          <//>
          <${Typography} sx=${{ mt: .5 }}>${c.text}<//>
        <//>`) : html`<${Typography} color="text.secondary" sx=${{ py: 2 }}>Keine Einträge<//>`}
    <//>
    <${Box} sx=${{ display: 'flex', gap: 1, alignItems: 'center', px: 3, py: 1.5, borderTop: '1px solid #E0E0E0' }}>
      <${TextField} id="commentInput" hiddenLabel placeholder="Nachricht" fullWidth value=${txt} onChange=${e => setTxt(e.target.value)}
        onKeyDown=${e => { if (e.key === 'Enter') send(); }} inputProps=${{ 'aria-label': 'Nachricht' }} />
      <${Button} variant="contained" id="commentSend" disabled=${!txt.trim()} onClick=${send}>Senden<//>
    <//>
  <//>`;
}

/* ── Bridge to the shared ELA sheet (../etc-message-generator-mui/app.js) ───────────── */
const HEAD_H = 56;   // table header and copy bar share this height
const PGp = { open: null, rows: [], isNew: false };   // ids being edited
window.PG = PGp;
const SNAP_KEYS = ['typ', 'source', 'tpl', 'zusatz', 'emotion', 'voice', 'daisy', 'daisyCustom', 'variant', 'libId', 'recId', 'srcName',
  'pairOff', 'zusatzTranslated', 'msg', 'enOutdated', 'audio', 'intDaisy', 'intEla'];
const clone = x => JSON.parse(JSON.stringify(x));
const SRC_LABEL = { empathetic: 'Intelligent', library: 'Bibliothek', record: 'Aufnahme' };
const STATE_OF = { standard: 'edited', empathetic: 'generated', library: 'library', record: 'rec' };
const typeSummary = rows => TYPES.map(t => [t, rows.filter(r => r.type === t).length]).filter(x => x[1]).map(([t, n]) => n + ' × ' + t).join(', ');
SH.stations = false; SH.bottom = 0;   // 2026-12-11: ELA-interval checkbox back on planned events
SH.tpl = { list: TYPES, pair: k => k ? TPL[k] : { de: '', en: '' }, daisy: k => k ? TPL[k].daisy : '' };
SH.prompt = () => 'Linie U2. Bauarbeiten. Kein Halt – einseitig. Abschnitt: Mohrenstraße (MH) – Klosterstraße (Ko). '
  + 'Ersatzverkehr mit Bussen. Zeitraum: 21.10.–04.11.2026.';
SH.title = () => PGp.rows.length > 1 ? `${PGp.rows.length} Meldungen bearbeiten` : PGp.isNew ? 'Meldung erstellen' : 'Meldung bearbeiten';
SH.meta = () => { const r = PGp.rows; if (!r.length) return [];
  const per = r[0].phase === 'vorab' ? '21.10.2026 – 28.10.2026' : '21.10.2026 – 04.11.2026';
  return r.length > 1
    ? [['Meldungen', `${r.length} (${typeSummary(r)})`], ['Typ', PHASE_LABEL[r[0].phase]], ['Zeitraum', per]]
    : [['Mitteilungen', PGp.isNew ? (S.tpl || '–') : r[0].type], ['Typ', PHASE_LABEL[r[0].phase]], ['Linie', r[0].line],
       ['Stationen', r[0].stations || '–'], ['Zeitraum', per]]; };
/* Open the sheet on one or several announcements. Bulk: a value shared by all is shown;
   a value that differs starts empty — empty = each keeps its own, filled = all get it. */
function fillSheet(rows, isNew) {
  stopPlay();
  const same = f => rows.every(r => f(r) === f(rows[0])) ? f(rows[0]) : null;
  const none = () => ({ text: '', state: 'none', variant: null });
  Object.assign(S, { ui: 'de', typ: rows[0].phase, variant: -1, zusatz: '', libId: '', recId: '', srcName: '', pairOff: false,
    zusatzTranslated: true, enOutdated: false, emptyErr: null, saving: false,
    msg: { de: none(), en: none() }, audio: { state: 'none', forKey: null, dur: 0, listened: false, at: null, pct: 0 } });
  const one = rows.length === 1 ? rows[0] : null;
  if (one && one.snap) Object.assign(S, clone(one.snap));
  else {
    S.tpl = same(r => r.type) || '';
    const de = same(r => r.de), en = same(r => r.en), daisy = same(r => r.daisy), src = same(r => r.source);
    S.source = src || 'standard';
    if (de !== null && en !== null) {
      const std = S.source === 'standard' && S.tpl && de === TPL[S.tpl].de && en === TPL[S.tpl].en;
      ['de', 'en'].forEach(l => { S.msg[l].text = l === 'de' ? de : en; S.msg[l].state = std ? 'standard' : STATE_OF[S.source];
        S.msg[l].variant = S.source === 'empathetic' ? 1 : null; });
      if (S.source === 'empathetic') S.variant = 0;
    }
    S.daisy = daisy !== null ? daisy : ''; S.daisyCustom = true;
  }
  S.intDaisy = same(r => r.daisyInterval) || ''; S.intEla = same(r => r.elaInterval) || '';
  const mixed = rows.length > 1 && (same(r => r.de) === null || same(r => r.en) === null || same(r => r.daisy) === null);
  SH.bulkN = rows.length;
  SH.bulkKeep = () => rows.length > 1 && !S.msg.de.text.trim() && !S.msg.en.text.trim();
  SH.bulkNote = rows.length < 2 ? '' : mixed
    ? `${rows.length} Meldungen mit unterschiedlichen Texten. Leere Felder bleiben je Meldung unverändert; ein Text oder eine Vorlage gilt für alle ${rows.length}.`
    : `Alle ${rows.length} Meldungen haben denselben Text. Änderungen gelten für alle ${rows.length}.`;
  S.intAll = false; S.dirty = false; PGp.rows = rows; PGp.isNew = !!isNew; PGp.open = rows.map(r => r.id);
}
function closeSheetP() { stopPlay(); S.dirty = false; PGp.open = null; rerender(); }
let askUnsavedP = () => {};
window.closeSheet = closeSheetP;
window.requestClose = () => { if (S.dirty && !S.saving) askUnsavedP(); else closeSheetP(); };

/* The variant switcher — the house pattern: first in <body>, full width, dark bar, not product chrome. */
function VariantSwitch({ v, setV }) {
  const notes = { 1: 'Kopiersymbol je Meldung: Texte und Intervalle auf andere Meldungen übertragen',
                  2: 'Checkboxen je Meldung: ausgewählte Meldungen gemeinsam bearbeiten' };
  return html`<${Box} className="variant-switch" sx=${{ display: 'flex', alignItems: 'center', gap: 1.5, bgcolor: '#2B2B2B', color: '#fff', px: 2.5, py: 1, fontSize: 14 }}>
    <${Box} component="span" sx=${{ fontWeight: 500, opacity: .75, textTransform: 'uppercase', fontSize: 14 }}>Variante<//>
    <${Box} sx=${{ display: 'flex', gap: .5, bgcolor: 'rgba(255,255,255,.1)', borderRadius: '6px', p: '3px' }}>
      ${[[1, '1 · Kopieren'], [2, '2 · Mehrfachbearbeitung']].map(([n, l]) => html`<${Box} key=${n} component="button" id=${'vs-' + n} onClick=${() => setV(n)}
        sx=${{ all: 'unset', cursor: 'pointer', px: 1.5, py: .6, borderRadius: '4px', fontSize: 14,
               color: v === n ? '#2B2B2B' : 'rgba(255,255,255,.75)', bgcolor: v === n ? '#fff' : 'transparent' }}>${l}<//>`)}
    <//>
    <${Box} component="span" id="vs-note" sx=${{ opacity: .75 }}>${notes[v]}<//>
  <//>`;
}

/* ── The page ─────────────────────────────────────────────────────── */
function App() {
  const [variant, setVariantRaw] = useState(1);   // 2026-12-11: only copy (variant 2 bulk removed)
  const setVariant = n => { setVariantRaw(n); history.replaceState(null, '', '#v' + n); setCopySrc(null); setCopySel([]); setSel([]); };
  const [phases, setPhases] = useState(PHASE_SEED);
  const [schedEdit, setSchedEdit] = useState(null);   // phase key in the side sheet
  const [typeVals, setTypeVals] = useState({ kMH: '1', kKo: '1, 2' });
  const [showTypeErr, setShowTypeErr] = useState(false);
  const [feed, setFeed] = useState(COMMENTS_SEED);
  const [feedOpen, setFeedOpen] = useState(false);
  const [status, setStatus] = useState('Aktiv');
  const [typ, setTyp] = useState('Kein Halt - einseitig');
  const [dano, setDano] = useState('');
  const [vorab, setVorab] = useState(false);
  const [vorabDates, setVorabDates] = useState({ from: '2026-10-21', to: '2026-10-28' });
  const [vorabDays, setVorabDays] = useState(DAYS.slice());
  const [haupt, setHaupt] = useState({ from: '2026-10-21', to: '2026-11-04' });
  const [hauptDays, setHauptDays] = useState(DAYS.slice());
  const [comment, setComment] = useState('');
  const [comments, setComments] = useState([]);
  const [showComments, setShowComments] = useState(false);
  const [msgs, setMsgs] = useState(SEED);
  const [tab, setTab] = useState('haupt');
  const [del, setDel] = useState(null);
  const [toastMsg, setToastRaw] = useState('');
  const setToast = setToastRaw;
  const [, force] = React.useReducer(x => x + 1, 0);
  const [confirm, setConfirm] = useState(null);
  const [unsaved, setUnsaved] = useState(false);
  // the shared sheet talks to this page through these globals
  rerender = force; window.toast = setToastRaw; toast = setToastRaw;
  askConfirm = (text, onYes, yes) => setConfirm({ text, onYes, yes });
  askUnsavedP = () => setUnsaved(true);
  prepS();
  /* Variant 1 · copy mode (Ignat, 2026-10-21; 2026-12-09: texts always together, intervals from
     the source): the copy icon turns the table into the target list. */
  const [copySrc, setCopySrc] = useState(null);
  const [copySel, setCopySel] = useState([]);
  const [flash, setFlash] = useState([]);
  /* Variant 2 · bulk (Ignat, 2026-12-09): checkboxes always; ticked rows → bulk bar */
  const [sel, setSel] = useState([]);
  React.useEffect(() => {
    const esc = e => { if (e.key === 'Escape' && copySrc && !PGp.open) { setCopySrc(null); setCopySel([]); } };
    window.addEventListener('keydown', esc); return () => window.removeEventListener('keydown', esc);
  }, [copySrc]);

  const count = p => msgs.filter(m => m.phase === p).length;
  const list = msgs.filter(m => m.phase === tab);
  const groups = [['AKTIV', list.filter(m => m.active)], ['PAUSIERT', list.filter(m => !m.active)]].filter(g => g[1].length);
  const bulk = false;   // Ignat, 2026-12-11: bulk edit (old variant 2) removed — copy only
  const src = !bulk && copySrc ? msgs.find(m => m.id === copySrc) : null;
  const startCopy = m => { setCopySrc(m.id); setCopySel([]); };
  const cancelCopy = () => { setCopySrc(null); setCopySel([]); };
  const picked = bulk ? sel : copySel, setPicked = bulk ? setSel : setCopySel;
  const toggleSel = id => setPicked(L => L.includes(id) ? L.filter(x => x !== id) : [...L, id]);
  const targets = src ? list.filter(m => m.id !== src.id) : bulk ? list : [];
  const typeCounts = TYPES.map(t => [t, targets.filter(m => m.type === t)]).filter(x => x[1].length);
  const flashRows = ids => { setFlash(ids); setTimeout(() => setFlash([]), 2500); };
  // the line prefix follows the target's line: "U2: …" becomes "U5: …" on a U5 announcement
  const relabel = (text, line) => (text || '').replace(/^U\d+:/, line + ':');
  const applyCopy = () => {
    if (!copySel.length) { setToast('Bitte mindestens eine Meldung auswählen.'); return; }
    const ids = copySel.slice();
    // Ignat, 2026-12-10: planned events copy the texts (DAISY + ELA) only — intervals stay per message
    setMsgs(L => L.map(x => !ids.includes(x.id) ? x : { ...x, snap: null,
      daisy: relabel(src.daisy, x.line), de: relabel(src.de, x.line), en: relabel(src.en, x.line), source: src.source }));
    flashRows(ids);
    setToast(`Texte in ${ids.length === 1 ? '1 Meldung' : ids.length + ' Meldungen'} übernommen.`);
    cancelCopy();
  };
  const openEdit = rows => { fillSheet(rows); force(); };
  const openNew = () => { const r = { id: 'new', phase: tab, active: true, type: 'Zulauf', line: 'U2', stations: '', tracks: '--',
    ...tplText('Zulauf'), daisyInterval: 'Endlostext', elaInterval: '5 min', source: 'standard', snap: null };
    fillSheet([r], true); force(); };
  // SPEICHERN in the sheet → write back into the row(s)
  afterSave = () => {
    const ids = PGp.open || [], many = ids.length > 1, single = !many;
    const txt = S.msg.de.text.trim() || S.msg.en.text.trim();
    const upd = x => ({ ...x,
      ...(txt ? { de: relabel(S.msg.de.text, x.line), en: relabel(S.msg.en.text, x.line), source: S.source } : null),
      ...(S.daisy.trim() || single ? { daisy: relabel(S.daisy.replace(/[{}]/g, ''), x.line) } : null),
      ...(S.intDaisy ? { daisyInterval: S.intDaisy } : null), ...(S.intEla ? { elaInterval: S.intEla } : null),
      ...(PGp.isNew && S.tpl ? { type: S.tpl } : null),
      snap: single ? clone(Object.fromEntries(SNAP_KEYS.map(k => [k, S[k]]))) : null });
    if (PGp.isNew) { const id = nextId++; setMsgs(L => [...L, { ...upd(PGp.rows[0]), id }]); flashRows([id]); }
    else { setMsgs(L => L.map(x => ids.includes(x.id) ? upd(x) : x)); flashRows(ids); }
    if (single && S.intAll && S.intEla) {   // "Für alle Meldungen übernehmen" (BVG, 2026-12-10): every announcement of this phase
      const ph = PGp.rows[0].phase, iv = S.intEla;
      setMsgs(L => { const all = L.filter(x => x.phase === ph); flashRows(all.map(x => x.id));
        setTimeout(() => setToast(`Gespeichert. ELA-Intervall ${iv} für alle ${all.length} Meldungen übernommen.`), 0);
        return L.map(x => x.phase === ph ? { ...x, elaInterval: iv, snap: x.snap && { ...x.snap, intEla: iv } } : x); });
    }
    S.intAll = false;
    if (many) { setSel([]); setTimeout(() => setToast(`${ids.length} Meldungen aktualisiert.`), 0); }
    S.dirty = false; PGp.open = null;
  };

  const dateField = (id, label, value, onChange, disabled) => html`<${TextField} id=${id} type="date" label=${label} value=${value}
    disabled=${disabled} InputLabelProps=${{ shrink: true }} sx=${{ width: 170 }} onChange=${e => onChange(e.target.value)} />`;

  return html`
    <${Box} sx=${{ minHeight: '100vh', bgcolor: 'background.default' }}>
      ${/* ── top bar ── */ ''}
      <${Box} id="topBar" sx=${{ position: 'sticky', top: 0, zIndex: 1100, bgcolor: '#fff', borderBottom: '1px solid #E0E0E0',
                     display: 'flex', alignItems: 'center', gap: 1.5, px: 2, py: 1 }}>
        <${IconButton} aria-label="Schließen" onClick=${() => setToast('Schließen ist im Prototyp nicht verbunden.')}><${Icon}>close<//><//>
        <${LineBadge} line="U2" size="lg" />
        <${Typography} sx=${{ fontWeight: 500 }} id="eventTitle">Ereignis - Bauarbeiten<//>
        <${Chip} size="small" id="eventStatus" label=${status}
          sx=${{ bgcolor: status === 'Aktiv' ? '#E8F5E9' : status === 'Pausiert' ? '#FFF3E0' : '#EEEEEE',
                 color: status === 'Aktiv' ? '#1B5E20' : status === 'Pausiert' ? '#8A5A00' : '#616161', fontSize: 14 }} />
        <${Box} sx=${{ flex: 1 }} />
        <${Tooltip} title="Fortsetzen"><span><${IconButton} aria-label="Fortsetzen" disabled=${status === 'Aktiv'} onClick=${() => setStatus('Aktiv')}><${Icon}>play_circle_outline<//><//></span><//>
        <${Tooltip} title="Pausieren"><span><${IconButton} aria-label="Pausieren" disabled=${status !== 'Aktiv'} onClick=${() => setStatus('Pausiert')}><${Icon}>pause_circle_outline<//><//></span><//>
        <${Tooltip} title="Stoppen"><span><${IconButton} aria-label="Stoppen" disabled=${status === 'Beendet'} onClick=${() => setStatus('Beendet')}><${Icon}>stop_circle<//><//></span><//>
        <${Button} variant="outlined" id="btnReport" onClick=${() => setToast('Bericht wird erstellt.')}>Bericht generieren<//>
        <${Button} variant="outlined" color="error" id="btnEnd" disabled=${status === 'Beendet'} onClick=${() => setStatus('Beendet')}>Beenden<//>
        ${true ? html`<${Tooltip} title="Interne Kommunikation"><${IconButton} id="btnFeed" aria-label=${'Interne Kommunikation (' + feed.length + ')'} onClick=${() => setFeedOpen(true)}>
          <${Badge} badgeContent=${feed.length} color="primary" sx=${{ '& .MuiBadge-badge': { fontSize: 14 } }}><${Icon}>chat_bubble_outline<//><//><//><//>` : null}
        <${Button} variant="contained" id="btnSaveEvent" onClick=${() => {
          if (typeFieldsMissing(typ, typeVals)) { setShowTypeErr(true); setToast('Bitte die markierten Felder ausfüllen.'); return; }
          setShowTypeErr(false); setToast('Ereignis gespeichert.'); }}>Ereignis speichern<//>
      <//>

      ${/* Ignat, 2026-10-21: content full width */ ''}
      <${Box} sx=${{ p: 3 }}>
        <${Diagram} />

        ${/* Ignat, 2026-12-10: production shows the schedule as day circles — the Zeitplan-table idea is gone */ ''}
        ${/* ── event settings ── */ ''}
        <${Paper} id="settings" sx=${{ p: 2, mb: 2 }}>
          <${Box} sx=${{ display: 'grid', gridTemplateColumns: '220px 1fr 1fr', columnGap: 3 }}>
            <${Stack} spacing=${2}>
              <${FormControl}>
                <${InputLabel} id="typ-label">Typ<//>
                <${Select} labelId="typ-label" id="typ" value=${typ} label="Typ" onChange=${e => setTyp(e.target.value)}>
                  ${TYP_OPTIONS.map(o => html`<${MenuItem} key=${o} value=${o}>${o}<//>`)}
                <//>
              <//>
              <${TextField} id="dano" label="Dano / Name" value=${dano} onChange=${e => setDano(e.target.value)} />
            <//>
            <${Box} sx=${{ borderLeft: '1px solid #E0E0E0', pl: 3 }} id="vorabBlock">
              <${FormControlLabel} control=${html`<${Checkbox} id="vorab" checked=${vorab} onChange=${e => setVorab(e.target.checked)} />`}
                label=${html`<${Typography} sx=${{ fontWeight: 500 }}>Vorabmeldung<//>`} />
              <${Stack} direction="row" spacing=${2} sx=${{ my: 1.5 }}>
                ${dateField('vorabFrom', 'Datum von', vorabDates.from, v => setVorabDates(x => ({ ...x, from: v })), !vorab)}
                ${dateField('vorabTo', 'Datum bis', vorabDates.to, v => setVorabDates(x => ({ ...x, to: v })), !vorab)}
              <//>
              <${Stack} direction="row" spacing=${2} alignItems="center">
                <${DayChips} value=${vorabDays} onChange=${setVorabDays} disabled=${!vorab} idPrefix="vd" />
                <${Button} variant="contained" disabled=${!vorab} onClick=${() => setToast('Zeiträume einstellen ist im Prototyp nicht verbunden.')}>Zeiträume einstellen<//>
              <//>
            <//>
            <${Box} sx=${{ borderLeft: '1px solid #E0E0E0', pl: 3 }} id="hauptBlock">
              <${Typography} sx=${{ fontWeight: 500, mt: 1 }}>Hauptmeldung<//>
              <${Stack} direction="row" spacing=${2} sx=${{ my: 1.5 }}>
                ${dateField('hauptFrom', 'Datum von', haupt.from, v => setHaupt(x => ({ ...x, from: v })))}
                ${dateField('hauptTo', 'Datum bis', haupt.to, v => setHaupt(x => ({ ...x, to: v })))}
              <//>
              <${Stack} direction="row" spacing=${2} alignItems="center">
                <${DayChips} value=${hauptDays} onChange=${setHauptDays} idPrefix="hd" />
                <${Button} variant="contained" onClick=${() => setToast('Zeiträume einstellen ist im Prototyp nicht verbunden.')}>Zeiträume einstellen<//>
              <//>
            <//>
          <//>
          <${Typography} sx=${{ fontWeight: 500, mt: 3, mb: 1 }}>Alternative Hauptmeldung<//>
          <${DayChips} value=${[]} onChange=${() => {}} disabled idPrefix="ad" />
        <//>
        ${TYPE_FIELDS_TITLE[typ] ? html`<${Paper} id="typeFields" sx=${{ p: 2, mb: 2 }}>
          <${Typography} sx=${{ fontWeight: 500, mb: 1.5 }}>${TYPE_FIELDS_TITLE[typ]}<//>
          <${TypeFields} typ=${typ} vals=${typeVals} setVals=${setTypeVals} showErr=${showTypeErr} />
        <//>` : null}

        ${/* ── announcements ── */ ''}
        <${Paper} id="messages" sx=${{ mb: 4 }}>
          <${Box} sx=${{ display: 'flex', alignItems: 'center', borderBottom: '1px solid #E0E0E0', pr: 2 }}>
            <${Tabs} value=${tab} onChange=${(e, v) => { cancelCopy(); setSel([]); setTab(v); }} sx=${{ flex: 1 }}>
              ${PHASES.map(([v, l]) => html`<${Tab} key=${v} value=${v} data-phase=${v} label=${count(v) ? `${l} (${count(v)})` : l} />`)}
            <//>
            <${Button} variant="outlined" id="btnNewMsg" onClick=${() => { cancelCopy(); setSel([]); openNew(); }}>Meldung erstellen<//>
          <//>
          <${TableContainer}>
            <${Table} id="msgTable">
              <${TableHead}>
                ${/* Ignat, 2026-12-11: the copy actions replace the table header (not a bar above it) */ ''}
                ${/* Ignat, 2026-12-11: copy bar and header have the same height — no jump */ ''}
                ${src ? html`<${TableRow} id="copyBar" sx=${{ bgcolor: '#E3F2FD', height: HEAD_H, '& > th, & > td': { py: 0, height: HEAD_H, boxSizing: 'border-box' } }}>
                  <${TableCell} padding="checkbox" sx=${{ borderLeft: '4px solid transparent' }}>
                    <${Checkbox} id="copyAll" checked=${targets.length > 0 && copySel.length === targets.length}
                      indeterminate=${copySel.length > 0 && copySel.length < targets.length} inputProps=${{ 'aria-label': 'Alle auswählen' }}
                      onChange=${e => setCopySel(e.target.checked ? targets.map(t => t.id) : [])} /><//>
                  <${TableCell} colSpan=${6} sx=${{ py: .75 }}>
                    <${Stack} direction="row" spacing=${1.5} alignItems="center" useFlexGap flexWrap="wrap">
                      <${Icon} sx=${{ color: '#1769AA' }}>content_copy<//>
                      <${Stack} direction="row" spacing=${1} id="copyQuick">
                        ${typeCounts.map(([t, rows]) => {
                          const all = rows.every(r => copySel.includes(r.id));
                          return html`<${Chip} key=${t} clickable label=${`Alle ${t} (${rows.length})`} data-type=${t} sx=${{ fontSize: 14 }}
                            color=${all ? 'primary' : 'default'} variant=${all ? 'filled' : 'outlined'}
                            onClick=${() => setCopySel(L => all ? L.filter(id => !rows.some(r => r.id === id)) : [...new Set([...L, ...rows.map(r => r.id)])])} />`; })}
                      <//>
                      <${Box} sx=${{ flex: 1 }} />
                      <${Button} onClick=${cancelCopy} id="copyCancel">Abbrechen<//>
                      <${Button} variant="contained" id="copyApply" onClick=${applyCopy}>Überschreiben (${copySel.length})<//>
                    <//>
                  <//>
                <//>` : bulk && sel.length ? html`
                ${/* variant 2: ticked rows replace the header with the bulk actions (MUI "enhanced table" toolbar) */ ''}
                <${TableRow} id="bulkBar" sx=${{ bgcolor: '#E3F2FD' }}>
                  <${TableCell} padding="checkbox" sx=${{ borderLeft: '4px solid transparent' }}><${Checkbox} id="selAll" checked=${sel.length === list.length}
                    indeterminate=${sel.length < list.length} inputProps=${{ 'aria-label': 'Alle auswählen' }}
                    onChange=${e => setSel(e.target.checked ? list.map(m => m.id) : [])} /><//>
                  <${TableCell} colSpan=${6} sx=${{ py: .75 }}>
                    <${Stack} direction="row" spacing=${1.5} alignItems="center" useFlexGap flexWrap="wrap">
                      <${Typography} id="bulkCount" sx=${{ fontWeight: 500, fontSize: 14, mr: 1 }}>${sel.length} ausgewählt<//>
                      ${typeCounts.map(([t, rows]) => { const all = rows.every(r => sel.includes(r.id));
                        return html`<${Chip} key=${t} clickable label=${`Alle ${t} (${rows.length})`} data-type=${t} sx=${{ fontSize: 14 }}
                          color=${all ? 'primary' : 'default'} variant=${all ? 'filled' : 'outlined'}
                          onClick=${() => setSel(L => all ? L.filter(id => !rows.some(r => r.id === id)) : [...new Set([...L, ...rows.map(r => r.id)])])} />`; })}
                      <${Box} sx=${{ flex: 1 }} />
                      <${Button} variant="outlined" id="bulkEdit" startIcon=${html`<${Icon} sx=${{ fontSize: 18 }}>edit<//>`}
                        onClick=${() => openEdit(msgs.filter(m => sel.includes(m.id)))}>Meldungen bearbeiten<//>
                      <${Tooltip} title="Auswahl aufheben"><${IconButton} id="bulkClear" aria-label="Auswahl aufheben" onClick=${() => setSel([])}><${Icon}>close<//><//><//>
                    <//>
                  <//>
                <//>` : html`<${TableRow} id="headRow" sx=${{ height: HEAD_H, '& > th': { py: 0, height: HEAD_H, boxSizing: 'border-box' } }}>
                  ${bulk ? html`<${TableCell} padding="checkbox" sx=${{ borderLeft: '4px solid transparent' }}><${Checkbox} id="selAll" checked=${false} disabled=${!list.length}
                    inputProps=${{ 'aria-label': 'Alle auswählen' }} onChange=${e => setSel(e.target.checked ? list.map(m => m.id) : [])} /><//>`
                  : src ? html`<${TableCell} padding="checkbox" sx=${{ borderLeft: '4px solid transparent' }}>
                    <${Checkbox} id="copyAll" checked=${targets.length > 0 && copySel.length === targets.length}
                      indeterminate=${copySel.length > 0 && copySel.length < targets.length} inputProps=${{ 'aria-label': 'Alle auswählen' }}
                      onChange=${e => setCopySel(e.target.checked ? targets.map(t => t.id) : [])} /><//>` : null}
                  ${['Mitteilungen', 'Linie', 'Stationen', 'Gleise', 'Text'].map(h => html`<${TableCell} key=${h} sx=${{ fontWeight: 500 }}>${h}<//>`)}
                  <${TableCell} />
                <//>`}
              <//>
              ${groups.length ? groups.map(([g, rows]) => html`<${TableBody} key=${g} className="msg-group" data-group=${g}>
                <${TableRow}><${TableCell} colSpan=${src || bulk ? 7 : 6} sx=${{ fontWeight: 500, py: 1, pl: 3, bgcolor: '#FAFAFA' }}>${g}<//><//>
                ${rows.map(m => {
                  const isSrc = src && m.id === src.id, on = picked.includes(m.id), pick = (src && !isSrc) || bulk;
                  const pre = m.source !== 'standard' ? SRC_LABEL[m.source] + ': ' : '';
                  return html`<${TableRow} key=${m.id} className=${'msg-row' + (isSrc ? ' copy-src' : '') + (flash.includes(m.id) ? ' flash' : '')}
                    data-id=${m.id} data-type=${m.type} data-src=${m.source} hover=${!src} selected=${on}
                    onClick=${src && !isSrc ? () => toggleSel(m.id) : undefined}
                    sx=${{ opacity: m.active || src ? 1 : .6, cursor: src && !isSrc ? 'pointer' : 'default',
                           bgcolor: isSrc ? '#FFF8E1' : flash.includes(m.id) ? '#E8F5E9' : undefined, transition: 'background-color .6s' }}>
                  ${/* Ignat, 2026-12-10: the checkbox sits after the coloured type line */ ''}
                  ${src || bulk ? html`<${TableCell} padding="checkbox" sx=${{ borderLeft: '4px solid', borderLeftColor: TYPE_COLOR[m.type] || '#9E9E9E' }}>
                    ${isSrc ? html`<${Chip} size="small" label="Quelle" color="warning" sx=${{ fontSize: 14, ml: .5 }} />`
                      : html`<${Checkbox} className="row-check" checked=${on} inputProps=${{ 'aria-label': 'Auswählen: ' + m.type + ' ' + m.stations }}
                          onClick=${e => e.stopPropagation()} onChange=${() => toggleSel(m.id)} />`}<//>` : null}
                  <${TableCell} sx=${{ ...(src || bulk ? null : { borderLeft: '4px solid', borderLeftColor: TYPE_COLOR[m.type] || '#9E9E9E' }), width: 120 }}>${m.type}<//>
                  <${TableCell} sx=${{ width: 70 }}><${LineBadge} line=${m.line} /><//>
                  <${TableCell} sx=${{ width: 140, whiteSpace: 'pre-line' }}>${m.stations.replace(/; /g, ';\n')}<//>
                  <${TableCell} sx=${{ width: 80 }}>${m.tracks}<//>
                  <${TableCell} className="msg-text">
                    ${/* the interval sits in the label so copy and bulk changes are visible (proposed) */ ''}
                    ${/* Ignat, 2026-12-11: no intervals in the preview */ ''}
                    ${[['DAISY', m.daisy], ['ELA (DEU)', m.de && pre + m.de], ['ELA (ENG)', m.en && pre + m.en]].map(([k, v]) =>
                      html`<div key=${k}><b>${k}</b>: ${v || 'Kein Text'}</div>`)}
                  <//>
                  <${TableCell} align="right" sx=${{ whiteSpace: 'nowrap', width: bulk ? 130 : 170 }}>
                    ${src ? null : html`<${React.Fragment}>
                    ${bulk ? null : html`<${Tooltip} title=${m.daisy || m.de || m.en ? 'Text kopieren nach …' : 'Kein Text zum Kopieren'}>
                      <span><${IconButton} className="act-copy" aria-label=${'Kopieren: ' + m.type + ' ' + m.stations} onClick=${() => startCopy(m)}
                        disabled=${list.length < 2 || !(m.daisy || m.de || m.en)}><${Icon}>content_copy<//><//></span>
                    <//>`}
                    <${Tooltip} title=${m.active ? 'Pausieren' : 'Fortsetzen'}>
                      <${IconButton} aria-label=${(m.active ? 'Pausieren' : 'Fortsetzen') + ': ' + m.type + ' ' + m.stations}
                        onClick=${() => setMsgs(L => L.map(x => x.id === m.id ? { ...x, active: !x.active } : x))}>
                        <${Icon}>${m.active ? 'pause_circle_outline' : 'play_circle_outline'}<//><//>
                    <//>
                    <${Tooltip} title="Bearbeiten">
                      <${IconButton} className="act-edit" aria-label=${'Bearbeiten: ' + m.type + ' ' + m.stations} onClick=${() => openEdit([m])}><${Icon}>edit<//><//>
                    <//>
                    <${Tooltip} title="Löschen">
                      <${IconButton} aria-label=${'Löschen: ' + m.type + ' ' + m.stations} onClick=${() => setDel(m)}><${Icon}>delete<//><//>
                    <//>
                    <//>`}
                  <//>
                <//>`; })}
              <//>`) : html`<${TableBody}><${TableRow}><${TableCell} colSpan=${src || bulk ? 7 : 6} sx=${{ color: 'text.secondary', py: 3, textAlign: 'center' }}
                  id="noMsgs">Keine Meldungen<//><//><//>`}
            <//>
          <//>
        <//>
      <//>

      <${ScheduleSheet} sheet=${schedEdit} phases=${phases} onClose=${() => setSchedEdit(null)}
        onSave=${d => { setPhases(d); setSchedEdit(null); setToast('Zeitplan übernommen.'); }} />
      <${CommentsSheet} open=${feedOpen} onClose=${() => setFeedOpen(false)} comments=${feed}
        onAdd=${t => setFeed(f => [{ who: ME, at: new Date().toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }) + ' '
          + new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }), text: t }, ...f])} />
      ${/* the ELA side sheet, shared with the unplanned-event prototype */ ''}
      <${Sheet} />
      <${Dialog} open=${!!confirm} onClose=${() => setConfirm(null)}>
        <${DialogContent}><${DialogContentText}>${confirm ? confirm.text : ''}<//><//>
        <${DialogActions}>
          <${Button} onClick=${() => setConfirm(null)}>Abbrechen<//>
          <${Button} variant="contained" id="regenYes" onClick=${() => { const f = confirm.onYes; setConfirm(null); f(); }}>${confirm && confirm.yes ? confirm.yes : 'ELA generieren'}<//>
        <//>
      <//>
      <${Dialog} open=${unsaved} onClose=${() => setUnsaved(false)} id="unsavedDialog" PaperProps=${{ sx: { width: 480 } }}>
        <${DialogTitle} sx=${{ fontSize: 20 }}>Ungespeicherte Änderungen<//>
        <${DialogContent}><${DialogContentText} sx=${{ fontSize: 14 }}>Sie haben den ELA-Text geändert. Wenn Sie jetzt schließen, gehen die Änderungen verloren.<//><//>
        <${DialogActions}>
          <${Button} id="unsKeep" onClick=${() => setUnsaved(false)}>Weiter bearbeiten<//>
          <${Button} id="unsDiscard" color="error" onClick=${() => { setUnsaved(false); closeSheetP(); }}>Verwerfen<//>
          <${Button} id="unsSave" variant="contained" onClick=${() => { setUnsaved(false); save(); }}>Speichern<//>
        <//>
      <//>

      <${Dialog} open=${!!del} onClose=${() => setDel(null)} id="delDialog">
        <${DialogTitle}>Meldung löschen?<//>
        <${DialogContent}><${DialogContentText}>${del ? `${del.type} · ${del.line} · ${del.stations}` : ''}<//><//>
        <${DialogActions}>
          <${Button} onClick=${() => setDel(null)}>Abbrechen<//>
          <${Button} color="error" variant="contained" id="delConfirm"
            onClick=${() => { setMsgs(L => L.filter(x => x.id !== del.id)); setDel(null); setToast('Meldung gelöscht.'); }}>Löschen<//>
        <//>
      <//>

      <${Dialog} open=${showComments} onClose=${() => setShowComments(false)} fullWidth maxWidth="sm" id="commentsDialog">
        <${DialogTitle}>Interne Kommunikation<//>
        <${DialogContent}>
          ${comments.length ? comments.map((c, i) => html`<${Typography} key=${i} sx=${{ py: 1, borderBottom: '1px solid #EEE' }}>${c}<//>`)
            : html`<${Typography} color="text.secondary">Keine Einträge<//>`}
        <//>
        <${DialogActions}><${Button} onClick=${() => setShowComments(false)}>Schließen<//><//>
      <//>

      <${Snackbar} open=${!!toastMsg} autoHideDuration=${2400} message=${toastMsg}
        onClose=${(e, why) => { if (why !== 'clickaway') setToast(''); }} anchorOrigin=${{ vertical: 'bottom', horizontal: 'center' }} />
    <//>`;
}

ReactDOM.createRoot(document.getElementById('root')).render(
  html`<${ThemeProvider} theme=${theme}><${CssBaseline} /><${App} /><//>`);
})();
