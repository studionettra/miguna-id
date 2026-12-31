<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Resend, Postmark, AWS, and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'key' => env('POSTMARK_API_KEY'),
    ],

    'resend' => [
        'key' => env('RESEND_API_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    'doku' => [
        'client_id' => env('DOKU_CLIENT_ID'),
        'secret_key' => env('DOKU_SECRET_KEY'),
        'is_production' => (bool) env('DOKU_IS_PRODUCTION', false),
        'payment_due_date' => (int) env('DOKU_PAYMENT_DUE_DATE', 60),
        'reminder_before_minutes' => (int) env('DOKU_REMINDER_BEFORE_MINUTES', 15),
        'webhook_tolerance_seconds' => (int) env('DOKU_WEBHOOK_TOLERANCE_SECONDS', 300),
        'payment_method_types' => array_values(array_filter(array_map(
            static fn (string $type): string => trim($type),
            explode(',', (string) env('DOKU_PAYMENT_METHOD_TYPES', ''))
        ))),
    ],

    'security' => [
        'suspicious_ip_threshold' => (int) env('SUSPICIOUS_DOWNLOAD_IP_THRESHOLD', 10),
    ],

    'gtm' => [
        'id' => env('GTM_ID'),
    ],

    'ga4' => [
        'measurement_id' => env('GA4_MEASUREMENT_ID'),
        'api_secret' => env('GA4_API_SECRET'),
        'property_id' => env('GA4_PROPERTY_ID'),
    ],

    'gsc' => [
        'site_url' => env('GSC_SITE_URL'),
    ],

    'google' => [
        'site_verification' => env('GOOGLE_SITE_VERIFICATION'),
        'client_id' => env('GOOGLE_CLIENT_ID'),
        'client_secret' => env('GOOGLE_CLIENT_SECRET'),
        'redirect' => env('GOOGLE_REDIRECT_URI', '/auth/google/callback'),
    ],

    'google_backup' => [
        'client_id' => env('GOOGLE_BACKUP_CLIENT_ID') ?: env('GOOGLE_CLIENT_ID'),
        'client_secret' => env('GOOGLE_BACKUP_CLIENT_SECRET') ?: env('GOOGLE_CLIENT_SECRET'),
        'refresh_token' => env('GOOGLE_BACKUP_REFRESH_TOKEN'),
        'folder_id' => env('GOOGLE_BACKUP_FOLDER_ID'),
        'folder_name' => env('GOOGLE_BACKUP_FOLDER_NAME', 'Miguna DB Backups'),
        'retention_days' => (int) env('BACKUP_RETENTION_DAYS', 14),
        'use_service_account' => (bool) env('GOOGLE_BACKUP_USE_SERVICE_ACCOUNT', false),
        'credentials_path' => env('GOOGLE_APPLICATION_CREDENTIALS', base_path('google-credentials.json')),
    ],

    'meta' => [
        'pixel_id' => env('META_PIXEL_ID'),
        'capi_access_token' => env('META_CAPI_ACCESS_TOKEN'),
        'test_event_code' => env('META_TEST_EVENT_CODE'),
        'graph_version' => env('META_GRAPH_VERSION', 'v21.0'),
    ],

    'turnstile' => [
        'site_key' => env('VITE_TURNSTILE_SITE_KEY'),
        'secret_key' => env('TURNSTILE_SECRET_KEY'),
    ],

    'whatsapp' => [
        'provider' => env('WHATSAPP_PROVIDER', 'fonnte'),
        'api_key' => env('WHATSAPP_API_KEY', ''),
        'enabled' => env('WHATSAPP_NOTIFICATION_ENABLED', false),
    ],

];
