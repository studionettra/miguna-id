<?php

namespace App\Support;

use Symfony\Component\HtmlSanitizer\HtmlSanitizer as SymfonyHtmlSanitizer;
use Symfony\Component\HtmlSanitizer\HtmlSanitizerConfig;

class HtmlSanitizer
{
    private static ?SymfonyHtmlSanitizer $sanitizer = null;

    /**
     * Sanitize rich-text HTML from admin editors (e.g. Trix) before persistence.
     */
    public static function sanitize(?string $html): string
    {
        if ($html === null || trim($html) === '') {
            return '';
        }

        return self::instance()->sanitize($html);
    }

    private static function instance(): SymfonyHtmlSanitizer
    {
        if (self::$sanitizer !== null) {
            return self::$sanitizer;
        }

        $config = (new HtmlSanitizerConfig)
            ->allowSafeElements()
            ->allowLinkSchemes(['http', 'https', 'mailto', 'tel'])
            ->allowRelativeLinks()
            ->allowMediaSchemes(['http', 'https'])
            ->allowRelativeMedias()
            ->allowAttribute('target', 'a')
            ->forceAttribute('a', 'rel', 'noopener noreferrer')
            ->allowAttribute('data-trix-attachment', 'figure')
            ->allowAttribute('data-trix-content-type', 'figure')
            ->allowAttribute('data-trix-attributes', 'figure')
            ->withMaxInputLength(200_000);

        self::$sanitizer = new SymfonyHtmlSanitizer($config);

        return self::$sanitizer;
    }
}
