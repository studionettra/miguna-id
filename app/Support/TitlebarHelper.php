<?php

namespace App\Support;

use App\Models\SiteSetting;
use Illuminate\Support\Facades\Schema;

class TitlebarHelper
{
    /**
     * Supported separator characters between page title and brand name.
     *
     * @var array<int, string>
     */
    public const ALLOWED_SEPARATORS = ['|', '-', '—', '•'];

    public const DEFAULT_SEPARATOR = '|';

    /**
     * Return the configured raw titlebar brand (empty string when inheriting site_name).
     */
    public static function getRawBrand(): string
    {
        if (! Schema::hasTable('site_settings')) {
            return '';
        }

        return trim((string) (SiteSetting::get('titlebar_brand', '') ?: ''));
    }

    /**
     * Resolve the effective brand name displayed in browser titlebars.
     */
    public static function getBrand(): string
    {
        $customBrand = self::getRawBrand();
        if ($customBrand !== '') {
            return $customBrand;
        }

        if (Schema::hasTable('site_settings')) {
            $siteName = trim((string) (SiteSetting::get('site_name', '') ?: ''));
            if ($siteName !== '') {
                return $siteName;
            }
        }

        $appName = trim((string) config('app.name', 'Miguna'));

        return $appName !== '' ? $appName : 'Miguna';
    }

    /**
     * Resolve the configured titlebar separator character.
     */
    public static function getSeparator(): string
    {
        if (! Schema::hasTable('site_settings')) {
            return self::DEFAULT_SEPARATOR;
        }

        $separator = trim((string) (SiteSetting::get('titlebar_separator', self::DEFAULT_SEPARATOR) ?: self::DEFAULT_SEPARATOR));

        return in_array($separator, self::ALLOWED_SEPARATORS, true)
            ? $separator
            : self::DEFAULT_SEPARATOR;
    }

    /**
     * Format a page title with the configured brand and separator without duplicating suffixes.
     */
    public static function format(?string $pageTitle): string
    {
        $brand = self::getBrand();
        $separator = self::getSeparator();
        $cleanTitle = trim((string) $pageTitle);

        if ($cleanTitle === '' || $cleanTitle === $brand) {
            return $brand;
        }

        foreach (self::ALLOWED_SEPARATORS as $candidateSeparator) {
            if (str_ends_with($cleanTitle, " {$candidateSeparator} {$brand}")) {
                return $cleanTitle;
            }
        }

        return "{$cleanTitle} {$separator} {$brand}";
    }
}
