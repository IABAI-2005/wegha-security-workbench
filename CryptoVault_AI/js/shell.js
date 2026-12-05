/* Sign-in guard, line icons, theme switch and log-out */
(function(){
  var U=null;try{U=sessionStorage.getItem('wg_user')}catch(e){}
  if(!U){location.replace('login.html');return}
  var IC={overview:'M3 12l9-8 9 8M5 10v10h14V10',analytics:'M4 19V5m5 14v-8m5 8V3m5 16v-5',substitution:'M4 7h10M4 12h16M4 17h7',transposition:'M4 8h13l-3-3M20 16H7l3 3',modern:'M12 3l8 4v6c0 4-3 7-8 8-5-1-8-4-8-8V7z','ai-lab':'M12 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2z',testing:'M5 12l5 5 9-10',team:'M9 11a3 3 0 100-6 3 3 0 000 6zM3 20c0-3 3-5 6-5s6 2 6 5M17 8a2.5 2.5 0 110 5M21 19c0-2-1-3-3-4'};
  document.querySelectorAll('.nav-btn').forEach(function(b){var s=b.querySelector('span');if(s&&IC[b.dataset.view])s.outerHTML='<svg class="ni" viewBox="0 0 24 24"><path d="'+IC[b.dataset.view]+'"/></svg>'});
  var root=document.documentElement,sv=function(t){root.dataset.theme=t;try{localStorage.setItem('cv_theme',t)}catch(e){}};
  var role=/^(admin|ismail|ismail ahmed becher)$/i.test(U.trim())?'admin':'member';
  document.body.dataset.role=role;
  var f=document.querySelector('.sidebar-footer');
  var host=f||document.querySelector('.sidebar');
  if(host){
    host.insertAdjacentHTML('afterbegin','<div class="usr"><i>'+U.slice(0,2).toUpperCase()+'</i><b>'+U.replace(/[<>&]/g,'')+'</b><span class="role-chip">'+(role==='admin'?'ADMIN':'MEMBER')+'</span><button id="cvTheme" type="button"></button><button id="cvOut" type="button">Log out</button></div>');
  }
  var teamEdit=document.getElementById('teamEditToggleBtn');
  if(teamEdit&&role!=='admin'){teamEdit.disabled=true;teamEdit.setAttribute('aria-disabled','true')}
  var tb=document.getElementById('cvTheme');
  if(tb){var lab=function(){tb.textContent=root.dataset.theme==='light'?'Dark':'Light'};lab();
    tb.onclick=function(){sv(root.dataset.theme==='light'?'dark':'light');lab()};}
  var out=document.getElementById('cvOut');
  if(out)out.onclick=function(){try{sessionStorage.removeItem('wg_user')}catch(e){}location.href='login.html'};
  var bs=document.getElementById('backendStatus');
  if(bs) fetch('/api/v1/health').then(function(r){return r.json()}).then(function(d){
    if(!d.ok) throw new Error('offline');
    if(d.ai&&d.ai.configured){bs.textContent='Backend connected • AI live ('+(d.ai.provider||'provider')+')';bs.style.color='var(--emerald)'}
    else{bs.textContent='Backend connected • Local engine';bs.style.color='var(--emerald)'}
  }).catch(function(){bs.textContent='Local engine • Backend unavailable';bs.style.color='var(--gold)'});
})();
