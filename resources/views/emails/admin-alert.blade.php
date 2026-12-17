<x-mail::message>
# Peringatan Sistem: {{ $alert->title }}

**Tingkat:** {{ strtoupper($alert->severity) }}  
**Tipe:** `{{ $alert->type }}`

{{ $alert->message }}

@if(! empty($alert->context))
<x-mail::panel>
@foreach($alert->context as $key => $value)
- **{{ $key }}:** {{ is_scalar($value) || $value === null ? (string) $value : json_encode($value) }}
@endforeach
</x-mail::panel>
@endif

<x-mail::button :url="route('admin.operations.index')">
Buka Log &amp; Peringatan Admin
</x-mail::button>

Terima kasih,<br>
{{ $brandSiteName ?? config('app.name') }}
</x-mail::message>
