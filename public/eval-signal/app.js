const el = id => document.getElementById(id);
const fields = [
 ["development","Development","text"],["topic","Topic area",topics],
 ["publication","Publication date","date"],["event","Event date","date"],
 ["source","Source link","url"],["type","Source type",sourceTypes],
 ["finding","Confirmed finding","textarea"],["impact","Practical impact on freelance evaluators (interpretation)","textarea"],
 ["tasks","Emerging task types","text"],["tools","Relevant tools","text"],
 ["skills","Skills to build","text"],["confidence","Confidence level",confidenceLevels],
 ["questions","Unresolved questions","textarea"],["follow","Follow-up action","textarea"],["status","Review status",statuses]
];
const researchFilters = {
 "new-developments": record=>record.status==="New",
 "benchmark-methods": record=>record.groups.includes(viewGroups[0]),
 "human-review-workflows": record=>record.groups.includes(viewGroups[1]),
 "tools-and-skills": record=>record.groups.includes(viewGroups[2]),
 "requires-follow-up": record=>record.status==="Follow-up",
 "archived-research": record=>record.status==="Archived"
};
const researchPage = document.querySelector("[data-research-page]");
const researchCounts = document.querySelectorAll("[data-research-count]");
const isHome = Boolean(el("latest-research"));
const escape = value => String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const option = value => '<option>'+escape(value)+'</option>';
const validUrl = value => {try{return ["https:","http:"].includes(new URL(value).protocol)}catch{return false}};
const required = ["development","source","finding"];
const validDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10) === value;
const validRecord = r => r && typeof r.id==="string" && fields.every(([name,,type])=>typeof r[name]==="string" && (!Array.isArray(type)||type.includes(r[name]))) && required.every(name=>r[name].trim()) && validDate(r.publication) && validUrl(r.source) && Array.isArray(r.groups) && r.groups.every(g=>viewGroups.includes(g));
let entries = seed.filter(validRecord);
const pill = value=>'<span class="pill '+escape(value.toLowerCase())+'">'+escape(value)+'</span>';
const publicationDate = new Intl.DateTimeFormat("en", {
 year:"numeric", month:"short", day:"numeric", timeZone:"UTC"
});
function renderStudyPriorities(){
 const priorities = [
  ["mercor-apex", "Grade work products against a rubric",
   "Write a short brief for a slide deck or spreadsheet. Score two sample deliverables against the same criteria and cite the exact cells, slides, or passages behind each score."],
  ["anthropic-agent-evals", "Verify whether an AI agent completed the task",
   "Review recorded cases from a career assistant. Compare the request, tool calls, tool results, and final reply, then draft a rubric for checking whether the task was completed.",
   "https://tdszyman.github.io/alta2026-evaluating-ai-agents/hands-on/index.html"],
  ["mka", "Check evidence across images and documents",
   "Give a model a chart and a related document. Trace each claim in its response back to the source and flag incorrect values, unsupported claims, or missing context."]
 ];
 el("study-priorities").innerHTML = priorities.map(([id,title,exercise,practiceUrl])=>{
  const record = seed.find(entry=>entry.id===id);
  if(!validRecord(record))return "";
  return `<article class="latest-story">
   <a href="${escape(practiceUrl ?? record.source)}" target="_blank" rel="noopener noreferrer">
    <h3>${escape(title)}</h3>
    <p class="latest-summary">${escape(exercise)}</p>
    <p class="latest-source">${practiceUrl ? 'Start the hands-on exercise' : `Study the original source <span>· <time datetime="${record.publication}">${publicationDate.format(new Date(record.publication))}</time></span>`}</p>
   </a>
  </article>`;
 }).join("");
}
function renderLatestResearch(){
 const newest = entries.filter(record=>record.status!=="Archived")
  .sort((a,b)=>b.publication.localeCompare(a.publication))
  .slice(0,3);
 el("latest-research").innerHTML = newest.map(record=>{
  const source = new URL(record.source);
  const publisher = source.hostname.replace(/^www\./,"");
  return `<article class="latest-story">
   <a href="${escape(source.href)}" target="_blank" rel="noopener noreferrer">
    <p class="latest-meta">${escape(record.topic)} · <time datetime="${record.publication}">${publicationDate.format(new Date(record.publication))}</time></p>
    <h3>${escape(record.development)}</h3>
    <p class="latest-summary">${escape(record.finding)}</p>
    <p class="latest-source">Read original source <span>· ${escape(publisher)}</span></p>
   </a>
  </article>`;
 }).join("") || "<p>No research entries are available yet.</p>";
}
function render(){
 const active = entries.filter(record=>record.status!=="Archived");
 const recordsFor = key => (key==="archived-research"?entries:active).filter(researchFilters[key]);
 for(const count of researchCounts) count.textContent=recordsFor(count.dataset.researchCount).length;
 if(!researchPage)return;
 const records = recordsFor(researchPage.dataset.researchPage);
 const query=el("search").value.trim().toLowerCase();
 const topic=el("topic").value;
 const sort=el("sort").value;
 const rows=records.filter(r=>(!topic||r.topic===topic)&&(!query||Object.values(r).join(" ").toLowerCase().includes(query)));
 rows.sort((a,b)=>sort==="name"?a.development.localeCompare(b.development):!a.publication||!b.publication?Number(!a.publication)-Number(!b.publication):(sort==="old"?1:-1)*a.publication.localeCompare(b.publication));
 el("rows").innerHTML=rows.map(r=>'<tr role="row"><td role="cell"><button class="record-link" data-record="'+escape(r.id)+'">'+escape(r.development)+'</button><small>'+escape(r.type)+'</small></td><td role="cell" data-label="Topic">'+escape(r.topic)+'</td><td role="cell" data-label="Published"><time datetime="'+escape(r.publication)+'">'+escape(r.publication)+'</time></td><td role="cell" data-label="Confidence">'+pill(r.confidence)+'</td><td role="cell" data-label="Review status">'+pill(r.status)+'</td></tr>').join("")||'<tr role="row"><td role="cell" colspan="5">No records match this view and its filters.</td></tr>';
 el("count").textContent=rows.length+" "+(rows.length===1?"development":"developments");
}
function showRecord(r){
 const detail=(label,value)=>'<div><dt>'+label+'</dt><dd>'+escape(value||"—")+'</dd></div>';
 const evidence=(label,value,cls)=>'<section class="evidence '+cls+'"><b>'+label+'</b><p>'+escape(value||"—")+'</p></section>';
 el("record").innerHTML='<div class="dialog-head"><h2 id="record-title">'+escape(r.development)+'</h2><button data-close="detail" aria-label="Close record">×</button></div>'+
 '<dl class="details">'+detail("Topic area",r.topic)+detail("Source type",r.type)+detail("Publication date",r.publication)+detail("Event date",r.event)+detail("Confidence level",r.confidence)+detail("Review status",r.status)+'</dl>'+
 '<p><a href="'+escape(r.source)+'" target="_blank" rel="noopener noreferrer">Open original source</a></p>'+
 evidence("Confirmed finding",r.finding,"")+evidence("Practical impact · interpretation",r.impact,"interpretation")+evidence("Unresolved questions",r.questions,"unresolved")+
 '<dl class="details">'+detail("Emerging task types",r.tasks)+detail("Relevant tools",r.tools)+detail("Skills to build",r.skills)+detail("Follow-up action",r.follow)+'</dl>';
 el("detail").showModal();
}
document.addEventListener("click",e=>{
 const button=e.target.closest("button");
 if(!button)return;
 const d=button.dataset;
 if(d.close)el(d.close).close();
 if(d.record)showRecord(entries.find(r=>r.id===d.record));
});
if(researchPage){
 el("topic").innerHTML='<option value="">All topics</option>'+topics.map(option).join("");
 el("search").oninput=render;
 el("topic").onchange=render;
 el("sort").onchange=render;
}
render();
if(isHome){
 renderStudyPriorities();
 renderLatestResearch();
}

const feedURL=new URL("weekly-feed.json",document.currentScript.src);
async function loadWeeklyFeed(){
 try{
  const response=await fetch(feedURL);
  if(!response.ok)throw Error("Feed request failed");
  const feed=await response.json();
  const ids=new Set(entries.map(record=>record.id));
  const links=new Set(entries.map(record=>record.source));
  const incoming=feed.records.filter(record=>validRecord(record)&&!ids.has(record.id)&&!links.has(record.source));
  if(incoming.length){
   entries=[...entries,...incoming];
   render();
   if(isHome)renderLatestResearch();
  }
  if(isHome)el("feed-status").textContent=feed.latestScan?"Weekly research feed · Last scan "+feed.latestScan:"Weekly research feed · Awaiting first scan";
 }catch{if(isHome)el("feed-status").textContent="Weekly research feed is temporarily unavailable. Published research records are still available."}
}
loadWeeklyFeed();
setInterval(()=>{if(!document.hidden)loadWeeklyFeed()},5*60*1000);
