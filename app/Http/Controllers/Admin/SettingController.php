<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Coupon;
use App\Models\SiteSetting;
use App\Services\AdminAuditService;
use App\Services\Ga4MeasurementProtocolService;
use App\Services\GoogleInsightsService;
use App\Services\MetaConversionsApiService;
use App\Services\ReferralService;
use App\Services\WhatsAppService;
use App\Support\CookieConsentDefaults;
use App\Support\MaintenanceMode;
use App\Support\TitlebarHelper;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class SettingController extends Controller
{
    public function index(WhatsAppService $whatsAppService): Response
    {
        $rawEndsAt = trim((string) SiteSetting::get('flash_sale_ends_at', ''));
        $formattedEndsAt = '';
        if ($rawEndsAt !== '') {
            try {
                $formattedEndsAt = Carbon::parse($rawEndsAt)->utc()->toIso8601String();
            } catch (\Throwable) {
                $formattedEndsAt = '';
            }
        }

        $rawMetaCapiEnabled = SiteSetting::get('meta_capi_enabled');
        $hasEnvMetaCapiConfigured = filled(config('services.meta.pixel_id')) && filled(config('services.meta.capi_access_token'));
        $metaCapiEnabled = ($rawMetaCapiEnabled !== null && $rawMetaCapiEnabled !== '')
            ? filter_var($rawMetaCapiEnabled, FILTER_VALIDATE_BOOLEAN)
            : $hasEnvMetaCapiConfigured;
        $hasEnvMetaCapiFallback = ($rawMetaCapiEnabled === null || $rawMetaCapiEnabled === '') && $hasEnvMetaCapiConfigured;

        $rawGa4MpEnabled = SiteSetting::get('ga4_mp_enabled');
        $hasEnvGa4MpConfigured = filled(config('services.ga4.measurement_id')) && filled(config('services.ga4.api_secret'));
        $ga4MpEnabled = ($rawGa4MpEnabled !== null && $rawGa4MpEnabled !== '')
            ? filter_var($rawGa4MpEnabled, FILTER_VALIDATE_BOOLEAN)
            : $hasEnvGa4MpConfigured;
        $hasEnvGa4MpFallback = ($rawGa4MpEnabled === null || $rawGa4MpEnabled === '') && $hasEnvGa4MpConfigured;
        $googleInsightsConfig = app(GoogleInsightsService::class)->getConfig();

        $flashSaleCouponCode = strtoupper(trim((string) SiteSetting::get('flash_sale_coupon_code', '')));
        $flashSaleBadgeText = trim((string) SiteSetting::get('flash_sale_badge_text', ''));
        $flashSaleAutoBadgeLabel = 'Promo Terbatas';
        $flashSaleCouponStatus = null;
        if ($flashSaleCouponCode !== '') {
            $matchedCoupon = Coupon::query()->where('code', $flashSaleCouponCode)->first();
            if (! $matchedCoupon) {
                $flashSaleCouponStatus = [
                    'exists' => false,
                    'is_valid' => false,
                    'message' => "Kode kupon {$flashSaleCouponCode} belum terdaftar di menu Kupon.",
                ];
            } else {
                $isValid = $matchedCoupon->isValid();
                $remainingUses = $matchedCoupon->max_uses !== null
                    ? max(0, $matchedCoupon->max_uses - $matchedCoupon->used_count)
                    : null;
                $discountLabel = match ($matchedCoupon->discount_type) {
                    'percentage' => "{$matchedCoupon->discount_amount}%",
                    'fixed_price' => 'Harga Flat Rp'.number_format((float) $matchedCoupon->discount_amount, 0, ',', '.').'/item',
                    default => 'Rp'.number_format((float) $matchedCoupon->discount_amount, 0, ',', '.'),
                };
                if ($isValid) {
                    $flashSaleAutoBadgeLabel = $matchedCoupon->bannerBadgeLabel();
                }
                $flashSaleCouponStatus = [
                    'exists' => true,
                    'is_valid' => $isValid,
                    'discount_label' => $discountLabel,
                    'remaining_uses' => $remainingUses,
                    'message' => $isValid
                        ? "Kupon aktif ({$discountLabel}".($remainingUses !== null ? ", sisa {$remainingUses} kuota" : ', tanpa batas kuota').').'
                        : "Kupon {$flashSaleCouponCode} ditemukan tetapi sedang tidak aktif, kedaluwarsa, atau kuotanya habis.",
                ];
            }
        }

        return Inertia::render('Admin/Settings/Index', [
            'settings' => [
                'site_name' => SiteSetting::get('site_name', 'Miguna'),
                'titlebar_brand' => TitlebarHelper::getRawBrand(),
                'titlebar_separator' => TitlebarHelper::getSeparator(),
                'titlebar_separators' => TitlebarHelper::ALLOWED_SEPARATORS,
                'support_email' => SiteSetting::get('support_email', 'support@miguna.id'),
                'contact_phone' => SiteSetting::get('contact_phone', ''),
                'address' => SiteSetting::get('address', ''),
                'logo_url' => SiteSetting::get('logo_url', ''),
                'checkout_payment_badges' => SiteSetting::get('checkout_payment_badges', 'QRIS'),
                'doku_is_production' => (bool) config('services.doku.is_production', false),
                'flash_sale_active' => filter_var(SiteSetting::get('flash_sale_active', '1'), FILTER_VALIDATE_BOOLEAN),
                'flash_sale_title' => SiteSetting::get('flash_sale_title', 'Promo Terbatas Miguna'),
                'flash_sale_ends_at' => $formattedEndsAt,
                'flash_sale_discount_percentage' => (int) SiteSetting::get('flash_sale_discount_percentage', '30'),
                'flash_sale_badge_text' => $flashSaleBadgeText,
                'flash_sale_auto_badge_label' => $flashSaleAutoBadgeLabel,
                'flash_sale_coupon_code' => $flashSaleCouponCode,
                'flash_sale_auto_apply' => filter_var(SiteSetting::get('flash_sale_auto_apply', '0'), FILTER_VALIDATE_BOOLEAN),
                'flash_sale_coupon_status' => $flashSaleCouponStatus,
                'reviews_require_moderation' => filter_var(SiteSetting::get('reviews_require_moderation', '0'), FILTER_VALIDATE_BOOLEAN),
                'review_reminder_days' => (int) SiteSetting::get('review_reminder_days', '3'),
                'referral_enabled' => app(ReferralService::class)->getConfig()['enabled'],
                'referral_friend_discount_percentage' => app(ReferralService::class)->getConfig()['friend_discount_percentage'],
                'referral_referrer_discount_percentage' => app(ReferralService::class)->getConfig()['referrer_discount_percentage'],
                'referral_min_purchase' => (int) app(ReferralService::class)->getConfig()['min_purchase'],
                'referral_reward_expiry_days' => app(ReferralService::class)->getConfig()['reward_expiry_days'],
                'referral_cookie_days' => app(ReferralService::class)->getConfig()['cookie_days'],
                'abandoned_cart_reminder_enabled' => filter_var(SiteSetting::get('abandoned_cart_reminder_enabled', '1'), FILTER_VALIDATE_BOOLEAN),
                'abandoned_cart_delay_hours' => (int) SiteSetting::get('abandoned_cart_delay_hours', '2'),
                'whatsapp_notification_active' => filter_var(SiteSetting::get('whatsapp_notification_active', '0'), FILTER_VALIDATE_BOOLEAN),
                'whatsapp_provider' => SiteSetting::get('whatsapp_provider', 'fonnte'),
                'has_whatsapp_api_token' => filled(SiteSetting::getSecret('whatsapp_api_token', '')),
                'has_env_whatsapp_api_token' => filled(config('services.whatsapp.api_key')),
                'whatsapp_message_template' => SiteSetting::get('whatsapp_message_template', $whatsAppService->getDefaultTemplate()),
                'google_site_verification' => SiteSetting::get('google_site_verification', ''),
                'has_env_google_site_verification' => filled(config('services.google.site_verification')),
                'sitemap_url' => url('/sitemap.xml'),
                'robots_url' => url('/robots.txt'),
                'gtm_id' => SiteSetting::get('gtm_id', ''),
                'has_env_gtm_id' => filled(config('services.gtm.id')),
                'meta_pixel_id' => SiteSetting::get('meta_pixel_id', ''),
                'has_env_meta_pixel_id' => filled(config('services.meta.pixel_id')),
                'meta_capi_enabled' => $metaCapiEnabled,
                'has_env_meta_capi_fallback' => $hasEnvMetaCapiFallback,
                'has_meta_capi_token' => filled(SiteSetting::getSecret('meta_capi_access_token', '')),
                'has_env_meta_capi_token' => filled(config('services.meta.capi_access_token')),
                'meta_test_event_code' => SiteSetting::get('meta_test_event_code', ''),
                'has_env_meta_test_event_code' => filled(config('services.meta.test_event_code')),
                'ga4_measurement_id' => SiteSetting::get('ga4_measurement_id', ''),
                'has_env_ga4_measurement_id' => filled(config('services.ga4.measurement_id')),
                'ga4_mp_enabled' => $ga4MpEnabled,
                'has_env_ga4_mp_fallback' => $hasEnvGa4MpFallback,
                'has_ga4_api_secret' => filled(SiteSetting::getSecret('ga4_api_secret', '')),
                'has_env_ga4_api_secret' => filled(config('services.ga4.api_secret')),
                'ga4_property_id' => SiteSetting::get('ga4_property_id', ''),
                'has_env_ga4_property_id' => filled(config('services.ga4.property_id')),
                'gsc_site_url' => SiteSetting::get('gsc_site_url', ''),
                'has_env_gsc_site_url' => filled(config('services.gsc.site_url')),
                'google_insights' => $googleInsightsConfig,
                'google_insights_callback_url' => route('admin.settings.google-insights.callback'),
                ...CookieConsentDefaults::getRaw(),
                'cookie_consent_defaults' => CookieConsentDefaults::defaults(),
                ...MaintenanceMode::getRaw(),
                'maintenance_defaults' => MaintenanceMode::defaults(),
                'maintenance_preview_url' => MaintenanceMode::buildPreviewUrl(),
                'maintenance_force_off' => (bool) config('app.maintenance.force_off', false),
            ],
        ]);
    }

    public function update(Request $request, AdminAuditService $auditService): RedirectResponse
    {
        $validated = $request->validate([
            'site_name' => ['required', 'string', 'max:255'],
            'titlebar_brand' => ['nullable', 'string', 'max:80'],
            'titlebar_separator' => ['nullable', 'string', Rule::in(TitlebarHelper::ALLOWED_SEPARATORS)],
            'support_email' => ['required', 'email', 'max:255'],
            'contact_phone' => ['nullable', 'string', 'max:255'],
            'address' => ['nullable', 'string'],
            'checkout_payment_badges' => ['nullable', 'string', 'max:500'],
            'logo' => ['nullable', 'image', 'max:2048'], // 2MB Max
            'remove_logo' => ['nullable', 'boolean'],
            'flash_sale_active' => ['nullable', 'boolean'],
            'flash_sale_title' => ['nullable', 'string', 'max:255'],
            'flash_sale_ends_at' => ['nullable', 'date', 'max:255'],
            'flash_sale_discount_percentage' => ['nullable', 'integer', 'min:1', 'max:99'],
            'flash_sale_badge_text' => ['nullable', 'string', 'max:60'],
            'flash_sale_coupon_code' => ['nullable', 'string', 'max:100'],
            'flash_sale_auto_apply' => ['nullable', 'boolean'],
            'reviews_require_moderation' => ['nullable', 'boolean'],
            'review_reminder_days' => ['nullable', 'integer', 'min:1', 'max:30'],
            'referral_enabled' => ['nullable', 'boolean'],
            'referral_friend_discount_percentage' => ['nullable', 'integer', 'min:1', 'max:90'],
            'referral_referrer_discount_percentage' => ['nullable', 'integer', 'min:1', 'max:90'],
            'referral_min_purchase' => ['nullable', 'numeric', 'min:0'],
            'referral_reward_expiry_days' => ['nullable', 'integer', 'min:1', 'max:365'],
            'referral_cookie_days' => ['nullable', 'integer', 'min:1', 'max:90'],
            'abandoned_cart_reminder_enabled' => ['nullable', 'boolean'],
            'abandoned_cart_delay_hours' => ['nullable', 'integer', 'min:1', 'max:72'],
            'whatsapp_notification_active' => ['nullable', 'boolean'],
            'whatsapp_provider' => ['nullable', 'string', 'in:fonnte,wablas,custom'],
            'whatsapp_api_token' => ['nullable', 'string', 'max:255'],
            'clear_whatsapp_api_token' => ['nullable', 'boolean'],
            'whatsapp_message_template' => ['nullable', 'string', 'max:2000'],
            'google_site_verification' => ['nullable', 'string', 'max:255'],
            'gtm_id' => ['nullable', 'string', 'max:32', 'regex:/^(GTM-[A-Z0-9]+)?$/i'],
            'meta_pixel_id' => ['nullable', 'string', 'max:64', 'regex:/^[0-9]*$/'],
            'meta_capi_enabled' => ['nullable', 'boolean'],
            'meta_capi_access_token' => ['nullable', 'string', 'max:500'],
            'clear_meta_capi_access_token' => ['nullable', 'boolean'],
            'meta_test_event_code' => ['nullable', 'string', 'max:100'],
            'ga4_measurement_id' => ['nullable', 'string', 'max:32', 'regex:/^(G-[A-Z0-9]+)?$/i'],
            'ga4_mp_enabled' => ['nullable', 'boolean'],
            'ga4_api_secret' => ['nullable', 'string', 'max:255'],
            'clear_ga4_api_secret' => ['nullable', 'boolean'],
            'ga4_property_id' => ['nullable', 'string', 'max:32', 'regex:/^[0-9]*$/'],
            'gsc_site_url' => ['nullable', 'string', 'max:255'],
            'cookie_banner_title' => ['nullable', 'string', 'max:120'],
            'cookie_banner_description' => ['nullable', 'string', 'max:1000'],
            'cookie_banner_accept_label' => ['nullable', 'string', 'max:40'],
            'cookie_banner_decline_label' => ['nullable', 'string', 'max:40'],
            'cookie_footer_button_label' => ['nullable', 'string', 'max:60'],
            'maintenance_enabled' => ['nullable', 'boolean'],
            'maintenance_title' => ['nullable', 'string', 'max:160'],
            'maintenance_message' => ['nullable', 'string', 'max:1000'],
            'maintenance_eta' => ['nullable', 'date', 'max:255'],
        ]);

        SiteSetting::set('site_name', $validated['site_name']);
        if (array_key_exists('titlebar_brand', $validated)) {
            SiteSetting::set('titlebar_brand', trim((string) ($validated['titlebar_brand'] ?? '')), 'seo');
        }
        if (! empty($validated['titlebar_separator'])) {
            SiteSetting::set('titlebar_separator', $validated['titlebar_separator'], 'seo');
        }
        SiteSetting::set('support_email', $validated['support_email']);
        SiteSetting::set('contact_phone', $validated['contact_phone'] ?? '');
        SiteSetting::set('address', $validated['address'] ?? '');

        if (array_key_exists('checkout_payment_badges', $validated)) {
            $badges = [];
            $seen = [];
            foreach (explode(',', (string) ($validated['checkout_payment_badges'] ?? '')) as $rawBadge) {
                $badge = mb_substr(trim($rawBadge), 0, 40);
                $key = mb_strtolower($badge);
                if ($badge === '' || isset($seen[$key])) {
                    continue;
                }
                $seen[$key] = true;
                $badges[] = $badge;
                if (count($badges) >= 12) {
                    break;
                }
            }
            SiteSetting::set('checkout_payment_badges', implode(', ', $badges), 'checkout');
        }

        if (array_key_exists('flash_sale_active', $validated)) {
            SiteSetting::set('flash_sale_active', $validated['flash_sale_active'] ? '1' : '0');
        }
        if (array_key_exists('flash_sale_title', $validated)) {
            SiteSetting::set('flash_sale_title', $validated['flash_sale_title'] ?? '');
        }
        if (array_key_exists('flash_sale_ends_at', $validated)) {
            $rawEndsAt = trim((string) ($validated['flash_sale_ends_at'] ?? ''));
            SiteSetting::set(
                'flash_sale_ends_at',
                $rawEndsAt !== '' ? Carbon::parse($rawEndsAt)->utc()->toIso8601String() : ''
            );
        }
        if (! empty($validated['flash_sale_discount_percentage'])) {
            SiteSetting::set('flash_sale_discount_percentage', (string) $validated['flash_sale_discount_percentage']);
        }
        if (array_key_exists('flash_sale_badge_text', $validated)) {
            SiteSetting::set('flash_sale_badge_text', trim((string) ($validated['flash_sale_badge_text'] ?? '')), 'promo');
        }
        if (array_key_exists('flash_sale_coupon_code', $validated)) {
            SiteSetting::set('flash_sale_coupon_code', strtoupper(trim((string) ($validated['flash_sale_coupon_code'] ?? ''))));
        }
        if (array_key_exists('flash_sale_auto_apply', $validated)) {
            SiteSetting::set('flash_sale_auto_apply', $validated['flash_sale_auto_apply'] ? '1' : '0', 'promo', 'boolean');
        }
        if (array_key_exists('reviews_require_moderation', $validated)) {
            SiteSetting::set('reviews_require_moderation', $validated['reviews_require_moderation'] ? '1' : '0', 'reviews', 'boolean');
        }
        if (isset($validated['review_reminder_days'])) {
            SiteSetting::set('review_reminder_days', (string) $validated['review_reminder_days'], 'reviews');
        }
        if (array_key_exists('referral_enabled', $validated)) {
            SiteSetting::set('referral_enabled', $validated['referral_enabled'] ? '1' : '0', 'referral', 'boolean');
        }
        if (isset($validated['referral_friend_discount_percentage'])) {
            SiteSetting::set('referral_friend_discount_percentage', (string) $validated['referral_friend_discount_percentage'], 'referral');
        }
        if (isset($validated['referral_referrer_discount_percentage'])) {
            SiteSetting::set('referral_referrer_discount_percentage', (string) $validated['referral_referrer_discount_percentage'], 'referral');
        }
        if (isset($validated['referral_min_purchase'])) {
            SiteSetting::set('referral_min_purchase', (string) ((int) round((float) $validated['referral_min_purchase'])), 'referral');
        }
        if (isset($validated['referral_reward_expiry_days'])) {
            SiteSetting::set('referral_reward_expiry_days', (string) $validated['referral_reward_expiry_days'], 'referral');
        }
        if (isset($validated['referral_cookie_days'])) {
            SiteSetting::set('referral_cookie_days', (string) $validated['referral_cookie_days'], 'referral');
        }
        if (array_key_exists('abandoned_cart_reminder_enabled', $validated)) {
            SiteSetting::set('abandoned_cart_reminder_enabled', $validated['abandoned_cart_reminder_enabled'] ? '1' : '0', 'cart', 'boolean');
        }
        if (isset($validated['abandoned_cart_delay_hours'])) {
            SiteSetting::set('abandoned_cart_delay_hours', (string) $validated['abandoned_cart_delay_hours'], 'cart');
        }

        if (array_key_exists('whatsapp_notification_active', $validated)) {
            SiteSetting::set('whatsapp_notification_active', $validated['whatsapp_notification_active'] ? '1' : '0');
        }
        if (! empty($validated['whatsapp_provider'])) {
            SiteSetting::set('whatsapp_provider', $validated['whatsapp_provider']);
        }
        if (filled($validated['whatsapp_api_token'] ?? null)) {
            SiteSetting::setSecret('whatsapp_api_token', $validated['whatsapp_api_token'], 'whatsapp');
        } elseif (! empty($validated['clear_whatsapp_api_token'])) {
            SiteSetting::setSecret('whatsapp_api_token', '', 'whatsapp');
        }
        if (array_key_exists('whatsapp_message_template', $validated)) {
            SiteSetting::set('whatsapp_message_template', $validated['whatsapp_message_template'] ?? '');
        }
        if (array_key_exists('google_site_verification', $validated)) {
            SiteSetting::set(
                'google_site_verification',
                $this->extractGoogleSiteVerificationToken($validated['google_site_verification']),
                'seo'
            );
        }
        if (array_key_exists('gtm_id', $validated)) {
            SiteSetting::set('gtm_id', strtoupper(trim((string) ($validated['gtm_id'] ?? ''))), 'analytics');
        }
        if (array_key_exists('meta_pixel_id', $validated)) {
            SiteSetting::set('meta_pixel_id', trim((string) ($validated['meta_pixel_id'] ?? '')), 'analytics');
        }
        if (array_key_exists('meta_capi_enabled', $validated)) {
            SiteSetting::set('meta_capi_enabled', $validated['meta_capi_enabled'] ? '1' : '0', 'analytics', 'boolean');
        }
        if (filled($validated['meta_capi_access_token'] ?? null)) {
            SiteSetting::setSecret('meta_capi_access_token', $validated['meta_capi_access_token'], 'analytics');
        } elseif (! empty($validated['clear_meta_capi_access_token'])) {
            SiteSetting::setSecret('meta_capi_access_token', '', 'analytics');
        }
        if (array_key_exists('meta_test_event_code', $validated)) {
            SiteSetting::set('meta_test_event_code', trim((string) ($validated['meta_test_event_code'] ?? '')), 'analytics');
        }
        if (array_key_exists('ga4_measurement_id', $validated)) {
            SiteSetting::set('ga4_measurement_id', strtoupper(trim((string) ($validated['ga4_measurement_id'] ?? ''))), 'analytics');
        }
        if (array_key_exists('ga4_mp_enabled', $validated)) {
            SiteSetting::set('ga4_mp_enabled', $validated['ga4_mp_enabled'] ? '1' : '0', 'analytics', 'boolean');
        }
        if (filled($validated['ga4_api_secret'] ?? null)) {
            SiteSetting::setSecret('ga4_api_secret', (string) $validated['ga4_api_secret'], 'analytics');
        } elseif (! empty($validated['clear_ga4_api_secret'])) {
            SiteSetting::setSecret('ga4_api_secret', '', 'analytics');
        }
        if (array_key_exists('ga4_property_id', $validated)) {
            SiteSetting::set('ga4_property_id', trim((string) ($validated['ga4_property_id'] ?? '')), 'analytics');
        }
        if (array_key_exists('gsc_site_url', $validated)) {
            SiteSetting::set('gsc_site_url', trim((string) ($validated['gsc_site_url'] ?? '')), 'analytics');
        }
        foreach (CookieConsentDefaults::SETTING_KEYS as $settingKey) {
            if (array_key_exists($settingKey, $validated)) {
                SiteSetting::set($settingKey, trim((string) ($validated[$settingKey] ?? '')), 'analytics');
            }
        }

        if (array_key_exists('maintenance_enabled', $validated)) {
            $isMaintenanceEnabled = (bool) $validated['maintenance_enabled'];
            SiteSetting::set(
                MaintenanceMode::SETTING_KEYS['enabled'],
                $isMaintenanceEnabled ? '1' : '0',
                'maintenance',
                'boolean'
            );
            if ($isMaintenanceEnabled) {
                MaintenanceMode::ensurePreviewToken();
            }
        }
        if (array_key_exists('maintenance_title', $validated)) {
            SiteSetting::set(
                MaintenanceMode::SETTING_KEYS['title'],
                trim((string) ($validated['maintenance_title'] ?? '')),
                'maintenance'
            );
        }
        if (array_key_exists('maintenance_message', $validated)) {
            SiteSetting::set(
                MaintenanceMode::SETTING_KEYS['message'],
                trim((string) ($validated['maintenance_message'] ?? '')),
                'maintenance'
            );
        }
        if (array_key_exists('maintenance_eta', $validated)) {
            $rawEta = trim((string) ($validated['maintenance_eta'] ?? ''));
            $parsedEta = $rawEta !== '' ? MaintenanceMode::parseEta($rawEta) : null;
            SiteSetting::set(
                MaintenanceMode::SETTING_KEYS['eta'],
                $parsedEta !== null ? $parsedEta->format('Y-m-d\TH:i') : '',
                'maintenance'
            );
        }

        $logoRemoved = false;
        if ($request->hasFile('logo')) {
            $oldLogoUrl = SiteSetting::get('logo_url');
            $oldLogoPath = is_string($oldLogoUrl) ? parse_url($oldLogoUrl, PHP_URL_PATH) : null;
            if (is_string($oldLogoPath) && str_starts_with($oldLogoPath, '/storage/')) {
                Storage::disk('public')->delete(substr($oldLogoPath, strlen('/storage/')));
            }
            $path = $request->file('logo')->store('settings', 'public');
            if ($path !== false) {
                SiteSetting::set('logo_url', '/storage/'.$path, 'general', 'image');
            }
        } elseif (! empty($validated['remove_logo'])) {
            $oldLogoUrl = SiteSetting::get('logo_url');
            $oldLogoPath = is_string($oldLogoUrl) ? parse_url($oldLogoUrl, PHP_URL_PATH) : null;
            if (is_string($oldLogoPath) && str_starts_with($oldLogoPath, '/storage/')) {
                Storage::disk('public')->delete(substr($oldLogoPath, strlen('/storage/')));
            }
            SiteSetting::set('logo_url', '', 'general', 'image');
            $logoRemoved = true;
        }

        $secretAuditStates = [];
        if (filled($validated['whatsapp_api_token'] ?? null)) {
            $secretAuditStates['whatsapp_api_token'] = 'updated';
        } elseif (! empty($validated['clear_whatsapp_api_token'])) {
            $secretAuditStates['whatsapp_api_token'] = 'cleared';
        }
        if (filled($validated['meta_capi_access_token'] ?? null)) {
            $secretAuditStates['meta_capi_access_token'] = 'updated';
        } elseif (! empty($validated['clear_meta_capi_access_token'])) {
            $secretAuditStates['meta_capi_access_token'] = 'cleared';
        }
        if (filled($validated['ga4_api_secret'] ?? null)) {
            $secretAuditStates['ga4_api_secret'] = 'updated';
        } elseif (! empty($validated['clear_ga4_api_secret'])) {
            $secretAuditStates['ga4_api_secret'] = 'cleared';
        }

        $safeUpdatedKeys = array_values(array_diff(
            array_keys($validated),
            [
                'whatsapp_api_token',
                'clear_whatsapp_api_token',
                'meta_capi_access_token',
                'clear_meta_capi_access_token',
                'ga4_api_secret',
                'clear_ga4_api_secret',
                'logo',
                'remove_logo',
            ]
        ));

        $auditService->recordAudit(
            'setting.update',
            null,
            'Memperbarui pengaturan toko.',
            [
                'updated_keys' => $safeUpdatedKeys,
                'logo_updated' => $request->hasFile('logo'),
                'logo_removed' => $logoRemoved,
                'secrets' => $secretAuditStates,
            ]
        );

        return back()->with('success', 'Pengaturan berhasil diperbarui.');
    }

    public function testWhatsApp(Request $request, WhatsAppService $whatsAppService): RedirectResponse
    {
        $validated = $request->validate([
            'phone' => ['required', 'string', 'max:25'],
        ]);

        $siteName = SiteSetting::get('site_name', config('app.name', 'Miguna'));
        $providerName = strtoupper($whatsAppService->getProvider());
        $testMessage = "Ini adalah pesan uji coba dari sistem *{$siteName}* menggunakan layanan WhatsApp *{$providerName}*. Koneksi WhatsApp telah terhubung.";

        $result = $whatsAppService->sendMessage($validated['phone'], $testMessage);

        if ($result['success']) {
            return back()->with('success', $result['message']);
        }

        return back()->with('error', $result['message']);
    }

    public function testMetaCapi(Request $request, MetaConversionsApiService $metaService): RedirectResponse
    {
        $validated = $request->validate([
            'meta_pixel_id' => ['nullable', 'string', 'max:64', 'regex:/^[0-9]*$/'],
            'meta_capi_access_token' => ['nullable', 'string', 'max:500'],
            'meta_test_event_code' => ['nullable', 'string', 'max:100'],
            'cookie_banner_title' => ['nullable', 'string', 'max:120'],
            'cookie_banner_description' => ['nullable', 'string', 'max:1000'],
            'cookie_banner_accept_label' => ['nullable', 'string', 'max:40'],
            'cookie_banner_decline_label' => ['nullable', 'string', 'max:40'],
            'cookie_footer_button_label' => ['nullable', 'string', 'max:60'],
        ]);

        $result = $metaService->sendTestEvent(
            $validated['meta_pixel_id'] ?? null,
            $validated['meta_capi_access_token'] ?? null,
            $validated['meta_test_event_code'] ?? null,
            url('/'),
            $request->ip(),
            $request->userAgent(),
        );

        if ($result['success']) {
            return back()->with('success', $result['message']);
        }

        return back()->with('error', $result['message']);
    }

    public function testGa4(Request $request, Ga4MeasurementProtocolService $ga4Service): RedirectResponse
    {
        $validated = $request->validate([
            'ga4_measurement_id' => ['nullable', 'string', 'max:32', 'regex:/^(G-[A-Z0-9]+)?$/i'],
            'ga4_api_secret' => ['nullable', 'string', 'max:255'],
        ]);

        $result = $ga4Service->sendTestEvent(
            $validated['ga4_measurement_id'] ?? null,
            $validated['ga4_api_secret'] ?? null,
        );

        if ($result['success']) {
            return back()->with('success', $result['message']);
        }

        return back()->with('error', $result['message']);
    }

    public function connectGoogleInsights(Request $request, GoogleInsightsService $insightsService): RedirectResponse
    {
        if (! $insightsService->getConfig()['oauth_configured']) {
            return redirect('/admin/settings?tab=seo_analytics')
                ->with('error', 'Koneksi Google belum disiapkan oleh pengelola teknis.');
        }

        $state = bin2hex(random_bytes(16));
        $request->session()->put('google_insights_oauth_state', $state);

        $url = $insightsService->buildAuthorizationUrl(
            route('admin.settings.google-insights.callback'),
            $state
        );

        return redirect()->away($url);
    }

    public function callbackGoogleInsights(Request $request, GoogleInsightsService $insightsService, AdminAuditService $auditService): RedirectResponse
    {
        $expectedState = (string) $request->session()->pull('google_insights_oauth_state', '');
        $incomingState = (string) $request->query('state', '');
        $code = (string) $request->query('code', '');

        if ($expectedState === '' || $incomingState === '' || ! hash_equals($expectedState, $incomingState) || $code === '') {
            return redirect('/admin/settings?tab=seo_analytics')
                ->with('error', 'Proses koneksi Google tidak valid atau dibatalkan.');
        }

        $connected = $insightsService->exchangeCode($code, route('admin.settings.google-insights.callback'));
        if (! $connected) {
            return redirect('/admin/settings?tab=seo_analytics')
                ->with('error', 'Gagal menghubungkan akun Google. Silakan ulangi proses koneksi.');
        }

        $auditService->recordAudit('setting.google_insights_connected', null, 'Menghubungkan akun Google untuk laporan pencarian dan pengunjung.');

        return redirect('/admin/settings?tab=seo_analytics')
            ->with('success', 'Akun Google berhasil terhubung. Silakan isi ID Properti dan Alamat Situs lalu klik Sinkronkan Sekarang.');
    }

    public function syncGoogleInsights(GoogleInsightsService $insightsService): RedirectResponse
    {
        if (! $insightsService->isConnected()) {
            return back()->with('error', 'Hubungkan akun Google terlebih dahulu.');
        }

        $result = $insightsService->syncAllRanges();
        if ($result['gsc_synced'] === 0 && $result['ga4_synced'] === 0) {
            $message = $result['errors'][0] ?? 'Belum ada laporan yang diperbarui. Pastikan ID Properti atau Alamat Situs sudah diisi.';

            return back()->with('error', $message);
        }

        if ($result['errors'] !== []) {
            return back()->with('error', 'Sebagian laporan berhasil diperbarui: '.implode(' ', $result['errors']));
        }

        return back()->with('success', 'Laporan Pencarian Google dan Google Analytics berhasil diperbarui.');
    }

    public function disconnectGoogleInsights(GoogleInsightsService $insightsService, AdminAuditService $auditService): RedirectResponse
    {
        $insightsService->disconnect();
        $auditService->recordAudit('setting.google_insights_disconnected', null, 'Memutuskan koneksi akun Google untuk laporan pencarian dan pengunjung.');

        return back()->with('success', 'Koneksi akun Google berhasil diputuskan.');
    }

    public function rotateMaintenancePreviewToken(AdminAuditService $auditService): RedirectResponse
    {
        MaintenanceMode::rotatePreviewToken();

        $auditService->recordAudit(
            'setting.maintenance_preview_token_rotated',
            null,
            'Memperbarui link pratinjau mode pemeliharaan.',
            ['group' => 'maintenance']
        );

        return back()->with('success', 'Link pratinjau baru berhasil dibuat. Link lama tidak lagi berlaku.');
    }

    /**
     * Extract verification token whether the admin pasted a full meta tag or just the token string.
     */
    private function extractGoogleSiteVerificationToken(?string $rawValue): string
    {
        $trimmed = trim((string) $rawValue);
        if ($trimmed === '') {
            return '';
        }

        if (preg_match('/content\s*=\s*["\']([^"\']+)["\']/i', $trimmed, $matches) === 1) {
            return trim($matches[1]);
        }

        return $trimmed;
    }
}
