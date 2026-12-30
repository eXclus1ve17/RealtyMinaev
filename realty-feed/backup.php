<?php
// Keep one private snapshot per day for the data managed by the feed.
function snapshot():void {
    $dir=__DIR__.'/rm2-snapshots';
    if (!is_dir($dir) && !mkdir($dir,0700)) throw new Exception('Snapshot directory');
    $file=$dir.'/feed-'.date('Ymd').'.zip';
    if (is_file($file)) return;
    $zip=new ZipArchive();
    $temp=$file.'.'.bin2hex(random_bytes(5));
    if ($zip->open($temp,ZipArchive::CREATE|ZipArchive::EXCL)!==true) throw new Exception('Snapshot open');
    $files=[WEB.'/sitemap.xml',WEB.'/statyi/index.html'];
    foreach (glob(WEB.'/statyi/post-*/*') as $path) {
        if (preg_match('~/statyi/post-[0-9]+/(index\.html|cover\.jpg|(?:card|full)-[0-9]+\.webp)$~D',$path)) $files[]=$path;
    }
    foreach ($files as $path) if(is_link($path)||!$zip->addFile($path,substr($path,strlen(WEB)+1)))throw new Exception('Snapshot add');
    if (!$zip->close()||$zip->open($temp,ZipArchive::CHECKCONS)!==true||$zip->numFiles!==count($files))throw new Exception('Snapshot check');
    $zip->close();
    if (!rename($temp,$file)) throw new Exception('Snapshot save');
    foreach(array_slice(glob($dir.'/feed-????????.zip'),0,-7) as $expired)unlink($expired);
}
