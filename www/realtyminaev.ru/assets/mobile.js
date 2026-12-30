(() => {
  const panel=document.querySelector('[data-contact] details');
  if(!panel)return;
  const toggle=panel.querySelector('summary');
  const close=()=>{panel.open=false;};
  document.addEventListener('click',event=>{
    if(panel.open && (!panel.contains(event.target)||event.target.closest('a'))) close();
  },true);
  document.addEventListener('focusin',event=>{
    if(panel.open && !panel.contains(event.target))close();
  });
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape' && panel.open){
      event.preventDefault();
      close();
      toggle.focus({preventScroll:true});
    }
  });
  matchMedia('(max-width:820px)').addEventListener?.('change',close);
  window.addEventListener('pagehide',close);
  const menu=document.getElementById('mnav');
  if(menu){
    const buttons=document.querySelectorAll('button.burger');
    buttons.forEach(b=>b.setAttribute('aria-controls',menu.id));
    const sync=()=>buttons.forEach(b=>b.setAttribute('aria-expanded',String(menu.classList.contains('open'))));
    sync();
    new MutationObserver(sync).observe(menu,{attributes:true,attributeFilter:['class']});
  }
})();
