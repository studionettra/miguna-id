<?php

namespace App\Enums;

enum UserRole: string
{
    case Member = 'member';
    case Admin = 'admin';
    case OrderSupport = 'order_support';
    case ContentEditor = 'content_editor';
    case Finance = 'finance';

    public function isStaff(): bool
    {
        return $this !== self::Member;
    }

    /**
     * @return array<int, string>
     */
    public function permissions(): array
    {
        return match ($this) {
            self::Admin => [
                'view-admin-dashboard',
                'manage-content',
                'manage-orders',
                'manage-members',
                'manage-reviews',
                'manage-finance',
                'manage-settings',
                'manage-operations',
            ],
            self::OrderSupport => [
                'view-admin-dashboard',
                'manage-orders',
                'manage-members',
                'manage-reviews',
            ],
            self::ContentEditor => [
                'view-admin-dashboard',
                'manage-content',
            ],
            self::Finance => [
                'view-admin-dashboard',
                'manage-orders',
                'manage-finance',
            ],
            self::Member => [],
        };
    }

    public static function fromString(?string $role): self
    {
        return self::tryFrom((string) $role) ?? self::Member;
    }
}
