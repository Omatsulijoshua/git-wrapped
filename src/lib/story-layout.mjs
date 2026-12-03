/** Fit a fixed story canvas inside the measured, safe-area-aware content box. */
export function storyLayout(width,height){
 const w=Math.max(1,Number(width)||1),h=Math.max(1,Number(height)||1),mobile=w<700||h<500;
 const baseH=mobile?Math.max(720,Math.min(920,h/(w/390))):844;
 const scale=mobile?Math.min(w/390,h/baseH):Math.max(.01,Math.min(1,(h-80)/844,(w-170)/390));
 return{mobile,baseH,scale};
}
