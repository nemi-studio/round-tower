import '@nemi/ui/styles.css';
import './shell.css';
import {icon} from '@nemi/ui/icons';
document.querySelector('#leave').append(icon('arrow-up-right'));

const entry=document.querySelector('#entry'),enter=document.querySelector('#enter'),experience=document.querySelector('#experience'),leave=document.querySelector('#leave'),staticPage=document.querySelector('#static-view'),hint=document.querySelector('#look-hint');
const motion=matchMedia('(prefers-reduced-motion: reduce)');
function fallback(){return new URLSearchParams(location.search).get('view')==='static'||motion.matches||innerWidth<=760||(matchMedia('(pointer: coarse)').matches&&!matchMedia('(any-pointer: fine)').matches)||(innerWidth<=1100&&(matchMedia('(pointer: coarse)').matches||navigator.maxTouchPoints>0));}
let player=null,loading=null,active=false,request=0,hintTimer;
function showStatic(){
 entry.hidden=true;experience.hidden=true;staticPage.hidden=false;document.documentElement.classList.add('static-mode');
 for(const el of staticPage.querySelectorAll('[data-src]'))el.src=el.dataset.src;
 const film=staticPage.querySelector('video');film.poster=film.dataset.poster;film.muted=true;
}
const initialStatic=fallback();
if(initialStatic)showStatic();
else {
 history.replaceState({nemi:'entry'},'',location.pathname+location.search);
 async function start(push=true){
  if(active)return;const current=++request;enter.disabled=true;enter.textContent='Entering…';entry.setAttribute('aria-busy','true');
  try{
   if(!loading)loading=import('./live.js').then(m=>m.createExperience({autoStart:false}));
   player=await loading;if(current!==request)return;
   entry.hidden=true;experience.hidden=false;active=true;player.restart();
   if(push)history.pushState({nemi:'passage'},'','#passage');
   experience.querySelector('canvas').focus({preventScroll:true});
   let seen=false;try{seen=sessionStorage.getItem('tower-look-hint')==='seen';sessionStorage.setItem('tower-look-hint','seen');}catch{}
   if(!seen){hint.hidden=false;hintTimer=setTimeout(()=>hint.hidden=true,5500);}
  }catch(error){
   console.error('Round Tower could not start.',error);player?.dispose();document.querySelectorAll('canvas').forEach(c=>c.remove());showStatic();
  }finally{enter.disabled=false;enter.textContent='enter';entry.removeAttribute('aria-busy');}
 }
 function stop(){request++;active=false;player?.pause();clearTimeout(hintTimer);hint.hidden=true;experience.hidden=true;entry.hidden=false;enter.focus({preventScroll:true});}
 enter.addEventListener('click',()=>start());
 leave.addEventListener('click',()=>{stop();if(history.state?.nemi==='passage')history.back();});
 addEventListener('popstate',()=>{if(history.state?.nemi==='passage')start(false);else stop();});
 addEventListener('keydown',e=>{if(e.key==='Escape'&&active)leave.click();});
 addEventListener('pagehide',()=>player?.pause());
 addEventListener('pageshow',e=>{if(e.persisted&&active)player?.resume();});
}
let resizeTimer;
function reconsider(){clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{if(fallback()!==initialStatic)location.reload();},160);}
addEventListener('resize',reconsider);motion.addEventListener('change',reconsider);
