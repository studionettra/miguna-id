<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\LicenseService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class LicenseVerificationController extends Controller
{
    public function verify(Request $request, LicenseService $licenseService): JsonResponse
    {
        $validated = $request->validate([
            'license_key' => ['required', 'string', 'max:64'],
            'instance_id' => ['required', 'string', 'max:255'],
            'product_id' => ['nullable', 'integer'],
        ]);

        $result = $licenseService->verifyAndBind(
            $validated['license_key'],
            $validated['instance_id'],
            isset($validated['product_id']) ? (int) $validated['product_id'] : null
        );

        $status = $result['status'];
        unset($result['status']);

        return response()->json($result, $status);
    }

    public function deactivate(Request $request, LicenseService $licenseService): JsonResponse
    {
        $validated = $request->validate([
            'license_key' => ['required', 'string', 'max:64'],
            'instance_id' => ['required', 'string', 'max:255'],
            'product_id' => ['nullable', 'integer'],
        ]);

        $result = $licenseService->deactivate(
            $validated['license_key'],
            $validated['instance_id'],
            isset($validated['product_id']) ? (int) $validated['product_id'] : null
        );

        $status = $result['status'];
        unset($result['status']);

        return response()->json($result, $status);
    }
}
