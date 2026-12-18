<?php

namespace App\Http\Controllers\Member;

use App\Http\Controllers\Controller;
use App\Models\ProductUpdate;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class UpdateController extends Controller
{
    public function index(): Response
    {
        $user = Auth::user();

        $entitlementsByProduct = $user->entitlements()
            ->active()
            ->pluck('id', 'product_id');

        $updates = ProductUpdate::with('product')
            ->whereIn('product_id', $entitlementsByProduct->keys())
            ->published()
            ->orderBy('published_at', 'desc')
            ->paginate(15)
            ->through(function ($update) use ($entitlementsByProduct) {
                $update->setAttribute('entitlement_id', $entitlementsByProduct->get($update->product_id));

                return $update;
            });

        return Inertia::render('Member/Updates/Index', [
            'updates' => $updates,
        ]);
    }
}
