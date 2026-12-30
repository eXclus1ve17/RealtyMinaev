<?php
declare(strict_types=1);

// Editorial metadata only applies to the reviewed revision of a post.
function postSearch(int $id,string $heading,string $body,string $summary): array {
    $reviewed=[
        22=>['7f7aba4ac4b93c2c','Ипотека на загородный дом по рыночной ставке',
            'Почему покупатели выбирают готовые дома даже при высоких ставках и что учитывать при оценке платежа и возможного рефинансирования.',
            'zagorodnaya-nedvizhimost','Покупка загородного дома и проверка участка'],
        23=>['c85155bace97b1e9','Налоги на недвижимость в 2027 году',
            'Дмитрий Минаев разбирает изменения в налогообложении сделок с недвижимостью и вопросы, которые стоит уточнить перед продажей квартиры.',
            'prodazha-kvartiry','Подготовка квартиры к продаже'],
        24=>['c1e7ad125a581007','Застройщик «Самолет» и риски для покупателей',
            'Что финансовые трудности застройщика могут означать для цен, сроков строительства и выбора квартиры в новостройке. Обзор Дмитрия Минаева.',
            'novostrojki','Подбор квартиры в новостройке'],
        25=>['43d78be7e9af87f8','Ключевая ставка и рынок жилья',
            'Как решение Банка России влияет на спрос, торг на вторичном рынке и выбор между рассрочкой и ипотекой в новостройке.',
            'pokupka-kvartiry','Покупка квартиры на вторичном рынке'],
        26=>['562b5844f55e1dbf','Неустойки застройщиков и задержка выплат дольщикам',
            'Какие отсрочки для застройщиков предусмотрены в законопроекте и что это может означать для покупателей, которые ждут квартиру и компенсацию.',
            'novostrojki','Как выбрать квартиру в новостройке']
    ];
    $entry=$reviewed[$id]??null;
    if ($entry && str_starts_with(hash('sha256',$body),$entry[0])) {
        return [$entry[1],$entry[2],'/uslugi/'.$entry[3].'/',$entry[4]];
    }
    $short=$heading;
    if (mb_strlen($short)>70) {
        $short=preg_replace('/\s+\S*$/u','',mb_substr($short,0,68)).'…';
    }
    return [$short,$summary,'/uslugi/','Услуги и стоимость сопровождения сделки'];
}

function seoText(string $source,string $pattern): string {
    if (!preg_match($pattern,$source,$matches)) throw new RuntimeException('Missing tag '.$pattern);
    return trim(preg_replace('/\s+/u',' ',html_entity_decode(strip_tags($matches[1]),ENT_QUOTES|ENT_HTML5,'UTF-8')));
}

function optimizePage(string $html,string $path): string {
    $url=BASE.$path;
    if (seoText($html,'~<link rel="canonical" href="([^"]+)"~')!==$url) throw new Exception('Canonical mismatch '.$path);
    $title=seoText($html,'~<title>(.*?)</title>~s');
    $desc=seoText($html,'~<meta name="description" content="([^"]+)"~');
    $heading=seoText($html,'~<h1\b[^>]*>(.*?)</h1>~s');
    $pattern='~<script type="application/ld\+json">(.*?)</script>~s';
    if (!preg_match($pattern,$html,$match)) throw new Exception('Missing JSON-LD '.$path);
    $raw=json_decode($match[1],true,512,JSON_THROW_ON_ERROR);
    $nodes=[];
    foreach ($raw['@graph']??[$raw] as $node) {
        unset($node['@context']);
        $nodes[$node['@type']]=$node;
    }
    $person=['@id'=>BASE.'/#person'];
    $agent=['@id'=>BASE.'/#agent'];
    $pageId=['@id'=>$url.'#webpage'];
    $kind=match ($path) {
        '/kontakty/'=>'ContactPage',
        '/statyi/','/uslugi/','/slozhnye-sdelki/'=>'CollectionPage',
        default=>'WebPage'
    };
    $page=$nodes[$kind]??$nodes['WebPage']??[];
    unset($nodes['WebPage'],$nodes[$kind]);
    $page=['@type'=>$kind]+$pageId+['url'=>$url,'name'=>$title,'description'=>$desc,'inLanguage'=>'ru-RU','isPartOf'=>['@id'=>BASE.'/#site']]+$page;
    if ($path==='/') {
        $page['mainEntity']=$person;
        $page['about']=$agent;
        $nodes['WebSite']['alternateName']='Дмитрий Минаев';
    }
    if ($kind==='ContactPage') $page['mainEntity']=$person;
    if (isset($nodes['Person'])) {
        $nodes['Person']['url']=BASE.'/';
        $nodes['Person']['alternateName']='Дмитрий Минаев';
    }
    if (preg_match('~^/(uslugi|slozhnye-sdelki)/[^/]+/$~',$path)) {
        $name=$nodes['Service']['name']??$heading;
        $page['mainEntity']=['@id'=>$url.'#service'];
        $nodes['Service']=['@type'=>'Service','@id'=>$url.'#service','url'=>$url,'name'=>$name,
            'description'=>$desc,'provider'=>$agent,'mainEntityOfPage'=>$pageId]+($nodes['Service']??[]);
    }
    if (isset($nodes['Product'])) $page['mainEntity']=['@id'=>$nodes['Product']['@id']];
    if (isset($nodes['Article'])) {
        $article=$nodes['Article'];
        $page['mainEntity']=['@id'=>$url.'#article'];
        $nodes['Article']=['@id'=>$url.'#article','url'=>$url,'inLanguage'=>'ru-RU','description'=>$desc,
            'mainEntityOfPage'=>$pageId,'author'=>$person,'publisher'=>$agent]+$article;
        $nodes['Person']??=['@type'=>'Person']+$person+['name'=>'Минаев Дмитрий Михайлович','alternateName'=>'Дмитрий Минаев','url'=>BASE.'/','jobTitle'=>'Брокер по недвижимости'];
        $nodes['RealEstateAgent']??=['@type'=>'RealEstateAgent']+$agent+['name'=>'Дмитрий Минаев — риелтор и брокер по недвижимости','url'=>BASE.'/','image'=>BASE.'/img/og.jpg'];
    }
    if (isset($nodes['ItemList'])) {
        $nodes['ItemList']['@id']=$url.'#list';
        $nodes['ItemList']['numberOfItems']=count($nodes['ItemList']['itemListElement']);
        $page['mainEntity']=['@id'=>$url.'#list'];
    }
    if ($path==='/statyi/' || str_starts_with($path,'/statyi/post-')) {
        $trail=[['/','Главная'],['/statyi/','Статьи']];
        if ($path!=='/statyi/') $trail[]=[$path,$heading];
        $crumbs=[];
        foreach ($trail as [$link,$label]) $crumbs[]=['@type'=>'ListItem','position'=>count($crumbs)+1,'name'=>$label,'item'=>BASE.$link];
        $nodes['BreadcrumbList']=['@type'=>'BreadcrumbList','itemListElement'=>$crumbs];
    }
    if (isset($nodes['BreadcrumbList'])) {
        $nodes['BreadcrumbList']['@id']=$url.'#breadcrumbs';
        $page['breadcrumb']=['@id'=>$url.'#breadcrumbs'];
    }
    $nodes[$kind]=$page;
    $json=json_encode(['@context'=>'https://schema.org','@graph'=>array_values($nodes)],JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_HEX_TAG|JSON_THROW_ON_ERROR);
    $html=preg_replace_callback($pattern,fn()=>'<script type="application/ld+json">'.$json.'</script>',$html,1);
    $tags=[];
    $image=seoText($html,'~<meta property="og:image" content="([^"]+)"~');
    if (!str_starts_with($image,BASE.'/')) throw new Exception('Unexpected image host');
    $file=WEB.parse_url($image,PHP_URL_PATH);
    [$width,$height]=getimagesize($file) ?: throw new Exception('Missing image '.$path);
    $og=['image:width'=>$width,'image:height'=>$height,'image:alt'=>str_contains($image,'/img/og.jpg')?'Дмитрий Минаев, брокер по недвижимости в Москве':$heading];
    foreach ($og as $key=>$value) {
        if (!str_contains($html,'property="og:'.$key.'"')) $tags[]='<meta property="og:'.$key.'" content="'.esc((string)$value).'">';
    }
    if (isset($article) && !str_contains($html,'property="article:published_time"')) {
        $tags[]='<meta property="article:published_time" content="'.esc($article['datePublished']).'">';
    }
    return $tags ? str_replace('<meta name="twitter:card"',implode("\n",$tags)."\n".'<meta name="twitter:card"',$html) : $html;
}
function addReading(string $html, array $history, array $current): string {
    $links = [
        '/statyi/ddu-ili-dkp/'=>'ДДУ или ДКП будущей вещи — как сравнить договоры',
        '/statyi/nalogovyj-vychet-po-ipoteke/'=>'Налоговый вычет по ипотеке в 2026 году'
    ];
    foreach (array_diff($history,$current) as $n) {
        $path='/statyi/post-'.(int)$n.'/';
        $file=WEB.$path.'index.html';
        if (!is_file($file)) continue;
        if (preg_match('~<h1[^>]*>(.*?)</h1>~su',file_get_contents($file),$m))
            $links[$path]=html_entity_decode(strip_tags($m[1]),ENT_QUOTES|ENT_HTML5,'UTF-8');
    }
    $list='<details class="wrap rm-guide"><summary>Архив статей ('.count($links).')</summary>';
    foreach ($links as $url=>$title) $list.='<a href="'.$url.'">'.htmlspecialchars($title,ENT_QUOTES|ENT_SUBSTITUTE,'UTF-8').'</a>';
    return str_replace('</main>',$list.'</details></main>',$html);
}
