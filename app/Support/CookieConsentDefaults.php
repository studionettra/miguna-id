<?php

namespace App\Support;

use App\Models\SiteSetting;
use Illuminate\Support\Facades\Schema;

class CookieConsentDefaults
{
    /**
     * Mapping between public prop keys and persisted SiteSetting keys.
     *
     * @var array<string, string>
     */
    public const SETTING_KEYS = [
        'title' => 'cookie_banner_title',
        'description' => 'cookie_banner_description',
        'accept_label' => 'cookie_banner_accept_label',
        'decline_label' => 'cookie_banner_decline_label',
        'footer_button_label' => 'cookie_footer_button_label',
    ];

    /**
     * Return default Indonesian copy for the cookie consent banner and footer trigger.
     *
     * @return array{title: string, description: string, accept_label: string, decline_label: string, footer_button_label: string}
     */
    public static function defaults(): array
    {
        return [
            'title' => 'Pemberitahuan Cookie',
            'description' => 'Kami menggunakan cookie esensial untuk fungsi keranjang belanja, keamanan, dan sesi akun. Cookie analitik (Google Tag Manager) serta cookie pemasaran pihak ketiga (termasuk _fbp/_fbc dari Meta Pixel) hanya diaktifkan apabila Anda menyetujuinya.',
            'accept_label' => 'Terima Semua',
            'decline_label' => 'Tolak',
            'footer_button_label' => 'Pengaturan Cookie',
        ];
    }

    /**
     * Return raw saved values from site_settings (empty string when using defaults).
     *
     * @return array{cookie_banner_title: string, cookie_banner_description: string, cookie_banner_accept_label: string, cookie_banner_decline_label: string, cookie_footer_button_label: string}
     */
    public static function getRaw(): array
    {
        $hasTable = Schema::hasTable('site_settings');

        $raw = [];
        foreach (self::SETTING_KEYS as $settingKey) {
            $raw[$settingKey] = $hasTable
                ? trim((string) (SiteSetting::get($settingKey, '') ?: ''))
                : '';
        }

        /** @var array{cookie_banner_title: string, cookie_banner_description: string, cookie_banner_accept_label: string, cookie_banner_decline_label: string, cookie_footer_button_label: string} $raw */
        return $raw;
    }

    /**
     * Resolve effective cookie consent copy with fallback to defaults.
     *
     * @return array{title: string, description: string, accept_label: string, decline_label: string, footer_button_label: string}
     */
    public static function resolve(): array
    {
        $defaults = self::defaults();

        if (! Schema::hasTable('site_settings')) {
            return $defaults;
        }

        $resolved = [];
        foreach (self::SETTING_KEYS as $field => $settingKey) {
            $value = trim((string) (SiteSetting::get($settingKey, '') ?: ''));
            $resolved[$field] = $value !== '' ? $value : $defaults[$field];
        }

        /** @var array{title: string, description: string, accept_label: string, decline_label: string, footer_button_label: string} $resolved */
        return $resolved;
    }
}
