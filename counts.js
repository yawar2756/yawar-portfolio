// Send only a fixed counter name. No query strings, referrers or form values.
(() => {
  if (!['yawar.is-a.dev','yawar-portfolio.onrender.com'].includes(location.hostname)
    || navigator.globalPrivacyControl || navigator.doNotTrack==='1') return;
  function count(event){
    fetch('https://hits.sh/yawar.is-a.dev/'+event+'.svg',{
      credentials:'omit',mode:'no-cors',referrerPolicy:'no-referrer',
      keepalive:true,cache:'no-store'
    }).catch(()=>{});
  }
  function visit(){
    if (document.visibilityState!=='visible') return;
    document.removeEventListener('visibilitychange',visit);
    try {
      if (sessionStorage.getItem('yn-visit')) return;
      sessionStorage.setItem('yn-visit','1');
    } catch { return }
    count('visits');
  }
  document.addEventListener('visibilitychange',visit);
  visit();
  document.addEventListener('click',e=>{
    const control=e.target.closest('a,button[data-details]');
    const id=control?.closest('[data-project]')?.dataset.project;
    if (!['weather','clinic','nodelab','roadmap'].includes(id)) return;
    if (control.hasAttribute('data-details') || control.hostname?.endsWith('.onrender.com') || control.hostname==='github.com') count(id);
  });
})();
