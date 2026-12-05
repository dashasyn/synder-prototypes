/* ════════════════════════════════════════════════════════════════════
   PIMS · Ereignis page behind the ELA side sheet.

   Ignat, 2026-12-05: "We need line view and the list of messages below,
   side sheet over it." Recreated from his three production screenshots:
   header (✕ · U2 · Ereignis · status chip · BEENDEN · EREIGNIS SPEICHERN),
   line rail, U2 line, event fields, Interne Kommunikation, the message card
   (AKTIV · ERSTELLT · BEENDET, ERSTMELDUNG / HAUPTMELDUNG ERSTELLEN,
   MELDUNGEN AUSGEBEN, grouped table STATIONEN / FAHRZEUG), HAFAS, the red
   alert bar. The pencil on a row opens the existing sheet (app.js) for that
   message; SPEICHERN writes the result back into the row.

   Loaded after data.js and app.js; it reuses their html, Icon, S, t, TEXTS.
   Message rows, stations and times are SAMPLE data. The event matches the
   sheet's sample texts (U2, Stadtmitte, Notarzteinsatz).
   ════════════════════════════════════════════════════════════════════ */
const { Chip, Tabs, Tab, Table, TableBody, TableCell, TableHead, TableRow, Paper, Tooltip, DialogTitle } = MaterialUI;

const L2 = (de, en) => S.ui === 'de' ? de : en;
const LINE_COLOR = { U1: '#7DAD4C', U2: '#DA421E', U3: '#16683D', U4: '#F0D722', U5: '#7E5330',
                     U6: '#8C6DAB', U7: '#528DBA', U8: '#224F86', U9: '#F3791D', S: '#008D4F' };
const LineBadge = ({ line, big, dim }) => line === 'S'
  ? html`<${Box} component="span" sx=${{ display: 'inline-flex', width: 18, height: 18, borderRadius: '50%', bgcolor: LINE_COLOR.S,
      color: '#fff', fontWeight: 700, fontSize: 14, alignItems: 'center', justifyContent: 'center' }}>S<//>`
  : html`<${Box} component="span" className="line-badge" sx=${{ display: 'inline-block', bgcolor: dim ? '#E0E0E0' : LINE_COLOR[line],
      color: dim ? '#fff' : line === 'U4' ? '#000' : '#fff', fontWeight: 700, borderRadius: '3px', px: .5, minWidth: big ? 40 : 30,
      textAlign: 'center', fontSize: big ? 22 : 14, lineHeight: big ? '32px' : '20px' }}>${line}<//>`;

/* ── U2, station codes and transfers as in the production screenshot ── */
const U2 = [
  ['Rl', [], 2], ['Sd', ['S'], 3], ['Nd', [], 2], ['Th', [], 2], ['Kd', ['S'], 2], ['So', [], 2], ['Bmo', ['U7'], 2],
  ['Obi', [], 2], ['RP', [], 2], ['Zo', ['U9', 'S'], 2], ['Wt', ['U1', 'U3'], 2], ['No', ['U1', 'U3', 'U4'], 2], ['Bs', [], 2],
  ['Gu', ['U1', 'U3'], 2], ['MB', [], 2], ['Pd', ['S'], 2], ['MH', [], 2], ['Mi', ['U6'], 2], ['Hv', [], 2], ['Sp', [], 2],
  ['Mk', [], 2], ['Ko', [], 2], ['A', ['U5', 'U8', 'S'], 2], ['Lu', [], 2], ['Sz', [], 2], ['EB', [], 2], ['Sh', ['S'], 2],
  ['VIN', [], 2], ['PA', ['S'], 2],
];
const EVENT_ST = ['Mi'];   // Station von = Station bis = Mi (Stadtmitte)

function LineView() {
  return html`<${Box} id="lineView" sx=${{ px: 2, pt: 1.5, pb: 2, flex: 1, minWidth: 0 }}>
    <${Stack} direction="row" spacing=${3} sx=${{ fontSize: 14, mb: 1 }}>
      <span><b>Station von:</b> Mi</span><span><b>Station bis:</b> Mi</span><span><b>Richtung:</b> Alle</span>
    <//>
    <${Stack} direction="row" spacing=${1.5} alignItems="center" justifyContent="center" sx=${{ mb: 2 }}>
      <${LineBadge} line="U2" big /><${Typography} sx=${{ fontSize: 22 }} id="lineTitle">U Ruhleben - S+U Pankow<//>
    <//>
    <${Box} id="lineDiagram" sx=${{ display: 'grid', gridTemplateColumns: `repeat(${U2.length}, 1fr)` }}>
      ${U2.map(([c]) => html`<${Box} key=${c} sx=${{ bgcolor: LINE_COLOR.U2, color: '#fff', fontWeight: 700, fontSize: 14,
          textAlign: 'center', height: 28, lineHeight: '28px' }}>${c}<//>`)}
      ${U2.map(([c, xfer, n]) => {
        const ev = EVENT_ST.includes(c);
        return html`<${Box} key=${c} className=${'st-col' + (ev ? ' ev' : '')} data-st=${c}
          sx=${{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: .75, pt: 1.5, pb: 1, borderTop: '1px solid #8A94A6' }}>
          ${Array.from({ length: n }, (_, i) => html`<${Box} key=${i} className="track"
            sx=${{ width: 22, height: 22, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, borderRadius: '2px',
                   ...(ev ? { bgcolor: '#3E7C80', border: '2px solid #1F4F52', color: '#fff', fontWeight: 700 }
                          : { bgcolor: '#E0E0E0', border: '1px solid #616161', color: '#000' }) }}>${i + 1}<//>`)}
          <${Stack} spacing=${.5} alignItems="center">${xfer.map(l => html`<${LineBadge} key=${l} line=${l} />`)}<//>
        <//>`; })}
    <//>
  <//>`;
}

function LineRail() {
  return html`<${Box} id="lineRail" sx=${{ width: 56, borderRight: '1px solid #E0E0E0', py: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}>
    ${['U1', 'U2', 'U3', 'U4', 'U5', 'U6', 'U7', 'U8', 'U9'].map(l => html`<${Box} key=${l} sx=${{ p: .5, borderRadius: 1, bgcolor: l === 'U2' ? '#E3E8EF' : 'transparent' }}>
      <${LineBadge} line=${l} big dim=${['U5', 'U6', 'U7', 'U8'].includes(l)} /><//>`)}
  <//>`;
}

/* ── the messages ────────────────────────────────────────────────── */
const plainDaisy = typ => (typ === 'erst'
  ? '{U2}: Kein Halt {Stadtmitte} aufgrund {Störung}. Weitere Informationen folgen in Kürze. ***'
  : '{U2}: Kein Halt {Stadtmitte} aufgrund {Notarzteinsatz}. Bitte {Buslinie M41} nutzen. ***').replace(/[{}]/g, '');
// [group, Mitteilungen, line, Stationen, Gleise] — SAMPLE, the screenshot's pattern on the Mi event
const ROW_SET = [
  ['st', 'Ortspunkt', 'U2', 'Mi', '--'],
  ['st', 'Zulauf', 'U2', 'Pd - MH', '--'],
  ['st', 'Zulauf', 'U2', 'Sp - Hv', '--'],
  ['st', 'Zulauf', 'U2', 'Gu - Pd', '--'],
  ['st', 'Zulauf', 'U2', 'Ko - Mk', '--'],
  ['st', 'Zulauf', 'U6', 'Fr - Mi;\nKt - Mi', '--'],
  ['st', 'Zulauf', 'U1', 'Gu - Mb', '--'],
  ['st', 'Zulauf', 'U5', 'A - Ro', '--'],
  ['fz', 'Fahrzeug', 'U2', 'Rl - PA', '1'],
  ['fz', 'Fahrzeug', 'U2', 'PA - Rl', '2'],
];
let rowSeq = 0;
const makeRows = (typ, where) => ROW_SET.map(([group, kind, line, st, tracks]) => ({
  id: 'r' + (++rowSeq), group, kind, line, st, tracks, typ, where, paused: false,
  src: 'standard', daisy: plainDaisy(typ), de: TEXTS[typ].standard.de, en: TEXTS[typ].standard.en, snap: null,
}));
/* Demo starting points (presenter). 'created' = screenshot 3, the default. */
function seed(kind) {
  rowSeq = 0;
  const P = { demo: kind, status: 'created', tab: 'erstellt', rows: [], erstDone: true, open: null, flash: null };
  if (kind === 'new')     { P.erstDone = false; P.tab = 'aktiv'; }
  if (kind === 'created') { P.rows = makeRows('haupt', 'erstellt'); }
  if (kind === 'active')  { P.status = 'active'; P.tab = 'aktiv'; P.rows = makeRows('haupt', 'aktiv');
                            // one message already rewritten with the empathetic generator — SAMPLE
                            const r = P.rows[0]; r.src = 'empathetic'; r.de = TEXTS.haupt.empathetic[0].de; r.en = TEXTS.haupt.empathetic[0].en;
                            P.rows[4].paused = true; }
  if (kind === 'ended')   { P.status = 'ended'; P.tab = 'beendet'; P.rows = makeRows('haupt', 'beendet'); }
  return P;
}
const PG = seed(['new', 'created', 'active', 'ended'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'created');
/* #edit = the old direct link: a fresh Erstmeldung set, the sheet open on its first message */
if (location.hash === '#edit') { Object.assign(PG, seed('new')); PG.rows = makeRows('erst', 'erstellt'); PG.erstDone = true; PG.tab = 'erstellt'; PG.demo = null; }
window.PG = PG;
let pageDialog = () => {};

const KIND_EN = { Ortspunkt: 'Location', Zulauf: 'Approaching', Fahrzeug: 'Vehicle' };
const SRC_EN = { standard: 'Standard', empathetic: 'Empathetic', library: 'Library', record: 'Record' };
const SRC_DE = { standard: 'Standard', empathetic: 'Empathisch', library: 'Bibliothek', record: 'Aufnahme' };

/* ── open / save / close the sheet for one row ───────────────────── */
function openRow(id) {
  const r = PG.rows.find(x => x.id === id); if (!r) return;
  stopPlay();
  if (r.snap) Object.assign(S, JSON.parse(JSON.stringify(r.snap)));
  else {
    S.typ = r.typ; S.source = 'standard'; S.variant = -1; S.zusatz = ''; S.daisyCustom = false;
    S.libId = ''; S.recId = ''; S.srcName = ''; S.pairOff = false; S.zusatzTranslated = true; S.enOutdated = false; S.emptyErr = null;
    S.msg = { de: { text: '', state: 'none', variant: null }, en: { text: '', state: 'none', variant: null } };
    S.audio = { state: 'none', forKey: null, dur: 0, listened: false, at: null, pct: 0 };
    loadStandard();
    if (r.src === 'empathetic') {   // seeded empathetic row
      S.source = 'empathetic'; S.variant = 0;
      ['de', 'en'].forEach(l => { S.msg[l].text = r[l]; S.msg[l].state = 'generated'; S.msg[l].variant = 1; });
    }
  }
  S.dirty = false; PG.open = id; rerender();
}
function closeSheet() { stopPlay(); S.dirty = false; PG.open = null; rerender(); }
/* Ignat, 2026-12-05: ELA text changed by hand and not saved → ask before the sheet closes
   (ABBRECHEN, click on the backdrop, Esc). Copy is proposed. */
let askUnsaved = () => {};
function requestClose() { if (S.dirty && !S.saving) askUnsaved(); else closeSheet(); }
function UnsavedDialog() {
  const [open, setOpen] = useState(false);
  askUnsaved = () => setOpen(true);
  return html`<${Dialog} open=${open} onClose=${() => setOpen(false)} id="unsavedDialog" PaperProps=${{ sx: { width: 480 } }}>
    <${DialogTitle} sx=${{ fontSize: 20 }}>${L2('Ungespeicherte Änderungen', 'Unsaved changes')}<//>
    <${DialogContent}><${DialogContentText} sx=${{ fontSize: 14 }}>
      ${L2('Sie haben den ELA-Text geändert. Wenn Sie jetzt schließen, gehen die Änderungen verloren.',
           'You changed the ELA text. If you close now, your changes are lost.')}<//><//>
    <${DialogActions}>
      <${Button} id="unsKeep" onClick=${() => setOpen(false)}>${L2('Weiter bearbeiten', 'Keep editing')}<//>
      <${Button} id="unsDiscard" color="error" onClick=${() => { setOpen(false); closeSheet(); }}>${L2('Verwerfen', 'Discard')}<//>
      <${Button} id="unsSave" variant="contained" onClick=${() => { setOpen(false); save(); }}>${t('save')}<//>
    <//>
  <//>`;
}
const SNAP_KEYS = ['typ', 'source', 'zusatz', 'emotion', 'voice', 'daisy', 'daisyCustom', 'variant', 'libId', 'recId', 'srcName',
  'pairOff', 'zusatzTranslated', 'msg', 'enOutdated', 'audio', 'von', 'bis', 'intDaisy', 'intEla'];
afterSave = () => {
  const r = PG.rows.find(x => x.id === PG.open); if (!r) return;
  r.src = S.source; r.de = S.msg.de.text; r.en = S.msg.en.text; r.daisy = S.daisy.replace(/[{}]/g, '');
  r.snap = JSON.parse(JSON.stringify(Object.fromEntries(SNAP_KEYS.map(k => [k, S[k]]))));
  S.dirty = false; PG.open = null; PG.flash = r.id; setTimeout(() => { PG.flash = null; rerender(); }, 2400);
};

/* ── page actions ────────────────────────────────────────────────── */
function createMsgs(typ) {
  if (typ === 'erst' && PG.erstDone) return;
  PG.rows = PG.rows.filter(r => r.where !== 'erstellt').concat(makeRows(typ, 'erstellt'));
  if (typ === 'erst') PG.erstDone = true;
  PG.tab = 'erstellt';
  toast(L2(`${typ === 'erst' ? 'Erstmeldungen' : 'Hauptmeldungen'} erstellt (${ROW_SET.length}). Mit dem Stift bearbeiten, dann ausgeben.`,
           `${typ === 'erst' ? 'First announcements' : 'Main announcements'} created (${ROW_SET.length}). Edit with the pencil, then issue.`));
  rerender();
}
function issueMsgs() {
  const n = PG.rows.filter(r => r.where === 'erstellt').length; if (!n) return;
  PG.rows = PG.rows.filter(r => r.where !== 'aktiv');   // the new set replaces what was live
  PG.rows.forEach(r => { if (r.where === 'erstellt') r.where = 'aktiv'; });
  PG.status = 'active'; PG.tab = 'aktiv';
  toast(L2(`${n} Meldungen ausgegeben.`, `${n} messages issued.`)); rerender();
}
function endEvent() {
  pageDialog({ title: L2('Ereignis beenden?', 'End event?'),
    text: L2('Alle aktiven Meldungen werden gestoppt und unter „Beendet“ abgelegt.', 'All active messages stop and move to “Ended”.'),
    yes: L2('Beenden', 'End'), onYes: () => {
      PG.rows = PG.rows.filter(r => r.where !== 'erstellt');
      PG.rows.forEach(r => { r.where = 'beendet'; r.paused = false; });
      PG.status = 'ended'; PG.tab = 'beendet'; toast(L2('Ereignis beendet.', 'Event ended.')); rerender(); } });
}
function delRow(id) {
  const r = PG.rows.find(x => x.id === id);
  pageDialog({ title: L2('Meldung löschen?', 'Delete message?'),
    text: `${L2(r.kind, KIND_EN[r.kind])} · ${r.line} · ${r.st.replace('\n', ' ')}`,
    yes: L2('Löschen', 'Delete'), danger: true, onYes: () => {
      PG.rows = PG.rows.filter(x => x.id !== id); toast(L2('Meldung gelöscht.', 'Message deleted.')); rerender(); } });
}
function pauseRow(id) {
  const r = PG.rows.find(x => x.id === id); r.paused = !r.paused;
  toast(r.paused ? L2('Meldung pausiert.', 'Message paused.') : L2('Meldung fortgesetzt.', 'Message resumed.')); rerender();
}

/* ── the message card ────────────────────────────────────────────── */
function MsgRow({ r }) {
  const ro = r.where === 'beendet';
  // Ignat, 2026-12-05: no chip — the source is written into the line, as for the other types: "ELA (DEU): Empathisch: Liebe Fahrgäste …"
  const src = r.src === 'standard' ? '' : L2(SRC_DE[r.src], SRC_EN[r.src]) + ': ';
  const lines = [['DAISY', r.daisy], ['ELA (DEU)', src + r.de], ['ELA (ENG)', src + r.en]];
  return html`<${TableRow} className=${'msg-row' + (r.paused ? ' paused' : '')} data-id=${r.id} data-src=${r.src} data-where=${r.where}
    sx=${{ '& td': { verticalAlign: 'middle', fontSize: 14, py: 1.5 }, transition: 'background-color .6s',
           ...(PG.flash === r.id ? { bgcolor: '#E3F2FD' } : null) }}>
    <${TableCell} sx=${{ borderLeft: '4px solid', borderLeftColor: r.kind === 'Ortspunkt' ? '#8BC34A' : r.kind === 'Zulauf' ? '#1A3DD9' : '#9E9E9E', whiteSpace: 'nowrap' }}>
      ${L2(r.kind, KIND_EN[r.kind])}
      ${r.paused ? html`<${Box} className="paused-label" sx=${{ color: 'text.secondary' }}>${L2('Pausiert', 'Paused')}<//>` : null}<//>
    <${TableCell} sx=${{ whiteSpace: 'nowrap' }}>${t(r.typ)}<//>
    <${TableCell}><${LineBadge} line=${r.line} /><//>
    <${TableCell} sx=${{ whiteSpace: 'pre-line' }}>${r.st}<//>
    <${TableCell}>${r.tracks}<//>
    <${TableCell} sx=${{ opacity: r.paused ? .5 : 1 }}>
      ${lines.map(([k, v]) => html`<${Box} key=${k}><b>${k}</b>: ${v}<//>`)}
    <//>
    <${TableCell} align="right" sx=${{ whiteSpace: 'nowrap', width: 140 }}>
      ${ro ? null : html`
        <${Tooltip} title=${r.paused ? L2('Fortsetzen', 'Resume') : L2('Pausieren', 'Pause')}>
          <${IconButton} className="act-pause" aria-label=${r.paused ? L2('Fortsetzen', 'Resume') : L2('Pausieren', 'Pause')} onClick=${() => pauseRow(r.id)}>
            <${Icon} sx=${{ fontSize: 22 }}>${r.paused ? 'play_circle_outline' : 'pause_circle_outline'}<//><//><//>
        <${Tooltip} title=${L2('Bearbeiten', 'Edit')}>
          <${IconButton} className="act-edit" aria-label=${L2('Bearbeiten', 'Edit')} onClick=${() => openRow(r.id)}><${Icon} sx=${{ fontSize: 22 }}>edit<//><//><//>
        <${Tooltip} title=${L2('Löschen', 'Delete')}>
          <${IconButton} className="act-del" aria-label=${L2('Löschen', 'Delete')} onClick=${() => delRow(r.id)}><${Icon} sx=${{ fontSize: 22 }}>delete_outline<//><//><//>`}
    <//>
  <//>`;
}

function MessageCard() {
  const by = w => PG.rows.filter(r => r.where === w);
  const rows = by(PG.tab), cnt = { aktiv: by('aktiv').length, erstellt: by('erstellt').length, beendet: by('beendet').length };
  const ended = PG.status === 'ended';
  const tabLabel = (k, de, en) => (L2(de, en)) + (cnt[k] ? ` (${cnt[k]})` : '');
  const empty = { aktiv: L2('Es gibt keine aktiven Meldungen', 'There are no active messages'),
                  erstellt: L2('Es gibt keine erstellten Meldungen', 'There are no created messages'),
                  beendet: L2('Es gibt keine beendeten Meldungen', 'There are no ended messages') }[PG.tab];
  const head = [L2('Mitteilungen', 'Messages'), L2('Typ', 'Type'), L2('Linie', 'Line'), L2('Stationen', 'Stations'), L2('Gleise', 'Tracks'), 'Text', ''];
  const group = (g, label) => { const rs = rows.filter(r => r.group === g); return rs.length ? html`
    <${TableRow} key=${'g' + g} className="grp"><${TableCell} colSpan=${7} sx=${{ bgcolor: '#F5F5F5', fontWeight: 500, color: 'text.secondary', py: .75, fontSize: 14, textTransform: 'uppercase' }}>${label}<//><//>
    ${rs.map(r => html`<${MsgRow} key=${r.id} r=${r} />`)}` : null; };
  return html`<${Paper} id="msgCard" variant="outlined" sx=${{ mt: 2 }}>
    <${Box} sx=${{ display: 'flex', alignItems: 'center', borderBottom: '1px solid #E0E0E0', pr: 2 }}>
      <${Tabs} value=${PG.tab} onChange=${(e, v) => { PG.tab = v; rerender(); }} id="msgTabs">
        <${Tab} value="aktiv" id="tabAktiv" label=${tabLabel('aktiv', 'Aktiv', 'Active')} />
        <${Tab} value="erstellt" id="tabErstellt" label=${tabLabel('erstellt', 'Erstellt', 'Created')} />
        <${Tab} value="beendet" id="tabBeendet" label=${tabLabel('beendet', 'Beendet', 'Ended')} />
      <//>
      <${Box} sx=${{ flex: 1 }} />
      <${IconButton} aria-label=${L2('Hilfe', 'Help')} sx=${{ mr: 2 }}><${Icon} sx=${{ fontSize: 22 }}>help_outline<//><//>
      <${Stack} direction="row" spacing=${1.5}>
        <${Button} variant="outlined" id="btnErst" disabled=${PG.erstDone || ended} onClick=${() => createMsgs('erst')}>${L2('Erstmeldung erstellen', 'Create first announcement')}<//>
        <${Button} variant="outlined" id="btnHaupt" disabled=${ended} onClick=${() => createMsgs('haupt')}>${L2('Hauptmeldung erstellen', 'Create main announcement')}<//>
        <${Button} variant="contained" id="btnIssue" disabled=${!cnt.erstellt || ended} onClick=${issueMsgs}>${L2('Meldungen ausgeben', 'Issue messages')}<//>
      <//>
    <//>
    <${Table} id="msgTable" size="small">
      <${TableHead}><${TableRow}>${head.map((h, i) => html`<${TableCell} key=${i} sx=${{ fontWeight: 500, fontSize: 14, py: 1.5 }}>${h}<//>`)}<//><//>
      <${TableBody}>
        ${rows.length ? html`${group('st', L2('Stationen', 'Stations'))}${group('fz', L2('Fahrzeug', 'Vehicle'))}`
          : html`<${TableRow}><${TableCell} id="msgEmpty" colSpan=${7} align="center" sx=${{ py: 5, fontSize: 14 }}>${empty}<//><//>`}
      <//>
    <//>
  <//>`;
}

/* ── the event page ──────────────────────────────────────────────── */
const STATUS = { created: ['Erstellt', 'Created', '#E9D7F5', '#7B3FA0'], active: ['Aktiv', 'Active', '#CDE6CB', '#2E6930'], ended: ['Beendet', 'Ended', '#E0E0E0', '#424242'] };
function Field({ label, value, w, disabled, icon, select }) {
  return html`<${TextField} label=${label} value=${value} disabled=${disabled} sx=${{ width: w }}
    InputProps=${{ readOnly: true, endAdornment: icon ? html`<${InputAdornment} position="end"><${Icon} sx=${{ fontSize: 20, color: '#757575' }}>${icon}<//><//>` : null }}
    inputProps=${{ style: { fontSize: 14 } }} />`;
}
function EventPage() {
  const [sde, sen, bg, fg] = STATUS[PG.status];
  const ended = PG.status === 'ended';
  return html`<${Box} id="eventPage" sx=${{ minHeight: '100vh', pb: '96px', bgcolor: '#F4F5F7' }}>
    <${Box} id="evHeader" sx=${{ position: 'sticky', top: 0, zIndex: 5, display: 'flex', alignItems: 'center', gap: 1.5, height: 52, px: 2, bgcolor: '#fff', borderBottom: '1px solid #E0E0E0' }}>
      <${IconButton} aria-label=${L2('Schließen', 'Close')}><${Icon} sx=${{ fontSize: 22 }}>close<//><//>
      <${LineBadge} line="U2" big />
      <${Typography} sx=${{ fontSize: 16 }}>${L2('Ereignis', 'Event')}<//>
      <${Chip} id="evStatus" label=${L2(sde, sen)} size="small" sx=${{ bgcolor: bg, color: fg, fontSize: 14 }} />
      <${Box} sx=${{ flex: 1 }} />
      <${Button} variant="outlined" color="error" id="btnEnd" disabled=${ended} onClick=${endEvent}>${L2('Beenden', 'End')}<//>
      <${Button} variant="contained" onClick=${() => toast(L2('Ereignis gespeichert.', 'Event saved.'))}>${L2('Ereignis speichern', 'Save event')}<//>
    <//>
    <${Box} sx=${{ p: 2, maxWidth: 1600, mx: 'auto' }}>
      <${Paper} variant="outlined">
        <${Box} sx=${{ display: 'flex' }}><${LineRail} /><${LineView} /><//>
        <${Stack} direction="row" spacing=${2} sx=${{ p: 2, borderTop: '1px solid #E0E0E0', flexWrap: 'wrap' }} useFlexGap id="evFields">
          <${Field} label=${L2('Zuständigkeit', 'Responsibility')} value="TN 1" w=${150} icon="arrow_drop_down" />
          <${Field} label=${L2('Verantwortlich', 'Responsible')} value="Fahrgastinformation" w=${170} icon="arrow_drop_down" />
          <${Field} label=${L2('Grund', 'Reason')} value=${L2('Notarzteinsatz', 'Emergency medical services')} w=${170} icon="arrow_drop_down" />
          <${Field} label=${L2('Typ', 'Type')} value=${L2('Kein Halt - beidseitig', 'No stop - both sides')} w=${190} icon="arrow_drop_down" />
          <${Field} label=${L2('Datum von', 'Date from')} value="05.12.2026" w=${130} disabled icon="event" />
          <${Field} label=${L2('Zeit von', 'Time from')} value="21:40" w=${110} icon="schedule" />
          <${Field} label=${L2('Datum bis', 'Date to')} value="05.12.2026" w=${130} disabled icon="event" />
          <${Field} label=${L2('Zeit bis', 'Time to')} value="23:30" w=${110} disabled icon="schedule" />
        <//>
      <//>
      <${Paper} variant="outlined" sx=${{ mt: 2, p: 2 }}>
        <${TextField} fullWidth label=${L2('Interne Kommunikation', 'Internal communication')} />
        <${Stack} direction="row" spacing=${1.5} sx=${{ mt: 2 }}>
          <${Button} variant="outlined">${L2('Hinzufügen', 'Add')}<//><${Button} variant="outlined">${L2('Alles sehen (0)', 'See all (0)')}<//>
        <//>
      <//>
      <${MessageCard} />
      <${Paper} variant="outlined" sx=${{ mt: 2, p: 2, display: 'flex', gap: 2, alignItems: 'center' }}>
        <${TextField} fullWidth label=${L2('Vorgeschlagene Alternativroute (HAFAS)', 'Suggested alternative route (HAFAS)')} />
        <${Button} variant="outlined" sx=${{ flexShrink: 0 }}>${L2('Alternativroute generieren', 'Generate alternative route')}<//>
      <//>
    <//>
  <//>
  <${Box} id="alertBar" sx=${{ position: 'fixed', left: 0, right: 0, bottom: 48, height: 48, bgcolor: '#C0392B', color: '#fff',
      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 2, fontSize: 14 }}>
    <${Icon} sx=${{ fontSize: 22 }}>notifications<//>
    <span>${L2('Ein Vorfall erfordert Aufmerksamkeit', 'An incident needs attention')}</span>
    <${Button} variant="contained" sx=${{ bgcolor: '#fff', color: '#C0392B', '&:hover': { bgcolor: '#FBE9E7' } }}>${L2('Liste anzeigen', 'Show list')}<//>
  <//>`;
}

function PageDialog() {
  const [d, setD] = useState(null);
  pageDialog = setD;
  return html`<${Dialog} open=${!!d} onClose=${() => setD(null)} id="pageDialog" PaperProps=${{ sx: { width: 460 } }}>
    <${DialogTitle} sx=${{ fontSize: 20 }}>${d && d.title}<//>
    <${DialogContent}><${DialogContentText} sx=${{ fontSize: 14 }}>${d && d.text}<//><//>
    <${DialogActions}>
      <${Button} onClick=${() => setD(null)} id="pdCancel">${t('cancel')}<//>
      <${Button} variant="contained" color=${d && d.danger ? 'error' : 'primary'} id="pdYes" onClick=${() => { const f = d.onYes; setD(null); f(); }}>${d && d.yes}<//>
    <//>
  <//>`;
}

/* Demo starting states, in the presenter bar */
function loadState(k) { stopPlay(); Object.assign(PG, seed(k)); history.replaceState(null, '', '#' + k); rerender(); }

/* #edit opens the first row's sheet straight away (the old direct link) */
loadStandard();
if (location.hash === '#edit') openRow(PG.rows[0].id);
ReactDOM.createRoot(document.getElementById('root')).render(html`<${Root} />`);
