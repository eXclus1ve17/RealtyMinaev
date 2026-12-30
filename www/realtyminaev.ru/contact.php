<?php
// Optional Mini App contact delivery. Only the authenticated user receives the card.
declare(strict_types=1);
header('Content-Type: application/json');
header('Cache-Control: no-store');
function reply(string $error): never {
    echo json_encode(['ok'=>$error==='', 'error'=>$error]);
    exit;
}
if ($_SERVER['REQUEST_METHOD'] !== 'POST') reply('method');
$file=dirname(__DIR__).'/lead-config.php';
if (!is_file($file)) reply('disabled');
$cfg=require $file;
$token=$cfg['contact_token']??'';
if (!$token || empty($cfg['contact_name']) || empty($cfg['contact_phone'])) reply('disabled');
$raw=$_POST['initData']??'';
if (!is_string($raw) || strlen($raw)>16384) reply('invalid');
parse_str($raw,$fields);
$hash=$fields['hash']??null;
unset($fields['hash']);
if (!is_string($hash) || !isset($fields['auth_date'],$fields['user'])) reply('invalid');
ksort($fields,SORT_STRING);
$lines=[];
foreach ($fields as $key=>$value) {
    if (!is_string($value) || strpbrk($value,"\r\n")!==false) reply('invalid');
    $lines[]=$key.'='.$value;
}
$key=hash_hmac('sha256',$token,'WebAppData',true);
if (!hash_equals(hash_hmac('sha256',implode("\n",$lines),$key),$hash)
    || abs(time()-(int)$fields['auth_date'])>900) reply('invalid');
$id=json_decode($fields['user'],true)['id']??null;
if (!is_int($id) || $id<=0) reply('invalid');
$dir=$cfg['storage']??dirname(__DIR__).'/leads';
if (!is_dir($dir) && !@mkdir($dir,0700,true)) reply('storage');
if (str_starts_with(realpath($dir).'/',realpath(__DIR__).'/')) reply('storage');
$lock=fopen($dir.'/contact-'.hash('sha256',(string)$id),'c+');
if (!$lock || !flock($lock,LOCK_EX|LOCK_NB)) reply('busy');
if (time()-(int)stream_get_contents($lock)<30) reply('busy');
$ctx=stream_context_create(['http'=>['method'=>'POST','timeout'=>6,'ignore_errors'=>true,'follow_location'=>0,
    'header'=>'Content-Type: application/json',
    'content'=>json_encode(['chat_id'=>$id,'first_name'=>$cfg['contact_name'],'phone_number'=>$cfg['contact_phone']])]]);
$result=json_decode((string)@file_get_contents('https://api.telegram.org/bot'.$token.'/sendContact',false,$ctx),true);
if (empty($result['ok'])) reply(($result['error_code']??0)===403?'forbidden':'delivery');
rewind($lock);
fwrite($lock,(string)time());
reply('');
