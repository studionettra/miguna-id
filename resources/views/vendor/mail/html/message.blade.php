<x-mail::layout>
{{-- Header --}}
<x-slot:header>
<x-mail::header :url="$brandAppUrl ?? config('app.url')">
{{ $brandSiteName ?? config('app.name', 'Miguna') }}
</x-mail::header>
</x-slot:header>

{{-- Body --}}
{!! $slot !!}

{{-- Subcopy --}}
@isset($subcopy)
<x-slot:subcopy>
<x-mail::subcopy>
{!! $subcopy !!}
</x-mail::subcopy>
</x-slot:subcopy>
@endisset

{{-- Footer --}}
<x-slot:footer>
<x-mail::footer>
© {{ date('Y') }} {{ $brandSiteName ?? config('app.name', 'Miguna') }}. Hak cipta dilindungi undang-undang.
</x-mail::footer>
</x-slot:footer>
</x-mail::layout>
