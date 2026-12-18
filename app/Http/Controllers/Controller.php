<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;

abstract class Controller
{
    protected function queryString(Request $request, string $key, string $default = ''): string
    {
        $value = $request->input($key);

        if (! is_scalar($value)) {
            return $default;
        }

        $trimmed = trim((string) $value);

        return $trimmed !== '' ? $trimmed : $default;
    }

    protected function queryInt(Request $request, string $key): ?int
    {
        $value = $request->input($key);

        if (! is_scalar($value) || ! is_numeric((string) $value)) {
            return null;
        }

        return (int) $value;
    }

    protected function queryFloat(Request $request, string $key): ?float
    {
        $value = $request->input($key);

        if (! is_scalar($value) || ! is_numeric((string) $value)) {
            return null;
        }

        return (float) $value;
    }
}
