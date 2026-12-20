@props(['url'])
@php
    $resolvedSiteName = $brandSiteName ?? config('app.name', 'Miguna');
    $logoFilePath = public_path('asset/miguna-logo/miguna-logo-dark.png');
    $logoSrc = (isset($message) && is_object($message) && method_exists($message, 'embed') && file_exists($logoFilePath))
        ? $message->embed($logoFilePath)
        : asset('asset/miguna-logo/miguna-logo-dark.png');
@endphp
<tr>
<td class="header" align="left">
<a href="{{ $url }}" target="_blank" rel="noopener" style="display: inline-block; text-decoration: none;">
<img src="{{ $logoSrc }}" class="logo" alt="{{ $resolvedSiteName }}" width="126" height="30" style="display: block; width: 126px; height: 30px; border: 0; color: #FFFFFF; font-size: 20px; font-weight: 700;">
</a>
</td>
</tr>
