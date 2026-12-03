import './style.css';
// Hosted pages receive their design before HTML is sent. Local Vite uses the public config.
async function start(){
 if(!document.documentElement.dataset.ui){
  try{const response=await fetch('/api/site-config',{cache:'no-store',signal:AbortSignal.timeout(5000)});if(response.ok){const config=await response.json();document.documentElement.dataset.ui=config.landingDesign==='rewind'?'rewind':'classic'}}catch{}
  document.documentElement.dataset.ui||='classic';
 }
 if(document.documentElement.dataset.ui==='rewind')await import('./redesign.css');
 await import('./mobile.css');
 await import('./main');
}
start();
