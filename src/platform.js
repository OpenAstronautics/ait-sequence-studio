import {windowAdapter,captionActions,createPlatformAdapter} from '@ait/ait-sdk';
export const native=typeof window.__TAURI__?.core?.invoke==='function';
const call=(action,input={})=>window.__TAURI__.core.invoke(action,input);
const windows=windowAdapter(native,captionActions,async(action)=>call("window_action",{action}));
export async function windowCommand(action){
 if(!native)return 'false';
 const r=await windows.invoke(action,undefined);
 if(!r.ok)throw Error('窗口操作失败');
 return r.value
}
export async function saveNative({name,data}){
 let s='';
 for(let i=0;i<data.length;i+=0x6000)s+=String.fromCharCode(...data.subarray(i,i+0x6000));
 return call('save_copy',{name,payload:btoa(s)})
}
const guard={
 lsp_choose:x=>typeof x.stdio==='boolean',
 lsp_disconnect:x=>!Object.keys(x).length,
 lsp_call:x=>typeof x.text==='string'&&Number.isInteger(x.character)&&typeof x.language==='string',
 complete_local:x=>Number.isInteger(x.port)&&typeof x.model==='string'&&typeof x.prefix==='string',
 open_collection:x=>!Object.keys(x).length,
 desktop_info:x=>!Object.keys(x).length
};
const services=createPlatformAdapter({runtime:native?'native':'web',capabilities:native?Object.keys(guard):[],
 rules:Object.fromEntries(Object.entries(guard).map(([k,validateInput])=>[k,{capability:k,validateInput,validateOutput:r=>r&&typeof r.ok==='boolean'}])),
 transport:async(k,x)=>{try{return {ok:true,value:{ok:true,data:await call(k,x)}}}catch(e){return {ok:true,value:{ok:false,message:String(e)}}}}
});
export async function service(k,params={}){
 const r=await services.invoke(k,params);
 if(!r.ok)throw Error('操作需要桌面版');
 if(!r.value.ok)throw Error(r.value.message);
 return r.value.data
}
