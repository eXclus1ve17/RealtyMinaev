<?php
declare(strict_types=1);
if (PHP_SAPI!=='cli') exit(1);
umask(0077);
function ensure(bool $condition,string $message):void{
    if(!$condition) throw new RuntimeException($message);
}
function digest(string $file):?string{
    clearstatcache(true,$file);
    ensure(!is_link($file),"Symlink: $file");
    if (!file_exists($file)) return null;
    ensure(is_file($file)&&is_readable($file),"Unreadable: $file");
    return hash_file('sha256',$file);
}
function putFile(string $file,?string $bytes,int $mode):void{
    if($bytes===null){if(file_exists($file))ensure(unlink($file),"Remove: $file");return;}
    $tmp=__DIR__.'/.stage-'.bin2hex(random_bytes(6));
    try{
        ensure(file_put_contents($tmp,$bytes)===strlen($bytes)&&chmod($tmp,$mode),"Stage: $file");
        ensure(rename($tmp,$file),"Install: $file");
    }finally{if(is_file($tmp))unlink($tmp);}
}
function archive(string $name,array $expected):ZipArchive{
    $z=new ZipArchive();
    ensure($z->open(__DIR__.'/'.$name.'.zip',ZipArchive::CHECKCONS|ZipArchive::RDONLY)===true,"Bad ZIP: $name");
    ensure($z->numFiles===count($expected),"Count: $name");
    foreach($expected as $key=>$hash){
        $bytes=$z->getFromName($key);
        ensure(is_string($bytes)&&hash('sha256',$bytes)===$hash,"ZIP mismatch: $key");
    }
    return $z;
}
try{
    $cmd=$argv[1]??'check';
    ensure(in_array($cmd,['check','apply','verify','rollback'],true),'check | apply | verify | rollback');
    $home=dirname(__DIR__);
    $web=$home.'/www/realtyminaev.ru';
    $feed=$home.'/realty-feed';
    ensure(realpath($web)===$web&&realpath($feed)===$feed,'Unpack in home, outside www');
    ensure(PHP_VERSION_ID>=80500,'Use /opt/php/8.5/bin/php');
    foreach(['zip','gd','mbstring','dom','curl','SimpleXML','openssl'] as $extension)ensure(extension_loaded($extension),"Missing $extension");
    ensure(function_exists('imagewebp') && ini_get('allow_url_fopen'),'PHP WebP or URL streams unavailable');
    $lock=fopen($feed.'/sync.lock','c');
    ensure((bool)$lock&&flock($lock,LOCK_EX|LOCK_NB),'Feed busy, retry later');
    $manifest=json_decode(file_get_contents(__DIR__.'/manifest.json'),true,512,JSON_THROW_ON_ERROR);
    $before=$manifest['before'];$after=$manifest['after'];
    $patch=array_diff_assoc($after,$before);
    ensure(!array_diff_key($before,$after)&&count($before)>0 && count($before)===count($after),'Incomplete manifest');
    $old=archive('rollback',$before);
    $new=archive('update',$patch);
    $reverse=$cmd==='rollback';
    $apply=$cmd==='apply';
    $expected=($cmd==='verify'||$reverse)?$after:$before;
    $modesFile=__DIR__.'/original-modes.json';
    $modes=is_file($modesFile)?json_decode(file_get_contents($modesFile),true,512,JSON_THROW_ON_ERROR):[];
    $todo=[];
    foreach($after as $key=>$hash){
        ensure(!str_contains($key,'..') && preg_match('~^(www/realtyminaev\.ru/|realty-feed/)[A-Za-z0-9._/-]+$~D',$key),"Unsafe entry: $key");
        $file=$home.'/'.$key;
        ensure(realpath(dirname($file))===dirname($file),"Bad parent: $key");
        $current=digest($file);
        if ($reverse && $current===($before[$key]??null))continue;
        ensure($current===($expected[$key]??null),"Changed since snapshot: $key");
        if(!isset($patch[$key]))continue;
        ensure(is_writable(dirname($file))&&stat(dirname($file))['dev']===stat(__DIR__)['dev'],"Cannot replace: $key");
        $todo[]=$key;
        if ($apply && $current!==null)$modes[$key]=fileperms($file)&0777;
    }
    if (!$reverse){
        foreach(glob($web.'/statyi/post-*/index.html') as $f)ensure(isset($after[substr($f,strlen($home)+1)]),'New posts, rebuild release');
        ensure(is_readable($web.'/contact.php')&&is_readable($home.'/www/lead-config.php'),'Missing existing integration');
        ensure(is_writable($web.'/statyi')&&is_writable($feed),'Feed not writable');
        ensure(!file_exists($web.'/lead-config.php'),'Unexpected public config');
    }
    if(!$apply&&!$reverse){echo "PASS $cmd ".count($expected)." files\n";exit;}
    if ($apply) {
        ensure(disk_free_space($home)>100*1024*1024,'Insufficient space');
        putFile($modesFile,json_encode($modes,JSON_THROW_ON_ERROR),0600);
        // Keep a fresh, verified local copy outside the document root.
        $file=__DIR__.'/before-'.gmdate('Ymd-His').'-'.bin2hex(random_bytes(3));
        $z=new ZipArchive();
        ensure($z->open($file.'.zip',ZipArchive::CREATE|ZipArchive::EXCL)===true,'Backup open');
        foreach($before as $key=>$hash)ensure($z->addFile($home.'/'.$key,$key),'Backup add');
        ensure($z->close(),'Backup write');
        archive(basename($file),$before)->close();
    }
    $rank=fn($k)=>$k==='realty-feed/update.php'?5:(str_ends_with($k,'sitemap.xml')?4:(str_ends_with($k,'.html')?3:1));
    usort($todo,fn($a,$b)=>($rank($a)<=>$rank($b))*($reverse?-1:1));
    $done=[];
    try{
        foreach ($todo as $key){
            $file=$home.'/'.$key;
            ensure(digest($file)===($expected[$key]??null),"Concurrent modification: $key");
            $mode=$modes[$key]??(str_starts_with($key,'realty-feed/')?0600:0644);
            $payload=$reverse?(isset($before[$key])?$old->getFromName($key):null):$new->getFromName($key);
            putFile($file,$payload,$mode);
            $done[]=$key;
        }
        foreach($after as $key=>$hash)ensure(digest($home.'/'.$key)===($reverse?($before[$key]??null):$hash),"Verification: $key");
    }catch(Throwable $error){
        foreach(array_reverse($done) as $key){
            $prior=$reverse?$new->getFromName($key):(isset($before[$key])?$old->getFromName($key):null);
            putFile($home.'/'.$key,$prior,$modes[$key]??(str_starts_with($key,'realty-feed/')?0600:0644));
        }
        throw $error;
    }
    echo "PASS $cmd ".count($done)." changes\n";
}catch(Throwable $e){fwrite(STDERR,"STOP ".$e->getMessage()."\n");exit(1);}
