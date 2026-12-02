<?php
/** Candidature spontanée : PDF ≤ 5 Mo, stocké hors du répertoire public. Voir lib/bootstrap.php. */
declare(strict_types=1);
require __DIR__ . '/lib/bootstrap.php';

const FORM = 'apply';
const MAX_BYTES = 5 * 1024 * 1024;
ff_guard(FORM);
$cfg = ff_config();

$in = [
    'position'  => ff_clean('position', 120),
    'firstname' => ff_clean('firstname', 80),
    'lastname'  => ff_clean('lastname', 80),
    'email'     => ff_clean('email', 160),
    'phone'     => ff_clean('phone', 40),
    'message'   => ff_clean('message', 5000, true),
];
$errors = [];
foreach (['position', 'firstname', 'lastname'] as $k) if ($in[$k] === '') $errors[$k] = 'errRequired';
if (!ff_valid_email($in['email'])) $errors['email'] = $in['email'] === '' ? 'errRequired' : 'errEmail';
if (($_POST['consent'] ?? '') !== '1') $errors['consent'] = 'errConsent';

// Fichier : présence, taille, type réel (signature %PDF et finfo), pas de confiance dans le nom ni le type déclaré.
$f = $_FILES['cv'] ?? null;
$okFile = $f && is_array($f) && ($f['error'] ?? 1) === UPLOAD_ERR_OK && is_uploaded_file($f['tmp_name'])
    && $f['size'] > 0 && $f['size'] <= MAX_BYTES;
if ($okFile) {
    $head = (string) file_get_contents($f['tmp_name'], false, null, 0, 5);
    $mime = function_exists('finfo_open') ? (string) finfo_file(finfo_open(FILEINFO_MIME_TYPE), $f['tmp_name']) : 'application/pdf';
    $okFile = $head === '%PDF-' && $mime === 'application/pdf';
}
if (!$okFile) $errors['cv'] = 'errFile';
if ($errors) { ff_log(FORM, 'invalid', ['fields' => array_keys($errors)]); ff_respond(FORM, 'invalid', 422, $errors); }

if (empty($cfg['enabled'])) { ff_log(FORM, 'disabled'); ff_respond(FORM, 'disabled', 200); }

ff_rate_limit(FORM);

$dir = ff_storage('applications');
if (!$dir) { ff_log(FORM, 'storage_unavailable'); ff_respond(FORM, 'error', 500); }
// Nom de fichier généré côté serveur (aucune donnée du client), permissions restreintes.
$name = gmdate('Ymd-His') . '-' . bin2hex(random_bytes(6)) . '.pdf';
$path = $dir . '/' . $name;
if (!move_uploaded_file($f['tmp_name'], $path)) { ff_log(FORM, 'move_failed'); ff_respond(FORM, 'error', 500); }
@chmod($path, 0640);

$to = $cfg['recipients']['careers'] ?? ($cfg['recipients']['default'] ?? '');
$body = "Nouvelle candidature spontanée (site Fillistorf)\n" . str_repeat('-', 48) . "\n"
    . 'Poste / domaine : ' . $in['position'] . "\n"
    . 'Nom             : ' . $in['firstname'] . ' ' . $in['lastname'] . "\n"
    . 'E-mail          : ' . $in['email'] . "\n"
    . 'Téléphone       : ' . ($in['phone'] ?: '—') . "\n"
    . 'Langue          : ' . ff_lang() . "\n\n"
    . "Message :\n" . ($in['message'] ?: '—') . "\n\n"
    . 'Dossier enregistré hors de l\'espace public : ' . $name . "\n";
try {
    ff_mail($to, '[Site] Candidature — ' . $in['position'], $body, $in['email'], !empty($cfg['attach_cv']) ? [$path, 'candidature.pdf'] : null);
} catch (Throwable $e) {
    ff_log(FORM, 'send_failed', ['err' => substr($e->getMessage(), 0, 40)]);
    ff_respond(FORM, 'error', 502);
}
ff_log(FORM, 'sent', ['file' => $name]);
ff_respond(FORM, 'sent', 200);
