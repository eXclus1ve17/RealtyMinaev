(() => {
  'use strict';
  const root=document.querySelector('#instrumenty');
  if(!root) return;
  const $=selector=>root.querySelector(selector);
  const tabs={loan:'Ипотечный калькулятор',steps:'Чек-лист сделки'};
  const icons={loan:'M3 11 12 3l9 8M5 10v11h14V10M9 17l6-6M9 11h.1M15 17h.1',steps:'M9 5h12M9 12h12M9 19h12M2 5l1 1 3-3M2 12l1 1 3-3M2 19l1 1 3-3'};
  const labels={"buy": "Покупка квартиры", "sell": "Продажа квартиры", "loan": "Ипотека", "new": "Новостройка", "chain": "Альтернативная сделка", "inherit": "Наследство", "share": "Сделка с долей", "child": "Несовершеннолетние", "business": "Коммерческая недвижимость"};
  const guide={
 "buy": [
  "Определить бюджет",
  "Выбрать район",
  "Составить короткий список",
  "Осмотреть квартиру",
  "Сверить планировку",
  "Уточнить состав собственников",
  "Проверить историю квартиры",
  "Уточнить сроки выезда",
  "Обсудить аванс",
  "Согласовать договор",
  "Проверить регистрацию",
  "Принять квартиру"
 ],
 "sell": [
  "Определить цель продажи",
  "Собрать документы",
  "Обсудить права участников",
  "Проверить расчёты за жильё",
  "Сравнить цены",
  "Подготовить объявление",
  "Назначить показы",
  "Проверить готовность покупателя",
  "Закрепить договорённости",
  "Проверить проект договора",
  "Проверить завершение расчётов",
  "Передать квартиру"
 ],
 "loan": [
  "Определить комфортный платёж",
  "Собрать первый взнос",
  "Сравнить предложения банков",
  "Подготовить заявку",
  "Получить решение",
  "Подобрать жильё",
  "Проверить документы продавца",
  "Согласовать оценку",
  "Получить одобрение объекта",
  "Изучить кредитный договор",
  "Согласовать регистрацию и оплату",
  "Проверить первый платёж"
 ],
 "new": [
  "Определить срок переезда",
  "Изучить застройщика",
  "Проверить проект",
  "Осмотреть район",
  "Сравнить планировки",
  "Уточнить отделку",
  "Проверить бронь",
  "Изучить договор",
  "Согласовать расчёты",
  "Подготовиться к приёмке",
  "Зафиксировать замечания",
  "Оформить документы"
 ],
 "chain": [
  "Нарисовать цепочку",
  "Посчитать доплату",
  "Уточнить источники денег",
  "Согласовать сроки",
  "Найти встречный объект",
  "Проверить все объекты",
  "Связать условия авансов",
  "Продумать сбой регистрации",
  "Свести схему выплат",
  "Сверить договоры",
  "Отследить все переходы",
  "Согласовать передачу ключей"
 ],
 "inherit": [
  "Уточнить задачу",
  "Установить даты",
  "Найти наследственное дело",
  "Собрать документы",
  "Уточнить круг наследников",
  "Проверить сроки",
  "Выяснить обязательства",
  "Сверить свидетельства",
  "Проверить сведения ЕГРН",
  "Обсудить риск спора",
  "Согласовать продажу",
  "Завершить передачу"
 ],
 "share": [
  "Определить предмет продажи",
  "Сверить сведения ЕГРН",
  "Установить круг совладельцев",
  "Изучить порядок пользования",
  "Сравнить варианты продажи",
  "Определить условия",
  "Уточнить преимущественное право",
  "Собрать подтверждения",
  "Сверить итоговую цену",
  "Подготовить договор",
  "Оформить переход права",
  "Передать доступ"
 ],
 "child": [
  "Уточнить статус ребёнка",
  "Проверить историю покупки",
  "Собрать документы семьи",
  "Обратиться в орган опеки",
  "Описать текущее жильё",
  "Сопоставить новый объект",
  "Проверить условия банка",
  "Подготовить заявление",
  "Разобрать решение",
  "Согласовать подписание",
  "Проверить оформление прав",
  "Подтвердить выполнение условий"
 ],
 "business": [
  "Определить назначение",
  "Проверить расположение",
  "Сверить объект с документами",
  "Уточнить допустимое использование",
  "Осмотреть коммуникации",
  "Проверить доступ",
  "Изучить аренду",
  "Проверить экономику",
  "Проверить полномочия",
  "Согласовать цену",
  "Оформить сделку",
  "Принять помещение"
 ]
};
  const rub=n=>Math.round(n).toLocaleString('ru-RU')+' ₽';
  const num=n=>n.toLocaleString('ru-RU',{maximumFractionDigits:2});
  const field=(id,label,v='',unit='₽')=>`<label class="rt-field"><span>${label}</span><span class="rt-box"><input class="ym-disable-keys" id="rt-${id}" inputmode="${unit==='₽'||unit==='лет'?'numeric':'decimal'}" autocomplete="off" maxlength="20" value="${v}" placeholder="${unit==='₽'?'0':'—'}"><span>${unit}</span></span></label>`;
  const checks=side=>guide[side].map((title,i)=>`<label class="rt-step"><input type="checkbox" value="${i}"><span><b>${i+1}. ${title}</b></span></label>`).join('');
  const views={
    loan:`
      <div class="rt-fields">${field('price','Стоимость жилья','15 000 000')}${field('down','Первый взнос','5 000 000')}${field('rate','Ставка в год','12','%')}${field('years','Срок','20','лет')}</div>
      <input type="range" min="1" max="30" value="20" aria-label="Срок кредита в годах" id="rt-slider">
      <div class="rt-limits"><span>1 год</span><span>30 лет</span></div>`,
    steps:'<div id="rt-list"></div>'
  };
  const page=root.dataset.scenario;
  if(page==='all'){
    views.steps=`<label class="rt-choice">Сценарий сделки<select id="rt-scenario">${Object.entries(labels).map(([v,l])=>`<option value="${v}">${l}</option>`).join('')}</select></label>`+views.steps;
  }else{
    tabs.steps={buy:'Чек-лист покупки квартиры',sell:'Чек-лист продажи квартиры',new:'Чек-лист покупки в новостройке'}[page];
  }
  if(page==='sell')delete tabs.loan;
  let mode=root.dataset.start;
  const sides={steps:page==='all'?'buy':page};
  const grid=$('.rt-grid');
  const group=$('.rt-tabs');
  const buttons=new Map();
  grid.hidden=true;
  grid.id='rt-content';
  grid.setAttribute('role','region');
  for(const [key,text] of Object.entries(tabs)){
    const b=document.createElement('button');
    b.type='button';
    b.className='rt-fold';
    b.id='rt-tab-'+key;
    b.setAttribute('aria-controls',grid.id);
    b.setAttribute('aria-expanded','false');
    b.innerHTML=`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${icons[key]}"/></svg><span>${text}</span>`;
    b.onclick=()=>toggle(key);
    buttons.set(key,b);
    group.append(b);
    $('.rt-inputs').insertAdjacentHTML('beforeend',`<div id="rt-panel-${key}" hidden>${views[key]}</div>`);
  }
  const pane=k=>$('#rt-panel-'+k);
  const scenario=$('#rt-scenario');
  function showList(){
    const side=sides.steps=scenario?.value || page;
    const target=$('#rt-list');
    if(!target.querySelector('[data-list="'+side+'"]'))
      target.insertAdjacentHTML('beforeend',`<div data-list="${side}">${checks(side)}</div>`);
    for(const list of target.children)list.hidden=list.dataset.list!==side;
  }
  if(scenario)scenario.onchange=()=>{showList();render()};
  showList();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let motion;
  function toggle(key){
    const button=buttons.get(key);
    const open=button.getAttribute('aria-expanded')!=='true';
    motion?.cancel();
    for(const [id,b] of buttons)b.setAttribute('aria-expanded',String(open&&id===key));
    if(open){
      mode=key;
      for(const id of buttons.keys())pane(id).hidden=id!==key;
      button.after(grid);
      grid.setAttribute('aria-labelledby',button.id);
      grid.hidden=false;
      render();
      if(button.getBoundingClientRect().top<80||button.getBoundingClientRect().bottom>innerHeight-180)
        button.scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'});
    }
    const finish=()=>{grid.hidden=!open;grid.style.overflow='';motion=null};
    if(reduced.matches||!grid.animate){finish();return}
    grid.style.overflow='hidden';
    const frames=[{height:'0px',opacity:0},{height:grid.offsetHeight+'px',opacity:1}];
    motion=grid.animate(open?frames:frames.reverse(),{duration:open?300:200,easing:'cubic-bezier(.22,.7,.25,1)'});
    motion.onfinish=finish;
  }
  const input=id=>$('#rt-'+id);
  function read(id,min=0,max=1e11,optional=false){
    const el=input(id);
    const raw=el.value.trim().replace(/[ \u00a0\u202f]/g,'').replace(',','.');
    if(optional&&!raw)return 0;
    const value=Number(raw);
    const valid=(el.inputMode==='decimal'?/^\d+(?:\.\d{1,2})?$/:/^\d+$/).test(raw);
    if(!valid||value<min||value>max){
      if(el.value)el.setAttribute('aria-invalid','true');
      throw new RangeError(el.closest('label').firstElementChild.textContent+' — укажите '+(el.inputMode==='numeric'?'целое ':'')+'число от '+num(min)+' до '+num(max)+'.');
    }
    return value;
  }
  function loan(){
    const price=read('price',1), down=read('down',0,price-1), rate=read('rate',0,100), years=read('years',1,30);
    const principal=price-down, r=rate/1200, months=years*12;
    const payment=r?principal*r/-Math.expm1(-months*Math.log1p(r)):principal/months;
    const total=payment*months, interest=Math.max(0,total-principal);
    return ['Платёж в месяц',rub(payment),principal/total,
      [['Сумма кредита',rub(principal)],['Проценты за весь срок',rub(interest)],['Всего банку',rub(total)]],
      'Равные ежемесячные платежи при фиксированной ставке. Страховка и комиссии не включены. Суммы округлены до рубля.',
      'Ипотека. Цена '+rub(price)+', взнос '+rub(down)+', ставка '+num(rate)+'%, срок в годах — '+years+'. Платёж около '+rub(payment)+' в месяц.'];
  }
  function steps(){
    const side=sides.steps, items=guide[side];
    const remaining=items.filter((_,i)=>!pane('steps').querySelector('[data-list="'+side+'"] input[value="'+i+'"]').checked);
    const done=items.length-remaining.length;
    return ['Выполнено шагов',done+' из '+items.length,done/items.length,[],
      '',
      labels[side]+'. Готово шагов — '+done+' из '+items.length+'. '+(remaining.length?'Осталось: '+remaining.map(x=>x[0].toLowerCase()+x.slice(1)).join(', ')+'.':'Хочу обсудить сделку.')];
  }
  let summary='';
  const form=document.querySelector('form[data-lead]');
  const comment=form.elements.comment;
  const previous=new Map();
  form.addEventListener('reset',()=>previous.clear());
  function render(){
    $('.rt-notice').textContent='';
    pane(mode).querySelectorAll('[aria-invalid]').forEach(el=>el.removeAttribute('aria-invalid'));
    const output=$('.rt-data');
    try{
      const [label,amount,share,rows,note,text]=({loan,steps})[mode]();
      summary=text;
      const bar=share===null?'':`<div class="rt-meter" aria-hidden="true"><i style="width:${share*100}%"></i></div>`;
      output.innerHTML=`<span>${label}</span><strong>${amount}</strong>${bar}<dl>${rows.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>${note?'<p>'+note+'</p>':''}`;
    }catch(error){
      if(!(error instanceof RangeError))throw error;
      summary='';
      output.replaceChildren();
      const title=document.createElement('span'), info=document.createElement('p');
      title.textContent='Проверьте данные';
      info.textContent=error.message;
      output.append(title,info);
    }
    $('#rt-add').disabled=!summary;
  }
  $('#rt-add').onclick=()=>{
    if(!summary||form.dataset.sending)return;
    const old=previous.get(mode);
    const lines=comment.value.split('\n');
    if(old&&lines.includes(old))lines[lines.indexOf(old)]=summary;
    else if(!lines.includes(summary)){
      if(!comment.value) lines.length=0;
      lines.push(summary);
    }
    const next=lines.join('\n');
    if(next.length>comment.maxLength){
      $('.rt-notice').textContent='Не хватает места в комментарии. Сократите его на '+(next.length-comment.maxLength)+' знаков и повторите.';
      return;
    }
    previous.set(mode,summary);
    comment.value=next;
    comment.dispatchEvent(new Event('input',{bubbles:true}));
    comment.focus({preventScroll:true});
    comment.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  };
  root.addEventListener('input',e=>{
    if(e.target===input('slider'))input('years').value=e.target.value;
    if(e.target===input('years')&&e.target.value)input('slider').value=e.target.value;
    render();
  });
  root.addEventListener('focusout',e=>{
    const el=e.target;
    if(!el.matches('.rt-box input[inputmode=numeric]'))return;
    const raw=el.value.replace(/[ \u00a0\u202f]/g,'');
    if(/^\d{1,12}$/.test(raw))el.value=num(Number(raw));
  });

  root.hidden=false;
  const sticky=document.querySelector('.sticky-bar');
  if(sticky && window.IntersectionObserver){
    new IntersectionObserver(([entry])=>{
      sticky.classList.toggle('tools-visible',entry.isIntersecting);
    },{rootMargin:'-70px 0px -24px'}).observe(grid);
  }
  if(location.hash==='#instrumenty')root.scrollIntoView({behavior:'instant'});
})();
