<?php

$dotenv = __DIR__ . '/../../.env';
if (is_readable($dotenv)) {
    foreach (file($dotenv, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $line) {
        if (str_starts_with(ltrim($line), '#') || !str_contains($line, '=')) continue;
        [$name, $value] = explode('=', $line, 2);
        $name = trim($name);
        if ($name !== '') $_ENV[$name] ??= trim($value);
    }
}

function bl_env(string $name, mixed $default = null): mixed
{
    $value = getenv($name);
    return $value !== false ? $value : ($_ENV[$name] ?? $default);
}
