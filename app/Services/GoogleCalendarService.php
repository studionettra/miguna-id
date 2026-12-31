<?php

namespace App\Services;

use App\Models\BookingBlackout;
use App\Models\ServiceBooking;
use App\Models\SiteSetting;
use Carbon\CarbonImmutable;
use Google\Client;
use Google\Service\Calendar;
use Google\Service\Calendar\ConferenceData;
use Google\Service\Calendar\ConferenceSolutionKey;
use Google\Service\Calendar\CreateConferenceRequest;
use Google\Service\Calendar\Event;
use Google\Service\Calendar\EventDateTime;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class GoogleCalendarService
{
    public const CALENDAR_SCOPE = 'https://www.googleapis.com/auth/calendar.events';

    public function __construct(
        private readonly ?Calendar $calendar = null,
    ) {}

    /**
     * @return array{oauth_configured: bool, connected: bool, enabled: bool, calendar_id: string, auto_create_meet: bool, last_synced_at: string|null}
     */
    public function getConfig(): array
    {
        $oauthConfigured = filled(config('services.google.client_id')) && filled(config('services.google.client_secret'));
        $connected = SiteSetting::getSecret('gcal_refresh_token', '') !== '';

        return [
            'oauth_configured' => $oauthConfigured,
            'connected' => $connected,
            'enabled' => filter_var(SiteSetting::get('gcal_sync_enabled', '0'), FILTER_VALIDATE_BOOLEAN),
            'calendar_id' => trim((string) (SiteSetting::get('gcal_calendar_id', 'primary') ?: 'primary')),
            'auto_create_meet' => filter_var(SiteSetting::get('gcal_auto_create_meet', '1'), FILTER_VALIDATE_BOOLEAN),
            'last_synced_at' => SiteSetting::get('gcal_last_synced_at') ?: null,
        ];
    }

    public function isActive(): bool
    {
        if ($this->calendar !== null || app()->bound(Calendar::class)) {
            return true;
        }

        $config = $this->getConfig();

        return $config['enabled'] && $config['connected'] && $config['oauth_configured'];
    }

    public function buildAuthorizationUrl(string $redirectUri, string $state): string
    {
        $client = new Client;
        $client->setClientId((string) config('services.google.client_id'));
        $client->setClientSecret((string) config('services.google.client_secret'));
        $client->setRedirectUri($redirectUri);
        $client->setAccessType('offline');
        $client->setPrompt('consent');
        $client->setState($state);
        $client->addScope(self::CALENDAR_SCOPE);

        return $client->createAuthUrl();
    }

    public function exchangeCode(string $code, string $redirectUri): bool
    {
        $client = new Client;
        $client->setClientId((string) config('services.google.client_id'));
        $client->setClientSecret((string) config('services.google.client_secret'));
        $client->setRedirectUri($redirectUri);

        $token = $client->fetchAccessTokenWithAuthCode($code);
        if (isset($token['error'])) {
            Log::warning('Google Calendar OAuth token exchange failed', ['error' => $token['error']]);

            return false;
        }

        $refreshToken = trim((string) ($token['refresh_token'] ?? ''));
        if ($refreshToken !== '') {
            SiteSetting::setSecret('gcal_refresh_token', $refreshToken, 'booking');
        }

        SiteSetting::set('gcal_sync_enabled', '1', 'booking');

        return SiteSetting::getSecret('gcal_refresh_token', '') !== '';
    }

    public function disconnect(): void
    {
        SiteSetting::forget('gcal_refresh_token');
        SiteSetting::set('gcal_sync_enabled', '0', 'booking');
        BookingBlackout::query()->where('source', 'google_calendar')->delete();
    }

    /**
     * Push a confirmed booking to Google Calendar (insert or patch) and optionally auto-create Google Meet.
     */
    public function pushBooking(ServiceBooking $booking): ?string
    {
        $calendar = $this->resolveCalendarClient();
        if (! $calendar) {
            return null;
        }

        $booking->loadMissing(['orderItem.order', 'orderItem.product', 'orderItem.productVariation']);
        $item = $booking->orderItem;
        if (! $item) {
            return null;
        }

        $config = $this->getConfig();
        $calendarId = $config['calendar_id'] !== '' ? $config['calendar_id'] : 'primary';
        $orderNumber = $item->order->order_number ?? (string) $item->order_id;
        $productTitle = $item->product->title ?? 'Produk Digital';
        $variationName = $item->productVariation->name ?? 'Layanan Pendampingan';

        $event = new Event([
            'summary' => "Sesi {$variationName} — {$productTitle} (#{$orderNumber})",
            'description' => trim(implode("\n", array_filter([
                "Pesanan: #{$orderNumber}",
                'Pembeli: '.($item->order->customer_name ?? 'Pelanggan'),
                $booking->customer_note ? "Catatan: {$booking->customer_note}" : null,
                'Jangan pernah membagikan kata sandi akun Google.',
            ]))),
            'start' => new EventDateTime([
                'dateTime' => CarbonImmutable::instance($booking->starts_at)->utc()->toRfc3339String(),
                'timeZone' => 'UTC',
            ]),
            'end' => new EventDateTime([
                'dateTime' => CarbonImmutable::instance($booking->ends_at)->utc()->toRfc3339String(),
                'timeZone' => 'UTC',
            ]),
        ]);

        if (! empty($booking->google_event_id)) {
            $updated = $calendar->events->patch($calendarId, $booking->google_event_id, $event);
            $booking->forceFill([
                'google_event_id' => $updated->getId() ?: $booking->google_event_id,
                'google_synced_at' => now(),
            ])->saveQuietly();

            return $booking->google_event_id;
        }

        $params = [];
        if ($config['auto_create_meet'] && empty($item->fulfillment_meeting_url)) {
            $conference = new ConferenceData;
            $request = new CreateConferenceRequest;
            $request->setRequestId((string) Str::uuid());
            $solutionKey = new ConferenceSolutionKey;
            $solutionKey->setType('hangoutsMeet');
            $request->setConferenceSolutionKey($solutionKey);
            $conference->setCreateRequest($request);
            $event->setConferenceData($conference);
            $params['conferenceDataVersion'] = 1;
        }

        $created = $calendar->events->insert($calendarId, $event, $params);
        $eventId = $created->getId();
        $hangoutLink = $created->getHangoutLink();

        $booking->forceFill([
            'google_event_id' => $eventId,
            'google_synced_at' => now(),
        ])->saveQuietly();

        if (is_string($hangoutLink) && $hangoutLink !== '' && empty($item->fulfillment_meeting_url)) {
            $item->forceFill(['fulfillment_meeting_url' => $hangoutLink])->saveQuietly();
        }

        return $eventId;
    }

    /**
     * Remove a cancelled/rescheduled booking event from Google Calendar.
     */
    public function deleteBookingEvent(ServiceBooking $booking): bool
    {
        if (empty($booking->google_event_id)) {
            return true;
        }

        $calendar = $this->resolveCalendarClient();
        if (! $calendar) {
            return false;
        }

        $calendarId = $this->getConfig()['calendar_id'] ?: 'primary';

        try {
            $calendar->events->delete($calendarId, $booking->google_event_id);
        } catch (\Throwable $e) {
            $message = strtolower($e->getMessage());
            if (! str_contains($message, '404') && ! str_contains($message, '410') && ! str_contains($message, 'not found')) {
                throw $e;
            }
        }

        $booking->forceFill(['google_synced_at' => now()])->saveQuietly();

        return true;
    }

    /**
     * Pull busy events from Google Calendar into booking_blackouts without storing personal event titles.
     *
     * @return array{synced: int, deleted: int}
     */
    public function pullBusySlots(): array
    {
        $calendar = $this->resolveCalendarClient();
        if (! $calendar) {
            return ['synced' => 0, 'deleted' => 0];
        }

        $config = $this->getConfig();
        $calendarId = $config['calendar_id'] ?: 'primary';
        $maxDays = max(1, (int) SiteSetting::get('booking_max_days_ahead', 14));
        $timeMin = CarbonImmutable::now('UTC');
        $timeMax = $timeMin->addDays($maxDays + 1);

        $events = $calendar->events->listEvents($calendarId, [
            'singleEvents' => true,
            'orderBy' => 'startTime',
            'timeMin' => $timeMin->toRfc3339String(),
            'timeMax' => $timeMax->toRfc3339String(),
            'maxResults' => 250,
        ]);

        $knownMigunaIds = ServiceBooking::query()
            ->whereNotNull('google_event_id')
            ->pluck('google_event_id')
            ->all();

        $seenExternalIds = [];
        $synced = 0;

        foreach ($events->getItems() as $event) {
            $eventId = (string) ($event->getId() ?? '');
            if ($eventId === '' || in_array($eventId, $knownMigunaIds, true)) {
                continue;
            }

            if ($event->getStatus() === 'cancelled' || $event->getTransparency() === 'transparent') {
                continue;
            }

            $startRaw = $event->getStart()?->getDateTime() ?? $event->getStart()?->getDate();
            $endRaw = $event->getEnd()?->getDateTime() ?? $event->getEnd()?->getDate();
            if (! is_string($startRaw) || ! is_string($endRaw) || $startRaw === '' || $endRaw === '') {
                continue;
            }

            $startsAt = CarbonImmutable::parse($startRaw, BookingSlotService::TIMEZONE)->utc();
            $endsAt = CarbonImmutable::parse($endRaw, BookingSlotService::TIMEZONE)->utc();
            if ($endsAt->lte($startsAt)) {
                continue;
            }

            BookingBlackout::query()->updateOrCreate(
                [
                    'source' => 'google_calendar',
                    'external_event_id' => $eventId,
                ],
                [
                    'starts_at' => $startsAt,
                    'ends_at' => $endsAt,
                    'reason' => 'Sibuk (Google Calendar)',
                ]
            );

            $seenExternalIds[] = $eventId;
            $synced++;
        }

        $deletedQuery = BookingBlackout::query()
            ->where('source', 'google_calendar')
            ->where('ends_at', '>=', $timeMin);

        if ($seenExternalIds !== []) {
            $deletedQuery->whereNotIn('external_event_id', $seenExternalIds);
        }

        $deleted = $deletedQuery->delete();
        SiteSetting::set('gcal_last_synced_at', now()->utc()->toIso8601String(), 'booking');

        return ['synced' => $synced, 'deleted' => $deleted];
    }

    private function resolveCalendarClient(): ?Calendar
    {
        if ($this->calendar !== null) {
            return $this->calendar;
        }

        if (app()->bound(Calendar::class)) {
            return app(Calendar::class);
        }

        $config = $this->getConfig();
        if (! $config['enabled'] || ! $config['connected'] || ! $config['oauth_configured']) {
            return null;
        }

        $refreshToken = SiteSetting::getSecret('gcal_refresh_token', '');
        if ($refreshToken === '') {
            return null;
        }

        $client = new Client;
        $client->setClientId((string) config('services.google.client_id'));
        $client->setClientSecret((string) config('services.google.client_secret'));
        $client->addScope(self::CALENDAR_SCOPE);
        $client->refreshToken($refreshToken);

        return new Calendar($client);
    }
}
