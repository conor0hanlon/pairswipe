import {initializeApp} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import {getAuth, signInAnonymously, browserSessionPersistence, setPersistence} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
const el=id=>document.getElementById(id);
let auth, code, shown='', timer;
el('code').value=location.hash.slice(1).toUpperCase();
async function api(action, extra={}) {
  const response=await fetch('/api/tonight',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+await auth.currentUser.getIdToken()},body:JSON.stringify({action,code,...extra})});
  const data=await response.json();if(!response.ok)throw Error(data.error);return data;
}
function display(s){
  let key=s.round+':'+s.done+':'+s.phase;if(key===shown)return;shown=key;
  el('vote').replaceChildren();
  if(s.done){el('status').textContent=s.phase==='reveal'?'Look at the TV for your shared picks.':'Your choices are saved. Waiting for the other ballot.';return;}
  el('status').textContent='Select every title you would watch. Leave all unchecked to pass.';
  const form=document.createElement('form');
  for(const t of s.deck){const card=document.createElement('article'),label=document.createElement('label'),box=document.createElement('input'),info=document.createElement('small');box.type='checkbox';box.value=t.id;label.append(box,' '+t.title);info.textContent=t.provider+' · '+t.detail;card.append(label,info);form.append(card);}
  const submit=document.createElement('button');submit.textContent='Seal my ballot';form.append(submit);el('vote').append(form);
  form.onsubmit=async e=>{e.preventDefault();submit.disabled=true;try{display(await api('ballot',{round:s.round,likes:[...form.querySelectorAll('input:checked')].map(x=>x.value)}));}catch(err){submit.disabled=false;el('status').textContent=err.message;}};
}
el('join').onsubmit=async e=>{e.preventDefault();code=el('code').value.trim().toUpperCase();const button=e.target.querySelector('button');button.disabled=true;
try{if(!auth){const config=await (await fetch('/__/firebase/init.json')).json();auth=getAuth(initializeApp(config));await setPersistence(auth,browserSessionPersistence);await auth.authStateReady();}if(!auth.currentUser)await signInAnonymously(auth);
display(await api('join'));el('join').hidden=true;location.hash=code;
const poll=async()=>{try{display(await api('status'));}catch(err){el('status').textContent=err.message;}timer=setTimeout(poll,4000);};timer=setTimeout(poll,4000);
}catch(err){el('status').textContent=err.message;button.disabled=false;}};
