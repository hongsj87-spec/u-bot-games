(function(){
var SET={'1f308':1,'1f319':1,'1f332':1,'1f333':1,'1f338':1,'1f33d':1,'1f347':1,'1f349':1,'1f34b':1,'1f34c':1,'1f34e':1,'1f353':1,'1f355':1,'1f36a':1,'1f370':1,'1f381':1,'1f388':1,'1f389':1,'1f3a1':1,'1f3a9':1,'1f3de':1,'1f3e0':1,'1f3eb':1,'1f418':1,'1f41c':1,'1f41d':1,'1f41f':1,'1f422':1,'1f426':1,'1f42e':1,'1f430':1,'1f431':1,'1f436':1,'1f437':1,'1f438':1,'1f43b':1,'1f43f':1,'1f441':1,'1f444':1,'1f451':1,'1f467':1,'1f476':1,'1f4a1':1,'1f4a7':1,'1f4d6':1,'1f507':1,'1f50a':1,'1f511':1,'1f512':1,'1f525':1,'1f528':1,'1f529':1,'1f58a':1,'1f642':1,'1f680':1,'1f686':1,'1f68c':1,'1f697':1,'1f6aa':1,'1f6cf':1,'1f914':1,'1f916':1,'1f955':1,'1f95a':1,'1f95b':1,'1f980':1,'1f981':1,'1f986':1,'1f989':1,'1f98a':1,'1f992':1,'1f9b6':1,'1f9c1':1,'1f9cd':1,'1f9e6':1,'1fa99':1,'1fab4':1,'2600':1,'2602':1,'2615':1,'26bd':1,'26f0':1,'26f5':1,'270b':1,'2728':1,'2757':1,'2b06':1,'2b07':1,'2b50':1};
var RE=/(?:[\u2600-\u27BF\u2B00-\u2BFF]|\uD83C[\uDC00-\uDFFF]|\uD83D[\uDC00-\uDFFF]|\uD83E[\uDC00-\uDFFF])\uFE0F?/g;
var me=document.currentScript,BASE=(me&&me.src?me.src.replace(/[^\/]*$/,''):'../../')+'emoji/';
var st=document.createElement('style');st.textContent='img.uemj{width:1.15em;height:1.15em;vertical-align:-.2em;display:inline-block;margin:0 .03em;pointer-events:none;-webkit-user-drag:none;user-select:none;-webkit-user-select:none}';document.head.appendChild(st);
function cp(s){var o=[];for(var i=0;i<s.length;i++){var n=s.codePointAt(i);if(n>0xffff)i++;if(n!==0xfe0f)o.push(n.toString(16));}return o.join('-');}
function skip(n){for(var p=n.parentNode;p&&p.nodeType===1;p=p.parentNode){var t=p.nodeName;if(t==='SCRIPT'||t==='STYLE'||t==='TEXTAREA'||t==='INPUT'||t==='TITLE'||t==='OPTION'||p.namespaceURI==='http://www.w3.org/2000/svg'||p.isContentEditable)return true;}return false;}
function fixText(n){var t=n.nodeValue;if(!t||!n.parentNode||!/[\u2600-\u2BFF\uD83C-\uD83E]/.test(t)||skip(n))return;RE.lastIndex=0;var m,last=0,frag=null;
  while((m=RE.exec(t))){var c=cp(m[0]);if(!SET[c])continue;frag=frag||document.createDocumentFragment();if(m.index>last)frag.appendChild(document.createTextNode(t.slice(last,m.index)));
    var im=document.createElement('img');im.className='uemj';im.alt=m[0];im.draggable=false;im.decoding='async';im.src=BASE+c+'.svg';frag.appendChild(im);last=m.index+m[0].length;}
  if(!frag||!n.parentNode)return;if(last<t.length)frag.appendChild(document.createTextNode(t.slice(last)));n.parentNode.replaceChild(frag,n);}
function walk(r){if(!r)return;if(r.nodeType===3){fixText(r);return;}if(r.nodeType!==1&&r.nodeType!==11)return;var w=document.createTreeWalker(r,4),a=[],x;while((x=w.nextNode()))a.push(x);for(var i=0;i<a.length;i++)fixText(a[i]);}
function start(){walk(document.body);new MutationObserver(function(ms){for(var i=0;i<ms.length;i++){var m=ms[i];if(m.type==='characterData')fixText(m.target);else for(var j=0;j<m.addedNodes.length;j++)walk(m.addedNodes[j]);}}).observe(document.body,{childList:true,subtree:true,characterData:true});}
if(document.body)start();else document.addEventListener('DOMContentLoaded',start);
window.UBOT_EMOJI={walk:walk,has:function(e){return !!SET[cp(e)];}};
})();
