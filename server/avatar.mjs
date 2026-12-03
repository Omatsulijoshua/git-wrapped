const clean=s=>String(s).replace(/[<>&"']/g,'');
export async function avatarResponse(request){
  const params=new URL(request.url).searchParams;
  let source;try{source=new URL(params.get('url'));}catch{return new Response('Invalid avatar URL',{status:400})}
  if(source.protocol!=='https:'||source.hostname!=='avatars.githubusercontent.com'||source.port||source.username||source.password||!/^\/u\/\d+$/.test(source.pathname))return new Response('Invalid avatar URL',{status:400});
  try{
    const r=await fetch(source.href,{redirect:'error',signal:AbortSignal.timeout(8000),headers:{'User-Agent':'GitWrapped-Independent'}});
    const type=r.headers.get('content-type')||'';if(!r.ok||!/^image\/(png|jpeg|webp|gif)(?:;|$)/.test(type))throw new Error();
    return new Response(r.body,{headers:{'content-type':type,'cache-control':'public,max-age=86400','x-content-type-options':'nosniff'}});
  }catch{
    const initials=clean(params.get('username')||'GW').replace(/[^a-zA-Z0-9]/g,'').slice(0,2).toUpperCase()||'GW';
    return new Response(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="200" height="200" fill="#2E3BFF"/><text x="100" y="122" text-anchor="middle" font-family="sans-serif" font-size="64" font-weight="bold" fill="#F6F4EE">${initials}</text></svg>`,{headers:{'content-type':'image/svg+xml','cache-control':'public,max-age=60','x-content-type-options':'nosniff'}});
  }
}
