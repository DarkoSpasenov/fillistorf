<?php
/** Formulaire de contact Fillistorf. Voir lib/bootstrap.php. */
declare(strict_types=1);
require __DIR__ . '/lib/bootstrap.php';

const FORM = 'contact';
ff_guard(FORM);
$cfg = ff_config();

$types   = ['general', 'technique', 'produit', 'teinte', 'pro', 'magasin', 'colorlab'];
$domains = ['batiment', 'carrosserie', 'industrie', 'bois', 'beaux-arts', 'sport'];
$stores  = ['tentlingen', 'fribourg', 'bulle', 'payerne', 'lausanne'];

$in = [
    'type'      => ff_clean('type', 20),
    'domain'    => ff_clean('domain', 20),
    'store'     => ff_clean('store', 20),
    'person'    => ff_clean('person', 40),
    'product'   => ff_clean('product', 80),
    'firstname' => ff_clean('firstname', 80),
    'lastname'  => ff_clean('lastname', 80),
    'company'   => ff_clean('company', 120),
    'email'     => ff_clean('email', 160),
    'phone'     => ff_clean('phone', 40),
    'message'   => ff_clean('message', 5000, true),
    'selection' => ff_clean('selection', 3000, true),
];
$errors = [];
if (!in_array($in['type'], $types, true)) $errors['type'] = 'errRequired';
if ($in['domain'] !== '' && !in_array($in['domain'], $domains, true)) $in['domain'] = '';
if ($in['store'] !== '' && !in_array($in['store'], $stores, true)) $in['store'] = '';
if (!preg_match('/^[a-z0-9-]{0,40}$/', $in['person'])) $in['person'] = '';
if (!preg_match('/^[a-z0-9-]{0,80}$/', $in['product'])) $in['product'] = '';
foreach (['firstname', 'lastname', 'message'] as $k) if ($in[$k] === '') $errors[$k] = 'errRequired';
if (!ff_valid_email($in['email'])) $errors['email'] = $in['email'] === '' ? 'errRequired' : 'errEmail';
if (($_POST['consent'] ?? '') !== '1') $errors['consent'] = 'errConsent';
if ($in['phone'] !== '' && !preg_match('/^[0-9 +().\/-]{6,40}$/', $in['phone'])) $errors['phone'] = 'errRequired';
if ($errors) { ff_log(FORM, 'invalid', ['fields' => array_keys($errors)]); ff_respond(FORM, 'invalid', 422, $errors); }

// Mode démonstration : rien n'est envoyé, et on le dit.
if (empty($cfg['enabled'])) { ff_log(FORM, 'disabled'); ff_respond(FORM, 'disabled', 200); }

ff_rate_limit(FORM);

$to = ff_recipient($in['store'] ?: null, $in['person'] ?: null);
$labels = ['general' => 'Demande générale', 'technique' => 'Conseil technique', 'produit' => 'Demande de produit', 'teinte' => 'Recherche de teinte', 'pro' => 'Demande professionnelle', 'magasin' => 'Demande magasin', 'colorlab' => 'Sélection Color Lab'];
$body = "Nouvelle demande depuis le site Fillistorf\n"
    . str_repeat('-', 48) . "\n"
    . 'Type        : ' . $labels[$in['type']] . "\n"
    . 'Domaine     : ' . ($in['domain'] ?: '—') . "\n"
    . 'Magasin     : ' . ($in['store'] ?: '—') . "\n"
    . 'Interlocuteur : ' . ($in['person'] ?: '—') . "\n"
    . 'Produit     : ' . ($in['product'] ?: '—') . "\n"
    . 'Langue      : ' . ff_lang() . "\n\n"
    . 'Nom         : ' . $in['firstname'] . ' ' . $in['lastname'] . "\n"
    . 'Entreprise  : ' . ($in['company'] ?: '—') . "\n"
    . 'E-mail      : ' . $in['email'] . "\n"
    . 'Téléphone   : ' . ($in['phone'] ?: '—') . "\n\n"
    . "Message :\n" . $in['message'] . "\n\n"
    . "Sélection jointe :\n" . ($in['selection'] ?: '—') . "\n";

try {
    ff_mail($to, '[Site] ' . $labels[$in['type']] . ($in['store'] ? ' — ' . $in['store'] : ''), $body, $in['email']);
    if (!empty($cfg['send_confirmation'])) {
        $de = ff_lang() === 'de';
        $conf = $de
            ? "Guten Tag\n\nVielen Dank für Ihre Anfrage. Sie wurde an die zuständige Stelle weitergeleitet; wir melden uns so rasch wie möglich.\n\nFreundliche Grüsse\nFillistorf Farben AG\n\n(Automatische Nachricht – bitte nicht antworten.)"
            : "Bonjour,\n\nMerci pour votre demande. Elle a été transmise au service concerné ; nous vous répondrons dans les meilleurs délais.\n\nMeilleures salutations\nFillistorf Couleurs SA\n\n(Message automatique – merci de ne pas y répondre.)";
        try { ff_mail($in['email'], $de ? 'Ihre Anfrage bei Fillistorf' : 'Votre demande à Fillistorf', $conf); } catch (Throwable $e) { ff_log(FORM, 'confirmation_failed'); }
    }
} catch (Throwable $e) {
    ff_log(FORM, 'send_failed', ['err' => substr($e->getMessage(), 0, 40)]);
    ff_respond(FORM, 'error', 502);
}
ff_log(FORM, 'sent', ['type' => $in['type'], 'store' => $in['store'] ?: '-']);
ff_respond(FORM, 'sent', 200);
