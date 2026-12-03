async function withTimeout<T>(promise:Promise<T>,ms:number,message:string){let timer:ReturnType<typeof setTimeout>;try{return await Promise.race([promise,new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(new Error(message)),ms)})])}finally{clearTimeout(timer!)}}
/** Export from a stable clone so preview scaling/animations do not leak into the PNG. */
export async function exportPng(node:HTMLElement,format:{dw:number;dh:number;w:number;h:number},filename:string){
  if(!node?.isConnected)throw new Error('The card is not ready yet. Please try again.');
  if(![format.dw,format.dh,format.w,format.h].every(n=>Number.isFinite(n)&&n>0)||format.w*format.h>5000000)throw new Error('This image size is not supported.');
  const host=document.createElement('div');host.className='export-offscreen';host.setAttribute('aria-hidden','true');
  const clone=node.cloneNode(true) as HTMLElement;
  Object.assign(clone.style,{transform:'none',position:'relative',width:format.dw+'px',height:format.dh+'px',maxWidth:'none',maxHeight:'none',opacity:'1'});
  for(const element of [clone,...clone.querySelectorAll<HTMLElement>('*')]){element.style.animation='none';element.style.transition='none';}
  host.append(clone);document.body.append(host);
  try{
    await withTimeout(document.fonts.ready,10000,'Fonts are taking too long to load. Please retry.');
    await Promise.all([...clone.querySelectorAll('img')].map(async img=>{
      try{await withTimeout(img.decode(),8000,'Avatar did not load.');if(!img.naturalWidth)throw new Error();}
      catch{const fallback=document.createElement('span');fallback.textContent=(img.alt.replace(/^@/,'').slice(0,2)||'GW').toUpperCase();fallback.className='export-avatar-fallback';img.replaceWith(fallback);}
    }));
    const {toBlob}=await import('html-to-image');
    const blob=await toBlob(clone,{width:format.dw,height:format.dh,pixelRatio:format.w/format.dw,cacheBust:false,backgroundColor:'#0B0B0B'});
    if(!blob||blob.size<100)throw new Error('Image could not be created. Please try again.');
    const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename;a.style.display='none';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);return blob;
  }finally{host.remove();}
}
