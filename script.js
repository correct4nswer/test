// Pride Dining — live fetch + fallback
const TZ = "America/New_York";
const DATA_URLS = [
  // Preferred: if Hofstra publishes a JSON endpoint, add it here:
  // "https://dineoncampus.com/hofstra/some-json-hours-endpoint",
  // Fallback to your repo copy (works on GitHub Pages):
  "locations.json"
];

function nyParts(d=new Date()) {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: TZ, year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', hour12:false });
  const parts = f.formatToParts(d);
  const get = t => +parts.find(p=>p.type===t).value;
  return { y:get('year'), m:get('month'), d:get('day'), hh:get('hour'), mm:get('minute') };
}
function nyWeekdayIndex(d=new Date()) {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: TZ, weekday:'short' });
  const wd = f.format(d).slice(0,3);
  return ({Sun:0,Mon:1,Tue:2,Wed:3,Thu:4,Fri:5,Sat:6})[wd];
}
function toMin(hhmm){ const [h,m]=hhmm.split(':').map(Number); return h*60+m; }
function fmt12(hhmm){
  if(!hhmm || hhmm==="Closed") return "Closed";
  const [h,m]=hhmm.split(':').map(Number);
  const ampm = h>=12 ? 'PM' : 'AM';
  const h12 = ((h+11)%12)+1;
  return `${h12}:${String(m).padStart(2,'0')} ${ampm}`;
}
function fmtRange12(rangeStr){
  if(!rangeStr || rangeStr==="Closed") return "Closed";
  return rangeStr.split(",").map(r=>{
    const [s,e]=r.split("-").map(x=>x.trim());
    return `${fmt12(s)} – ${fmt12(e)}`;
  }).join(", ");
}
function isOpenNow(hoursArr){
  const now = nyParts();
  const nowMin = now.hh*60 + now.mm;
  const idx = nyWeekdayIndex();
  const today = hoursArr[idx] || "Closed";
  const yest = hoursArr[(idx+6)%7] || "Closed";

  const check = (spec, afterMidnight=false) => {
    if(!spec || spec==="Closed") return false;
    const ranges = spec.split(",").map(s=>s.trim()).filter(Boolean);
    for(const r of ranges){
      const [s,e]=r.split("-").map(x=>x.trim());
      const sm=toMin(s), em=toMin(e);
      if(em>sm){ if(nowMin>=sm && nowMin<em) return true; }
      else if(em<sm){ // crosses midnight
        if(afterMidnight){ if(nowMin<em) return true; }
        else { if(nowMin>=sm) return true; }
      }
    }
    return false;
  };
  return check(today,false) || check(yest,true);
}

function sortAndRender(data){
  const grid = document.getElementById('grid');
  const updated = document.getElementById('updated');
  const idx = nyWeekdayIndex();

  const list = data.map(d => ({
    ...d,
    isOpen: isOpenNow(d.hours),
    todayRange: d.hours[idx] || "Closed"
  }));
  list.sort((a,b)=> (b.isOpen===a.isOpen) ? a.name.localeCompare(b.name) : (b.isOpen - a.isOpen));

  grid.innerHTML = "";
  for(const r of list){
    const card = document.createElement('div');
    card.className = "card " + (r.isOpen ? "openCard" : "closedCard");
    const status = r.isOpen ? "OPEN" : "CLOSED";
    card.innerHTML = `
      <div class="title">
        <span>${r.name}</span>
        <span class="badge ${r.isOpen ? "open":"closed"}">${status}</span>
      </div>
      <div class="hours">Today: ${fmtRange12(r.todayRange)}</div>
      <div class="addr">${r.addr}</div>
      <a class="map" href="${r.map}" target="_blank" rel="noopener">Directions</a>
      <div class="tags">${(r.tags||[]).map(t=>`<span class="tag">${t}</span>`).join('')}</div>
    `;
    grid.appendChild(card);
  }

  const f = new Intl.DateTimeFormat('en-US',{ timeZone: TZ, year:'numeric', month:'long', day:'2-digit', hour:'2-digit', minute:'2-digit', hour12:true, timeZoneName:'short' });
  updated.textContent = "Last updated: " + f.format(new Date());
}

async function fetchLive(){
  for(const url of DATA_URLS){
    try{
      const res = await fetch(url, { cache:'no-store' });
      if(!res.ok) continue;
      const data = await res.json();
      if(Array.isArray(data)) return data;
    }catch(e){ /* try next url */ }
  }
  throw new Error("No data sources available");
}

let DATA_CACHE = null;

async function init(){
  try{
    DATA_CACHE = await fetchLive();
  }catch(e){
    // fallback: load bundled locations.json (already in DATA_URLS last entry)
    const res = await fetch('locations.json', { cache:'no-store' });
    DATA_CACHE = await res.json();
  }
  sortAndRender(DATA_CACHE);

  // Recalculate every minute so open/closed flips precisely
  setInterval(()=> sortAndRender(DATA_CACHE), 60000);

  // Refresh data at next NY midnight, then every 24h
  function msToNextNYMidnight(){
    const nowStr = new Date().toLocaleString('en-US', { timeZone: TZ });
    const nyNow = new Date(nowStr);
    const next = new Date(nyNow); next.setHours(24,0,0,0);
    return next - nyNow;
  }
  setTimeout(async ()=>{
    try{ DATA_CACHE = await fetchLive(); }catch(e){ /* keep old cache */ }
    sortAndRender(DATA_CACHE);
    setInterval(async ()=>{
      try{ DATA_CACHE = await fetchLive(); }catch(e){}
      sortAndRender(DATA_CACHE);
    }, 24*60*60*1000);
  }, msToNextNYMidnight());
}

init();
