import { convertDate, formatYear, weekdayOf } from './calendar.js';

const months = ['Baisakh','Jestha','Asar','Shrawan','Bhadau','Asoj','Kartik','Mangsir','Poush','Magh','Falgun','Chaitra'];
const pad = n => String(n).padStart(2,'0');

export function mountPicker(host, { value, calendar = 'bs', variant = 'inline', onChange } = {}) {
  if (!['inline','popup'].includes(variant)) throw new TypeError('Choose inline or popup.');
  const today = new Intl.DateTimeFormat('sv-SE',{ timeZone:'Asia/Kathmandu' }).format(new Date());
  let selection = convertDate(value ?? today,'ad');
  if (!['bs','ad'].includes(calendar)) throw new TypeError('Choose bs or ad.');
  const root = document.createElement('div');
  root.innerHTML = `<label>Calendar <select><option value="bs">BS</option><option value="ad">AD</option></select></label>
    <label>Date <input type="text" placeholder="YYYY-MM-DD"></label>
    <button type="button" data-toggle>Calendar</button>
    <section><label>Month <select></select></label> <label>Year <input data-year type="text" size="7"></label>
    <div data-days style="display:grid;grid-template-columns:repeat(7,minmax(2em,1fr));max-width:24em;gap:.2em"></div></section>
    <output aria-live="polite"></output>`;
  const [mode, month] = root.querySelectorAll('select');
  const year = root.querySelector('[data-year]');
  const input = root.querySelector('input'), output = root.querySelector('output');
  const panel = root.querySelector('section'), toggle = root.querySelector('[data-toggle]');
  const days = root.querySelector('[data-days]');
  function displayMonth() {
    const prefix = year.value + '-' + pad(month.value) + '-';
    days.replaceChildren();
    for (const name of ['Su','Mo','Tu','We','Th','Fr','Sa']) {
      const label = document.createElement('span');
      label.textContent = name;
      days.append(label);
    }
    for (let day = 1; day <= 32; day++) {
      let pair;
      try { pair = convertDate(prefix + pad(day),calendar); } catch { continue; }
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = day;
      button.style.gridColumnStart = String(weekdayOf(pair.ad)+1);
      button.setAttribute('aria-label', calendar.toUpperCase()+' '+pair[calendar]);
      button.setAttribute('aria-pressed',String(pair.ad === selection.ad));
      button.onclick = () => { commit(pair); };
      days.append(button);
    }
  }
  function populateMonths(preferred) {
    const min = 1, max = 12;
    month.replaceChildren();
    for (let m=min; m<=max; m++) {
      const label = calendar === 'bs' ? months[m-1] : new Intl.DateTimeFormat('en',{month:'long', timeZone:'UTC'}).format(Date.UTC(2024,m-1,1));
      month.add(new Option(label,String(m)));
    }
    month.value = String(Math.min(max,Math.max(min,preferred)));
    displayMonth();
  }
  function render() {
    mode.value = calendar;
    input.value = selection[calendar];
    input.setCustomValidity('');
    input.removeAttribute('aria-invalid');
    output.textContent = 'BS '+selection.bs+' · AD '+selection.ad+' · '+selection.accuracy;
    const [,y,m] = /^(-?\d+)-(\d\d)-/.exec(input.value);
    year.value = y;
    year.setCustomValidity('');
    populateMonths(m);
  }
  function commit(pair) {
    const changed = pair.ad !== selection.ad;
    selection = pair;
    render();
    if (variant === 'popup') { panel.hidden = true; toggle.setAttribute('aria-expanded','false'); }
    if (changed) onChange?.({...pair});
  }
  function applyInput() {
    let pair;
    try { pair = convertDate(input.value,calendar); }
    catch (error) {
      input.setCustomValidity(error.message);
      input.setAttribute('aria-invalid','true');
      output.textContent = error.message;
      return;
    }
    commit(pair);
  }
  input.onchange = applyInput;
  input.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); applyInput(); } };
  input.oninput = () => {
    try { convertDate(input.value,calendar); input.setCustomValidity(''); input.removeAttribute('aria-invalid'); }
    catch (e) { input.setCustomValidity(e.message); input.setAttribute('aria-invalid','true'); }
    output.textContent = '';
  };
  mode.onchange = () => { calendar = mode.value; render(); };
  month.onchange = displayMonth;
  year.onchange = () => {
    const digits = year.value.trim().replace(/[०-९]/g,c=>c.charCodeAt(0)-0x966);
    if (!/^-?\d+$/.test(digits)) {
      year.setCustomValidity('Enter a whole year.');
      year.reportValidity();
      return;
    }
    year.value = formatYear(BigInt(digits));
    year.setCustomValidity('');
    displayMonth();
  };
  toggle.hidden = variant === 'inline';
  panel.hidden = variant === 'popup';
  toggle.setAttribute('aria-expanded',String(!panel.hidden));
  toggle.onclick = () => { panel.hidden = !panel.hidden; toggle.setAttribute('aria-expanded',String(!panel.hidden)); };
  render();
  host.append(root);
  return { getValue: () => ({...selection}), destroy: () => root.remove() };
}
