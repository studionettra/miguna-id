@php
    $severityMeta = \App\Support\AdminOperationsPresenter::ALERT_SEVERITIES[strtolower((string) $alert->severity)] ?? null;
    $severityLabel = $severityMeta !== null ? $severityMeta['label'] : ucfirst((string) $alert->severity);
    $typeLabel = \App\Support\AdminOperationsPresenter::ALERT_TYPE_LABELS[$alert->type] ?? \Illuminate\Support\Str::headline(str_replace('_', ' ', (string) $alert->type));
    $contextItems = \App\Support\AdminOperationsPresenter::formatAlertContext(is_array($alert->context) ? $alert->context : []);
@endphp
<x-mail::message>
# Peringatan Sistem: {{ $alert->title }}

**Tingkat:** {{ $severityLabel }}  
**Kategori:** {{ $typeLabel }}

{{ $alert->message }}

@if($contextItems !== [])
<x-mail::panel>
@foreach($contextItems as $item)
- **{{ $item['label'] }}:** {{ $item['value'] }}
@endforeach
</x-mail::panel>
@endif

<x-mail::button :url="route('admin.operations.index')">
Buka Pusat Peringatan Admin
</x-mail::button>

Terima kasih,<br>
{{ $brandSiteName ?? config('app.name') }}
</x-mail::message>
