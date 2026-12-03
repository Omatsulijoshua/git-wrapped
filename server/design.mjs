import {one} from './admin/common.mjs';
export const DESIGNS=['classic','rewind'];
export async function appearance(env){
 if(!env.DB?.prepare)return{design:'classic',revision:null};
 const row=await one(env,"SELECT value,updated_at FROM settings WHERE key='landingDesign'");
 let design='classic';try{const value=JSON.parse(row?.value||'null');if(DESIGNS.includes(value))design=value}catch{}
 return{design,revision:row?.updated_at||null};
}
export async function publicAppearance(env){try{return await appearance(env)}catch{return{design:'classic',revision:null}}}
