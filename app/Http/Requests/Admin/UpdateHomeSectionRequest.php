<?php

namespace App\Http\Requests\Admin;

use App\Support\HomeContentDefaults;
use Closure;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class UpdateHomeSectionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        if ((string) $this->route('section') !== 'hero') {
            return;
        }

        $input = $this->all();

        if (array_key_exists('show_category_chips', $input)) {
            $input['show_category_chips'] = $this->normalizeBoolean($input['show_category_chips']);
        }

        if (array_key_exists('typing_enabled', $input)) {
            $input['typing_enabled'] = $this->normalizeBoolean($input['typing_enabled']);
        }

        if (isset($input['typing_phrases_by_mode']) && is_array($input['typing_phrases_by_mode'])) {
            $phrasesByMode = [];
            foreach ($input['typing_phrases_by_mode'] as $modeKey => $phrases) {
                if (is_array($phrases)) {
                    $phrasesByMode[$modeKey] = array_values(array_map(
                        static fn (mixed $item): string => trim((string) $item),
                        $phrases,
                    ));
                }
            }
            $input['typing_phrases_by_mode'] = $phrasesByMode;
        }

        if (array_key_exists('remove_mockup_image', $input)) {
            $input['remove_mockup_image'] = $this->normalizeBoolean($input['remove_mockup_image']);
        }

        if (isset($input['mockup']) && is_array($input['mockup'])) {
            $mockup = $input['mockup'];

            if (array_key_exists('enabled', $mockup)) {
                $mockup['enabled'] = $this->normalizeBoolean($mockup['enabled']);
            }

            if (isset($mockup['image']) && is_array($mockup['image'])) {
                $image = $mockup['image'];

                if (array_key_exists('show_browser_frame', $image)) {
                    $image['show_browser_frame'] = $this->normalizeBoolean($image['show_browser_frame']);
                }

                if (array_key_exists('use_product_link', $image)) {
                    $image['use_product_link'] = $this->normalizeBoolean($image['use_product_link']);
                }

                if (array_key_exists('product_id', $image)) {
                    $rawProductId = $image['product_id'];
                    $image['product_id'] = ($rawProductId === '' || $rawProductId === null)
                        ? null
                        : (is_numeric($rawProductId) ? (int) $rawProductId : $rawProductId);
                }

                $image['alt_text'] = isset($image['alt_text']) ? (string) $image['alt_text'] : '';
                $image['link_href'] = isset($image['link_href']) ? (string) $image['link_href'] : '';

                $mockup['image'] = $image;
            }

            if (isset($mockup['featured_products']) && is_array($mockup['featured_products'])) {
                $featuredProducts = $mockup['featured_products'];

                foreach (['card_title', 'card_subtitle', 'card_badge', 'cta_label', 'demo_label'] as $textField) {
                    if (array_key_exists($textField, $featuredProducts)) {
                        $featuredProducts[$textField] = trim((string) $featuredProducts[$textField]);
                    }
                }

                if (isset($featuredProducts['items']) && is_array($featuredProducts['items'])) {
                    $normalizedItems = [];
                    foreach ($featuredProducts['items'] as $item) {
                        if (! is_array($item)) {
                            continue;
                        }

                        $rawProductId = $item['product_id'] ?? null;
                        $normalizedProductId = ($rawProductId === '' || $rawProductId === null)
                            ? null
                            : (is_numeric($rawProductId) ? (int) $rawProductId : $rawProductId);

                        $normalizedItems[] = [
                            'product_id' => $normalizedProductId,
                            'tab_title' => trim((string) ($item['tab_title'] ?? '')),
                            'tab_subtitle' => trim((string) ($item['tab_subtitle'] ?? '')),
                        ];
                    }

                    $featuredProducts['items'] = $normalizedItems;
                } else {
                    $featuredProducts['items'] = [];
                }

                $mockup['featured_products'] = $featuredProducts;
            }

            $input['mockup'] = $mockup;
        }

        $this->replace($input);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $section = (string) $this->route('section');
        $safeHref = function (string $attribute, mixed $value, Closure $fail): void {
            if (! is_string($value)) {
                $fail('Tautan harus berupa teks.');

                return;
            }

            $trimmed = trim($value);
            if ($trimmed === '') {
                $fail('Tautan tidak boleh kosong.');

                return;
            }

            if (preg_match('/^\s*(javascript|data|vbscript):/i', $trimmed)) {
                $fail('Skema tautan tidak diizinkan.');

                return;
            }

            $isRelative = str_starts_with($trimmed, '/') && ! str_starts_with($trimmed, '//');
            $isHttp = preg_match('/^https?:\/\//i', $trimmed) === 1 && filter_var($trimmed, FILTER_VALIDATE_URL) !== false;

            if (! $isRelative && ! $isHttp) {
                $fail('Tautan harus diawali "/" (rute internal) atau URL http(s) yang valid.');
            }
        };

        $iconRule = ['required', 'string', Rule::in(HomeContentDefaults::ICON_WHITELIST)];
        $colorThemeRule = ['required', 'string', Rule::in(HomeContentDefaults::COLOR_THEME_WHITELIST)];

        $isMockupEnabled = $this->boolean('mockup.enabled');
        $mockupMode = (string) $this->input('mockup.mode', 'interactive');
        $imageSource = (string) $this->input('mockup.image.source_type', 'product');
        $showBrowserFrame = $this->boolean('mockup.image.show_browser_frame', true);
        $requireInteractive = $isMockupEnabled && $mockupMode === 'interactive';
        $requireBrowserBar = $isMockupEnabled && ($mockupMode === 'interactive' || ($mockupMode === 'image' && $showBrowserFrame));
        $requireProductSource = $isMockupEnabled && $mockupMode === 'image' && $imageSource === 'product';
        $requireFeaturedProducts = $isMockupEnabled && $mockupMode === 'featured_products';

        $optionalSafeHref = function (string $attribute, mixed $value, Closure $fail) use ($safeHref): void {
            if ($value === null || trim((string) $value) === '') {
                return;
            }

            $safeHref($attribute, $value, $fail);
        };

        return match ($section) {
            'seo' => [
                'meta_title' => ['required', 'string', 'max:160'],
                'meta_description' => ['required', 'string', 'max:320'],
                'page_title' => ['required', 'string', 'max:120'],
            ],
            'header_nav' => [
                'show_category_dropdown' => ['required', 'boolean'],
                'category_dropdown_label' => ['required', 'string', 'max:30'],
                'max_dropdown_categories' => ['required', 'integer', 'min:2', 'max:12'],
                'show_track_order_link' => ['required', 'boolean'],
                'show_mobile_drawer_categories' => ['required', 'boolean'],
                'show_mobile_bottom_bundle_tab' => ['required', 'boolean'],
            ],
            'hero' => [
                'badge_text' => ['required', 'string', 'max:80'],
                'title_prefix' => ['required', 'string', 'max:120'],
                'title_highlight' => ['required', 'string', 'max:120'],
                'typing_enabled' => ['required', 'boolean'],
                'typing_phrases_by_mode' => ['required', 'array'],
                'typing_phrases_by_mode.interactive' => ['required', 'array', 'min:1', 'max:5'],
                'typing_phrases_by_mode.interactive.*' => ['required', 'string', 'max:60'],
                'typing_phrases_by_mode.image' => ['required', 'array', 'min:1', 'max:5'],
                'typing_phrases_by_mode.image.*' => ['required', 'string', 'max:60'],
                'typing_phrases_by_mode.featured_products' => ['required', 'array', 'min:1', 'max:5'],
                'typing_phrases_by_mode.featured_products.*' => ['required', 'string', 'max:60'],
                'subtitle' => ['required', 'string', 'max:400'],
                'search_bar_visibility' => ['sometimes', 'string', Rule::in(HomeContentDefaults::HERO_SEARCH_VISIBILITY_MODES)],
                'search_placeholder' => ['required', 'string', 'max:80'],
                'show_category_chips' => ['required', 'boolean'],
                'chip_source' => ['sometimes', 'string', Rule::in(HomeContentDefaults::HERO_CHIP_SOURCES)],
                'max_category_chips' => ['required', 'integer', 'min:1', 'max:8'],
                'primary_cta.label' => ['required', 'string', 'max:50'],
                'primary_cta.href' => ['required', 'string', 'max:255', $safeHref],
                'secondary_cta.label' => ['required', 'string', 'max:50'],
                'secondary_cta.href' => ['required', 'string', 'max:255', $safeHref],
                'mockup.enabled' => ['required', 'boolean'],
                'mockup.mode' => ['required', 'string', Rule::in(HomeContentDefaults::MOCKUP_MODES)],
                'mockup.browser_url' => [Rule::requiredIf($requireBrowserBar), 'nullable', 'string', 'max:80'],
                'mockup.live_label' => [Rule::requiredIf($requireBrowserBar), 'nullable', 'string', 'max:20'],
                'mockup.eyebrow' => [Rule::requiredIf($requireInteractive), 'nullable', 'string', 'max:40'],
                'mockup.title' => [Rule::requiredIf($requireInteractive), 'nullable', 'string', 'max:80'],
                'mockup.status_badge' => [Rule::requiredIf($requireInteractive), 'nullable', 'string', 'max:30'],
                'mockup.stat_cards' => [Rule::requiredIf($requireInteractive), 'nullable', 'array', 'min:1', 'max:4'],
                'mockup.stat_cards.*.label' => ['required', 'string', 'max:40'],
                'mockup.stat_cards.*.value' => ['required', 'string', 'max:40'],
                'mockup.stat_cards.*.tone' => ['required', 'string', Rule::in(['neutral', 'rose', 'emerald'])],
                'mockup.terminal_title' => [Rule::requiredIf($requireInteractive), 'nullable', 'string', 'max:40'],
                'mockup.terminal_badge' => [Rule::requiredIf($requireInteractive), 'nullable', 'string', 'max:20'],
                'mockup.terminal_lines' => [Rule::requiredIf($requireInteractive), 'nullable', 'array', 'min:1', 'max:6'],
                'mockup.terminal_lines.*' => ['required', 'string', 'max:100'],
                'mockup.badge_top.icon' => $iconRule,
                'mockup.badge_top.text' => ['required', 'string', 'max:40'],
                'mockup.badge_bottom.icon' => $iconRule,
                'mockup.badge_bottom.text' => ['required', 'string', 'max:40'],
                'mockup.image.source_type' => ['required', 'string', Rule::in(HomeContentDefaults::MOCKUP_IMAGE_SOURCES)],
                'mockup.image.product_id' => $requireProductSource
                    ? [
                        'required',
                        'integer',
                        Rule::exists('products', 'id')->where(function ($query): void {
                            $query->where('is_active', true)
                                ->whereNotNull('cover_image')
                                ->where('cover_image', '!=', '');
                        }),
                    ]
                    : ['nullable', 'integer'],
                'mockup.image.uploaded_path' => ['nullable', 'string', 'max:255'],
                'mockup.image.alt_text' => ['nullable', 'string', 'max:160'],
                'mockup.image.show_browser_frame' => ['required', 'boolean'],
                'mockup.image.use_product_link' => ['required', 'boolean'],
                'mockup.image.link_href' => ['nullable', 'string', 'max:255', $optionalSafeHref],
                'mockup.featured_products' => ['nullable', 'array'],
                'mockup.featured_products.card_title' => [Rule::requiredIf($requireFeaturedProducts), 'nullable', 'string', 'max:50'],
                'mockup.featured_products.card_subtitle' => [Rule::requiredIf($requireFeaturedProducts), 'nullable', 'string', 'max:80'],
                'mockup.featured_products.card_badge' => [Rule::requiredIf($requireFeaturedProducts), 'nullable', 'string', 'max:30'],
                'mockup.featured_products.cta_label' => [Rule::requiredIf($requireFeaturedProducts), 'nullable', 'string', 'max:30'],
                'mockup.featured_products.demo_label' => [Rule::requiredIf($requireFeaturedProducts), 'nullable', 'string', 'max:30'],
                'mockup.featured_products.items' => $requireFeaturedProducts
                    ? ['required', 'array', 'min:1', 'max:3']
                    : ['nullable', 'array', 'max:3'],
                'mockup.featured_products.items.*.product_id' => $requireFeaturedProducts
                    ? [
                        'required',
                        'integer',
                        'distinct',
                        Rule::exists('products', 'id')->where(function ($query): void {
                            $query->where('is_active', true);
                        }),
                    ]
                    : ['nullable', 'integer'],
                'mockup.featured_products.items.*.tab_title' => ['nullable', 'string', 'max:50'],
                'mockup.featured_products.items.*.tab_subtitle' => ['nullable', 'string', 'max:80'],
                'mockup_image_file' => ['nullable', 'image', 'mimes:jpeg,jpg,png,webp', 'max:2048'],
                'remove_mockup_image' => ['nullable', 'boolean'],
            ],
            'trust_bar' => [
                'enabled' => ['required', 'boolean'],
                'items' => ['required', 'array', 'min:1', 'max:6'],
                'items.*.icon' => $iconRule,
                'items.*.color_theme' => $colorThemeRule,
                'items.*.title' => ['required', 'string', 'max:60'],
                'items.*.description' => ['required', 'string', 'max:160'],
            ],
            'categories_section' => [
                'enabled' => ['required', 'boolean'],
                'eyebrow' => ['nullable', 'string', 'max:50'],
                'title' => ['required', 'string', 'max:100'],
                'subtitle' => ['required', 'string', 'max:240'],
                'view_all_label' => ['required', 'string', 'max:50'],
                'limit' => ['required', 'integer', 'min:2', 'max:12'],
                'sort_by' => ['required', 'string', Rule::in(HomeContentDefaults::CATEGORY_SORT_MODES)],
                'show_description' => ['required', 'boolean'],
                'show_product_count' => ['required', 'boolean'],
            ],
            'bento' => [
                'enabled' => ['required', 'boolean'],
                'layout_mode' => ['sometimes', 'string', Rule::in(HomeContentDefaults::BENTO_LAYOUT_MODES)],
                'eyebrow' => ['nullable', 'string', 'max:50'],
                'title' => ['required', 'string', 'max:120'],
                'subtitle' => ['required', 'string', 'max:300'],
                'show_payment_methods' => ['sometimes', 'boolean'],
                'payment_methods_label' => ['sometimes', 'nullable', 'string', 'max:160'],
                'member_benefit_note' => ['sometimes', 'nullable', 'string', 'max:320'],
                'cards' => ['required', 'array', 'min:1', 'max:4'],
                'cards.*.icon' => $iconRule,
                'cards.*.title' => ['required', 'string', 'max:80'],
                'cards.*.description' => ['required', 'string', 'max:300'],
                'cards.*.col_span' => ['required', 'integer', 'in:1,2,3'],
                'cta_banner.enabled' => ['required', 'boolean'],
                'cta_banner.icon' => $iconRule,
                'cta_banner.title' => ['required', 'string', 'max:100'],
                'cta_banner.description' => ['required', 'string', 'max:250'],
                'cta_banner.button_label' => ['required', 'string', 'max:50'],
                'cta_banner.button_href' => ['required', 'string', 'max:255', $safeHref],
            ],
            'featured_section' => [
                'enabled' => ['sometimes', 'boolean'],
                'eyebrow' => ['nullable', 'string', 'max:50'],
                'title' => ['required', 'string', 'max:80'],
                'subtitle' => ['required', 'string', 'max:200'],
                'view_all_label' => ['required', 'string', 'max:50'],
                'selection_mode' => ['required', 'string', Rule::in(HomeContentDefaults::SELECTION_MODES)],
                'limit' => ['required', 'integer', 'min:3', 'max:12'],
                'show_category_tabs' => ['sometimes', 'boolean'],
                'show_free_tab' => ['sometimes', 'boolean'],
                'max_category_tabs' => ['sometimes', 'integer', 'min:2', 'max:8'],
                'show_compare_price' => ['sometimes', 'boolean'],
                'show_free_badge' => ['sometimes', 'boolean'],
                'show_demo_badge' => ['sometimes', 'boolean'],
            ],
            'bundles_section' => [
                'enabled' => ['required', 'boolean'],
                'eyebrow' => ['nullable', 'string', 'max:50'],
                'title' => ['required', 'string', 'max:100'],
                'subtitle' => ['required', 'string', 'max:240'],
                'view_all_label' => ['required', 'string', 'max:50'],
                'limit' => ['required', 'integer', 'min:1', 'max:6'],
            ],
            'reviews_section' => [
                'enabled' => ['required', 'boolean'],
                'eyebrow' => ['nullable', 'string', 'max:50'],
                'title' => ['required', 'string', 'max:100'],
                'subtitle' => ['required', 'string', 'max:240'],
                'limit' => ['required', 'integer', 'min:3', 'max:6'],
                'min_rating' => ['required', 'integer', 'min:1', 'max:5'],
                'verified_only' => ['required', 'boolean'],
            ],
            'articles_section' => [
                'enabled' => ['required', 'boolean'],
                'eyebrow' => ['nullable', 'string', 'max:50'],
                'title' => ['required', 'string', 'max:100'],
                'subtitle' => ['required', 'string', 'max:240'],
                'view_all_label' => ['required', 'string', 'max:50'],
                'limit' => ['required', 'integer', 'min:3', 'max:6'],
            ],
            'faq' => [
                'enabled' => ['required', 'boolean'],
                'badge_text' => ['nullable', 'string', 'max:50'],
                'title' => ['required', 'string', 'max:120'],
                'subtitle' => ['required', 'string', 'max:220'],
                'items' => ['present', 'array', 'max:20'],
                'items.*.question' => ['required', 'string', 'max:200'],
                'items.*.answer' => ['required', 'string', 'max:1000'],
            ],
            'footer' => [
                'description' => ['required', 'string', 'max:500'],
                'trust_badge' => ['required', 'string', 'max:80'],
                'copyright_text' => ['required', 'string', 'max:120'],
                'subfooter_note' => ['required', 'string', 'max:120'],
                'whatsapp_cta_enabled' => ['sometimes', 'boolean'],
                'whatsapp_cta_message' => ['required', 'string', 'max:250'],
                'products_column.title' => ['required', 'string', 'max:50'],
                'products_column.links' => ['required', 'array', 'min:1', 'max:10'],
                'products_column.links.*.label' => ['required', 'string', 'max:60'],
                'products_column.links.*.href' => ['required', 'string', 'max:255', $safeHref],
                'products_column.links.*.is_external' => ['required', 'boolean'],
                'account_column_title' => ['required', 'string', 'max:50'],
                'legal_column.title' => ['required', 'string', 'max:50'],
                'legal_column.links' => ['required', 'array', 'min:1', 'max:10'],
                'legal_column.links.*.label' => ['required', 'string', 'max:60'],
                'legal_column.links.*.href' => ['required', 'string', 'max:255', $safeHref],
                'legal_column.links.*.is_external' => ['required', 'boolean'],
            ],
            default => [],
        };
    }

    public function withValidator(Validator $validator): void
    {
        if ((string) $this->route('section') !== 'hero') {
            return;
        }

        $validator->after(function (Validator $validator): void {
            if (! $this->boolean('mockup.enabled')) {
                return;
            }

            if ((string) $this->input('mockup.mode') !== 'image') {
                return;
            }

            if ((string) $this->input('mockup.image.source_type') !== 'upload') {
                return;
            }

            if ($this->hasFile('mockup_image_file')) {
                return;
            }

            $existingHero = HomeContentDefaults::getSection('hero');
            $existingPath = trim((string) ($existingHero['mockup']['image']['uploaded_path'] ?? ''));

            if ($this->boolean('remove_mockup_image') || $existingPath === '' || ! Storage::disk('public')->exists($existingPath)) {
                $validator->errors()->add('mockup_image_file', 'Unggah gambar mockup terlebih dahulu.');
            }
        });
    }

    private function normalizeBoolean(mixed $value): mixed
    {
        if (is_bool($value)) {
            return $value;
        }

        if (is_int($value)) {
            return $value === 1 ? true : ($value === 0 ? false : $value);
        }

        if (is_string($value)) {
            $lower = strtolower(trim($value));
            if (in_array($lower, ['1', 'true', 'yes', 'on'], true)) {
                return true;
            }
            if (in_array($lower, ['0', 'false', 'no', 'off', ''], true)) {
                return false;
            }
        }

        return $value;
    }
}
