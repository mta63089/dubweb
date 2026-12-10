const { contextBridge, ipcRenderer }=require('electron');
const names=['state','choose','discover','guide','guideStop','add','select','profile','task','decision','run','stop','inspect','install','checks','dev','stopDev','preview','capture','captureRead','article','deleteArticle','export','openFolder'];
const api=Object.fromEntries(names.map(name=>[name,(...args)=>ipcRenderer.invoke(`dub:${name}`,...args)]));
api.subscribe=callback=>{const handler=(_event,state)=>callback(state);ipcRenderer.on('dub:state',handler);return ()=>ipcRenderer.removeListener('dub:state',handler);};
contextBridge.exposeInMainWorld('dub',api);
