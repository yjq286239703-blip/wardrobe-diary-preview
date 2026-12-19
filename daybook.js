'use strict';

function rollingLabels(){
  const first=new Date().getDay();
  return Array.from({length:7},(_,i)=>['今天','明天'][i]||'周'+'日一二三四五六'[(first+i)%7]);
}
const preferenceKey='wardrobe-preference-v2';
const tonesList=['白色','黑色','灰色','粉色','红色','黄色','棕色','蓝色','绿色','紫色'];
function loadPreference(){
  let x={};
  try{x=JSON.parse(localStorage.getItem(preferenceKey)||'{}')||{}}catch{}
  return {
    styles:styleList.filter(t=>Array.isArray(x.styles)&&x.styles.includes(t)).slice(0,4),
    color:tonesList.includes(x.color)?x.color:'',
    range:['女装','男装'].includes(x.range)?x.range:'',
    feel:[-2,2].includes(x.feel)?x.feel:0
  };
}
let preference=null,preferenceDraft=null;
function taste(){return preference??=loadPreference()}
function pieceName(i){
  const data=info[i]||{},name=data.name||sceneItems[i]?.name||names[i]||'';
  if(!data.kind&&!data.color)return name;
  return [data.color&&!name.includes(data.color[0])?data.color:'',data.kind&&!name.includes(data.kind)?data.kind:'',name].join('');
}
function colorIndex(s){
  return colorGroups.findIndex(z=>z.split('').some(k=>s.includes(k)));
}
function degreesOutside(l,d){
  const w=weatherIn(d),m=details[l];
  if(!w||l===23||l===21)return 0;
  const t=w.feels+taste().feel;
  return Math.max(0,m.min-t,t-m.max);
}
function fitsDay(l,d){
  const w=weatherIn(d);
  return !w||l===23||l===21||degreesOutside(l,d)<=3&&(!w.snowy||details[l].min<=5);
}
function closetRank(l,d,personal){
  const root=details[l],pref=taste();
  let points=likes.includes(l)?4:0;
  if(pref.styles.length)points+=root.types.filter(t=>pref.styles.includes(t)).length*7;
  if(pref.color&&outfits[l].some(i=>colorIndex(pieceName(i))===tonesList.indexOf(pref.color)))points+=7;
  if(!personal.length)return points;
  const n=Object.keys(wardrobeChoices(l,d,personal)).length,total=outfits[l].length;
  return points+38*n/total+(n===total?58:0);
}
function dayOrder(d,pool=order){
  return withCategorization(()=>rankWithinDay(d,pool));
}
function rankWithinDay(d,pool){
  const scene=sceneList[d.scene]||'通勤',range=genderFor(d),w=weatherIn(d),mine=livePhotos(d);
  const weighted=w?{...w,feels:w.feels+taste().feel}:null;
  const rank=l=>{
    const m=details[l],target=m.all.includes(scene);
    const context=(m.gender===range?0:5000)+(target?(m.sc===scene?0:w?5:10):1800);
    const climate=(fitsDay(l,d)?0:330)+penalty(l,weighted,scene);
    const index=locationOfDay(d);
    const repeat=index>0&&(s.d[index-1].plan??s.d[index-1].look)===l?7:0;
    return [l,context+climate+repeat-closetRank(l,d,mine)];
  };
  return pool.map(rank).sort((a,b)=>a[1]-b[1]).map(entry=>entry[0]);
}
function lookSequence(d=active()){
  const group=candidates(d).filter(l=>details[l].gender===genderFor(d)&&details[l].all.includes(sceneList[d.scene]));
  const suitable=group.filter(l=>fitsDay(l,d));
  return suitable.length?suitable:group;
}
function moveDaily(delta=1){
  const d=active(),group=lookSequence(),pos=group.indexOf(d.look);
  if(!group.length||group.length===1&&pos===0)return null;
  return group[pos===-1?0:(pos+delta+group.length)%group.length];
}

// The preview is disposable. Every edit is checked again before it can change a plan.
let weekDraft=null,weekMine=false;
function reservedKeys(l,d){
  return ids(l,d).map(i=>isPhoto(i)?'photo-'+i:'sample-'+publicName(i).replace(/\s/g,''));
}
function planProposal(index,blockedItems,blockedLooks,personalOnly,skipLook){
  const original=s.d[index],range=original.styleChoice||taste().range||genderFor(active());
  const weekend=[0,6].includes(new Date((stampToday()+index)*MS_DAY).getUTCDay());
  const scene=index===day||original.picked||original.lock!==null||original.scene!==0?original.scene:weekend?1:0;
  const d={...original,wxIndex:index,scene,styleChoice:range,sub:{...original.sub}};
  const pool=dayOrder(d,order.filter(l=>l!==skipLook&&details[l].gender===range&&details[l].all.includes(sceneList[scene])&&fitsDay(l,d)));
  const free=livePhotos(d).filter(i=>!blockedItems.has('photo-'+i));
  let best=null,points=-Infinity;
  for(const [rank,l] of pool.entries()){
    if(blockedLooks.has(l)&&!Object.keys(pics).length)continue;
    const v={...d,sub:{...d.sub},look:l};
    const mapping=wardrobeChoices(l,v,free);
    for(const slot of outfits[l]){
      if(v.sub[slot]===v.lock&&v.lock!=null)continue;
      if(mapping[slot]!=null)v.sub[slot]=mapping[slot];
    }
    const pieces=ids(l,v),n=pieces.filter(isPhoto).length,complete=n===pieces.length;
    if((blockedLooks.has(l)&&!complete)||personalOnly&&!complete)continue;
    if(v.lock!=null&&!pieces.includes(v.lock))continue;
    if(new Set(pieces).size!==pieces.length||!canRecommend(l,v)||reservedKeys(l,v).some(k=>blockedItems.has(k)))continue;
    const score=(complete?50:0)+n/pieces.length*12-rank-(blockedLooks.has(l)?7:0);
    if(score>points){best={l,d:v,n,index,existing:false};points=score}
  }
  return best||{l:null,index,d,existing:false,n:0,gap:gapPieces(d,pool,free)};
}
function weekReservations(entries){
  const items=new Set(),looks=new Set();
  for(const e of entries){
    if(e?.l==null)continue;
    looks.add(e.l);
    // A partial wear record only reserves the items explicitly confirmed as worn.
    if(isLogged(e.d))continue;
    for(const id of reservedKeys(e.l,e.d))items.add(id);
  }
  return {items,looks};
}
function suggestWeek(mine=false){
  return withCategorization(()=>makeWeek(mine));
}
function makeWeek(mine){
  const entries=s.d.map((d,index)=>d.plan==null?null:{l:d.plan,index,d,existing:true,n:ids(d.plan,d).filter(isPhoto).length});
  for(let i=0;i<entries.length;i++){
    if(entries[i])continue;
    const {items,looks}=weekReservations(entries);
    entries[i]=planProposal(i,items,looks,mine);
  }
  return entries;
}
function openWeek(mine=!!Object.keys(pics).length){
  if(wx.sim){endSimulation();skyOverride=null;settleChoices();render()}
  weekMine=mine;
  weekDraft=suggestWeek(mine);
  weekSheet();
}
function weekSheet(msg=''){
  const entries=weekDraft;
  if(!entries)return;
  const fresh=entries.filter(e=>!e.existing&&e.l!=null),n=fresh.length;
  const missing=entries.filter(e=>e.l===null).length;
  const dates=entries.map(({l,d,index:i,existing,n,gap})=>{
    const w=forecast(i),has=l!=null;
    const why=existing&&planProblems(d).length?'换单品':has&&!fitsDay(l,d)?'天气有变':'';
    const state=why||(existing?isLogged(d)?'已穿':'已选':!has?gap?'缺 '+gap.missing.length+' 件':'穿法':n===outfits[l].length?'已搭齐':n?'缺 '+(outfits[l].length-n)+' 件':'示例');
    const summary=has?pickedDescription(l,d):gap?'缺'+gap.missing.slice(0,2).map(id=>esc(publicName(id))).join('、')+(gap.missing.length>2?'等':''):dressingIdea(entries[i]).headline;
    const date=new Date((stampToday()+i)*MS_DAY),stamp=(date.getUTCMonth()+1)+'/'+date.getUTCDate();
    const own=has?ids(l,d).find(isPhoto):null;
    const picture=!has?(gap?.ids.length?item(gap.ids[0]):icon(w?'sky'+w.sky:'wardrobe')):own!=null?item(own):film(l,'weekLook');
    const climate=w?icon('sky'+w.sky)+w.low+'–'+w.high+'°':'';
    const cover='<span class="weekDate"><b>'+days[i]+'</b>'+stamp+'</span><span class="weekArt">'+picture+'</span>';
    const labelInfo='<span class="weekInfo"><b>'+summary+'</b><small>'+sceneList[d.scene]+(climate?' · '+climate:'')+'</small></span>';
    return '<div class="weekRow">'+btn('visitDay'+i,cover+labelInfo+'<span class="weekBadge'+(why?' warning':existing?' planned':'')+'">'+state+'</span>','weekPick',label(days[i]+stamp+'，'+summary+'，'+state))+
      (!existing&&has?btn('rerollDay'+i,icon('flip'),'reroll',label('换一套'+days[i]+'的建议')):btn('visitDay'+i,icon('next'),'reroll',label('查看'+days[i])))+'</div>';
  }).join('');
  const personal=Object.keys(pics).length;
  const lead=personal?'<div class="weekMode">'+btn('weekOnly','只用我的衣服','',sel(weekMine))+btn('weekAll','允许参考单品','',sel(!weekMine))+'</div>':'';
  const coverage=entries.filter(e=>forecast(e.index)).length;
  const notes=(!coverage?'暂无天气，按场景预排。':coverage!==7?'部分日期暂无预报。':'')+(personal?'点日期可看单品。':'当前用示例衣橱。')+'已选不变，保存不记为已穿。';
  const footer= n?btn('saveWeek','保存 '+n+' 天搭配','primary'):missing?btn(personal&&weekMine?'weekAll':'openCollection',personal&&weekMine?'看看可参考的搭配':'去搭配库选','primary'):btn('close','完成','primary');
  modal('未来一周',lead+'<p class="weekNote">'+notes+'</p><div class="weekDays">'+dates+'</div><div class="weekFoot"><p role="status">'+esc(msg||(missing?'另有 '+missing+' 天穿法建议，不自动加入计划。':'每天都可以单独调整。'))+'</p>'+footer+'</div>');
  D.classList.add('weekSheet');
}
function changeSuggestion(i){
  const target=weekDraft?.[i];
  if(!target||target.existing)return;
  const reserved=weekReservations(weekDraft.filter(e=>e!==target));
  const alternative=planProposal(i,reserved.items,reserved.looks,weekMine,target.l);
  if(alternative.l==null){weekSheet(days[i]+'暂时没有其他合适的搭配。');return}
  weekDraft[i]=alternative;weekSheet(days[i]+'换了一套，尚未保存。');
}
function visitDay(i,force=false){
  const e=weekDraft?.[i];if(!e)return;
  if(e.l==null&&!force)return openWeekIdea(i);
  if(e.existing){
    browse('day'+i);
    if(planProblems(s.d[i]).length)beginRepair();
    else if(!isLogged(s.d[i]))checklist();
  }else{
    const orig=s.d[i];
    if(orig.plan!=null)return openWeek(weekMine);
    day=i;undo=null;prior=null;skyOverride=null;
    if(e.l!=null&&canRecommend(e.l,e.d)){
      const {wxIndex,...draft}=e.d;
      s.d[i]={...draft,picked:true};
    }else{orig.scene=e.d.scene;newChoice(orig,true)}
    done('',false);
  }
  window.scrollTo(0,0);
}
function commitWeek(){
  if(!weekDraft)return;
  const proposals=weekDraft.filter(e=>!e.existing&&e.l!=null);
  if(!proposals.length)return;
  if(proposals.some(({d,l,index})=>s.d[index].plan!=null||!fitsDay(l,d)||!canRecommend(l,d))){
    weekDraft=suggestWeek(weekMine);return weekSheet('天气或衣橱有变化，请确认更新后的建议。');
  }
  record();
  for(const {d,l,index} of proposals){
    const {wxIndex,...draft}=d;
    const next={...draft,picked:true};
    selectPlan(l,next);s.d[index]=next;
  }
  weekDraft=null;
  done('已安排 '+proposals.length+' 天，未记录穿着。');
}

const prefGlyph='M3 6h6m5 0h7M3 18h11m5 0h2M3 12h2m5 0h11M9 6a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M5 12a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M14 18a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0';
function dailyHeader(d,saved){
  paths.sliders=prefGlyph;
  const heading=saved&&isLogged(d)?'今日已穿':day>1?days[day]+'穿搭':day?'明天穿什么':'今天穿什么';
  const firstTwo=days.slice(0,2).map((v,i)=>btn('day'+i,v+(s.d[i].plan!==null?'<i class="dot"></i>':''),day===i?'chosen':'',sel(day===i)+' '+label(v+(s.d[i].plan!==null?'，有穿搭计划':'')))).join('');
  const conflicts=s.d.some(d=>planProblems(d).length);
  const dates=firstTwo+btn('openWeek',icon('calendar')+'一周'+(conflicts?'<i class="dot conflict"></i>':''),day>=2?'chosen':'',label('未来一周'+(conflicts?'，计划需要调整':''))+' aria-haspopup="dialog"');
  const date=new Date((stampToday()+day)*MS_DAY);
  const full=shortDate(stampToday()+day)+' · 星期'+'日一二三四五六'[date.getUTCDay()];
  return '<div class="dayHead"><div class="dateTop"><h1>'+heading+'</h1><div class="tabs dayControl" role="group" aria-label="选择日期" data-day="'+day+'">'+dates+'</div></div><div class="dayMeta"><span class="calendarStamp">'+full+'</span>'+weatherLine()+btn('preferences',icon('sliders')+'偏好','tasteLink',label('穿搭偏好'))+'</div></div>';
}
function dailyHint(l,d,saved,tip){
  const has=Object.keys(pics).length,pieces=ids(l,d),total=pieces.length;
  const count=saved||custom(l)?pieces.filter(isPhoto).length:ownCount(l);
  const all=count===total;
  const button=saved||!has?'':btn('showMatch',icon('wardrobe')+(all?'衣橱能搭齐':count?'可搭 '+count+' 件，还差 '+(total-count)+' 件':'用我的衣服搭')+icon('next'),'matchhelp',label('用我的衣服搭，已匹配 '+count+' / '+total+' 件'));
  const preview=photoPreview(l,d),personal=!!preview&&!saved;
  const reason=personal?(all?'下方是你的实拍单品，可以直接照着拿。':'实拍和参考单品已分开标明，可点图换一件。'):saved?isLogged(d)?tip:day?days[day]+'已选好，可提前照清单拿衣服。':'选好了，拿齐后再确认实际穿过的单品。':tip;
  return '<div class="whyToday">'+weatherTip(l,reason)+button+'</div>';
}
function dailyMenu(d,l){
  return '<div class="quiet">'+(d.plan!==null?btn('restore',icon('calendar')+(planProblems(d).length?'调整原计划':isLogged(d)?'看已穿搭配':'看已选搭配')):btn('bottom',details[l].types.includes('裙装')?'想穿裤子':details[l].gender==='男装'?'换个场景':'想穿裙子'))+(custom(l)?btn('adjust','调整搭配'):btn('compare',icon('compare')+'两套对比'))+'</div>';
}
let realTiles=false;
function dailyHero(l,d){
  const logged=isLogged(d)&&chosen(),own=custom(l),flat=own&&realTiles;
  const selected=photoPreview(l,d);
  const mode=skyOverride!==null?'预览':forecast()?.sample?'模拟':'';
  const badge=(logged?'原搭配 · ':'')+(own||selected?'原搭配参考':'AI 示范');
  const share=btn('share',icon('share')+'<span>分享</span>','shareAction',label(logged?'分享原搭配':'分享这套穿搭'));
  const actions='<div class="heroActions">'+(!own?favButton(l):'')+share+'</div>';
  const body=flat?'<span class="flatlabel">我的单品</span>'+strip(l,'preview'):scenery(l,d.pose,shownSky(),true,true)+btn('zoom','','bigBtn',label('放大查看'+title[l]));
  const controls=flat?'':btn('zoom',icon('expand'),'roundPic',label('查看大图'))+(l<4&&!own?btn('poses',icon('photo')+'换姿势','poseControl'):'');
  const weather=flat?'':btn('changeSky',icon('sky'+shownSky())+(mode||'背景'),'changeSky',label('预览天气背景'));
  const labelTag=flat?'':'<span class="modelLabel">'+badge+'</span>';
  const toggle=own?btn('actualTiles',flat?'看参考模特':'看实拍单品','togglePhoto'):'';
  return '<section class="imageCol"><div class="hero '+(flat?'flat':'weatherShot')+'">'+body+labelTag+actions+controls+weather+toggle+'</div></section>';
}
function skyChoices(){
  modal('预览背景','<p>只改变展示背景，天气和推荐搭配保持不变。</p>'+skySwitch()+row('wxPanel','按天气选衣','查看当地天气，或模拟晴天、阴天、雨天和雪天。','sky0'));
  D.classList.add('skyChoices');
}
function changePhoto(){
  realTiles=!realTiles;render();
}
let sweep=null;
document.addEventListener('pointerdown',e=>{
  if(!e.target.closest('.hero .bigBtn')||!e.isPrimary||e.button!==0){sweep=null;return}
  sweep={id:e.pointerId,x:e.clientX,y:e.clientY,el:e.target};
  e.target.setPointerCapture?.(e.pointerId);
});
document.addEventListener('pointercancel',()=>sweep=null);
document.addEventListener('pointerup',e=>{
  const start=sweep;sweep=null;
  if(!start||start.id!==e.pointerId||!start.el.isConnected||D.open)return;
  const dx=e.clientX-start.x,dy=e.clientY-start.y;
  if(Math.abs(dx)<45||Math.abs(dx)<1.6*Math.abs(dy))return;
  start.el.addEventListener('click',e=>{e.stopPropagation();e.preventDefault()},{once:true});
  if(rollCalendar()||wardrobeChangesPending())return;
  const l=moveDaily(dx<0?1:-1);
  if(l==null){render();return blocked('这个场景暂时没有其他合适的搭配。')}
  undo=null;go(l);
  if(!stillMotion.matches)$('app').querySelector('.hero')?.classList.add('lookChanged');
});

function daybookAction(a,b){
  if(a==='openWeek')openWeek();
  else if(a==='weekOnly'||a==='weekAll')openWeek(a==='weekOnly');
  else if(a==='backToWeek')weekSheet();
  else if(a==='weekAdd'){addingForWeek=true;snap()}
  else if(/^chooseForDay[0-6]$/.test(a))visitDay(+a.at(-1),true);
  else if(a==='saveWeek')commitWeek();
  else if(/^visitDay[0-6]$/.test(a))visitDay(+a.at(-1));
  else if(/^rerollDay[0-6]$/.test(a))changeSuggestion(+a.at(-1));
  else if(a==='changeSky')skyChoices();
  else if(a==='actualTiles')changePhoto();
  else if(a==='preferences')openPreference();
  else if(/^pieceState[0-3]$/.test(a))chooseClosetFilter(+a.at(-1));
  else if(a==='mineLooks')showOwnLooks();
  else if(a==='filterMyLooks'){gal.personal=!gal.personal;galleryPage(true)}
  else if(/^reviewSlot\d+$/.test(a))openReview(+a.slice(10));
  else if(preferenceAction(a,b))return true;
  else if(a==='copyTemplate')copyTemplate();
  else return false;
  return true;
}

// Work on a small in-memory sample. Only the user-confirmed tags are persisted.
const photoKinds=['连衣裙','半裙','短裤','牛仔裤','长裤','西装','外套','靴子','运动鞋','凉鞋','皮鞋','衬衫','卫衣','针织衫','上衣','雨伞','帽子','围巾','包','短靴','羽绒服','大衣','风衣','冲锋衣','开衫','T恤','西裤','乐福鞋','平底鞋','运动上衣'];
function pixelTone(r,g,b){
  const top=Math.max(r,g,b),bot=Math.min(r,g,b),gap=top-bot;
  if(top<55&&gap<24)return 1;
  if(gap<16||top>214&&gap<27)return (r+g+b)/3>193?0:2;
  let hue=60*(top===r?(g-b)/gap:top===g?2+(b-r)/gap:4+(r-g)/gap);
  if(hue<0)hue+=360;
  if(hue>335||hue<13)return top>172&&bot>78?3:4;
  if(hue<51&&top<195)return 6;
  if(hue<57&&bot>154&&gap<68)return 0;
  if(hue<69)return 5;
  if(hue<172)return 8;
  if(hue<254)return 7;
  return hue>315&&top>165?3:9;
}
function smallSample(img,crop){
  const c=newCanvas(64,64),g=c.getContext('2d',{willReadFrequently:true});
  const [,x,y,w,h]=crop||[0,0,0,img.naturalWidth||img.width,img.naturalHeight||img.height];
  const f=60/Math.max(w,h);
  g.fillStyle='#fff';g.fillRect(0,0,64,64);
  g.drawImage(img,x,y,w,h,(64-w*f)/2,(64-h*f)/2,w*f,h*f);
  return g.getImageData(0,0,64,64).data;
}
function paletteOf(pixels,center=false){
  const votes=tonesList.map(()=>0);
  for(let y=4;y<60;y++)for(let x=4;x<60;x++){
    const i=4*(y*64+x),r=pixels[i],g=pixels[i+1],b=pixels[i+2];
    if(Math.min(r,g,b)>239)continue;
    const core=x>=20&&x<44&&y>14&&y<51;
    votes[pixelTone(r,g,b)]+=center?(core?5:.28):1;
  }
  const total=votes.reduce((a,b)=>a+b,0);
  return votes.map((v,i)=>[v,tonesList[i]]).filter(([v])=>v>32&&v>total*.12).sort((a,b)=>b[0]-a[0]).slice(0,3).map(t=>t[1]);
}
// The compact silhouettes below describe public catalogue still lifes only.
function photoShape(pixels){
  const pts=[];
  let l=64,r=0,u=64,b=0;
  for(let n=0;n<4096;n++){
    const i=n*4,x=n%64,y=n>>6;
    if(Math.min(pixels[i],pixels[i+1],pixels[i+2])>235)continue;
    pts.push(n);
    l=Math.min(l,x);r=Math.max(r,x);u=Math.min(u,y);b=Math.max(b,y);
  }
  const w=r-l+1,h=b-u+1;
  if(pts.length<110||w<7||h<8||pts.length>w*h*.98)return null;
  const rows=Array(10).fill(0),center=rows.slice();
  for(const n of pts){
    const y0=((n>>6)-u)*10/h,y1=y0+10/h;
    const x0=(n%64-l)/w,x1=x0+1/w;
    const weight=Math.max(0,Math.min(.6,x1)-Math.max(.4,x0))*w;
    for(let k=Math.floor(y0);k<Math.min(y1,10);k++){
      const dy=(Math.min(k+1,y1)-Math.max(k,y0))*h/10;
      rows[k]+=dy;center[k]+=dy*weight;
    }
  }
  const area=w*h/10;
  return [Math.round(Math.atan(w/h)*80),...rows.map(v=>Math.round(v/area*12)),...center.map(v=>Math.round(v/area*28))];
}
function shapeGuess(shape){
  if(!shape)return '';
  const list=Object.entries(knownShapes).map(([i,q])=>{
    const dist=q.reduce((s,x,k)=>s+Math.abs(x-shape[k])*(k===0?2.4:k>10?.64:1),0);
    return [genericPiece(+i),dist,+i];
  }).sort((a,b)=>a[1]-b[1]);
  const best=list[0];if(!best||best[1]>24)return '';
  const [kind,score,id]=best;
  const same=list.slice(0,4).filter(v=>v[0]===kind).length;
  if(score>8&&same<2&&list[1]?.[1]<score+3)return '';
  const near=publicName(id);
  if(score<=8)for(const type of photoKinds.slice(19))if(near.includes(type))return type;
  return photoKinds.includes(kind)?kind:kind==='半身裙'?'半裙':kind==='鞋子'?'皮鞋':'';
}
function tagSelect(id,title,choices,picked){
  return '<label>'+title+'<select id="'+id+'" aria-label="'+title+'"><option value="">暂不选</option>'+choices.map(s=>'<option '+(picked===s?'selected':'')+'>'+s+'</option>').join('')+'</select></label>';
}
function garmentFields(i){
  if(i!=null&&!isPhoto(i))return '';
  return '<div class="quickTags">'+tagSelect('pieceKind','品类',photoKinds,info[i]?.kind)+tagSelect('pieceColor','主色',tonesList,info[i]?.color)+'</div><p id="tagHelp" class="tagHelp">'+(i==null?'可先选品类，系统会帮你起名。':'用于搭配和搜索，可以随时修改。')+'</p>';
}
function applyPhotoTags(img,cutout){
  if(!$('pieceKind'))return;
  try{
    const pixels=smallSample(img);
    const kind=cutout?shapeGuess(photoShape(pixels)):'';
    let color=paletteOf(pixels,!cutout)[0]||'';
    // Black leather often reflects neutral grey highlights while its lining is brown.
    if(cutout&&/鞋|靴/.test(kind)&&color==='灰色'){
      const v=paletteOf(pixels);
      if(v.includes('黑色')&&v.includes('棕色'))color='黑色';
    }
    if(kind&&!$('pieceKind').dataset.manual)$('pieceKind').value=kind;
    if(color&&!$('pieceColor').dataset.manual)$('pieceColor').value=color;
    if(color||kind)$('tagHelp').textContent=kind?'按轮廓和颜色预填，可直接修改。':'按照片估计主色，选个品类就能起名。';
  }catch{}
  autoName(true);
}
function autoName(initial=false){
  const name=$('name');
  if(!name||!$('pieceKind'))return;
  const kind=$('pieceKind').value,color=$('pieceColor').value;
  const suggestion=kind?color+kind:'';
  if(!initial&&name.dataset.suggested&&name.value===name.dataset.suggested)name.value=suggestion;
  if(!name.value&&suggestion)name.value=suggestion;
  name.dataset.suggested=suggestion;
}
document.addEventListener('change',e=>{
  if(['pieceKind','pieceColor'].includes(e.target.id)){e.target.dataset.manual='yes';autoName()}
});

const knownShapes={"0":[66,3,6,8,8,9,10,10,11,6,4,5,6,6,6,6,6,6,6,2,0],"1":[61,5,8,9,10,10,11,11,12,11,4,4,6,6,6,6,6,6,6,6,1],"2":[44,8,9,9,10,10,10,11,11,11,12,6,6,6,6,6,6,6,6,6,5],"3":[55,5,6,7,8,8,9,10,10,11,10,5,6,6,6,6,6,6,6,6,6],"4":[58,4,7,8,9,10,11,12,12,11,7,0,3,4,5,6,6,6,6,5,1],"5":[70,6,7,7,7,8,8,9,11,10,6,3,4,4,4,5,6,6,6,2,0],"6":[61,5,8,9,10,10,11,11,12,11,6,5,6,6,6,6,6,6,6,6,2],"200000000":[44,5,7,9,10,11,11,12,9,8,8,6,6,6,6,6,6,6,6,6,6],"200000001":[52,5,8,8,8,7,8,9,10,11,10,6,6,5,6,6,6,6,5,4,5],"200000002":[32,9,10,11,11,11,11,11,11,10,10,6,6,6,6,6,5,4,3,3,1],"200000003":[66,2,7,7,7,8,9,10,12,11,5,1,6,6,6,6,6,6,6,6,5],"200000004":[46,5,8,9,10,11,12,12,8,9,9,6,6,6,6,6,6,6,6,6,6],"200000005":[33,9,10,11,11,11,11,10,10,11,10,6,6,6,6,6,5,3,3,3,3],"200000006":[68,2,6,7,8,8,10,11,12,10,4,0,6,6,6,6,6,6,6,6,4],"200000007":[60,3,8,9,11,11,7,6,7,7,6,6,6,6,6,6,6,6,6,6,6],"200000008":[36,6,8,9,9,9,10,10,11,11,11,5,6,6,6,6,6,6,6,6,5],"200000009":[77,2,5,7,9,11,12,11,10,7,4,0,3,6,6,6,6,6,6,6,4],"200000010":[61,4,5,7,8,9,10,11,11,12,9,6,6,6,6,6,6,6,6,6,5],"200000011":[29,10,11,12,11,10,9,8,9,6,5,6,6,6,6,6,5,3,3,1,0],"200000012":[78,3,7,8,9,10,11,11,10,7,4,3,5,6,5,5,5,5,6,6,5],"200000013":[57,4,8,9,9,10,10,11,11,12,8,6,6,6,6,6,6,6,6,6,4],"200000014":[46,1,1,4,9,10,9,10,10,10,9,0,0,0,4,6,5,6,6,5,6],"200000015":[41,6,8,8,9,9,10,10,11,11,11,6,6,6,6,6,6,6,6,5,5],"200000016":[77,1,6,9,10,11,11,11,10,7,3,0,4,6,6,6,6,6,6,6,4],"200000017":[58,6,9,10,10,11,11,11,9,4,3,5,6,6,6,6,6,6,3,0,0],"200000018":[55,4,5,6,7,8,9,10,11,12,8,5,6,6,6,6,6,6,6,6,5],"200000019":[76,1,5,8,9,11,11,12,10,6,4,1,4,6,6,6,6,6,6,6,3],"200000020":[62,5,9,11,12,10,7,7,8,8,8,3,6,6,6,6,6,6,6,6,6],"200000021":[42,6,7,8,9,9,9,10,11,11,10,6,6,6,6,5,4,4,4,4,4],"200000022":[77,1,4,7,10,11,12,11,9,6,3,0,2,5,6,6,6,6,6,6,3],"200000023":[46,1,4,5,5,6,7,8,10,11,10,0,4,6,6,6,6,6,6,6,6],"200000024":[79,3,5,6,7,10,12,12,11,9,6,5,6,6,6,6,6,6,6,6,6],"200000025":[72,2,8,10,10,10,10,10,10,9,4,0,4,6,6,6,6,6,6,5,1],"200000026":[74,3,6,4,5,9,11,12,10,7,4,4,5,2,4,6,6,6,6,6,5],"200000027":[44,5,8,9,10,11,12,9,8,9,8,6,6,6,6,6,6,6,6,6,5],"200000028":[52,3,7,9,10,10,10,10,11,11,6,6,6,6,6,6,6,6,6,6,2],"200000029":[40,6,8,8,9,9,10,11,11,11,12,6,6,6,6,6,6,6,6,6,6],"200000030":[66,2,6,7,7,8,9,10,11,11,6,1,6,6,6,6,6,6,6,6,5],"200000031":[48,4,7,8,9,11,11,9,8,9,8,6,6,6,6,6,6,6,6,6,6],"200000032":[56,5,8,9,8,8,9,10,11,12,7,5,6,6,6,6,6,6,6,6,4],"200000033":[29,10,11,12,11,10,9,8,9,7,6,6,6,6,6,4,3,1,1,0,0],"200000034":[49,9,8,8,8,8,7,8,9,10,8,6,6,6,6,6,6,6,6,6,6],"200000035":[46,5,6,9,10,11,12,11,8,8,8,6,6,6,6,6,6,6,6,6,6],"200000036":[56,4,5,6,8,10,10,11,12,12,10,6,6,6,6,6,6,6,6,6,6],"200000037":[35,8,9,10,10,10,11,11,11,12,10,6,6,6,6,6,6,6,6,6,5],"200000038":[72,4,7,8,9,10,11,12,12,9,5,5,6,6,6,6,6,6,6,6,5],"200000039":[56,4,5,7,8,9,10,11,11,12,9,6,6,6,6,6,6,6,6,6,5],"200000040":[66,4,7,8,9,10,11,12,12,12,10,5,6,6,6,6,6,6,6,6,6],"200000041":[33,9,10,11,11,10,10,11,11,11,10,6,6,6,5,3,3,2,2,2,2],"200000042":[74,2,6,8,8,9,11,12,12,10,5,3,5,6,6,6,6,6,6,6,5],"200000043":[55,4,9,10,11,11,12,12,12,12,9,6,6,6,6,6,6,6,6,6,5],"200000044":[55,3,7,9,9,10,11,11,11,11,9,5,6,5,5,6,6,6,6,5,6],"200000045":[31,11,12,12,12,12,11,11,10,10,9,6,6,6,6,5,3,2,1,1,1],"200000046":[76,2,6,8,9,10,11,12,10,7,3,1,6,6,6,6,6,6,6,6,4],"200000047":[61,4,8,10,11,12,9,7,7,7,7,6,6,6,6,6,6,6,6,6,6],"200000048":[34,11,11,12,12,11,10,10,10,10,10,6,6,6,6,4,3,1,1,1,1],"200000049":[82,2,6,7,8,9,10,10,10,8,4,3,5,6,5,3,4,4,6,6,5],"200000050":[52,4,8,9,10,10,11,12,9,8,9,6,6,6,6,6,6,6,6,6,6],"200000051":[57,3,7,9,10,10,11,12,12,12,9,6,6,6,6,6,6,6,6,6,4],"200000052":[33,11,11,12,12,12,11,11,10,10,9,6,6,6,6,5,4,3,1,1,1],"200000053":[70,1,6,7,8,9,10,12,12,9,4,0,5,6,6,6,6,6,6,6,4],"200000054":[62,4,5,7,9,10,10,11,12,12,8,6,6,6,6,6,6,6,6,6,5],"200000055":[66,4,7,8,10,10,11,12,12,12,9,5,6,6,6,6,6,6,6,6,6],"200000056":[37,10,11,11,12,12,11,11,11,11,8,6,6,6,6,6,5,4,4,3,2],"200000057":[72,3,7,7,8,9,11,12,12,9,4,4,6,6,6,6,6,6,6,6,4],"200000058":[64,2,6,8,8,9,9,10,11,12,8,5,6,6,6,6,6,6,6,6,6],"200000059":[49,5,7,7,8,9,9,10,11,12,9,6,6,6,6,6,6,6,6,6,6],"200000060":[77,2,5,7,9,11,11,11,10,7,4,0,3,5,6,6,6,6,6,6,4],"200000061":[35,8,8,8,7,9,10,10,10,11,11,5,6,6,6,6,6,6,6,6,6],"200000062":[81,2,7,12,12,12,12,12,12,12,11,4,5,6,6,6,6,6,6,6,6],"200000063":[76,2,3,4,6,9,10,11,10,7,3,1,2,3,4,6,6,6,6,6,3],"200000064":[60,3,7,8,9,10,10,11,11,7,6,6,6,6,6,6,6,6,6,6,6],"200000065":[45,5,8,6,7,10,9,9,9,11,10,1,6,4,3,6,6,6,5,6,6],"200000066":[75,8,8,9,10,10,11,11,12,12,6,5,6,6,6,6,6,6,6,6,5],"200000067":[78,3,7,9,10,11,11,10,10,6,3,3,6,6,6,6,5,5,5,6,4],"200000068":[63,3,7,8,8,9,10,10,11,12,8,5,6,6,6,6,6,6,6,6,6],"200000069":[39,8,9,9,10,10,10,11,11,11,11,6,6,6,6,6,6,6,6,5,4],"200000070":[79,4,7,10,11,12,12,11,9,6,4,3,6,6,6,6,6,6,6,6,5],"200000071":[60,5,9,9,10,10,10,11,11,7,4,6,6,6,6,6,6,6,6,3,0],"200000072":[54,3,8,9,10,10,11,11,12,12,7,5,6,6,5,6,6,6,6,6,4],"200000073":[42,9,11,12,12,12,12,11,11,11,11,6,6,6,6,6,6,6,6,6,6],"200000074":[74,1,4,7,8,9,10,11,11,8,3,1,3,5,6,6,6,6,6,6,4],"200000075":[57,4,6,8,9,10,10,11,11,11,10,6,6,6,6,6,6,6,6,6,5],"200000076":[35,10,10,11,11,11,10,9,10,10,9,6,6,6,5,4,3,2,2,2,1],"200000077":[74,4,7,8,8,10,11,12,12,8,5,5,6,6,6,6,6,6,6,6,5],"200000078":[38,8,10,7,6,7,9,9,10,12,11,6,6,6,6,6,6,6,6,6,6],"200000079":[81,1,5,7,8,8,8,10,10,8,5,1,5,6,5,3,3,2,4,6,5],"200000080":[58,6,10,11,10,7,7,7,7,8,7,4,6,6,6,6,6,6,6,6,6],"200000081":[72,7,9,10,11,11,11,12,12,10,6,4,6,6,6,6,6,6,6,6,5],"200000082":[78,3,7,9,9,10,12,12,11,8,4,4,6,6,6,6,6,6,6,6,5],"200000083":[61,5,9,11,12,10,7,7,7,7,7,5,6,6,6,6,6,6,6,6,6],"200000084":[69,7,9,9,10,11,11,12,12,11,7,4,6,6,6,6,6,6,6,6,5],"200000085":[79,2,6,8,9,10,11,12,11,7,4,3,5,6,5,5,6,5,6,6,5],"200000086":[59,4,5,7,9,9,10,11,11,11,8,6,6,6,6,6,6,6,6,6,5],"200000087":[36,10,11,12,12,11,11,10,10,10,9,6,6,6,6,4,3,2,2,1,1],"200000088":[72,2,7,7,8,9,11,12,12,9,4,3,6,6,6,6,6,6,6,6,5],"200000089":[64,3,6,8,9,10,10,11,12,9,6,5,6,6,6,6,6,6,6,6,5],"200000090":[63,5,8,10,12,11,8,7,7,7,7,5,6,6,6,6,6,6,6,6,6],"200000091":[41,8,9,10,11,12,12,12,12,11,8,6,6,6,6,6,6,6,6,5,3],"200000092":[79,2,7,9,10,11,12,12,10,7,3,2,6,6,6,6,6,6,6,6,5],"200000093":[58,4,5,7,9,10,10,11,12,12,11,6,6,6,6,6,6,6,6,6,6],"200000094":[74,3,6,8,9,9,10,10,11,10,6,3,6,6,6,6,6,6,6,6,5],"200000095":[33,10,12,12,12,12,11,11,11,10,9,6,6,6,6,5,3,3,2,2,1],"200000096":[73,3,7,8,9,10,11,12,12,9,3,4,6,6,6,6,6,6,6,6,5],"200000097":[55,3,7,8,7,9,7,7,7,8,5,5,6,4,1,5,6,6,6,5,4],"200000098":[54,5,7,8,8,9,10,10,11,12,10,6,6,6,6,6,6,6,6,6,6],"200000099":[76,3,5,5,5,7,10,11,11,8,5,4,4,2,3,5,5,5,6,6,5],"200000100":[63,4,7,8,9,10,10,11,12,12,6,5,6,6,6,6,6,6,6,6,2],"200000101":[45,1,5,7,10,9,9,9,10,11,11,0,1,4,6,6,6,6,6,6,6],"200000102":[40,8,8,9,8,7,8,9,11,11,12,6,6,6,5,4,3,4,5,6,6],"200000103":[72,5,7,7,8,9,9,11,12,10,5,5,6,6,6,6,6,6,6,6,5],"200000104":[62,5,8,9,9,10,11,11,12,12,5,5,6,6,6,6,6,6,6,6,2],"200000105":[55,6,7,7,8,9,9,10,11,12,11,6,6,6,6,6,6,6,6,6,6],"200000106":[44,8,9,9,8,7,7,7,8,10,8,6,6,6,6,6,6,6,6,6,6],"200000107":[48,2,2,2,2,2,4,11,12,12,11,2,0,0,0,0,0,5,6,6,6],"200000108":[61,5,7,8,9,9,10,11,12,12,8,6,6,6,6,6,6,6,6,6,4],"200000109":[35,9,11,12,12,12,12,12,11,11,9,6,6,6,6,6,5,5,4,4,2],"200000110":[74,3,7,8,9,9,10,10,11,10,6,3,6,6,6,6,6,6,6,6,5],"200000111":[78,1,5,8,9,10,11,12,10,6,3,1,4,6,5,5,5,5,5,6,3]};

let pieceState=0;
const closetViews=['全部','可穿','在洗','近 7 天穿过'];
function filterPieces(found){
  buildWearIndex();
  return found.filter(i=>!pieceState||isPhoto(i)&&(pieceState===1?available(i):pieceState===2?s.laundry.includes(i):wearIndex.get(i)>stampToday()-ROTATION_DAYS));
}
function wardrobeBar(){
  if(!Object.keys(pics).length)return '';
  return '<div class="wardrobeFilter" role="group" aria-label="筛选我的衣物">'+closetViews.map((name,j)=>btn('pieceState'+j,name,'',sel(j===pieceState))).join('')+'</div>';
}
function wardrobeIntro(){
  const total=Object.keys(pics).length;
  if(!total)return '<div class="smallStart">'+icon('wardrobe')+'<div><strong>先拍一套常穿的</strong><p>一件上衣、一条下装和一双鞋就可以开始，其他的慢慢加。</p></div></div>';
  if(pieceState)return '';
  const n=livePhotos().length;
  return '<div class="closetSummary"><b>我的衣服 · '+total+' 件</b>'+btn('mineLooks','可穿 '+n+' 件 · 看搭配'+icon('next'),'plainlink')+'</div>';
}
function galleryOwn(l){
  return !gal.personal||canRecommend(l)&&ownCount(l)===outfits[l].length&&fitsDay(l,active());
}
function galleryChoices(){
  if(!Object.keys(pics).length)return '';
  return btn('filterMyLooks',icon('wardrobe')+'我的衣橱能搭齐','ownOnly',sel(gal.personal));
}
function showOwnLooks(){
  if(view==='social')exitWall(true);
  showGallery(true);
  gal.personal=true;galleryPage(true);
}
function chooseClosetFilter(n){
  pieceState=n;
  D.querySelectorAll('.wardrobeFilter button').forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===n)));
  results();
}
// Show proposed pieces before they can be committed. Existing plans stay untouched.
function photoPreview(l,d=active()){
  if(!Object.keys(pics).length||l==null||d.plan===l||custom(l,d)||d.lock!==null)return null;
  const suggested=suggestions(l,d);
  return Object.keys(suggested).length?suggested:null;
}
function dailyStrip(l,d){
  const map=photoPreview(l,d);
  if(!map)return strip(l);
  return '<div class="products matched" style="--cols:'+Math.max(3,outfits[l].length)+'">'+outfits[l].map(slot=>{
    const mine=map[slot],i=mine??slot;
    const badge=mine==null?'参考':code(i);
    const inner='<span class="box">'+item(i)+'</span><span class="nm">'+nm(i)+'</span><span class="sku">'+badge+'</span>';
    return btn('reviewSlot'+slot,inner,'product',label('调整'+nm(i)+' '+badge));
  }).join('')+'</div>';
}
function openReview(slot){
  const l=active().look;
  if(!outfits[l]?.includes(slot))return;
  gal.focus=l;detailSet=[l];draftMapping=suggestions(l);
  pairSheet(slot);
}
function assignShown(l,d){
  const map=photoPreview(l,d);
  if(!map)return fillExactPlan(l,d);
  const snapshot=Array.from(document.querySelectorAll('.choices .matched .sku'),n=>n.textContent);
  if(outfits[l].some((slot,i)=>snapshot[i]!== (map[slot]==null?'参考':code(map[slot])))){
    render();return null;
  }
  Object.assign(d.sub,map);return true;
}

const swatches=['#f5f2e8','#282a2d','#999c9f','#e5b8c4','#a84343','#e7c361','#99735a','#597c9f','#69947b','#9482b6'];
let referencePreview='',referenceURL='',refJob=0;
function dropReference(){
  refJob++;
  if(referenceURL)URL.revokeObjectURL(referenceURL);
  referenceURL='';referencePreview='';
}
function openPreference(){
  dropReference();
  preferenceDraft=structuredPreference(taste());
  preferenceSheet();
}
function structuredPreference(p){return {...p,styles:[...p.styles]}}
function preferenceSheet(msg=''){
  const p=preferenceDraft;
  const group=(key,options,curr)=>'<div class="prefOptions">'+options.map((t,i)=>btn(key+i,t,'',sel(curr===i))).join('')+'</div>';
  const picks=styleList.map((t,i)=>btn('prefStyle'+i,t,'styleKey',sel(p.styles.includes(t)))).join('');
  const colors=tonesList.map((t,i)=>btn('prefColor'+i,'<i style="background:'+swatches[i]+'"></i>','swatch',sel(p.color===t)+' '+label(t)+' title="'+t+'"')).join('');
  const file='<label class="prefPhoto">'+(referencePreview?'<img alt="风格参考图" src="'+referencePreview+'">':icon('albums'))+'<span><b>'+(referencePreview?'再选一张参考图':'从喜欢的穿搭图取色')+'</b><small>仅在本机提取色系，照片不保存</small></span>'+icon('next')+'<input id="referenceFile" type="file" accept="image/*" aria-label="选择喜欢的穿搭图"></label>';
  modal('穿搭偏好','<div class="prefBody"><div class="prefRow"><b>常看款式</b>'+group('prefRange',['跟随选择','女装','男装'],['','女装','男装'].indexOf(p.range))+'</div>'+
    '<div class="prefRow"><b>体感</b>'+group('prefFeel',['怕冷','适中','怕热'],[-2,0,2].indexOf(p.feel))+'</div>'+
    '<div><b>喜欢的单品</b><small>最多 4 种</small><div class="prefTags">'+picks+'</div></div>'+
    '<div>'+file+'<div class="prefMeta"><b>偏爱色系</b><small>'+(p.color||'不限定')+'</small></div><div class="swatchList">'+colors+'</div></div></div>'+
    '<p class="preferenceNotice" id="refNote" role="status">'+esc(msg||'只调整推荐顺序，不改变已选搭配。')+'</p>'+
    '<div class="actions prefActions">'+btn('prefReset','重置','secondary')+btn('prefSave','应用偏好','primary')+'</div>');
  D.classList.add('preferencesSheet');
  $('referenceFile').onchange=async e=>{
    const file=e.target.files?.[0];if(!file)return;
    if(!file.type.startsWith('image/')||file.size>25*1024*1024){$('refNote').textContent='请选择小于 25 MB 的照片。';return}
    dropReference();const seq=refJob;
    referenceURL=URL.createObjectURL(file);
    try{
      const im=await getImageAsset(referenceURL);
      if(seq!==refJob||!e.target.isConnected)return;
      const palette=paletteOf(smallSample(im),true);
      const c=newCanvas(72,72),edge=Math.min(im.width,im.height);
      c.getContext('2d').drawImage(im,(im.width-edge)/2,(im.height-edge)/2,edge,edge,0,0,72,72);
      referencePreview=c.toDataURL('image/jpeg',.82);
      p.color=palette[0]||'';
      preferenceSheet(p.color?'取到了'+palette.join('、')+'，可以点色块改选。':'未分辨出主色，可以手动选择。');
    }catch{if(seq===refJob&&$('refNote'))$('refNote').textContent='这张图片无法读取，请换一张。'}
    finally{if(seq===refJob&&referenceURL){URL.revokeObjectURL(referenceURL);referenceURL=''}}
  };
}
function preferenceAction(a,b){
  const p=preferenceDraft;
  if(!p||!D.classList.contains('preferencesSheet'))return false;
  if(a==='prefSave'){
    preference=structuredPreference(p);
    let stored=true;
    try{localStorage.setItem(preferenceKey,JSON.stringify(preference))}catch{stored=false}
    endSimulation();skyOverride=null;
    for(const d of s.d){
      if(d.plan!=null||d.lock!==null||custom(d.look,d))continue;
      if(preference.range)d.styleChoice=preference.range;
      const current=preferredFor(d,d.scene)??candidates(d).find(l=>details[l].gender===genderFor(d));
      if(current!=null){
        d.look=current;d.picked=false;
        if(!details[current].all.includes(sceneList[d.scene]))d.scene=sceneList.indexOf(details[current].sc);
      }
    }
    dropReference();preferenceDraft=null;undo=null;prior=null;done(stored?'':'偏好只在本次打开时生效。');
    announce(stored?'穿搭偏好已应用。':'当前浏览器无法保存偏好。');return true;
  }
  if(a==='prefReset'){
    dropReference();preferenceDraft={styles:[],color:'',feel:0,range:''};preferenceSheet('已重置，点应用偏好后生效。');return true;
  }
  const m=/^pref(Style|Color|Range|Feel)(\d+)$/.exec(a);if(!m)return false;
  const n=+m[2],value=styleList[n];
  if(m[1]==='Style'){
    if(p.styles.includes(value))p.styles=p.styles.filter(v=>v!==value);
    else if(p.styles.length>=4){$('refNote').textContent='已选 4 种，再点一次可以取消。';return true}
    else p.styles.push(value);
  }
  if(m[1]==='Range')p.range=['','女装','男装'][n];
  if(m[1]==='Feel')p.feel=[-2,0,2][n];
  if(m[1]==='Color')p.color=p.color===tonesList[n]?'':tonesList[n];
  const y=D.scrollTop,bodyY=D.querySelector('.sheetBody')?.scrollTop||0;
  preferenceSheet();D.scrollTop=y;D.querySelector('.sheetBody').scrollTop=bodyY;
  if(b===document.activeElement)D.querySelector('[data-act="'+a+'"]')?.focus({preventScroll:true});
  return true;
}
document.addEventListener('close',e=>{
  if(e.target.id==='sheet'&&!e.target.open){dropReference();preferenceDraft=null;weekDraft=null;addingForWeek=false}
},true);

// Only a catalogue index travels in the link. It cannot contain uploaded pictures,
// local IDs, names, locations, weather, private text or generated previews.
const publicWardrobe='https://yjq286239703-blip.github.io/wardrobe-diary-preview/';
function templateHref(l){
  return Number.isInteger(l)&&order.includes(l)?publicWardrobe+'#look='+l:'';
}
function sharedTemplate(){
  const m=/^#look=(0|[1-9]\d?)$/.exec(location.hash);
  if(!m||!order.includes(+m[1]))return false;
  const l=+m[1];
  history.replaceState({page:'home'},'',location.href.split('#')[0]);
  detailSet=[l];galleryPick(l);
  const dest=D.querySelector('.dinfo');
  if(dest)dest.insertAdjacentHTML('afterbegin','<p class="friendLook">'+icon('wardrobe')+'朋友分享的搭配灵感</p>');
  const action=D.querySelector('[data-act="useMy"]');
  if(action){action.innerHTML='用我的衣橱搭'+icon('next');action.classList.add('personalCopy')}
  announce('朋友分享了'+title[l]+'，可以用自己的衣服搭。');
  return true;
}
async function copyTemplate(){
  const c=composition;if(!c)return;
  const url=templateHref(c.l);if(!url)return;
  try{
    await navigator.clipboard.writeText(url);
    if(composition===c)shareInfo('已复制示例链接，朋友打开后能用自己的衣橱搭。');
  }catch{
    if(composition!==c||!$('shareInfo'))return;
    const input=document.createElement('input');input.value=url;input.readOnly=true;
    input.className='templateInput';input.setAttribute('aria-label','可复制的搭配链接');
    $('shareInfo').replaceChildren('长按复制示例链接。',input);input.select();
  }
}
function friendLink(c){
  const note=c.own||c.kind==='photo'?'只发原版示例，不含实拍和私人物品':'朋友打开后，能用自己的衣橱搭';
  return btn('copyTemplate',icon('copy')+'<span><b>复制搭配链接</b><small>'+note+'</small></span>'+icon('next'),'templateAction');
}
window.addEventListener('hashchange',()=>{if(wearReady&&location.hash.startsWith('#look='))sharedTemplate()});

// Rank exact matches ahead of variants. Similar basics are allowed in everyday
// settings, never as an automatic substitute for weather or sports equipment.
const basicScenes=new Set(['通勤','休闲','校园','聚会','旅行','约会','度假']);
function pairScore(wanted,actual,d,l){
  const direct=score(wanted,actual);
  if(direct)return direct;
  if(!basicScenes.has(sceneList[d.scene])||!basicScenes.has(details[l]?.sc))return 0;
  const a=catOf(wanted),b=catOf(actual);
  if(/礼服|防水|徒步|羽绒|保暖|冲锋|居家|跑步|运动|礼裙|内搭|背心|吊带|打底|高跟|短裤|拖鞋/.test(wanted+actual))return 0;
  if([3,4].includes(a)&&[3,4].includes(b))return 27;
  if([8,10].includes(a)&&[8,10].includes(b)&&!weatherIn(d)?.snowy&&!/皮鞋/.test(actual))return 22;
  if([11,14].includes(a)&&[11,14].includes(b)&&!/(盘扣|中式|保暖)/.test(actual))return 20;
  return 0;
}
function wardrobeChoices(l,d,own=livePhotos(d)){
  const previous=d.sub,used=new Set(),proposed={};
  if(!own.length)return proposed;
  for(const slot of outfits[l]){
    const id=previous[slot];
    if(own.includes(id)&&!used.has(id)){proposed[slot]=id;used.add(id)}
  }
  const sorted=[];
  for(const slot of outfits[l]){
    if(proposed[slot]!=null)continue;
    const name=pieceName(slot);
    for(const i of own){
      if(used.has(i))continue;
      const value=pairScore(name,pieceName(i),d,l);
      if(value>0&&matchesPurpose(slot,i,d))sorted.push({slot,i,value});
    }
  }
  // A direct match must not be used up by an earlier merely similar slot.
  sorted.sort((a,b)=>b.value-a.value);
  for(const {slot,i} of sorted){
    if(!used.has(i)&&proposed[slot]==null){proposed[slot]=i;used.add(i)}
  }
  return proposed;
}
function profileOf(i){
  const name=$('name').value.trim(),kind=$('pieceKind')?.value||'',color=$('pieceColor')?.value||'';
  const named=catOf(name),tone=colorIndex(name);
  const manualName=name!==$('name').dataset.suggested;
  if(i!=null&&!isPhoto(i))return {};
  return {
    kind:manualName&&named>=0&&named!==catOf(kind)&&!$('pieceKind')?.dataset.manual?'':kind,
    color:manualName&&tone>=0&&!$('pieceColor')?.dataset.manual?tonesList[tone]:color
  };
}
function localCaption(l,d){
  if(custom(l,d))return '我的'+sceneList[d.scene]+'搭配';
  const preview=photoPreview(l,d);
  return preview?sceneList[d.scene]+' · 我的衣橱搭配':title[l];
}
function issueBanner(){
  const indices=s.d.map((d,i)=>i>1&&planProblems(d).length?i:0).filter(Boolean);
  if(!indices.length)return '';
  return btn('openWeek',icon('calendar')+'<span>'+indices.map(i=>days[i]).join('、')+'的搭配有衣物不可用</span>'+icon('next'),'planWarning');
}
let classifications=null;
function withCategorization(fn){
  if(classifications)return fn();
  classifications=new Map();
  try{return fn()}finally{classifications=null}
}
function categoryOnce(name){
  if(!classifications)return classifyName(name);
  if(!classifications.has(name))classifications.set(name,classifyName(name));
  return classifications.get(name);
}
function pickedDescription(l,d){
  const own=ids(l,d).filter(isPhoto);
  if(!own.length)return title[l];
  return own.slice(0,2).map(i=>nm(i)).join('、')+(own.length>2?' 等'+own.length+'件':'');
}

if(document.querySelector('link[rel="icon"]')?.href.startsWith('data:'))document.body.dataset.offline='single';

// A style idea carries no garment IDs. It can never be saved as an actual outfit.
const styleIdeas={
  frost:[
    ['长羽绒服和羊毛围巾','保暖内搭、加绒长裤、防滑短靴'],
    ['连帽羽绒服配直筒裤','高领毛衣、加绒直筒裤、保暖靴'],
    ['深色羽绒服配浅色针织','贴身保暖层、浅色毛衣、厚长裤、短靴'],
    ['短款羽绒服和暖色围巾','保暖内搭、厚针织、加绒高腰裤、保暖靴'],
    ['长款羽绒服配同色长裤','薄绒打底、高领针织、加绒长裤、短靴'],
    ['羽绒服叠穿拉链抓绒','保暖打底、束脚厚裤、防滑保暖鞋'],
    ['高领羽绒服配针织帽','保暖打底、厚毛衣、加绒裤、雪地靴']
  ],
  cold:[
    ['呢大衣配高领针织','保暖内搭、直筒长裤、短靴'],
    ['轻羽绒配灯芯绒长裤','圆领针织、围巾、厚底鞋'],
    ['毛呢外套配深色长裤','高领针织、保暖袜、皮靴'],
    ['短棉服叠穿卫衣','薄保暖层、直筒牛仔裤、短靴'],
    ['长大衣配同色针织','打底衫、加厚西裤、皮鞋'],
    ['绗缝外套配直筒牛仔裤','摇粒绒、针织帽、厚底鞋'],
    ['立领棉服配针织围巾','打底衫、加厚长裤、保暖短靴']
  ],
  mild:[
    ['短风衣配直筒裤','薄针织、乐福鞋'],
    ['针织开衫配牛仔裤','素色内搭、平底鞋'],
    ['轻西装配浅色内搭','九分长裤、乐福鞋'],
    ['衬衫叠穿细针织','直筒长裤、皮鞋'],
    ['短夹克配宽腿裤','圆领上衣、小白鞋'],
    ['薄外套配深色牛仔裤','条纹上衣、帆布鞋'],
    ['素色开衫配浅色休闲裤','圆领内搭、轻便鞋']
  ],
  sun:[
    ['浅色衬衫配薄长裤','透气内搭、轻便平底鞋'],
    ['短袖配直筒牛仔裤','薄底帆布鞋、遮阳帽'],
    ['亚麻衬衫配九分裤','浅色休闲鞋、帆布袋'],
    ['针织短袖配薄西裤','平底鞋、轻便通勤包'],
    ['白色短袖配宽松长裤','薄衬衫、小白鞋'],
    ['条纹短袖配浅色裤','透气鞋、遮阳帽'],
    ['短袖衬衫配休闲裤','薄底平底鞋、遮阳用品']
  ]
};
function dressingIdea(entry){
  const {index,d}=entry,w=forecast(index),scene=sceneList[d.scene];
  const t=w?w.feels+taste().feel:null;
  const group=!w?'mild':w.snowy||t<=1?'frost':t<12?'cold':t<23?'mild':'sun';
  const pick=styleIdeas[group][index];
  let headline=pick[0],parts=pick[1],note=w?'可按实际体感调整厚度。':'暂无预报，上衣选可增减的层次。';
  if(scene==='运动'||scene==='户外'){
    headline=group==='frost'?'保暖外层叠穿抓绒':group==='sun'?'速干短袖配透气长裤':'轻量外套配速干内搭';
    parts=group==='frost'?'排汗打底、保暖运动裤、防滑鞋、手套':'弹力运动裤、运动鞋';
  }
  if(scene==='居家'){headline='柔软套头衫配居家裤';parts='透气内搭、柔软长裤、室内鞋';note='按室温选厚度。'}
  else if(w?.snowy||group==='frost')note=(w?.snowy?'有雪，选防滑鞋。':'体感偏冷。')+'出门带上手套和围巾。';
  else if(w?.wet){headline=group==='cold'?'防雨外套叠穿厚针织':'防雨外层配九分裤';parts=group==='cold'?'保暖打底、长裤、耐湿短靴':'轻薄上衣、耐湿防滑鞋';note='雨天避免拖地裤脚，记得带伞。'}
  else if(w?.largeGap)note='早晚温差大，外套选方便穿脱的款式。';
  else if(group==='sun')note='优先选轻薄透气的材质，进空调房可搭一件薄衫。';
  return {headline,parts,note,group};
}
function gapPieces(d,pool,free){
  if(!Object.keys(pics).length||!pool.length)return null;
  let best=null;
  for(const l of pool){
    const matches=wardrobeChoices(l,{...d,sub:{}},free);
    const ids=Object.values(matches);
    const missing=outfits[l].filter(slot=>matches[slot]==null);
    if(missing.length&&(!best||missing.length<best.missing.length||missing.length===best.missing.length&&ids.length>best.ids.length)){
      best={l,ids,missing};
    }
  }
  return best?.ids.length?best:null;
}
function openWeekIdea(i){
  const e=weekDraft?.[i];if(!e||e.l!=null)return;
  const {headline,parts,note}=dressingIdea(e),w=forecast(i),g=e.gap;
  const dateTitle=shortDate(stampToday()+i)+' · '+days[i];
  const sub=sceneList[e.d.scene]+(w?'　'+esc(wxSummary(w)):'　暂无天气');
  const why=g?'按未排用的实拍估算，可以补拍缺少的单品。':'可用单品暂时凑不齐，这套穿法仅供参考。';
  const detail=g?'<div class="ideaPieces"><b>衣橱还差</b><p>'+g.missing.map(id=>esc(publicName(id))).join('、')+'</p>'+
    (g.ids.length?'<b>可用的实拍</b><p>'+g.ids.map(id=>code(id)+' '+nm(id)).join('、')+'</p>':'')+'</div>':'';
  const heading=g?title[g.l]+' · 参考':headline;
  const assemble=g?tips[g.l]:parts;
  modal(dateTitle,'<div class="ideaHero">'+icon(w?'sky'+w.sky:'wardrobe')+'<span>'+sub+'</span><h3>'+heading+'</h3><p>'+assemble+'</p><small>'+note+'</small></div>'+detail+
    '<p class="ideaNotice">'+why+' 这条建议不会加入拿衣清单。</p>'+
    '<div class="actions">'+btn('backToWeek','返回一周','secondary')+btn('chooseForDay'+i,'给这天选衣','primary')+'</div>'+
    btn('weekAdd',icon('photo')+'补录衣服','plainlink addForWeek'));
  D.classList.add('weekIdea');
}
let addingForWeek=false;
