<?php
function versioned(string $path): string {
    return $path.'?v='.substr(hash_file('sha256',WEB.$path),0,12);
}
function picture(string $path,bool $card,bool $first): string {
    $file=WEB.$path;
    [$w,$h]=getimagesize($file);
    $ratio=$card ? 16/9 : $w/$h;
    $max=min($w,(int)round($h*$ratio));
    $jpeg=versioned($path);
    $set=[];
    if (function_exists('imagewebp') && ($src=imagecreatefromjpeg($file))) {
        $sw=$max;
        $sh=min($h,(int)round($sw/$ratio));
        foreach ($card ? [360,540,720] : [480,800,1280] as $width) {
            $width=min($width,$max);
            $height=max(1,(int)round($width/$ratio));
            $dest=imagecreatetruecolor($width,$height);
            imagecopyresampled($dest,$src,0,0,intdiv($w-$sw,2),intdiv($h-$sh,2),$width,$height,$sw,$sh);
            ob_start();
            $ok=imagewebp($dest,null,$card ? 76 : 82);
            $bytes=ob_get_clean();
            if (!$ok || !@getimagesizefromstring($bytes)) break;
            $name=dirname($path).'/'.($card?'card':'full').'-'.$width.'.webp';
            writePage(WEB.$name,$bytes);
            $set[]=versioned($name).' '.$width.'w';
            if ($width===$max) break;
        }
    }
    $sizes=$card?'(max-width:640px) 92vw, (max-width:900px) 45vw, min(31vw, 390px)':'min(92vw, 760px)';
    $source=$set ? '<source type="image/webp" srcset="'.implode(', ',$set).'" sizes="'.$sizes.'">' : '';
    $load=$first?'loading="eager" fetchpriority="high"':'loading="lazy" decoding="async"';
    $style=$card?'aspect-ratio:16/9;object-fit:cover;border-radius:12px':'border-radius:16px;margin-bottom:24px';
    return '<picture style="display:block">'.$source.'<img src="'.$jpeg.'" alt="" width="'.$w.'" height="'.$h.'" '.$load.' style="display:block;width:100%;height:auto;'.$style.'"></picture>';
}
