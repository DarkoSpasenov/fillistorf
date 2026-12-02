<?php
/**
 * Configuration des formulaires Fillistorf — EXEMPLE SANS IDENTIFIANTS RÉELS.
 *
 * Copier ce fichier en dehors du dossier public, par exemple :
 *   /home/clients/<id>/fillistorf-config/config.php      (dossier personnel de l'hébergement, hors de sites/)
 * ou définir la variable d'environnement FILLISTORF_CONFIG avec son chemin absolu.
 * Ne jamais placer ce fichier dans le répertoire publié. Permissions conseillées : 0600.
 */
return [
    // false = mode démonstration : les formulaires répondent « envoi désactivé », rien n'est envoyé.
    'enabled' => false,

    // Secret aléatoire (32+ caractères) utilisé pour anonymiser les IP de la limitation de débit.
    'secret' => 'REMPLACER-PAR-UNE-CHAINE-ALEATOIRE-LONGUE',

    // Origines autorisées à poster (contrôle CSRF par Origin/Referer). L'hôte courant est toujours accepté.
    'allowed_origins' => ['https://www.fillistorf.ch', 'https://fillistorf.ch'],

    // Dossier de stockage HORS du répertoire public (journaux, limitation de débit, candidatures).
    'storage_dir' => '/home/clients/REMPLACER/fillistorf-data',

    'rate_limit' => ['max' => 5, 'window' => 900], // 5 envois par 15 minutes et par IP

    // SMTP authentifié Infomaniak (adresse e-mail créée dans le Service Mail).
    'smtp' => [
        'host'     => 'mail.infomaniak.com',
        'port'     => 465,        // 465 = SSL/TLS implicite ; 587 = STARTTLS ('secure' => 'tls')
        'secure'   => 'ssl',
        'username' => 'site@fillistorf.ch',
        'password' => 'REMPLACER',
    ],
    'from_email' => 'site@fillistorf.ch',
    'from_name'  => 'Site Fillistorf',
    'send_confirmation' => true,   // copie de confirmation au visiteur
    'attach_cv' => false,          // true = joindre le PDF au courriel RH (sinon seulement stocké)

    // Destinataires : déterminés uniquement ici, jamais par le navigateur.
    'recipients' => [
        'default' => 'tentlingen@fillistorf.ch',
        'careers' => 'tentlingen@fillistorf.ch',
        'stores'  => [
            'tentlingen' => 'tentlingen@fillistorf.ch',
            'fribourg'   => 'fribourg@fillistorf.ch',
            'bulle'      => 'bulle@fillistorf.ch',
            'payerne'    => 'payerne@fillistorf.ch',
            'lausanne'   => 'vercol@fillistorf.ch',
        ],
        'people' => [
            // à valider : adresses publiées sur fillistorf.ch
            'pierre-leuba'  => 'pierre.leuba@fillistorf.ch',
            'michel-mayeux' => 'michel.mayeux@fillistorf.ch',
        ],
    ],
];
