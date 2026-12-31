<?php

namespace App\Support;

use App\Models\AdminAlert;
use App\Models\AdminAuditLog;
use Illuminate\Support\Str;

class AdminOperationsPresenter
{
    /**
     * Mapping of raw audit action keys to human-readable Indonesian labels, categories, and UI tones.
     *
     * @var array<string, array{label: string, category: string, tone: string}>
     */
    public const AUDIT_ACTIONS = [
        // Artikel
        'article.create' => ['label' => 'Tambah Artikel', 'category' => 'Artikel', 'tone' => 'success'],
        'article.update' => ['label' => 'Ubah Artikel', 'category' => 'Artikel', 'tone' => 'info'],
        'article.delete' => ['label' => 'Hapus Artikel', 'category' => 'Artikel', 'tone' => 'danger'],

        // Bundle
        'bundle.create' => ['label' => 'Tambah Bundle', 'category' => 'Bundle', 'tone' => 'success'],
        'bundle.update' => ['label' => 'Ubah Bundle', 'category' => 'Bundle', 'tone' => 'info'],
        'bundle.delete' => ['label' => 'Hapus Bundle', 'category' => 'Bundle', 'tone' => 'danger'],

        // Broadcast Promo
        'campaign.send' => ['label' => 'Kirim Broadcast Promo', 'category' => 'Broadcast Promo', 'tone' => 'info'],

        // Kategori
        'category.create' => ['label' => 'Tambah Kategori', 'category' => 'Kategori', 'tone' => 'success'],
        'category.update' => ['label' => 'Ubah Kategori', 'category' => 'Kategori', 'tone' => 'info'],
        'category.delete' => ['label' => 'Hapus Kategori', 'category' => 'Kategori', 'tone' => 'danger'],

        // Kupon Diskon
        'coupon.create' => ['label' => 'Tambah Kupon', 'category' => 'Kupon Diskon', 'tone' => 'success'],
        'coupon.update' => ['label' => 'Ubah Kupon', 'category' => 'Kupon Diskon', 'tone' => 'info'],
        'coupon.delete' => ['label' => 'Hapus Kupon', 'category' => 'Kupon Diskon', 'tone' => 'danger'],

        // Konten Beranda
        'home_content.updated' => ['label' => 'Ubah Konten Beranda', 'category' => 'Konten Beranda', 'tone' => 'info'],
        'home_content.reset' => ['label' => 'Reset Konten Beranda', 'category' => 'Konten Beranda', 'tone' => 'warning'],

        // Halaman Legal
        'legal_page.updated' => ['label' => 'Ubah Halaman Legal', 'category' => 'Halaman Legal', 'tone' => 'info'],
        'legal_page.reset' => ['label' => 'Reset Halaman Legal', 'category' => 'Halaman Legal', 'tone' => 'warning'],

        // Data Member
        'member.create' => ['label' => 'Tambah Member', 'category' => 'Data Member', 'tone' => 'success'],
        'member.update' => ['label' => 'Ubah Profil Member', 'category' => 'Data Member', 'tone' => 'info'],
        'member.delete' => ['label' => 'Hapus Akun Member', 'category' => 'Data Member', 'tone' => 'danger'],
        'member.grant_entitlement' => ['label' => 'Beri Akses Produk', 'category' => 'Data Member', 'tone' => 'success'],
        'member.toggle_entitlement' => ['label' => 'Ubah Status Hak Akses', 'category' => 'Data Member', 'tone' => 'warning'],
        'member.sync_drive' => ['label' => 'Perbarui Akses Drive', 'category' => 'Data Member', 'tone' => 'info'],
        'member.reset_downloads' => ['label' => 'Reset Batas Unduhan', 'category' => 'Data Member', 'tone' => 'warning'],

        // Lisensi
        'license.toggle' => ['label' => 'Ubah Status Lisensi', 'category' => 'Lisensi', 'tone' => 'warning'],
        'license.reset_activations' => ['label' => 'Reset Aktivasi Lisensi', 'category' => 'Lisensi', 'tone' => 'warning'],

        // Sistem & Antrean
        'alert.resolve' => ['label' => 'Selesaikan Peringatan', 'category' => 'Peringatan Sistem', 'tone' => 'success'],
        'queue.retry' => ['label' => 'Coba Ulang Antrean', 'category' => 'Antrean Sistem', 'tone' => 'warning'],
        'queue.retry_all' => ['label' => 'Coba Ulang Semua Antrean', 'category' => 'Antrean Sistem', 'tone' => 'warning'],
        'queue.forget' => ['label' => 'Hapus Antrean Gagal', 'category' => 'Antrean Sistem', 'tone' => 'danger'],

        // Pesanan
        'order.sync_status' => ['label' => 'Perbarui Status Pesanan', 'category' => 'Pesanan', 'tone' => 'info'],
        'order.mark_paid' => ['label' => 'Tandai Pesanan Lunas', 'category' => 'Pesanan', 'tone' => 'success'],
        'order.cancel' => ['label' => 'Batalkan Pesanan', 'category' => 'Pesanan', 'tone' => 'danger'],
        'order.refund' => ['label' => 'Refund', 'category' => 'Pesanan', 'tone' => 'danger'],
        'order.resend_notification' => ['label' => 'Kirim Ulang Notifikasi', 'category' => 'Pesanan', 'tone' => 'info'],
        'order.resend_meta_capi' => ['label' => 'Kirim Ulang Data Meta', 'category' => 'Pesanan', 'tone' => 'info'],
        'order.sync_drive' => ['label' => 'Perbarui Akses Drive Pesanan', 'category' => 'Pesanan', 'tone' => 'info'],
        'order.update_google_email' => ['label' => 'Ubah Email Google Drive', 'category' => 'Pesanan', 'tone' => 'info'],
        'order.reset_downloads' => ['label' => 'Reset Batas Unduhan', 'category' => 'Pesanan', 'tone' => 'warning'],

        // Produk
        'product.create' => ['label' => 'Tambah Produk', 'category' => 'Produk', 'tone' => 'success'],
        'product.update' => ['label' => 'Ubah Produk', 'category' => 'Produk', 'tone' => 'info'],
        'product.delete' => ['label' => 'Hapus Produk', 'category' => 'Produk', 'tone' => 'danger'],
        'product.toggle_featured' => ['label' => 'Ubah Status Unggulan', 'category' => 'Produk', 'tone' => 'warning'],
        'product.order_bump_add' => ['label' => 'Tambah Penawaran Tambahan', 'category' => 'Produk', 'tone' => 'success'],
        'product.order_bump_delete' => ['label' => 'Hapus Penawaran Tambahan', 'category' => 'Produk', 'tone' => 'danger'],

        // Tanya Jawab
        'question.answer' => ['label' => 'Jawab Pertanyaan', 'category' => 'Tanya Jawab', 'tone' => 'success'],
        'question.toggle_publish' => ['label' => 'Ubah Tampil Pertanyaan', 'category' => 'Tanya Jawab', 'tone' => 'warning'],
        'question.delete' => ['label' => 'Hapus Pertanyaan', 'category' => 'Tanya Jawab', 'tone' => 'danger'],

        // Ulasan Produk
        'review.toggle_approval' => ['label' => 'Ubah Persetujuan Ulasan', 'category' => 'Ulasan Produk', 'tone' => 'warning'],
        'review.reply' => ['label' => 'Balas Ulasan', 'category' => 'Ulasan Produk', 'tone' => 'info'],
        'review.reply_clear' => ['label' => 'Hapus Balasan Ulasan', 'category' => 'Ulasan Produk', 'tone' => 'danger'],
        'review.delete' => ['label' => 'Hapus Ulasan', 'category' => 'Ulasan Produk', 'tone' => 'danger'],

        // Pengaturan Toko
        'setting.update' => ['label' => 'Ubah Pengaturan Toko', 'category' => 'Pengaturan Toko', 'tone' => 'info'],
        'setting.maintenance_preview_token_rotated' => ['label' => 'Perbarui Link Pratinjau', 'category' => 'Pengaturan Toko', 'tone' => 'warning'],

        // Manajemen Staf
        'staff.create' => ['label' => 'Tambah Staf', 'category' => 'Manajemen Staf', 'tone' => 'success'],
        'staff.update' => ['label' => 'Ubah Profil Staf', 'category' => 'Manajemen Staf', 'tone' => 'info'],
        'staff.update_role' => ['label' => 'Ubah Peran Staf', 'category' => 'Manajemen Staf', 'tone' => 'warning'],
        'staff.delete' => ['label' => 'Hapus Akun Staf', 'category' => 'Manajemen Staf', 'tone' => 'danger'],

        // Tiket Bantuan
        'ticket.reply' => ['label' => 'Balas Tiket Bantuan', 'category' => 'Tiket Bantuan', 'tone' => 'info'],
        'ticket.status_update' => ['label' => 'Ubah Status Tiket', 'category' => 'Tiket Bantuan', 'tone' => 'warning'],
    ];

    /**
     * @var array<string, string>
     */
    public const HOME_SECTION_LABELS = [
        'seo' => 'SEO Beranda',
        'header_nav' => 'Navigasi Header',
        'hero' => 'Banner Utama',
        'trust_bar' => 'Keunggulan Toko',
        'categories_section' => 'Daftar Kategori',
        'bento' => 'Cara Membeli',
        'featured_section' => 'Produk Unggulan',
        'bundles_section' => 'Bundle',
        'reviews_section' => 'Ulasan Pembeli',
        'articles_section' => 'Artikel Terbaru',
        'faq' => 'FAQ Beranda',
        'footer' => 'Footer',
    ];

    /**
     * @var array<string, string>
     */
    public const LEGAL_PAGE_LABELS = [
        'terms' => 'Syarat & Ketentuan',
        'privacy' => 'Kebijakan Privasi',
        'refund' => 'Kebijakan Refund',
    ];

    /**
     * @var array<string, string>
     */
    public const ORDER_STATUS_LABELS = [
        'pending' => 'Menunggu',
        'paid' => 'Lunas',
        'failed' => 'Gagal',
        'cancelled' => 'Dibatalkan',
        'expired' => 'Kedaluwarsa',
        'refunded' => 'Refund',
    ];

    /**
     * @var array<string, string>
     */
    public const TICKET_STATUS_LABELS = [
        'open' => 'Terbuka',
        'answered' => 'Dijawab',
        'closed' => 'Ditutup',
    ];

    /**
     * @var array<string, string>
     */
    public const ROLE_LABELS = [
        'admin' => 'Super Admin',
        'order_support' => 'Order & Support',
        'content_editor' => 'Content Editor',
        'finance' => 'Finance',
        'member' => 'Member',
    ];

    /**
     * @var array<string, string>
     */
    public const CAMPAIGN_CHANNEL_LABELS = [
        'email' => 'Email',
        'whatsapp' => 'WhatsApp',
        'both' => 'Email & WhatsApp',
    ];

    /**
     * @var array<string, string>
     */
    public const ALERT_TYPE_LABELS = [
        'drive_grant_failed' => 'Akses Google Drive',
        'drive_revoke_failed' => 'Pencabutan Akses Google Drive',
        'whatsapp_failed' => 'Notifikasi WhatsApp',
        'ip_anomaly' => 'Aktivitas Unduhan Tidak Wajar',
        'late_payment_closed_order' => 'Pembayaran Terlambat',
        'support_ticket' => 'Tiket Bantuan',
        'meta_capi_failed' => 'Pelacakan Konversi Meta',
    ];

    /**
     * @var array<string, array{label: string, tone: string}>
     */
    public const ALERT_SEVERITIES = [
        'critical' => ['label' => 'Kritis', 'tone' => 'danger'],
        'warning' => ['label' => 'Peringatan', 'tone' => 'warning'],
        'info' => ['label' => 'Informasi', 'tone' => 'info'],
    ];

    /**
     * @var array<string, string>
     */
    public const ALERT_CONTEXT_LABELS = [
        'order_number' => 'Nomor Pesanan',
        'order_id' => 'ID Pesanan',
        'order_item_id' => 'ID Item Pesanan',
        'ticket_number' => 'Nomor Tiket',
        'ticket_id' => 'ID Tiket',
        'entitlement_id' => 'ID Hak Akses',
        'user_id' => 'ID Member',
        'customer_phone' => 'Nomor WhatsApp',
        'distinct_ips_24h' => 'IP Berbeda (24 Jam)',
        'threshold' => 'Batas Maksimal',
        'source' => 'Sumber',
        'error' => 'Penyebab',
    ];

    /**
     * @var array<string, string>
     */
    public const JOB_LABELS = [
        'DispatchMarketingCampaignJob' => 'Pengiriman Broadcast Promo',
        'GrantGoogleDriveAccessJob' => 'Pemberian Akses Google Drive',
        'RevokeGoogleDriveAccessJob' => 'Pencabutan Akses Google Drive',
        'SendGa4PurchaseEventJob' => 'Pengiriman Laporan Transaksi Google Analytics',
        'SendMetaPurchaseEventJob' => 'Pengiriman Data Konversi Meta',
        'SendProductUpdateNotification' => 'Notifikasi Pembaruan Produk',
        'SendWhatsAppOrderNotification' => 'Notifikasi WhatsApp Pesanan',
        'SendWishlistPriceDropNotificationJob' => 'Notifikasi Penurunan Harga Wishlist',
    ];

    /**
     * @var array<string, string>
     */
    public const QUEUE_LABELS = [
        'default' => 'Antrean Utama',
        'mail' => 'Antrean Email',
        'notifications' => 'Antrean Notifikasi',
    ];

    /**
     * @return array{label: string, category: string, tone: string}
     */
    public static function describeAction(string $action): array
    {
        if (isset(self::AUDIT_ACTIONS[$action])) {
            return self::AUDIT_ACTIONS[$action];
        }

        $parts = explode('.', $action, 2);
        $rawResource = $parts[0] !== '' ? $parts[0] : 'Sistem';
        $resource = Str::headline(str_replace('_', ' ', $rawResource));
        $verb = isset($parts[1]) ? Str::headline(str_replace('_', ' ', $parts[1])) : '';

        return [
            'label' => trim($verb !== '' ? "{$verb} {$resource}" : $resource),
            'category' => $resource,
            'tone' => 'neutral',
        ];
    }

    /**
     * Find all known raw action keys whose Indonesian label or category matches the search query.
     *
     * @return array<int, string>
     */
    public static function matchingActionsForSearch(string $search): array
    {
        $needle = mb_strtolower(trim($search));
        if ($needle === '') {
            return [];
        }

        $matched = [];
        foreach (self::AUDIT_ACTIONS as $key => $meta) {
            if (
                str_contains(mb_strtolower($meta['label']), $needle)
                || str_contains(mb_strtolower($meta['category']), $needle)
                || str_contains(mb_strtolower($key), $needle)
            ) {
                $matched[] = $key;
            }
        }

        return $matched;
    }

    public static function homeSectionLabel(string $section): string
    {
        return self::HOME_SECTION_LABELS[$section] ?? Str::headline(str_replace('_', ' ', $section));
    }

    public static function legalPageLabel(string $page): string
    {
        return self::LEGAL_PAGE_LABELS[$page] ?? Str::headline(str_replace('_', ' ', $page));
    }

    public static function orderStatusLabel(string $status): string
    {
        return self::ORDER_STATUS_LABELS[strtolower($status)] ?? $status;
    }

    public static function ticketStatusLabel(string $status): string
    {
        return self::TICKET_STATUS_LABELS[strtolower($status)] ?? $status;
    }

    public static function roleLabel(string $role): string
    {
        return self::ROLE_LABELS[strtolower($role)] ?? Str::headline(str_replace('_', ' ', $role));
    }

    public static function campaignChannelLabel(string $channel): string
    {
        return self::CAMPAIGN_CHANNEL_LABELS[strtolower($channel)] ?? $channel;
    }

    public static function formatIpAddress(?string $ipAddress): string
    {
        $ip = trim((string) $ipAddress);
        if ($ip === '') {
            return '-';
        }

        if ($ip === '127.0.0.1' || $ip === '::1') {
            return "Lokal ({$ip})";
        }

        return $ip;
    }

    /**
     * Present an AdminAuditLog record in a friendly format suitable for non-technical admins.
     *
     * @return array<string, mixed>
     */
    public static function presentAuditLog(AdminAuditLog $log): array
    {
        $actionMeta = self::describeAction($log->action);

        return [
            'id' => $log->id,
            'action' => $log->action,
            'action_label' => $actionMeta['label'],
            'action_category' => $actionMeta['category'],
            'action_tone' => $actionMeta['tone'],
            'description' => self::formatAuditDescription($log),
            'details' => self::formatAuditDetails($log),
            'admin' => $log->admin ? [
                'id' => $log->admin->id,
                'name' => $log->admin->name,
                'email' => $log->admin->email,
            ] : null,
            'ip_address' => $log->ip_address,
            'ip_label' => self::formatIpAddress($log->ip_address),
            'created_at' => $log->created_at?->toIso8601String(),
        ];
    }

    /**
     * Build sorted dropdown options for distinct action keys stored in the database.
     *
     * @param  iterable<int, string>  $distinctActions
     * @return array<int, array{value: string, label: string, category: string}>
     */
    public static function actionFilterOptions(iterable $distinctActions): array
    {
        $options = [];
        foreach ($distinctActions as $action) {
            $meta = self::describeAction($action);
            $options[] = [
                'value' => $action,
                'label' => $meta['label'],
                'category' => $meta['category'],
            ];
        }

        usort(
            $options,
            static fn (array $a, array $b): int => [$a['category'], $a['label']] <=> [$b['category'], $b['label']]
        );

        return $options;
    }

    public static function formatAuditDescription(AdminAuditLog $log): string
    {
        $metadata = is_array($log->metadata) ? $log->metadata : [];
        $description = trim((string) $log->description);

        if ($log->action === 'home_content.updated') {
            $section = is_string($metadata['section'] ?? null)
                ? $metadata['section']
                : self::extractTrailingSlug($description);
            if ($section !== null) {
                $label = self::homeSectionLabel($section);

                return "Memperbarui konten beranda bagian {$label}.";
            }
        }

        if ($log->action === 'home_content.reset') {
            $section = is_string($metadata['section'] ?? null)
                ? $metadata['section']
                : self::extractTrailingSlug($description);
            if ($section !== null) {
                $label = self::homeSectionLabel($section);

                return "Mengembalikan konten beranda bagian {$label} ke pengaturan bawaan.";
            }
        }

        if ($log->action === 'legal_page.updated') {
            $page = is_string($metadata['page'] ?? null)
                ? $metadata['page']
                : self::extractTrailingSlug($description);
            if ($page !== null) {
                $label = self::legalPageLabel($page);

                return "Memperbarui konten halaman legal {$label}.";
            }
        }

        if ($log->action === 'legal_page.reset') {
            $page = is_string($metadata['page'] ?? null)
                ? $metadata['page']
                : self::extractTrailingSlug($description);
            if ($page !== null) {
                $label = self::legalPageLabel($page);

                return "Mengembalikan halaman legal {$label} ke naskah bawaan.";
            }
        }

        if ($log->action === 'order.sync_status') {
            $orderNumber = $metadata['order_number'] ?? null;
            $previous = is_string($metadata['previous_status'] ?? null) ? self::orderStatusLabel($metadata['previous_status']) : null;
            $current = is_string($metadata['current_status'] ?? null) ? self::orderStatusLabel($metadata['current_status']) : null;
            if ($orderNumber && $previous && $current) {
                return "Menyinkronkan status pesanan #{$orderNumber} dari {$previous} menjadi {$current}.";
            }
        }

        if ($log->action === 'order.cancel') {
            $description = str_replace('pesanan pending #', 'pesanan berstatus Menunggu #', $description);
        }

        if ($log->action === 'ticket.status_update') {
            $ticketNumber = $metadata['ticket_number'] ?? null;
            $previous = is_string($metadata['previous_status'] ?? null) ? self::ticketStatusLabel($metadata['previous_status']) : null;
            $current = is_string($metadata['status'] ?? null) ? self::ticketStatusLabel($metadata['status']) : null;
            if ($ticketNumber && $previous && $current) {
                return "Mengubah status tiket #{$ticketNumber} dari {$previous} menjadi {$current}.";
            }
        }

        if ($log->action === 'staff.update_role') {
            $oldRole = is_string($metadata['old_role'] ?? null) ? $metadata['old_role'] : null;
            $newRole = is_string($metadata['new_role'] ?? null) ? $metadata['new_role'] : null;
            if ($oldRole && $newRole) {
                $description = str_replace(
                    ["dari {$oldRole} menjadi {$newRole}", "peran {$oldRole}"],
                    ['dari '.self::roleLabel($oldRole).' menjadi '.self::roleLabel($newRole), 'peran '.self::roleLabel($oldRole)],
                    $description,
                );
            }
        }

        if (in_array($log->action, ['staff.create', 'staff.delete'], true)) {
            $role = is_string($metadata['role'] ?? null) ? $metadata['role'] : null;
            if ($role) {
                $description = str_replace("dengan peran {$role}.", 'dengan peran '.self::roleLabel($role).'.', $description);
            }
        }

        if ($log->action === 'campaign.send') {
            $description = str_replace(
                ['broadcast campaign', '(email)', '(whatsapp)', '(both)'],
                ['broadcast promo', '(Email)', '(WhatsApp)', '(Email & WhatsApp)'],
                $description,
            );
        }

        if ($log->action === 'queue.retry') {
            return 'Menjalankan ulang proses antrean yang gagal.';
        }

        if ($log->action === 'queue.retry_all') {
            $count = isset($metadata['count']) ? (int) $metadata['count'] : null;

            return $count !== null
                ? "Menjalankan ulang {$count} proses antrean yang gagal."
                : 'Menjalankan ulang semua proses antrean yang gagal.';
        }

        if ($log->action === 'queue.forget') {
            return 'Menghapus catatan proses antrean yang gagal.';
        }

        if ($log->action === 'member.reset_downloads') {
            $description = str_replace('pada entitlement #', 'pada hak akses #', $description);
        }

        if ($log->action === 'license.reset_activations') {
            $description = str_replace('seluruh instansi aktivasi', 'seluruh perangkat aktivasi', $description);
        }

        return $description;
    }

    /**
     * Extract concise, non-technical sub-details from metadata when helpful to the admin.
     *
     * @return array<int, string>
     */
    public static function formatAuditDetails(AdminAuditLog $log): array
    {
        $metadata = is_array($log->metadata) ? $log->metadata : [];
        $details = [];

        if ($log->action === 'setting.update') {
            $updatedKeys = is_array($metadata['updated_keys'] ?? null) ? $metadata['updated_keys'] : [];
            $count = count($updatedKeys);
            if ($count > 0) {
                $details[] = "{$count} pengaturan diperbarui";
            }
            if (! empty($metadata['logo_updated'])) {
                $details[] = 'Logo toko diperbarui';
            }
            if (! empty($metadata['logo_removed'])) {
                $details[] = 'Logo toko dihapus';
            }
        }

        if (in_array($log->action, ['member.update', 'staff.update'], true) && ! empty($metadata['password_changed'])) {
            $details[] = 'Password turut diperbarui';
        }

        if ($log->action === 'order.refund' && is_string($metadata['refund_reason'] ?? null) && trim($metadata['refund_reason']) !== '') {
            $details[] = 'Alasan: '.trim($metadata['refund_reason']);
        }

        if ($log->action === 'order.update_google_email' && is_string($metadata['old_google_email'] ?? null) && trim($metadata['old_google_email']) !== '') {
            $details[] = 'Sebelumnya: '.trim($metadata['old_google_email']);
        }

        return $details;
    }

    /**
     * Present an AdminAlert record with human-readable severity, type, and context items.
     *
     * @return array<string, mixed>
     */
    public static function presentAlert(AdminAlert $alert): array
    {
        $severityMeta = self::ALERT_SEVERITIES[strtolower($alert->severity)] ?? [
            'label' => Str::headline($alert->severity),
            'tone' => 'warning',
        ];
        $typeLabel = self::ALERT_TYPE_LABELS[$alert->type] ?? Str::headline(str_replace('_', ' ', $alert->type));
        $context = is_array($alert->context) ? $alert->context : [];

        return [
            'id' => $alert->id,
            'type' => $alert->type,
            'type_label' => $typeLabel,
            'severity' => $alert->severity,
            'severity_label' => $severityMeta['label'],
            'severity_tone' => $severityMeta['tone'],
            'title' => $alert->title,
            'message' => $alert->message,
            'context' => $context,
            'context_items' => self::formatAlertContext($context),
            'ticket_id' => $context['ticket_id'] ?? null,
            'order_id' => $context['order_id'] ?? null,
            'resolved_at' => $alert->resolved_at?->toIso8601String(),
            'resolver' => $alert->resolver ? [
                'id' => $alert->resolver->id,
                'name' => $alert->resolver->name,
            ] : null,
            'created_at' => $alert->created_at?->toIso8601String(),
        ];
    }

    /**
     * @param  array<string, mixed>  $context
     * @return array<int, array{label: string, value: string}>
     */
    public static function formatAlertContext(array $context): array
    {
        $items = [];
        $hasOrderNumber = ! empty($context['order_number']);
        $hasTicketNumber = ! empty($context['ticket_number']);

        foreach ($context as $key => $value) {
            if ($key === 'order_id' && $hasOrderNumber) {
                continue;
            }
            if ($key === 'ticket_id' && $hasTicketNumber) {
                continue;
            }
            if ($value === null || $value === '') {
                continue;
            }

            $label = self::ALERT_CONTEXT_LABELS[$key] ?? Str::headline(str_replace('_', ' ', (string) $key));
            $formattedValue = self::formatAlertContextValue((string) $key, $value);
            $items[] = [
                'label' => $label,
                'value' => $formattedValue,
            ];

            if (count($items) >= 5) {
                break;
            }
        }

        return $items;
    }

    /**
     * Present a row from the failed_jobs table in plain Indonesian.
     *
     * @return array<string, mixed>
     */
    public static function presentFailedJob(object $job): array
    {
        $decoded = json_decode((string) ($job->payload ?? ''), true);
        $rawJobName = is_array($decoded) && is_string($decoded['displayName'] ?? null)
            ? $decoded['displayName']
            : 'UnknownJob';
        $shortClassName = class_basename($rawJobName);
        $jobLabel = self::JOB_LABELS[$shortClassName] ?? Str::headline(preg_replace('/Job$/', '', $shortClassName) ?: $shortClassName);

        $queueName = (string) ($job->queue ?? 'default');
        $queueLabel = self::QUEUE_LABELS[$queueName] ?? Str::headline(str_replace('_', ' ', $queueName));

        $rawException = trim((string) ($job->exception ?? ''));
        $firstLine = trim((string) strtok($rawException, "\r\n"));
        $cleanSummary = preg_replace('/\s+in\s+\S+:\d+\s*$/', '', $firstLine) ?: $firstLine;
        $cleanSummary = mb_strimwidth($cleanSummary !== '' ? $cleanSummary : 'Terjadi kesalahan saat memproses antrean.', 0, 180, '...');

        return [
            'id' => $job->id ?? null,
            'uuid' => $job->uuid ?? '',
            'connection' => $job->connection ?? '',
            'queue' => $queueName,
            'queue_label' => $queueLabel,
            'job_name' => $rawJobName,
            'job_label' => $jobLabel,
            'exception' => mb_strimwidth($rawException, 0, 350, '...'),
            'error_summary' => $cleanSummary,
            'failed_at' => $job->failed_at ?? null,
        ];
    }

    private static function extractTrailingSlug(string $description): ?string
    {
        if (preg_match('/:\s*([a-z0-9_]+)\s*\.?$/i', $description, $matches) === 1) {
            return strtolower($matches[1]);
        }

        return null;
    }

    private static function formatAlertContextValue(string $key, mixed $value): string
    {
        if (is_bool($value)) {
            return $value ? 'Ya' : 'Tidak';
        }

        if (! is_scalar($value)) {
            return (string) json_encode($value);
        }

        $stringValue = (string) $value;

        if ($key === 'source') {
            return match (strtolower($stringValue)) {
                'webhook' => 'Notifikasi Otomatis DOKU',
                'manual' => 'Verifikasi Manual',
                'sync' => 'Sinkronisasi Status',
                default => Str::headline(str_replace('_', ' ', $stringValue)),
            };
        }

        if (in_array($key, ['order_id', 'order_item_id', 'ticket_id', 'entitlement_id', 'user_id'], true)) {
            return "#{$stringValue}";
        }

        if ($key === 'error') {
            return mb_strimwidth($stringValue, 0, 140, '...');
        }

        return $stringValue;
    }
}
