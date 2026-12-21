<?php

return [
    /*
    |--------------------------------------------------------------------------
    | Trusted Proxies
    |--------------------------------------------------------------------------
    |
    | Comma-separated list of trusted reverse-proxy IP addresses or CIDRs
    | (e.g. "127.0.0.1,10.0.0.0/8"). Leave null when no reverse proxy sits in
    | front of the application so untrusted X-Forwarded-* headers are ignored.
    |
    */
    'proxies' => env('TRUSTED_PROXIES'),

    /*
    |--------------------------------------------------------------------------
    | Additional Trusted Host Patterns
    |--------------------------------------------------------------------------
    |
    | Optional comma-separated host patterns (regex) allowed in addition to the
    | canonical host derived from APP_URL.
    |
    */
    'hosts' => env('TRUSTED_HOSTS'),
];
