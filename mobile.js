'use strict';
// No analytics or server submission. A user must explicitly copy or share feedback.
function betaPanel(){
  modal('体验反馈',
    '<div class="beta"><p>今天选衣服，哪一步帮你省了时间？</p>'+
    '<div class="betaOptions" role="group" aria-label="选衣体验">'+
    ['很快就选好','还在纠结','没找到合适的'].map(t=>'<button type="button" aria-pressed="false" class="betaOption">'+t+'</button>').join('')+'</div>'+
    '<label for="betaWords">想改进的地方</label><textarea id="betaWords" rows="4" maxlength="500" placeholder="例如，想保留这条裤子，只换上衣"></textarea>'+
    '<p class="betaFine">只分享你选填的内容和版本号，不附带照片、位置或衣橱记录。可以发给邀请你的人。</p>'+
    '<button class="primary" type="button" id="betaSend">分享反馈</button>'+
    '<button class="link" type="button" id="betaCopy">复制反馈</button>'+
    '<p id="betaResult" role="status"></p></div>');
  const box=D.querySelector('.beta'),words=box.querySelector('textarea'),status=box.querySelector('#betaResult');
  const choices=Array.from(box.querySelectorAll('.betaOption'));
  choices.forEach(button=>button.onclick=()=>{const already=button.getAttribute('aria-pressed')==='true';
    choices.forEach(b=>b.setAttribute('aria-pressed',String(b===button&&!already)));status.textContent=''});
  box.querySelector('#betaSend').onclick=()=>submit(true);
  box.querySelector('#betaCopy').onclick=()=>submit(false);
  async function submit(share){
    const rating=box.querySelector('[aria-pressed=true]')?.textContent;
    const note=words.value.trim();
    if(!rating&&!note){status.textContent='先选一项感受，或写一句建议。';words.focus();return}
    const text=['衣橱日记 · 体验版 0.1.0',rating,note].filter(Boolean).join('\n');
    if(share){
      if(window.WardrobeMobile?.shareText){window.WardrobeMobile.shareText(text);return}
      if(window.webkit?.messageHandlers?.wardrobe){window.webkit.messageHandlers.wardrobe.postMessage({action:'feedback',text});return}
      if(navigator.share){try{await navigator.share({text});return}catch(e){if(e.name==='AbortError')return}}
    }
    try{await navigator.clipboard.writeText(text);status.textContent='已复制，可以粘贴发给邀请你的人。'}
    catch{
      let manual=box.querySelector('#betaManual');
      if(!manual){manual=document.createElement('textarea');manual.id='betaManual';manual.readOnly=true;manual.setAttribute('aria-label','复制这段反馈');box.append(manual)}
      manual.value=text;manual.focus();manual.select();status.textContent='长按下面的文字复制，再发给邀请你的人。'
    }
  }
}
function sendNativeCard(c,action){
  const jpeg=c.card?.jpeg;
  if(!jpeg?.startsWith('data:image/jpeg;base64,'))return false;
  const text=shareText(c);
  if(window.WardrobeMobile?.card){
    window.WardrobeMobile.card(action,jpeg,text);
    return true;
  }
  if(window.webkit?.messageHandlers?.wardrobe){
    window.webkit.messageHandlers.wardrobe.postMessage({action,jpeg,text});
    return true;
  }
  return false;
}
window.wardrobeGoBack=()=>{
  if(D.open){D.close();return true}
  if(view==='gallery'||view==='social'){view='home';render();window.scrollTo(0,0);return true}
  return false;
};
if('serviceWorker' in navigator&&location.protocol==='https:'&&location.host!=='appassets.androidplatform.net'){
  window.addEventListener('load',()=>{
    // Let the first look paint before preparing offline storage.
    const setup=()=>navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>{});
    setTimeout(setup,2500);
  },{once:true});
}

