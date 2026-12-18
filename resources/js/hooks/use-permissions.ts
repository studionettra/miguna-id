import { usePage } from '@inertiajs/react';

export function usePermissions() {
    const { auth } = usePage<{
        auth?: { permissions?: string[] };
    }>().props;

    const permissions: string[] = Array.isArray(auth?.permissions)
        ? auth.permissions
        : [];

    const can = (permission: string): boolean =>
        permissions.includes(permission);

    const canAny = (requiredPermissions: string[]): boolean =>
        requiredPermissions.some((permission) =>
            permissions.includes(permission),
        );

    return {
        permissions,
        can,
        canAny,
    };
}
