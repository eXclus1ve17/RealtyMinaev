<?php
// Compile once per page, including every new Telegram post.
function withForm(string $html,string $path): string {
    if (!str_contains($html,'class="sticky-bar"')) return $html;
    preg_match('~<form [^>]+data-lead.*?</form>~s',$html,$old);
    preg_match('~<div class="lead-c-txt">(.*?)</div>~s',$old[0]??'',$copy);
    preg_match('~<h1[^>]*>(.*?)</h1>~s',$html,$heading);
    $topic=esc(trim(preg_replace('/\s+/u',' ',html_entity_decode(strip_tags($heading[1]??''),ENT_QUOTES|ENT_HTML5,'UTF-8'))));
    $intro=$copy[1]??'<h2 class="lead-c-h">Обсудим вашу задачу</h2><p>Расскажите о ситуации и выберите, как с вами связаться.</p>';
    $topicField='<input type="hidden" name="topic" value="'.$topic.'">';
    $intro=str_replace('Расскажите о ситуации и выберите, как с вами связаться.','Оставьте номер телефона, и я вам перезвоню.',$intro);
    $direct='';
    foreach (['telegram'=>'Telegram','whatsapp'=>'WhatsApp','max'=>'MAX'] as $key=>$name) {
        if (!preg_match('~<a [^>]*href="([^"]+)"[^>]*aria-label="'.$name.'"[^>]*>(<svg.*?</svg>)~s',$html,$link)) throw new Exception('Missing chat '.$path.$key);
        $direct.='<a href="'.$link[1].'" target="_blank" rel="noopener noreferrer" data-goal="write_'.$key.'">'.$link[2].$name.'</a>';
    }
    $form=<<<HTML
<form class="lead-c lead-c--dark" action="/lead.php" method="post" data-lead>
  <div class="lead-c-txt">$intro</div>
  <div class="lead-body">
    <div class="lead-c-row">
      <label>Телефон<input id="lc-phone" type="tel" inputmode="tel" name="phone" placeholder="+7 900 000-00-00" autocomplete="tel" required maxlength="32" aria-describedby="contact-error"></label>
      <label>Имя <small>по желанию</small><input id="lc-name" name="name" autocomplete="given-name" maxlength="60"></label>
    </div>
    <span id="contact-error" role="alert"></span>
    $topicField
    <div class="lead-c-comment">
      <label class="lead-sr" for="lc-comment">Вопрос или детали сделки (по желанию)</label>
      <textarea id="lc-comment" name="comment" maxlength="1000" rows="2" placeholder="Ваш вопрос или детали сделки (по желанию)"></textarea>
      <span class="lead-c-count" aria-hidden="true">0 / 1000</span>
    </div>
    <input type="hidden" name="page" value="$path">
    <div class="lead-hp" aria-hidden="true"><label for="lc-site">Сайт</label><input id="lc-site" name="website" tabindex="-1" autocomplete="off"></div>
    <label class="lead-check"><input type="checkbox" name="consent" value="1" required><span>Даю <a href="/soglasie/" target="_blank" rel="noopener">согласие на обработку персональных данных</a></span></label>
    <div class="lead-c-actions"><button class="lead-btn lead-btn-accent" type="submit">Отправить заявку</button></div>
    <p class="lead-msg" role="status" aria-live="polite"></p>
  </div>
  <div class="lead-direct"><strong>Написать напрямую</strong><div>$direct</div></div>
</form>
HTML;
    $inline=in_array($path,['/','/kontakty/','/uslugi/prodazha-kvartiry/','/uslugi/pokupka-kvartiry/','/uslugi/novostrojki/','/uslugi/proverka-kvartiry/','/uslugi/kommercheskaya-nedvizhimost/','/uslugi/zagorodnaya-nedvizhimost/'],true);
    if (!$inline) $html=preg_replace('~<section class="section lead-sec" id="zayavka">.*?</section>~s','',$html);
    elseif ($old) $html=str_replace($old[0],$form,$html);
    else $html=str_replace('<footer class="ftr">','<section class="section lead-sec" id="zayavka"><div class="wrap">'.$form.'</div></section><footer class="ftr">',$html);
    if (!str_contains($html,'/assets/lead.css')) $html=str_replace('</head>','<link rel="stylesheet" href="'.versioned('/assets/lead.css').'"></head>',$html);
    if (!str_contains($html,'class="quick-lead"')) $html=preg_replace('~(<nav class="sticky-bar"[^>]*>\s*)<a class="call"~','$1<a class="quick-lead" href="#zayavka" data-goal="open_form">Заявка</a><a class="call" aria-label="Позвонить"',$html);
    if (!$inline) $html=str_replace('href="#zayavka"','href="/kontakty/#zayavka"',$html);
    return $html;
}
