<?php
/**
 * Fillistorf — socle commun des formulaires (PHP 8.1+, sans dépendance, sans base de données).
 *
 * - Configuration chargée HORS du répertoire public (voir config/config.sample.php et DEPLOY-INFOMANIAK.md).
 * - Sans configuration valide ou avec 'enabled' => false : mode démonstration, aucun envoi, réponse explicite.
 * - Protection : méthode POST, contrôle Origin/Referer (CSRF), pot de miel, délai minimal, limitation de débit,
 *   validation et nettoyage stricts, en-têtes de messagerie protégés contre l'injection.
 * - Journalisation sans donnée personnelle (ni nom, ni e-mail, ni IP en clair).
 */
declare(strict_types=1);

if (PHP_SAPI !== 'cli' && basename($_SERVER['SCRIPT_FILENAME'] ?? '') === 'bootstrap.php') { http_response_code(404); exit; }

const FF_VERSION = '1.0.0';

function ff_config(): array {
    static $cfg = null;
    if ($cfg !== null) return $cfg;
    $candidates = array_filter([
        getenv('FILLISTORF_CONFIG') ?: null,
        dirname(__DIR__, 3) . '/fillistorf-config/config.php',   // à côté du dossier public (recommandé)
        dirname(__DIR__, 4) . '/fillistorf-config/config.php',
    ]);
    foreach ($candidates as $file) {
        if (is_file($file) && is_readable($file)) { $c = require $file; if (is_array($c)) { $cfg = $c; return $cfg; } }
    }
    $cfg = ['enabled' => false];
    return $cfg;
}

function ff_lang(): string { return (($_POST['lang'] ?? '') === 'de') ? 'de' : 'fr'; }

function ff_wants_json(): bool { return str_contains($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json'); }

function ff_storage(string $sub = ''): ?string {
    $base = ff_config()['storage_dir'] ?? null;
    if (!$base) return null;
    $dir = rtrim($base, '/') . ($sub ? '/' . $sub : '');
    if (!is_dir($dir) && !@mkdir($dir, 0750, true)) return null;
    return $dir;
}

function ff_log(string $form, string $status, array $extra = []): void {
    $dir = ff_storage('logs'); if (!$dir) return;
    $line = sprintf("%s\t%s\t%s\t%s\n", gmdate('c'), $form, $status, json_encode($extra, JSON_UNESCAPED_SLASHES));
    @file_put_contents($dir . '/forms-' . gmdate('Y-m') . '.log', $line, FILE_APPEND | LOCK_EX);
}

/** Réponse finale : JSON pour fetch(), page HTML minimale sinon (fonctionne sans JavaScript). */
function ff_respond(string $form, string $status, int $code = 200, array $fields = []): never {
    http_response_code($code);
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    if (ff_wants_json()) {
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['status' => $status, 'fields' => (object) $fields]);
        exit;
    }
    $de = ff_lang() === 'de';
    $msg = [
        'sent'     => $de ? ($form === 'apply' ? 'Vielen Dank, Ihre Bewerbung wurde übermittelt.' : 'Vielen Dank, Ihre Anfrage wurde übermittelt.') : ($form === 'apply' ? 'Merci, votre candidature a bien été transmise.' : 'Merci, votre demande a bien été transmise.'),
        'disabled' => $de ? 'Demoversion: Der Formularversand ist deaktiviert. Es wurde keine Nachricht übermittelt.' : 'Version de démonstration : l\'envoi des formulaires est désactivé. Aucun message n\'a été transmis.',
        'invalid'  => $de ? 'Einige Felder sind unvollständig oder ungültig. Bitte gehen Sie zurück und korrigieren Sie sie.' : 'Certains champs sont incomplets ou invalides. Revenez en arrière pour les corriger.',
        'rate'     => $de ? 'Zu viele Anfragen in kurzer Zeit. Bitte versuchen Sie es später erneut.' : 'Trop de demandes en peu de temps. Merci de réessayer plus tard.',
        'error'    => $de ? 'Die Anfrage konnte nicht gesendet werden. Bitte kontaktieren Sie eine Filiale telefonisch.' : 'La demande n\'a pas pu être envoyée. Contactez directement un magasin par téléphone.',
    ][$status] ?? '';
    $back = $de ? ($form === 'apply' ? '/de/karriere/' : '/de/kontakt/') : ($form === 'apply' ? '/recrutement/' : '/contact/');
    header('Content-Type: text/html; charset=utf-8');
    $h = fn($s) => htmlspecialchars($s, ENT_QUOTES, 'UTF-8');
    echo '<!doctype html><html lang="' . ($de ? 'de' : 'fr') . '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Fillistorf</title>'
       . '<link rel="stylesheet" href="/api/result.css"></head><body><main><p class="brand">Fillistorf</p><h1>' . $h($msg) . '</h1>'
       . '<p><a href="' . $h($back) . '">' . ($de ? 'Zurück' : 'Retour') . '</a></p></main></body></html>';
    exit;
}

/** Méthode, origine, pot de miel, délai. */
function ff_guard(string $form): void {
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') { header('Allow: POST'); ff_respond($form, 'error', 405); }
    $cfg = ff_config();
    $allowed = array_map(fn($o) => strtolower(rtrim($o, '/')), $cfg['allowed_origins'] ?? []);
    $host = strtolower($_SERVER['HTTP_HOST'] ?? '');
    $self = [($_SERVER['HTTPS'] ?? '') && $_SERVER['HTTPS'] !== 'off' ? "https://$host" : "http://$host", "https://$host"];
    $allowed = array_unique(array_merge($allowed, $self));
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    if ($origin === '' && !empty($_SERVER['HTTP_REFERER'])) {
        $p = parse_url($_SERVER['HTTP_REFERER']);
        $origin = isset($p['scheme'], $p['host']) ? $p['scheme'] . '://' . $p['host'] . (isset($p['port']) ? ':' . $p['port'] : '') : '';
    }
    if ($origin === '' || !in_array(strtolower(rtrim($origin, '/')), $allowed, true)) { ff_log($form, 'origin_rejected'); ff_respond($form, 'error', 403); }
    // pot de miel : un robot remplit le champ caché → réponse neutre, rien n'est envoyé ni signalé comme succès
    if (trim((string) ($_POST['website'] ?? '')) !== '') { ff_log($form, 'honeypot'); ff_respond($form, 'invalid', 400); }
    // délai minimal entre l'affichage et l'envoi (si JavaScript a fourni l'horodatage)
    $ts = (int) ($_POST['ts'] ?? 0);
    if ($ts > 0 && (int) (microtime(true) * 1000) - $ts < 2500) { ff_log($form, 'too_fast'); ff_respond($form, 'invalid', 400); }
}

/** Limitation de débit par empreinte d'IP (HMAC, conservée au plus 1 h). */
function ff_rate_limit(string $form): void {
    $cfg = ff_config(); $dir = ff_storage('ratelimit'); if (!$dir) return;
    $max = (int) ($cfg['rate_limit']['max'] ?? 5); $win = (int) ($cfg['rate_limit']['window'] ?? 900);
    $key = hash_hmac('sha256', ($_SERVER['REMOTE_ADDR'] ?? '0') . '|' . $form, (string) ($cfg['secret'] ?? 'fillistorf'));
    $file = $dir . '/' . $key; $now = time();
    $fh = @fopen($file, 'c+'); if (!$fh) return;
    flock($fh, LOCK_EX);
    $hits = array_filter(array_map('intval', explode(',', (string) stream_get_contents($fh))), fn($t) => $t > $now - $win);
    if (count($hits) >= $max) { flock($fh, LOCK_UN); fclose($fh); ff_log($form, 'rate_limited'); ff_respond($form, 'rate', 429); }
    $hits[] = $now; ftruncate($fh, 0); rewind($fh); fwrite($fh, implode(',', $hits)); flock($fh, LOCK_UN); fclose($fh);
    // purge opportuniste des empreintes de plus d'une heure
    if (random_int(1, 20) === 1) foreach (glob($dir . '/*') ?: [] as $f) if (@filemtime($f) < $now - 3600) @unlink($f);
}

/** Nettoyage : texte sur une ligne (en-têtes) ou multiligne (corps). */
function ff_clean(string $key, int $max, bool $multiline = false): string {
    $v = (string) ($_POST[$key] ?? '');
    $v = str_replace("\0", '', $v);
    $v = $multiline ? preg_replace("/\r\n?/", "\n", $v) : preg_replace('/[\r\n\t]+/', ' ', $v);
    $v = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', (string) $v) ?? '';
    $v = trim($v);
    return mb_substr($v, 0, $max, 'UTF-8');
}

function ff_valid_email(string $e): bool { return (bool) filter_var($e, FILTER_VALIDATE_EMAIL) && !preg_match('/[\r\n]/', $e); }

/** Adresse de destination : uniquement depuis la configuration, jamais depuis la requête. */
function ff_recipient(?string $store, ?string $person): string {
    $cfg = ff_config(); $r = $cfg['recipients'] ?? [];
    if ($person && isset($r['people'][$person])) return $r['people'][$person];
    if ($store && isset($r['stores'][$store])) return $r['stores'][$store];
    return $r['default'] ?? '';
}

/* ------------------------------------------------------------------ SMTP */

final class FF_Smtp {
    private $s;
    public function __construct(private array $c) {}
    private function cmd(?string $line, array $ok): string {
        if ($line !== null) fwrite($this->s, $line . "\r\n");
        $resp = '';
        while (($l = fgets($this->s, 515)) !== false) { $resp .= $l; if (isset($l[3]) && $l[3] === ' ') break; }
        $code = (int) substr($resp, 0, 3);
        if (!in_array($code, $ok, true)) throw new RuntimeException('SMTP ' . $code);
        return $resp;
    }
    public function send(string $from, array $to, string $data): void {
        $secure = $this->c['secure'] ?? 'ssl'; $host = $this->c['host']; $port = (int) ($this->c['port'] ?? 465);
        $ctx = stream_context_create(['ssl' => ['verify_peer' => true, 'verify_peer_name' => true, 'peer_name' => $host]]);
        $this->s = @stream_socket_client(($secure === 'ssl' ? 'ssl://' : 'tcp://') . $host . ':' . $port, $en, $es, 15, STREAM_CLIENT_CONNECT, $ctx);
        if (!$this->s) throw new RuntimeException('SMTP connect');
        stream_set_timeout($this->s, 20);
        $this->cmd(null, [220]);
        $ehlo = 'EHLO ' . (preg_replace('/[^a-z0-9.-]/i', '', $_SERVER['SERVER_NAME'] ?? 'localhost') ?: 'localhost');
        $this->cmd($ehlo, [250]);
        if ($secure === 'tls') {
            $this->cmd('STARTTLS', [220]);
            if (!stream_socket_enable_crypto($this->s, true, STREAM_CRYPTO_METHOD_TLSv1_2_CLIENT | STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT)) throw new RuntimeException('STARTTLS');
            $this->cmd($ehlo, [250]);
        }
        // 'secure' => 'none' : réservé aux tests locaux (serveur SMTP de test), jamais en production.
        $this->cmd('AUTH LOGIN', [334]);
        $this->cmd(base64_encode($this->c['username']), [334]);
        $this->cmd(base64_encode($this->c['password']), [235]);
        $this->cmd('MAIL FROM:<' . $from . '>', [250]);
        foreach ($to as $t) $this->cmd('RCPT TO:<' . $t . '>', [250, 251]);
        $this->cmd('DATA', [354]);
        $data = preg_replace('/^\./m', '..', str_replace(["\r\n", "\r"], "\n", $data));
        fwrite($this->s, str_replace("\n", "\r\n", $data) . "\r\n");
        $this->cmd('.', [250]);
        $this->cmd('QUIT', [221]);
        fclose($this->s);
    }
}

function ff_hdr(string $s): string { return mb_encode_mimeheader(str_replace(["\r", "\n"], '', $s), 'UTF-8', 'B', "\r\n"); }

/**
 * Construit et envoie un message texte (pièce jointe facultative).
 * @param array{0:string,1:string}|null $attach [chemin, nom]
 */
function ff_mail(string $to, string $subject, string $body, ?string $replyTo = null, ?array $attach = null): void {
    $cfg = ff_config(); $smtp = $cfg['smtp'] ?? null;
    if (!$smtp || empty($smtp['host']) || !ff_valid_email($to)) throw new RuntimeException('mail config');
    $from = $cfg['from_email']; $fromName = $cfg['from_name'] ?? 'Fillistorf';
    $boundary = 'ff_' . bin2hex(random_bytes(12));
    $domain = substr(strrchr($from, '@') ?: '@localhost', 1);
    $h = [
        'Date: ' . date(DATE_RFC2822),
        'From: ' . ff_hdr($fromName) . ' <' . $from . '>',
        'To: <' . $to . '>',
        'Subject: ' . ff_hdr($subject),
        'Message-ID: <' . bin2hex(random_bytes(16)) . '@' . $domain . '>',
        'MIME-Version: 1.0',
        'X-Mailer: Fillistorf-Forms/' . FF_VERSION,
    ];
    if ($replyTo && ff_valid_email($replyTo)) $h[] = 'Reply-To: <' . $replyTo . '>';
    $text = chunk_split(base64_encode($body));
    if ($attach) {
        $h[] = 'Content-Type: multipart/mixed; boundary="' . $boundary . '"';
        $data = implode("\n", $h) . "\n\n--$boundary\nContent-Type: text/plain; charset=UTF-8\nContent-Transfer-Encoding: base64\n\n$text\n--$boundary\n"
              . 'Content-Type: application/pdf; name="' . $attach[1] . "\"\nContent-Transfer-Encoding: base64\nContent-Disposition: attachment; filename=\"" . $attach[1] . "\"\n\n"
              . chunk_split(base64_encode((string) file_get_contents($attach[0]))) . "\n--$boundary--";
    } else {
        $h[] = 'Content-Type: text/plain; charset=UTF-8'; $h[] = 'Content-Transfer-Encoding: base64';
        $data = implode("\n", $h) . "\n\n" . $text;
    }
    (new FF_Smtp($smtp))->send($from, [$to], $data);
}
