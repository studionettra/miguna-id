<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $code
 * @property string $name
 * @property string $target_type
 * @property int|null $target_id
 * @property string $target_url
 * @property string $platform
 * @property string $placement
 * @property string|null $promo_name
 * @property int $clicks_count
 * @property int $unique_clicks_count
 * @property bool $is_active
 * @property int|null $created_by
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read User|null $creator
 */
class ShareLink extends Model
{
    /**
     * @var array<string, string>
     */
    public const PLATFORMS = [
        'whatsapp' => 'WhatsApp',
        'instagram' => 'Instagram',
        'tiktok' => 'TikTok',
        'threads' => 'Threads',
        'facebook' => 'Facebook',
        'youtube' => 'YouTube',
        'telegram' => 'Telegram',
        'email' => 'Email',
        'x' => 'X',
        'other' => 'Lainnya',
    ];

    /**
     * @var array<string, string>
     */
    public const PLACEMENTS = [
        'grup_wa' => 'Grup WA',
        'broadcast_wa' => 'Pesan Massal WA',
        'dm_chat' => 'Chat / DM',
        'status_wa' => 'Status WA',
        'bio' => 'Link Bio',
        'story' => 'Story',
        'postingan' => 'Postingan',
        'komentar' => 'Komentar',
        'grup_fb' => 'Grup Facebook',
        'deskripsi_video' => 'Deskripsi Video',
        'grup_channel' => 'Grup / Channel',
        'newsletter' => 'Pesan Email',
        'email_signature' => 'Tanda Tangan Email',
        'other' => 'Lainnya',
    ];

    /**
     * Valid organic placements grouped per platform.
     *
     * @var array<string, array<int, string>>
     */
    public const PLATFORM_PLACEMENTS = [
        'whatsapp' => ['grup_wa', 'broadcast_wa', 'dm_chat', 'status_wa', 'other'],
        'instagram' => ['bio', 'story', 'postingan', 'dm_chat', 'komentar', 'other'],
        'tiktok' => ['bio', 'postingan', 'dm_chat', 'komentar', 'other'],
        'threads' => ['bio', 'postingan', 'komentar', 'other'],
        'facebook' => ['postingan', 'story', 'grup_fb', 'komentar', 'dm_chat', 'other'],
        'youtube' => ['deskripsi_video', 'komentar', 'bio', 'other'],
        'telegram' => ['grup_channel', 'dm_chat', 'other'],
        'email' => ['newsletter', 'email_signature', 'other'],
        'x' => ['bio', 'postingan', 'komentar', 'other'],
        'other' => ['other'],
    ];

    /**
     * @return array<string, string>
     */
    public static function placementsForPlatform(string $platform): array
    {
        $keys = self::PLATFORM_PLACEMENTS[$platform] ?? ['other'];
        $result = [];
        foreach ($keys as $key) {
            $result[$key] = self::PLACEMENTS[$key];
        }

        return $result;
    }

    /**
     * @return array<string, array<string, string>>
     */
    public static function platformPlacementOptions(): array
    {
        $map = [];
        foreach (array_keys(self::PLATFORMS) as $platform) {
            $map[$platform] = self::placementsForPlatform($platform);
        }

        return $map;
    }

    /**
     * @var array<string, string>
     */
    public const TARGET_TYPES = [
        'home' => 'Beranda',
        'products' => 'Katalog Produk',
        'product' => 'Produk',
        'bundle' => 'Bundle',
        'article' => 'Artikel',
        'custom' => 'Link Bebas',
    ];

    /**
     * @var array<int, string>
     */
    public const RESERVED_CODES = [
        'admin',
        'api',
        'articles',
        'auth',
        'bundles',
        'cart',
        'checkout',
        'dashboard',
        'go',
        'login',
        'member',
        'products',
        'register',
        'robots',
        'sitemap',
        'webhook',
    ];

    protected $fillable = [
        'code',
        'name',
        'target_type',
        'target_id',
        'target_url',
        'platform',
        'placement',
        'promo_name',
        'clicks_count',
        'unique_clicks_count',
        'is_active',
        'created_by',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'target_id' => 'integer',
            'clicks_count' => 'integer',
            'unique_clicks_count' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /**
     * @return HasMany<ShareLinkClick, $this>
     */
    public function clicks(): HasMany
    {
        return $this->hasMany(ShareLinkClick::class);
    }

    /**
     * @return HasMany<Order, $this>
     */
    public function orders(): HasMany
    {
        return $this->hasMany(Order::class);
    }

    public function shortUrl(): string
    {
        $baseUrl = rtrim((string) config('app.url', ''), '/');
        if ($baseUrl === '') {
            return url('/go/'.$this->code);
        }

        return $baseUrl.'/go/'.$this->code;
    }

    public function resolveDestinationUrl(): string
    {
        $baseUrl = rtrim((string) config('app.url', ''), '/');
        if ($baseUrl === '') {
            $baseUrl = rtrim(url('/'), '/');
        }

        if ($this->target_type === 'home') {
            return $baseUrl.'/';
        }

        if ($this->target_type === 'products') {
            return $baseUrl.'/products';
        }

        if ($this->target_type === 'bundle') {
            return $baseUrl.'/bundles';
        }

        if ($this->target_type === 'product' && $this->target_id !== null) {
            $slug = Product::query()->whereKey($this->target_id)->value('slug');
            if (is_string($slug) && $slug !== '') {
                return $baseUrl.'/products/'.$slug;
            }
        }

        if ($this->target_type === 'article' && $this->target_id !== null) {
            $slug = Article::query()->whereKey($this->target_id)->value('slug');
            if (is_string($slug) && $slug !== '') {
                return $baseUrl.'/articles/'.$slug;
            }
        }

        $target = trim($this->target_url);
        if ($target === '') {
            return $baseUrl.'/';
        }

        if (str_starts_with($target, 'http://') || str_starts_with($target, 'https://')) {
            return $target;
        }

        return $baseUrl.'/'.ltrim($target, '/');
    }

    public static function platformLabel(?string $platform): string
    {
        if ($platform === null || trim($platform) === '') {
            return 'Kunjungan Langsung';
        }

        $key = strtolower(trim($platform));

        return match ($key) {
            'copy_link' => 'Salin Link',
            'meta_ads' => 'Iklan Meta',
            'google_ads' => 'Iklan Google',
            default => self::PLATFORMS[$key] ?? ucfirst($key),
        };
    }

    public static function placementLabel(?string $placement): string
    {
        if ($placement === null || trim($placement) === '') {
            return '-';
        }

        $key = strtolower(trim($placement));

        return match ($key) {
            'product_share' => 'Tombol Bagikan Produk',
            'article_share' => 'Tombol Bagikan Artikel',
            'iklan' => 'Iklan',
            default => self::PLACEMENTS[$key] ?? ucwords(str_replace(['_', '-'], ' ', $key)),
        };
    }
}
