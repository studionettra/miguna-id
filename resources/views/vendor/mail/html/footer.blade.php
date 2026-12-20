@php
    $resolvedSiteName = $brandSiteName ?? config('app.name', 'Miguna');
    $resolvedSupportEmail = $brandSupportEmail ?? 'support@miguna.id';
    $resolvedContactPhone = $brandContactPhone ?? '';
    $resolvedAddress = $brandAddress ?? '';
@endphp
<tr>
<td class="footer-cell">
<p class="footer-support">
Butuh bantuan? Hubungi tim <strong>{{ $resolvedSiteName }}</strong> di <a href="mailto:{{ $resolvedSupportEmail }}">{{ $resolvedSupportEmail }}</a>@if($resolvedContactPhone !== '') &middot; WhatsApp: {{ $resolvedContactPhone }}@endif
</p>
@if($resolvedAddress !== '')
<p class="footer-meta">{{ $resolvedAddress }}</p>
@endif
<div class="footer-legal">
{{ Illuminate\Mail\Markdown::parse($slot) }}
</div>
</td>
</tr>
