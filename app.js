'use strict';
const $=id=>document.getElementById(id),D=$('sheet');
const paths={ward:'M4 21V4q0-2 2-2h12q2 0 2 2v17H4Zm8-19v19M9 10v3m6-3v3M6 21v1m12-1v1',sun:'M9 3V1m-6 5L2 5m13 1 1-1M4 13a6 6 0 1 1 11-5M9 21a4 4 0 1 1 .5-8A5.5 5.5 0 0 1 20 15a3 3 0 1 1 0 6Z',wardrobe:'M12 8.5V7a2.5 2.5 0 1 0-2.5-2.5m2.5 4L2 16q-2 2 1 2h18q3 0 1-2L12 8.5Z',next:'M9 5l7 7-7 7',down:'M6 9l6 6 6-6',tick:'M4 12l5 5L20 6',close:'M5 5l14 14M5 19 19 5',star:'M10 4Q11 11 18 12Q11 13 10 20Q9 13 2 12Q9 11 10 4ZM19 2v6m-3-3h6',flip:'M3 10a9 9 0 0 1 16-4l2 3m0-6v6h-6M21 14a9 9 0 0 1-16 4l-2-3m0 6v-6h6',share:'M5 12v8h14v-8M12 16V3m-5 5 5-5 5 5',photo:'M3 6h4l2-3h6l2 3h4v14H3V6Zm13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0',expand:'M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6',compare:'M3 4h7v16H3ZM14 4h7v16h-7Z',pin:'M8 3h8l-1 6 4 6H5l4-6ZM12 15v7',calendar:'M4 5h16v16H4zM4 10h16M8 3v4m8-4v4M8 15l3 3 5-5',heart:'M12 20 3.8 12C-1 5 7 1 12 7c5-6 13-2 8 5Z'};
const icon=(n,cls='')=>'<svg class="'+cls+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[n]+'"/></svg>';
const btn=(a,txt,c='',extra='')=>'<button type="button" data-act="'+a+'" class="'+c+'" '+extra+'>'+txt+'</button>';
const sel=b=>'aria-pressed="'+!!b+'"',label=t=>'aria-label="'+t+'"';
const names=['短风衣','米白针织','牛仔裤','黑色半裙','乐福鞋','短靴','灰毛衣'];
const outfits=[[0,1,2,4],[0,1,3,5],[6,2,4],[6,3,5]];
const title=['短风衣搭深蓝牛仔裤','短风衣搭黑色半裙','灰毛衣搭深蓝牛仔裤','灰毛衣搭黑色半裙'];
const tips=['把针织衫下摆塞进腰头，平底鞋方便赶路。','早晚穿风衣，进办公室脱掉外套也好看。','毛衣前摆稍微塞进裤腰，露出腰线就好。','把毛衣前摆轻轻收进裙腰，配短靴就能出门。'];
const venues=['通勤','休闲','约会'],poses=['站立','叉腰','迈步'],days=['今天','明天'];
const dateKey=n=>{const d=new Date();d.setDate(d.getDate()+n);return [d.getFullYear(),d.getMonth()+1,d.getDate()].join('-')};
const key='quick-styling-cn-1';
function read(){try{const v=JSON.parse(localStorage.getItem(key));if(v)return v;return migrateCloset()}catch{return {}}}
const cached=read(),blank=()=>({look:null,scene:0,pose:1,lock:null,skip:[],sub:{},got:[],plan:null,worn:false,wearId:null,picked:false,styleChoice:''});
let s={wearLog:[],laundry:Array.isArray(cached.laundry)?cached.laundry:[],d:days.map((_,i)=>({...blank(),...(cached[dateKey(i)]||{})}))};
let day=0,undo=null,note='',prior=null,roomLook=0,roomPose=1,roomOther=0,compare=false,sharePerson=false,lastFocus=null;
const active=()=>s.d[day],chosen=()=>active().plan===active().look&&active().plan!==null;
function persist(){saveDays()}
const contains=(l,i)=>outfits[l].includes(i);
function candidates(d=active(),pin=d.lock){
 const rank=ordered(d);
 return rank.filter(l=>(pin===null||ids(l,d).includes(pin))&&canRecommend(l,d));
}
function best(d,from,exclude=false,pin=d.lock){
 const opts=candidates(d,pin).filter(l=>!exclude||l!==from);
 if(from!==null)opts.sort((a,b)=>outfits[from].filter(i=>contains(b,i)).length-outfits[from].filter(i=>contains(a,i)).length);
 return opts[0]??null;
}
function record(){undo={s:JSON.stringify(s),day,prior};note=''}
function announce(t){$('spoken').textContent=t}
function done(t='',remember=true){if(D.open)D.close();note=t;if(remember)persist();render();announce(t||title[active().look]||'请调整衣橱')}
const pic=(l,p=1,c='')=>catalogPhoto(l,p,c);
function item(i){if(isPhoto(i))return '<img class="actual" alt="'+nm(i)+'" src="'+pics[i]+'">';return sceneItem(i)}
const strip=(l,m='on')=>'<div class="products '+(l>=4?'extras':'')+'" style="--cols:'+Math.max(3,outfits[l].length)+'">'+ids(l).map(i=>tile(i,m)).join('')+'</div>';
function nav(){document.body.classList.remove('gallerypage','socialpage');$('nav').className='nav';$('nav').innerHTML='';syncDock('home')}


function render(){
 if(view==='gallery'){galleryPage();return} if(view==='social'){wallPage();return}
 nav();const d=active(),l=d.look,name=days[day],saved=chosen();$('app').className=l>=4?'sceneActive':'';
 const top='<section class="intro">'+homeHeading(d,saved)+quickbar(d)+routineNotice()+'</section>';
 if(l===null){$('app').innerHTML=top+'<div class="imageCol"><div class="info">暂时凑不齐一套。近期穿过、在洗或当天跳过的单品已排除。</div></div><section class="choices">'+btn('closet','去衣橱看看','primary')+btn('wearLog','穿着与洗衣','secondary above')+(undo?btn('undo','撤销上一步','secondary below'):'')+'</section>';return}
 const hero=heroBlock(l,d);
 const titleLine='<div class="spread"><div class="caption">'+caption(l)+'</div>'+(d.lock!==null?btn('unlock',icon('pin')+'<span>'+nm(d.lock)+'</span>'+icon('close'),'keep',label('取消保留'+nm(d.lock))):btn('adjust','换单品'+icon('next'),'plainlink'))+'</div>';
 const tip=saved?(isLogged(d)?'已记下勾选的单品，7 天内不会自动推荐。':day?'明天的搭配定好了，今晚可以把这几件放在一起。':'已经帮你选好，照着下面的单品拿就行。'):custom(l)?(ids(l).every(isPhoto)?'照着实拍照片拿衣服就好。':'还有参考单品，点下方图片可换成自己的衣服。'):(d.scene===1&&l===1?'裙摆留点活动空间，敞开风衣穿更轻松。':d.scene===2&&l===1?'把针织衫下摆收进裙腰，露出一点腰线。':tips[l]);
 const matches=ownCount(l);const hint=(saved&&isLogged(d)?'<p class="tip">'+tip+'</p>':weatherTip(l,tip))+(matches&&!saved&&!custom(l)?btn('showMatch',icon('wardrobe')+'我的衣橱可搭 '+matches+' / '+outfits[l].length+' 件'+icon('next'),'matchhelp'):'');
 const mid=saved&&isLogged(d)?wornTodayPanel(d):'<section class="choices">'+titleLine+hint+'<div class="desktop shop">'+(saved?'出门前拿齐这几件':(l>=4?'搭配单品 · ': '衣橱单品 · ')+outfits[l].length+' 件')+'</div>'+strip(l)+'</section>';
 let main=saved?btn(isLogged(d)?'wearLog':'checklist',icon('tick')+(isLogged(d)?'查看穿着记录':'查看拿衣清单'),'selected'):btn('accept',icon('tick')+(d.plan!==null?'改穿这套':(day?'明天穿这套':'今天穿这套')),'primary');
 let lower='<div class="actions">'+btn('next',icon('flip')+(saved&&isLogged(d)?'再选一套':'换一套'),'secondary')+main+'</div>';let more="";
 if(note&&saved&&undo&&note.startsWith('已选好'))more+=btn('undo','撤销这次选择','link undoDay');else if(note)lower+='<div class="undoBox"><span>'+note+'</span>'+(undo?btn('undo','撤销'):btn('dismiss','知道了'))+'</div>';
 if(saved)lower+=planFeedback(d);
 else more+='<div class="quiet">'+(d.plan!==null?btn('restore',icon('calendar')+(planProblems(d).length?'调整原计划':isLogged(d)?'看已穿搭配':'看已选搭配')):btn('bottom',details[l].types.includes('裙装')?'想穿裤子':details[l].gender==='男装'?'换个场景':'想穿裙子'))+(custom(l)?btn('adjust','调整搭配'):btn('compare',icon('compare')+'两套对比'))+'</div>';
 const pendingSheet=custom(l)?null:prepareOutfit(l);
 $('app').innerHTML='<div class="todayFrame'+(pendingSheet?' waitingOutfit':'')+'">'+top+hero+mid+'<section class="lower">'+lower+'</section></div><section class="moreActions">'+more+'</section><div class="showMoreArea">'+btn('openCollection','<span class="miniGroup">'+(recentEvents().length||s.laundry.length?candidates().slice(0,3):[8,9,11]).map(i=>film(i,'homeMini')).join('')+'</span><span><b>更多场景穿搭</b><small>'+sceneList.length+' 个场景 · '+order.length+' 套示例</small></span>'+icon('next'),'showLink')+btn('sourceInfo','素材说明','link')+'</div>';
 if(pendingSheet){
  const frame=$('app').firstElementChild;
  pendingSheet.then(()=>frame.classList.remove('waitingOutfit'));
 }
}
function modal(t,body){
 if(!D.open)lastFocus=document.activeElement?.dataset?.act;
 D.className='';D.setAttribute('aria-label',t);D.innerHTML='<div class="sheetHead"><i class="sheetGrip" aria-hidden="true"></i><h2>'+t+'</h2>'+btn('close',icon('close'),'round',label('关闭'))+'</div><div class="sheetBody">'+body+'</div>';if(!D.open)D.showModal();D.scrollTop=0;
}
function row(a,t,sub='',i='next'){return btn(a,'<span>'+t+(sub?'<small>'+sub+'</small>':'')+'</span>'+icon(i),'rowAction')}
function containsSafe(l,i){return l!==null&&contains(l,i)}
function blocked(msg='现有单品暂时搭不出另一套。'){let d=active();modal('先保留这套', '<p>'+msg+'</p>'+(d.lock!==null?row('unlock','取消保留'+nm(d.lock)):'')+row('closet','查看可穿衣物')+btn('close','知道了','soft below'))}
function room(){
 const body=compare?'<div class="room">'+[roomLook,roomOther].sort((a,b)=>a-b).map(l=>btn('choose'+l,pic(l,roomPose)+'<b>'+(roomLook===l?icon('tick'):'')+title[l].replace('黑色','').replace('深蓝','')+'</b>','pickpic',sel(l===roomLook))).join('')+'</div>':'<div class="room">'+pic(roomLook,roomPose)+'</div>';
 modal(compare?'两套对比':roomLook>=4?'看看上身效果':'换个姿势看看',body+(roomLook>=4||(compare&&roomOther>=4)?'<p class="minitext below">这些造型有固定姿势。选中带姿势标记的造型可换姿势。</p>':'<div class="segment below">'+poses.map((p,i)=>btn('pose'+i,pic(roomLook,i,'miniPic')+p,'',sel(roomPose===i))).join('')+'</div>')+'<div class="actions above">'+btn('toggleCompare',compare?'看单套':'两套对比','secondary')+btn('apply',compare?'选这套看看':'完成','primary')+'</div>');
}
function inspire(){modal('用我的衣服搭','<span class="street" role="img" aria-label="AI 穿搭灵感，短款棕色夹克与深色长裙"></span><h3 class="below">喜欢这种短外套和长裙的搭配？</h3><p class="below">用衣橱里的驼色风衣、半裙和短靴试试。</p>'+btn('copy','试穿相似搭配','primary above')+btn('copyPose','只试试这个迈步姿势','secondary below'))}


const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const code=i=>i>=startID?'S'+String(i-startID+1).padStart(3,'0'):'#'+String(i+1).padStart(3,'0'),places=['左柜 · 挂衣区','左柜 · 第二层','右柜 · 第二层','右柜 · 挂衣区','鞋柜 · 第一层','鞋柜 · 第二层','左柜 · 第三层'];
const info={},pics={},list=()=>[...names.keys(),...Object.keys(pics).map(Number).sort((a,b)=>b-a),...Object.keys(sceneItems).map(Number)];
const nm=i=>esc(info[i]?.name||sceneItems[i]?.name||names[i]||'衣物 '+code(i)),at=i=>esc(info[i]?.place??places[i]??(i>=startID?'场景示例 · 未设置位置':''));
const ref=(i,d=active())=>d.sub?.[i]!=null&&pics[d.sub[i]]?d.sub[i]:i;
const ids=(l,d=active())=>outfits[l].map(i=>ref(i,d)),custom=(l,d=active())=>l!=null&&ids(l,d).some(i=>isPhoto(i));
const onBody=i=>active().look!==null&&ids(active().look).includes(i);
const caption=l=>custom(l)?'我的搭配':title[l];
let db=null,pending=null,editBack='closet',query='',draftUrl='',listMode=false;
function request(r){return new Promise((yes,no)=>{r.onsuccess=()=>yes(r.result);r.onerror=()=>no(r.error)})}
async function boot(){try{let r=indexedDB.open('closet-quick-preview-02',1);r.onupgradeneeded=()=>{r.result.createObjectStore('originals',{keyPath:'no',autoIncrement:true});r.result.createObjectStore('details',{keyPath:'id'})};db=await request(r);
const tx=db.transaction(['originals','details']);const [images,details]=await Promise.all([request(tx.objectStore('originals').getAll()),request(tx.objectStore('details').getAll())]);for(const v of images){info[6+v.no]={name:v.name,place:v.place,original:!!v.original};setPhotoItem(6+v.no,URL.createObjectURL(v.blob),v.cover?URL.createObjectURL(v.cover):'')}for(const v of details)if(v.id<100000000||v.id>=startID){info[v.id]=v;if(isPhoto(v.id))syncPhoto(v.id)}
}catch{db=null}
 restoreWear(cached);receiveCalendar();if(location.hash==='#gallery')galleryPage(true);else if(location.hash==='#community')openWall(true);else render();startWeather();prepareCommunity()}
function tile(i,mode='on'){
 const off=s.laundry.includes(i)||restUntil(i)!=null,skip=active().skip.includes(i),fixed=active().lock===i;
 const inside='<span class="box '+(mode==='all'&&(off||skip)?'off':'')+'">'+item(i)+(fixed&&mode!=='preview'?icon('pin','mark'):'')+'</span><span class="nm">'+nm(i)+'</span>'+(mode==='preview'?'':'<span class="sku">'+(mode==='on'&&active().look!=null&&custom(active().look)&&!isPhoto(i)?'参考 · ':'')+(mode==='all'&&(off||skip)?tileStatus(i):code(i))+'</span>');
 if(mode==='preview')return '<div class="product">'+inside+'</div>';
 return btn('item'+i,inside,'product',label(nm(i)+' '+code(i)+(off?' '+whyUnavailable(i):fixed?' 已保留':'')+'，调整单品'));
}
function picker(){return '<div class="camera"><label class="primary">'+icon('photo')+'拍照入库<input aria-label="拍照入库" type="file" accept="image/*" capture="environment" id="camera"></label><label class="secondary">'+icon('albums')+'从相册选<input aria-label="从相册选" type="file" accept="image/*" id="album"></label></div>'}
function snap(){modal('添加衣物',picker()+'<p class="above">一次拍一件，在纯色背景上平铺，四边留空。保存时自动编号，名称和位置可以以后再填。</p><div class="disclose">照片只保存在当前浏览器，不会上传。</div><div class="notice" id="error"></div>')}
function results(){const q=query.toLowerCase().trim().replace(/^#/,'');const found=list().filter(i=>(code(i)+' '+(info[i]?.name||sceneItems[i]?.name||names[i]||'衣物')+' '+(info[i]?.place??places[i]??'')).toLowerCase().includes(q));$('results').innerHTML=closetGroups(found,q)}
function closet(reset=true){if(reset)query='';let d=active();modal('我的衣橱',picker()+wearNav()+searchStart()+'<input class="search" id="find" type="search" aria-label="搜索衣物" placeholder="搜编号、衣名或位置" value="'+esc(query)+'"></div><div class="notice" id="error"></div><div id="results" class="gallery"></div><div class="spacer"></div>'+(d.skip.length?row('resetSkip','恢复'+days[day]+'暂不穿的衣物'):'')+(d.lock!==null?row('unlock','取消保留'+nm(d.lock)):'')+row('betaPanel','体验反馈','记录感受，主动分享给邀请人')+row('about','体验说明','示例搭配和个人照片如何使用'));D.classList.add('closetSheet');D.querySelector('.sheetHead').insertAdjacentHTML('beforeend',btn('appearance',icon('display'),'toneShortcut',label('外观，'+appearanceLabel())+' title=\"外观\"'));results()}
function inputFields(i){return '<label class="field">名称（选填）<input maxlength="24" id="name" placeholder="例如，最喜欢的白衬衫" value="'+(i===null?'':nm(i))+'"></label><label class="field">放在哪里（选填）<input maxlength="36" id="place" placeholder="例如，卧室左柜第二层" value="'+(i===null?'':at(i))+'"></label><div class="fixLine">'+['挂衣区','抽屉','鞋柜'].map((v,n)=>btn('place'+n,v)).join('')+'</div><div id="error" class="notice" aria-live="polite"></div>'}






async function writeData(i,b){
 if(!db){$('error').textContent='当前浏览器存储不可用。';return}b.disabled=true;
 const original=pending,cover=draftCover;const v={...((i===null||isPhoto(i))?{original:prefersOriginal}:{}),name:$('name').value.trim(),place:$('place').value.trim()};
 try{
 const fresh=i===null,tx=db.transaction(fresh?'originals':'details','readwrite');const committed=new Promise((yes,no)=>{tx.oncomplete=yes;tx.onabort=no});
 const req=fresh?tx.objectStore('originals').add({...v,blob:original,cover}):tx.objectStore('details').put({...v,id:i});await committed;
  if(fresh){i=req.result+6;info[i]=v;setPhotoItem(i,URL.createObjectURL(original),cover?URL.createObjectURL(cover):'');if(draftUrl)URL.revokeObjectURL(draftUrl);draftUrl='';pending=null;dropDraftCover()}else{info[i]=v;if(isPhoto(i))syncPhoto(i)}
 announcePhotoEdit(i);render();if(fresh&&finishIntake(i))return;
 if(fresh)modal('已放入衣橱','<div class="panelPiece"><div class="box">'+item(i)+'</div></div><h3 style="text-align:center">'+code(i)+'　'+nm(i)+'</h3><div class="disclose">'+(at(i)||'随时可用编号找到这件衣服')+'</div>'+btn('attach'+i,'用在这套搭配里','primary above')+btn('add','继续拍照','secondary below')+btn('closet','查看衣橱','plainlink below'));
 else if(editBack==='check')checklist();else singleItem(i)
 }catch{b.disabled=false;if($('error'))$('error').textContent='保存失败，请检查浏览器存储空间。'}
}
async function removeItem(i){try{const t=db.transaction(['originals','details'],'readwrite');t.objectStore('originals').delete(i-6);t.objectStore('details').delete(i);await new Promise((yes,no)=>{t.oncomplete=yes;t.onabort=no});discardPhoto(i);removeWearItem(i);announcePhotoEdit(i);delete info[i];for(const d of s.d){if(d.lock===i)d.lock=null;for(const id of Object.keys(d.sub)){if(d.sub[id]===i){if(containsSafe(d.plan,+id)){d.plan=null;d.worn=false;d.got=[]}delete d.sub[id]}}d.skip=d.skip.filter(v=>v!==i)}s.laundry=s.laundry.filter(v=>v!==i);undo=null;note='';settleChoices();persist();render();closet()}catch{modal('删除未完成','<p>请检查浏览器存储权限后再试。</p>')}}
function singleItem(i){let d=active(),wear=onBody(i),washed=s.laundry.includes(i),skipped=d.skip.includes(i);
 let body=peekPhoto(i)+'<div class="spread"><span class="small">'+(at(i)||'还没记位置')+'</span>'+btn('edit'+i,'改名 / 记位置','link')+'</div>';body+=statusLabel(i);
  if(washed)body+=row('wash'+i,'洗好了，放回衣橱',restUntil(i)?shortDate(restUntil(i))+'起再自动推荐。':'解除在洗状态。','tick');
 else if(skipped)body+=row('skip'+i,'恢复推荐这件','','tick')+row('wash'+i,'这件在洗'); else if(restUntil(i))body+=row('wearLog','查看穿着与洗衣','可撤销误记的穿着。','calendar')+row('wash'+i,'这件在洗','洗好后再更新。','rain');
 else body+=(wear?row('pickReplacement'+i,'只换这件','从衣橱里选，或直接拍一件。'):'')+(isPhoto(i)&&!wear?row('attach'+i,'用在这套搭配里'):d.lock===i?row('unlock','取消保留这件'):row('pin'+i,'就想穿它','换搭配时保留这件。','pin'))+row('wash'+i,'这件在洗','洗好前，今天和明天都不再推荐。')+row('skip'+i,days[day]+'不穿它','只影响'+days[day]+'的推荐。');
 if(isPhoto(i)&&wear&&!(chosen()&&isLogged(d)))body+=row('detach'+i,'恢复示例单品');else if(!wear&&sceneItems[i])body+=row('seeOutfit'+sceneItems[i].l,'查看整套穿搭',title[sceneItems[i].l]);body+=quickRecordRow(i);
 modal(displayCode(i)+'　'+nm(i),body)}
function attach(i){const d=active(),l=d.look;
 if(l===null||!available(i,d)){blocked();return}
 modal('替换哪一件？','<p>把 '+nm(i)+' 放到这套里，点选要替换的单品。</p><div class="products above">'+outfits[l].map(j=>btn('use'+i+'-'+j,'<span class="box">'+item(ref(j))+'</span><span class="nm">'+nm(ref(j))+'</span>','product')).join('')+'</div><div class="info above">使用自己的衣服后展示实拍清单，示例人物照会收起。</div>')}
function use(i,slot){const d=active();if(!pics[i]||d.look==null||!outfits[d.look].includes(slot)||!available(i,d))return blocked('这件衣物近期穿过或暂时不可用。');
 if(ids(d.look,d).includes(i))return blocked('这件已经用在当前搭配里了。');
 record();if(d.lock===ref(slot))d.lock=null;d.sub[slot]=i;
 if(containsSafe(d.plan,slot))setUnselected(d);settleChoices();
 revealPersonalLook();done('已换成 '+nm(i)+'，确认后再选定这套。')}
function checklist(){
 let d=active(),l=d.plan;if(l===null)return;if(planProblems(d).length)return beginRepair();if(!chosen()){d.look=l;d.lock=null;render()}
 const pieces=ids(l),total=pieces.length,n=pieces.filter(i=>d.got.includes(i)).length,ready=n===total;
 const list=pieces.map(i=>{const yes=d.got.includes(i);return '<div class="listrow '+(yes?'checked':'')+'">'+btn('loc'+i,'<span class="box">'+item(i)+'</span>','',label('编辑'+nm(i)+'的名称和位置'))+btn('check'+i,'<span class="where"><span class="no">'+code(i)+'</span><strong>'+nm(i)+'</strong><small>'+(custom(l)&&!isPhoto(i)?'参考单品 · 未匹配实拍':(at(i)||'未记录位置'))+'</small></span><span class="roundCheck">'+(yes?icon('tick'):'')+'</span>','checkarea',sel(yes)+' '+label((yes?'取消拿取':'已拿到')+nm(i)))+'</div>'}).join('');
 modal(ready?(day?'明天穿的，备齐了':'拿齐了，可以出门啦'):(day?'明天穿这几件':'今天拿这几件'),'<div class="spread"><span class="small">点照片改位置，拿到一件勾一件</span><b id="count">'+n+' / '+total+'</b></div><div class="tally"><i style="width:'+n/total*100+'%"></i></div>'+needList(l)+'<div class="itemsToPick">'+list+'</div>'+checklistFooter(ready,d,l));D.classList.add('checklistSheet');
}
function go(l,msg=''){const d=active();if(l==null||!canRecommend(l,d)&&!(d.plan===l&&isLogged(d)))return blocked('这套有近期穿过或暂不可用的单品。');revealPersonalLook();prior=d.look;d.look=l;d.picked=true;d.styleChoice=details[l].gender;if(!details[l].all.includes(venues[d.scene]))d.scene=sceneList.indexOf(details[l].sc);done(msg)}
function next(current=active().look){const d=active(),matches=candidates().filter(k=>details[k].gender===details[current].gender),group=matches.filter(k=>details[k].all.includes(sceneList[d.scene])),seq=group.length>1?group:matches,start=seq.indexOf(current);return [...seq.slice(start+1),...seq.slice(0,Math.max(0,start))].find(l=>l!==current)}
function paired(l){const choices=candidates().filter(t=>t!==l&&!custom(t)&&details[t].gender===details[l].gender);return choices.includes(prior)?prior:l<4&&choices.includes(l^1)?l^1:choices[0]}
function browse(a){
 const d=active(),l=d.look;
 if(a==='day0'||a==='day1'){if(day===+a.slice(-1))return;endSimulation();day=+a.slice(-1);skyOverride=null;const f=active();if(f.plan!==null&&!planProblems(f).length){f.look=f.plan;if(!ids(f.plan).includes(f.lock))f.lock=null}prior=null;undo=null;settleChoices();return done()}
 if(a==='scene')return showScenes();
 if(a.startsWith('venue')){const i=+a.slice(5),v=preferredFor(d,i);if(v===null)return blocked('当前可用的衣物与这个场景不匹配。');record();d.scene=i;go(v);d.picked=false;persist();return}
 if(a==='next'||a==='bottom'){if(a==='bottom'&&details[l].gender==='男装')return showScenes();
 const target=details[l].types.includes('裙装')?'裤装':'裙装',xs=candidates().filter(k=>details[k].types.includes(target)&&details[k].gender===details[l].gender);
 const v=a==='next'?next():(l<4&&xs.includes(l^1)?l^1:xs[0]);if(v===undefined)return blocked('保留的单品或衣服状态限制了搭配。');undo=null;return go(v)}
 if(a==='zoom')return bigWeather(l,d.pose);
 if(a==='poses'||a==='compare'){roomLook=l;roomPose=d.pose;roomOther=paired(l);compare=a==='compare';if(compare&&roomOther==null)return blocked('暂时没有另一套可对比的试穿示例。');return room()}
 if(a==='toggleCompare'){if(roomOther==null)return blocked('暂时没有另一套可对比的试穿示例。');compare=!compare;return room()}
 if(a.startsWith('choose')){let i=+a.slice(6);if(i!==roomLook){roomOther=roomLook;roomLook=i}return room()}
 if(a.startsWith('pose')){roomPose=+a.slice(-1);return room()}
 if(a==='apply'){d.pose=roomPose;undo=null;return go(roomLook)}
 if(a==='adjust')return modal('想换哪一件？','<p>点一件衣服来换，或留着它搭别的。</p><div class="above">'+strip(l)+'</div>'+btn('showMatch','用我的衣服搭','primary above')+btn('closet','打开衣橱','secondary below'))
 if(a==='inspo')return inspire();
 if(a==='copyPose'||a==='copy'){const v=a==='copy'?[1,0,3,2].find(t=>candidates().includes(t)&&!custom(t)):l<4?l:1;if(v==null||custom(v))return blocked('这套暂时没有可用的模特试穿示例。');record();d.pose=2;return go(v,'已试穿，原计划不变。')}
 if(a==='accept')return planNow(l);
 if(a==='checklist')return checklist();
 if(a==='restore'){if(d.plan==null)return;d.lock=null;undo=null;return go(d.plan)}

 if(a==='clear'){record();const worn=isLogged(d);setUnselected(d);settleChoices();return done(worn?'可以另选一套，已穿记录保留。':'已取消选择。')}
 if(a==='share')return openComposer(active().look);

 if(a==='resetSkip'||a==='unlock'){record();if(a==='unlock')d.lock=null;else d.skip=[];settleChoices();return done(a==='unlock'?'已取消保留。':'已恢复推荐。')}
 if(a==='undo'&&undo){s=JSON.parse(undo.s);day=undo.day;prior=undo.prior;undo=null;settleChoices();return done()}
 if(a==='dismiss')return done();
 if(a==='betaPanel')return betaPanel();
 if(a==='about')return modal('体验说明','<p>'+order.length+' 套 AI 穿搭示例支持天气背景，其中 4 套可换姿势。S 开头为参考单品，初始衣物位置为示例。</p><p class="above">可以拍照入库、按编号搜索，或按名称匹配。换成自己的衣物后展示实拍清单，不会将照片自动合成到模特身上。</p><p class="above">选定或拿齐不会自动记成穿过。确认已穿后，按当地自然日计算，第 8 天起恢复推荐。在洗的衣物要同时满足已洗好和满 7 天。重复穿着从最近一次计算。照片、衣名、位置和穿着记录只保存在本机当前应用或浏览器。分享前可预览内容，发布范围会在确认时说明。</p>'+btn('wxPanel','天气与位置','secondary above')+btn('sourceInfo','素材与数据来源','link below'))
}
function modify(a,i){
 const d=active(),l=d.look;
 if(a==='item')return singleItem(i);
 if(a==='pin'){const v=best(d,l,false,i);if(v===null)return blocked('这件衣物暂时没有可以使用的整套搭配。');record();d.lock=i;return go(v,'已保留'+nm(i)+'，换一套也会带上它。')}
 if(a==='swap'){const v=candidates(d,d.lock===i?null:d.lock).filter(t=>!ids(t).includes(i)&&details[t].gender===details[l].gender).sort((a,b)=>ids(l).filter(i=>ids(b).includes(i)).length-ids(l).filter(i=>ids(a).includes(i)).length)[0];if(v===undefined)return blocked();record();if(d.lock===i)d.lock=null;return go(v,'已换掉'+nm(i)+'。')}
 if(a==='wash')return changeLaundry(i);if(a==='skip')return toggleSkip(i);









 if(a==='detach'){record();for(const slot of outfits[l]||[]){if(d.sub[slot]===i){delete d.sub[slot];if(containsSafe(d.plan,+slot)){setUnselected(d)}}}if(d.lock===i)d.lock=null;if(!candidates().includes(l))d.look=candidates()[0]??null;return done('已恢复示例单品。')}
 if(a==='personal'){const arr=Object.keys(pics).map(Number).filter(x=>available(x,d)&&!ids(l,d).includes(x));return modal('选一件实拍衣物',arr.length?'<div class="fullgrid">'+arr.map(k=>btn('use'+k+'-'+i,'<span class="box">'+item(k)+'</span>'+nm(k),'product')).join('')+'</div>':'<p>暂时没有其他可用的实拍衣物。</p>'+btn('add','拍照入库','primary above'))}
}
function handle(a,b){
 if(wearAction(a,b)||touchUI(a,b)||switchCover(a)||productAction(a,b)||skyAction(a)||wxAction(a)||socialAction(a,b)||styleAction(a)||catalogueAction(a,b))return;
 if(a==='close'){D.close();return}
 if(a==='closet')return closet();
 if(a==='add')return snap();
 if(a==='saveNew')return writeData(null,b);
 if(a.startsWith('use')){const [i,j]=a.slice(3).split('-').map(Number);return use(i,j)}
 let m=a.match(/^([a-zA-Z]+)([0-9]+)$/);
 if(m){const action=m[1],i=+m[2],d=active();
 if(action==='place'){$('place').value=['挂衣区','抽屉','鞋柜'][i];return}
 if(action==='edit'||action==='loc')return edit(i,action==='loc'?'check':'closet');
 if(action==='saveEdit')return writeData(i,b);
 if(action==='delete')return modal('移除 '+code(i)+'？','<p>这会删除浏览器中保存的衣物照片和名称，同时取消包含它的搭配计划。此操作无法撤销。</p>'+btn('confirmDelete'+i,'删除这件衣物','primary above')+btn('close','取消','secondary below'));
 if(action==='confirmDelete')return removeItem(i);
 if(action==='attach')return attach(i);
 if(action==='check'){const k=d.got.indexOf(i);if(k===-1)d.got.push(i);else d.got.splice(k,1);persist();checklist();announce('已拿 '+d.got.length+' 件');return}
 if(['item','swap','pin','wash','skip','detach','personal'].includes(action))return modify(action,i)
 }
 return browse(a)
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b){const a=b.dataset.act;handle(a,b);if(e.detail===0)(D.open?D:document).querySelector('[data-act="'+a+'"]')?.focus({preventScroll:true})}else if(e.target===D)D.close()});
document.addEventListener('input',e=>{if(e.target.id==='find'){query=e.target.value;results()}});
document.addEventListener('change',e=>{if(['camera','album'].includes(e.target.id)){const f=e.target.files[0];e.target.value='';incoming(f)}});
D.addEventListener('close',()=>{if(!D.open&&draftUrl){URL.revokeObjectURL(draftUrl);draftUrl='';pending=null}if(!D.open&&lastFocus)document.querySelector('button[data-act="'+lastFocus+'"]')?.focus({preventScroll:true})});


const garmentFamilies=[
 /连衣裙|礼服|长礼裙|吊带裙|连身裙|连身衣|长裙|裙子|dress/i,/短裙|半裙|半身裙|百褶裙|马面裙|牛仔裙|伞裙|裙裤|skirt/i,/短裤|五分裤|热裤|shorts/i,/牛仔裤|牛仔长裤|jeans/i,/西裤|长裤|阔腿裤|直筒裤|裤子|工装裤|运动裤|打底裤|紧身裤|弹力裤|裤|trousers|pants/i,/西装|西服|小西装|blazer/i,/冲锋衣|运动外套|防晒衣|防风衣|风衣|雨衣|外套|披风|大衣|夹克|羽绒服|棉衣|棉服|开衫|外衣|coat|jacket/i,/短靴|雪地靴|徒步靴|登山靴|长靴|靴|boots/i,/帆布鞋|板鞋|跑鞋|球鞋|运动鞋|小白鞋|白鞋|sneaker/i,/拖鞋|凉鞋|凉拖|sandals/i,/乐福鞋|高跟鞋|皮鞋|单鞋|平底鞋|低跟鞋|细跟鞋|鞋子|鞋|heels/i,/短袖衬衫|衬衣|衬衫|shirt/i,/卫衣|运动上衣|运动衫|hoodie/i,/毛衣|针织(?!帽)|线衫|高领衫|sweater/i,/盘扣衫|背心|内搭|吊带|吊带衫|上衣|短袖|条纹衫|[tT]恤|T恤|体恤/i,/雨伞|长柄伞|伞/i,/帽子|帽/i,/围巾/i,/包|bag/i];
const colorGroups=['米白奶象牙','黑墨','灰银','粉玫','红酒','黄','驼棕卡其咖','蓝靛青','绿','紫'];
function catOf(n){return garmentFamilies.findIndex(re=>re.test(n))}
function score(a,b){
 const x=String(a).replace(/\s/g,''),y=String(b).replace(/\s/g,'');
 if(!x||!y)return 0;
 if(x===y)return 120;
 if((x.includes(y)||y.includes(x))&&Math.min(x.length,y.length)>1)return 86;
 const i=catOf(x),j=catOf(y);
 if(i<0||j<0||i!==j)return 0;
 const c=s=>colorGroups.findIndex(z=>z.split('').some(k=>s.includes(k)));
 return c(x)===c(y)&&c(x)>=0?72:44;
}
function livePhotos(d=active()){return Object.keys(pics).map(Number).filter(i=>available(i,d))}
function suggestions(l,d=active()){
 const own=livePhotos(d),existing=d.sub,used=new Set(outfits[l].map(slot=>existing[slot]).filter(i=>own.includes(i))),proposed={};
 for(const slot of outfits[l]){
 if(own.includes(existing[slot])){proposed[slot]=existing[slot];continue}
 const rank=own.filter(i=>!used.has(i)&&matchesPurpose(slot,i,d)).map(i=>[i,score(info[slot]?.name||sceneItems[slot]?.name||names[slot],info[i]?.name)]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]);
 if(rank.length){proposed[slot]=rank[0][0];used.add(rank[0][0])}
 }
 return proposed;
}
let draftMapping=null;
function ownCount(l){return livePhotos().length?Object.keys(suggestions(l)).length:0}
 function matchBadge(l){const n=ownCount(l);return n?'<span class="matchBadge">衣橱可搭 '+n+' / '+outfits[l].length+' 件</span>':''}
 function startMatch(){
 draftMapping=suggestions(gal.focus);matchSheet()
}
function matchSheet(){
 const l=gal.focus,list=outfits[l],count=Object.keys(draftMapping).length;
 const sub=livePhotos().length?'按名称配对，已排除近期穿过和在洗的衣物。点单品可换。':(Object.keys(pics).length?'近期穿过或在洗的衣物已排除，可以先添加其他衣服。':'先拍一件衣服，起个名字，回来就能配对。');
 const rows=list.map(slot=>{
 const mine=draftMapping[slot],found=mine!==undefined;
 return btn('pair'+slot,'<span class="box">'+item(found?mine:slot)+'</span><span class="where"><small>'+nm(slot)+'</small><strong>'+(found?nm(mine):'选择我的衣服')+'</strong>'+(found?'<small>'+code(mine)+'　'+(at(mine)||'已选实拍')+'</small>':'')+'</span>'+icon('next'),'matchline')}).join('');
 modal('用我的衣服搭','<div class="matchref">'+film(l)+'<div><h3>'+title[l]+'</h3><p>已匹配 '+count+' / '+list.length+' 件</p></div></div><p class="below">'+sub+'</p>'+rows+'<p class="small below">没配上的单品会标为参考，不会生成新的试穿照。</p><div class="actions above">'+btn('detailReturn','返回','secondary')+(livePhotos().length?btn('useMatch','查看我的搭配','primary',count===0?'disabled':''):btn('addMatch','拍照入库','primary'))+'</div>')
}
function pairSheet(slot){
 const occupied=new Set(Object.entries(draftMapping).filter(([k])=>+k!==slot).map(([,v])=>v));
 const arr=livePhotos().filter(i=>!occupied.has(i));
 modal('替换'+nm(slot),arr.length?'<div class="fullgrid">'+arr.map(i=>btn('bind'+slot+'-'+i,'<span class="box">'+item(i)+'</span><span class="nm">'+nm(i)+'</span><small>'+code(i)+'</small>','product',sel(draftMapping[slot]===i))).join('')+'</div>'+btn('addPair'+slot,icon('photo')+'拍一件新衣服','link above')+btn('unbind'+slot,'保留参考单品','secondary above')+btn('backPair','返回','link below'):'<p>目前没有其他可用的实拍单品。</p>'+btn('addPair'+slot,'拍照入库','primary above')+btn('backPair','返回','link below'))
}
function useMapping(){
 const l=gal.focus,d=active();
 if(!draftMapping)return;
 const next={...d.sub};for(const j of outfits[l]){delete next[j];if(draftMapping[j]!=null)next[j]=draftMapping[j]}
 const newIds=ids(l,{...d,sub:next});
 if(newIds.some(i=>!available(i,d))||uniqueValues(newIds).length!==newIds.length){modal('先换掉不可穿的衣物','<p>请替换近期穿过、在洗或不想穿的单品后再试。</p>'+btn('backPair','重新选衣','primary below'));return}
 if(view==='social')exitWall(true);if(view==='gallery'){gal.y=window.scrollY;view='home';if(location.hash==='#gallery')history.replaceState({page:'home'},'',location.href.split('#')[0])}
 record();prior=d.look;d.lock=null;
 if(d.plan!==null&&outfits[d.plan].some(j=>d.sub[j]!==next[j])){setUnselected(d)}
 d.picked=true;d.styleChoice=details[l].gender;d.sub=next;d.look=l;if(!details[l].all.includes(sceneList[d.scene]))d.scene=sceneList.indexOf(details[l].sc);draftMapping=null;
 done('已用 '+newIds.filter(isPhoto).length+' 件实拍衣物搭配。');window.scrollTo(0,0)
}

const looks=[["米白羽绒服配红围巾","冬日","外套 裤装 冬装","围巾绕一圈收进领口，衣摆盖住大腿。","长款羽绒服@41,38|红围巾@21,22|黑色直筒裤@79,20|黑色短靴@94,14","通勤 旅行 休闲 约会 会议 雨天",-12,5,"保暖 防风 雪 靴"],["收腰风衣配深色牛仔裤","雨天","外套 牛仔 裤装","把裤脚收在靴口上方，走路不拖地。","卡其风衣@38,32|深蓝牛仔裤@81,20|黑色短靴@95,14","通勤 约会 旅行 休闲 会议",9,19,"防风 雨 靴"],["浅蓝短袖衬衫配白裤","通勤","衬衫 裤装 夏装","衬衫下摆收进裤腰，浅色长裤清爽又利落。","蓝色短袖衬衫@27,26|白色阔腿裤@66,32|黑色平底鞋@96,13","会议 休闲 聚会",22,38,"薄"],["薄荷绿跑步外套","运动","运动装 裤装 外套","拉上拉链挡风，热身后再打开领口。","绿运动外套@34,30|弹力长裤@66,29|白色跑鞋@94,16","户外 休闲 旅行 雨天",11,23,"防风 运动"],["炭灰西装配阔腿裤","通勤","西装 裤装 套装 外套","西装敞开穿，内搭塞进裤腰，让阔腿裤自然垂下。","灰色西装@35,32|米白内搭@28,16|灰色西裤@69,32|黑色乐福鞋@95,22","会议 聚会 约会",14,24,"叠穿"],["粉色开衫配奶白半裙","约会","针织 裙装 半裙","短开衫刚好落在腰线上，低跟鞋也很轻快。","粉色开衫@28,27|米白半裙@63,36|棕色浅口鞋@94,18","聚会 休闲 旅行 校园 度假",16,25,"叠穿"],["条纹衫配蓝色牛仔裤","休闲","牛仔 裤装 夏装","条纹衫搭直筒牛仔裤，用一双红鞋点亮整套。","条纹短袖@27,27|蓝色牛仔裤@65,38|红色平底鞋@96,22","校园 旅行 度假 约会",21,32,"薄"],["海风蓝裙配草帽","度假","裙装 连衣裙 夏装","用草帽和编织包呼应，凉鞋留出脚踝。","蓝色连衣裙@54,35|草帽@7,20|编织包@47,17,-10|平底凉鞋@96,17","旅行 约会 聚会 休闲",24,39,"薄 防晒"],["驼色长大衣配高领衫","通勤","外套 针织 裤装 冬装","深色内搭和长裤连成一线，进室内脱下大衣就好。","驼色大衣@41,36|黑色高领衫@25,15|黑色阔腿裤@71,24|黑色短靴@96,25","会议 约会 冬日 聚会 旅行 雨天",3,13,"防风 叠穿 靴 保暖"],["咖色大衣配粉围巾","约会","外套 裤装 冬装","围巾少绕一圈，露出大衣翻领，腰带在一侧打结。","棕色大衣@44,34|粉色围巾@18,21|黑色打底裤@73,15|高筒长靴@87,29","聚会 冬日 宴会 旅行 通勤",0,11,"保暖 靴"],["长羽绒服配雪地靴","冬日","外套 裤装 冬装","长款羽绒服盖住膝盖，搭绒面短靴保暖。","黑色羽绒服@43,41|针织帽@7,17|米色长裤@83,22|棕色雪地靴@96,18","旅行 户外 休闲 度假 通勤 校园 雨天",-30,3,"保暖 防风 雪 靴"],["橘色户外夹克配登山靴","户外","外套 裤装 运动装 冬装","亮色外套配深色长裤，裤脚留在靴面上。","橙色冲锋衣@33,32|蓝色针织帽@6,15|黑色户外裤@70,29|登山靴@96,20","运动 旅行 冬日 雨天 度假 校园",-6,12,"防风 雨 运动 保暖 靴"],["深灰正装配白衬衫","会议","西装 衬衫 套装 裤装","衬衣最上面一颗扣子放开，裤脚刚好碰到鞋面。","深灰西装@33,31|白衬衫@28,15|灰色西裤@71,31|黑色皮鞋@96,18","通勤 聚会 宴会 约会",13,24,"叠穿","男装"],["藏蓝短袖配卡其裤","通勤","裤装 针织 夏装","裤脚挽一次露出鞋面，白鞋和浅色长裤更协调。","藏蓝短袖@32,28|卡其休闲裤@66,32|小白鞋@96,22","休闲 约会 聚会 旅行 度假 校园 会议",21,38,"薄","男装"],["焦糖大衣配灰色针织","约会","外套 针织 裤装 冬装","高领毛衣配羊毛大衣，棕色皮靴和大衣呼应。","驼色大衣@36,38|灰色毛衣@28,18|深灰长裤@70,22|棕色短靴@96,20","通勤 会议 旅行 冬日 聚会 宴会",1,14,"防风 保暖 靴 叠穿","男装"],["藏蓝羽绒服配工装裤","冬日","外套 裤装 冬装","针织帽盖住耳朵，裤脚不要压在鞋底下。","蓝色羽绒服@33,33|灰色针织帽@6,16|工装长裤@70,29|保暖短靴@94,22","通勤 休闲 户外 运动 约会 雨天 旅行 校园 度假 会议",-26,6,"防风 保暖 雪 靴","男装"],["盘扣上衣配绣花马面裙","国风","中式 裙装 半裙 套装","上衣用浅色绣花，红裙的织金纹样就足够醒目。","米色盘扣衫@31,28|红色马面裙@65,35|黑色平底鞋@97,13","聚会 宴会 约会 旅行",14,24,"中式"],["酒红缎面礼裙","宴会","礼服 连衣裙 裙装 夏装","配一只小黑包，把领口留得简单些。","酒红礼服@38,28|黑色手拿包@46,16,6|酒红低跟鞋@95,18","聚会 约会",21,32,"室内"],["牛仔短裤配蓝衬衫","校园","衬衫 短裤 牛仔 裤装 夏装","把浅蓝衬衫当薄外套，搭短裤和轻便帆布鞋。","浅蓝衬衫@32,29|白色背心@30,13|牛仔短裤@50,23|帆布鞋@95,18","休闲 旅行 度假 户外",23,36,"薄 叠穿"],["奶油色居家两件套","居家","套装 裤装 衬衫","宽松衬衣配柔软长裤，居家活动更自在。","居家衬衣@32,34|居家长裤@71,30|棕色拖鞋@96,17","",15,30,"室内"],["米色短外套配铅笔裙","会议","外套 裙装 半裙 衬衫","短外套搭高腰直筒裙，进会议室也精神。","米色短外套@30,30|白衬衫@26,14|黑色半裙@54,24|黑色低跟鞋@95,15","通勤 约会 聚会 宴会",13,22,"叠穿"],["明黄冲锋衣配工装裤","户外","运动装 外套 裤装","裤口收一收，搭系带短靴，雨天走路更方便。","黄色冲锋衣@32,33|绿工装裤@67,29|黑色短靴@95,23","雨天 旅行 运动 休闲 度假",9,22,"防风 雨 运动 靴"],["绿碎花裙配小白鞋","约会","连衣裙 裙装 夏装","裹身裙系在腰侧，配白鞋方便逛街。","绿色碎花裙@49,31|小白鞋@94,15","聚会 旅行 度假 休闲 校园",22,37,"薄"],["香芋紫速干短袖","运动","运动装 短裤 裤装 夏装","轻薄短袖搭跑步短裤，活动时上身更自在。","紫色运动短袖@32,25|运动短裤@52,23|跑鞋@95,18","户外 休闲",21,39,"薄 运动"],["速干短袖配跑步短裤","运动","运动装 短裤 裤装 夏装","深色短袖配短裤，袜口露出一点更清爽。","灰色运动短袖@34,30|蓝色短裤@54,24|白色跑鞋@94,23","户外 休闲 度假",20,39,"薄 运动","男装"],["墨绿连帽外套配牛仔裤","雨天","外套 牛仔 裤装","深色直筒牛仔裤卷一折，靴子包住脚踝。","墨绿冲锋衣@34,31|蓝色牛仔裤@69,28|黑色短靴@94,21","通勤 旅行 休闲 户外 约会 校园 会议",8,20,"防风 雨 靴","男装"],["米白衬衫配橄榄绿工装裤","休闲","衬衫 外套 裤装","外穿的衬衫卷到手肘，里面配深色短袖。","米色衬衫@36,31|黑色短袖@30,15|绿色工装裤@71,26|棕色板鞋@95,20","旅行 约会 校园 度假 聚会 通勤",15,27,"叠穿","男装"],["蓝色冲锋衣配徒步靴","户外","外套 运动装 裤装","背带收紧不晃，长裤搭高帮徒步靴。","蓝色冲锋衣@34,31|黑色棒球帽@7,17|黑色户外裤@68,28|徒步靴@95,26","运动 旅行 雨天 休闲",2,18,"防风 雨 运动 靴","男装"],["白衬衫配燕麦色半裙","通勤","衬衫 半裙 裙装 夏装","把衬衫平整地收进裙腰，露出棕色细腰带。","白色短袖衬衫@28,26|卡其半裙@59,34|棕色凉鞋@95,19","会议 聚会 约会 旅行",23,37,"薄"],["灰色开衫配微喇牛仔裤","旅行","针织 牛仔 裤装 外套","在车里脱下开衫也不怕单薄，短靴配微喇裤刚刚好。","灰色开衫@33,31|白色内搭@28,13|蓝色牛仔裤@70,32|棕色短靴@96,26,-4","通勤 校园 休闲 约会 雨天",12,21,"叠穿 靴"],["酒红毛衣配百褶裙","聚会","针织 半裙 裙装","毛衣前摆略收一点，长靴和裙摆自然衔接。","红色毛衣@28,28|深灰百褶裙@62,33|黑色长靴@90,20|黑色肩包@42,13,-10","通勤 约会 旅行 校园 宴会",9,19,"靴"],["灰色连帽卫衣套装","休闲","运动装 套装 裤装","卫衣配同色束脚裤，白色运动鞋提亮全身。","灰色卫衣@34,32|束脚运动裤@69,27|棒球帽@6,18|白运动鞋@94,19","运动 旅行 居家 校园 户外 度假",9,19,"运动"]];
const startID=200000000,sceneItems={},details=[],BASE=4;
const isPhoto=i=>i>=7&&i<100000000;
const sceneList=['通勤','休闲','约会','运动','度假','旅行','聚会','户外','校园','居家','宴会','国风','冬日','雨天','会议'];
const styleList=['裙装','裤装','西装','连衣裙','半裙','外套','牛仔','衬衫','短裤','针织','运动装','礼服','套装','中式','夏装','冬装'];
const allScenes=['全部',...sceneList],allStyles=['全部',...styleList];
venues.splice(0,venues.length,...sceneList);
for(let l=0;l<4;l++)details[l]={sc:l<2?'通勤':'休闲',all:l%2?['休闲','通勤','约会']:['休闲','通勤'],types:[...(l%2?['裙装','半裙']:['裤装','牛仔']),'针织',...(l<2?['外套']:[])],gender:'女装',min:l<2?10:13,max:l<2?20:22,features:l<2?'叠穿 防风':'针织'};
let ix=startID;
looks.forEach(([name,occasion,types,tip,parts,more,min,max,features,gender='女装'],k)=>{
 const l=k+BASE;
 details[l]={sc:occasion,all:[occasion,...more.split(' ').filter(Boolean)],types:types.split(' '),gender,min,max,features};
 title[l]=name;tips[l]=tip;
 outfits[l]=parts.split('|').map(p=>{let [n,where]=p.split('@'),[y,scale,x]=where.split(',').map(Number);const i=ix++;sceneItems[i]={l,x:x??0,y,scale,name:n};return i})
});
const order=[8,9,7,11,4,5,6,10,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,1,2,0,3];
const minmax=(n,min,max)=>Math.min(max,Math.max(min,n));




















const film=(l,c='')=>pic(l,1,c);
const likedKey='outfit-cn-likes-1';
let likes=[];try{likes=JSON.parse(localStorage.getItem(likedKey)||'[]').filter(l=>order.includes(l))}catch{}
let gal={scene:0,style:0,gender:0,faves:false,y:0,back:0,focus:4},view='home',detailSet=[],sourceView='home';
const favButton=l=>btn('like'+l,icon('heart'),'like',sel(likes.includes(l))+' '+label((likes.includes(l)?'取消收藏':'收藏')+title[l]));
const fitsFilters=l=>{const item=details[l];return (!gal.faves||likes.includes(l))&&(!gal.scene||item.all.includes(allScenes[gal.scene]))&&(!gal.style||item.types.includes(allStyles[gal.style]))&&(!gal.gender||item.gender===(gal.gender===1?'女装':'男装'))};
const filtered=()=>order.filter(fitsFilters);
paths.back='M20 12H4m7-7-7 7 7 7';paths.grid='M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3ZM14 14h7v7h-7Z';
const fbuttons=k=>(k==='scene'?allScenes:allStyles).map((w,i)=>btn('filter'+k+i,w,'fchip',sel(gal[k]===i))).join('');
const filterline=k=>'<div class="lookfilters"><span class="flabel">'+(k==='scene'?'场景':'类型')+'</span><div class="fscroll" id="'+k+'row">'+fbuttons(k)+'</div>'+btn('pick'+k,icon('down'),'pickall',label(k==='scene'?'展开全部场景':'展开全部类型'))+'</div>';
function tagFor(l){return active().plan===l&&isLogged()?'已穿过':!canRecommend(l)?'暂不推荐':active().plan===l?days[day]+'已选':details[l].sc}
function galleryPage(resetY=false){syncDock('gallery');$('nav').setAttribute('aria-label','全部穿搭');
 view='gallery';document.body.classList.remove('socialpage');document.body.classList.add('gallerypage');$('app').className='';$('nav').className='sitebar';
 const old=[...document.querySelectorAll('.fscroll')].map(a=>a.scrollLeft);
 $('nav').innerHTML='<div class="showhead">'+btn('exitGallery',icon('back')+days[day],'return')+'<h1>全部穿搭</h1>'+btn('favorites',icon('heart')+'收藏'+(likes.length?' '+likes.length:''),'galleryfav',sel(gal.faves))+'</div>'+filterline('scene')+filterline('style');
 const found=filtered(),isFiltered=gal.faves||gal.style||gal.scene||gal.gender;
 const reset=isFiltered?btn('resetGallery','清除筛选','link'):'<span>AI 示范</span>';
 const top='<div class="lookhead"><div class="lookcount"><b>'+found.length+' 套</b>'+reset+'</div><div class="gender">'+['全部','女装','男装'].map((w,i)=>btn('gender'+i,w,'',sel(i===gal.gender))).join('')+'</div></div>';
 const grid=found.map(l=>'<article class="lookcell">'+btn('detail'+l,'<span class="photoFrame">'+film(l)+'<span class="sceneBadge '+(active().plan===l?'isPlan':'')+'">'+tagFor(l)+(l<4?' · 可换姿势':'')+'</span>'+matchBadge(l)+'</span><span class="lookname">'+title[l]+'</span>','lookcard',label('查看'+details[l].sc+' · '+title[l]))+favButton(l)+'</article>').join('');
 $('app').innerHTML=top+(found.length?'<div class="lookgrid">'+grid+'</div>':'<div class="emptyGallery">'+icon(gal.faves?'heart':'grid')+'<h2>'+(gal.faves&&!likes.length?'还没收藏穿搭':'没有符合条件的搭配')+'</h2><p class="small">'+(gal.faves&&!likes.length?'点图片旁边的爱心，喜欢的造型就能留在这里。':'可以先去掉一个筛选条件。')+'</p>'+btn('resetGallery','查看全部穿搭','soft below')+'</div>')+'<div class="gallerybottom">'+btn('sourceInfo','素材说明','link')+btn('exitGallery','返回'+days[day],'link')+'</div>';
 document.querySelectorAll('.fscroll').forEach((r,i)=>{r.scrollLeft=old[i]||0;const child=r.querySelector('[aria-pressed=true]');if(!child)return;const b=child.getBoundingClientRect(),a=r.getBoundingClientRect();if(b.left<a.left||b.right>a.right)r.scrollLeft+=b.left-a.left-(a.width-b.width)/2});
 window.scrollTo(0,resetY?0:gal.y);
}
function showGallery(clear=false){if(D.open)D.close();if(view!=='gallery')gal.back=window.scrollY;if(clear)Object.assign(gal,{scene:0,style:0,gender:0,faves:false,y:0});
 galleryPage();if(location.hash!=='#gallery')history.pushState({page:'gallery'},'','#gallery')}
function leaveGallery(goTop=false){if(view==='gallery'){gal.y=window.scrollY;view='home'}if(D.open)D.close();if(location.hash==='#gallery')history.replaceState({page:'home'},'',location.href.split('#')[0]);render();window.scrollTo(0,goTop?0:gal.back)}
function galleryPick(l){
 if(!order.includes(l))return;
 const d=active(),inPlan=d.plan===l,busy=inPlan&&isLogged(d)?[]:ids(l).filter(i=>!available(i,d)),conflict=d.lock!==null&&!ids(l).includes(d.lock);
 gal.focus=l;const seq=detailSet.includes(l)?detailSet:[l],position=seq.indexOf(l);
 const message=busy.length?'<div class="hint">'+busy.map(nm).join('、')+' 近期穿过或暂不可用，请替换后再选。</div>':conflict?'<div class="hint">选这套会取消对 '+nm(d.lock)+' 的保留。</div>':custom(l)?'<div class="hint">大图为原搭配参考，清单已换成你的单品。</div>':'';
 const parts=ids(l);const body='<div class="dtop">'+btn('close',icon('back')+(view==='gallery'?'全部搭配':'返回'))+'<span class="stepcount">'+(position+1)+' / '+seq.length+'</span>'+btn('shareDetail',icon('share'),'shareDetail',label('分享这套搭配'))+favButton(l)+'</div><div class="panelD"><div class="dpic" id="dpic">'+scenery(l,1,shownSky())+'<span class="labelD">'+details[l].sc+' · '+(l>=4?'AI 示范':'可换姿势')+'</span>'+btn('detailZoom',icon('expand'),'lens',label('放大图片'))+'</div><div class="dinfo"><span class="sectionMark">'+details[l].gender+'　/　'+details[l].types.slice(0,2).join(' · ')+'</span><h2>'+title[l]+'</h2><p>'+wearTip(l,tips[l])+'</p><div class="spread mini-title"><span>搭配单品 · '+parts.length+' 件</span>'+btn('useMy','用我的衣服搭'+icon('next'),'link')+'</div><div class="products" style="--cols:'+Math.max(3,parts.length)+'">'+parts.map(i=>btn('piece'+i,'<span class="box">'+item(i)+'</span><span class="nm">'+nm(i)+'</span><span class="sku">'+code(i)+'</span>','product')).join('')+'</div>'+message+'<div class="actions">'+(seq.length>1?btn('stepNext','下一套','secondary'):btn('currentPreview','先看看','secondary',busy.length?'disabled':''))+btn('pickPlan',icon('tick')+(inPlan?isLogged(d)?'查看穿着记录':'查看拿衣清单':d.plan!==null?'改穿这套':days[day]+'穿这套'),'primary',busy.length?'disabled':'')+'</div></div></div>';
 if(!D.open)lastFocus=document.activeElement?.dataset?.act;
 D.className='lookdetail';D.setAttribute('aria-label',title[l]);D.innerHTML=body;if(!D.open)D.showModal();D.scrollTop=0;
 let down;const node=$('dpic');node.onpointerdown=e=>{down=[e.clientX,e.clientY];if(e.target.closest('button'))down=null;else node.setPointerCapture?.(e.pointerId)};
 node.onpointerup=e=>{if(!down)return;const dx=e.clientX-down[0],dy=e.clientY-down[1];down=null;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.5)moveLook(dx>0?-1:1);else if(Math.abs(dx)<7&&Math.abs(dy)<7)detailZoom()};node.onpointercancel=()=>{down=null};
}
function detailZoom(){bigWeather(gal.focus,1,true)}
function moveLook(n){if(!detailSet.length)return;const i=detailSet.indexOf(gal.focus);galleryPick(detailSet[(i+n+detailSet.length)%detailSet.length])}
function commitScene(plan){const l=gal.focus,d=active();
 if(!canRecommend(l,d)&&!(plan&&d.plan===l&&isLogged(d)))return blocked('这套含近期穿过或暂不可用的衣服，请先替换。');
 if(view==='social')exitWall(true);if(view==='gallery'){gal.y=window.scrollY;view='home';if(location.hash==='#gallery')history.replaceState({page:'home'},'',location.href.split('#')[0])}
 if(plan&&d.plan===l){d.look=l;d.lock=null;undo=null;done();if(isLogged(d))historyHub();else checklist();return}
 record();prior=d.look;if(!details[l].all.includes(sceneList[d.scene]))d.scene=sceneList.indexOf(details[l].sc);if(!ids(l).includes(d.lock))d.lock=null;d.look=l;d.picked=true;d.styleChoice=details[l].gender;
 if(plan){fillExactPlan(l,d);selectPlan(l,d);done('已选好'+days[day]+'的搭配。');checklist()}else done('已换成'+details[l].sc+'搭配。');
 window.scrollTo(0,0)
}
function showScenes(){
 scenePicker();
}

 function quickbar(d){
 const arr=[0,2,3,4];if(!arr.includes(d.scene))arr[3]=d.scene;
 return '<div class="quickbar">'+arr.map(i=>btn('venue'+i,sceneList[i],'qbutton',sel(d.scene===i))).join('')+btn('scene','更多'+icon('down'),'qbutton more',label('更多场景'))+'</div>'
}
function catalogueAction(a,b){
 if(a==='useMy'){startMatch();return true}
 if(a==='backPair'){matchSheet();return true}
 if(a==='useMatch'){useMapping();return true}
 const bind=a.match(/^(pair|bind|unbind)([0-9]+)(?:-([0-9]+))?$/);
 if(bind){if(bind[1]==='pair')pairSheet(+bind[2]);else{if(bind[1]==='bind')draftMapping[+bind[2]]=+bind[3];else delete draftMapping[+bind[2]];matchSheet()}return true}
 if(a==='showMatch'){gal.focus=active().look;detailSet=[gal.focus];startMatch();return true}
 if(a==='openGallery'||a==='seeGallery'){showGallery(a==='seeGallery');return true}
 if(a==='exitGallery'){leaveGallery();return true}
 if(a==='resetGallery'){showGallery(true);return true}
 if(a==='favorites'){Object.assign(gal,{faves:!gal.faves,scene:0,style:0,gender:0,y:0});galleryPage(true);return true}
 if(a==='pickscene'||a==='pickstyle'){const k=a.slice(4);modal(k==='scene'?'所有场景':'服装类型','<div class="filterMenu">'+fbuttons(k)+'</div>');return true}
 let f=a.match(/^(?:filter)?(scene|style|gender)([0-9]+)$/);
 if(f){if(D.open)D.close();gal[f[1]]=gal[f[1]]===+f[2]?0:+f[2];gal.y=0;galleryPage(true);announce('找到 '+filtered().length+' 套穿搭');return true}
 let g=a.match(/^(like|detail|piece)([0-9]+)$/);
 if(g){const l=+g[2];
 if(g[1]==='like'){likes=likes.includes(l)?likes.filter(i=>i!==l):[l,...likes];try{localStorage.setItem(likedKey,JSON.stringify(likes))}catch{}
 if(view==='gallery'){gal.y=window.scrollY;galleryPage()}
 if(D.open||b.closest('.hero')){b.setAttribute('aria-pressed',likes.includes(l));b.setAttribute('aria-label',(likes.includes(l)?'取消收藏':'收藏')+title[l])}
 announce(likes.includes(l)?'已收藏':'已取消收藏');return true}
 if(g[1]==='detail'){detailSet=filtered();galleryPick(l);return true}
 if(g[1]==='piece'){modal(nm(l),'<div class="gitem">'+peekPhoto(l,true)+'<div><span>'+code(l)+'</span><h3>'+nm(l)+'</h3><span>'+(at(l)||'未记录位置')+'</span></div></div><p>选好搭配后，清单里可以查看和修改存放位置。</p>'+btn('detailReturn','返回搭配','primary above'));return true}}
 if(a==='detailReturn'){view==='social'&&socialFocus?postDetail(socialFocus):galleryPick(gal.focus);return true}
 if(a==='detailZoom'){detailZoom();return true}
 if(a==='pickPlan'||a==='currentPreview'){commitScene(a==='pickPlan');return true}
 if(a==='stepNext'){moveLook(1);return true}
 if(a==='sourceInfo'){aboutMaterials();return true}
 return false
}
window.addEventListener('popstate',()=>{if(D.open)D.close();if(location.hash==='#community')openWall(true);else if(location.hash==='#gallery')galleryPage(false);else if(view==='social')exitWall();else leaveGallery()});
window.addEventListener('keydown',e=>{if(D.open&&D.classList.contains('lookdetail')&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();moveLook(e.key==='ArrowRight'?1:-1)}});
// Each full-resolution image is stored once in assets/. All views share the same
// atlas rectangles, including the downloadable card and the large preview.
// atlas is loaded from catalog.js
const sheetStyle=document.createElement('style');
sheetStyle.textContent=atlas.map(([uri],i)=>'.outImg'+i+'{background-image:url('+uri+')}').join('')+
 '.thing,.street{background-image:url('+atlas[11][0]+')}';
document.head.append(sheetStyle);
const climates=['晴天','阴天','雨天','雪天'],skyNames=['晴','阴','雨','雪'];
Object.assign(paths,{
  sky0:'M16.5 12a4.5 4.5 0 1 1-9 0 4.5 4.5 0 1 1 9 0M12 1v3m0 16v3M1 12h3m16 0h3M4.2 4.2l2 2m11.6 11.6 2 2M4.2 19.8l2-2M17.8 6.2l2-2',
  sky1:'M7 18.4a4.9 4.9 0 1 1 .3-9.8a6.3 6.3 0 0 1 12 2.1 3.9 3.9 0 0 1-1.2 7.7H7Z',
  sky2:'M5 14a4 4 0 0 1 1-7.8 6.1 6.1 0 0 1 11.5 1.4A3.5 3.5 0 0 1 19 14M9 13l-2 5m7-4-2 6m6-3-1.5 4',
  sky3:'M12 1v22M2.5 6.5l19 11M2.5 17.5l19-11M9 3l3 3 3-3M9 21l3-3 3 3M2.5 10.5l4-1 0-4M17.5 18.5v-4l4-1M2.5 13.5l4 1v4M17.5 5.5v4l4 1',
  people:'M2 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2M13 7A4 4 0 1 1 5 7a4 4 0 1 1 8 0M17 3a4 4 0 0 1 0 8m1 3q4 1 4 6v1',
  loc:'M12 22S4.4 14.3 4.4 9a7.6 7.6 0 1 1 15.2 0C19.6 14.3 12 22 12 22ZM15 9a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  aim:'M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0M12 1v5m0 12v5M1 12h5m12 0h5M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  home:'M2 10 12 2l10 8v11h-7v-7H9v7H2V10Z',pen:'M3 21h5L21 8l-5-5L3 16ZM13 6l5 5',
  download:'M12 2v14m-5-5 5 5 5-5M4 16v5h16v-5',
  send:'M2 10 22 2l-7 20-4-9Zm9 3L22 2',
  copy:'M8 8h13v13H8zM16 5V2H2v14h3',plus:'M12 4v16M4 12h16',rain:'M12 2C9 8 5 12 5 15a7 7 0 0 0 14 0C19 12 15 8 12 2Z',
  breeze:'M2 8h12a3 3 0 1 0-3-3M3 12h16a2.5 2.5 0 1 0-2.5-2.5M2 16h10a3 3 0 1 1-3 3',
  chat:'M2 4h20v14H9l-6 4V4Z',tickRound:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M7 12l3.5 3.5L17 9'
});
// A single small stylesheet holds the visible model and product photos.
// File previews already have embedded images. The original sheets are also
// the fallback for failed requests and remain the source for large views.
const webSheets=/^https?:$/.test(location.protocol)&&location.host!=='appassets.androidplatform.net'&&!atlas[0][0].startsWith('data:');
if(webSheets)document.documentElement.classList.add('webSheets');
const previewSheets=new Map();
function prepareOutfit(look){
 if(look===8||!frames[look]||!webSheets)return;
 const previous=previewSheets.get(look);
 if(previous)return previous.sheet?null:previous.ready;
 const link=document.createElement('link');
 link.rel='stylesheet';
 link.href='./assets/outfit-'+String(look).padStart(2,'0')+'.css';
 const state={sheet:false};
 state.ready=new Promise(resolve=>{
  const timer=setTimeout(resolve,8000);
  link.onload=()=>{clearTimeout(timer);state.sheet=true;resolve()};
  link.onerror=()=>{
   clearTimeout(timer);previewSheets.delete(look);link.remove();resolve()
  };
 });
 previewSheets.set(look,state);
 document.head.append(link);
 return state.ready;
}
const frame=(l,p=1)=>frames[l][p]||frames[l][0];
function sprite(box){
 const [id,x,y,w,h]=box,[,sw,sh]=atlas[id];
 return 'background-size:'+sw/w*100+'% '+sh/h*100+'%;background-position:'+x/(sw-w)*100+'% '+y/(sh-h)*100+'%';
}
// Only load gallery and comparison previews close to the viewport. Each
// response unlocks its own element, even when the user changes scenes quickly.
function loadFigure(node){
 const look=Number(node.dataset.previewLook);
 const ready=prepareOutfit(look);
 const show=()=>node.removeAttribute('data-preview-look');
 if(ready)ready.then(show);else show();
}
const figureObserver=webSheets&&window.IntersectionObserver?new IntersectionObserver(entries=>{
 for(const {target,isIntersecting} of entries){
  if(!isIntersecting||!target.isConnected)continue;
  figureObserver.unobserve(target);
  if(target.hasAttribute('data-preview-look'))loadFigure(target);
 }
},{rootMargin:'160px'}):null;
let figurePaint=0;
function watchFigures(){
 figurePaint=0;figureObserver?.disconnect();
 for(const node of document.querySelectorAll('.bodyFigure[data-preview-look]')){
  if(figureObserver)figureObserver.observe(node);
  else loadFigure(node);
 }
}
function bodyFigure(l,p=1,lazy=false){
 const b=frame(l,p);
 const pending=webSheets&&lazy&&l!==8&&!previewSheets.get(l)?.sheet;
 if(pending&&!figurePaint)figurePaint=requestAnimationFrame(watchFigures);
 return '<span class="bodyFigure outImg'+b[0]+'" '+(pending?'data-preview-look="'+l+'" ':'')+'data-sprite="'+b.join('-')+'" style="aspect-ratio:'+b[3]+'/'+b[4]+';'+sprite(b)+'" aria-hidden="true"></span>'
}
function catalogPhoto(l,p,c=''){
 return '<span class="pic fashion '+c+'" role="img" aria-label="'+esc(title[l])+'，AI 示范'+(l<BASE?' · '+poses[p]:'')+'">'+bodyFigure(l,p,c!=='homeMini'||![8,9,11].includes(l))+'</span>'
}
// Each example product uses its own full single-object photograph on white.
const productsAtlas={"0":[14,35,51,361,341],"1":[14,463,50,328,343],"2":[14,924,22,236,386],"3":[14,65,439,301,375],"4":[14,493,480,266,303],"5":[14,874,496,338,275],"6":[14,48,869,335,357],"200000000":[15,66,14,182,292],"200000001":[15,52,338,212,275],"200000002":[15,86,642,142,325],"200000003":[15,38,1017,240,222],"200000004":[15,373,16,192,289],"200000005":[15,399,643,142,325],"200000006":[15,348,1026,241,212],"200000007":[15,662,34,243,265],"200000008":[15,702,640,162,330],"200000009":[15,659,1048,255,180],"200000010":[15,969,27,251,267],"200000011":[15,1035,644,124,322],"200000012":[15,971,1040,268,187],"200000013":[16,42,25,237,274],"200000014":[16,72,346,176,261],"200000015":[16,76,639,168,295],"200000016":[16,36,1025,256,176],"200000017":[16,357,37,227,257],"200000018":[16,350,338,239,280],"200000019":[16,342,1018,251,181],"200000020":[16,663,44,239,237],"200000021":[16,696,331,174,289],"200000022":[16,651,1023,256,173],"200000023":[16,999,24,188,285],"200000024":[16,954,398,277,185],"200000025":[16,982,705,241,193],"200000026":[16,964,1008,254,191],"200000027":[17,74,16,185,295],"200000028":[17,66,341,201,270],"200000029":[17,83,637,169,304],"200000030":[17,44,1006,226,217],"200000031":[17,370,18,202,294],"200000032":[17,359,348,225,262],"200000033":[17,412,637,115,298],"200000034":[17,365,973,189,269],"200000035":[17,681,5,203,312],"200000036":[17,686,357,192,231],"200000037":[17,710,636,145,305],"200000038":[17,648,1024,246,194],"200000039":[17,978,19,235,279],"200000040":[17,988,378,214,203],"200000041":[17,1029,635,138,306],"200000042":[17,969,1018,253,193],"200000043":[18,44,28,226,272],"200000044":[18,42,335,230,273],"200000045":[18,88,643,137,321],"200000046":[18,31,1042,254,184],"200000047":[18,348,34,244,259],"200000048":[18,397,643,146,320],"200000049":[18,340,1046,256,163],"200000050":[18,673,23,218,284],"200000051":[18,663,332,239,277],"200000052":[18,712,644,145,319],"200000053":[18,654,1020,251,208],"200000054":[18,959,19,276,285],"200000055":[18,985,365,224,213],"200000056":[18,1017,643,161,321],"200000057":[18,965,1019,260,206],"200000058":[19,24,33,270,257],"200000059":[19,60,334,200,285],"200000060":[19,33,1017,255,180],"200000061":[19,406,30,131,278],"200000062":[19,353,411,235,150],"200000063":[19,341,1014,254,179],"200000064":[19,654,29,256,274],"200000065":[19,697,344,174,268],"200000066":[19,645,687,277,213],"200000067":[19,651,1017,259,178],"200000068":[19,963,32,266,264],"200000069":[19,1017,333,158,286],"200000070":[19,963,1024,265,176],"200000071":[20,35,48,249,268],"200000072":[20,47,349,228,278],"200000073":[20,81,672,158,270],"200000074":[20,34,1030,251,189],"200000075":[20,351,25,238,284],"200000076":[20,396,655,147,306],"200000077":[20,339,1017,255,198],"200000078":[20,705,30,157,296],"200000079":[20,660,1047,246,158],"200000080":[20,981,52,227,257],"200000081":[20,973,716,247,195],"200000082":[20,964,1030,266,181],"200000083":[21,34,48,252,264],"200000084":[21,39,690,250,214],"200000085":[21,28,1031,263,177],"200000086":[21,334,17,269,294],"200000087":[21,398,640,142,300],"200000088":[21,339,1013,258,202],"200000089":[21,641,43,280,271],"200000090":[21,653,356,261,255],"200000091":[21,697,643,172,302],"200000092":[21,651,1036,268,173],"200000093":[21,965,13,263,303],"200000094":[21,978,400,240,181],"200000095":[21,1025,640,142,306],"200000096":[21,967,1012,259,202],"200000097":[22,47,34,222,262],"200000098":[22,44,650,226,281],"200000099":[22,38,1030,240,175],"200000100":[22,336,33,266,265],"200000101":[22,389,345,162,259],"200000102":[22,389,644,163,291],"200000103":[22,347,1022,239,189],"200000104":[22,655,35,255,263],"200000105":[22,668,648,232,279],"200000106":[22,696,967,164,268],"200000107":[22,691,340,183,264],"200000108":[22,966,28,262,269],"200000109":[22,1025,641,142,294],"200000110":[22,978,384,240,179],"200000111":[22,972,1031,246,166]};
const partBox=i=>productsAtlas[i];
function sceneItem(i){
 const box=partBox(i);if(!box)return '<span class="stillLife noItem">'+icon('wardrobe')+'</span>';
 const scale=91/Math.max(box[3],box[4]);
 return '<span class="sceneShot stillLife" role="img" aria-label="'+nm(i)+'，白底单品静物图"><span class="packObject outImg'+box[0]+'" data-sprite="'+box.join('-')+'" style="width:'+box[3]*scale+'%;height:'+box[4]*scale+'%;'+sprite(box)+'"></span></span>'
}
let skyOverride=null;
const actualSky=()=>forecast()?.sky??0;
const shownSky=()=>skyOverride??actualSky();
const skyName=()=>skyOverride!==null||!forecast()?'背景预览':forecast()?.sample?'模拟天气':'跟随天气';
function plateFor(l,sky,venue){
 if(sky>=2)return sky;
 const where=venue||((view==='home'&&active().look===l)?sceneList[active().scene]:details[l]?.sc);
 const map={'运动':6,'户外':4,'度假':5,'居家':10,'国风':7,'约会':9,'宴会':11,'聚会':11,'会议':8,'通勤':8,'校园':0,'旅行':4};
 return map[where]??sky
}
const plateSheet=set=>set<4?10:set<8?12:13;
const bgPos=w=>'background-position:'+(w%2?'99.66':'0.34')+'% '+(w>=2?'99.66':'0.34')+'%';
function scenery(l,pose,sky,alive=true,home=false){
 const set=plateFor(l,sky),inside=l===23,variant=' set'+set+(set>=4?' warmSet':'');
 return '<span class="outdoorStage sky-'+sky+variant+'" role="img" aria-label="'+esc(title[l])+'，AI 穿搭示例，'+(inside?'室内窗外':'')+climates[sky]+'背景">'+
  '<span class="panorama"><span class="outImg'+plateSheet(set)+' backdropPhoto" style="'+bgPos(set%4)+'"></span></span>'+
  '<span class="skyLight"></span>'+(alive?'<canvas class="atmo" data-layer="back" data-sky="'+sky+'" aria-hidden="true"></canvas>':'')+
  ''+'<span class="footShadow"></span><span class="person">'+bodyFigure(l,pose,!home)+'</span>'+
  (alive&&!inside?'<canvas class="atmo" data-layer="front" data-sky="'+sky+'" aria-hidden="true"></canvas>':'')+'</span>';
}
function skySwitch(){
 const preview=skyOverride!==null;
 return '<div class="skyRail" role="group" aria-label="预览天气背景">'+climates.map((name,i)=>btn('sky'+i,icon('sky'+i)+'<span>'+skyNames[i]+'</span>','skyBtn',sel(i===shownSky())+' '+label('预览'+name+'背景')+' title="'+name+'背景"')).join('')+'</div>'+
 (preview?btn('skyReset',icon('flip')+(forecast()?'跟随天气':'结束预览'),'skyReset',label('结束背景预览')):'')
}
function heroBlock(l,d){
 const logged=isLogged(d)&&chosen(),mix=custom(l);
 const main=mix?'<span class="flatlabel">'+(logged?'原搭配 · 穿着已记录':'实拍搭配')+'</span>'+strip(l,'preview'):scenery(l,d.pose,shownSky(),true,true)+btn('zoom','','bigBtn',label('放大查看'+title[l]));
 const extra=skyOverride!==null?'背景预览':forecast()?.sample?'模拟天气':'';
 const badge=(logged?'原搭配 · ':'')+'AI 示范'+(extra?' · '+extra:'');
 const share=btn('share',icon('share')+'<span>'+(logged?'分享原搭配':'分享')+'</span>','shareAction',label(logged?'分享原搭配':'分享这套穿搭')+' title="'+(logged?'分享原搭配':'分享穿搭')+'"');
 return '<section class="imageCol"><div class="hero '+(mix?'flat':'weatherShot')+'">'+main+
 (!mix?'<span class="modelLabel">'+badge+'</span>'+skySwitch():'')+
 '<div class="heroActions">'+(!mix?favButton(l):'')+share+'</div>'+
 (!mix?btn('zoom',icon('expand'),'roundPic',label('查看大图')+' title="查看大图"'):'')+
 (!mix&&l<4?btn('poses',icon('photo')+'换姿势','poseControl'):'')+'</div></section>'
}
// Some WebKit builds leave a streamed transparent sheet blank. Decode the
// complete sample image before replacing the already visible small preview.
const modelLoads=new Map();
function modelPhoto(id){
 const src=atlas[id][0];
 if(!webSheets||!/^assets\/atlas-0\d\.webp$/.test(src))return getImageAsset(src);
 if(modelLoads.has(id))return modelLoads.get(id);
 const load=(async()=>{
  const response=await fetch(src);
  if(!response.ok)throw Error('原图暂时不可用');
  const blob=new Blob([await response.arrayBuffer()],{type:'image/webp'});
  const data=await new Promise((ok,no)=>{
   const reader=new FileReader();
   reader.onload=()=>ok(reader.result);reader.onerror=()=>no(reader.error);
   reader.readAsDataURL(blob);
  });
  return getImageAsset(data);
 })().finally(()=>modelLoads.delete(id));
 modelLoads.set(id,load);
 return load;
}
async function sharpenFigure(node,box){
 if(!webSheets||!node)return;
 try{
  const image=await modelPhoto(box[0]);
  if(!node.isConnected||!D.open)return;
  node.removeAttribute('data-preview-look');
  const style=node.style;
  style.setProperty('background-size',style.backgroundSize,'important');
  style.setProperty('background-position',style.backgroundPosition,'important');
  style.setProperty('background-image','url("'+image.src+'")','important');
 }catch{/* Keep the compact preview while offline. */}
}
function bigWeather(l,pose,fromDetail=false){
 if(!D.open)lastFocus=document.activeElement?.dataset?.act;
 D.className='lightbox wxZoom';D.innerHTML='<div class="bigStudio">'+scenery(l,pose,shownSky())+'<span class="modelLabel">AI 示范 · '+climates[shownSky()]+'</span></div>'+btn(fromDetail?'detailReturn':'close',icon('close'),'lens',label('关闭大图'));
 D.setAttribute('aria-label','放大查看'+title[l]);if(!D.open)D.showModal();
 sharpenFigure(D.querySelector('.bodyFigure'),frame(l,pose));
}
function skyAction(a){
 if(a==='skyReset'||/^sky[0-3]$/.test(a)){
  const n=Number(a.slice(-1));skyOverride=a==='skyReset'||skyOverride===n?null:n;
  render();const msg=skyOverride!==null?'预览'+climates[n]+'背景，天气预报和衣服不变。':'已恢复默认背景。';
  announce(msg);return true
 }
 return false
}
// Rain and snow are drawn in separate depth layers so clothing stays legible.
const stillMotion=matchMedia('(prefers-reduced-motion: reduce)');
let airFrame=0,airNodes=[];
function weatherCanvases(){
 const canvases=Array.from(document.querySelectorAll('canvas.atmo')).filter(c=>D.open?D.contains(c):!D.contains(c));
 cancelAnimationFrame(airFrame);airFrame=0;
 airNodes=canvases.map(c=>{
  const w=c.clientWidth,h=c.clientHeight,ratio=Math.min(devicePixelRatio||1,2),sky=+c.dataset.sky,front=c.dataset.layer==='front';if(!w||!h)return;
  c.width=Math.round(w*ratio);c.height=Math.round(h*ratio);const ctx=c.getContext('2d');ctx.scale(ratio,ratio);
  let seed=63140+sky*713+(front?140:31);const rng=()=>((seed=(seed*16807)%2147483647)/2147483647);
  const number=sky===3?(front?17:64):sky===2?(front?16:92):0;
  let dots=Array.from({length:Math.round(number*Math.min(1.75,Math.max(.6,w*h/160000)))},()=>({x:rng()*(w+60),y:rng()*(h+40),j:rng()*6.28,k:rng(),v:rng()}));
  return {ctx,w,h,sky,front,dots};
 }).filter(Boolean);
 if(!airNodes.some(n=>n.dots.length)||document.hidden)return;
 let last=-500;
 const loop=time=>{if(document.hidden)return;
 if(time-last>=32){
  for(const n of airNodes){if(n.ctx.canvas.isConnected)paintAir(n,time/1000)}last=time;
 }
 if(!stillMotion.matches)airFrame=requestAnimationFrame(loop)};
 loop(performance.now())
}
function paintAir(n,t){
 const {w,h,ctx:g,dots,front,sky}=n;
 const mod=(x,m)=>((x%m)+m)%m;g.clearRect(0,0,w,h);g.fillStyle='white';g.strokeStyle='rgb(100,135,158)';
 const wind=Math.min(.65,(forecast()?.wind||12)/85);
 for(const p of dots){
 const z=(front?1.15:.48)+p.k*(front?1.1:.59);
 if(sky===3){
  let y=mod(p.y+t*z*(24+19*p.v),h+25)-12;
  let x=mod(p.x+t*(5+wind*25)*z+Math.sin(t*.9+p.j)*12*z,w+40)-20;
  g.globalAlpha=(front?.69:.58)*(.48+p.v*.52);
  const r=(front?1.38:1.15)*z;
  if(front&&p.k>.6){const grad=g.createRadialGradient(x,y,0,x,y,r*1.9);grad.addColorStop(0,'#fffffff1');grad.addColorStop(1,'#ffffff00');g.fillStyle=grad}
  else g.fillStyle='white';
  g.beginPath();g.arc(x,y,r*(front?1.75:1),0,6.29);g.fill()
 }else if(sky===2){
  const v=z*400,fall=t*v,wise=.085+wind*.12;
  const x=mod(p.x-fall*wise,w+46)-10,y=mod(p.y+fall,h+55)-50,len=(6+p.v*12)*z;
  g.lineWidth=front?.94:.63;g.globalAlpha=(front?.25:.39)*(.5+p.v*.5);
  g.beginPath();g.moveTo(x,y);g.lineTo(x-len*wise,y+len);g.stroke();
  if(!front&&p.k<.21){let f=mod(t*1.65+p.j,1);g.globalAlpha=.28*(1-f);g.beginPath();g.ellipse(p.x,h*(.83+p.v*.16),2+11*f,.65+2*f,0,0,6.29);g.stroke()}
 }else if(sky===0){
  g.globalAlpha=.11+.09*Math.sin(t+p.j);g.fillStyle='#fffae2';g.beginPath();g.arc(mod(p.x+Math.sin(t*.24+p.j)*9,w),mod(p.y-t*4,h*.72),1+p.v*1.3,0,6.29);g.fill()
 }
 }
 g.globalAlpha=1
}
let doFrame=0;
function scheduleAir(){cancelAnimationFrame(doFrame);doFrame=requestAnimationFrame(weatherCanvases)}
const airObserver=new MutationObserver(rows=>{if(rows.some(r=>r.target===D||[...r.addedNodes,...r.removedNodes].some(m=>m.nodeType===1&&(m.classList.contains('atmo')||m.querySelector('.atmo')))))scheduleAir()});
airObserver.observe($('app'),{childList:true,subtree:true});
airObserver.observe(D,{attributes:true,attributeFilter:['open'],childList:true,subtree:true});
addEventListener('resize',scheduleAir);document.addEventListener('visibilitychange',scheduleAir);
stillMotion.addEventListener?.('change',scheduleAir);

// cities is loaded from catalog.js
const readKey=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}};
const putKey=(k,v)=>{try{if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
const placeKey='outfit-city-v2', dataKey='outfit-forecast-v2';
const isNum=n=>typeof n==='number'&&Number.isFinite(n);
const isCoords=o=>o&&isNum(o.lat)&&isNum(o.lon)&&Math.abs(o.lat)<=90&&Math.abs(o.lon)<=180;
const validCity=c=>!!(isCoords(c)&&typeof c.name==='string'&&c.name.length>0&&c.name.length<60);
const oldCity=readKey(placeKey,null), choice=oldCity?.mode==='manual'&&validCity(oldCity.city)?oldCity.city:null;
const initialCache=readKey(dataKey,null), useCache=initialCache&&validCity(initialCache.city)&&Array.isArray(initialCache.days)&&Date.now()-initialCache.when<6*36e5&&Date.now()>=initialCache.when&&(!choice||sameCity(initialCache.city,choice))&&initialCache.days.every(s=>isNum(s.low)&&isNum(s.high)&&isNum(s.feels)&&[0,1,2,3].includes(s.sky)&&typeof s.date==='string'&&Array.isArray(s.hours));
const wx={mode:!oldCity||oldCity.mode==='off'?'off':choice?'manual':'ip',city:choice||useCache&&initialCache.city||null,cache:useCache?initialCache:null,loading:false,error:'',seq:0,sim:null};
const wxDay=(tz='Asia/Shanghai',add=0)=>{let dt=new Date(Date.now()+add*86400000);try{return dt.toLocaleDateString('sv-SE',{timeZone:tz})}catch{return dt.toLocaleDateString('sv-SE',{timeZone:'Asia/Shanghai'})}};
function sameCity(a,b){return a&&b&&Math.abs(a.lat-b.lat)<.009&&Math.abs(a.lon-b.lon)<.009}
function forecast(idx=day){
 if(wx.sim&&wx.sim.day===idx)return wx.sim;
 const cache=wx.cache;if(!cache||wx.mode==='off'||!sameCity(cache.city,wx.city)||Date.now()-cache.when>=6*36e5)return null;
 return cache.days.find(o=>o.date===wxDay(cache.timezone,idx))||null;
}
function skyCode(code){
 if([71,73,75,77,85,86].includes(code))return 3;
 if(code>=51)return 2;
 return code<2?0:1;
}
function weatherName(code){
 return ({0:'晴',1:'晴间多云',2:'多云',3:'阴',45:'雾',48:'雾',51:'毛毛雨',53:'细雨',55:'细雨',56:'冻雨',57:'冻雨',61:'小雨',63:'中雨',65:'大雨',66:'冻雨',67:'冻雨',71:'小雪',73:'中雪',75:'大雪',77:'雪粒',80:'阵雨',81:'阵雨',82:'强阵雨',85:'阵雪',86:'阵雪',95:'雷阵雨',96:'雷雨',99:'雷雨'})[code]||'多云'
}
function cityRecord(c,via='手动选择'){
 return {name:c[6]===2?c[7]:c[0],parent:c[1],province:c[2],lat:c[4],lon:c[5],via,domestic:true}
}
function nearestArea(lat,lon,level=2){
 let near=Infinity,index=-1;
 const factor=Math.cos(Math.PI*lat/180);
 for(let i=0;i<cities.length;i++){let c=cities[i];if(c[6]>level)continue;
 let dist=(c[4]-lat)**2+((c[5]-lon)*factor)**2;if(dist<near){near=dist;index=i}}
 return {area:cities[index],km:Math.sqrt(near)*111}
}
function findNearby(lat,lon,via,source={}){
 if(!isCoords({lat,lon}))throw Error('没有获取到位置');
 const near=nearestArea(lat,lon,via==='IP 估算'?1:2);
 let hit=near.area;
 if(via==='IP 估算'&&source.city){
  const name=String(source.city).toLowerCase().replace(/[^a-z]/g,'').replace(/shi$/,'');
  const alt=cities.find(c=>c[6]===1&&c[3]===name&&Math.abs(c[4]-lat)<1.6&&Math.abs(c[5]-lon)<1.6);
  if(alt)hit=alt;
 }
 if(near.km<95&&(!source.country_code||['CN','TW','HK','MO'].includes(source.country_code)))return cityRecord(hit,via);
 const name=String(source.city||'所在地区').replace(/[<>&"'\/\\\x00-\x1f]/g,'').trim().slice(0,36)||'所在地区';
 return {name,lat:Math.round(lat*10)/10,lon:Math.round(lon*10)/10,via,domestic:false}
}
const labelCity=c=>c?.name||'选择城市';
const wxRange=w=>w?(w.low===w.high?w.high+'°':w.low+'~'+w.high+'°'):'';
function wxSummary(w=forecast()){
 return w?[weatherName(w.code),wxRange(w)].join(' '):'';
}
const ipURL='https://ipwho.is/?fields=success,country_code,city,latitude,longitude';
function forecastURL(c){
 const params=new URLSearchParams({latitude:c.lat,longitude:c.lon,current:'temperature_2m,apparent_temperature,weather_code,wind_speed_10m',daily:'weather_code,temperature_2m_min,temperature_2m_max,apparent_temperature_min,apparent_temperature_max,precipitation_probability_max,wind_speed_10m_max',hourly:'temperature_2m,apparent_temperature,weather_code,precipitation_probability,wind_speed_10m',forecast_days:3,timezone:c.domestic?'Asia/Shanghai':'auto',wind_speed_unit:'kmh'});
 return 'https://api.open-meteo.com/v1/forecast?'+params
}
async function getJSON(url,timeout=10000){
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),timeout);
 try{const res=await fetch(url,{signal:ctrl.signal,credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'});if(!res.ok)throw Error('HTTP '+res.status);return await res.json()}finally{clearTimeout(timer)}
}
async function guessCity(){
 const ip=await getJSON(ipURL,5600);if(!ip.success||!isNum(ip.latitude)||!isNum(ip.longitude))throw Error('IP 不可用');
 return findNearby(ip.latitude,ip.longitude,'IP 估算',ip)
}
function parseForecast(raw,city){
 if(!raw?.daily?.time?.length)throw Error('没有预报');
 const cur=raw.current||{},d=raw.daily,h=raw.hourly||{},tz=raw.timezone||'Asia/Shanghai',today=wxDay(tz),stamp=String(cur.time||'');
 const records=[];const read=(x,fallback)=>isNum(x)?Math.round(x):fallback;
 for(let k=0;k<d.time.length;k++){
  const date=d.time[k];if(!/^\d{4}-\d\d-\d\d$/.test(date)||date<today)continue;
  const isToday=date===today&&stamp.slice(0,10)===today;
  let low=read(d.temperature_2m_min?.[k]),high=read(d.temperature_2m_max?.[k]),dc=read(d.weather_code?.[k]);
  if(!isNum(low)||!isNum(high)||!isNum(dc)||low>high||low< -90||high>75)continue;
  const hours=[];
  for(let i=0;i<(h.time||[]).length;i++){
   const point=String(h.time[i]);if(!point.startsWith(date+'T')||!isNum(h.temperature_2m?.[i]))continue;
   const temp=read(h.temperature_2m[i]);hours.push({hour:+point.slice(-5,-3),temp,feel:read(h.apparent_temperature?.[i],temp),rain:read(h.precipitation_probability?.[i],null),code:read(h.weather_code?.[i],dc),wind:read(h.wind_speed_10m?.[i],0)})
  }
  const hour=isToday?Number(stamp.slice(11,13)):0;
  const relevant=hours.filter(i=>i.hour>=Math.max(7,hour)&&i.hour<=22);
  const daylight=relevant.length?relevant:hours.filter(i=>i.hour>=7&&i.hour<=21);
  const temp=isToday?read(cur.temperature_2m,null):null,nowFeel=isToday?read(cur.apparent_temperature,temp):null;
  const loFeel=read(d.apparent_temperature_min?.[k],low),hiFeel=read(d.apparent_temperature_max?.[k],high);
  const samples=daylight.map(i=>i.feel).sort((a,b)=>a-b);
  const target=samples.length?samples[Math.floor(samples.length*.44)]:.35*loFeel+.65*hiFeel;
  const feels=Math.round(nowFeel==null?target:nowFeel*.55+target*.45);
  const code=isToday?read(cur.weather_code,dc):dc;
  const probs=relevant.map(x=>x.rain).filter(isNum);
  const rain=probs.length?Math.max(...probs):read(d.precipitation_probability_max?.[k],null);
  const wind=relevant.length&&h.wind_speed_10m?Math.max(...relevant.map(i=>i.wind)):read(d.wind_speed_10m_max?.[k],null);
  const likelyHours=relevant.filter(i=>i.rain==null||i.rain>=30);
  const types=likelyHours.map(i=>skyCode(i.code));if(!relevant.length&&(rain==null||rain>=30))types.push(skyCode(dc));
  const sky=skyCode(code);
  records.push({date,sky,code,low,high,temp,nowFeel,feels,hours,wind,rain,
    wet:sky===2||types.includes(2)||(!types.includes(3)&&sky!==3&&rain>=55),
    snowy:sky===3||types.includes(3),largeGap:high-low>=9,at:stamp.slice(11,16)})
 }
 if(!records.some(x=>x.date===today))throw Error('预报日期无效');
 return {city,days:records,timezone:tz,when:Date.now()}
}
const simulation=[
 [0,24,33,29,5,8],[3,13,19,16,15,13],[63,10,16,12,90,21],[73,-9,-1,-7,85,18]
];
function sampleDay(n){
 const [code,low,high,feels,rain,wind]=simulation[n];
 return {day,sky:n,low,high,temp:null,nowFeel:null,feels,code,rain,wind,wet:n===2,snowy:n===3,largeGap:high-low>=9,hours:[],sample:true}
}
const locationOfDay=d=>d===s.d[1]?1:d===s.d[0]?0:d.wxIndex??day;
const weatherIn=d=>forecast(locationOfDay(d));
function penalty(l,w,scene){
 if(!w)return 0;
 let m=details[l],f=m.features;
 if(scene==='居家'||f.includes('室内')&&scene==='宴会')return 0;
 let t=w.feels-(w.wind>=35&&!f.includes('防风')?2:0);
 if(scene==='运动'&&t>2)t+=2;
 const diff=Math.max(m.min-t,t-m.max,0);
 const dist=Math.abs(t-(Math.max(-13,m.min)+Math.min(34,m.max))/2);
 let points=diff*9+Math.min(12,dist*.63);
 if(w.snowy||t<1){if(f.includes('雪'))points-=9;if(f.includes('保暖'))points-=4;else points+=10;if(!f.includes('靴'))points+=6}
 if(w.wet){
  if(f.includes('雨')&&diff<=3)points-=13;
  if(f.includes('靴'))points-=3;
  if([11,32].includes(l))points+=10;
  if(m.types.includes('裙装'))points+=3;
 }
 if(w.wind>=26){if(f.includes('防风'))points-=5;if(m.types.includes('裙装'))points+=6}
 if(w.largeGap&&f.includes('叠穿'))points-=4;
 if(t>=27&&f.includes('薄'))points-=6;
 return points;
}
function genderFor(d){return d.styleChoice||details[d.look]?.gender||'女装'}
function ordered(d){
 const target=sceneList[d.scene]||'通勤',pref=genderFor(d),w=weatherIn(d),own=Object.keys(pics).length>0;
 const rank=l=>{
  const m=details[l],inScene=m.all.includes(target);
  let v=(m.gender===pref?0:1800)+(m.sc===target?0:inScene?(w?5:10):1000);
  v+=penalty(l,w,target);
  if(own){const count=Object.keys(suggestions(l,d)).length;v-=count/outfits[l].length*9}
  if(d===s.d[1]&&s.d[0].look===l)v+=w?3:6;
  return v;
 };
 return order.map(l=>[l,rank(l)]).sort((a,b)=>a[1]-b[1]).map(t=>t[0])
}
function preferredFor(d,i,gender=genderFor(d)){
 const tag=sceneList[i],tmp={...d,scene:i,styleChoice:gender,wxIndex:locationOfDay(d)};
 const matches=candidates(tmp).filter(l=>details[l].all.includes(tag)&&details[l].gender===gender);
 return matches[0]??null
}
function newChoice(d,why){
 if(d.plan!==null||d.lock!==null||custom(d.look,d)||(!why&&d.picked))return false;
 const best=preferredFor(d,d.scene)??candidates(d)[0]??null;
 if(best!=null&&best!==d.look){d.look=best;d.pose=1;return true}
 return false
}
function wearTip(l,plain,w=forecast()){
 if(!w)return plain;
 const m=details[l],indoor=l===23||l===21;
 if(indoor)return l===23?'按室内温度选，出门再换掉拖鞋。':w.feels<16?'礼裙按室内搭配，路上记得加一件厚外套。':plain;
 const t=w.feels;
 const early=w.largeGap?'早晚温差'+(w.high-w.low)+'°，':'';
 if(t<m.min-2)return (w.snowy?'有雪，':w.wet?'有雨，':'')+'这套偏薄，建议加'+(t<=3?'羽绒服和保暖内搭。':'外套，或换一套更暖的。');
 if(t>m.max+2)return '这套穿出门会热，试试短袖或轻薄的单品。';
 if(w.snowy)return '有雪，'+(t< -10?'再加保暖内衣和手套，鞋底要防滑。':'外套扣好，记得选防滑鞋、带手套。');
 if(w.wet){
  const when=w.sample?'雨天出门':day?'明天有雨':w.sky===2?'现在有雨':'稍晚可能有雨';
  return when+'，'+(t<7?'带伞，选防滑、耐湿的鞋。':m.features.includes('靴')?'带伞，裤脚收在靴口上方。':'带把伞，尽量选不怕湿的鞋。')
 }
 if(w.wind>=26)return '风比较大，'+(m.features.includes('防风')?'外套拉好，出门别忘了扣上领口。':'出门带件能挡风的外套。');
 if(t<=4)return '体感冷，外套里面加保暖层，鞋袜也选厚一点。';
 if(t>=27||w.high>=30&&w.low>=21)return w.sky===0?'日头足，穿轻薄一点，出门别忘了遮阳。':'天气比较热，选宽松透气的面料。';
 if(w.largeGap&&w.low<21)return early+(m.features.includes('叠穿')?'中午热了可以脱掉外层。':'建议带一件方便收纳的外套。');
 
 if(t<=12)return '早晚偏凉，'+(m.features.includes('保暖')?'室内脱掉外套也方便。':'内搭加一层薄针织更舒服。');
 return plain
}
function weatherLine(){
 const w=forecast(),city=labelCity(wx.city);
 const state=w?.sample?'模拟':wx.mode==='off'?'选择城市':wx.loading&&!w?(wx.city?city+' · 更新中':'正在获取天气'):!w?(wx.city?city+' · 重试天气':'选择城市看天气'):city;
 const trail=w&&!w.sample&&(wx.error||Date.now()-wx.cache.when>=3600000)?'缓存':'';
 return '<div class="weather">'+btn('wxPanel',icon(w?'sky'+w.sky:'loc','foreIcon')+'<b>'+esc(state)+'</b>'+(w?'<span>'+esc(wxSummary(w))+'</span>':'')+(trail?'<em>'+trail+'</em>':'')+icon('down','caret'),'wxEntry '+(w?'wx'+w.sky:''),label('城市和天气 '+esc(state)+' '+esc(wxSummary(w))))+'</div>'
}
function weatherTip(l,plain){
 const w=forecast();
 if(!w)return '<p class="tip">'+plain+'</p>';
 const text=wearTip(l,plain,w);
 const mismatch=l!==23&&l!==21&&(w.feels<details[l].min-2||w.feels>details[l].max+2);
 return '<p class="tip wxTip">'+(w.sample?btn('wxReal','退出模拟','link')+' ':'')+text+(mismatch&&preferredFor(active(),active().scene)!==l?btn('wxFit','按天气换','link'):'')+'</p>'
}
function needList(l){
 const w=forecast();if(!w||l===23)return '';
 let extra=[];
 if(w.wet&&!w.snowy)extra.push('雨伞');
 if(w.snowy||w.feels<=0)extra.push('手套');
 if(w.snowy)extra.push('防滑鞋');
 if(w.feels<details[l].min-2)extra.push(w.feels<3?'保暖外套':'薄外套');
 if(w.sky===0&&w.high>=26)extra.push('遮阳用品');
 if(w.largeGap&&w.high<27&&w.low<17&&!details[l].features.includes('叠穿')&&!details[l].features.includes('保暖'))extra.push('备用外套');
 const msg=extra.length?'还可以带上'+extra.slice(0,3).join('、')+'。':wearTip(l,'按清单拿齐就好。',w);
 return '<p class="listWeather">'+icon('sky'+w.sky)+'<span>'+(w.sample?'模拟 · ':'')+wxSummary(w)+'　'+msg+'</span></p>'
}
function beforeSimulation(d){
 const sim=wx.sim;
 if(!sim||s.d[sim.day]!==d||sim.suggested==null||sim.suggested!==d.look||d.plan===d.look||d.lock!==null||d.scene!==sim.original.scene||custom(d.look,d))return d;
 if(!candidates(d).includes(sim.original.look))return d;
 return {...d,look:sim.original.look,pose:sim.original.pose,picked:sim.original.picked}
}
function endSimulation(){
 if(!wx.sim)return;
 const d=s.d[wx.sim.day];Object.assign(d,beforeSimulation(d));wx.sim=null
}
function redrawWeather(explicit=false){
 const openForm=D.open&&!D.classList.contains('wxPanel');
 const changed=s.d.map((d,k)=>{if((k===day&&openForm)||k===wx.sim?.day)return false;return forecast(k)?newChoice(d,explicit):false});
 if(changed[day]){prior=null;undo=null;note=''}
 if(changed.some(Boolean))persist();
 if(view==='home')render();
 if(D.open&&D.classList.contains('wxPanel'))weatherPanel()
}
async function loadWeather(mode=wx.mode,fixed=wx.city,explicit=false,force=false){
 const seq=++wx.seq;wx.loading=true;wx.error='';let phase='city',city=fixed;
 const before={mode:wx.mode,city:wx.city};
 if(mode==='manual'&&validCity(fixed)){
  wx.mode=mode;wx.city=city;putKey(placeKey,{mode,city});
  if(!sameCity(wx.cache?.city,city)){wx.cache=null;putKey(dataKey,null)}
 }
 if(mode==='ip'&&explicit){
  wx.city=null;wx.mode='ip';putKey(placeKey,{mode:'ip'});wx.cache=null;putKey(dataKey,null)
 }
 if(explicit){endSimulation();skyOverride=null}
 if(view==='home')render();if(D.open&&D.classList.contains('wxPanel'))weatherPanel();
 try{
  if(mode==='device'){
   if(!navigator.geolocation)throw Error('不支持设备定位');
   const pos=await new Promise((yes,no)=>navigator.geolocation.getCurrentPosition(yes,no,{timeout:9000,maximumAge:600000,enableHighAccuracy:false}));
   city=findNearby(pos.coords.latitude,pos.coords.longitude,'设备附近');mode='manual';
  }else if(mode==='ip')city=await guessCity();
  if(seq!==wx.seq)return;
  if(!validCity(city))throw Error();
  wx.city=city;wx.mode=mode;
  if(mode==='manual')putKey(placeKey,{mode,city});
  if(!sameCity(wx.cache?.city,city)){wx.cache=null;putKey(dataKey,null)}
  if(!force&&wx.cache&&!wx.sim&&forecast(0)&&forecast(1)&&Date.now()-wx.cache.when<20*60000)return;
  phase='forecast';
  if(view==='home')render();
  if(D.open&&D.classList.contains('wxPanel'))weatherPanel();
  const raw=await getJSON(forecastURL(city),12500);
  if(seq!==wx.seq)return;
  wx.cache=parseForecast(raw,city);putKey(dataKey,wx.cache)
 }catch(err){
  if(seq!==wx.seq)return;
  if(mode==='device'){wx.mode=before.mode;wx.city=before.city;wx.error='设备定位未成功，直接选城市也能用。'}
  else if(phase==='city')wx.error='暂时没定位到城市，可以手动选。';
  else wx.error='天气暂时没更新，联网后可重试。';
 }finally{
  if(seq===wx.seq){wx.loading=false;redrawWeather(explicit);announce(wx.error||('已更新'+labelCity(wx.city)+'的天气'))}
 }
}
function startWeather(){
 if(wx.mode!=='off'){
  if(!forecast(0)||!forecast(1)||Date.now()-wx.cache.when>20*60000)loadWeather();
  else wx.city=wx.cache.city
 }
}
function weatherPanel(){
 const w=forecast(),nowcast=w&&w.temp!==null&&!day&&!w.sample;
 const name=w?.sample?'天气模拟':wx.city?esc(labelCity(wx.city)):'当地天气';
 let body='<div class="placeTools">'+btn('wxCity',icon('loc')+(wx.city?'换城市':'选择城市')+icon('next'),'locate')+btn('wxRefresh',icon('flip')+(wx.loading?'更新中':wx.mode==='off'?'按 IP 自动定位':'刷新'),'link',wx.loading?'disabled':'')+'</div>';
 if(wx.error)body+='<p class="wxNotice">'+esc(wx.error)+(w&&!w.sample?' 仍在显示上次预报。':'')+'</p>';
 if(w){
  const idx=day,txt=nowcast?'现在'+w.temp+'°':'全天 '+wxRange(w);
  const condition=w.sample?'仅本次模拟':(day?'明天预报':nowcast?'现在':'今日预报');
  body+='<div class="forecastBox wx'+w.sky+'"><div class="currentWx">'+icon('sky'+w.sky)+'<div><small>'+condition+'</small><strong>'+weatherName(w.code)+'　'+(nowcast?w.temp+'°':wxRange(w))+'</strong></div><span>'+(nowcast?'全天 '+wxRange(w):days[day])+'</span></div>'+
    '<div class="wxFacts"><div>体感<b>'+(nowcast?w.nowFeel:w.feels)+'°</b></div><div>降水概率<b>'+(w.rain==null?'—':w.rain+'%')+'</b></div><div>风速上限<b>'+(w.wind==null?'—':w.wind+' km/h')+'</b></div></div></div>';
  if(w.hours.length)body+='<div class="commuteHours">'+[8,12,18,21].map((hr,i)=>{let v=w.hours.find(x=>x.hour===hr);return v?'<div><span>'+['早上','中午','傍晚','夜间'][i]+' '+hr+'时</span>'+icon('sky'+skyCode(v.code))+'<strong>'+v.temp+'°</strong></div>':''}).join('')+'</div>';
  if(active().look!=null)body+='<p class="weatherExplain">'+wearTip(active().look,tips[active().look],w)+'</p>';
  if(!w.sample)body+='<p class="sourceMeta">'+esc(wx.city.via||'所选城市')+' · '+esc(wx.cache.days[0].date.slice(5))+' '+esc(wx.cache.days[0].at||'')+' 预报 · <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo</a></p>';
  const other=forecast(1-day);
  if(other&&!other.sample)body+=row('wxOther',days[1-day]+' · '+wxSummary(other),'切换日期查看推荐');
 }else{
  body+='<p class="weatherExplain">'+(wx.loading?'正在获取位置和天气，确认后会自动更新搭配。':'选个城市，按气温、降水和风力推荐衣服。')+'</p>'+hotCities();
 }
 body+='<div class="wxLab"><div class="spread"><b>试试不同天气</b>'+(w?.sample?btn('wxReal','退出模拟','link'):'')+'</div><p>同时预览穿搭和背景，不会修改已选清单。</p><div class="sampleButtons">'+climates.map((n,i)=>btn('wxSim'+i,icon('sky'+i)+n,'',sel(w?.sample&&w.sky===i))).join('')+'</div></div>';
 body+='<div class="wxFine">首页左侧的天气按钮只换背景。自动定位会由 IPwho.is 估算城市，按城市查询 Open-Meteo 天气。可手动选城或停用。'+btn('wxPrivacy','天气与位置设置','link')+'</div>';
 modal(name,body);D.classList.add('wxPanel')
}
const activeCities=['北京','上海','广州','深圳','杭州','成都','重庆','南京','武汉','西安','长沙','哈尔滨'];
function hotCities(){
 return '<div class="hotCities">'+activeCities.map(name=>{let i=cities.findIndex(c=>c[0]===name&&c[6]===1);return i<0?'':btn('wxPick'+i,name,'',sel(wx.city?.name===name))}).join('')+'</div>'
}
function searchCity(txt){
 let q=txt.toLowerCase().replace(/[\s'’·]/g,'').replace(/[üǖǘǚǜ]/g,'v');
 if(!q)return hotCities();
 const res=[];
 for(const [i,c] of cities.entries()){
  const [name,city,prov,py,,,level,large]=c,aliases=[name,large,py,...(name==='香港'?['hongkong']:name==='澳门'?['macau','macao']:name==='台北'?['taipei']:[])],titles=[city+name,prov+name,city+large,prov+city+large,city+'市'+large];
  let v=aliases.includes(q)?0:aliases.some(n=>n.startsWith(q))?1:titles.some(n=>n.includes(q))?3:aliases.some(n=>n.includes(q))?4:10;
  if(v<10)res.push([v*10+level,i])
 }
 res.sort((a,b)=>a[0]-b[0]);return res.length?res.slice(0,24).map(([,i])=>{
 const c=cities[i];return row('wxPick'+i,esc(c[7]),esc([...new Set([c[2],c[1]])].join(' · '))) }).join(''):'<p class="emptyMsg">没找到，试试城市名或区县名。</p>'
}
function cityPanel(){
 modal('选择城市','<input class="search" type="search" id="cityInput" autocomplete="off" placeholder="城市、区县或拼音" aria-label="搜索城市或区县">'+
 '<div id="cityHits">'+hotCities()+'</div>'+row('wxIP','IP 自动定位','自动估算所在城市，无需精确位置。','aim')+row('wxDevice','使用设备定位','在本机匹配附近区县，需允许一次定位。','loc')+
 '<p class="sourceMeta">城市搜索在本机完成。网络定位可能受移动网络或代理影响。</p>'+btn('wxPanel','返回天气','link'));
 const el=$('cityInput');el.oninput=()=>{$('cityHits').innerHTML=searchCity(el.value)};
 el.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('cityHits').querySelector('button')?.click()}
}
function wxAction(a){
 if(!a.startsWith('wx'))return false;
 if(a==='wxPanel')weatherPanel();
 else if(a==='wxPrivacy')modal('天气与位置设置','<p>选择自动定位后，IPwho.is 将根据网络地址估算城市。选定城市后不再使用 IP 定位。设备定位仅在你点击后请求，匹配工作在本机完成。</p><p class="above">只向 Open-Meteo 查询城市或区县的预报，不发送衣橱照片、衣名、柜号或设备精确坐标。预报在本机缓存最多 6 小时。停用后清除天气缓存。</p><p class="above">体验版使用 Open-Meteo 非商业接口，天气会影响搭配优先顺序和试衣背景。</p>'+btn('wxCity','选择位置方式','primary above')+btn('wxOff','停用联网天气','secondary below')+btn('wxPanel','返回天气','link below'));
 else if(a==='wxOff'){endSimulation();wx.seq++;Object.assign(wx,{mode:'off',city:null,loading:false,error:'',sim:null,cache:null});skyOverride=null;putKey(placeKey,{mode:'off'});putKey(dataKey,null);done('已停用联网天气。',false)}
 else if(a==='wxCity')cityPanel();
 else if(/^wxPick\d+$/.test(a)){
   let c=cities[+a.slice(6)];if(c){D.close();loadWeather('manual',cityRecord(c),true)}
 }
 else if(['wxIP','wxDevice','wxRefresh'].includes(a)){
  const mode=a==='wxIP'?'ip':a==='wxDevice'?'device':wx.mode==='off'?'ip':wx.mode;
  weatherPanel();loadWeather(mode,wx.city,true,true)
 }
 else if(/^wxSim[0-3]$/.test(a)){
  endSimulation();const {look,pose,picked,scene}=active();
  skyOverride=null;wx.sim={...sampleDay(+a.at(-1)),original:{look,pose,picked,scene},suggested:null};
  D.close();note='';prior=null;undo=null;
  if(newChoice(active(),true))wx.sim.suggested=active().look;
  render();announce('模拟'+climates[wx.sim.sky]+'，不修改实际天气')
 }
 else if(a==='wxReal'){endSimulation();skyOverride=null;D.close();if(forecast())newChoice(active(),false);done('',false)}
 else if(a==='wxOther'){D.close();browse('day'+(1-day))}
 else if(a==='wxFit'){const v=preferredFor(active(),active().scene);if(v!=null&&v!==active().look){record();go(v,'已按体感温度调整。')}}
 else return false;
 return true
}
let localDay=dateKey(0);
function resumeForecast(){
 if(document.hidden||D.open)return;
 rollCalendar();
 if(!wx.loading&&wx.mode!=='off'&&(!forecast(0)||!wx.cache||Date.now()-wx.cache.when>30*60000))loadWeather()
}
document.addEventListener('visibilitychange',resumeForecast);
addEventListener('online',resumeForecast);
setInterval(resumeForecast,15*60000);

function migrateCloset(){
 // Keep all personal photos in the existing IndexedDB; new sample identifiers
 // must never point to a different article from a previous catalog.
 const old=JSON.parse(localStorage.getItem('quick-styling-demo-v3')||'{}');
 const clean=items=>(items||[]).filter(i=>Number.isInteger(i)&&i>=0&&i<100000000);
 const result={laundry:clean(old.laundry)};
 for(let day=0;day<2;day++){
  const d=old[dateKey(day)];if(!d)continue;
  const valid=l=>Number.isInteger(l)&&l>=0&&l<4;
  const sub=Object.fromEntries(Object.entries(d.sub||{}).filter(([k,v])=>Number(k)<7&&v<100000000));
  result[dateKey(day)]={scene:Number.isInteger(d.scene)?d.scene:0,look:valid(d.look)?d.look:null,plan:valid(d.plan)?d.plan:null,worn:valid(d.plan)&&!!d.worn,sub,got:valid(d.plan)?clean(d.got):[],skip:clean(d.skip),lock:Number.isInteger(d.lock)&&d.lock<7?d.lock:null,pose:d.pose??1};
 }
 return result
}
function scenePicker(){
 const d=active(),gender=genderFor(d);
 const buttons=['女装','男装'].map((g,i)=>btn('styler'+i,g,'',sel(gender===g))).join('');
 const tiles=sceneList.map((txt,i)=>{
 const l=preferredFor(d,i);
 if(l==null)return '';
 return btn('venue'+i,film(l)+'<span>'+txt+'</span>','scell',sel(d.scene===i))}).join('');
 modal('准备去哪儿？','<div class="gender insideGender">'+buttons+'</div><div class="sceneMenu">'+tiles+'</div>'+btn('seeGallery','看全部 '+order.length+' 套穿搭'+icon('next'),'primary below'))
}
function styleAction(a){
 if(a!=='styler0'&&a!=='styler1')return false;
 const d=active(),gender=a==='styler0'?'女装':'男装';
 if(gender!==genderFor(d)){
  const v=preferredFor(d,d.scene,gender)??preferredFor(d,0,gender);
  if(v==null){blocked('请先取消保留单品，再换推荐类型。');return true}
  record();if(!details[v].all.includes(sceneList[d.scene]))d.scene=0;d.styleChoice=gender;d.look=v;d.picked=false;prior=null;
  render();persist()
 }
 scenePicker();return true
}
function aboutMaterials(){
 const refs=demoPosts.filter(p=>p.src);
 modal('素材与数据来源','<p>模特、白底单品图和棚拍小景由 AI 生成，用来演示搭配。背景随天气变化，画面不代表当地实景或本人试穿效果。</p><p class="above">广场中的示例照片来自 <a href="https://www.pexels.com/license/" target="_blank" rel="noopener noreferrer">Pexels</a>。文字是搭配示例，照片中的人物没有在本应用发帖或代言。</p><div class="sourceList">'+refs.map(o=>'<a href="'+esc(o.src)+'" target="_blank" rel="noreferrer">'+esc(o.title)+' ↗</a>').join('')+'</div><p>天气数据由 <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a> 提供，依照 <a href="https://creativecommons.org/licenses/by/4.0/" rel="noreferrer" target="_blank">CC BY 4.0</a> 展示和计算穿衣参考。IP 城市估算由 <a href="https://ipwhois.io/" target="_blank" rel="noreferrer">IPwho.is</a> 提供。</p><p class="above">城市搜索基于 <a href="https://github.com/xiangyuecn/AreaCity-JsSpider-StatsGov" target="_blank" rel="noreferrer">AreaCity</a> 的位置与拼音数据。只使用城镇中心的近似位置。</p><details class="above"><summary>城市数据许可</summary><small>'+esc("MIT License\n\nCopyright (c) 2019 xiangyuecn\n\nPermission is hereby granted, free of charge, to any person obtaining a copy\nof this software and associated documentation files (the \"Software\"), to deal\nin the Software without restriction, including without limitation the rights\nto use, copy, modify, merge, publish, distribute, sublicense, and/or sell\ncopies of the Software, and to permit persons to whom the Software is\nfurnished to do so, subject to the following conditions:\n\nThe above copyright notice and this permission notice shall be included in all\ncopies or substantial portions of the Software.\n\nTHE SOFTWARE IS PROVIDED \"AS IS\", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR\nIMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,\nFITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE\nAUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER\nLIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,\nOUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE\nSOFTWARE.\n")+'</small></details>')
}

// demoPosts is loaded from catalog.js
// Export the preview the user sees, never the private closet or source files.
let composition=null;
const publicName=i=>sceneItems[i]?.name||names[i]||'单品';
const genericPiece=i=>['连衣裙','半身裙','短裤','牛仔裤','长裤','西装','外套','靴子','运动鞋','凉鞋','鞋子','衬衫','卫衣','针织衫','上衣','雨伞','帽子','围巾','包'][catOf(publicName(i))]||'单品';
function getImageAsset(src){
 return new Promise((ok,no)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=()=>no(Error('有一张图片暂时打不开'));im.src=src})
}
function printFit(g,txt,x,y,w,size,weight=500,color='#21352c',where='center'){
 g.save();g.fillStyle=color;g.textAlign=where;g.textBaseline='middle';
 do{g.font=weight+' '+size+'px "PingFang SC","Microsoft YaHei",sans-serif';size--}while(g.measureText(txt).width>w&&size>15);
 g.fillText(txt,x,y,w);g.restore()
}
function renderRegion(g,im,frame,x,y,w,h){
 const [,sx,sy,sw,sh]=frame||[0,0,0,im.width,im.height],m=Math.min(w/sw,h/sh);
 g.drawImage(im,sx,sy,sw,sh,x+(w-sw*m)/2,y+(h-sh*m)/2,sw*m,sh*m)
}
function sketchSet(g,c,im,actor){
 const w=840,h=803,n=c.set%4;
 const background=g.createLinearGradient(0,0,0,h);
 background.addColorStop(0,['#f6f3ef','#edeeec','#d7e0e4','#dfe6ec'][c.sky]);
 background.addColorStop(1,['#eee6df','#e4e3df','#e5e6e6','#e1e5e8'][c.sky]);
 g.fillStyle=background;g.fillRect(0,0,w,h);
 const bw=im.width/2,bh=im.height/2;
 const back=document.createElement('canvas');back.width=w;back.height=560;
 const bg=back.getContext('2d');
 bg.drawImage(im,(n%2)*bw+5,Math.floor(n/2)*bh+4,bw-10,bh-8,0,0,w,560);
 bg.globalCompositeOperation='destination-in';
 const fade=bg.createLinearGradient(0,0,0,560);
 for(const [p,a] of [[0,0],[.28,1],[.97,1],[1,0]])fade.addColorStop(p,'rgba(0,0,0,'+a+')');
 bg.fillStyle=fade;bg.fillRect(0,0,w,560);g.drawImage(back,0,243);
 if(c.sky===3||c.sky===2){
  g.save();g.fillStyle=c.sky===3?'#d4e4f238':'#90aacc21';g.fillRect(0,0,w,h);
  for(let j=0;j<178;j++){
   const x=(j*547.4+3*j*j)%w,y=(j*251.8+4.33*j*j)%h;
   g.beginPath();if(c.sky===3){g.fillStyle='#ffffffe6';g.arc(x,y,1+j%4,0,6.29);g.fill()}else{g.strokeStyle='#6273824a';g.lineWidth=1.25;g.moveTo(x,y);g.lineTo(x-3,y+17+j%7);g.stroke()}
  }g.restore()
 }
 const shadow=g.createRadialGradient(0,0,0,0,0,145);
 shadow.addColorStop(0,'#39281d99');shadow.addColorStop(1,'#432c1900');
 g.save();g.translate(420,724);g.scale(1,.12);g.fillStyle=shadow;g.fillRect(-150,-150,300,300);g.restore();
 renderRegion(g,actor,frame(c.l,c.pose),55,46,730,685)
}
async function makeCard(c){
 const canvas=document.createElement('canvas');canvas.width=840;canvas.height=1120;
 const g=canvas.getContext('2d',{alpha:false}),bank=new Map();
 const imageFor=i=>{if(!bank.has(i))bank.set(i,modelPhoto(i));return bank.get(i)};
 const cells=await Promise.all(c.pieces.map(async i=>isPhoto(i)?[await getImageAsset(pics[i]),null]:[await imageFor(partBox(i)[0]),partBox(i)]));
 g.fillStyle='#fff';g.fillRect(0,0,840,1120);
 const count=cells.length;
 if(c.kind==='model'){
  const [im,actor]=await Promise.all([imageFor(plateSheet(c.set)),imageFor(frame(c.l,c.pose)[0])]);
  sketchSet(g,c,im,actor)
 }else if(c.kind==='photo'){
  const personal=await getImageAsset(c.photo);
  g.fillStyle='#f3f1eb';g.fillRect(0,0,840,803);
  renderRegion(g,personal,null,0,0,840,803)
 }
 if(c.kind!=='pieces'){
  g.fillStyle='#fff';g.fillRect(0,803,840,317);
  const w=768/count;
  cells.forEach(([im,box],i)=>{
   const x=36+w*(i+.5);renderRegion(g,im,box,x-w*.455,887,w*.91,166);
   printFit(g,c.items[i],x,1082,w-10,25)
  });
  printFit(g,c.title,38,848,584,36,650,'#21352c','left');
  printFit(g,c.kind==='model'?'AI 穿搭示范':'穿搭实拍',802,848,160,23,500,'#647168','right')
 }else{
  printFit(g,c.title,420,92,760,42,650);
  printFit(g,c.scene+'   /   '+count+' 件单品',420,155,760,26,450,'#647168');
  cells.forEach(([im,box],i)=>{
   const x=count===3&&i===2?420:i%2?605:235,y=count===2?365:i<2?226:640;
   renderRegion(g,im,box,x-159,y,318,count===2?414:316);
   printFit(g,c.items[i],x,y+(count===2?470:357),330,28)
  });
  printFit(g,c.own?'含衣橱实拍':'AI 单品示例',420,1084,580,22,450,'#647168')
 }
 const jpeg=canvas.toDataURL('image/jpeg',.93);
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.93));
 if(!blob||!jpeg.startsWith('data:image/jpeg'))throw Error('生成图片失败');
 return {jpeg,blob}
}
function openComposer(l,fromDetail=false){
 if(l==null||!order.includes(l)){modal('先选一套搭配','<p>选好喜欢的搭配，再分享给朋友。</p>'+btn('openGallery','去选穿搭','primary above'));return}
 const own=custom(l),sky=shownSky();
 const pieces=ids(l),items=outfits[l].map((i,k)=>isPhoto(pieces[k])?genericPiece(i):publicName(i));
 const venue=fromDetail||active().look!==l?details[l].sc:sceneList[active().scene];
 composition={l,pose:fromDetail?1:active().pose,own,kind:own?'pieces':'model',sky,set:plateFor(l,sky,venue),title:own?'我的'+venue+'搭配':title[l],pieces,items,scene:venue,note:'',photo:null,card:null,version:0,from:fromDetail?'detail':$('count')?'list':view};
 composeSheet()
}
function editMessage(){
 const c=composition;if(!c)return;
 if($('shareNote'))c.note=$('shareNote').value.trim().slice(0,120)
}
function shareInfo(msg){if($('shareInfo'))$('shareInfo').textContent=msg;announce(msg)}
function composeSheet(){
 const c=composition;if(!c)return;
 const switches=(!c.own?btn('cardModel','模特穿搭','',sel(c.kind==='model')):'')+btn('cardPieces','只看单品','',sel(c.kind==='pieces'))+
 (c.photo?btn('cardPhoto','我的照片','',sel(c.kind==='photo')):btn('uploadOutfit',icon('photo')+'加实拍',''));
 modal('分享穿搭','<div class="formats">'+switches+'</div>'+
 '<input id="shareFile" type="file" accept="image/jpeg,image/png,image/webp" hidden>'+
 '<div class="previewPaper"><button type="button" data-act="expandCard" aria-label="放大分享图" id="cardSheet" disabled>正在生成分享图…</button></div>'+
 (c.kind==='photo'?btn('uploadOutfit','重选照片','link changeShot'):'')+
 '<label class="shareCaption"><textarea id="shareNote" rows="2" maxlength="120" placeholder="说说你为什么喜欢这套穿搭（选填）" aria-label="分享文案">'+esc(c.note)+'</textarea></label>'+
 '<div class="minorBtns">'+btn('savePoster',icon('download')+'保存图片','', 'disabled')+btn('copyCaption',icon('copy')+'复制文案')+'</div>'+
 '<div class="sendBtns">'+btn('friendShare',icon('share')+'发给朋友','secondary','disabled')+btn('publishReview',icon('people')+'发到广场','primary','disabled')+'</div>'+
 '<p class="disclose" id="shareInfo" role="status">'+(c.own||c.kind==='photo'?'包含实拍，请检查照片里的个人信息。':'')+'分享图不带编号、存放位置或城市。</p>');
 D.classList.add('composer');$('shareFile').onchange=()=>readOutfit($('shareFile').files[0],c);
 refreshCard(c)
}
async function refreshCard(c){
 const current=++c.version;
 try{
  const card=c.card||await makeCard({...c});
  if(composition!==c||c.version!==current||!$('cardSheet')||!D.open)return;
  c.card=card;$('cardSheet').innerHTML='<img alt="'+esc(c.title)+'分享图预览" src="'+card.jpeg+'">'+icon('expand');
  D.querySelectorAll('button[disabled]').forEach(n=>n.disabled=false)
 }catch{if(composition===c&&$('cardSheet')){$('cardSheet').textContent='无法生成图片';shareInfo('图片暂时打不开，请重选照片，或复制文案分享。')}}
}
async function readOutfit(file,c){
 if(!file||!c)return;
 if(file.size>25*1024*1024||!/^image\/(jpeg|png|webp)$/.test(file.type)){shareInfo('请选择 25 MB 以内的 JPG、PNG 或 WebP 照片。');return}
 const objectURL=URL.createObjectURL(file);
 try{
  const im=await getImageAsset(objectURL);if(c!==composition||!D.open||!$('shareFile'))return;
  const stage=document.createElement('canvas'),k=Math.min(1,1680/Math.max(im.width,im.height));
  stage.width=Math.max(1,Math.round(im.width*k));stage.height=Math.max(1,Math.round(im.height*k));
  const g=stage.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,stage.width,stage.height);g.drawImage(im,0,0,stage.width,stage.height);
  editMessage();c.photo=stage.toDataURL('image/jpeg',.95);c.kind='photo';c.card=null;composeSheet()
 }catch{shareInfo('这张图片暂时打不开，请换一张。')}finally{URL.revokeObjectURL(objectURL)}
}
const shareText=c=>[c.title,c.items.join(' + '),c.note].filter(Boolean).join('\n');
async function copyForFriend(c){
 const msg=shareText(c);
 try{await navigator.clipboard.writeText(msg);shareInfo('文案已复制，可以粘贴给朋友。')}
 catch{
  const tmp=document.createElement('textarea');tmp.value=msg;tmp.readOnly=true;tmp.className='copyBox';$('shareInfo').replaceChildren(tmp);tmp.select();
  let ok=false;try{ok=document.execCommand('copy')}catch{}
  if(ok)shareInfo('文案已复制。');else shareInfoManual(tmp)
 }
}
function shareInfoManual(tmp){const t=$('shareInfo');if(t){t.replaceChildren('长按选中文案复制。',tmp);tmp.select()}}
function downloadCard(c){
 if(!c?.card)return;
 if(sendNativeCard(c, 'save'))return;
 const url=URL.createObjectURL(c.card.blob);
 const link=document.createElement('a');link.href=url;link.download=c.title+'.jpg';link.hidden=true;D.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),45000);
 shareInfo('已请求保存图片。若未下载，点大图后长按保存。')
}
async function shareWithFriend(c){
 if(!c?.card)return;
 if(sendNativeCard(c, 'share'))return;
 const file=new File([c.card.blob],c.title+'.jpg',{type:'image/jpeg'});
 const payload={files:[file],title:c.title,text:shareText(c)};
 try{
  if(navigator.share&&(!navigator.canShare||navigator.canShare({files:[file]}))){
   await navigator.share(payload);if(composition===c)shareInfo('已打开系统分享。');return
  }
 }catch(e){if(e.name==='AbortError'){if(composition===c)shareInfo('已取消系统分享。');return}}
 if(composition===c&&D.open)friendFallback()
}
function friendFallback(){
 const c=composition;if(!c?.card)return;
 modal('发给朋友','<p class="friendGuide">这个浏览器无法直接发送图片。保存后，可以在微信或其他聊天应用里发给朋友。</p><img class="sendPreview" alt="分享图片，可长按保存" src="'+c.card.jpeg+'"><div class="sendBtns">'+btn('copyCaption',icon('copy')+'复制文案','secondary')+btn('savePoster',icon('download')+'保存图片','primary')+'</div><p class="disclose" id="shareInfo" role="status">也可以长按图片保存。</p>'+btn('backComposer','返回编辑','link below'));
 D.classList.add('composer')
}
function composeAction(a,b){
 if(a==='shareDetail'){openComposer(gal.focus,true);return true}
 if(a==='newPost'){openComposer(active().look);return true}
 const c=composition;if(!c)return false;
 if(['cardModel','cardPieces','cardPhoto'].includes(a)){
  editMessage();const kind=a.slice(4).toLowerCase();if(c.kind!==kind&&!(kind==='model'&&c.own)){c.kind=kind;c.card=null;composeSheet()}return true
 }
 if(a==='uploadOutfit'){$('shareFile')?.click();return true}
 if(a==='backComposer'){composeSheet();return true}
 if(!c.card)return false;
 if(a==='expandCard'){
  editMessage();D.className='lightbox fullPoster';D.innerHTML='<img src="'+c.card.jpeg+'" alt="分享大图">'+btn('backComposer',icon('close'),'lens',label('返回分享预览'));return true
 }
 if(a==='friendShare'){editMessage();shareWithFriend(c);return true}
 if(a==='savePoster'){downloadCard(c);return true}
 if(a==='copyCaption'){editMessage();copyForFriend(c);return true}
 if(a==='publishReview'){editMessage();publishReview();return true}
 if(a==='confirmPublish'){publishPost(c,b);return true}
 return false
}
D.addEventListener('close',()=>{if(!D.open)composition=null});


// Public posts are independent of the private photo library. Only a final JPEG,
// an optional caption and public template fields cross the sharing boundary.
const sharedSite=document.querySelector('meta[name="wardrobe-wall"]')?.content==='shared'&&/^https?:$/.test(location.protocol);
const wallMode=sharedSite?'共享广场':'本机广场',heartKey='wardrobe-wall-stars-v1';
let wallDB=null,wallInit=null,socialList=[],socialFocus=null,wallTab=0,wallMessage='',wallError='',wallBack=0,wallY=0,wallBusy=false,wallVersion=0;
let wallHearts=readKey(heartKey,[]);if(!Array.isArray(wallHearts))wallHearts=[];
let wallChannel;
const wallNames=['推荐','已收藏','我发布的'];
const scopeText=sharedSite?'使用同一共享服务的人都能看到这张图和文案。':'体验版的广场发布仅保存在本机，不会公开。其他人可通过「发给朋友」收图。';
const wallKinds={model:'AI 示范',pieces:'单品搭配',photo:'穿搭实拍',sample:'灵感示例'};
function wallCardOK(o){
 return o&&/^[a-z0-9-]{4,80}$/.test(o.id)&&order.includes(o.look)&&typeof o.title==='string'&&Array.isArray(o.items)&&o.items.length===outfits[o.look].length&&typeof o.note==='string'&&sceneList.includes(o.scene)&&['model','photo','pieces'].includes(o.kind)&&
  (sharedSite?o.image==='/api/wall/'+o.id+'/image':typeof o.image==='string'&&/^data:image\/jpeg;base64,[a-zA-Z0-9+/]+=*$/.test(o.image))
}
async function wallRequest(url,method='GET',data){
 const ctl=new AbortController(),guard=setTimeout(()=>ctl.abort(),12000);
 try{
  const res=await fetch(url,{method,credentials:'same-origin',cache:'no-store',signal:ctl.signal,headers:method==='GET'?{}:{'Content-Type':'application/json','X-Wardrobe':'1'},body:data?JSON.stringify(data):undefined});
  if(!res.ok)throw Error(res.status===403?'请用发布时的浏览器操作。':res.status===413?'图片太大了，请换一张。':res.status===409?'广场已满，请先删除自己的旧帖。':'暂时无法连接广场，请稍后重试。');
  return await res.json()
 }finally{clearTimeout(guard)}
}
function prepareCommunity(){
 if(wallInit)return wallInit;
 try{wallChannel=new BroadcastChannel('wardrobe-posts-v1');wallChannel.onmessage=()=>refreshWall()}catch{}
 wallInit=(async()=>{
  try{
   if(!sharedSite){
    const r=indexedDB.open('wardrobe-wall-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('posts',{keyPath:'id'});wallDB=await request(r)
   }
   await refreshWall()
  }catch{wallError='浏览器存储不可用，仍可保存图片或发给朋友。';if(view==='social')wallPage()}
 })();
 return wallInit
}
async function refreshWall(announceIt=false){
 if(!sharedSite&&!wallDB)return;
 const version=++wallVersion;wallBusy=true;
 try{
  const entries=sharedSite?(await wallRequest('/api/wall')).posts:await request(wallDB.transaction('posts').objectStore('posts').getAll());
  if(version!==wallVersion)return;
  socialList=entries.filter(wallCardOK).sort((a,b)=>b.created-a.created);wallError='';
  if(announceIt)wallMessage='广场已更新'
 }catch{if(version===wallVersion)wallError='暂时无法刷新，仍可查看已有穿搭。'}
 finally{if(version===wallVersion){wallBusy=false;if(view==='social')wallPage()}}
}
async function localWrite(type,value){
 if(!wallDB)throw Error('本地存储不可用。');
 const tx=wallDB.transaction('posts','readwrite');const done=new Promise((yes,no)=>{tx.oncomplete=yes;tx.onabort=no});
 tx.objectStore('posts')[type](value);await done
}
function publishReview(){
 const c=composition;if(!c?.card)return;
 modal('发布到'+wallMode,'<img class="sendPreview" alt="即将发布的穿搭卡片" src="'+c.card.jpeg+'">'+(c.note?'<p class="postWords">'+esc(c.note)+'</p>':'')+
 '<div class="audience">'+icon('people')+'<span>'+scopeText+(c.kind==='photo'||c.own?' 照片中可见的内容会一同展示，请确认你有权分享。':'')+'</span></div>'+
 '<div class="sendBtns">'+btn('backComposer','返回编辑','secondary')+btn('confirmPublish',icon('send')+'确认发布','primary')+'</div><p class="disclose" id="shareInfo" role="status"></p>');
 D.classList.add('composer')
}
async function publishPost(c,b){
 if(!c?.card||b.disabled)return;
 b.disabled=true;b.textContent='正在发布';shareInfo('正在保存分享图…');
 const fields={title:c.title,note:c.note,look:c.l,kind:c.kind,scene:c.scene,items:c.items,image:c.card.jpeg};
 try{
  await prepareCommunity();
  let post;
  if(sharedSite){post=(await wallRequest('/api/wall','POST',fields)).post}
  else{post={...fields,id:'p'+Date.now().toString(36)+Math.random().toString(36).slice(2,11),mine:true,created:Date.now()};await localWrite('add',post)}
  if(!wallCardOK(post))throw Error('暂时无法发布。');
  wallVersion++;wallBusy=false;socialList=[post,...socialList.filter(z=>z.id!==post.id)];wallError='';
  wallTab=2;wallY=0;wallMessage='已发布到'+wallMode;
  wallChannel?.postMessage('update');
  if(D.open&&composition===c){D.close();openWall(false,true)}
  else if(view==='social')wallPage();
  announce(wallMessage)
 }catch(e){if(composition===c){b.disabled=false;b.innerHTML=icon('send')+'重新发布';shareInfo(sharedSite&&e.name==='Error'?e.message:'发布未完成，请检查存储空间或连接。你也可以保存图片。')}}
}
function openWall(fromHistory=false,afterPost=false){
 if(view!=='social'){wallBack=window.scrollY;if(!afterPost){wallTab=0;wallY=0;wallMessage=''}}
 if(D.open)D.close();socialFocus=null;
 if(!fromHistory&&location.hash!=='#community')history.pushState({page:'social'},'','#community');
 view='social';wallPage();window.scrollTo(0,wallY);
 if(wallInit&&!afterPost)refreshWall()
}
function exitWall(skipRender=false){
 if(view==='social')wallY=window.scrollY;
 view='home';socialFocus=null;wallMessage='';
 if(D.open)D.close();
 if(location.hash==='#community')history.replaceState({page:'home'},'',location.href.split('#')[0]);
 if(!skipRender){render();window.scrollTo(0,wallBack)}
}
const findPost=id=>socialList.find(x=>x.id===id)||demoPosts.find(x=>x.id===id);
function heartPostBtn(p,large=false){
 const on=wallHearts.includes(p.id);
 return btn('heartPost-'+p.id,icon('heart')+(large?(on?'已收藏':'收藏'):''),large?'wallHeart big':'wallHeart',sel(on)+' '+label((on?'取消收藏':'收藏')+esc(p.title)))
}
function wallPage(){
 syncDock('social');
 document.body.classList.add('gallerypage','socialpage');$('app').className='wallPage';$('nav').className='sitebar';$('nav').setAttribute('aria-label','穿搭广场');
 const posts=wallTab===2?socialList.filter(p=>p.mine):wallTab===1?wallHearts.map(findPost).filter(Boolean):socialList.concat(demoPosts);
 $('nav').innerHTML='<div class="showhead">'+btn('exitWall',icon('back')+days[day],'return')+'<h1>穿搭广场</h1>'+btn('newPost',icon('plus')+'发布','galleryfav addPost',label('发布我的穿搭'))+'</div>'+
 '<div class="socialTabs">'+wallNames.map((v,i)=>btn('wallTab'+i,v,'',sel(i===wallTab))).join('')+btn('wallReload',icon('flip'),'wallReload',label('刷新穿搭广场'))+'</div>';
 const feed=posts.map((post,k)=>{
  const sample=post.kind==='sample',title=esc(post.title);
  const flag=sample?'灵感示例':post.mine?'我的分享':wallKinds[post.kind];
  return '<article class="postTile '+(sample?'photoPost':'cardPost')+'"><button type="button" class="postCover" data-act="post-'+post.id+'" aria-label="查看'+title+'"><span class="postVisual"><img decoding="async" loading="'+(k<6?'eager':'lazy')+'" src="'+post.image+'" alt="'+title+'"><span class="postFlag">'+flag+'</span></span><b>'+title+'</b></button><div class="postLine"><span>'+esc(post.scene)+'</span>'+btn('inspire-'+post.id,'照着搭'+icon('next'),'inspireBtn',label('照着搭 '+title))+'</div>'+heartPostBtn(post)+'</article>'
 }).join('');
 const empty='<div class="emptyGallery">'+icon(wallTab===2?'photo':'heart')+'<h2>'+(wallTab===2?'分享你的第一套穿搭':'还没有收藏穿搭')+'</h2><p class="small">'+(wallTab===2?scopeText:'喜欢的穿搭点个爱心，下次可以直接找回来。')+'</p>'+btn(wallTab===2?'newPost':'wallTab0',wallTab===2?'分享这套穿搭':'看看推荐','soft below')+'</div>';
 const note=wallError||wallMessage;
 $('app').innerHTML=(note?'<div class="wallMsg" role="status">'+esc(note)+btn(wallError?'wallReload':'hideMsg',wallError?'重试':icon('close'),'link',label(wallError?'重新连接':'关闭提示'))+'</div>':'')+
 (feed?'<div class="wallFeed">'+feed+'</div>':empty)+
 '<div class="wallEnd"><p>'+(wallTab===2?scopeText:'标有「灵感示例」的照片是穿搭参考素材。')+'</p>'+btn('sourceInfo','素材说明','link')+btn('exitWall','返回'+days[day],'link')+'</div>'
}
function toggleWallHeart(post,b){
 const on=!wallHearts.includes(post.id);wallHearts=on?[post.id,...wallHearts]:wallHearts.filter(id=>id!==post.id);
 const stored=putKey(heartKey,wallHearts);if(!stored)wallMessage='收藏仅在本次打开时有效';
 if(view==='social'&&(wallTab===1||!stored))wallPage();
 document.querySelectorAll('[data-act="heartPost-'+post.id+'"]').forEach(n=>{n.setAttribute('aria-pressed',String(on));n.setAttribute('aria-label',(on?'取消收藏':'收藏')+post.title);if(n.classList.contains('big'))n.innerHTML=icon('heart')+(on?'已收藏':'收藏')});
 announce(on?'已收藏到穿搭广场':'已取消收藏')
}
function postDetail(post){
 if(!post)return;
 socialFocus=post;const l=post.look,sample=post.kind==='sample',count=ownCount(l),blocked=!canRecommend(l);
 const reference=sample?'相似穿法':post.kind==='model'?'同款示例':'搭配参考';
 const matchText=count?'用我的衣服搭 · '+count+' 件':'用我的衣服搭';
 const info=btn('zoomPost','<img alt="'+esc(post.title)+'" src="'+post.image+'">'+icon('expand'),'socialPic',label('放大查看穿搭'))+
 '<div class="postInfo"><div class="spread"><h2>'+esc(post.title)+'</h2>'+heartPostBtn(post,true)+'</div>'+
 '<div class="postMeta">'+esc(post.scene)+'　·　'+wallKinds[post.kind]+(post.mine?'　·　我的分享':'')+'</div>'+
 (post.note?'<p class="postWords">'+esc(post.note)+'</p>':'')+
 '<p class="postItems">'+post.items.map(esc).join('  /  ')+'</p>'+
 '<div class="templateCard">'+film(l)+'<div><small>'+reference+'</small><b>'+title[l]+'</b>'+(sample?'<small>选取款式相近的示例来配对</small>':'')+'</div></div>'+
 (blocked?'<p class="small">这套含近期穿过或暂不可用的单品，请先换成可穿的衣服。</p>':'')+
 '<div class="sendBtns">'+btn('tryTemplate','试试这套','secondary',blocked?'disabled':'')+btn('stylePost',matchText,'primary')+'</div>'+
 (sample?'<a class="sourcePost" href="'+esc(post.src)+'" rel="noreferrer" target="_blank">示例照片来自 Pexels ↗</a>':'')+
 (post.mine?btn('deletePost','删除我的分享','deletePost'):'')+'</div>';
 modal('穿搭详情','<div class="postDetail">'+info+'</div>');D.classList.add('wallDetails')
}
function usePost(post,match){
 if(!post)return;
 socialFocus=post;gal.focus=post.look;detailSet=[post.look];if(match)startMatch();else commitScene(false)
}
async function removePost(post,b){
 if(!post?.mine||b.disabled)return;b.disabled=true;
 try{
  if(sharedSite)await wallRequest('/api/wall/'+post.id,'DELETE');else await localWrite('delete',post.id);
  wallVersion++;wallBusy=false;socialList=socialList.filter(p=>p.id!==post.id);
  wallHearts=wallHearts.filter(i=>i!==post.id);putKey(heartKey,wallHearts);
  if(D.open&&socialFocus===post)D.close();socialFocus=null;wallMessage='已删除这条分享，衣橱里的衣服会保留。';wallChannel?.postMessage('update');
  if(view==='social')wallPage()
 }catch{shareInfo('暂时删不了，请检查连接并用发布时的浏览器重试。');b.disabled=false}
}
function socialAction(a,b){
 if(composeAction(a,b))return true;
 if(a==='community'){openWall();return true}
 if(a==='exitWall'){exitWall();return true}
 if(a==='wallReload'){wallMessage='';refreshWall(true);return true}
 if(a==='hideMsg'){wallMessage='';wallPage();return true}
 if(/^wallTab[012]$/.test(a)){wallTab=+a.slice(-1);wallMessage='';wallPage();window.scrollTo(0,0);return true}
 const found=a.match(/^(heartPost|post|inspire)-([a-z0-9-]+)$/);
 if(found){
  const p=findPost(found[2]);if(!p)return true;
  if(found[1]==='heartPost')toggleWallHeart(p,b);
  else if(found[1]==='inspire')usePost(p,true);
  else postDetail(p);
  return true
 }
 if(!socialFocus)return false;
 if(a==='zoomPost'){D.className='lightbox fullPoster';D.innerHTML='<img src="'+socialFocus.image+'" alt="'+esc(socialFocus.title)+'">'+btn('returnPost',icon('close'),'lens',label('返回详情'));return true}
 if(a==='returnPost'){postDetail(socialFocus);return true}
 if(a==='tryTemplate'||a==='stylePost'){usePost(socialFocus,a==='stylePost');return true}
 if(a==='deletePost'&&socialFocus.mine){modal('删除这条分享？','<p>删除后会从'+wallMode+'移除。你自己的衣橱和穿搭计划会保留。</p><div class="sendBtns">'+btn('returnPost','保留','secondary')+btn('removePost','确认删除','primary')+'</div><p id="shareInfo" role="status" class="disclose"></p>');return true}
 if(a==='removePost'){removePost(socialFocus,b);return true}
 return false
}
document.addEventListener('visibilitychange',()=>{if(view==='social'&&!document.hidden&&wallInit)refreshWall()});
window.addEventListener('storage',event=>{if(event.key===heartKey){const next=readKey(heartKey,[]);if(Array.isArray(next))wallHearts=next;if(view==='social')wallPage()}});

// The large view, closet and checklist all use item() and the same stable code.
let zoomGroup=[],zoomOrigin=null,intakeFlow=null;
function peekPhoto(i,fromGallery=false){
 const photo=isPhoto(i);
 return btn((fromGallery?'galleryPeek':'photoPeek')+i,'<span class="box">'+item(i)+'</span>'+icon('expand'),'lookCloser '+(fromGallery?'compact':'')+(photo?' personalPicture':''),label('放大查看'+nm(i)))
}
function productZoom(i,origin){
 if(origin){
  const from=origin==='gallery'?gal.focus:active().look;
  zoomOrigin={origin,i};
  const group=from!=null&&ids(from).includes(i)?ids(from):sceneItems[i]?ids(sceneItems[i].l):[i];
  zoomGroup=group.includes(i)?group:[i]
 }
 const k=zoomGroup.indexOf(i);
 if(k<0)return;
 const thumbs=zoomGroup.length>1?'<div class="quickPieces" role="group" aria-label="这套穿搭的单品">'+zoomGroup.map(v=>btn('photoSwitch'+v,'<span class="box">'+item(v)+'</span><small>'+code(v)+'</small>','quickPiece',sel(i===v)+' '+label(nm(v)+' '+code(v)))).join('')+'</div>':'';
 modal('单品大图','<div id="whiteFull" class="box">'+item(i)+'</div><div class="zoomHeading"><h3>'+nm(i)+'</h3><b>'+code(i)+'</b></div><p class="zoomPlace">'+(at(i)||'未记录位置')+'</p>'+thumbs+
  '<div class="sendBtns">'+btn('photoBack',icon('back')+'返回','secondary')+btn('photoOpen'+i,'单品详情','primary')+'</div>');
 D.classList.add('productLens');D.querySelector('.quickPiece[aria-pressed=true]')?.focus({preventScroll:true});
 const detail=$('whiteFull');let pointer=null;
 detail.onpointerdown=e=>{pointer=[e.clientX,e.clientY];detail.setPointerCapture?.(e.pointerId)};
 detail.onpointercancel=()=>pointer=null;
 detail.onpointerup=e=>{
  if(!pointer)return;const dx=e.clientX-pointer[0],dy=e.clientY-pointer[1];pointer=null;
  if(Math.abs(dx)>45&&Math.abs(dx)>1.3*Math.abs(dy)&&zoomGroup.length>1)productZoom(zoomGroup[(k+(dx>0?-1:1)+zoomGroup.length)%zoomGroup.length])
 };
 D.onkeydown=e=>{
  if(!D.classList.contains('productLens')||!['ArrowRight','ArrowLeft'].includes(e.key)||zoomGroup.length<2)return;
  e.preventDefault();productZoom(zoomGroup[(k+(e.key==='ArrowLeft'?-1:1)+zoomGroup.length)%zoomGroup.length])
 }
}
function replacementMenu(i){
 const l=active().look;if(l==null)return;
 const slot=outfits[l].find(k=>ref(k)===i);if(slot==null)return;
 const used=new Set(ids(l)),own=livePhotos().filter(id=>!used.has(id));
 const fit=t=>score(publicName(slot),info[t]?.name||'');
 own.sort((a,b)=>fit(b)-fit(a)||b-a);
 const cards=own.map(t=>btn('use'+t+'-'+slot,'<span class="box">'+item(t)+'</span><span class="nm">'+nm(t)+'</span><span class="sku">'+code(t)+'</span>','product')).join('');
 modal('替换'+nm(i),'<div class="replaceNote">'+(cards?'选一件实拍衣物，其余单品保留。':'拍下想穿的那件，其他单品保持不变。')+'换好后会显示实拍清单。</div>'+
  btn('snapReplace'+slot,icon('photo')+'拍照或从相册选','primary above')+
  (cards?'<div class="fullgrid above">'+cards+'</div>':'')+
  (isPhoto(i)?row('detach'+i,'恢复示例单品',publicName(slot)):'')+
  row('swap'+i,'换一套不含它的搭配','从现有造型里重新推荐。')+btn('item'+i,'返回单品','link backProduct'))
}
function startIntake(mode,slot=null){
 const l=mode==='repair'?active().plan:mode==='replace'?active().look:gal.focus;
 intakeFlow={mode,l,slot};
 const heading=slot==null?'拍照入库':'换成我的'+esc(genericPiece(slot));
 modal(heading,picker()+'<p class="above">一次拍一件，尽量铺平在干净的浅色背景上，留出完整边缘。</p><p class="disclose">只保存在这台设备的当前浏览器。保存后回到这套搭配。</p><div id="error" class="notice"></div>'+btn('cancelIntake','返回搭配','link backProduct'))
}
function finishIntake(i){
 if(!intakeFlow)return false;
 const {mode,l,slot}=intakeFlow;intakeFlow=null;
 if(mode==='repair'&&repairValid()){repairDraft.replacements[slot]=i;repairPanel();return true}
 if(mode==='replace'&&l===active().look&&outfits[l].includes(slot)){use(i,slot);return true}
 if(!draftMapping||l!==gal.focus)return false;
 if(slot!=null&&outfits[l].includes(slot)){draftMapping[slot]=i;matchSheet();return true}
 const scoreFor=slot=>matchesPurpose(slot,i)?score(publicName(slot),info[i]?.name||''):0;
 const slots=outfits[l].filter(t=>!draftMapping[t]).sort((a,b)=>scoreFor(b)-scoreFor(a));
 if(slots.length&&scoreFor(slots[0])>=44){draftMapping[slots[0]]=i;matchSheet();return true}
 modal('放到哪个位置？','<p>'+nm(i)+' 已存入衣橱，选一下它在这套搭配里的位置。</p><div class="products above" style="--cols:'+Math.max(3,outfits[l].length)+'">'+outfits[l].map(slot=>btn('mapFresh'+i+'-'+slot,'<span class="box">'+item(slot)+'</span><span class="nm">'+nm(slot)+'</span>','product')).join('')+'</div>'+btn('backPair','先放进衣橱','link backProduct'));
 return true
}
function productAction(a,b){
 const part=a.match(/^(photoPeek|galleryPeek|photoSwitch|photoOpen|pickReplacement|seeOutfit|snapReplace|addPair)(\d+)$/);
 if(part){
  const i=+part[2];
  if(part[1]==='photoPeek')productZoom(i,'home');
  else if(part[1]==='galleryPeek')productZoom(i,'gallery');
  else if(part[1]==='photoSwitch')productZoom(i);
  else if(part[1]==='photoOpen')zoomOrigin?.origin==='gallery'?catalogueAction('piece'+i,b):singleItem(i);
  else if(part[1]==='pickReplacement')replacementMenu(i);
  else if(part[1]==='seeOutfit'){detailSet=[i];galleryPick(i)}
  else if(part[1]==='snapReplace')startIntake('replace',i);
  else if(part[1]==='addPair')startIntake('match',i);
  return true
 }
 if(a==='photoBack'&&zoomOrigin){zoomOrigin.origin==='gallery'?catalogueAction('piece'+zoomOrigin.i,b):singleItem(zoomOrigin.i);return true}
 if(a==='addMatch'){startIntake('match');return true}
 if(a==='cancelIntake'&&intakeFlow){const old=intakeFlow;intakeFlow=null;old.mode==='repair'?repairPanel():old.mode==='replace'?replacementMenu(ref(old.slot)):matchSheet();return true}
 const m=a.match(/^mapFresh(\d+)-(\d+)$/);
 if(m&&draftMapping){draftMapping[+m[2]]=+m[1];matchSheet();return true}
 return false
}
D.addEventListener('close',()=>{if(!D.open){intakeFlow=null;zoomOrigin=null;zoomGroup=[];D.onkeydown=null}});


// A conservative, local still-photo assistant. A plain background is estimated
// from all four borders. Only connected background is removed. The full,
// unmodified original stays in IndexedDB even when the square cover is used.
const localPhotos={};
let draftCover=null,draftCoverURL='',prefersOriginal=false,photoJob=0;
function dropDraftCover(){
 if(draftCoverURL)URL.revokeObjectURL(draftCoverURL);
 draftCover=null;draftCoverURL='';prefersOriginal=false
}
function setPhotoItem(i,source,cover){
 const prev=localPhotos[i];
 if(prev)for(const src of [prev.raw,prev.cover])if(src&&src!==source&&src!==cover)URL.revokeObjectURL(src);
 localPhotos[i]={raw:source,cover:cover||''};syncPhoto(i)
}
function syncPhoto(i){
 const entry=localPhotos[i];if(!entry)return;
 pics[i]=info[i]?.original||!entry.cover?entry.raw:entry.cover
}
function discardPhoto(i){
 for(const u of [localPhotos[i]?.raw,localPhotos[i]?.cover])if(u)URL.revokeObjectURL(u);
 delete localPhotos[i];delete pics[i]
}
function newCanvas(w,h){
 const el=document.createElement('canvas');el.width=w;el.height=h;return el
}
async function plainCover(img){
 const W=img.naturalWidth||img.width,H=img.naturalHeight||img.height;
 if(Math.min(W,H)<120||Math.max(W,H)>Math.min(W,H)*3.5)return null;
 const scale=Math.min(1,870/Math.max(W,H)),w=Math.round(W*scale),h=Math.round(H*scale),size=w*h;
 const temp=newCanvas(w,h),g=temp.getContext('2d',{willReadFrequently:true});
 g.fillStyle='#fff';g.fillRect(0,0,w,h);g.drawImage(img,0,0,w,h);
 const data=g.getImageData(0,0,w,h),a=data.data;
 const block=Math.max(5,Math.round(Math.min(w,h)*.047));
 const corner=(x0,y0)=>{
  const c=[[],[],[]];
  for(let y=y0;y<y0+block;y+=2)for(let x=x0;x<x0+block;x+=2){
   const t=(y*w+x)*4;for(let k=0;k<3;k++)c[k].push(a[t+k])
  }
  return c.map(row=>row.sort((a,b)=>a-b)[Math.floor(row.length/2)])
 };
 const corners=[corner(0,0),corner(w-block,0),corner(0,h-block),corner(w-block,h-block)];
 if([0,1,2].some(k=>Math.max(...corners.map(c=>c[k]))-Math.min(...corners.map(c=>c[k]))>64))return null;
 const diff=new Uint8Array(size),edges=[];
 for(let y=0;y<h;y++){
  const t=y/(h-1),left=[],slope=[];
  for(let k=0;k<3;k++){
   left[k]=corners[0][k]*(1-t)+corners[2][k]*t;
   slope[k]=(corners[1][k]*(1-t)+corners[3][k]*t-left[k])/(w-1)
  }
  for(let x=0;x<w;x++){
   const n=y*w+x,i=4*n,r=a[i]-left[0]-x*slope[0],q=a[i+1]-left[1]-x*slope[1],b=a[i+2]-left[2]-x*slope[2];
   const delta=Math.max(Math.abs(r),Math.abs(q),Math.abs(b),1.25*Math.abs(r-q),1.25*Math.abs(q-b),1.25*Math.abs(b-r));
   diff[n]=Math.min(255,Math.round(delta));
   if(y<3||x<3||x>=w-3||y>=h-3)edges.push(diff[n])
  }
 }
 edges.sort((a,b)=>a-b);
 const noise=edges[Math.floor(edges.length*.95)];
 if(noise>26||edges[Math.floor(edges.length*.99)]>44)return null;
 const cutoff=Math.max(10,Math.min(38,Math.round(noise*1.45+6)));
 const mask=new Uint8Array(size),queue=new Int32Array(size);let head=0,tail=0;
 const push=n=>{if(!mask[n]&&diff[n]<=cutoff){mask[n]=1;queue[tail++]=n}};
 for(let x=0;x<w;x++){push(x);push((h-1)*w+x)}
 for(let y=0;y<h;y++){push(y*w);push(y*w+w-1)}
 while(head<tail){
  const n=queue[head++],x=n%w;
  if(x)push(n-1);if(x+1<w)push(n+1);if(n>=w)push(n-w);if(n+w<size)push(n+w)
 }
 if(tail<size*.13||tail>size*.985)return null;
 const groups=[],tags=new Int32Array(size);
 const grow=n=>{if(!mask[n]&&!tags[n]){tags[n]=groups.length+1;queue[tail++]=n}};
 for(let i=0;i<size;i++){
  if(mask[i]||tags[i])continue;
  let l=w,t=h,r=0,b=0,strong=0;
  head=tail=0;grow(i);
  while(head<tail){
   const n=queue[head++],x=n%w,y=Math.floor(n/w);
   l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y);
   if(diff[n]>cutoff+22)strong++;
   if(x)grow(n-1);if(x+1<w)grow(n+1);if(n>=w)grow(n-w);if(n+w<size)grow(n+w)
  }
  groups.push({tag:groups.length+1,area:tail,l,t,r,b,strong});
  if(groups.length>8000)return null
 }
 groups.sort((p,q)=>q.area-p.area);const first=groups[0];
 if(!first||first.area<size*.021||first.strong/first.area<.32)return null;
 const keep=groups.filter(v=>v.area>first.area*.026);
 if(keep.length>4||keep.reduce((sum,x)=>sum+x.area,0)<(size-mask.reduce((s,n)=>s+n,0))*.89)return null;
 const x0=Math.min(...keep.map(o=>o.l)),x1=Math.max(...keep.map(o=>o.r));
 const y0=Math.min(...keep.map(o=>o.t)),y1=Math.max(...keep.map(o=>o.b));
 const bw=x1-x0+1,bh=y1-y0+1;
 if(x0<3||y0<3||x1>w-4||y1>h-4||bw<w*.09||bh<h*.09||bw*bh<size*.05)return null;
 if(keep.reduce((sum,v)=>sum+v.area,0)/(bw*bh)<.24)return null;
 const selected=new Uint8Array(groups.length+2);for(const v of keep)selected[v.tag]=1;
 for(let n=0;n<size;n++){
  const i=n*4;
  if(!selected[tags[n]]){a[i]=255;a[i+1]=255;a[i+2]=255;continue}
  if(diff[n]<cutoff+10&&(mask[n-1]||mask[n+1]||mask[n-w]||mask[n+w])){
   const weight=Math.min(1,(diff[n]-cutoff+4)/14);
   for(let k=0;k<3;k++)a[i+k]=Math.round(a[i+k]*weight+255*(1-weight))
  }
 }
 g.putImageData(data,0,0);
 const side=Math.min(960,Math.max(420,Math.ceil(Math.max(bw,bh)/.875))),card=newCanvas(side,side),ctx=card.getContext('2d');
 const z=side*.875/Math.max(bw,bh);
 ctx.fillStyle='#fff';ctx.fillRect(0,0,side,side);ctx.imageSmoothingQuality='high';
 ctx.drawImage(temp,x0-1,y0-1,bw+2,bh+2,(side-z*(bw+2))/2,(side-z*(bh+2))/2,(bw+2)*z,(bh+2)*z);
 return await new Promise(ok=>card.toBlob(ok,'image/jpeg',.94))
}
function coverOptions(i=null){
 const pic=i===null?{raw:draftUrl,cover:draftCoverURL}:localPhotos[i];
 const id=i==null?'new':i,picSrc=pic.cover&&!prefersOriginal?pic.cover:pic.raw;
 return '<div class="coverChooser" data-photo-id="'+id+'"><img alt="单品照片预览" id="photoShow" src="'+picSrc+'" class="front">'+
 (pic.cover?'<div class="coverToggle">'+btn('coverWhite','白底单品','',sel(!prefersOriginal))+btn('coverRaw','拍摄原图','',sel(prefersOriginal))+'</div><p class="disclose">已在本机整理白底，可随时切回原图。</p>':
 '<p class="disclose">'+(i==null?'这次保留原图。拍单件时用纯色背景，四周留空，更容易得到白底图。':'保留拍摄原图。')+'</p>')+'</div>'
}
function switchCover(a){
 if(!['coverWhite','coverRaw'].includes(a))return false;
 const section=D.querySelector('.coverChooser');if(!section)return true;
 prefersOriginal=a==='coverRaw';
 const entry=section.dataset.photoId==='new'?{raw:draftUrl,cover:draftCoverURL}:localPhotos[+section.dataset.photoId];
 $('photoShow').src=prefersOriginal||!entry.cover?entry.raw:entry.cover;
 section.querySelectorAll('button').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.act===a)));return true
}
async function incoming(f){
 if(!f)return;
 const fail=msg=>{if($('error'))$('error').textContent=msg};
 if(!db){fail('浏览器未开启本地存储，请使用普通浏览窗口。');return}
 if(!f.type.startsWith('image/')||f.size>35*1024*1024){fail('请选不超过 35 MB 的图片。');return}
 if(draftUrl)URL.revokeObjectURL(draftUrl);
 dropDraftCover();draftUrl=URL.createObjectURL(f);
 const ticket=++photoJob,url=draftUrl,source=$('album');
 fail('正在本机整理单品图…');
 let loaded;
 try{loaded=await getImageAsset(url)}catch{if(ticket===photoJob)fail('这张图片暂时打不开，请试用 JPG 或 PNG。');return}
 if(!D.open||ticket!==photoJob||!source?.isConnected)return;
 let cover;try{cover=await plainCover(loaded)}catch{}
 if(!D.open||ticket!==photoJob||!source?.isConnected)return;
 if(cover){draftCover=cover;draftCoverURL=URL.createObjectURL(cover)}
 pending=f;
 modal('新衣物',coverOptions()+'<div class="autoNumber">保存后自动编号 · 仅存当前浏览器</div>'+inputFields(null)+btn('saveNew',icon('tick')+'保存到衣橱','primary above'));
 if(intakeFlow?.slot!=null){$('name').value=publicName(intakeFlow.slot);$('name').setAttribute('title','按你选择的单品预填，可修改')}
}
function edit(i,back){
 editBack=back;prefersOriginal=!!info[i]?.original;
 modal('编辑衣物 '+code(i),(isPhoto(i)?coverOptions(i):'<div class="panelPiece"><div class="box">'+item(i)+'</div></div>')+inputFields(i)+btn('saveEdit'+i,'保存修改','primary above')+(isPhoto(i)?btn('delete'+i,'删除这件衣物','plainlink below'):''))
}
D.addEventListener('close',()=>{if(!D.open){photoJob++;dropDraftCover()}});


// The calendar, daily choices, confirmed wear events and laundry are independent.
// One event uses stable garment IDs. A template slot is also kept as a fallback
// so a just-worn piece cannot immediately reappear as its own sample image.
const ROTATION_DAYS=7,MS_DAY=86400000;
function civilNumber(iso){
 const match=/^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(iso));if(!match)return NaN;
 const year=+match[1],month=+match[2]-1,date=+match[3],n=Date.UTC(year,month,date);
 const t=new Date(n);return t.getUTCFullYear()===year&&t.getUTCMonth()===month&&t.getUTCDate()===date?n/MS_DAY:NaN
}
function civilKey(n){const dt=new Date(n*MS_DAY);return [dt.getUTCFullYear(),dt.getUTCMonth()+1,dt.getUTCDate()].join('-')}
function shortDate(n){const dt=new Date(n*MS_DAY);return (dt.getUTCMonth()+1)+'月'+dt.getUTCDate()+'日'}
const planDay=(d=active())=>civilNumber(localDay)+locationOfDay(d);
const stampToday=()=>civilNumber(localDay);
const dayName=n=>n===stampToday()?'今天':n===stampToday()-1?'昨天':shortDate(n);
let wearIndexSource=null,wearIndex=new Map(),recentSlots=new Map(),storageWarning=false,wearReady=false;
const validGarment=i=>Number.isSafeInteger(i)&&i>=0&&(isPhoto(i)?!!pics[i]:!!productsAtlas[i]);
function buildWearIndex(){
 if(wearIndexSource===s.wearLog)return;
 wearIndexSource=s.wearLog;wearIndex=new Map();recentSlots=new Map();
 for(const event of s.wearLog||[]){
  for(const [j,id] of event.items.entries()){
   if(!wearIndex.has(id)||wearIndex.get(id)<event.on)wearIndex.set(id,event.on);
   const slot=event.slots[j];
   if(slot!=null&&slot!==id&&(!recentSlots.has(slot)||recentSlots.get(slot)<event.on))recentSlots.set(slot,event.on)
  }
 }
}
function restUntil(i,d=active(),includeSlot=true){
 buildWearIndex();
 let last=wearIndex.get(i);
 if(includeSlot&&!isPhoto(i)&&recentSlots.has(i))last=Math.max(last??-Infinity,recentSlots.get(i));
 if(last==null)return null;
 const on=planDay(d);return last<=on&&on<last+ROTATION_DAYS?last+ROTATION_DAYS:null
}
function whyUnavailable(i,d=active()){
 if(!validGarment(i))return '单品已移除';
 if(s.laundry.includes(i))return '在洗';
 if(d.skip.includes(i))return '当天不穿';
 if(restUntil(i,d)!=null)return restUntil(i,d,false)==null?'同款刚穿过':'近 7 天穿过';
 return ''
}
function available(i,d=active()){return !whyUnavailable(i,d)}
function canRecommend(l,d=active()){return order.includes(l)&&ids(l,d).every(i=>available(i,d))}
function isLogged(d=active()){
 return d.plan!=null&&d.worn&&!!d.wearId&&s.wearLog.some(v=>v.id===d.wearId&&v.on===planDay(d)&&v.look===d.plan)
}
function planProblems(d=active()){
 if(d.plan==null||isLogged(d))return [];
 return outfits[d.plan].filter(slot=>!available(ref(slot,d),d))
}
function setUnselected(d){d.worn=false;d.wearId=null;d.plan=null;d.got=[]}
function selectPlan(l,d=active()){
 d.look=l;d.plan=l;d.worn=false;d.wearId=null;d.got=[]
}
function keepCurrentDates(source){
 const today=stampToday();
 const clean=ev=>{
  if(!ev||!Number.isInteger(ev.on)||ev.on<0||ev.on>today||!Array.isArray(ev.items)||typeof ev.id!=='string'||!/^[\w-]{1,70}$/.test(ev.id))return null;
  const items=[],slots=[];
  ev.items.forEach((i,j)=>{
   if(!validGarment(i)||items.includes(i))return;
   const slot=ev.slots?.[j];
   items.push(i);slots.push(validGarment(slot)&&!isPhoto(slot)?slot:null)
  });
  if(!items.length)return null;
  return {id:ev.id,on:ev.on,items,slots,look:order.includes(ev.look)?ev.look:null}
 };
 const records=Array.isArray(source?.wearLog)?source.wearLog.map(clean).filter(Boolean):[];
 // Old versions kept an explicit 'worn' flag on a day but never on selection alone.
 if(!Array.isArray(source?.wearLog)){
  for(const [key,v] of Object.entries(source||{})){
   const stamp=civilNumber(key);
   if(!isFinite(stamp)||stamp>today||stamp<today-ROTATION_DAYS+1||v?.worn!==true||!order.includes(v.plan))continue;
   const all=outfits[v.plan],actual=all.map(j=>ref(j,v)),hasReal=actual.some(isPhoto);
   const slots=all.filter((_,j)=>!hasReal||isPhoto(actual[j]));
   const rec=clean({id:'legacy-'+stamp,on:stamp,look:v.plan,items:slots.map(slot=>ref(slot,v)),slots});
   if(rec){records.push(rec);const d=s.d[stamp-today];if(d&&d.plan===v.plan)d.wearId=rec.id}
  }
 }
 return records
}
function restoreWear(source){
 s.wearLog=keepCurrentDates(source);
 s.laundry=[...new Set((Array.isArray(source?.laundry)?source.laundry:[]).filter(validGarment))];
 for(const d of s.d){
  d.skip=(Array.isArray(d.skip)?d.skip:[]).filter(validGarment);
  d.sub=Object.fromEntries(Object.entries(d.sub||{}).filter(([slot,i])=>productsAtlas[+slot]&&isPhoto(i)&&validGarment(i)));
  if(!order.includes(d.plan))setUnselected(d);
  d.got=Array.isArray(d.got)&&d.plan!=null?d.got.filter(i=>ids(d.plan,d).includes(i)):[];
  if(!isLogged(d)){d.worn=false;d.wearId=null}
  if(!sceneList[d.scene])d.scene=0
 }
 settleChoices(true);wearReady=true;
 if(!Array.isArray(source?.wearLog)&&s.wearLog.length)persist()
}
function settleChoices(restore=false){
 for(const [k,d] of s.d.entries()){
  if(d.lock!=null&&!available(d.lock,d))d.lock=null;
  const validPlan=d.plan!=null&&!planProblems(d).length;
  if(restore&&validPlan&&(d.look==null||d.look===d.plan||!canRecommend(d.look,d)))d.look=d.plan;
  if(d.look===d.plan&&isLogged(d))continue;
  if(!canRecommend(d.look,d)||(d.lock!==null&&!ids(d.look,d).includes(d.lock))){
   if(d.lock!=null&&!candidates(d).length)d.lock=null;
   const l=preferredFor(d,d.scene)??candidates(d)[0]??null;
   d.look=l;d.picked=false;
   if(l!=null&&!details[l].all.includes(sceneList[d.scene]))d.scene=sceneList.indexOf(details[l].sc);
   if(k===day)prior=null
  }
  if(restore&&forecast(k))newChoice(d,false)
 }
}
function loadDay(source,initial=false){
 const target=stampToday();
 s.d=days.map((_,i)=>({...blank(),...(source[civilKey(target+i)]||{})}));
 restoreWear(source);if(!initial){undo=null;prior=null;note=''}
}
function rollCalendar(){
 if(!wearReady||localDay===dateKey(0))return false;
 if(D.open)D.close();
 const was=stampToday(),data=read();daySnapshot=storedCalendar();
 if(storageWarning){data.laundry=s.laundry;data.wearLog=s.wearLog;data[civilKey(was+1)]=s.d[1]}
 localDay=dateKey(0);day=0;skyOverride=null;wx.sim=null;resetWearSheets();
 loadDay(data);render();announce('已切换到今天，最近穿过和在洗的衣物继续暂停推荐。');return true
}
function saveDays(){
 if(wardrobeChangesPending())return;
 const first=stampToday();
 const payload={laundry:s.laundry,wearLog:s.wearLog||[],[civilKey(first)]:beforeSimulation(s.d[0]),[civilKey(first+1)]:beforeSimulation(s.d[1])};
 try{const raw=JSON.stringify(payload);localStorage.setItem(key,raw);daySnapshot=raw;storageWarning=false}
 catch{storageWarning=true;announce('存储空间不足，本次改动只保留到关闭页面。')}
}
function removeWearItem(i){
 s.wearLog=s.wearLog.flatMap(ev=>{
  const pos=ev.items.indexOf(i);if(pos<0)return [ev];if(ev.items.length===1)return [];
  return [{...ev,items:ev.items.filter((_,j)=>j!==pos),slots:ev.slots.filter((_,j)=>j!==pos)}]
 });
 for(const d of s.d)if(!isLogged(d)){d.wearId=null;d.worn=false}
}
// Every change re-evaluates the real garment, including original wardrobe photos.
// Do not match functionally different coats on the basis of "outerwear" alone.
function coatType(txt){
 if(/防晒|薄款|超薄|薄外套|皮肤衣|轻薄防/.test(txt)&&!/羽绒|棉服/.test(txt))return 'light';
 if(/羽绒|派克服|棉服|棉衣|面包服|防寒/.test(txt))return 'insulated';
 if(/大衣|羊绒外套|毛呢外套/.test(txt))return 'coat';
 if(/冲锋衣|雨衣|防水夹克/.test(txt))return 'shell';
 if(/风衣/.test(txt))return 'trench';
 if(/针织开衫|开衫/.test(txt))return 'cardigan';
 if(/运动外套|运动夹克/.test(txt))return 'active';
 return ''
}
function matchesPurpose(slot,proposed,d=active()){
 const wanted=publicName(slot),name=info[proposed]?.name||'';
 if(!name)return false;
 const target=coatType(wanted),own=coatType(name);
 if(target&&target!==own)return false;
 if(own&&catOf(wanted)===6&&!target&&own==='light'&&weatherIn(d)?.feels<13)return false;
 if(/雪地靴/.test(wanted)&&!/雪地靴|加绒|保暖/.test(name))return false;
 if(/长裤|西裤|阔腿裤|牛仔裤/.test(wanted)&&/短裤/.test(name))return false;
 return true
}
function fillExactPlan(l,d=active()){
 if(l==null||custom(l,d)||d.plan===l||!canRecommend(l,d)||d.lock!=null)return false;
 const map=suggestions(l,d),photos=livePhotos(d),selected={};
 for(const slot of outfits[l]){
  const i=map[slot];if(i==null||!matchesPurpose(slot,i,d))continue;
  const n=info[slot]?.name||publicName(slot);
  // A vague name or two matching pieces always need the owner's decision.
  if(score(n,info[i]?.name)!==120)continue;
  if(photos.filter(j=>score(n,info[j]?.name)===120&&matchesPurpose(slot,j,d)).length!==1)continue;
  selected[slot]=i
 }
 Object.assign(d.sub,selected);return Object.keys(selected).length>0
}
function planNow(l){
 const d=active();
 if(!canRecommend(l,d))return blocked('这套有近期穿过、在洗或暂不可用的单品，请换一套。');
 record();fillExactPlan(l,d);selectPlan(l,d);d.picked=true;
 done('已选好'+days[day]+'的搭配。');checklist()
}
function changeLaundry(i,where='home'){
 if(!validGarment(i))return;
 const clean=s.laundry.includes(i);record();
 if(clean)s.laundry=s.laundry.filter(x=>x!==i);
 else{
  s.laundry=[...s.laundry,i];
  for(const d of s.d){
   if(d.lock===i)d.lock=null;
   if(!isLogged(d))d.got=d.got.filter(x=>x!==i)
  }
 }
 if(repairDraft)repairDraft=null;
 settleChoices();
 const until=restUntil(i);
 const msg=clean?nm(i)+(until?'已洗好，'+shortDate(until)+'起再推荐。':'已洗好，已解除在洗状态。'):nm(i)+'已记为在洗，洗好前不自动推荐。';
 persist();render();
 if(where==='history'){historyHub(historyTab,msg);announce(msg)}
 else done(msg,false)
}
function toggleSkip(i){
 const d=active(),remove=d.skip.includes(i);record();
 d.skip=remove?d.skip.filter(x=>x!==i):[...d.skip,i];
 if(!remove){if(d.lock===i)d.lock=null;if(!isLogged(d))d.got=d.got.filter(x=>x!==i)}
 settleChoices();done(nm(i)+(remove?'已取消当天跳过。':'已从'+days[day]+'推荐移除。'))
}
const recentEvents=()=>s.wearLog.filter(ev=>ev.on<=stampToday()&&ev.on>stampToday()-ROTATION_DAYS).sort((a,b)=>b.on-a.on);
const calendarTimer=setInterval(()=>{if(!document.hidden&&!D.open)rollCalendar()},60000);
addEventListener('pageshow',()=>{if(rollCalendar())startWeather()});

// Refresh this browser's other tabs after a wear, laundry or wardrobe edit.
// A change notice contains a local item number, never an image or personal name.
const photoSignal=key+':item';
function storedCalendar(){try{return localStorage.getItem(key)}catch{return null}}
let daySnapshot=storedCalendar(),syncingPieces=0;
function announcePhotoEdit(i){
 try{localStorage.setItem(photoSignal,String(i)+'/'+Date.now()+'/'+Math.random().toString(36).slice(2))}catch{}
}
function receiveCalendar(force=false){
 if(!wearReady||syncingPieces||storageWarning)return false;
 const raw=storedCalendar();
 if(!force&&raw===daySnapshot)return false;
 daySnapshot=raw;
 if(rollCalendar())return true;
 const source=raw?read():{};
 const history=D.open&&D.classList.contains('wearHistory'),drawer=D.open&&!!$('find');
 // Keep an unfinished upload, city search or personal post in place.
 const writing=D.open&&!!D.querySelector('textarea, #name, input[type=file], input[type=text], input[type=search]')&&!drawer;
 if(D.open&&!writing&&!history&&!drawer)D.close();
 if(writing&&intakeFlow)intakeFlow=null;
 wx.sim=null;skyOverride=null;resetWearSheets();draftMapping=null;
 loadDay(source);render();
 if(drawer)closet(false);
 if(history)historyHub(historyTab);
 announce('衣橱和穿着记录已更新。');return true
}
function wardrobeChangesPending(){
 if(!wearReady||storageWarning)return false;
 if(syncingPieces){announce('正在更新衣橱，请稍后再试。');return true}
 return receiveCalendar()
}
async function refreshLocalPiece(i){
 if(!db||!Number.isSafeInteger(i)||i<0)return;
 syncingPieces++;
 try{
  const tx=db.transaction(['originals','details']);
  const [photo,meta]=await Promise.all([isPhoto(i)?request(tx.objectStore('originals').get(i-6)):null,request(tx.objectStore('details').get(i))]);
  if(isPhoto(i)&&photo){
   info[i]=meta||{name:photo.name,place:photo.place,original:!!photo.original};
   setPhotoItem(i,URL.createObjectURL(photo.blob),photo.cover?URL.createObjectURL(photo.cover):'')
  }else if(isPhoto(i)){discardPhoto(i);delete info[i]}
  else if(meta&&validGarment(i))info[i]=meta;
 }catch{announce('衣橱更新失败，刷新后再试。')}
 finally{syncingPieces--;if(!syncingPieces)receiveCalendar(true)}
}
window.addEventListener('storage',e=>{
 if(e.key===photoSignal&&e.newValue)refreshLocalPiece(Number(e.newValue.split('/')[0]));
 if(e.key===key)receiveCalendar()
});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)receiveCalendar()},true);
window.addEventListener('pageshow',()=>receiveCalendar(),true);


// Recording wear is an explicit action. Neither choosing, packing, sharing,
// planning tomorrow nor doing laundry implies that any garment was worn.
let wearingDraft=null,repairDraft=null,historyTab='recent';
function resetWearSheets(){wearingDraft=null;repairDraft=null}
D.addEventListener('close',()=>{if(!D.open)resetWearSheets()});
const uniqueValues=arr=>Array.from(new Set(arr));
const displayCode=i=>isPhoto(i)?code(i):'示例 '+code(i);
function wearDayBadge(d=active()){
 const ev=s.wearLog.find(e=>e.id===d.wearId);
 if(!ev)return '';
 return (ev.items.some(isPhoto)?'已穿 ':'已试记 ')+ev.items.length+' 件'
}
function wornTodayPanel(d){
 const ev=s.wearLog.find(v=>v.id===d.wearId);
 const partial=ev.items.length!==ids(d.plan,d).length||ev.items.some(i=>!ids(d.plan,d).includes(i)),wash=ev.items.filter(i=>s.laundry.includes(i)).length;
 const heading=ev.items.some(isPhoto)?'这次穿过的单品':'这次试记的单品';
 const hint=(partial?'仅下方单品计入记录。':'')+shortDate(ev.on+ROTATION_DAYS)+'起再推荐'+(wash?'，在洗的还需洗好。':'。');
 return '<section class="choices wornToday"><div class="spread"><div class="caption">'+heading+'</div><span class="eventCount">'+icon('tick')+wearDayBadge(d)+'</span></div><p class="tip">'+hint+'</p>'+
 '<div class="products loggedPieces" style="--cols:'+Math.max(3,ev.items.length)+'">'+ev.items.map(i=>tile(i,'on')).join('')+'</div></section>'
}
function planFeedback(d){
 if(isLogged(d)){
  const count=planProblems(s.d[1]).length;
  return count?btn('tomorrowFix',icon('calendar')+'<span>明天的计划有 '+count+' 件要换</span><strong>调整</strong>'+icon('next'),'planWarning'):''
 }
 return '<div class="feedback wearFeedback"><span class="saved">'+icon('tick')+(day?'已安排到明天':'已选好 · 未记穿着')+'</span>'+
  (day===0?btn('worn',custom(d.look)?'记录已穿':'试记已穿','plainlink'):'')+btn('clear','取消选择','plainlink')+'</div>'
}
function routineNotice(){
 const d=active(),issues=planProblems(d);
 let html=storageWarning?'<p class="wearAlert">浏览器暂时无法保存，本次改动在关闭后会丢失。</p>':'';
 if(issues.length){
  const count=issues.length,reason=uniqueValues(issues.map(slot=>whyUnavailable(ref(slot,d),d))).join('、');
  html+=btn('repairPlan',icon('calendar')+'<span><b>原计划有 '+count+' 件要换</b><small>'+reason+(count===outfits[d.plan].length?'，请调整原计划':'，其他单品已保留')+'</small></span><strong>调整</strong>'+icon('next'),'planWarning')
 }
 return html
}
function wearNav(){
 const entries=recentEvents(),total=new Set(entries.flatMap(e=>e.items)).size;
 return '<div class="wearNav">'+btn('wearLog',icon('calendar')+'<span>近 7 天记录</span><b>'+total+'</b>','',label('查看近七天穿着记录，共 '+total+' 件'))+
 btn('washingLog',icon('rain')+'<span>在洗</span><b>'+s.laundry.length+'</b>','',label('查看在洗衣物，共 '+s.laundry.length+' 件'))+'</div>'
}
function closetGroups(found,q){
 const photos=found.filter(isPhoto),samples=found.filter(i=>!isPhoto(i));
 const grid=arr=>'<div class="fullgrid">'+arr.map(i=>tile(i,'all')).join('')+'</div>';
 if(!found.length)return '<p class="info">没找到这件，试试编号、名称或位置。</p>';
 const mine=photos.length?'<div class="wearSection">我的衣服 · '+photos.length+' 件</div>'+grid(photos):q?'':'<div class="closetEmpty">还没有自己的衣物，拍一件常穿的试试。</div>';
 return mine+(samples.length?'<details class="sampleDrawer" '+(q||!photos.length?'open':'')+'><summary>示例衣橱 · '+samples.length+' 件</summary>'+grid(samples)+'</details>':'')
}
function tileStatus(i){
 const until=restUntil(i);
 if(s.laundry.includes(i))return '在洗';
 if(active().skip.includes(i))return '当天不穿';
 if(until)return new Date(until*MS_DAY).getUTCMonth()+1+'/'+new Date(until*MS_DAY).getUTCDate()+' 起推荐';
 return code(i)
}
function statusLabel(i){
 const until=restUntil(i),laundry=s.laundry.includes(i);
 if(!until&&!laundry)return '';
 const intro=until?(restUntil(i,active(),false)==null?'这件示例的对应衣物近期穿过':dayName(until-ROTATION_DAYS)+'穿过'):'';
 const reason=until?intro+'，'+shortDate(until)+'起'+(laundry?'且洗好后':'')+'再自动推荐。':'正在清洗，标记洗好后再检查是否可推荐。';
 return '<div class="wearHint">'+icon(laundry?'rain':'calendar')+'<span>'+(laundry&&until?'在洗 · ':'')+reason+'</span></div>'
}
function quickRecordRow(i){
 if(day!==0||!isPhoto(i)||s.laundry.includes(i))return '';
 buildWearIndex();const stamp=wearIndex.get(i);
 if(stamp===stampToday())return '';
 return row('manualWear'+i,stamp&&stamp>stampToday()-7?'今天又穿了这件':'补记今天穿过','只记录实际穿着，七天从今天重新计算。','calendar')
}
function checklistFooter(ready,d,l){
 const logged=isLogged(d),demo=!custom(l,d);
 let intro=day?'明天的计划只用于备衣。穿过后再记录。':logged?'已记录实际穿过的单品，洗衣状态单独管理。':'选好、拿齐都不算已穿。穿过后再记录，7 天内不重复推荐。';
 if(!day&&demo&&!logged)intro='这套是示例。试记只影响示例推荐，不会记入你的实拍衣物。';
 const tools=day?btn('close',ready?'已备齐':'留到明天看','primary'):
  '<div class="wearFootButtons">'+btn('close',ready?'完成':'先收起','secondary')+
  btn(logged?'wearLog':'worn',logged?'查看穿着记录':demo?'试记已穿':'记录已穿','primary')+'</div>';
 return '<div class="listBottom wearFooter"><p>'+intro+'</p>'+tools+'<div class="spread">'+btn('share',icon('share')+'分享穿搭','plainlink')+
 (logged?btn('clear','另选一套','plainlink'):undo&&note.includes('选好')?btn('undo','撤销这次选择','plainlink'):btn('clear','取消这套','plainlink'))+'</div></div>'
}
function openWear(single=null){
 if(day!==0)return blocked('明天的搭配只是计划，实际穿过后再记。');
 const d=active();
 if(single==null&&isLogged(d))return historyHub('recent');
 if(single==null&&planProblems(d).length)return beginRepair();
 if(single==null&&(d.plan==null||!chosen()))return;
 const fromPlan=single==null||(chosen()&&!isLogged(d)&&ids(d.plan).includes(single));
 const plan=fromPlan?d.plan:null;
 if(single!=null&&(!isPhoto(single)||!pics[single]||s.laundry.includes(single)))return;
 const slots=fromPlan?outfits[plan]:[null];
 const entries=slots.map(slot=>({id:slot==null?single:ref(slot),slot}));
 const actual=entries.filter(r=>isPhoto(r.id));
 const options=actual.length?actual:entries;
 const picked=options.filter(row=>single==null||row.id===single).map(row=>row.id);
 if(!picked.length)return;
 wearingDraft={on:stampToday(),options,plan,partial:entries.length-options.length,demo:!actual.length,selected:new Set(picked),single};
 showWearDraft()
}
function extraWearItems(r){
 return livePhotos(s.d[0]).filter(i=>!r.options.some(p=>p.id===i)).sort((a,b)=>b-a)
}
function showWearExtras(){
 const r=wearingDraft;if(!r)return;
 const items=extraWearItems(r);if(!items.length)return showWearDraft();
 const buttons=items.map(i=>btn('wearAdd'+i,'<span class="box">'+item(i)+'</span><span class="nm">'+nm(i)+'</span><span class="sku">'+code(i)+'</span>','product',label('补选'+nm(i)+' '+code(i)))).join('');
 modal('补选实际穿过的衣物','<p class="wearLead">'+(r.demo?'改用实拍衣物记录后，示例不会计入。':'点选一件加入记录，原搭配不会改变。')+'</p><div class="fullgrid above">'+buttons+'</div>'+btn('wearBack','返回确认','secondary above'));
 D.classList.add('wearSheet')
}
function addWearItem(i){
 const r=wearingDraft;
 if(!r||!extraWearItems(r).includes(i))return;
 if(r.demo){r.options=[];r.demo=false;r.selected.clear()}
 r.options.push({id:i,slot:null});r.selected.add(i);showWearDraft()
}
function showWearDraft(){
 const r=wearingDraft;if(!r)return;
 const total=r.options.length,count=r.selected.size;
 const cards=r.options.map(({id:i})=>{
  const on=r.selected.has(i);
  return btn('wearToggle'+i,'<span class="box">'+item(i)+'<span class="wCheck">'+(on?icon('tick'):'')+'</span></span><span class="wearName">'+nm(i)+'</span><small>'+displayCode(i)+'</small>','wearChoice',sel(on)+' '+label((on?'取消记录':'记录')+nm(i)))
 }).join('');
 const until=shortDate(r.on+ROTATION_DAYS);
 const lead=r.demo?'这是一次示例体验，实拍衣橱不会受影响。':r.single!=null&&restUntil(r.single)!=null?'再次穿过后，从今天重新计算 7 天。':total>1?'只勾实际穿过的单品，没穿的点一下取消。':'确认实际穿过后，再记入今天的穿着。';
 const extra=r.single==null&&extraWearItems(r).length?btn('wearMore',(r.demo?'用我的衣物记录':'从衣橱补选其他单品')+icon('next'),'wearMore'):'';
 const foot=extra+(r.partial?'<p class="wearSub">搭配中的参考单品不计入记录。</p>':'')+
 '<div class="wearHint">'+icon('calendar')+'<span>从今天起 7 天内不自动推荐，<b>'+until+'</b>起恢复。洗衣状态另记。</span></div>';
 modal(r.demo?'试记今天的穿搭':'今天穿了哪几件？','<p class="wearLead">'+lead+'</p><div class="wearChoices" style="--wear-cols:'+Math.min(total,4)+'">'+cards+'</div>'+
  foot+'<div class="wearFootButtons">'+btn('cancelWear','先不记','secondary')+btn('confirmWear',icon('tick')+(r.demo?'确认试记':'确认已穿')+' '+count+' 件','primary',count?'':'disabled')+'</div>');
 D.classList.add('wearSheet')
}
function finishWear(b){
 const r=wearingDraft;if(!r?.selected.size||b.disabled)return;
 if(r.on!==stampToday()||day!==0||r.plan!=null&&(r.plan!==active().plan||!chosen())){wearingDraft=null;return blocked('计划已经变化，请重新确认穿过的单品。')}
 const rows=r.options.filter(x=>r.selected.has(x.id));
 if(rows.some(x=>s.laundry.includes(x.id)||!validGarment(x.id)))return blocked('有衣物已在洗或已移除，请重新确认。');
 b.disabled=true;
 const ev={id:'w'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9),on:r.on,items:rows.map(v=>v.id),slots:rows.map(v=>v.slot),look:r.plan};
 s.wearLog=[ev,...s.wearLog];
 const d=active();if(r.plan!=null){d.worn=true;d.wearId=ev.id}
 undo=null;wearingDraft=null;prior=null;endSimulation();skyOverride=null;
 settleChoices();note='';persist();render();
 const follow=planProblems(s.d[1]).length;
 const tip=(r.demo?'已试记 ':'已记录 ')+ev.items.length+' 件，'+shortDate(ev.on+ROTATION_DAYS)+'起再推荐。';
 announce(tip);
 modal(r.demo?'已试记穿搭':'已记录今天的穿着',
 '<p class="wearLead">'+tip+'洗衣状态可单独标记。</p>'+
 '<div class="wearMini">'+ev.items.map(i=>'<span class="box">'+item(i)+'</span>').join('')+'</div>'+
 (follow?btn('tomorrowFix',icon('calendar')+'<span>明天的计划有 '+follow+' 件要换<small>'+(follow===outfits[s.d[1].plan].length?'原计划已保留，点这里调整':'其余单品和已拿进度已保留')+'</small></span>'+icon('next'),'planWarning'):'')+
 (storageWarning?'<p class="wearAlert">存储空间不足，记录只能保留到关闭页面。</p>':'')+
 '<div class="wearFootButtons">'+btn('wearLog','穿着与洗衣','secondary')+btn('close','完成','primary')+'</div>'+btn('cancelEvent-'+ev.id,'刚才点错了，撤销','link undoWear'));
 D.classList.add('wearSheet')
}
function historyLine(i,cleanMode=false){
 const dirty=s.laundry.includes(i),until=restUntil(i,s.d[0],false);
 const short=until?shortDate(until)+'起再推荐':'已过 7 天';
 const text=dirty?(until?'在洗 · '+shortDate(until)+'起且洗好后可用':'在洗 · 洗好后恢复可用'):short;
 return '<div class="wearLine">'+btn('item'+i,'<span class="box">'+item(i)+'</span><span><b>'+nm(i)+'</b><small>'+displayCode(i)+' · '+text+'</small></span>','wearOpen',label('查看'+nm(i)))+
 btn('historyWash'+i,dirty?'洗好了':'标为在洗','wearWash '+(dirty?'clean':''),label((dirty?'标为洗好':'标为在洗')+' '+nm(i)))+'</div>'
}
function historyHub(tab='recent',msg=''){
 historyTab=tab;const list=recentEvents(),dirty=s.laundry;
 const tabs='<div class="wearTabs">'+btn('wearLog','近 7 天穿过','',sel(tab==='recent'))+btn('washingLog','在洗 '+dirty.length,'',sel(tab==='wash'))+'</div>';
 let plain='';
 if(tab==='recent'){
  plain=list.map(ev=>{
   const sample=ev.items.every(i=>!isPhoto(i));
   return '<section class="eventSection"><div class="eventHead"><h3>'+dayName(ev.on)+(sample?' · 示例':'')+' · '+ev.items.length+' 件</h3>'+btn('cancelEvent-'+ev.id,'撤销这次','link')+'</div>'+ev.items.map(i=>historyLine(i)).join('')+'</section>'
  }).join('')||'<div class="wearZero">'+icon('calendar')+'<h3>最近还没有穿着记录</h3><p>选好衣服后，在拿衣清单点「记录已穿」。也能从衣橱单独补记。</p></div>'
 }else plain=dirty.length?dirty.map(i=>historyLine(i,true)).join(''):'<div class="wearZero">'+icon('rain')+'<h3>目前没有在洗的衣物</h3><p>可在穿着记录或单品详情里标为在洗。</p></div>';
 const blurb=tab==='recent'?'穿过当天算第 1 天，第 8 天起再推荐。重复穿着按最近一次计算。':'在洗期间不推荐。提前洗好也会等到 7 天结束。';
 modal('穿着与洗衣',tabs+'<p class="wearLead">'+blurb+'</p>'+(msg?'<p class="wearHint" role="status">'+msg+'</p>':'')+plain+btn('closet','回到我的衣橱','link undoWear'));
 D.classList.add('wearSheet','wearHistory')
}
function cancelEvent(id,confirmed){
 const ev=s.wearLog.find(m=>m.id===id);if(!ev)return;
 if(!confirmed){
  const dirty=ev.items.some(i=>s.laundry.includes(i));
  modal('撤销这次穿着？','<p class="wearLead">'+dayName(ev.on)+'的 '+ev.items.map(nm).join('、')+' 将移出这次穿着记录。其他穿着和洗衣状态保留。</p>'+
  (dirty?'<p class="wearHint">其中有衣物仍在洗，洗好前不会自动推荐。</p>':'')+
  '<div class="wearFootButtons">'+btn('wearLog','保留记录','secondary')+btn('removeEvent-'+id,'确认撤销','primary')+'</div>');return
 }
 s.wearLog=s.wearLog.filter(m=>m.id!==id);
 for(const d of s.d){if(d.wearId===id){d.wearId=null;d.worn=false}}
 undo=null;note='';settleChoices();persist();render();
 historyHub('recent','这次穿着已撤销，其他记录已保留。')
}


// If a planned garment becomes unavailable, hold the plan until the user
// accepts a replacement. Never invent an owned substitute.
function beginRepair(){
 const d=active(),l=d.plan,issues=planProblems(d);
 if(l==null||!issues.length){
  if(l==null)return;
  d.look=l;d.lock=null;done();checklist();return
 }
 const map=suggestions(l,d),replacements={};
 const used=new Set(ids(l,d));for(const slot of issues){
  const proposed=map[slot];
  if(proposed!=null&&!used.has(proposed)&&available(proposed,d)&&matchesPurpose(slot,proposed,d)&&score(publicName(slot),info[proposed]?.name)>=72){
   replacements[slot]=proposed;used.add(proposed)
  }
 }
 repairDraft={l,idx:day,on:planDay(),replacements};repairPanel()
}
function repairValid(){
 return !!repairDraft&&repairDraft.idx===day&&repairDraft.on===planDay()&&repairDraft.l===active().plan&&planProblems().length>0
}
function repairOptions(slot){
 const d=active(),l=repairDraft.l,changes=repairDraft.replacements;
 const used=new Set(outfits[l].filter(s=>s!==slot).map(s=>changes[s]??ref(s)));
 const name=publicName(slot);
 return livePhotos(d).filter(i=>!used.has(i)).sort((a,b)=>score(name,info[b]?.name)-score(name,info[a]?.name))
}
function repairPanel(){
 if(!repairValid())return;
 const {l,replacements}=repairDraft,issues=planProblems(),d=active(),more=issues.filter(slot=>replacements[slot]==null).length;
 let html='<p class="wearLead">'+days[day]+'原计划还有 '+issues.length+' 件需要替换。'+(outfits[l].length>issues.length?'其余单品和已拿进度会保留。':'可以换成衣橱里其他可穿的衣物。')+'</p>';
 html+='<div class="repairChoices">'+outfits[l].map(slot=>{
  const i=ref(slot),change=issues.includes(slot),next=replacements[slot];
  const title=next!=null?nm(i)+' → '+nm(next):nm(i);
  const sub=change?(next!=null?whyUnavailable(i)+' · 待确认 '+code(next):whyUnavailable(i)+' · 选择替换'):(d.got.includes(i)?'保留 · 已拿到':'保留')+' · '+code(i);
  const content='<span class="box">'+item(next??i)+'</span><span><b>'+title+'</b><small>'+sub+'</small></span>';
  return change?btn('fixSlot'+slot,content+icon('next'),'wearOpen fixLineItem'):('<div class="wearOpen fixLineItem kept">'+content+icon('tick')+'</div>')
 }).join('')+'</div>';
 if(!more)html+=btn('applyFix','确认替换 '+issues.length+' 件','primary above');
 else if(!livePhotos().length)html+='<p class="wearSub">暂时没有可用的实拍衣物。点上面的单品可以添加，或另外选一套。</p>';
 html+=btn('backToPicks','先看看其他推荐','secondary above')+btn('dropPlan','取消原计划','link undoWear');
 modal('调整'+days[day]+'的计划',html);D.classList.add('wearSheet')
}
function selectRepair(slot){
 if(!repairValid()||!planProblems().includes(slot))return;
 const arr=repairOptions(slot),name=nm(ref(slot));
 modal('替换'+name,'<p class="wearLead">只列出当天可用的实拍衣物。选好后再确认替换。</p>'+
 (arr.length?'<div class="fullgrid above">'+arr.map(i=>btn('fixWith'+slot+'-'+i,'<span class="box">'+item(i)+'</span><span class="nm">'+nm(i)+'</span><small>'+code(i)+'</small>','product',sel(i===repairDraft.replacements[slot]))).join('')+'</div>':'<p class="wearSub">衣橱里暂时没有多余的可穿单品。</p>')+
 btn('addFix'+slot,icon('photo')+'添加一件衣物','secondary above')+btn('fixBack','返回调整计划','link undoWear'))
}
function commitRepair(){
 if(!repairValid())return;
 const d=active(),{l,replacements}=repairDraft,next={...d.sub};
 for(const slot of planProblems()){
  const k=replacements[slot];if(k==null||!available(k,d)||!isPhoto(k))return repairPanel();next[slot]=k
 }
 const orderIds=ids(l,{...d,sub:next});
 if(uniqueValues(orderIds).length!==orderIds.length||!orderIds.every(i=>available(i,d)))return beginRepair();
 record();d.sub=next;d.got=d.got.filter(i=>orderIds.includes(i));d.look=l;d.lock=null;
 if(!details[l].all.includes(sceneList[d.scene]))d.scene=sceneList.indexOf(details[l].sc);
 d.styleChoice=details[l].gender;d.picked=true;d.worn=false;d.wearId=null;
 repairDraft=null;done('已更新'+days[day]+'的单品。');checklist()
}
function wearAction(a,b){
 if(rollCalendar()||wardrobeChangesPending())return true;
 if(a==='wearLog'||a==='washingLog'){historyHub(a==='wearLog'?'recent':'wash');return true}
 if(a==='worn'){openWear();return true}
 if(a==='wearMore'){showWearExtras();return true}
 if(a==='wearBack'){showWearDraft();return true}
 if(a==='confirmWear'){finishWear(b);return true}
 if(a==='cancelWear'){
  const draft=wearingDraft;wearingDraft=null;
  if(draft?.single!=null)singleItem(draft.single);else if(chosen())checklist();else D.close();return true
 }
 if(a==='repairPlan'||a==='tomorrowFix'){
  if(a==='tomorrowFix'){endSimulation();skyOverride=null;day=1;undo=null;prior=null;note='';render()}
  beginRepair();return true
 }
 if(a==='backToPicks'){D.close();render();window.scrollTo(0,0);return true}
 if(a==='dropPlan'){record();setUnselected(active());done('已取消原计划。');return true}
 if(a==='applyFix'){commitRepair();return true}
 if(a==='fixBack'){repairPanel();return true}
 if(a==='restore'&&planProblems().length){beginRepair();return true}
 const ev=a.match(/^(cancelEvent|removeEvent)-([\w-]+)$/);
 if(ev){cancelEvent(ev[2],ev[1]==='removeEvent');return true}
 const vals=a.match(/^(wearToggle|wearAdd|historyWash|manualWear|fixSlot|fixWith|addFix)(\d+)(?:-(\d+))?$/);
 if(!vals)return false;
 const [,action,code1,code2]=vals,id=+code1;
 if(action==='wearToggle'&&wearingDraft?.options.some(p=>p.id===id)){
  const selected=wearingDraft.selected;
  if(selected.has(id))selected.delete(id);else selected.add(id);
  showWearDraft();D.querySelector('[data-act="wearToggle'+id+'"]')?.focus({preventScroll:true})
 }else if(action==='wearAdd')addWearItem(id);
 else if(action==='historyWash')changeLaundry(id,'history');
 else if(action==='manualWear')openWear(id);
 else if(action==='fixSlot')selectRepair(id);
 else if(action==='addFix'&&repairValid())startIntake('repair',id);
 else if(action==='fixWith'&&repairValid()&&repairOptions(id).includes(+code2)){repairDraft.replacements[id]=+code2;repairPanel()}
 return true
}



// Interface controls only. Appearance and navigation have no effect on
// recommendation inputs, clothing records, generated pictures or public posts.
Object.assign(paths,{
 daily:'M9.25 3.7 5.9 5.15a2 2 0 0 0-1 .84L1.8 11a.93.93 0 0 0 .35 1.27l3 1.76L6.4 12v7.3c0 .8.47 1.25 1.25 1.25h8.7c.78 0 1.25-.45 1.25-1.25V12l1.25 2.03 3-1.76A.93.93 0 0 0 22.2 11l-3.1-5a2 2 0 0 0-1-.85l-3.35-1.46a2.75 2.75 0 0 1-5.5 0Z',
 squares:'M4.95 3h3.3A1.95 1.95 0 0 1 10.2 5v3.3a1.95 1.95 0 0 1-1.95 1.95h-3.3A1.95 1.95 0 0 1 3 8.3V5A1.95 1.95 0 0 1 4.95 3ZM15.75 3h3.3A1.95 1.95 0 0 1 21 5v3.3a1.95 1.95 0 0 1-1.95 1.95h-3.3A1.95 1.95 0 0 1 13.8 8.3V5A1.95 1.95 0 0 1 15.75 3ZM4.95 13.8h3.3a1.95 1.95 0 0 1 1.95 1.95v3.3A1.95 1.95 0 0 1 8.25 21h-3.3A1.95 1.95 0 0 1 3 19.05v-3.3a1.95 1.95 0 0 1 1.95-1.95ZM15.75 13.8h3.3A1.95 1.95 0 0 1 21 15.75v3.3A1.95 1.95 0 0 1 19.05 21h-3.3a1.95 1.95 0 0 1-1.95-1.95v-3.3a1.95 1.95 0 0 1 1.95-1.95Z',
 people:'M8.8 11.6a3.7 3.7 0 1 1 0-7.4 3.7 3.7 0 0 1 0 7.4ZM8.8 14c-4.1 0-7 2.33-7 5.08 0 .69.43 1 1.2 1h11.6c.77 0 1.2-.31 1.2-1C15.8 16.33 12.9 14 8.8 14ZM15.2 4.65a3.42 3.42 0 1 1 .09 6.78M16.8 14c3.4.55 5.4 2.54 5.4 4.95 0 .82-.44 1.13-1.1 1.13h-2.2',
 wardrobe:'M9.15 6.45a2.85 2.85 0 1 1 4.5 2.29c-1.32.89-1.65 1.48-1.65 2.63M12 11.37 2.65 17.1A1.37 1.37 0 0 0 3.37 19.65h17.26a1.37 1.37 0 0 0 .72-2.55Z',
 photo:'M4.3 6.8H7l1.25-2.05c.37-.58.92-.85 1.65-.85h4.2c.73 0 1.28.27 1.65.85L17 6.8h2.7a2.65 2.65 0 0 1 2.65 2.65v8.05a2.65 2.65 0 0 1-2.65 2.65H4.3a2.65 2.65 0 0 1-2.65-2.65V9.45A2.65 2.65 0 0 1 4.3 6.8Zm11.8 6.35a4.1 4.1 0 1 1-8.2 0 4.1 4.1 0 0 1 8.2 0ZM19 9.7h.05',
 share:'M8 8.1H6.2A2.2 2.2 0 0 0 4 10.3v9a2.2 2.2 0 0 0 2.2 2.2h11.6a2.2 2.2 0 0 0 2.2-2.2v-9a2.2 2.2 0 0 0-2.2-2.2H16M12 14.1V2M7.75 6.25 12 2l4.25 4.25',
 expand:'M14.3 4.1h5.6v5.6M19.6 4.4 13.9 10M9.7 19.9H4.1v-5.6m.3 5.3 5.7-5.6',
 down:'m6.5 9.5 5.5 5.45 5.5-5.45',
 next:'m9.25 5.5 6.45 6.5-6.45 6.5',
 back:'m15.5 4-8 8 8 8',
 tick:'m4.5 12.7 5.05 5.25L19.8 6',
 flip:'M20.4 9.45a8.75 8.75 0 0 0-14.85-3.6L3.3 8.3M3.25 3.1v5.25h5.2M3.6 14.55a8.75 8.75 0 0 0 14.85 3.6l2.25-2.45m.05 5.2v-5.25h-5.2',
 close:'m6 6 12 12M6 18 18 6',
 find:'M16.6 10.1a6.9 6.9 0 1 1-13.8 0 6.9 6.9 0 1 1 13.8 0ZM15 15.4l6 5.95',
 loc:'M3.05 10.75 20.6 3.3l-7.4 17.5-2.38-7.7Z',
 albums:'M5.6 4.2h12.8a2.6 2.6 0 0 1 2.6 2.6v10.4a2.6 2.6 0 0 1-2.6 2.6H5.6A2.6 2.6 0 0 1 3 17.2V6.8a2.6 2.6 0 0 1 2.6-2.6ZM3.4 16.6l4.8-4.8 3.45 3.45 4.85-5.1 4.5 4.6M10.1 8.75a1.42 1.42 0 1 1-2.84 0 1.42 1.42 0 1 1 2.84 0Z',
 display:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 3a9 9 0 0 1 0 18Z',
 moon:'M20.7 14.65a8.99 8.99 0 0 1-11.3-11.3 9 9 0 1 0 11.3 11.3Z',
 autoTone:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 3v18',
 sparkle:'M9.2 5c1.3 5.8 2.1 6.6 7.6 7.9-5.5 1.4-6.3 2-7.6 7.9C7.9 14.9 7.1 14.3 1.6 12.9 7.1 11.6 7.9 10.8 9.2 5ZM18 2v6.2M15 5.1h6.1'
});
const themeKey='wardrobe-appearance-v1';
const darkSystem=matchMedia('(prefers-color-scheme: dark)');
const tones=['system','light','dark'],toneNames=['跟随系统','浅色','深色'];
function readTone(){try{const name=localStorage.getItem(themeKey);if(tones.includes(name))return name}catch{}return 'system'}
let toneChoice=readTone();
function appearanceLabel(){return toneNames[tones.indexOf(toneChoice)]}
function setTint(){
 const dark=toneChoice==='dark'||(toneChoice==='system'&&darkSystem.matches);
 document.documentElement.dataset.tone=dark?'dark':'light';
 $('themeTint').content=dark?'#000000':'#f5f5f7'
}
setTint();
if(darkSystem.addEventListener)darkSystem.addEventListener('change',setTint);else darkSystem.addListener?.(setTint);
addEventListener('storage',e=>{if(e.key===themeKey){toneChoice=readTone();setTint();if(D.open&&D.classList.contains('toneSheet'))appearanceSheet()}});
function appearanceSheet(feedback=''){
 const items=tones.map((name,k)=>btn('tone-'+name,icon(['autoTone','sky0','moon'][k])+'<span>'+toneNames[k]+'</span>'+(toneChoice===name?icon('tick','isSelected'):''),'toneRow',sel(toneChoice===name))).join('');
 modal('外观','<div class="toneOptions" role="group" aria-label="外观模式">'+items+'</div><p class="toneInfo">'+(feedback||'跟随系统时，界面会随设备外观切换。衣服照片保持原色。')+'</p>'+btn('closet','返回衣橱','secondary above'));
 D.classList.add('toneSheet')
}
const dockTargets=[
 ['home','iosHome','daily','推荐','穿搭推荐'],
 ['gallery','openGallery','squares','搭配','全部穿搭'],
 ['social','community','people','广场','穿搭广场'],
 ['wardrobe','closet','wardrobe','衣橱','我的衣橱']
];
function syncDock(destination){
 const n=$('appDock');
 if(!n.hasChildNodes()){
  const links=dockTargets.map(([dest,act,glyph,short,full])=>btn(act,icon(glyph)+'<span>'+short+'</span>','dockTab',label(full)+' data-dest="'+dest+'"'+(act==='closet'?' aria-haspopup="dialog"':''))).join('');
  n.innerHTML='<div class="dockBody">'+btn('iosHome','<span class="brandMark">'+icon('wardrobe')+'</span>衣橱日记','appBrand',label('衣橱日记首页'))+
    '<div class="dockTabs">'+links+'</div>'+btn('add',icon('photo')+'<span>拍照入库</span>','dockCamera',label('拍照入库')+' aria-haspopup="dialog"')+'</div>'
 }
 for(const b of n.querySelectorAll('.dockTab')){
  if(b.dataset.dest===destination)b.setAttribute('aria-current','page');
  else b.removeAttribute('aria-current')
 }
 n.dataset.current=destination;
 n.style.setProperty('--current',Math.max(0,dockTargets.findIndex(t=>t[0]===destination)));
}
function homeHeading(d,saved){
 const t=saved&&isLogged(d)?'今日记录':day?'明日穿搭':'今日穿搭';
 const picker='<div class="tabs dayControl" role="group" aria-label="选择日期" data-day="'+day+'">'+days.map((n,i)=>btn('day'+i,n+(s.d[i].plan!==null?'<i class="dot"></i>':''),day===i?'chosen':'',sel(day===i)+' '+label(n+(s.d[i].plan!==null?'，有穿搭计划':'')))).join('')+'</div>';
 return '<div class="dayHead"><h1>'+t+'</h1>'+picker+weatherLine()+'</div>'
}
function searchStart(){return '<div class="closetSearch">'+icon('find')}
function revealPersonalLook(){
 // A wardrobe action may now begin on any tab. Show the outfit the user changed.
 if(view==='home')return;
 if(view==='social')exitWall(true);
 if(view==='gallery'){
  gal.y=window.scrollY;view='home';
  if(location.hash==='#gallery')history.replaceState({page:'home'},'',location.href.split('#')[0])
 }
 window.scrollTo(0,0)
}
function touchUI(a,b){
 if(!stillMotion.matches&&view==='home'&&(a==='day0'||a==='day1'||a==='next'||/^venue\d+$/.test(a))){
  const originalDay=day,originalLook=active().look;
  requestAnimationFrame(()=>{
   if(view!=='home'||D.open)return;
   if(day!==originalDay)$('app').querySelector('.dayControl')?.classList.add('dayChanged');
   if(active().look!==originalLook)$('app').querySelector('.hero')?.classList.add('lookChanged')
  })
 }
 if(a==='appearance'){appearanceSheet();return true}
 if(a.startsWith('tone-')&&tones.includes(a.slice(5))){
  toneChoice=a.slice(5);let status='';
  try{localStorage.setItem(themeKey,toneChoice)}catch{status='本次外观设置仅在当前页面生效。'}
  setTint();appearanceSheet(status);announce('已选择'+appearanceLabel());return true
 }
 if(a==='openCollection'){showGallery();return true}
 if(!b?.closest?.('#appDock'))return false;
 if(a==='iosHome'){
  if(view==='gallery')leaveGallery(true);
  else if(view==='social'){exitWall();window.scrollTo(0,0)}
  else window.scrollTo({top:0,behavior:stillMotion.matches?'instant':'smooth'});
  return true
 }
 if(a==='openGallery'||a==='community'){
  const nextView=a==='openGallery'?'gallery':'social';
  if(view===nextView){window.scrollTo({top:0,behavior:stillMotion.matches?'instant':'smooth'});return true}
  if(view==='social')exitWall();
  else if(view==='gallery')leaveGallery();
  if(nextView==='gallery')showGallery();else openWall();
  return true
 }
 return false
}

// A downward pull on the header dismisses a mobile sheet. List scrolling,
// action buttons and pinch-zoom stay native in the rest of the dialog.
let pull=null;
function endPull(){
 pull=null;
 D.style.removeProperty('--pull');
 D.removeAttribute('data-pulling')
}
D.addEventListener('pointerdown',e=>{
 if(!e.isPrimary||e.button!==0||!matchMedia('(max-width: 799px)').matches||D.classList.contains('lightbox'))return;
 const head=e.target.closest('.sheetHead,.dtop');
 if(!head||e.target.closest('button,a,input,textarea'))return;
 pull={id:e.pointerId,y:e.clientY,start:e.timeStamp,dy:0,head};
 head.setPointerCapture?.(e.pointerId)
});
D.addEventListener('pointermove',e=>{
 if(!pull||e.pointerId!==pull.id)return;
 pull.dy=Math.max(0,e.clientY-pull.y);
 if(pull.dy>4||D.hasAttribute('data-pulling')){
  D.setAttribute('data-pulling','');D.style.setProperty('--pull',Math.round(pull.dy*.92)+'px')
 }
});
D.addEventListener('pointerup',e=>{
 if(!pull||e.pointerId!==pull.id)return;
 const dismiss=pull.dy>Math.min(D.clientHeight*.24,112)||(pull.dy>38&&pull.dy/Math.max(e.timeStamp-pull.start,1)>.7);
 const offset=pull.dy*.92;
 endPull();
 if(!dismiss)return;
 if(stillMotion.matches||!D.animate){D.close();return}
 const old=D.firstElementChild;
 const anim=D.animate([{translate:'0 '+offset+'px'},{translate:'0 102%'}],{duration:160,easing:'cubic-bezier(.32,0,.85,.8)'});
 anim.onfinish=()=>{if(D.open&&D.firstElementChild===old)D.close()}
});
D.addEventListener('pointercancel',endPull);
D.addEventListener('close',endPull);

boot();
