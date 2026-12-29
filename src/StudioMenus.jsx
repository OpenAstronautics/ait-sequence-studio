import React,{useRef,useState,useLayoutEffect,useEffect} from 'react';
import {createPortal} from 'react-dom';
import {MenuBar} from '@ait/ait-ui';
import {ChevronRight} from 'lucide-react';

// The shared MenuBar owns root focus, dismissal and accelerators. A flyout is
// mounted in its group so focus stays inside the same menubar on both levels.
export function StudioMenus({menus,onCommand}){
 const host=useRef(),fly=useRef(),timer=useRef(),[sub,show]=useState(null);
 const children=new Map();
 const model=menus.map(g=>({...g,commands:g.commands.map(c=>{
   if(c.items)children.set(c.id,c);
   return {...c,label:<><b data-command={c.id} data-child={c.items?"":undefined}>{c.label}</b>{c.items?<ChevronRight className="outArrow"/>:c.hint?<kbd aria-hidden="true">{c.hint}</kbd>:null}</>}
 })}));
 const targetOf=el=>el.closest('.ait-ui-menubar__popup:not(.fly11)>button');
 const groupOf=btn=>children.get(btn?.querySelector('[data-command]')?.dataset.command);
 const cancel=()=>clearTimeout(timer.current);
 const hide=()=>{cancel();show(null)};
 const focusFirst=()=>fly.current?.querySelector('button')?.focus();
 function enter(btn,focus){
   cancel();const cmd=groupOf(btn);if(!cmd||cmd.disabled||!btn.isConnected)return;
   if(sub?.btn===btn){if(focus)focusFirst();return}
   const root=btn.closest('.ait-ui-menubar__group');
   show({btn,root,cmd,focus})
 }
 useLayoutEffect(()=>{
   for(const b of host.current.querySelectorAll('.ait-ui-menubar__popup:not(.fly11)>button')){
     if(groupOf(b)){b.setAttribute('aria-haspopup','menu');b.setAttribute('aria-expanded',String(b===sub?.btn))}
   }
   if(!sub)return;
   if(!sub.btn.isConnected){hide();return}
   const el=fly.current,rect=sub.btn.getBoundingClientRect(),pop=sub.btn.parentNode.getBoundingClientRect();
   const w=el.offsetWidth,h=el.offsetHeight;
   el.style.left=Math.max(4,pop.right+w>innerWidth-5?pop.left-w+2:pop.right-2)+'px';
   el.style.top=Math.max(4,Math.min(rect.top-5,innerHeight-h-6))+'px';
   if(sub.focus)focusFirst()
 },[sub,menus]);
 useEffect(()=>{
   const sync=()=>{for(const b of host.current.querySelectorAll('button:has(> b[data-child])'))b.setAttribute('aria-haspopup','menu')};
   const observer=new MutationObserver(sync);
   observer.observe(host.current,{childList:true,subtree:true});
   window.addEventListener('resize',hide);window.addEventListener('blur',hide);
   return()=>{observer.disconnect();cancel();window.removeEventListener('resize',hide);window.removeEventListener('blur',hide)}
 },[]);
 function hover(e){
   if(e.pointerType==='touch')return;
   const trigger=e.target.closest('.ait-ui-menubar__group>button');
   if(trigger&&host.current.querySelector('.ait-ui-menubar__group>button[aria-expanded=true]')&&trigger.getAttribute('aria-expanded')!=='true'){
     hide();trigger.click();return
   }
   const btn=targetOf(e.target);cancel();
   if(!btn||btn===sub?.btn)return;
   timer.current=setTimeout(()=>groupOf(btn)?enter(btn,false):hide(),125)
 }
 function click(e){
   const btn=targetOf(e.target);
   if(groupOf(btn)){e.preventDefault();e.stopPropagation();enter(btn,true)}
   else if(!fly.current?.contains(e.target))hide()
 }
 function key(e){
   const btn=targetOf(e.target),k=e.key;
   if(fly.current?.contains(e.target)){
     if(k==='Escape'||k==='ArrowLeft'){e.preventDefault();e.stopPropagation();sub.btn.focus();hide();return}
     const all=Array.from(fly.current.querySelectorAll('button'));
     if(['ArrowUp','ArrowDown','Home','End'].includes(k)){
       e.preventDefault();e.stopPropagation();
       const i=k==='Home'?0:k==='End'?all.length-1:(all.indexOf(e.target)+(k==='ArrowDown'?1:-1)+all.length)%all.length;
       all[i].focus()
     }else if(k==='ArrowRight'){e.preventDefault();e.stopPropagation()}
     return
   }
   if(k==='ArrowRight'&&groupOf(btn)){e.preventDefault();e.stopPropagation();enter(btn,true);return}
   if(sub&&k==='Escape'){e.preventDefault();e.stopPropagation();sub.btn.focus();hide();return}
   if(!['Enter',' '].includes(k))hide()
 }
 function execute(c){
   if(c.disabled)return;
   sub.root.querySelector(':scope>button')?.click();hide();onCommand(c.id)
 }
 return <div ref={host} data-no-drag="" className="menus11" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))hide()}}
    onKeyDownCapture={key} onClickCapture={click} onPointerOver={hover} onScrollCapture={e=>{if(e.target===sub?.btn.parentNode)hide()}}>
   <MenuBar menus={model} onCommand={onCommand} ariaLabel="菜单栏"/>
   {sub&&createPortal(<div ref={fly} role="menu" aria-label={sub.cmd.label} className="ait-ui-menubar__popup fly11">
     {sub.cmd.items.map(c=><button type="button" key={c.id} role="menuitem" className={c.className} aria-disabled={c.disabled||undefined} tabIndex={-1} onClick={()=>execute(c)}>
       <span aria-hidden="true">{c.icon}</span><b>{c.label}</b>{c.hint&&<kbd aria-hidden="true">{c.hint}</kbd>}
     </button>)}
   </div>,sub.root)}
 </div>
}
