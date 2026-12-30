<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') exit(1);
date_default_timezone_set('Europe/Moscow');
umask(0022);
if (($argv[1]??'')!=='--apply') exit(2);
define('WEB',dirname(__DIR__).'/www/realtyminaev.ru');
$lock = fopen(__DIR__.'/sync.lock','c');
if (!flock($lock, LOCK_EX | LOCK_NB)) exit;
require __DIR__.'/covers.php';
require __DIR__.'/forms.php';
require __DIR__.'/seo.php';
require __DIR__.'/backup.php';
$live = $out = WEB;

const BASE = 'https://realtyminaev.ru';
function esc(string $s): string {
    return htmlspecialchars($s, ENT_QUOTES|ENT_SUBSTITUTE, 'UTF-8');
}
function download(string $url): string {
    $c = curl_init($url);
    curl_setopt_array($c,[CURLOPT_RETURNTRANSFER=>true,CURLOPT_CONNECTTIMEOUT=>5,CURLOPT_TIMEOUT=>18,CURLOPT_ENCODING=>'']);
    $body = curl_exec($c);
    return curl_getinfo($c,CURLINFO_HTTP_CODE)===200 && is_string($body) ? $body : '';
}
function writePage(string $file,string $body): void {
    if (is_file($file) && file_get_contents($file)===$body) return;
    if (!is_dir(dirname($file)) && !mkdir(dirname($file),0755,true)) throw new Exception('mkdir');
    if (is_link($file)||!str_starts_with(realpath(dirname($file)).'/',WEB.'/')) throw new Exception('Outside site');
    $temp = __DIR__.'/publish.tmp';
    if (file_put_contents($temp,$body)!==strlen($body) || !chmod($temp,0644) || !rename($temp,$file)) throw new Exception('write');
}
function summary(string $text): string {
    $text = trim(preg_replace('/\s+/u',' ',$text));
    if (mb_strlen($text)<=155) return $text;
    if (preg_match('/^(.{50,155}[.!?])(?:\s|$)/u',$text,$m)) return $m[1];
    return rtrim(preg_replace('/\s+\S*$/u','',mb_substr($text,0,155)),' ,.;:—-').'…';
}
function content(DOMNode $node): string {
    if ($node instanceof DOMText) return esc($node->textContent);
    $s = '';
    foreach ($node->childNodes as $child) $s .= content($child);
    switch ($node->nodeName) {
        case 'br': return "\n";
        case 'b': case 'strong': return '<strong>'.$s.'</strong>';
        case 'blockquote': return "\n".'<blockquote>'.$s.'</blockquote>'."\n";
        case 'em': case 'i': return '<em>'.$s.'</em>';
        case 'a':
            $href = $node->getAttribute('href');
            if (preg_match('~^https?://~i',$href) && filter_var($href,FILTER_VALIDATE_URL)) {
                return '<a rel="noopener noreferrer" href="'.esc($href).'">'.$s.'</a>';
            }
    }
    return $s;
}
function render(string $src,string $title,string $description,string $path,string $main,array $schema,string $image): string {
    $src = preg_replace_callback('~<main id="main">.*?</main>~s',fn()=>'<main id="main">'.$main.'</main>',$src,1,$count);
    if ($count!==1) throw new Exception('Missing main');
    $meta = '<title>'.esc($title).'</title>'.PHP_EOL;
    $meta .= '<link rel="canonical" href="'.BASE.$path.'"><meta name="description" content="'.esc($description).'">';
    foreach (['url'=>BASE.$path,'title'=>$title,'description'=>$description,'image'=>BASE.$image,'type'=>$path==='/statyi/'?'website':'article','locale'=>'ru_RU','site_name'=>'Дмитрий Минаев'] as $name=>$value) {
        $meta .= '<meta property="og:'.$name.'" content="'.esc($value).'">'.PHP_EOL;
    }
    $src = preg_replace_callback('~<title>.*?(?=<meta name="twitter:card")~s',fn()=>$meta,$src,1,$count);
    if ($count!==1) throw new Exception('Missing metadata');
    $json = json_encode(['@context'=>'https://schema.org']+$schema,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_HEX_TAG|JSON_THROW_ON_ERROR);
    $src = preg_replace_callback('~<script type="application/ld\+json">.*?</script>~s',fn()=>'<script type="application/ld+json">'.$json.'</script>',$src,1,$count);
    if ($count!==1) throw new Exception('Missing schema');
    return $src;
}
try {
    $page = file_get_contents($live.'/statyi/index.html');
    $map = file_get_contents($live.'/sitemap.xml');
    $html = download('https://t.me/s/EasyRealtyMinaev');
    if (!$html || !$map || !$page) throw new Exception('Input unavailable');
    $doc = new DOMDocument();
    $doc->loadHTML('<?xml encoding="UTF-8">'.$html,LIBXML_NONET|LIBXML_NOERROR|LIBXML_NOWARNING);
    $xp = new DOMXPath($doc);
    $posts = [];
    foreach ($xp->query('//*[@data-post]') as $node) {
        if (!preg_match('~^EasyRealtyMinaev/([0-9]+)$~',$node->getAttribute('data-post'),$m)) continue;
        $text = $xp->query('.//div[contains(@class,"tgme_widget_message_text")]',$node)->item(0);
        $time = $xp->query('.//time[@datetime]',$node)->item(0);
        if (!$text || trim($text->textContent)==='') continue;
        if (!$time || !($stamp=strtotime($time->getAttribute('datetime')))) throw new Exception('Missing date');
        $posts[(int)$m[1]] = [$node,$text,$stamp];
    }
    krsort($posts,SORT_NUMERIC);
    $posts = array_slice($posts,0,5,true);
    if (count($posts)!==5) throw new Exception('Incomplete feed');
    if (preg_match('~data-newest="(\d+)"~',$page,$last) && $last[1]>array_key_first($posts)) throw new Exception('Stale feed');
    snapshot();
    $cards = $items = $pages = [];
    $crumb = '<nav class="wrap crumbs" aria-label="Вы здесь"><ol><li><a href="/">Главная</a></li>';
    $history=array_keys($posts);
    foreach (glob($live.'/statyi/post-*/index.html') as $prior) {
        if (preg_match('~/post-(\d+)/index.html$~',$prior,$number)) $history[]=(int)$number[1];
    }
    $history=array_unique($history);
    rsort($history,SORT_NUMERIC);
    foreach ($posts as $id=>[$node,$text,$stamp]) {
        $path = '/statyi/post-'.$id.'/';
        $body = trim(content($text));
        $parts = explode("\n",$body,2);
        $plain = fn($s)=>trim(html_entity_decode(strip_tags($s),ENT_QUOTES|ENT_HTML5,'UTF-8'));
        $title = $plain($parts[0]);
        if ($title!=='' && mb_strlen($title)<=160 && isset($parts[1]) && !preg_match('~<(blockquote|strong|em|a)[ >]~',strip_tags($parts[0],'<blockquote>')) && substr_count($parts[0],'<strong>')===substr_count($parts[0],'</strong>')) {
            $body = trim($parts[1]);
        } else {
            $title = summary($plain($body));
        }
        $desc = summary($plain($body)) ?: $title;
        [$searchTitle,$desc,$related,$linkText]=postSearch($id,$title,$body,$desc);
        $date = '<time datetime="'.date('c',$stamp).'">'.date('d.m.Y',$stamp).'</time>';
        $pic = $path.'cover.jpg';
        $photo = $xp->query('.//a[contains(@class,"message_photo_wrap")]',$node)->item(0);
        $cache = $live.$pic;
        if ($photo && !is_file($cache) && preg_match("~https://cdn[0-9]+\\.telesco\\.pe/file/[A-Za-z0-9_.-]+~",$photo->getAttribute('style'),$match)) {
            $bytes = download($match[0]);
            if (str_starts_with($bytes,"\xff\xd8") && @getimagesizefromstring($bytes)) writePage($cache,$bytes);
        }
        $cover = $thumb = '';
        if ($photo && is_file($cache) && ($size=getimagesize($cache)) && $size[2]===IMAGETYPE_JPEG) {
            $cover = picture($pic,false,true);
            $thumb = picture($pic,true,!$cards);
            $pic = versioned($pic);
        } elseif ($photo) throw new Exception('Missing cover '.$id);
        else $pic='/img/og.jpg';
        $heading = esc($title);
        $cards[] = '<a class="post" style="overflow-wrap:anywhere" href="'.$path.'">'.$thumb.'<span class="k">'.$date.'</span><h2 style="font-size:22px;line-height:1.2">'.$heading.'</h2><p>'.esc($desc).'</p><span class="meta">Читать статью →</span></a>';
        $items[] = ['@type'=>'ListItem','position'=>count($items)+1,'url'=>BASE.$path,'name'=>$title];
        $previous=$history[array_search($id,$history,true)+1]??null;
        $archive=$previous ? '<p><a href="/statyi/post-'.$previous.'/">Предыдущая публикация</a></p>' : '';
        $main = $crumb.'<li><a href="/statyi/">Статьи</a></li></ol></nav><article class="wrap" style="padding-block:32px 72px;overflow-wrap:anywhere"><div class="prose" style="margin:auto"><span class="eyebrow"><a href="/">Дмитрий Минаев</a> · '.$date.'</span><h1 class="h2" style="margin:20px 0 32px">'.$heading.'</h1>'.$cover.'<div class="post-text" style="white-space:pre-line">'.$body.'</div><p><a href="'.$related.'">'.esc($linkText).'</a></p>'.$archive.'<p><a href="/statyi/">← Все статьи</a></p></div></article>';
        $schema = ['@type'=>'Article','headline'=>$title,'description'=>$desc,'mainEntityOfPage'=>BASE.$path,'datePublished'=>date('c',$stamp),'image'=>BASE.$pic,'author'=>['@type'=>'Person','name'=>'Дмитрий Минаев','url'=>BASE.'/']];
        $pages[$path] = render($page,$searchTitle.' — Дмитрий Минаев',$desc,$path,$main,$schema,$pic);
    }
    $main = $crumb.'<li><span aria-current="page">Статьи</span></li></ol></nav><section class="ph"><div class="wrap"><span class="eyebrow">Минаев | Просто о недвижимости</span><h1 class="h1" style="margin-top:14px">Статьи о недвижимости</h1></div></section><section class="section" style="padding-top:0" aria-label="Последние статьи"><div class="wrap"><div class="cards" data-newest="'.array_key_first($posts).'">'.implode("\n",$cards).'</div></div></section>';
    $index = render($page,'Статьи о недвижимости — Дмитрий Минаев','Пять последних публикаций Дмитрия Минаева о рынке недвижимости, ипотеке и сделках.','/statyi/',$main,['@type'=>'ItemList','itemListElement'=>$items],'/img/og.jpg');
    $pages['/statyi/']=addReading($index,$history,array_keys($posts));
    // The scheduled job only owns the feed, its articles and their sitemap entries.
    foreach ($pages as $path=>$result) {
        $result=optimizePage(withForm($result,$path),$path);
        $pages[$path]=$result;
        $file=$live.$path.'index.html';
        if (is_file($file) && file_get_contents($file)===$result && str_contains($map,'<loc>'.BASE.$path.'</loc>')) continue;
        $entry='<url><loc>'.BASE.$path.'</loc><lastmod>'.date('Y-m-d').'</lastmod></url>';
        $pattern='~<url>\s*<loc>'.preg_quote(BASE.$path,'~').'</loc>.*?</url>~s';
        $map=preg_replace($pattern,$entry,$map,-1,$count);
        if (!$count) $map=str_replace('</urlset>','  '.$entry."\n</urlset>",$map);
    }
    if (!simplexml_load_string($map) || !str_contains($map,'</urlset>')) throw new Exception('Invalid sitemap');
    foreach ($pages as $path=>$result) writePage($out.$path.'index.html',$result);
    writePage($out.'/sitemap.xml',$map);
    echo implode(',',array_keys($posts)).PHP_EOL;
    if (is_file(__DIR__.'/last-error.txt')) unlink(__DIR__.'/last-error.txt');
} catch (Throwable $e) {
    file_put_contents(__DIR__.'/last-error.txt',date('c').' '.$e->getMessage());
    fwrite(STDERR,$e->getMessage().PHP_EOL);
    exit(1);
}
