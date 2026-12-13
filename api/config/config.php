<?php
/**
 * Configuración general de la API
 */

require_once __DIR__ . '/env.php';

$localOrigins = ['http://localhost:5173', 'http://localhost:3000', 'http://localhost:81', 'http://127.0.0.1:5173'];
$productionOrigins = array_filter(array_map(
    static fn(string $origin): string => rtrim(trim($origin), '/'),
    explode(',', (string)bl_env('CORS_ALLOWED_ORIGINS', ''))
));

return [
    'app' => [
        'name' => 'BL Tracker API',
        'version' => '1.0.0',
        'debug' => filter_var(bl_env('APP_DEBUG', true), FILTER_VALIDATE_BOOLEAN),
        'url' => bl_env('APP_URL', 'http://localhost/BL/api'),
    ],
    'jwt' => [
        'secret' => bl_env('JWT_SECRET', 'bl-tracker-secret-key-change-in-production'),
        'algorithm' => 'HS256',
        'expiration' => (int)bl_env('JWT_EXPIRATION', 604800),
    ],
    'anilist' => [
        'url' => 'https://graphql.anilist.co',
        'timeout' => 10,
    ],
    'mangadex' => [
        'url' => 'https://api.mangadex.org',
        'timeout' => 10,
    ],
    'cors' => [
        'allowed_origins' => array_values(array_unique(array_merge($localOrigins, $productionOrigins))),
        'allowed_methods' => ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
        'allowed_headers' => ['Content-Type', 'Authorization', 'X-Requested-With'],
    ],
];
