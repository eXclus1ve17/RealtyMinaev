<?php
// Заявка «Перезвоните мне».
// 1) Заявка записывается в файл на хостинге (первичная запись персональных
//    данных — на территории РФ, ч. 5 ст. 18 152-ФЗ).
// 2) Полные данные уходят брокеру в Telegram (через бота) и копией на почту.
// Токен бота и chat_id — только в lead-config.php вне папки сайта, его создаёт
// скрипт установки бота. Почта также задаётся в конфигурации.

declare(strict_types=1);
date_default_timezone_set('Europe/Moscow');
header('Content-Type: application/json; charset=utf-8');
header('X-Robots-Tag: noindex');

$isFetch = ($_SERVER['HTTP_X_REQUESTED_WITH'] ?? '') === 'fetch';

function done(bool $ok, string $error = ''): void {
    global $isFetch;
    if (!$isFetch) {                       // отправка без JavaScript — показываем простую страницу
        header('Content-Type: text/html; charset=utf-8');
        echo $ok
            ? '<meta charset="utf-8"><p style="font:18px sans-serif;padding:40px">Спасибо! Заявка принята. <a href="/">На главную</a></p>'
            : '<meta charset="utf-8"><p style="font:18px sans-serif;padding:40px">Не получилось отправить. Позвоните: <a href="tel:+79263977775">+7 (926) 397-77-75</a></p>';
        exit;
    }
    if (!$ok) http_response_code(400);
    echo json_encode(['ok' => $ok, 'error' => $error], JSON_UNESCAPED_UNICODE);
    exit;
}

$cfg = ['email'=>'','from'=>'','tg_token'=>'','tg_chat'=>'','tg_api'=>'','tg_relay_key'=>''];
foreach ([dirname(__DIR__) . '/lead-config.php'] as $f) {
    if (is_file($f)) { $cfg = array_merge($cfg, (array)require $f); break; }
}

header('Cache-Control: no-store');
$method = $_SERVER['REQUEST_METHOD'];
$issue = $method === 'GET' && isset($_GET['form_token']);
if (!$issue && $method !== 'POST') done(false, 'method');
if (($_SERVER['HTTP_SEC_FETCH_SITE'] ?? '') === 'cross-site') done(false, 'origin');

function confirmWithoutScript(string $token): void {
    header('Content-Type: text/html; charset=utf-8');
    header("Content-Security-Policy: default-src 'none'; form-action 'self'; frame-ancestors 'none'");
    echo '<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">';
    echo '<title>Подтверждение заявки</title><h1>Подтвердите отправку заявки</h1>';
    echo '<form method="post" action="/lead.php"><input type="hidden" name="form_token" value="' . $token . '">';
    foreach (['name','phone','topic','comment','consent','page','website','tg'] as $field) {
        $value = htmlspecialchars($_POST[$field] ?? '', ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        echo '<input type="hidden" name="' . $field . '" value="' . $value . '">';
    }
    echo '<button>Подтвердить отправку</button></form></html>';
    exit;
}

function replaceFile(string $path, string $text): bool {
    $tmp = $path . '.new';
    if (@file_put_contents($tmp, $text) !== strlen($text) || !@rename($tmp, $path)) {
        @unlink($tmp);
        return false;
    }
    return true;
}

function storeState(): void {
    global $state, $statePath;
    $json = json_encode($state);
    if ($json === false || !replaceFile($statePath, $json)) done(false, 'storage');
}

function rejectLead(string $reason): void {
    global $state;
    // Только суммарное число отказов за день, без телефонов и сообщений.
    $state['counts'][$reason] = ($state['counts'][$reason] ?? 0) + 1;
    storeState();
    done(false, $reason);
}

umask(0077);
$dir = $cfg['storage'] ?? dirname(__DIR__) . '/leads';
if (!is_dir($dir) && !@mkdir($dir, 0700, true) && !is_dir($dir)) done(false, 'storage');
$root = realpath($_SERVER['DOCUMENT_ROOT'] ?? __DIR__);
$private = realpath($dir);
if (!$private || !$root || str_starts_with($private . '/', $root . '/')) done(false, 'storage');
$lock = @fopen($dir . '/form.lock', 'c');
if (!$lock || !flock($lock, LOCK_EX)) done(false, 'storage');
$statePath = $dir . '/form-state.json';
$state = is_file($statePath) ? json_decode((string)@file_get_contents($statePath), true) : [];
if (!is_array($state)) done(false, 'storage');
$now = time();
if (($state['day'] ?? '') !== date('Y-m-d')) {
    $state['day'] = date('Y-m-d');
    $state['counts'] = [];
}
$state['salt'] ??= bin2hex(random_bytes(32));
$ip = hash_hmac('sha256', $_SERVER['REMOTE_ADDR'] ?? '', $state['salt']);
foreach (['tokens', 'recent', 'rates'] as $group) {
    foreach ($state[$group] ?? [] as $key => $entry) {
        if ($entry['until'] <= $now) unset($state[$group][$key]);
    }
}
$state['rates'][$ip] ??= ['until' => $now + 60, 'issued' => 0, 'posts' => 0, 'accepted' => 0];
$rate = &$state['rates'][$ip];
$manual = !$isFetch && $method === 'POST' && !isset($_POST['form_token']);
if ($method === 'POST') {
    if (++$rate['posts'] > 30) rejectLead('busy');
    if (($_SERVER['CONTENT_LENGTH'] ?? 0) > 32768) rejectLead('size');
    foreach ($_POST as $value) {
        if (!is_string($value)) rejectLead('fields');
    }
}
if ($issue || $manual) {
    if (($issue && !$isFetch) || ++$rate['issued'] > 40 || count($state['tokens'] ?? []) >= 3000) rejectLead('busy');
    $token = bin2hex(random_bytes(24));
    $state['tokens'][hash('sha256', $token)] = ['start' => $now, 'until' => $now + 900];
    storeState();
    if ($manual) confirmWithoutScript($token);
    echo json_encode(['token' => $token]);
    exit;
}
$key = hash('sha256', $_POST['form_token'] ?? '');
$ticket = $state['tokens'][$key] ?? null;
if (!$ticket) rejectLead('token');
unset($state['tokens'][$key]);
if (($_POST['website'] ?? '') !== '') rejectLead('spam');
$clean = fn(string $k, int $max) => mb_substr(trim(strip_tags((string)($_POST[$k] ?? ''))), 0, $max);
$name    = $clean('name', 60);
$phone = trim($_POST['phone'] ?? '');
$page    = $clean('page', 200);
$topic   = $clean('topic', 200);
$comment = $clean('comment', 1000);
$tgUser  = preg_replace('/[^A-Za-z0-9_]/', '', $clean('tg', 40));   // @username из мини-приложения Telegram
$fromApp = $page === 'tg-app';
$title   = $fromApp ? 'Заявка из Telegram (мини-приложение)' : 'Заявка с сайта';
$consent = ($_POST['consent'] ?? '') === '1';

$digits = preg_replace('/\D/', '', $phone);
if (!preg_match('/^\+?[0-9 ()-]{10,32}$/D',$phone) || strlen($digits)<10 || strlen($digits)>15) rejectLead('phone');
if (!$consent) rejectLead('consent');
$when = date('d.m.Y H:i');
$where = ($topic !== '' ? $topic : '—') . ($fromApp ? '' : ' (' . $page . ')');
$fields = [$name, $digits, $where, $comment, strtolower($tgUser)];
$fingerprint = hash_hmac('sha256', serialize($fields), $state['salt']);
if (isset($state['recent'][$fingerprint])) {
    storeState();
    if (!$isFetch) done(true);
    echo json_encode(['ok' => true, 'duplicate' => true]);
    exit;
}
if ($rate['accepted'] >= 5) rejectLead('busy');

$textToCheck = implode(' ', [$name, $topic, $comment, $page]);
$links = preg_match_all('~(?:https?://|www\.|t\.me/)~i', $textToCheck);
$score = ($now - $ticket['start'] < 2 ? 1 : 0) + ($rate['accepted'] >= 2 ? 1 : 0);
if ($links >= 2) $score += 2;
if (preg_match('~(?:https?://|www\.)~i', $name)) $score += 2;
if (preg_match('~(?:казино|быстрый заработок|раскрутка сайта|crypto giveaway)~iu', $textToCheck)) $score += 2;
if ($links >= 5 && $score >= 4) rejectLead('spam');
// Повтор с тем же содержимым после короткой паузы, без задач для клиента.
if ($score >= 2) {
    if (!isset($ticket['confirm'])) {
        $state['tokens'][$key] = ['start' => $now, 'until' => $now + 60, 'confirm' => $fingerprint];
        storeState();
        if (!$isFetch) confirmWithoutScript($_POST['form_token']);
        done(false, 'wait');
    }
    if ($ticket['confirm'] !== $fingerprint || $now - $ticket['start'] < 2) rejectLead('spam');
}

// Сначала сохраняем расход токена. Общая блокировка защищает очистку и запись CSV.
storeState();
$log = $dir . '/leads.csv';
$lines = is_file($log) ? @file($log, FILE_IGNORE_NEW_LINES) : [];
if ($lines === false) done(false, 'storage');
$cutoff = new DateTime('-1 year');
$keep = [];
foreach ($lines as $line) {
    $date = DateTime::createFromFormat('d.m.Y H:i', trim(explode(';', $line, 2)[0], '"'));
    if (!$date || $date > $cutoff) $keep[] = $line;
}
$row = [$when, $name, $phone, $where, 'согласие: да', $comment, $tgUser !== '' ? '@' . $tgUser : ''];
$keep[] = implode(';', array_map(function ($value) {
    $value = preg_replace('/[\r\n]+/', ' / ', $value);
    return '"' . str_replace('"', '""', $value) . '"';
}, $row));
if (!replaceFile($log, implode("\n", $keep) . "\n")) done(false, 'storage');
$rate['accepted']++;
$state['recent'][$fingerprint] = ['until' => $now + 90];
if (!replaceFile($statePath, json_encode($state))) error_log('Lead guard: failed to update duplicate cache');
fclose($lock);

// 2. сообщение брокеру в Telegram
$tg = false;
if ($cfg['tg_token'] !== '' && $cfg['tg_chat'] !== '') {
    $h = fn(string $v) => htmlspecialchars($v, ENT_NOQUOTES, 'UTF-8');
    $text = "<b>" . $title . "</b>\n\nИмя: " . $h($name !== '' ? $name : '—') . "\nТелефон: " . $h($phone)
          . ($tgUser !== '' ? "\nTelegram: @" . $tgUser : '')
          . ($fromApp ? "\nЗадача: " : "\nСтраница: ") . $h($where)
          . ($comment !== '' ? "\nКомментарий: " . $h($comment) : '')
          . "\nВремя: " . $when . " (МСК)\nСогласие на обработку ПД: да";
    $ctx = stream_context_create(['http' => [
        'method' => 'POST', 'timeout' => 8, 'ignore_errors' => true, 'user_agent' => 'RealtyMinaevSite/1.0',
        'header' => "Content-Type: application/json\r\n" . ($cfg['tg_relay_key'] !== '' ? 'X-Relay-Key: ' . $cfg['tg_relay_key'] . "\r\n" : ''),
        'content' => json_encode(['chat_id' => $cfg['tg_chat'], 'text' => $text, 'parse_mode' => 'HTML'], JSON_UNESCAPED_UNICODE),
    ]]);
    // tg_api — посредник Cloudflare (из России api.telegram.org доступен нестабильно)
    $api = rtrim($cfg['tg_api'] !== '' ? $cfg['tg_api'] : 'https://api.telegram.org', '/');
    $resp = @file_get_contents($api . '/bot' . $cfg['tg_token'] . '/sendMessage', false, $ctx);
    $tg = is_string($resp) && (json_decode($resp,true)['ok'] ?? false) === true;
    if (!$tg) error_log('Lead stored; Telegram notification was not confirmed');
}
// 3. письмо брокеру
$body = $title . " (realtyminaev.ru)\n\nИмя: " . ($name !== '' ? $name : '—') . "\nТелефон: " . $phone
      . ($tgUser !== '' ? "\nTelegram: @" . $tgUser : '')
      . ($fromApp ? "\nЗадача: " : "\nСтраница: ") . $where
      . ($comment !== '' ? "\nКомментарий: " . $comment : '')
      . "\nВремя: " . $when . "\nСогласие на обработку ПД: да";
$subject = '=?UTF-8?B?' . base64_encode($title . ': ' . ($topic !== '' ? $topic : 'перезвонить')) . '?=';
$headers = "Content-Type: text/plain; charset=utf-8\r\nFrom: " . $cfg['from'];
if ($cfg['email'] && $cfg['from']) @mail($cfg['email'], $subject, $body, $headers);

done(true);
