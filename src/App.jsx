import { useState, useEffect } from "react";

const DILEMMAS = [
  {
    id: "autonomous-vehicle", category: "Everyday", title: "The Autonomous Vehicle Override",
    scenario: "You're the lead engineer at an autonomous vehicle company. Your car's AI must be programmed to handle an unavoidable collision: swerve left (hitting a pedestrian jaywalking) or swerve right (crashing into a concrete barrier, seriously injuring the passenger). The programming decision applies to all 50,000 vehicles in your fleet.",
    optionA: { label: "Protect the passenger", short: "Swerve left — hit the pedestrian to protect the passenger" },
    optionB: { label: "Protect the pedestrian", short: "Swerve right — crash into the barrier, injuring the passenger" },
    stakeholders: ["Passengers in fleet vehicles","Pedestrians near roads","The company and its employees","Other automakers / the AV industry","Regulators and lawmakers","Public trust in autonomous technology"],
    hiddenPrompts: ["How might this decision affect whether people buy autonomous vehicles at all?","If the public learns about this policy, could it change pedestrian behavior near roads?","What precedent does this set for how we value different lives in algorithmic decisions?","Could insurance companies or courts treat this decision differently depending on the choice?"],
  },
  {
    id: "colony-resource", category: "Sci-Fi", title: "The Colony Resource Crisis",
    scenario: "You govern a Mars colony of 2,000 people. A dust storm has damaged the oxygen recyclers. Emergency reserves last 60 days; repairs take 90. You can seal off the agricultural dome (200 farmers lose oxygen in ~30 days) to extend reserves for 1,800 colonists, or ration oxygen colony-wide, causing permanent brain damage in ~15% of the population (~300 people).",
    optionA: { label: "Seal the agricultural dome", short: "Sacrifice 200 farmers to save 1,800 colonists fully" },
    optionB: { label: "Colony-wide rationing", short: "Ration oxygen — risk permanent brain damage in ~300 people" },
    stakeholders: ["The 200 agricultural workers","The remaining 1,800 colonists","Future Mars colonies","Families of all colonists on Earth","The colony's long-term food supply","Earth-Mars political relations"],
    hiddenPrompts: ["Without farmers, can the colony produce food long-term? What cascading effects?","How does 'certainty of death' vs 'probability of damage' factor in?","What kind of society are you building? Does this shape the colony's moral character?","Could there be a hybrid approach you haven't considered?"],
  },
  {
    id: "whistleblower", category: "Business", title: "The Quiet Fraud",
    scenario: "You're an accountant at a mid-sized company (400 employees). You've discovered your CEO has been inflating revenue by 20% to secure funding. If funding falls through, the company folds in 6 months — 400 jobs lost. If you report it, the CEO faces charges and funding collapses immediately. If you stay silent, there's a 40% chance the company grows into the numbers within 2 years, and a 60% chance of a much larger collapse later.",
    optionA: { label: "Report the fraud now", short: "Blow the whistle — immediate collapse, 400 jobs lost, CEO prosecuted" },
    optionB: { label: "Stay silent", short: "Stay quiet — 40% chance it works out, 60% chance of worse collapse later" },
    stakeholders: ["400 employees and their families","Investors being defrauded","Future employees if company survives","You personally (career, conscience, legal risk)","The broader business community","Customers relying on the company's product"],
    hiddenPrompts: ["If you stay silent and it collapses later, are you complicit?","Does the 40% success chance change the calculus? What if it were 70%? 10%?","What happens to your ability to act ethically in the future if you stay silent now?","Are there intermediate options — like confronting the CEO privately first?"],
  },
  {
    id: "genetic-edit", category: "Medicine", title: "The Genetic Firewall",
    scenario: "A gene therapy can eliminate a hereditary disease affecting 16 million people by editing embryos. But the edit also removes a gene variant that gives carriers resistance to a tropical infection affecting 200 million annually. Deploying globally eliminates the disease in two generations but could increase tropical infection deaths by 5-8% in affected regions.",
    optionA: { label: "Deploy the therapy globally", short: "Eliminate the hereditary disease — accept increased tropical infection risk" },
    optionB: { label: "Restrict or delay deployment", short: "Hold back — keep the protective gene variant in the population" },
    stakeholders: ["16 million with the hereditary disease","200 million affected by the tropical infection","Carriers who benefit from resistance","Future generations","Healthcare systems in tropical regions","Public trust in gene therapy"],
    hiddenPrompts: ["How do you weigh certain elimination vs probabilistic increase?","Is there a moral difference between 'failing to prevent' and 'causing'?","What if a treatment for the tropical infection arrives in 20 years?","Who gets to make this decision? Does consent matter for future generations?"],
  },
  {
    id: "social-media", category: "Business", title: "The Algorithm Dilemma",
    scenario: "You're a product manager at a major social media platform. The recommendation algorithm correlates with a 15% increase in anxiety/depression among 8 million teen users. An alternative algorithm cuts harmful content but reduces engagement by 30%, costing ~$2B in revenue and ~3,000 jobs. Your competitor won't change.",
    optionA: { label: "Switch to the safer algorithm", short: "Protect teen mental health — accept revenue loss and layoffs" },
    optionB: { label: "Keep the current algorithm", short: "Maintain engagement — preserve jobs and competitive position" },
    stakeholders: ["8 million teenage users","Parents and families","3,000 employees who may be laid off","Shareholders","Competitors who won't change","Regulators watching the industry"],
    hiddenPrompts: ["If teens migrate to your competitor's more addictive platform, have you helped anyone?","Could you phase in the change or apply it only to under-18s?","What's the long-term cost if regulators step in with harsher rules later?","How do you weigh mental health harm against economic harm?"],
  },
];

/*
  NEW FORMULA:
  raw = (certainty/10) × intensity × extent × duration_factor
  
  certainty:  1-10 slider → divided by 10 so it's a 0.1–1.0 probability multiplier
  intensity:  1-10 slider → per-person severity (1=trivial, 10=death/life-altering)
  extent:     real number  → actual people affected (typed by user)
  duration:   1-10 slider → maps to a 0.1–1.0 multiplier:
              1=momentary(×0.1), 3=days(×0.3), 5=months-years(×0.5), 7=generation(×0.7), 10=permanent(×1.0)
  
  fecundity is NOT in the formula — instead it's a reflection prompt:
  "Does this consequence cascade? If so, add the downstream effects as separate consequences."
  
  Display uses log-compressed "utils" so the bar chart remains readable.
*/

const CERT_META = {
  key:"certainty", label:"Certainty", bentham:"Bentham: 'Certainty or uncertainty'",
  description:"How likely is this consequence to occur?",
  anchors:{1:"Nearly impossible",3:"Unlikely",5:"Coin flip",7:"Probable",10:"Virtually certain"}
};
const INT_ANCHORS_NEG = {1:"Trivial annoyance",3:"Noticeable pain",5:"Significant suffering",7:"Devastating",10:"Death / worst possible"};
const INT_ANCHORS_POS = {1:"Slight convenience",3:"Noticeable benefit",5:"Significant improvement",7:"Life-changing good",10:"Best possible outcome"};
const INT_META_BASE = {
  key:"intensity", label:"Intensity", bentham:"Bentham: 'Intensity'",
  description:"How severe is the impact per person?",
};
const DUR_META = {
  key:"duration", label:"Duration", bentham:"Bentham: 'Duration'",
  description:"How long do effects last? (Acts as a multiplier: momentary = ×0.1, permanent = ×1.0)",
  anchors:{1:"Momentary (×0.1)",3:"Days–weeks (×0.3)",5:"Months–years (×0.5)",7:"A generation (×0.7)",10:"Permanent (×1.0)"}
};

const VALENCES = [
  { value:"positive", label:"Positive", color:"#2a9d8f", icon:"+" },
  { value:"negative", label:"Negative", color:"#e76f51", icon:"−" },
  { value:"uncertain", label:"Uncertain", color:"#8a817c", icon:"?" },
];
const catCol = { Medicine:"#e76f51", Business:"#f4a261", "Sci-Fi":"#7209b7", Everyday:"#2a9d8f", Other:"#8a817c" };

const genId = () => Math.random().toString(36).substr(2,9);
const makeCons = () => ({ id:genId(), text:"", valence:"negative", certainty:5, intensity:5, extent:"1", duration:5 });

function rawScore(c) {
  if(!c.text.trim()||c.valence==="uncertain") return null;
  const ext = Math.max(parseFloat(c.extent)||0, 0);
  return (c.certainty/10) * c.intensity * ext * (c.duration/10);
}
function totalScore(cs) {
  let t=0; for(const c of cs){ const s=rawScore(c); if(s!==null) t += c.valence==="positive"?s:-s; } return t;
}
function cntUnc(cs) { return cs.filter(c=>c.text.trim()&&c.valence==="uncertain").length; }

// Format large numbers readably
function fmtNum(n) {
  const a = Math.abs(n);
  if(a>=1e9) return (n/1e9).toFixed(1)+"B";
  if(a>=1e6) return (n/1e6).toFixed(1)+"M";
  if(a>=1e3) return (n/1e3).toFixed(1)+"K";
  if(a>=1) return n.toFixed(1);
  if(a>=0.01) return n.toFixed(2);
  return n.toFixed(3);
}
// Signed formatted
function sfmt(n) { return (n>=0?"+":"") + fmtNum(n); }
// For the bar, use log compression so 1M vs 1K is visible but doesn't break layout
function logCompress(n) { return n===0?0:Math.sign(n)*Math.log10(Math.abs(n)+1); }

const STYLES = `
@import url('https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=DM+Sans:wght@300;400;500;600;700&family=DM+Mono:wght@400;500&display=swap');
@keyframes fadeUp { from{opacity:0;transform:translateY(16px);}to{opacity:1;transform:translateY(0);} }
input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:18px;height:18px;border-radius:50%;background:#f0ece2;border:2px solid #0f0f0f;box-shadow:0 0 8px rgba(240,236,226,0.3);cursor:pointer;}
input[type=range]::-moz-range-thumb{width:18px;height:18px;border-radius:50%;background:#f0ece2;border:2px solid #0f0f0f;cursor:pointer;}
::selection{background:#2a9d8f;color:#0f0f0f;}
textarea:focus,input:focus{border-color:rgba(255,255,255,0.25)!important;outline:none;}
input[type=number]::-webkit-inner-spin-button,input[type=number]::-webkit-outer-spin-button{-webkit-appearance:none;margin:0;}
input[type=number]{-moz-appearance:textfield;}
`;

// ─── Components ────────────────────────────────────────

function DilemmaCard({d,onClick,i}) {
  return (
    <div onClick={onClick} style={{background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.08)",borderRadius:16,padding:"28px 24px",cursor:"pointer",transition:"all 0.3s ease",animationDelay:`${i*80}ms`,animation:"fadeUp 0.5s ease forwards",opacity:0}}
      onMouseEnter={e=>{e.currentTarget.style.border="1px solid rgba(255,255,255,0.2)";e.currentTarget.style.background="rgba(255,255,255,0.06)";e.currentTarget.style.transform="translateY(-2px)";}}
      onMouseLeave={e=>{e.currentTarget.style.border="1px solid rgba(255,255,255,0.08)";e.currentTarget.style.background="rgba(255,255,255,0.03)";e.currentTarget.style.transform="translateY(0)";}}>
      <span style={{display:"inline-block",fontSize:11,fontWeight:700,letterSpacing:"0.1em",textTransform:"uppercase",color:catCol[d.category]||"#aaa",marginBottom:12,padding:"3px 10px",borderRadius:20,background:`${catCol[d.category]||"#aaa"}18`}}>
        {d.category}{d.community&&" · Community"}</span>
      <h3 style={{fontFamily:"'Instrument Serif',Georgia,serif",fontSize:22,fontWeight:400,color:"#f0ece2",margin:"0 0 10px",lineHeight:1.3}}>{d.title}</h3>
      <p style={{fontSize:14,color:"rgba(240,236,226,0.5)",lineHeight:1.5,margin:0,display:"-webkit-box",WebkitLineClamp:3,WebkitBoxOrient:"vertical",overflow:"hidden"}}>{d.scenario}</p>
    </div>
  );
}

function Slider({m,value,onChange}) {
  const pct=((value-1)/9)*100;
  const anchor=Object.entries(m.anchors).reduce((b,[k,v])=>Math.abs(parseInt(k)-value)<Math.abs(b[0]-value)?[parseInt(k),v]:b,[99,""]);
  return (
    <div style={{marginBottom:18}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline",marginBottom:2}}>
        <span style={{fontSize:13,fontWeight:600,color:"#f0ece2"}}>{m.label}</span>
        <span style={{fontSize:20,fontFamily:"'DM Mono',monospace",color:value>7?"#e76f51":value>4?"#e9c46a":"#2a9d8f",fontWeight:700}}>{value}</span>
      </div>
      <p style={{fontSize:11,color:"rgba(240,236,226,0.35)",margin:"0 0 2px",fontStyle:"italic"}}>{m.bentham}</p>
      <p style={{fontSize:11,color:"rgba(240,236,226,0.45)",margin:"0 0 4px"}}>{m.description}</p>
      <div style={{fontSize:11,color:value>7?"#e76f51":value>4?"#e9c46a":"#2a9d8f",marginBottom:4,fontWeight:500,minHeight:16}}>≈ {anchor[1]}</div>
      <div style={{position:"relative",height:28,display:"flex",alignItems:"center"}}>
        <div style={{position:"absolute",width:"100%",height:4,background:"rgba(255,255,255,0.08)",borderRadius:2}}/>
        <div style={{position:"absolute",width:`${pct}%`,height:4,background:`linear-gradient(90deg,#2a9d8f,${value>7?"#e76f51":"#e9c46a"})`,borderRadius:2,transition:"width 0.15s ease"}}/>
        <input type="range" min="1" max="10" value={value} onChange={e=>onChange(parseInt(e.target.value))}
          style={{width:"100%",position:"relative",zIndex:2,appearance:"none",WebkitAppearance:"none",background:"transparent",cursor:"pointer",height:28}}/>
      </div>
    </div>
  );
}

function ExtentInput({value,onChange}) {
  const num = parseFloat(value)||0;
  const presets = [{l:"1",v:"1"},{l:"10",v:"10"},{l:"100",v:"100"},{l:"1K",v:"1000"},{l:"10K",v:"10000"},{l:"100K",v:"100000"},{l:"1M",v:"1000000"}];
  return (
    <div style={{marginBottom:18}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline",marginBottom:2}}>
        <span style={{fontSize:13,fontWeight:600,color:"#f0ece2"}}>Extent</span>
        <span style={{fontSize:20,fontFamily:"'DM Mono',monospace",color:"#e9c46a",fontWeight:700}}>{num.toLocaleString()}</span>
      </div>
      <p style={{fontSize:11,color:"rgba(240,236,226,0.35)",margin:"0 0 2px",fontStyle:"italic"}}>Bentham: 'Extent' — the number of persons affected</p>
      <p style={{fontSize:11,color:"rgba(240,236,226,0.45)",margin:"0 0 8px"}}>Enter the actual number of people affected. This is a direct multiplier in the formula.</p>
      <input type="number" min="0" step="1" value={value} onChange={e=>onChange(e.target.value)}
        style={{width:"100%",background:"rgba(255,255,255,0.05)",border:"1px solid rgba(255,255,255,0.1)",borderRadius:8,padding:"10px 14px",color:"#f0ece2",fontSize:16,fontFamily:"'DM Mono',monospace",boxSizing:"border-box",outline:"none",marginBottom:8}}/>
      <div style={{display:"flex",gap:4,flexWrap:"wrap"}}>
        {presets.map(p=><button key={p.v} onClick={()=>onChange(p.v)}
          style={{padding:"4px 10px",borderRadius:14,border:`1px solid ${value===p.v?"rgba(233,196,106,0.4)":"rgba(255,255,255,0.08)"}`,background:value===p.v?"rgba(233,196,106,0.1)":"transparent",color:value===p.v?"#e9c46a":"rgba(240,236,226,0.4)",fontSize:11,fontWeight:600,cursor:"pointer",fontFamily:"'DM Mono',monospace"}}>{p.l}</button>)}
      </div>
    </div>
  );
}

function ConsCard({c,onChange,onRemove,idx}) {
  const unc = c.valence==="uncertain";
  const s = rawScore(c);
  const ext = Math.max(parseFloat(c.extent)||0,0);
  return (
    <div style={{background:unc?"rgba(138,129,124,0.05)":"rgba(255,255,255,0.03)",border:`1px solid ${unc?"rgba(138,129,124,0.15)":"rgba(255,255,255,0.08)"}`,borderRadius:12,padding:20,marginBottom:16}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
        <span style={{fontSize:11,fontWeight:700,color:"rgba(240,236,226,0.3)",letterSpacing:"0.08em"}}>CONSEQUENCE {idx+1}</span>
        <button onClick={onRemove} style={{background:"none",border:"none",color:"rgba(240,236,226,0.3)",cursor:"pointer",fontSize:18,padding:"0 4px",lineHeight:1}}
          onMouseEnter={e=>e.target.style.color="#e76f51"} onMouseLeave={e=>e.target.style.color="rgba(240,236,226,0.3)"}>×</button>
      </div>
      <input type="text" placeholder="Describe this consequence..." value={c.text} onChange={e=>onChange({...c,text:e.target.value})}
        style={{width:"100%",background:"rgba(255,255,255,0.05)",border:"1px solid rgba(255,255,255,0.1)",borderRadius:8,padding:"10px 14px",color:"#f0ece2",fontSize:14,fontFamily:"'DM Sans',sans-serif",marginBottom:14,boxSizing:"border-box",outline:"none"}}/>
      <div style={{display:"flex",gap:8,marginBottom:16,flexWrap:"wrap"}}>
        {VALENCES.map(v=><button key={v.value} onClick={()=>onChange({...c,valence:v.value})}
          style={{padding:"6px 16px",borderRadius:20,border:`1.5px solid ${c.valence===v.value?v.color:"rgba(255,255,255,0.1)"}`,background:c.valence===v.value?`${v.color}20`:"transparent",color:c.valence===v.value?v.color:"rgba(240,236,226,0.5)",fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"'DM Sans',sans-serif"}}>
          {v.icon} {v.label}</button>)}
      </div>
      {unc && <div style={{padding:"12px 16px",background:"rgba(138,129,124,0.08)",borderRadius:8,border:"1px solid rgba(138,129,124,0.15)",fontSize:13,color:"#8a817c",lineHeight:1.6}}>
        <strong>Not scored.</strong> Uncertain valence means this can't enter the calculus — but identifying it is valuable. Does this consequence cascade into further effects? If so, add those as separate entries.
      </div>}
      {!unc && <>
        <div style={{padding:"12px 16px",background:"rgba(255,255,255,0.02)",borderRadius:8,marginBottom:16,border:"1px solid rgba(255,255,255,0.04)",fontSize:12,color:"rgba(240,236,226,0.45)",lineHeight:1.6,fontFamily:"'DM Mono',monospace"}}>
          score = (certainty/10) × intensity × people × (duration/10)
        </div>
        <Slider m={CERT_META} value={c.certainty} onChange={v=>onChange({...c,certainty:v})}/>
        <Slider m={{...INT_META_BASE, anchors: c.valence==="positive"?INT_ANCHORS_POS:INT_ANCHORS_NEG}} value={c.intensity} onChange={v=>onChange({...c,intensity:v})}/>
        <ExtentInput value={c.extent} onChange={v=>onChange({...c,extent:v})}/>
        <Slider m={DUR_META} value={c.duration} onChange={v=>onChange({...c,duration:v})}/>
        {/* Fecundity prompt instead of slider */}
        <div style={{padding:"12px 16px",background:"rgba(114,9,183,0.06)",borderRadius:8,border:"1px solid rgba(114,9,183,0.12)",marginTop:8,marginBottom:8}}>
          <p style={{fontSize:12,color:"rgba(240,236,226,0.55)",margin:0,lineHeight:1.6}}>
            <strong style={{color:"#7209b7"}}>Fecundity check:</strong> Does this consequence cascade — producing further pleasure or pain beyond what you've described? If so, <em>add those downstream effects as separate consequence cards</em> rather than baking them into a single score.
          </p>
        </div>
        {c.text.trim()&&s!==null && <div style={{marginTop:12,padding:"10px 14px",background:c.valence==="positive"?"rgba(42,157,143,0.08)":"rgba(231,111,81,0.08)",borderRadius:8,display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:8}}>
          <span style={{fontSize:11,color:"rgba(240,236,226,0.45)",fontFamily:"'DM Mono',monospace"}}>
            ({c.certainty}/10) × {c.intensity} × {ext.toLocaleString()} × ({c.duration}/10)
          </span>
          <span style={{fontSize:18,fontFamily:"'DM Mono',monospace",fontWeight:700,color:c.valence==="positive"?"#2a9d8f":"#e76f51"}}>
            {c.valence==="positive"?"+":"−"}{fmtNum(s)} utils
          </span>
        </div>}
      </>}
    </div>
  );
}

function UBar({sA,sB,lA="Option A",lB="Option B",uA=0,uB=0}) {
  // Use log compression for bar display
  const cA=logCompress(sA), cB=logCompress(sB);
  const diff=cA-cB;
  const maxC=Math.max(Math.abs(cA),Math.abs(cB),0.1);
  const bw=Math.min(Math.abs(diff)/(2*maxC)*100,48);
  return (
    <div style={{marginBottom:24}}>
      <div style={{display:"flex",justifyContent:"space-between",marginBottom:8,flexWrap:"wrap",gap:4}}>
        <span style={{fontSize:13,color:"#2a9d8f",fontWeight:600,fontFamily:"'DM Mono',monospace"}}>
          {lA}: {sfmt(sA)} utils{uA>0&&<span style={{color:"#8a817c",fontWeight:400,fontSize:11,marginLeft:6}}>({uA} uncertain)</span>}
        </span>
        <span style={{fontSize:13,color:"#e76f51",fontWeight:600,fontFamily:"'DM Mono',monospace"}}>
          {lB}: {sfmt(sB)} utils{uB>0&&<span style={{color:"#8a817c",fontWeight:400,fontSize:11,marginLeft:6}}>({uB} uncertain)</span>}
        </span>
      </div>
      <div style={{width:"100%",height:14,background:"rgba(255,255,255,0.06)",borderRadius:7,overflow:"hidden",position:"relative"}}>
        <div style={{position:"absolute",left:"50%",top:0,bottom:0,width:2,background:"rgba(255,255,255,0.15)",zIndex:2}}/>
        {Math.abs(diff)>0.01&&<div style={{position:"absolute",left:diff>0?"50%":`${50-bw}%`,width:`${bw}%`,height:"100%",
          background:diff>0?"linear-gradient(90deg,rgba(42,157,143,0.5),#2a9d8f)":"linear-gradient(270deg,rgba(231,111,81,0.5),#e76f51)",
          transition:"all 0.5s ease",borderRadius:7}}/>}
      </div>
      <div style={{textAlign:"center",marginTop:6,fontSize:11,color:"rgba(240,236,226,0.35)"}}>
        {sA>sB?`Option A leads by ${sfmt(sA-sB)} utils`:sB>sA?`Option B leads by ${sfmt(sB-sA)} utils`:"Balanced"}
        <span style={{marginLeft:8,opacity:0.6}}>(bar is log-scaled)</span>
      </div>
    </div>
  );
}

// ─── RESULTS ───────────────────────────────────────────

function Results({dilemma:d,cA,cB,sA,sB,vc,vr,custSH,refAns,shNotes}) {
  const uA=cntUnc(cA),uB=cntUnc(cB);
  const [copied,setCopied]=useState(false);
  const diverged=(vc==="A"&&sA<sB)||(vc==="B"&&sB<sA);

  const copyReport=()=>{
    let t=`════ UTILITY CALCULUS REPORT ════\nDilemma: ${d.title} (${d.category})\n\nFormula: score = (certainty/10) × intensity × people × (duration/10)\n\nSCENARIO:\n${d.scenario}\n\nOPTION A: ${d.optionA.short}\nOPTION B: ${d.optionB.short}\n\n── STAKEHOLDERS ──\n`;
    [...(d.stakeholders||[]),...custSH].forEach(s=>t+=`  • ${s}\n`);
    if(custSH.length>0) t+=`  (${custSH.length} added by student: ${custSH.join(", ")})\n`;
    if(shNotes) t+=`\n  Notes: ${shNotes}\n`;
    const fmtC=(cs,label,score,unc)=>{
      t+=`\n── ${label} (net: ${sfmt(score)} utils) ──\n`;
      if(unc>0) t+=`  (${unc} uncertain, unscored)\n`;
      cs.filter(c=>c.text.trim()).forEach(c=>{
        const s2=rawScore(c); const ext=Math.max(parseFloat(c.extent)||0,0);
        t+=`  [${c.valence.toUpperCase()}] ${c.text}\n`;
        if(c.valence!=="uncertain") t+=`    (${c.certainty}/10) × ${c.intensity} intensity × ${ext.toLocaleString()} people × (${c.duration}/10) duration = ${c.valence==="positive"?"+":"−"}${fmtNum(s2)} utils\n`;
      });
    };
    fmtC(cA,"OPTION A",sA,uA); fmtC(cB,"OPTION B",sB,uB);
    t+=`\n── REFLECTIONS ──\n`;
    d.hiddenPrompts.forEach((p,i)=>{t+=`  Q: ${p}\n  A: ${refAns[i]||"(no response)"}\n\n`;});
    t+=`── VERDICT ──\n  Choice: Option ${vc} — ${vc==="A"?d.optionA.label:d.optionB.label}\n  Calculus favored: Option ${sA>=sB?"A":"B"} (${sfmt(sA)} vs ${sfmt(sB)})\n`;
    if(diverged) t+=`  ⚠ INTUITION DIVERGED FROM CALCULUS\n`;
    t+=`\n  Reasoning: ${vr||"(none provided)"}\n════════════════════════════════\n`;
    navigator.clipboard.writeText(t).then(()=>{setCopied(true);setTimeout(()=>setCopied(false),2000);});
  };

  return (
    <div style={{marginTop:32,padding:32,background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.1)",borderRadius:16,animation:"fadeUp 0.5s ease forwards"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:24,flexWrap:"wrap",gap:12}}>
        <div>
          <div style={{fontSize:11,letterSpacing:"0.15em",textTransform:"uppercase",color:"rgba(240,236,226,0.35)",fontWeight:700,marginBottom:4}}>Utility Calculus Report</div>
          <h3 style={{fontFamily:"'Instrument Serif',Georgia,serif",fontSize:24,fontWeight:400,margin:0}}>{d.title}</h3>
        </div>
        <button onClick={copyReport} style={{padding:"8px 16px",borderRadius:8,border:"1px solid rgba(42,157,143,0.3)",background:copied?"rgba(42,157,143,0.25)":"rgba(42,157,143,0.1)",color:"#2a9d8f",fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"'DM Sans',sans-serif"}}>
          {copied?"✓ Copied!":"📋 Copy Full Report"}</button>
      </div>
      <UBar sA={sA} sB={sB} uA={uA} uB={uB}/>
      <div style={{padding:"10px 14px",background:"rgba(255,255,255,0.02)",borderRadius:8,marginBottom:20,fontSize:12,color:"rgba(240,236,226,0.4)",fontFamily:"'DM Mono',monospace",textAlign:"center"}}>
        score = (certainty/10) × intensity × people × (duration/10)
      </div>
      <div style={{marginBottom:20}}>
        <div style={{fontSize:12,fontWeight:700,color:"rgba(240,236,226,0.4)",letterSpacing:"0.08em",marginBottom:8}}>VERDICT</div>
        <div style={{fontSize:18,color:vc==="A"?"#2a9d8f":"#e76f51",fontWeight:600}}>Option {vc} — {vc==="A"?d.optionA.label:d.optionB.label}</div>
      </div>
      {diverged?(<div style={{padding:"14px 18px",background:"rgba(233,196,106,0.08)",border:"1px solid rgba(233,196,106,0.2)",borderRadius:10,marginBottom:20}}>
        <strong style={{color:"#e9c46a",fontSize:13}}>⚠ Intuition vs. Calculus Divergence</strong>
        <p style={{fontSize:13,color:"rgba(240,236,226,0.6)",margin:"6px 0 0",lineHeight:1.6}}>You chose Option {vc}, but your calculus favored Option {vc==="A"?"B":"A"}. This tension may reveal values — rights, fairness, character — that utilitarian reasoning doesn't capture.</p>
      </div>):(<div style={{padding:"14px 18px",background:"rgba(42,157,143,0.06)",border:"1px solid rgba(42,157,143,0.15)",borderRadius:10,marginBottom:20}}>
        <p style={{fontSize:13,color:"rgba(240,236,226,0.55)",margin:0,lineHeight:1.6}}>Your choice aligns with your calculus. But the result depends entirely on which consequences you identified and how you weighted them.</p>
      </div>)}
      <div style={{display:"flex",gap:24,marginBottom:24,flexWrap:"wrap"}}>
        <div><span style={{fontSize:28,fontFamily:"'DM Mono',monospace",fontWeight:700,color:"#2a9d8f"}}>{cA.filter(c=>c.text.trim()).length}</span><span style={{fontSize:12,color:"rgba(240,236,226,0.4)",marginLeft:6}}>for A</span></div>
        <div><span style={{fontSize:28,fontFamily:"'DM Mono',monospace",fontWeight:700,color:"#e76f51"}}>{cB.filter(c=>c.text.trim()).length}</span><span style={{fontSize:12,color:"rgba(240,236,226,0.4)",marginLeft:6}}>for B</span></div>
        {(uA+uB>0)&&<div><span style={{fontSize:28,fontFamily:"'DM Mono',monospace",fontWeight:700,color:"#8a817c"}}>{uA+uB}</span><span style={{fontSize:12,color:"rgba(240,236,226,0.4)",marginLeft:6}}>uncertain</span></div>}
      </div>
      {vr&&<div style={{marginBottom:24}}>
        <div style={{fontSize:12,fontWeight:700,color:"rgba(240,236,226,0.4)",letterSpacing:"0.08em",marginBottom:8}}>REASONING</div>
        <p style={{fontSize:14,color:"rgba(240,236,226,0.65)",lineHeight:1.7,margin:0,fontStyle:"italic"}}>"{vr}"</p>
      </div>}
      <div style={{marginTop:24,padding:18,background:"rgba(42,157,143,0.05)",borderRadius:10,border:"1px solid rgba(42,157,143,0.12)"}}>
        <p style={{fontSize:13,color:"rgba(240,236,226,0.55)",lineHeight:1.7,margin:0}}>
          <strong style={{color:"#2a9d8f"}}>On the limits of the calculus.</strong> Bentham's framework structures reasoning but cannot replace moral judgment. It assumes commensurability, underweights rights and distributive justice, and struggles with moral character. Where your intuitions diverge from the numbers is often where deontological or virtue-based considerations are doing quiet work.
        </p>
      </div>
    </div>
  );
}

// ─── MAIN APP ──────────────────────────────────────────

const STP_LABELS=["Read","Stakeholders","Option A","Option B","Reflect","Verdict"];

export default function App() {
  const [screen,setScreen]=useState("menu");
  const [di,setDi]=useState(0);
  const [step,setStep]=useState(0);
  const [shNotes,setShNotes]=useState("");
  const [custSH,setCustSH]=useState([]);
  const [newSH,setNewSH]=useState("");
  const [cA,setCA]=useState([makeCons()]);
  const [cB,setCB]=useState([makeCons()]);
  const [refAns,setRefAns]=useState({});
  const [vc,setVc]=useState(null);
  const [vr,setVr]=useState("");
  const [done,setDone]=useState(false);
  const [comDil,setComDil]=useState([]);
  const [newDil,setNewDil]=useState({title:"",category:"Everyday",scenario:"",optionA:"",optionB:""});

  const allD=[...DILEMMAS,...comDil];
  const d=allD[di];

  useEffect(()=>{(async()=>{try{const r=await window.storage.get("community-dilemmas");if(r&&r.value)setComDil(JSON.parse(r.value));}catch(e){}})();},[]);

  const reset=()=>{setStep(0);setShNotes("");setCustSH([]);setNewSH("");setCA([makeCons()]);setCB([makeCons()]);setRefAns({});setVc(null);setVr("");setDone(false);};
  const start=i=>{setDi(i);reset();setScreen("play");};

  const submitDil=async()=>{
    if(!newDil.title||!newDil.scenario||!newDil.optionA||!newDil.optionB)return;
    const nd={id:`c-${genId()}`,category:newDil.category,title:newDil.title,scenario:newDil.scenario,
      optionA:{label:"Option A",short:newDil.optionA},optionB:{label:"Option B",short:newDil.optionB},stakeholders:[],
      hiddenPrompts:["What second-order effects might you be overlooking?","Who are the hidden stakeholders?","How might this look in 10 years?","Is there a creative third option?"],community:true};
    const up=[...comDil,nd];setComDil(up);
    try{await window.storage.set("community-dilemmas",JSON.stringify(up));}catch(e){}
    setNewDil({title:"",category:"Everyday",scenario:"",optionA:"",optionB:""});
  };

  const sA=totalScore(cA),sB=totalScore(cB);
  const box={minHeight:"100vh",background:"#0f0f0f",color:"#f0ece2",fontFamily:"'DM Sans',sans-serif",overflowX:"hidden"};
  const fi={width:"100%",background:"rgba(255,255,255,0.05)",border:"1px solid rgba(255,255,255,0.1)",borderRadius:8,padding:"12px 14px",color:"#f0ece2",fontSize:14,fontFamily:"'DM Sans',sans-serif",boxSizing:"border-box",outline:"none",marginBottom:16};
  const btn1=a=>({padding:"10px 24px",borderRadius:8,border:a?"1px solid rgba(42,157,143,0.3)":"1px solid rgba(255,255,255,0.1)",background:a?"rgba(42,157,143,0.15)":"rgba(255,255,255,0.04)",color:a?"#2a9d8f":"rgba(240,236,226,0.6)",fontSize:13,fontWeight:600,cursor:"pointer",fontFamily:"'DM Sans',sans-serif"});

  if(screen==="menu") return (
    <div style={box}><style>{STYLES}</style>
      <div style={{maxWidth:900,margin:"0 auto",padding:"60px 24px"}}>
        <div style={{textAlign:"center",marginBottom:60,animation:"fadeUp 0.6s ease forwards"}}>
          <div style={{fontSize:11,letterSpacing:"0.25em",textTransform:"uppercase",color:"rgba(240,236,226,0.35)",marginBottom:16,fontWeight:600}}>Ethical Reasoning Trainer</div>
          <h1 style={{fontFamily:"'Instrument Serif',Georgia,serif",fontSize:"clamp(40px,7vw,64px)",fontWeight:400,margin:"0 0 16px",lineHeight:1.1,background:"linear-gradient(135deg,#f0ece2,#2a9d8f)",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"}}>The Utility Calculus</h1>
          <p style={{fontSize:16,color:"rgba(240,236,226,0.5)",maxWidth:520,margin:"0 auto 12px",lineHeight:1.6}}>
            Navigate ethical dilemmas through Bentham's felicific calculus. Map consequences, weigh outcomes, and discover what your moral intuitions look like when you do the math.</p>
          <p style={{fontSize:12,color:"rgba(240,236,226,0.3)",maxWidth:480,margin:"0 auto 32px",lineHeight:1.5,fontFamily:"'DM Mono',monospace"}}>
            score = (certainty/10) × intensity × people × (duration/10)</p>
          <div style={{display:"flex",justifyContent:"center",gap:12,flexWrap:"wrap"}}>
            <button style={btn1(true)}>◆ Dilemmas</button>
            <button onClick={()=>setScreen("community")} style={btn1(false)}>+ Submit a Dilemma</button>
          </div>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(280px,1fr))",gap:16}}>
          {allD.map((dd,i)=><DilemmaCard key={dd.id} d={dd} i={i} onClick={()=>start(i)}/>)}
        </div>
      </div>
    </div>
  );

  if(screen==="community") return (
    <div style={box}><style>{STYLES}</style>
      <div style={{maxWidth:600,margin:"0 auto",padding:"60px 24px"}}>
        <button onClick={()=>setScreen("menu")} style={{background:"none",border:"none",color:"rgba(240,236,226,0.5)",fontSize:14,cursor:"pointer",marginBottom:32,fontFamily:"'DM Sans',sans-serif"}}>← Back to Dilemmas</button>
        <h2 style={{fontFamily:"'Instrument Serif',Georgia,serif",fontSize:36,fontWeight:400,marginBottom:8}}>Submit a Dilemma</h2>
        <p style={{color:"rgba(240,236,226,0.5)",fontSize:14,marginBottom:32,lineHeight:1.6}}>Contribute your own ethical dilemma for future players.</p>
        <label style={{fontSize:12,fontWeight:600,color:"rgba(240,236,226,0.6)",display:"block",marginBottom:6}}>Title</label>
        <input style={fi} placeholder="e.g., The Whistleblower's Gamble" value={newDil.title} onChange={e=>setNewDil({...newDil,title:e.target.value})}/>
        <label style={{fontSize:12,fontWeight:600,color:"rgba(240,236,226,0.6)",display:"block",marginBottom:6}}>Category</label>
        <div style={{display:"flex",gap:6,marginBottom:16,flexWrap:"wrap"}}>
          {["Medicine","Business","Sci-Fi","Everyday","Other"].map(cat=>(
            <button key={cat} onClick={()=>setNewDil({...newDil,category:cat})}
              style={{padding:"6px 14px",borderRadius:20,border:`1.5px solid ${newDil.category===cat?catCol[cat]||"#2a9d8f":"rgba(255,255,255,0.1)"}`,background:newDil.category===cat?`${catCol[cat]||"#2a9d8f"}20`:"transparent",color:newDil.category===cat?catCol[cat]||"#2a9d8f":"rgba(240,236,226,0.5)",fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"'DM Sans',sans-serif"}}>{cat}</button>
          ))}
        </div>
        <label style={{fontSize:12,fontWeight:600,color:"rgba(240,236,226,0.6)",display:"block",marginBottom:6}}>Scenario</label>
        <textarea style={{...fi,minHeight:120,resize:"vertical"}} placeholder="Describe the situation..." value={newDil.scenario} onChange={e=>setNewDil({...newDil,scenario:e.target.value})}/>
        <label style={{fontSize:12,fontWeight:600,color:"rgba(240,236,226,0.6)",display:"block",marginBottom:6}}>Option A</label>
        <input style={fi} placeholder="First choice and implication" value={newDil.optionA} onChange={e=>setNewDil({...newDil,optionA:e.target.value})}/>
        <label style={{fontSize:12,fontWeight:600,color:"rgba(240,236,226,0.6)",display:"block",marginBottom:6}}>Option B</label>
        <input style={fi} placeholder="Second choice and implication" value={newDil.optionB} onChange={e=>setNewDil({...newDil,optionB:e.target.value})}/>
        <button onClick={submitDil} disabled={!newDil.title||!newDil.scenario||!newDil.optionA||!newDil.optionB}
          style={{width:"100%",padding:"14px",borderRadius:10,border:"none",background:newDil.title&&newDil.scenario?"linear-gradient(135deg,#2a9d8f,#264653)":"rgba(255,255,255,0.06)",color:newDil.title&&newDil.scenario?"#f0ece2":"rgba(240,236,226,0.3)",fontSize:15,fontWeight:600,cursor:newDil.title&&newDil.scenario?"pointer":"not-allowed",fontFamily:"'DM Sans',sans-serif",marginTop:8}}>Submit Dilemma</button>
        {comDil.length>0&&<div style={{marginTop:48}}>
          <h3 style={{fontFamily:"'Instrument Serif',Georgia,serif",fontSize:22,fontWeight:400,marginBottom:16}}>Community ({comDil.length})</h3>
          {comDil.map((dd,i)=><div key={dd.id} onClick={()=>start(DILEMMAS.length+i)} style={{background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.08)",borderRadius:12,padding:16,marginBottom:10,cursor:"pointer"}}>
            <span style={{fontSize:11,color:catCol[dd.category]||"#7209b7",fontWeight:700,letterSpacing:"0.08em",textTransform:"uppercase"}}>{dd.category} · Community</span>
            <div style={{fontSize:16,fontWeight:500,marginTop:4}}>{dd.title}</div>
          </div>)}
        </div>}
      </div>
    </div>
  );

  // ─── PLAY ─────────────────────────────────────────
  return (
    <div style={box}><style>{STYLES}</style>
      <div style={{padding:"20px 24px",borderBottom:"1px solid rgba(255,255,255,0.06)",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:12}}>
        <button onClick={()=>setScreen("menu")} style={{background:"none",border:"none",color:"rgba(240,236,226,0.5)",fontSize:14,cursor:"pointer",fontFamily:"'DM Sans',sans-serif"}}>← Exit</button>
        <div style={{display:"flex",gap:4,alignItems:"center",flexWrap:"wrap"}}>
          {STP_LABELS.map((l,i)=>(
            <div key={i} style={{display:"flex",alignItems:"center",gap:4}}>
              <button onClick={()=>i<=step&&setStep(i)} style={{padding:"5px 10px",borderRadius:16,border:"none",background:i===step?"rgba(42,157,143,0.2)":i<step?"rgba(42,157,143,0.08)":"rgba(255,255,255,0.03)",color:i===step?"#2a9d8f":i<step?"rgba(42,157,143,0.5)":"rgba(240,236,226,0.2)",fontSize:11,fontWeight:600,cursor:i<=step?"pointer":"default",fontFamily:"'DM Sans',sans-serif"}}>{l}</button>
              {i<STP_LABELS.length-1&&<div style={{width:12,height:1,background:i<step?"rgba(42,157,143,0.3)":"rgba(255,255,255,0.06)"}}/>}
            </div>))}
        </div>
      </div>

      <div style={{maxWidth:720,margin:"0 auto",padding:"40px 24px 80px"}}>
        {step===0&&<div style={{animation:"fadeUp 0.5s ease forwards"}}>
          <span style={{fontSize:11,fontWeight:700,letterSpacing:"0.1em",textTransform:"uppercase",color:"rgba(240,236,226,0.35)"}}>{d.category} Dilemma</span>
          <h2 style={{fontFamily:"'Instrument Serif',Georgia,serif",fontSize:36,fontWeight:400,margin:"12px 0 24px",lineHeight:1.2}}>{d.title}</h2>
          <p style={{fontSize:16,lineHeight:1.8,color:"rgba(240,236,226,0.75)",marginBottom:32}}>{d.scenario}</p>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16,marginBottom:40}}>
            <div style={{padding:20,background:"rgba(42,157,143,0.06)",border:"1px solid rgba(42,157,143,0.15)",borderRadius:12}}>
              <div style={{fontSize:11,fontWeight:700,color:"#2a9d8f",letterSpacing:"0.08em",marginBottom:8}}>OPTION A</div>
              <div style={{fontSize:14,lineHeight:1.5,color:"rgba(240,236,226,0.8)"}}>{d.optionA.short}</div>
            </div>
            <div style={{padding:20,background:"rgba(231,111,81,0.06)",border:"1px solid rgba(231,111,81,0.15)",borderRadius:12}}>
              <div style={{fontSize:11,fontWeight:700,color:"#e76f51",letterSpacing:"0.08em",marginBottom:8}}>OPTION B</div>
              <div style={{fontSize:14,lineHeight:1.5,color:"rgba(240,236,226,0.8)"}}>{d.optionB.short}</div>
            </div>
          </div>
        </div>}

        {step===1&&<div style={{animation:"fadeUp 0.5s ease forwards"}}>
          <h2 style={{fontFamily:"'Instrument Serif',Georgia,serif",fontSize:30,fontWeight:400,marginBottom:8}}>Who is affected?</h2>
          <p style={{color:"rgba(240,236,226,0.5)",fontSize:14,marginBottom:24,lineHeight:1.6}}>Identify all stakeholders before mapping consequences. The numbers you enter for "extent" later will matter — so think carefully about who counts.</p>
          {d.stakeholders?.length>0&&<div style={{marginBottom:24}}>
            <div style={{fontSize:11,fontWeight:700,color:"rgba(240,236,226,0.4)",letterSpacing:"0.08em",marginBottom:10}}>SUGGESTED STAKEHOLDERS</div>
            <div style={{display:"flex",flexWrap:"wrap",gap:8}}>
              {d.stakeholders.map((s,i)=><span key={i} style={{padding:"6px 14px",borderRadius:20,background:"rgba(255,255,255,0.05)",border:"1px solid rgba(255,255,255,0.08)",fontSize:13,color:"rgba(240,236,226,0.7)"}}>{s}</span>)}
            </div>
          </div>}
          <div style={{fontSize:11,fontWeight:700,color:"rgba(240,236,226,0.4)",letterSpacing:"0.08em",marginBottom:10}}>ADD YOUR OWN</div>
          <input value={newSH} onChange={e=>setNewSH(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&newSH.trim()){setCustSH([...custSH,newSH.trim()]);setNewSH("");}}} placeholder="Type a stakeholder and press Enter..."
            style={{width:"100%",background:"rgba(255,255,255,0.05)",border:"1px solid rgba(255,255,255,0.1)",borderRadius:8,padding:"10px 14px",color:"#f0ece2",fontSize:14,fontFamily:"'DM Sans',sans-serif",outline:"none",marginBottom:12,boxSizing:"border-box"}}/>
          {custSH.length>0&&<div style={{display:"flex",flexWrap:"wrap",gap:8,marginBottom:16}}>
            {custSH.map((s,i)=><span key={i} style={{padding:"6px 14px",borderRadius:20,background:"rgba(42,157,143,0.1)",border:"1px solid rgba(42,157,143,0.25)",fontSize:13,color:"#2a9d8f"}}>
              {s}<span onClick={()=>setCustSH(custSH.filter((_,j)=>j!==i))} style={{marginLeft:8,cursor:"pointer",opacity:0.5}}>×</span>
            </span>)}
          </div>}
          <div style={{marginTop:24}}>
            <div style={{fontSize:11,fontWeight:700,color:"rgba(240,236,226,0.4)",letterSpacing:"0.08em",marginBottom:10}}>NOTES (optional)</div>
            <textarea value={shNotes} onChange={e=>setShNotes(e.target.value)} placeholder="Initial thoughts..."
              style={{width:"100%",minHeight:80,background:"rgba(255,255,255,0.05)",border:"1px solid rgba(255,255,255,0.1)",borderRadius:8,padding:"12px 14px",color:"#f0ece2",fontSize:14,fontFamily:"'DM Sans',sans-serif",resize:"vertical",outline:"none",boxSizing:"border-box"}}/>
          </div>
        </div>}

        {(step===2||step===3)&&<div style={{animation:"fadeUp 0.5s ease forwards"}}>
          <h2 style={{fontFamily:"'Instrument Serif',Georgia,serif",fontSize:30,fontWeight:400,marginBottom:8}}>Consequences of Option {step===2?"A":"B"}</h2>
          <div style={{padding:16,background:step===2?"rgba(42,157,143,0.06)":"rgba(231,111,81,0.06)",border:`1px solid ${step===2?"rgba(42,157,143,0.15)":"rgba(231,111,81,0.15)"}`,borderRadius:10,marginBottom:16,fontSize:14,lineHeight:1.6,color:"rgba(240,236,226,0.75)"}}>
            {step===2?d.optionA.short:d.optionB.short}</div>
          <p style={{color:"rgba(240,236,226,0.5)",fontSize:14,marginBottom:8,lineHeight:1.6}}>
            For each consequence: classify as positive or negative, then set <strong style={{color:"rgba(240,236,226,0.7)"}}>certainty</strong> (probability multiplier), <strong style={{color:"rgba(240,236,226,0.7)"}}>intensity</strong> (per-person severity), <strong style={{color:"rgba(240,236,226,0.7)"}}>extent</strong> (actual number of people), and <strong style={{color:"rgba(240,236,226,0.7)"}}>duration</strong> (time multiplier).</p>
          <p style={{color:"rgba(240,236,226,0.4)",fontSize:13,marginBottom:24}}>Extent is a real number now — entering 100,000 vs 10 makes a 10,000× difference in the score.</p>
          {(step===2?cA:cB).map((c,i)=><ConsCard key={c.id} c={c} idx={i}
            onChange={u=>{const set=step===2?setCA:setCB;const ls=step===2?cA:cB;set(ls.map(x=>x.id===c.id?u:x));}}
            onRemove={()=>{const set=step===2?setCA:setCB;const ls=step===2?cA:cB;if(ls.length>1)set(ls.filter(x=>x.id!==c.id));}}/>)}
          <button onClick={()=>{const set=step===2?setCA:setCB;const ls=step===2?cA:cB;set([...ls,makeCons()]);}}
            style={{width:"100%",padding:14,borderRadius:10,border:"1px dashed rgba(255,255,255,0.15)",background:"transparent",color:"rgba(240,236,226,0.5)",fontSize:14,cursor:"pointer",fontFamily:"'DM Sans',sans-serif"}}
            onMouseEnter={e=>{e.target.style.borderColor="rgba(42,157,143,0.4)";e.target.style.color="#2a9d8f";}}
            onMouseLeave={e=>{e.target.style.borderColor="rgba(255,255,255,0.15)";e.target.style.color="rgba(240,236,226,0.5)";}}>
            + Add another consequence</button>
          {step===3&&cA.some(c=>c.text.trim())&&<div style={{marginTop:32}}>
            <div style={{fontSize:11,fontWeight:700,color:"rgba(240,236,226,0.4)",letterSpacing:"0.08em",marginBottom:12}}>RUNNING COMPARISON</div>
            <UBar sA={sA} sB={sB} uA={cntUnc(cA)} uB={cntUnc(cB)}/></div>}
        </div>}

        {step===4&&<div style={{animation:"fadeUp 0.5s ease forwards"}}>
          <h2 style={{fontFamily:"'Instrument Serif',Georgia,serif",fontSize:30,fontWeight:400,marginBottom:8}}>Guided Reflection</h2>
          <p style={{color:"rgba(240,236,226,0.5)",fontSize:14,marginBottom:32,lineHeight:1.6}}>Before your verdict, sit with these prompts. They surface blind spots — consequences you didn't map, stakeholders you overlooked, or assumptions in your weights.</p>
          <UBar sA={sA} sB={sB} uA={cntUnc(cA)} uB={cntUnc(cB)}/>
          {d.hiddenPrompts.map((p,i)=><div key={i} style={{marginBottom:20,padding:20,background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.08)",borderRadius:12}}>
            <p style={{fontSize:15,fontStyle:"italic",color:"rgba(240,236,226,0.8)",marginBottom:12,lineHeight:1.5}}>"{p}"</p>
            <textarea value={refAns[i]||""} onChange={e=>setRefAns({...refAns,[i]:e.target.value})} placeholder="Your thoughts..."
              style={{width:"100%",minHeight:60,background:"rgba(255,255,255,0.04)",border:"1px solid rgba(255,255,255,0.08)",borderRadius:8,padding:"10px 14px",color:"#f0ece2",fontSize:13,fontFamily:"'DM Sans',sans-serif",resize:"vertical",outline:"none",boxSizing:"border-box"}}/>
          </div>)}
        </div>}

        {step===5&&<div style={{animation:"fadeUp 0.5s ease forwards"}}>
          <h2 style={{fontFamily:"'Instrument Serif',Georgia,serif",fontSize:30,fontWeight:400,marginBottom:8}}>Your Verdict</h2>
          <p style={{color:"rgba(240,236,226,0.5)",fontSize:14,marginBottom:32,lineHeight:1.6}}>You've mapped consequences and weighted them. Make your call.</p>
          <UBar sA={sA} sB={sB} uA={cntUnc(cA)} uB={cntUnc(cB)}/>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16,marginBottom:24}}>
            {["A","B"].map(o=><button key={o} onClick={()=>setVc(o)} style={{padding:20,borderRadius:12,cursor:"pointer",transition:"all 0.2s ease",textAlign:"left",
              border:`2px solid ${vc===o?(o==="A"?"#2a9d8f":"#e76f51"):"rgba(255,255,255,0.08)"}`,
              background:vc===o?(o==="A"?"rgba(42,157,143,0.12)":"rgba(231,111,81,0.12)"):"rgba(255,255,255,0.03)"}}>
              <div style={{fontSize:11,fontWeight:700,letterSpacing:"0.08em",color:o==="A"?"#2a9d8f":"#e76f51",marginBottom:8,fontFamily:"'DM Sans',sans-serif"}}>OPTION {o}</div>
              <div style={{fontSize:14,color:"rgba(240,236,226,0.8)",lineHeight:1.4,fontFamily:"'DM Sans',sans-serif"}}>{o==="A"?d.optionA.short:d.optionB.short}</div>
              <div style={{marginTop:10,fontSize:18,fontFamily:"'DM Mono',monospace",fontWeight:700,color:o==="A"?"#2a9d8f":"#e76f51"}}>{sfmt(o==="A"?sA:sB)} utils</div>
            </button>)}
          </div>
          <div style={{marginBottom:24}}>
            <div style={{fontSize:11,fontWeight:700,color:"rgba(240,236,226,0.4)",letterSpacing:"0.08em",marginBottom:10}}>YOUR REASONING</div>
            <textarea value={vr} onChange={e=>setVr(e.target.value)} placeholder="Why this choice? Did calculus match intuition? What felt hardest?"
              style={{width:"100%",minHeight:120,background:"rgba(255,255,255,0.05)",border:"1px solid rgba(255,255,255,0.1)",borderRadius:8,padding:"14px 16px",color:"#f0ece2",fontSize:14,fontFamily:"'DM Sans',sans-serif",resize:"vertical",outline:"none",boxSizing:"border-box",lineHeight:1.6}}/>
          </div>
          {vc&&!done&&<button onClick={()=>setDone(true)} style={{width:"100%",padding:16,borderRadius:10,border:"none",background:"linear-gradient(135deg,#2a9d8f,#264653)",color:"#f0ece2",fontSize:16,fontWeight:600,cursor:"pointer",fontFamily:"'DM Sans',sans-serif"}}>Lock In Verdict</button>}
          {done&&<>
            <Results dilemma={d} cA={cA} cB={cB} sA={sA} sB={sB} vc={vc} vr={vr} custSH={custSH} refAns={refAns} shNotes={shNotes}/>
            <button onClick={()=>{reset();setScreen("menu");}} style={{marginTop:16,width:"100%",padding:14,borderRadius:10,border:"1px solid rgba(255,255,255,0.1)",background:"transparent",color:"rgba(240,236,226,0.6)",fontSize:14,fontWeight:600,cursor:"pointer",fontFamily:"'DM Sans',sans-serif"}}>← Try Another Dilemma</button>
          </>}
        </div>}

        {!(step===5&&done)&&<div style={{display:"flex",justifyContent:"space-between",marginTop:40,paddingTop:24,borderTop:"1px solid rgba(255,255,255,0.06)"}}>
          <button onClick={()=>setStep(Math.max(0,step-1))} disabled={step===0}
            style={{padding:"10px 24px",borderRadius:8,border:"1px solid rgba(255,255,255,0.1)",background:"transparent",color:step===0?"rgba(240,236,226,0.2)":"rgba(240,236,226,0.6)",fontSize:14,cursor:step===0?"default":"pointer",fontFamily:"'DM Sans',sans-serif"}}>← Back</button>
          <button onClick={()=>setStep(Math.min(5,step+1))} disabled={step===5}
            style={{padding:"10px 24px",borderRadius:8,border:"none",background:step===5?"rgba(255,255,255,0.06)":"linear-gradient(135deg,#2a9d8f,#264653)",color:step===5?"rgba(240,236,226,0.2)":"#f0ece2",fontSize:14,fontWeight:600,cursor:step===5?"default":"pointer",fontFamily:"'DM Sans',sans-serif"}}>Continue →</button>
        </div>}
      </div>
    </div>
  );
}
