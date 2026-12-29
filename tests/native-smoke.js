(async()=>{
 const pause=ms=>new Promise(r=>setTimeout(r,ms)), find=s=>document.querySelector(s), call=window.__TAURI__.core.invoke;
 const log=report=>call('desktop_info',{report});
 const requireValue=(ok,msg)=>{if(!ok)throw Error(msg)};
 const waitFor=async predicate=>{for(let i=0;i<120;i++){if(predicate())return;await pause(80)}throw Error('timeout '+predicate)};
 try{
  await waitFor(()=>find('.launch'));
  requireValue(!find('.meridianTitle img'),'unexpected logo');
  requireValue(document.querySelectorAll('[data-win]').length===3,'window controls');
  await log('PASS boot, 3 controls, no title logo');
  find('[data-win=max]').click();
  await waitFor(()=>find('[aria-label="还原窗口"]'));
  requireValue((await call('window_action',{action:'state'}))==='true','native max');
  find('[data-win=max]').click();
  await waitFor(()=>find('[aria-label="最大化窗口"]'));
  requireValue((await call('window_action',{action:'state'}))==='false','restore');
  await log('PASS maximize + restore');
  find('[data-win=min]').click();await pause(550);await log('minimized');
  const demo=Array.from(document.querySelectorAll('.startAction')).find(el=>el.innerText.includes('审阅版本变更'));
  demo.click();await waitFor(()=>find('.diffgrid'));
  const entries=[...document.querySelectorAll('.entry8 input')];requireValue(entries.length===12,'expected twelve tree rows');
  entries[0].click();entries[2].click();await waitFor(()=>find('.bulkLine'));
  await log('PASS 12 entries, two checked, '+document.querySelectorAll('tr[data-maprow]').length+' rendered rows');
  find('[title="对比所选 2 对"]').click();await pause(300);
  find('[data-win=close]').click();await waitFor(()=>find('.dlg-confirm[open]'));
  await log('PASS unsaved-close confirmation');find('.dlg-confirm [type=submit]').click()
 }catch(e){await log('FAIL '+e.message+' '+document.body.innerText.slice(-100));await call('window_action',{action:'close'})}
})();
